/**
 * Acceptance sections independent of the mode/diagnostics host update:
 * session resume after archive, and cross-agent handoff into a working agent.
 */
const API = (process.env.DECK_BASE ?? 'http://127.0.0.1:54493') + '/agent-deck/api'
const REPO = '/Users/wilson/Documents/Code/.deck-acceptance/demo-repo'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const call = async (path, options = {}) => {
  const resp = await fetch(API + path, { method: options.method ?? 'GET', ...(options.body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(options.body) } : {}) })
  return { ok: resp.ok, body: await resp.json().catch(() => ({})) }
}
const results = []
const check = (label, ok, detail = '') => { results.push({ label, ok }); console.log((ok ? 'PASS' : 'FAIL') + ' ' + label + (detail ? ' — ' + String(detail).slice(0, 200) : '')) }
async function drive(id, fromSeq, ms = 5 * 60 * 1000) {
  const deadline = Date.now() + ms
  let seq = fromSeq
  const events = []
  while (Date.now() < deadline) {
    const batch = (await call('/threads/' + id + '/events?from=' + (seq + 1))).body.events ?? []
    for (const e of batch) { seq = Math.max(seq, e.seq); events.push(e); if (e.type === 'turn_end') return { done: true, events, seq } }
    await sleep(1200)
  }
  return { done: false, events, seq }
}
const text = events => events.filter(e => e.type === 'agent_chunk').map(e => e.text).join('')

// --- resume: existing idle claude thread from acceptance run 2 ---
const state = await call('/state')
const claudeThread = state.body.threads.find(t => t.agentId === 'claude' && t.status === 'idle' && t.title.includes('claude edit'))
check('resume candidate found', claudeThread !== undefined)
if (claudeThread !== undefined) {
  const id = claudeThread.id
  const before = (await call('/threads/' + id + '/events?from=0')).body.events ?? []
  const seqBefore = Math.max(...before.map(e => e.seq), 0)
  await call('/threads/' + id + '/archive', { method: 'POST' })
  await call('/threads/' + id + '/unarchive', { method: 'POST' })
  const sent = await call('/threads/' + id + '/prompt', { method: 'POST', body: { text: 'Reply with exactly: RESUME-OK' } })
  check('resume prompt accepted', sent.ok, sent.body.error)
  const turn = await drive(id, seqBefore)
  check('resume turn ended', turn.done, turn.events.find(e => e.type === 'error')?.message ?? 'timeout')
  check('resume answered', text(turn.events).includes('RESUME-OK'), text(turn.events).slice(-100))
  const all = (await call('/threads/' + id + '/events?from=0')).body.events ?? []
  check('session/load resume note', all.some(e => e.type === 'system' && /resumed previous agent session/.test(String(e.text))))
}

// --- handoff: codex thread (no task) -> claude works in same worktree ---
const created = await call('/threads', { method: 'POST', body: { repoPath: REPO, agentId: 'codex', worktree: true, policy: 'allow', title: 'acceptance: handoff source' } })
check('handoff source created', created.ok && created.body.thread?.id !== undefined, created.body.error)
if (created.body.thread?.id !== undefined) {
  const id = created.body.thread.id
  const wt = created.body.thread.worktree?.path
  // let the codex connection establish, then hand off
  await sleep(4000)
  const handoff = await call('/threads/' + id + '/handoff', { method: 'POST', body: { agentId: 'claude', note: 'You took over this worktree. Reply with exactly: HANDOFF-OK' } })
  check('handoff started', handoff.ok, handoff.body.error)
  if (handoff.ok) {
    const turn = await drive(id, 0)
    check('handoff turn ended', turn.done, turn.events.find(e => e.type === 'error')?.message ?? 'timeout')
    check('handoff answered by claude', text(turn.events).includes('HANDOFF-OK'), text(turn.events).slice(-100))
    const now = (await call('/state')).body.threads.find(t => t.id === id)
    check('agent switched to claude', now?.agentId === 'claude')
    check('worktree preserved', now?.worktree?.path === wt)
    check('handoff event logged', turn.events.some(e => e.type === 'handoff' && e.from === 'codex' && e.to === 'claude'))
  }
}
const failed = results.filter(r => !r.ok)
console.log(failed.length === 0 ? 'SECTIONS OK' : 'SECTIONS FAILED: ' + failed.map(f => f.label).join(', '))
process.exit(failed.length === 0 ? 0 : 1)
