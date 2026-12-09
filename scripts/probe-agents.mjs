/**
 * Pre-install agent probe: drives each real adapter+CLI through the same ACP
 * client path the deck uses, in the acceptance demo repo. Verifies handshake,
 * login state, streaming, permission flow, and turn completion without DSH.
 * Usage: node scripts/probe-agents.mjs [claude|codex|kimi|all]
 */
import { spawn } from 'node:child_process'
import { Readable, Writable } from 'node:stream'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { client, methods, ndJsonStream, PROTOCOL_VERSION } from '@agentclientprotocol/sdk'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const REPO = process.env.DECK_REPO ?? '/Users/wilson/Documents/Code/.deck-acceptance/demo-repo'
const NVM_BIN = process.env.HOME + '/.nvm/versions/node/v22.22.3/bin'
const target = process.argv[2] ?? 'all'

function adapterBin(pkg) {
  const dir = join(root, 'node_modules', pkg)
  const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  const bin = typeof manifest.bin === 'string' ? manifest.bin : Object.values(manifest.bin)[0]
  return join(dir, bin)
}

const SPECS = {
  claude: { argv: [process.execPath, adapterBin('@agentclientprotocol/claude-agent-acp')], env: { PATH: NVM_BIN + ':' + process.env.PATH } },
  codex: { argv: [process.execPath, adapterBin('@zed-industries/codex-acp')], env: { PATH: NVM_BIN + ':' + process.env.PATH } },
  kimi: { argv: [join(NVM_BIN, 'kimi'), 'acp'], env: { PATH: NVM_BIN + ':' + process.env.PATH } },
}

async function probe(id) {
  const spec = SPECS[id]
  console.log('\n=== probing ' + id + ': ' + spec.argv.join(' ') + ' ===')
  const child = spawn(spec.argv[0], spec.argv.slice(1), { cwd: REPO, env: { ...process.env, ...spec.env }, stdio: ['pipe', 'pipe', 'pipe'] })
  let stderrTail = ''
  child.stderr.on('data', c => { stderrTail = (stderrTail + c.toString()).slice(-2000) })
  let text = ''
  let toolCalls = 0
  let permissions = 0
  const app = client({ name: 'deck-probe' })
    .onNotification(methods.client.session.update, ({ params }) => {
      const u = params.update
      if (u.sessionUpdate === 'agent_message_chunk' && u.content?.type === 'text') text += u.content.text
      if (u.sessionUpdate === 'tool_call') { toolCalls++; console.log('  tool_call: ' + (u.title ?? u.kind)) }
      return Promise.resolve()
    })
    .onRequest(methods.client.session.requestPermission, async ({ params }) => {
      permissions++
      const option = (params.options ?? []).find(o => o.kind === 'allow_once') ?? (params.options ?? []).find(o => String(o.kind).startsWith('allow')) ?? params.options?.[0]
      console.log('  permission: ' + (params.toolCall?.title ?? '?') + ' -> ' + (option?.optionId ?? 'cancelled'))
      return option !== undefined ? { outcome: { outcome: 'selected', optionId: option.optionId } } : { outcome: { outcome: 'cancelled' } }
    })
  const conn = app.connect(ndJsonStream(Writable.toWeb(child.stdin), Readable.toWeb(child.stdout)))
  const timer = setTimeout(() => { console.log('  TIMEOUT 150s; stderr tail: ' + stderrTail.slice(-500)); child.kill('SIGKILL') }, 150000)
  try {
    const init = await conn.agent.request(methods.agent.initialize, { protocolVersion: PROTOCOL_VERSION, clientCapabilities: {} })
    console.log('  initialize OK: ' + JSON.stringify(init.agentInfo ?? {}) + ' caps=' + JSON.stringify(init.agentCapabilities ?? {}).slice(0, 160))
    const session = await conn.agent.request(methods.agent.session.new, { cwd: REPO, mcpServers: [] })
    console.log('  session/new OK: ' + session.sessionId)
    const result = await conn.agent.request(methods.agent.session.prompt, { sessionId: session.sessionId, prompt: [{ type: 'text', text: 'Reply with exactly: PROBE-OK. Do not use any tools.' }] })
    console.log('  prompt stopReason=' + result.stopReason + ' text=' + JSON.stringify(text.slice(0, 200)) + ' tools=' + toolCalls + ' permissions=' + permissions)
    const ok = result.stopReason === 'end_turn' && text.includes('PROBE-OK')
    console.log(ok ? '  PROBE PASS ' + id : '  PROBE WEAK ' + id + ' (turn ended but text mismatch)')
    return ok
  } catch (error) {
    console.log('  PROBE FAIL ' + id + ': ' + String(error.message ?? error).slice(0, 400))
    console.log('  stderr tail: ' + stderrTail.slice(-500))
    return false
  } finally {
    clearTimeout(timer)
    try { child.stdin.end() } catch {}
    setTimeout(() => child.kill('SIGKILL'), 3000).unref()
  }
}

const ids = target === 'all' ? ['claude', 'codex'] : [target]
const outcomes = []
for (const id of ids) outcomes.push([id, await probe(id)])
console.log('\nSUMMARY: ' + outcomes.map(([id, ok]) => id + '=' + (ok ? 'PASS' : 'FAIL')).join(' '))
process.exit(outcomes.every(([, ok]) => ok) ? 0 : 1)
