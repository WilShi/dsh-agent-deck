const API = (process.env.DECK_BASE ?? 'http://127.0.0.1:54493') + '/agent-deck/api'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const call = async (p, o = {}) => { const r = await fetch(API + p, { method: o.method ?? 'GET', ...(o.body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o.body) } : {}) }); return { ok: r.ok, status: r.status, body: await r.json().catch(() => ({})) } }
const created = await call('/threads', { method: 'POST', body: { repoPath: '/Users/wilson/Documents/Code/.deck-acceptance/plain-dir', agentId: 'claude', worktree: true, policy: 'allow', title: 'non-git dir turn', task: 'Create note.txt containing: plain. Then reply PLAIN-DONE.' } })
const th = created.body.thread
console.log('thread isGit:', th?.isGit, 'worktree:', th?.worktree, 'cwd:', th?.cwd)
let done = false
for (let i = 0; i < 50 && !done; i++) { await sleep(1500); const ev = (await call('/threads/' + th.id + '/events?from=0')).body.events ?? []; done = ev.some(e => e.type === 'turn_end') }
console.log('turn done:', done)
const diff = await call('/threads/' + th.id + '/diff')
console.log('diff notGit:', diff.body.notGit === true)
const commit = await call('/threads/' + th.id + '/commit', { method: 'POST', body: { message: 'x' } })
console.log('commit rejected:', commit.status === 400, commit.body.error)
const fs = await import('node:fs')
console.log('note.txt exists:', fs.existsSync('/Users/wilson/Documents/Code/.deck-acceptance/plain-dir/note.txt'))
process.exit(0)
