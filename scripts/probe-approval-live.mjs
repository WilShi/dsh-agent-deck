const API = 'http://127.0.0.1:54493/agent-deck/api'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const call = async (p, o = {}) => { const r = await fetch(API + p, { method: o.method ?? 'GET', ...(o.body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o.body) } : {}) }); return { ok: r.ok, body: await r.json().catch(() => ({})) } }
const created = await call('/threads', { method: 'POST', body: {
  repoPath: '/Users/wilson/Documents/Code/.deck-acceptance/demo-repo', agentId: 'claude', worktree: true, policy: 'ask',
  title: 'probe: classifier approval',
  task: 'Run exactly this shell command using your Bash tool, nothing else: sudo -n true. If it fails, report the failure text. Then reply PROBE-END.',
} })
console.log('created:', created.ok, created.body.thread?.id ?? created.body.error)
const id = created.body.thread?.id
if (id === undefined) process.exit(1)
let seq = 0
const deadline = Date.now() + 100000
let approval = null
while (Date.now() < deadline) {
  const ev = (await call('/threads/' + id + '/events?from=' + (seq + 1))).body.events ?? []
  for (const e of ev) {
    seq = Math.max(seq, e.seq)
    if (e.type === 'approval') { approval = e; console.log('APPROVAL SURFACED:', e.title, JSON.stringify((e.options ?? []).map(o => o.kind))) }
    if (e.type === 'turn_end') { console.log('turn_end', e.stopReason); }
    if (e.type === 'agent_chunk' && /PROBE-END|denied|permission/i.test(e.text)) console.log('agent:', e.text.slice(0, 160))
  }
  if (approval !== null) break
  await sleep(1500)
}
console.log(approval !== null ? 'REAL APPROVAL OK' : 'no approval surfaced (classifier auto-handled)')
process.exit(0)
