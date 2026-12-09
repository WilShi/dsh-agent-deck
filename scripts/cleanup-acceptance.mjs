const base = process.env.DECK_BASE ?? 'http://127.0.0.1:54861'
const API = base + '/agent-deck/api'
const st = await (await fetch(API + '/state')).json()
const kill = st.threads.filter(t => /^(edge:|probe-|Reply GUI-OK|p2:|fork:)/.test(t.title))
for (const t of kill) {
  const r = await fetch(API + '/threads/' + t.id, { method: 'DELETE' })
  console.log('del', t.title.slice(0, 24), r.status)
}
console.log('deleted', kill.length)
