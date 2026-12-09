import test from 'node:test'
import assert from 'node:assert/strict'
import ssh2 from 'ssh2'
const { Server } = ssh2
import { generateKeyPairSync } from 'node:crypto'
import { RemoteRegistry } from '../../src/host/remote.js'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('remote registry exec against in-process ssh server', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs1', format: 'pem' }, publicKeyEncoding: { type: 'pkcs1', format: 'pem' } })
  const dir = mkdtempSync(join(tmpdir(), 'deck-remote-'))
  const keyFile = join(dir, 'key')
  writeFileSync(keyFile, privateKey)
  const hostKey = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs1', format: 'pem' } }).privateKey
  const server = new Server({ hostKeys: [hostKey] }, client => {
    client.on('authentication', ctx => {
      if (ctx.method === 'publickey' && ctx.key.algo === 'ssh-rsa') return ctx.accept()
      if (ctx.method === 'none') return ctx.reject(['publickey'])
      ctx.accept()
    })
    client.on('ready', () => {
      client.on('session', accept => {
        const session = accept()
        session.on('exec', (accept2, reject, info) => {
          const stream = accept2()
          stream.end('echo:' + info.command)
        })
      })
    })
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  const reg = new RemoteRegistry(dir)
  const id = reg.add({ name: 'local-test', host: '127.0.0.1', port, user: 'tester', keyPath: keyFile })
  const out = await reg.exec(id, 'hello')
  assert.equal(out, 'echo:hello')
  const entries = await reg.listDir(id, '.')
  assert.ok(Array.isArray(entries))
  reg.remove(id)
  assert.equal(reg.list().length, 0)
  server.close()
})
