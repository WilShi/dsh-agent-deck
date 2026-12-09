import { spawn } from 'node:child_process'
import { Readable, Writable } from 'node:stream'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { client, methods, ndJsonStream, PROTOCOL_VERSION } from '@agentclientprotocol/sdk'
const root = '/Users/wilson/Documents/Code/dsh-agent-deck'
const pkg = JSON.parse(readFileSync(join(root, 'node_modules/@agentclientprotocol/claude-agent-acp/package.json'), 'utf8'))
const bin = join(root, 'node_modules/@agentclientprotocol/claude-agent-acp', typeof pkg.bin === 'string' ? pkg.bin : Object.values(pkg.bin)[0])
const child = spawn(process.execPath, [bin], { cwd: '/Users/wilson/Documents/Code/.deck-acceptance/demo-repo', env: { ...process.env, PATH: process.env.HOME + '/.nvm/versions/node/v22.22.3/bin:' + process.env.PATH }, stdio: ['pipe', 'pipe', 'pipe'] })
const app = client({ name: 'probe' })
const conn = app.connect(ndJsonStream(Writable.toWeb(child.stdin), Readable.toWeb(child.stdout)))
const timer = setTimeout(() => { console.log('TIMEOUT'); child.kill(); process.exit(1) }, 30000)
const init = await conn.agent.request(methods.agent.initialize, { protocolVersion: PROTOCOL_VERSION, clientCapabilities: {} })
const session = await conn.agent.request(methods.agent.session.new, { cwd: '/Users/wilson/Documents/Code/.deck-acceptance/demo-repo', mcpServers: [] })
console.log('SESSION KEYS:', Object.keys(session).join(','))
console.log('modes:', JSON.stringify(session.modes ?? null))
console.log('configOptions:', JSON.stringify(session.configOptions ?? null).slice(0, 900))
clearTimeout(timer)
child.kill()
process.exit(0)
