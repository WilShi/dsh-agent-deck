/**
 * Real-agent acceptance against an installed DSH running dsh-agent-deck.
 * Usage: node scripts/acceptance.mjs
 * Env: DECK_BASE (default http://127.0.0.1:49200),
 *      DECK_REPO (default /Users/wilson/Documents/Code/.deck-acceptance/demo-repo),
 *      DECK_GH_REPO (default WilShi/agent-deck-acceptance, private test repo).
 * Environment failures (e.g. an unreachable model endpoint behind codex) are
 * classified ENV and reported separately from plugin failures.
 * Leaves threads in place for GUI inspection; writes acceptance-results.json.
 */
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { homedir } from 'node:os'

const BASE = process.env.DECK_BASE ?? 'http://127.0.0.1:49200'
const API = BASE + '/agent-deck/api'
const REPO = process.env.DECK_REPO ?? '/Users/wilson/Documents/Code/.deck-acceptance/demo-repo'
const GH_REPO = process.env.DECK_GH_REPO ?? 'WilShi/agent-deck-acceptance'
const TURN_TIMEOUT_MS = 8 * 60 * 1000
const ENV_ERROR = /stream disconnected|Reconnecting|error sending request|provider|network|Authentication required/i

const results = []
const check = (label, ok, detail = '') => {
  results.push({ label, ok, detail })
  const tag = ok === true ? 'PASS' : ok === 'env' ? 'ENV ' : 'FAIL'
  console.log(tag + ' ' + label + (detail === '' ? '' : ' — ' + String(detail).slice(0, 300)))
}
const sleep = ms => new Promise(r => setTimeout(r, ms))
const call = async (path, options = {}) => {
  const resp = await fetch(API + path, {
    method: options.method ?? 'GET',
    ...(options.body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(options.body) } : {}),
  })
  return { ok: resp.ok, status: resp.status, body: await resp.json().catch(() => ({})) }
}
const run = (argv, cwd) => new Promise((resolve, reject) => {
  const child = spawn(argv[0], argv.slice(1), { cwd, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PATH: '/opt/homebrew/bin:' + process.env.PATH } })
  let out = '', err = ''
  child.stdout.on('data', c => { out += c })
  child.stderr.on('data', c => { err += c })
  child.on('close', code => code === 0 ? resolve(out.trim()) : reject(new Error(argv.join(' ') + ' => ' + (err || out).slice(0, 300))))
})

/** Poll thread events; auto-answer approvals with the first allow option; resolve at turn end. */
async function driveTurn(id, { fromSeq = 0, answerApprovals = true } = {}) {
  const deadline = Date.now() + TURN_TIMEOUT_MS
  let seq = fromSeq
  const seenApprovals = new Set()
  const collected = []
  while (Date.now() < deadline) {
    const events = (await call('/threads/' + id + '/events?from=' + (seq + 1))).body.events ?? []
    for (const event of events) {
      seq = Math.max(seq, event.seq)
      collected.push(event)
      if (event.type === 'approval' && event.status === 'pending' && answerApprovals && !seenApprovals.has(event.approvalId)) {
        seenApprovals.add(event.approvalId)
        const option = (event.options ?? []).find(o => String(o.kind).startsWith('allow')) ?? (event.options ?? [])[0]
        if (option !== undefined) {
          const decided = await call('/approvals/' + event.approvalId + '/decide', { method: 'POST', body: { optionId: option.optionId } })
          console.log('  approval ' + event.approvalId + ' -> ' + option.optionId + ' (' + (decided.ok ? 'ok' : 'failed') + ')')
        }
      }
      if (event.type === 'turn_end') return { done: true, events: collected, stopReason: event.stopReason, seq }
      if (event.type === 'error') {
        console.log('  error event: ' + String(event.message).slice(0, 200))
        return { done: false, events: collected, seq }
      }
    }
    await sleep(1500)
  }
  return { done: false, events: collected, seq }
}

