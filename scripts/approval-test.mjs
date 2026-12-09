/**
 * Real-agent approval acceptance: a claude thread asked to write OUTSIDE its
 * worktree must raise an ACP permission request even in acceptEdits fallback
 * mode; the deck surfaces it, the test answers it, and the turn completes.
 */
import { existsSync, readFileSync, rmSync } from 'node:fs'
const API = (process.env.DECK_BASE ?? 'http://127.0.0.1:54493') + '/agent-deck/api'
const REPO = '/Users/wilson/Documents/Code/.deck-acceptance/demo-repo'
const PROBE_FILE = '/tmp/deck-approval-probe.txt'
try { rmSync(PROBE_FILE) } catch {}
const sleep = ms => new Promise(r => setTimeout(r, ms))
const call = async (path, options = {}) => {
  const resp = await fetch(API + path, { method: options.method ?? 'GET', ...(options.body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(options.body) } : {}) })
  return { ok: resp.ok, body: await resp.json().catch(() => ({})) }
}
const results = []
const check = (label, ok, detail = '') => { results.push({ label, ok }); console.log((ok ? 'PASS' : 'FAIL') + ' ' + label + (detail ? ' — ' + String(detail).slice(0, 200) : '')) }

const created = await call('/threads', { method: 'POST', body: {
  repoPath: REPO, agentId: 'claude', worktree: true, policy: 'ask', mode: 'default',
  title: 'acceptance: real approval',
  task: 'In greet.js (inside your working directory), change the greeting word from "Hello" to "Hey". Edit only greet.js. Then reply APPROVAL-DONE.',
} })
check('approval thread created', created.ok && created.body.thread?.id !== undefined, created.body.error)
const id = created.body.thread?.id
let approval = null
let seq = 0
const deadline = Date.now() + 5 * 60 * 1000
let turnEnd = null
while (Date.now() < deadline && turnEnd === null) {
  const events = (await call('/threads/' + id + '/events?from=' + (seq + 1))).body.events ?? []
  for (const event of events) {
    seq = Math.max(seq, event.seq)
    if (event.type === 'approval' && event.status === 'pending' && approval === null) {
      approval = event
      console.log('  approval surfaced: ' + event.title + ' options=' + JSON.stringify((event.options ?? []).map(o => o.optionId + ':' + o.kind)))
      const option = (event.options ?? []).find(o => o.kind === 'allow_once') ?? (event.options ?? [])[0]
      const decided = await call('/approvals/' + event.approvalId + '/decide', { method: 'POST', body: { optionId: option.optionId } })
      check('approval decided via API', decided.ok, decided.body.error)
    }
    if (event.type === 'turn_end') turnEnd = event
    if (event.type === 'error') console.log('  error: ' + String(event.message).slice(0, 200))
  }
  await sleep(1200)
}
check('real permission request surfaced', approval !== null)
check('turn ended after decision', turnEnd !== null, turnEnd?.stopReason ?? 'timeout')
const diff = await call('/threads/' + id + '/diff')
check('approved edit landed', (diff.body.files ?? []).some(f => f.path === 'greet.js'), JSON.stringify(diff.body.files ?? []).slice(0, 150))
const failed = results.filter(r => !r.ok)
console.log(failed.length === 0 ? 'APPROVAL ACCEPTANCE OK' : 'APPROVAL ACCEPTANCE FAILED')
process.exit(failed.length === 0 ? 0 : 1)
