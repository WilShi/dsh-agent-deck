/**
 * Host composition smoke: boots apply() against a fake ctx (real subprocess
 * semantics via node:child_process), serves the API on an ephemeral port, and
 * exercises the full thread lifecycle with the fake ACP agent: create ->
 * stream -> approval -> turn end -> diff -> commit -> push -> delete, plus
 * persistence, SSE frames, and the chat tools.
 */
import { spawn as nodeSpawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, rm, writeFile, mkdir, realpath } from 'node:fs/promises'
import http from 'node:http'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { apply } from '../src/host/index.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const failures = []
const check = (label, ok, detail = '') => {
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + label + (detail === '' ? '' : ' — ' + detail))
  if (!ok) failures.push(label)
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

function fakeSpawn(spec) {
  const child = nodeSpawn(spec.argv[0], spec.argv.slice(1), {
    cwd: spec.cwd,
    env: { ...process.env, ...spec.env },
    stdio: [spec.stdio?.stdin === 'pipe' ? 'pipe' : 'ignore', 'pipe', 'pipe'],
  })
  const done = new Promise(resolve => child.on('close', (exitCode, signal) => resolve({ exitCode, signal })))
  return {
    stdin: child.stdin, stdout: child.stdout, stderr: child.stderr, done,
    terminate() {
      child.kill('SIGTERM')
      const timer = setTimeout(() => child.kill('SIGKILL'), spec.graceMs ?? 3000)
      timer.unref()
      void done.then(() => clearTimeout(timer))
    },
    waitForExit() { return done },
  }
}

async function resolveExecutable(command) {
  if (command.startsWith('/')) {
    if (existsSync(command)) return command
    throw new Error('not found: ' + command)
  }
  for (const dir of (process.env.PATH ?? '').split(':')) {
    const candidate = join(dir, command)
    if (existsSync(candidate)) return candidate
  }
  throw new Error('not found on PATH: ' + command)
}

const temp = await realpath(await mkdtemp(join(tmpdir(), 'deck-smoke-')))
const dataDir = join(temp, 'data')
const repo = join(temp, 'repo')
const bare = join(temp, 'remote.git')
const run = (argv, cwd) => new Promise((resolve, reject) => {
  const child = nodeSpawn(argv[0], argv.slice(1), { cwd, stdio: ['ignore', 'pipe', 'pipe'] })
  let out = '', err = ''
  child.stdout.on('data', c => { out += c })
  child.stderr.on('data', c => { err += c })
  child.on('close', code => code === 0 ? resolve(out) : reject(new Error(argv.join(' ') + ': ' + err)))
})
await mkdir(repo, { recursive: true })
await run(['git', 'init', '-q', '-b', 'main'], repo)
await run(['git', 'config', 'user.name', 'Smoke'], repo)
await run(['git', 'config', 'user.email', 'smoke@example.com'], repo)
await writeFile(join(repo, 'greet.js'), 'export function greet(name) {\n  return "Hello, " + name + "!"\n}\n')
await run(['git', 'add', '-A'], repo)
await run(['git', 'commit', '-qm', 'init'], repo)
await run(['git', 'init', '-q', '--bare', bare], temp)
await run(['git', 'remote', 'add', 'origin', bare], repo)
await run(['git', 'push', '-q', '-u', 'origin', 'main'], repo)

const routes = []
const tools = new Map()
const disposers = []
const ctx = {
  subprocess: { spawn: fakeSpawn, resolveExecutable },
  webServer: { register(route) { routes.push(route); return () => { const i = routes.indexOf(route); if (i >= 0) routes.splice(i, 1) } } },
  tools: { register(tool) { tools.set(tool.name, tool); return () => tools.delete(tool.name) } },
  effect(callback) { const disposer = callback(); if (disposer !== undefined) disposers.push(disposer); return disposer },
  get() { return undefined },
}

apply(ctx, {
  dataDir,
  customAgents: [{ id: 'fake', name: 'Fake Agent', command: process.execPath, args: [join(root, 'tests/fixtures/fake-acp-agent.mjs')] }],
})

