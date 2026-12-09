const API = (process.env.DECK_BASE ?? 'http://127.0.0.1:54493') + '/agent-deck/api'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const call = async (p, o = {}) => { const r = await fetch(API + p, { method: o.method ?? 'GET', ...(o.body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o.body) } : {}) }); return { ok: r.ok, status: r.status, body: await r.json().catch(() => ({})) } }
const created = await call('/threads', { method: 'POST', body: { repoPath: '/Users/wilson/Documents/Code/.deck-acceptance/demo-repo', agentId: 'claude', worktree: true, policy: 'allow', title: 'p2: checkpoint+model', task: 'Create p2.txt containing: p2. Then reply P2-DONE.' } })
const id = created.body.thread?.id
console.log('thread:', id)
let done = false
for (let i = 0; i < 60 && !done; i++) { await sleep(1500); const ev = (await call('/threads/' + id + '/events?from=0')).body.events ?? []; done = ev.some(e => e.type === 'turn_end') }
console.log('turn done:', done)
const diff = await call('/threads/' + id + '/diff')
console.log('turns:', JSON.stringify(diff.body.turns ?? null))
const range = await call('/threads/' + id + '/diff?to=1')
console.log('range diff files:', JSON.stringify((range.body.files ?? []).map(f => f.path)), 'range:', JSON.stringify(range.body.range ?? null))
const th = (await call('/state')).body.threads.find(t => t.id === id)
const modelOpt = (th.configOptions ?? []).find(o => o.category === 'model')
console.log('model options:', JSON.stringify((modelOpt?.options ?? []).slice(0, 3).map(o => o.value)))
if (modelOpt !== undefined) {
  const target = (modelOpt.options ?? []).find(o => o.value !== modelOpt.currentValue)
  if (target !== undefined) {
    const setM = await call('/threads/' + id + '/model', { method: 'POST', body: { value: target.value } })
    console.log('model set:', setM.ok, setM.body.thread?.currentModel)
  }
}
process.exit(0)
