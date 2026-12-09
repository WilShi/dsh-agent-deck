import { spawn } from 'node:child_process'
import { Readable, Writable } from 'node:stream'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { client, methods, ndJsonStream, PROTOCOL_VERSION } from '@agentclientprotocol/sdk'
const root = '/Users/wilson/Documents/Code/dsh-agent-deck'
const ad = join(root, 'node_modules/@agentclientprotocol/claude-agent-acp')
const pkg = JSON.parse(readFileSync(join(ad, 'package.json'), 'utf8'))
const bin = join(ad, typeof pkg.bin === 'string' ? pkg.bin : Object.values(pkg.bin)[0])
const cwd = '/Users/wilson/Documents/Code/.deck-acceptance/demo-repo'
const child = spawn(process.execPath, [bin], { cwd, env: { ...process.env, PATH: process.env.HOME + '/.nvm/versions/node/v22.22.3/bin:' + process.env.PATH }, stdio: ['pipe', 'pipe', 'pipe'] })
const app = client({ name: 'probe' }).onNotification(methods.client.session.update, () => Promise.resolve())
const conn = app.connect(ndJsonStream(Writable.toWeb(child.stdin), Readable.toWeb(child.stdout)))
const timer = setTimeout(() => { console.log('TIMEOUT'); child.kill(); process.exit(1) }, 40000)
await conn.agent.request(methods.agent.initialize, { protocolVersion: PROTOCOL_VERSION, clientCapabilities: {} })
const sid = process.argv[2]
const loaded = await conn.agent.request(methods.agent.session.load, { sessionId: sid, cwd, mcpServers: [] })
console.log('LOAD KEYS:', Object.keys(loaded ?? {}).join(','))
console.log('load modes:', JSON.stringify(loaded?.modes ?? null).slice(0, 300))
clearTimeout(timer)
child.kill()
process.exit(0)