const agentText = events => events.filter(e => e.type === 'agent_chunk').map(e => e.text).join('')
const envFailure = turn => turn.events.filter(e => e.type === 'error').map(e => e.message).find(m => ENV_ERROR.test(String(m)))
/** Classify a turn result: true | 'env' | false; timeouts consult agent stderr. */
const turnOk = async (turn, id) => {
  if (turn.done) return true
  if (envFailure(turn) !== undefined) return 'env'
  if (id !== undefined) {
    const diag = await call('/threads/' + id + '/diagnostics')
    const tail = String(diag.body?.stderrTail ?? '')
    if (ENV_ERROR.test(tail)) return 'env'
  }
  return false
}

// ---------- setup ----------
const state0 = await call('/state')
check('deck API reachable', state0.ok, state0.status)
if (!state0.ok) { console.error('plugin not installed or DSH not running; aborting'); process.exit(1) }
const agents = state0.body.agents ?? []
check('claude detected', agents.some(a => a.id === 'claude' && a.available))
check('codex detected', agents.some(a => a.id === 'codex' && a.available))

try {
  await run(['gh', 'repo', 'view', GH_REPO], REPO)
  console.log('github test repo exists: ' + GH_REPO)
} catch {
  try {
    await run(['gh', 'repo', 'create', GH_REPO, '--private'], REPO)
    console.log('created private test repo: ' + GH_REPO)
  } catch (createErr) {
    if (!/Name already exists/.test(String(createErr))) throw createErr
    console.log('github test repo already exists: ' + GH_REPO)
  }
}
const ghUrl = 'https://github.com/' + GH_REPO + '.git'
try { await run(['git', 'remote', 'set-url', 'origin', ghUrl], REPO) } catch { await run(['git', 'remote', 'add', 'origin', ghUrl], REPO) }
await run(['git', 'push', '-q', '-u', 'origin', 'main'], REPO).catch(e => console.log('main push: ' + e.message))

const repoAdd = await call('/repos', { method: 'POST', body: { path: REPO } })
check('repo registered', repoAdd.ok, repoAdd.body.error)

// ---------- claude thread: edit + approval + diff + commit + push + PR ----------
const created = await call('/threads', { method: 'POST', body: {
  repoPath: REPO, agentId: 'claude', worktree: true, policy: 'ask',
  title: 'acceptance: claude edit',
  task: 'In greet.js, change the greeting word from "Hello" to "Hi" so greet returns "Hi, <name>!". Edit only greet.js. Then reply with exactly: EDIT-DONE',
} })
check('claude thread created', created.ok && created.body.thread?.id !== undefined, created.body.error)
const claudeId = created.body.thread?.id
let claudeSeq = 0
if (claudeId !== undefined) {
  check('claude worktree exists', existsSync(created.body.thread.worktree?.path ?? ''))
  const turn = await driveTurn(claudeId)
  claudeSeq = turn.seq
  check('claude turn ended', await turnOk(turn, claudeId), turn.stopReason ?? envFailure(turn) ?? 'timeout')
  check('claude streamed output', agentText(turn.events).length > 0)
  check('claude tool calls visible', turn.events.some(e => e.type === 'tool_call'))
  const diff = await call('/threads/' + claudeId + '/diff')
  check('diff shows greet.js', diff.ok && (diff.body.files ?? []).some(f => f.path === 'greet.js'), JSON.stringify(diff.body.files ?? []).slice(0, 200))
  const commit = await call('/threads/' + claudeId + '/commit', { method: 'POST', body: { message: 'acceptance: greet with Hi' } })
  check('commit ok', commit.ok && commit.body.ok === true, commit.body.error ?? commit.body.reason)
  const push = await call('/threads/' + claudeId + '/push', { method: 'POST' })
  check('push ok', push.ok && push.body.ok === true, push.body.error)
  const pr = await call('/threads/' + claudeId + '/pr', { method: 'POST', body: {
    title: 'Agent Deck acceptance: greet with Hi',
    body: 'Automated acceptance PR created by dsh-agent-deck. Safe to close.',
    base: 'main',
  } })
  check('PR created', pr.ok && /\/pull\/\d+/.test(pr.body.url ?? ''), pr.body.error ?? pr.body.url)
  if (pr.body.url !== undefined) console.log('PR: ' + pr.body.url)
}