const server = http.createServer((req, res) => {
  const route = routes.find(r => req.url.startsWith(r.path))
  if (route === undefined) { res.writeHead(404); res.end(); return }
  void route.handler(req, res)
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port + '/agent-deck/api'
const call = async (path, options = {}) => {
  const resp = await fetch(base + path, {
    method: options.method ?? 'GET',
    ...(options.body !== undefined ? { headers: { 'Content-Type': 'application/json', 'Origin': 'http://127.0.0.1:' + server.address().port }, body: JSON.stringify(options.body) } : { headers: { 'Origin': 'http://127.0.0.1:' + server.address().port } }),
  })
  return { ok: resp.ok, status: resp.status, body: await resp.json().catch(() => ({})) }
}

// SSE listener
const frames = []
const sseReq = http.get(base + '/events', { headers: { 'Origin': 'http://127.0.0.1:' + server.address().port } }, res => {
  res.setEncoding('utf8')
  let buffer = ''
  res.on('data', chunk => {
    buffer += chunk
    let index
    while ((index = buffer.indexOf('\n\n')) >= 0) {
      const frame = buffer.slice(0, index)
      buffer = buffer.slice(index + 2)
      for (const line of frame.split('\n')) {
        if (line.startsWith('data: ')) { try { frames.push(JSON.parse(line.slice(6))) } catch {} }
      }
    }
  })
})
await sleep(300)

try {
  let state = await call('/state')
  check('state endpoint', state.ok && Array.isArray(state.body.threads))
  for (let i = 0; i < 40 && !state.body.agents.some(a => a.id === 'fake' && a.available); i++) {
    await sleep(100)
    state = await call('/state')
  }
  check('custom agent detected', state.body.agents.some(a => a.id === 'fake' && a.available))

  const repoAdd = await call('/repos', { method: 'POST', body: { path: repo } })
  check('repo registered', repoAdd.ok && repoAdd.body.path === repo)

  const created = await call('/threads', { method: 'POST', body: { repoPath: repo, agentId: 'fake', task: 'update the greeting', worktree: true, policy: 'ask' } })
  check('thread created', created.ok && created.body.thread?.id !== undefined, JSON.stringify(created.body).slice(0, 200))
  const id = created.body.thread.id
  check('worktree created', existsSync(created.body.thread.worktree?.path ?? ''))

  let events = []
  let approval = null
  for (let i = 0; i < 100; i++) {
    await sleep(100)
    events = (await call('/threads/' + id + '/events?from=0')).body.events ?? []
    approval = events.find(e => e.type === 'approval' && e.status === 'pending')
    if (approval !== undefined) break
  }
  check('streamed chunks arrived', events.some(e => e.type === 'agent_chunk'))
  check('tool call arrived', events.some(e => e.type === 'tool_call'))
  check('plan arrived', events.some(e => e.type === 'plan'))
  check('approval pending', approval !== undefined)

  const decided = await call('/approvals/' + approval.approvalId + '/decide', { method: 'POST', body: { optionId: 'allow-once' } })
  check('approval decided', decided.ok)

  let turnEnd = null
  for (let i = 0; i < 100; i++) {
    await sleep(100)
    events = (await call('/threads/' + id + '/events?from=0')).body.events ?? []
    turnEnd = events.find(e => e.type === 'turn_end')
    if (turnEnd !== undefined) break
  }
  check('turn ended', turnEnd !== undefined && turnEnd.stopReason === 'end_turn')
  check('tool completed after allow', events.some(e => e.type === 'tool_update' && e.status === 'completed'))
  check('SSE frames received', frames.some(f => f.kind === 'event' && f.threadId === id))

  const diff = await call('/threads/' + id + '/diff')
  check('diff shows change', diff.ok && diff.body.files.some(f => f.path === 'greet.js'), JSON.stringify(diff.body.files ?? []).slice(0, 200))

  const committed = await call('/threads/' + id + '/commit', { method: 'POST', body: { message: 'smoke: update greeting' } })
  check('commit ok', committed.ok && committed.body.ok === true && committed.body.hash !== undefined)
  const pushed = await call('/threads/' + id + '/push', { method: 'POST' })
  check('push ok', pushed.ok && pushed.body.ok === true)

  const forked = await call('/threads/' + id + '/fork', { method: 'POST', body: {} })
  check('fork creates thread', forked.ok && String(forked.body.thread?.remoteSessionId ?? '').startsWith('forked-'), JSON.stringify(forked.body).slice(0, 120))
  const rb = await call('/threads/' + id + '/rollback', { method: 'POST', body: { turn: 1 } })
  check('rollback with safety checkpoint', rb.ok && rb.body.safetyRef !== undefined, JSON.stringify(rb.body).slice(0, 120))
  const rbBad = await call('/threads/' + id + '/rollback', { method: 'POST', body: { turn: 99 } })
  check('rollback unknown turn rejected', rbBad.status === 400 || rbBad.status === 500)
  if (forked.ok) await call('/threads/' + forked.body.thread.id + '?keepWorktree=true', { method: 'DELETE' })

  const modeSet = await call('/threads/' + id + '/mode', { method: 'POST', body: { modeId: 'default' } })
  check('mode switch via API', modeSet.ok && modeSet.body.thread?.currentModeId === 'default', JSON.stringify(modeSet.body).slice(0, 160))
  const modeBack = await call('/threads/' + id + '/mode', { method: 'POST', body: { modeId: 'auto' } })
  check('mode switch back', modeBack.ok && modeBack.body.thread?.currentModeId === 'auto')

  const toolList = await tools.get('deck_threads').execute({}, {})
  check('deck_threads tool', toolList.threads.some(t => t.id === id))
  const toolDiff = await tools.get('deck_diff').execute({ threadId: id }, {})
  check('deck_diff tool', Array.isArray(toolDiff.files))

  const persisted = existsSync(join(dataDir, 'threads.json')) && existsSync(join(dataDir, 'events', id + '.jsonl'))
  check('persistence files', persisted)

  const removed = await call('/threads/' + id, { method: 'DELETE' })
  check('thread removed', removed.ok)
  check('worktree cleaned', !existsSync(created.body.thread.worktree.path))

  const crossOrigin = await fetch(base + '/state', { headers: { Origin: 'http://evil.example' } })
  check('cross-origin rejected', crossOrigin.status === 403)
} catch (error) {
  check('smoke flow', false, String(error.stack ?? error))
}

sseReq.destroy()
for (const disposer of disposers.reverse()) await disposer()
server.close()
await rm(temp, { recursive: true, force: true })
if (failures.length > 0) {
  console.error('SMOKE FAILED: ' + failures.join('; '))
  process.exit(1)
}
console.log('SMOKE OK')
