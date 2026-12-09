/**
 * Remote workspaces over SSH (ssh2): connections registry + exec/list.
 * Connections persist in the workspace; keys stay on this machine.
 * @module
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import ssh2 from 'ssh2'
const { Client } = ssh2

export class RemoteRegistry {
  constructor(workspace) {
    this.file = join(workspace, '.deck-remotes.json')
    this.connections = existsSync(this.file) ? JSON.parse(readFileSync(this.file, 'utf8')) : []
  }
  save() { writeFileSync(this.file, JSON.stringify(this.connections, null, 2)) }
  list() { return this.connections.map(c => ({ id: c.id, name: c.name, host: c.host, port: c.port, user: c.user })) }
  add(conn) {
    if (!/^[\w.-]{1,60}$/.test(conn.name ?? '')) throw new Error('invalid connection name')
    if (!/^[\w.-]{1,120}$/.test(conn.host ?? '')) throw new Error('invalid host')
    const id = 'rm_' + Date.now().toString(36)
    this.connections.push({ id, name: conn.name, host: conn.host, port: conn.port ?? 22, user: conn.user ?? 'root', keyPath: conn.keyPath ?? '' })
    this.save()
    return id
  }
  remove(id) { this.connections = this.connections.filter(c => c.id !== id); this.save() }
  get(id) { return this.connections.find(c => c.id === id) ?? null }
  connect(conn) {
    return new Promise((resolve, reject) => {
      const client = new Client()
      const opts = { host: conn.host, port: conn.port, username: conn.user, readyTimeout: 8000 }
      if (conn.keyPath !== '' && existsSync(conn.keyPath)) opts.privateKey = readFileSync(conn.keyPath)
      client.on('ready', () => resolve(client))
      client.on('error', reject)
      client.connect(opts)
    })
  }
  async exec(id, command) {
    const conn = this.get(id)
    if (conn === null) throw new Error('unknown connection')
    if (typeof command !== 'string' || command.length === 0 || command.length > 2000) throw new Error('invalid command')
    const client = await this.connect(conn)
    try {
      return await new Promise((resolve, reject) => {
        client.exec(command, (err, stream) => {
          if (err) return reject(err)
          let out = ''
          stream.on('data', d => { out = (out + d.toString()).slice(-20000) })
          stream.stderr.on('data', d => { out = (out + d.toString()).slice(-20000) })
          stream.on('close', () => resolve(out))
        })
      })
    } finally { client.end() }
  }
  async listDir(id, path) {
    const out = await this.exec(id, 'ls -1 ' + JSON.stringify(path ?? '.'))
    return out.split('\n').filter(Boolean).slice(0, 200)
  }
}
