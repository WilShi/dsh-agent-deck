/**
 * Minimal ACP agent over stdio for host smoke tests. Speaks JSON-RPC 2.0
 * NDJSON: initialize, session/new, session/load, session/prompt (streams
 * chunks, a tool call, a plan, and one permission request), session/cancel.
 */
import { createInterface } from 'node:readline'

const rl = createInterface({ input: process.stdin })
let sessionId = 'fake-session-1'
let nextId = 100
const pending = new Map()
let cancelled = false

const send = message => process.stdout.write(JSON.stringify(message) + '\n')
const notify = (method, params) => send({ jsonrpc: '2.0', method, params })
const respond = (id, result) => send({ jsonrpc: '2.0', id, result })
const request = (method, params) => new Promise(resolve => {
  const id = nextId++
  pending.set(id, resolve)
  send({ jsonrpc: '2.0', id, method, params })
})
const chunk = text => notify('session/update', { sessionId, update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text } } })

async function runTurn(promptText) {
  cancelled = false
  chunk('Working on: ' + promptText.slice(0, 60) + '\n')
  notify('session/update', { sessionId, update: { sessionUpdate: 'agent_thought_chunk', content: { type: 'text', text: 'thinking about the task' } } })
  notify('session/update', { sessionId, update: { sessionUpdate: 'plan', entries: [
    { content: 'inspect files', priority: 'high', status: 'completed' },
    { content: 'make change', priority: 'high', status: 'in_progress' },
  ] } })
  notify('session/update', { sessionId, update: { sessionUpdate: 'tool_call', toolCallId: 'tc-1', title: 'Write greet.js', kind: 'edit', status: 'pending', locations: [{ path: process.cwd() + '/greet.js' }] } })
  const answer = await request('session/request_permission', {
    sessionId,
    toolCall: { toolCallId: 'tc-1', title: 'Write greet.js', kind: 'edit', rawInput: { path: 'greet.js' } },
    options: [
      { optionId: 'allow-once', name: 'Allow once', kind: 'allow_once' },
      { optionId: 'reject-once', name: 'Reject', kind: 'reject_once' },
    ],
  })
  const allowed = answer?.outcome?.outcome === 'selected' && String(answer.outcome.optionId).startsWith('allow')
  if (allowed) {
    const fs = await import('node:fs/promises')
    await fs.writeFile(process.cwd() + '/greet.js', 'export function greet(name) {\n  return "Hi, " + name + "!"\n}\n')
  }
  notify('session/update', { sessionId, update: { sessionUpdate: 'tool_call_update', toolCallId: 'tc-1', status: allowed ? 'completed' : 'failed', content: [{ type: 'diff', path: 'greet.js', oldText: 'Hello', newText: 'Hi' }] } })
  chunk(allowed ? 'Done: updated greet.js' : 'Denied: no changes made')
  respond.turn = true
  return { stopReason: cancelled ? 'cancelled' : 'end_turn' }
}

rl.on('line', async line => {
  if (line.trim() === '') return
  let message
  try { message = JSON.parse(line) } catch { return }
  if (message.method === undefined && message.id !== undefined && pending.has(message.id)) {
    const resolve = pending.get(message.id)
    pending.delete(message.id)
    resolve(message.result ?? message.error)
    return
  }
  switch (message.method) {
    case 'initialize':
      respond(message.id, { protocolVersion: 1, agentCapabilities: { loadSession: true }, agentInfo: { name: 'fake-agent', version: '0.0.1' } })
      break
    case 'session/new':
      sessionId = 'fake-session-' + String(message.id)
      respond(message.id, { sessionId, modes: { currentModeId: 'auto', availableModes: [{ id: 'auto', name: 'Auto' }, { id: 'default', name: 'Manual' }] } })
      break
    case 'session/fork':
      respond(message.id, { sessionId: 'forked-' + String(message.id) })
      break
    case 'session/set_mode':
      notify('session/update', { sessionId, update: { sessionUpdate: 'current_mode_update', currentModeId: message.params.modeId } })
      respond(message.id, {})
      break
    case 'session/load':
      sessionId = message.params.sessionId
      chunk('[replayed] earlier work')
      respond(message.id, {})
      break
    case 'session/prompt': {
      const text = (message.params.prompt ?? []).map(p => p.text ?? '').join('')
      const result = await runTurn(text)
      respond(message.id, result)
      break
    }
    case 'session/cancel':
      cancelled = true
      break
    default:
      if (message.id !== undefined) respond(message.id, {})
      break
  }
})
