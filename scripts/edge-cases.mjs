const API = (process.env.DECK_BASE ?? 'http://127.0.0.1:54493') + '/agent-deck/api'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const call = async (p, o = {}) => { const r = await fetch(API + p, { method: o.method ?? 'GET', ...(o.body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o.body) } : {}) }); return { ok: r.ok, status: r.status, body: await r.json().catch(() => ({})) } }
const results = []
const check = (label, ok, detail = '') => { results.push({ label, ok }); console.log((ok ? 'PASS' : 'FAIL') + ' ' + label + (detail ? ' — ' + String(detail).slice(0, 140) : '')) }
const REPO = '/Users/wilson/Documents/Code/.deck-acceptance/demo-repo'

// running turn + approval pending via Manual mode sleep task
const created = await call('/threads', { method: 'POST', body: { repoPath: REPO, agentId: 'claude', worktree: true, policy: 'ask', mode: 'default', title: 'edge: cancel', task: 'Create a file named edge.txt containing exactly: edge. Do nothing else. Then reply EDGE-DONE.' } })
const id = created.body.thread?.id
check('edge thread created', id !== undefined, created.body.error)
let approval = null
for (let i = 0; i < 40 && approval === null; i++) {
  await sleep(1000)
  const ev = (await call('/threads/' + id + '/events?from=0')).body.events ?? []
  approval = ev.find(e => e.type === 'approval' && e.status === 'pending') ?? null
}
check('approval pending during run', approval !== null)
const doublePrompt = await call('/threads/' + id + '/prompt', { method: 'POST', body: { text: 'second prompt while running' } })
check('prompt while running rejected', doublePrompt.status === 400, doublePrompt.body.error)
const handoffRunning = await call('/threads/' + id + '/handoff', { method: 'POST', body: { agentId: 'codex' } })
check('handoff while running rejected', handoffRunning.status === 400, handoffRunning.body.error)
const cancelled = await call('/threads/' + id + '/cancel', { method: 'POST' })
check('cancel accepted', cancelled.ok)
await sleep(3000)
const evAfter = (await call('/threads/' + id + '/events?from=0')).body.events ?? []
check('turn ended cancelled', evAfter.some(e => e.type === 'turn_end' && e.stopReason === 'cancelled'), JSON.stringify(evAfter.filter(e => e.type === 'turn_end').map(e => e.stopReason)))
check('pending approval cancelled', evAfter.some(e => e.type === 'approval_decided' && e.outcome === 'cancelled'))
// archived guards
await call('/threads/' + id + '/archive', { method: 'POST' })
const archPrompt = await call('/threads/' + id + '/prompt', { method: 'POST', body: { text: 'x' } })
check('archived prompt rejected', archPrompt.status === 400, archPrompt.body.error)
const archMode = await call('/threads/' + id + '/mode', { method: 'POST', body: { modeId: 'auto' } })
check('archived mode rejected (expect 400)', archMode.status === 400, archMode.status + ' ' + (archMode.body.error ?? ''))
await call('/threads/' + id + '/unarchive', { method: 'POST' })
// nothing to commit
const nothing = await call('/threads/' + id + '/commit', { method: 'POST', body: { message: 'empty' } })
check('nothing-to-commit handled', nothing.ok && nothing.body.ok === false && nothing.body.reason === 'nothing-to-commit', JSON.stringify(nothing.body).slice(0, 120))
// invalid repo
const badRepo = await call('/repos', { method: 'POST', body: { path: '/nonexistent/path/xyz' } })
check('invalid repo rejected', badRepo.status === 400)
// unknown thread
const unknown = await call('/threads/th_doesnotexist/diff')
check('unknown thread 400', unknown.status === 400)
// delete keepWorktree
const del = await call('/threads/' + id + '?keepWorktree=true', { method: 'DELETE' })
check('delete keepWorktree', del.ok)
const wt = created.body.thread?.worktree?.path
const fs = await import('node:fs')
check('worktree kept', fs.existsSync(wt))
const imgOk = await fetch(API + '/fs/file?path=' + encodeURIComponent('/Users/wilson/Documents/Code/.deck-acceptance/demo-repo/swatch.png'))
check('workspace image served', imgOk.status === 200 && (imgOk.headers.get('content-type') ?? '').includes('image/png'))
const imgOut = await fetch(API + '/fs/file?path=' + encodeURIComponent('/etc/passwd'))
check('image outside workspace rejected', imgOut.status === 400)
const imgTxt = await fetch(API + '/fs/file?path=' + encodeURIComponent('/Users/wilson/Documents/Code/.deck-acceptance/demo-repo/greet.js'))
check('non-image rejected', imgTxt.status === 400)
const cfgRead = await call('/agents/claude/config?path=' + encodeURIComponent('/Users/wilson/.claude/settings.json'))
check('config read whitelisted', cfgRead.ok && typeof cfgRead.body.content === 'string')
const cfgBad = await call('/agents/claude/config?path=' + encodeURIComponent('/etc/passwd'))
check('config read outside whitelist rejected', cfgBad.status === 400)
const cfgRestore = await call('/agents/codex/config/restore', { method: 'POST', body: { path: '/Users/wilson/.codex/config.toml' } })
check('restore without backup rejected', cfgRestore.status === 400)
const tbCreated = await call('/threads', { method: 'POST', body: { repoPath: REPO, agentId: 'claude', worktree: true, policy: 'allow', title: 'edge: term+branch', task: 'reply TB-OK' } })
const tbId = tbCreated.body.thread?.id
const termW = await call('/threads/' + tbId + '/term', { method: 'POST', body: { line: 'echo deck-term-ok && pwd' } })
check('term write ok', termW.ok)
await new Promise(r => setTimeout(r, 1200))
const termR = await call('/threads/' + tbId + '/term?from=0')
check('term output contains marker', termR.ok && /deck-term-ok/.test(termR.body.text))
const termK = await call('/threads/' + tbId + '/term/kill', { method: 'POST', body: {} })
check('term kill ok', termK.ok)
const brInfo = await call('/threads/' + tbId + '/branch')
check('branch info current', brInfo.ok && typeof brInfo.body.current === 'string')
const brNew = await call('/threads/' + tbId + '/branch', { method: 'POST', body: { name: 'deck-edge-' + Date.now(), create: true } })
check('branch create+switch', brNew.ok)
const brBack = await call('/threads/' + tbId + '/branch', { method: 'POST', body: { name: brInfo.body.current, create: false } })
check('branch switch back', brBack.ok)
const brBad = await call('/threads/' + tbId + '/branch', { method: 'POST', body: { name: 'bad name!', create: false } })
check('invalid branch rejected', brBad.status === 400)
const credSet = await call('/credentials/set', { method: 'POST', body: { ref: 'deck-edge-test', value: 'v1' } })
check('credential set', credSet.ok)
const credDesc = await call('/credentials/describe?ref=deck-edge-test')
check('credential describe configured', credDesc.ok && credDesc.body.configured === true)
const credRes = await call('/credentials/resolve?ref=deck-edge-test')
check('credential resolve present', credRes.ok && credRes.body.present === true)
const credUnset = await call('/credentials/unset', { method: 'POST', body: { ref: 'deck-edge-test' } })
check('credential unset', credUnset.ok)
const credDesc2 = await call('/credentials/describe?ref=deck-edge-test')
check('credential gone after unset', credDesc2.ok && credDesc2.body.configured === false)
const credBad = await call('/credentials/set', { method: 'POST', body: { ref: 'bad ref!', value: 'x' } })
check('invalid credential ref rejected', credBad.status === 400)
const mcpCallBad = await call('/mcp/call', { method: 'POST', body: { server: 'agent-deck', tool: 'deck_create_thread', args: {} } })
check('mcp bridge write tool rejected', mcpCallBad.status === 400 || /read-only/.test(JSON.stringify(mcpCallBad.body)))
const failed = results.filter(r => !r.ok)
console.log(failed.length === 0 ? 'EDGES OK' : 'EDGES FAILED: ' + failed.map(f => f.label).join(', '))
process.exit(0)
