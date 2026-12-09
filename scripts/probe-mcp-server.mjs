import { spawn } from 'node:child_process'
const p = spawn(process.execPath, ['scripts/deck-mcp-server.mjs'], { env: { ...process.env, DECK_BASE: process.env.DECK_BASE ?? 'http://127.0.0.1:54861' }, cwd: process.cwd() })
let buf = ''
p.stdout.on('data', d => {
  buf += d.toString()
  let idx
  while ((idx = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, idx).trim()
    buf = buf.slice(idx + 1)
    if (line === '') continue
    let j
    try { j = JSON.parse(line) } catch { continue }
    if (j.id === 1) p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }) + '\n')
    if (j.id === 2) { console.log('TOOLS:', (j.result?.tools ?? []).map(t => t.name).join(',')); p.kill(); process.exit(0) }
  }
})
p.stderr.on('data', d => console.log('ERR:', d.toString().slice(0, 200)))
p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'probe', version: '0' } } }) + '\n')
setTimeout(() => { console.log('TIMEOUT'); p.kill(); process.exit(1) }, 9000)