// ---------- codex thread: new file, auto-allow ----------
const created2 = await call('/threads', { method: 'POST', body: {
  repoPath: REPO, agentId: 'codex', worktree: true, policy: 'allow',
  title: 'acceptance: codex create',
  task: 'Create a new file farewell.js exporting function bye(name) that returns "Bye, <name>!". Do not modify other files. Then reply with exactly: CREATE-DONE',
} })
check('codex thread created', created2.ok && created2.body.thread?.id !== undefined, created2.body.error)
const codexId = created2.body.thread?.id
let codexEnv = false
if (codexId !== undefined) {
  const turn2 = await driveTurn(codexId)
  const verdict = await turnOk(turn2, codexId)
  codexEnv = verdict === 'env'
  check('codex turn ended', verdict, turn2.stopReason ?? envFailure(turn2) ?? 'timeout')
  check('codex streamed output', agentText(turn2.events).length > 0 || codexEnv)
  const diff2 = await call('/threads/' + codexId + '/diff')
  const hasFarewell = (diff2.body.files ?? []).some(f => f.path === 'farewell.js') || (diff2.body.untracked ?? []).some(f => f.path === 'farewell.js')
  check('codex change visible', codexEnv ? 'env' : hasFarewell, JSON.stringify(diff2.body).slice(0, 200))
  const commit2 = await call('/threads/' + codexId + '/commit', { method: 'POST', body: { message: 'acceptance: add farewell' } })
  check('codex commit ok', codexEnv ? 'env' : (commit2.ok && commit2.body.ok === true), commit2.body.error ?? commit2.body.reason)
}

// ---------- resume after archive (session/load), still claude ----------
if (claudeId !== undefined) {
  await call('/threads/' + claudeId + '/archive', { method: 'POST' })
  await call('/threads/' + claudeId + '/unarchive', { method: 'POST' })
  const sent = await call('/threads/' + claudeId + '/prompt', { method: 'POST', body: { text: 'Reply with exactly: RESUME-OK' } })
  check('resume prompt accepted', sent.ok, sent.body.error)
  if (sent.ok) {
    const turn4 = await driveTurn(claudeId, { fromSeq: claudeSeq })
    claudeSeq = turn4.seq
    check('resume turn ended', await turnOk(turn4, claudeId), turn4.stopReason ?? 'timeout')
    check('resume answered', agentText(turn4.events).includes('RESUME-OK'), agentText(turn4.events).slice(-120))
    const resumedEvents = (await call('/threads/' + claudeId + '/events?from=0')).body.events ?? []
    check('session/load or fresh-session note', resumedEvents.some(e => e.type === 'system' && /resumed|fresh session/.test(String(e.text))))
  }
}

// ---------- handoff: claude thread -> codex (last; switches the thread's agent) ----------
if (claudeId !== undefined) {
  const handoff = await call('/threads/' + claudeId + '/handoff', { method: 'POST', body: { agentId: 'codex', note: 'Verify greet.js now says Hi and report.' } })
  check('handoff started', handoff.ok, handoff.body.error)
  if (handoff.ok) {
    const turn3 = await driveTurn(claudeId, { fromSeq: claudeSeq })
    const verdict = await turnOk(turn3, claudeId)
    check('handoff turn ended', verdict === 'env' && codexEnv ? 'env' : verdict, turn3.stopReason ?? envFailure(turn3) ?? 'timeout')
    const threadNow = (await call('/state')).body.threads.find(t => t.id === claudeId)
    check('agent switched to codex', threadNow?.agentId === 'codex')
  }
}

// ---------- persistence ----------
const dataDir = join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), 'agent-deck')
check('threads.json persisted', existsSync(join(dataDir, 'threads.json')))
check('event logs persisted', existsSync(join(dataDir, 'events', claudeId + '.jsonl')))

const failed = results.filter(r => r.ok === false)
const env = results.filter(r => r.ok === 'env')
await writeFile(new URL('../acceptance-results.json', import.meta.url), JSON.stringify({ at: new Date().toISOString(), base: BASE, results }, null, 2))
console.log('\n' + (failed.length === 0 ? 'ACCEPTANCE OK' : 'ACCEPTANCE FAILED: ' + failed.length + ' of ' + results.length) + (env.length > 0 ? ' (' + env.length + ' environment-limited: ' + env.map(e => e.label).join(', ') + ')' : ''))
process.exit(failed.length === 0 ? 0 : 1)
