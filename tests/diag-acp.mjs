import { spawn } from 'node:child_process'
import { Readable, Writable } from 'node:stream'
import { client, methods, ndJsonStream, PROTOCOL_VERSION } from '@agentclientprotocol/sdk'
const child = spawn(process.execPath, ['tests/fixtures/fake-acp-agent.mjs'], { stdio: ['pipe', 'pipe', 'pipe'] })
child.stderr.on('data', c => console.error('CHILD STDERR:', c.toString()))
const app = client({ name: 'diag' }).onNotification(methods.client.session.update, ({ params }) => {
  console.log('UPDATE:', JSON.stringify(params.update).slice(0, 120))
  return Promise.resolve()
})
const conn = app.connect(ndJsonStream(Writable.toWeb(child.stdin), Readable.toWeb(child.stdout)))
const timer = setTimeout(() => { console.log('TIMEOUT'); child.kill(); process.exit(1) }, 8000)
try {
  const init = await conn.agent.request(methods.agent.initialize, { protocolVersion: PROTOCOL_VERSION, clientCapabilities: {} })
  console.log('INIT OK:', JSON.stringify(init).slice(0, 200))
  const session = await conn.agent.request(methods.agent.session.new, { cwd: process.cwd(), mcpServers: [] })
  console.log('SESSION OK:', JSON.stringify(session))
  clearTimeout(timer)
  child.kill()
  process.exit(0)
} catch (e) {
  console.log('ERR:', String(e))
  clearTimeout(timer)
  child.kill()
  process.exit(1)
}
