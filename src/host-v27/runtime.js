/**
 * Deck runtime: owns threads, agent connections, pending approvals, git
 * operations, and the live event bus consumed by the SSE endpoint. All state
 * changes are persisted before they are published.
 * @module
 */
import { randomBytes } from 'node:crypto'
import { existsSync, statSync } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { dirname, join, normalize } from 'node:path'
import { basename } from 'node:path'
import { DeckStore } from './store.js'
import { AgentRegistry } from './agents.js'
import { GitOps, DeckGitError } from './git.js'
import { AcpConnection } from './acp.js'
import { RemoteRegistry } from './remote.js'

const newId = prefix => prefix + '_' + randomBytes(5).toString('hex')

/** Short human title from the first task line, cut at a word boundary. */
function deriveTitle(task) {
  const first = String(task ?? '').split('\n').find(line => line.trim() !== '') ?? ''
  const clean = first.trim()
  if (clean === '') return 'Untitled thread'
  if (clean.length <= 48) return clean
  const cut = clean.slice(0, 48)
  const space = cut.lastIndexOf(' ')
  return (space > 24 ? cut.slice(0, space) : cut) + '…'
}

/**
 * Resolve the directory a DSH workspace starts sessions in across workspace
 * storage versions. DSH 0.4 (storage v3) removed `Workspace.path`: the
 * directory now belongs to the workspace's default environment. 0.3 and
 * earlier exposed it as the record's `path` field.
 * @param {object} registry DSH workspaceRegistry service
 * @param {object} workspace one entry returned by registry.list()
 * @returns {string|null} absolute directory, or null when unavailable
 */
export function workspaceDirectory(registry, workspace) {
  if (workspace === null || typeof workspace !== 'object') return null
  if (typeof workspace.defaultEnvironmentId === 'string' && typeof registry?.environments?.mainDirectory === 'function') {
    try {
      const directory = registry.environments.mainDirectory(workspace.defaultEnvironmentId)
      if (typeof directory === 'string' && directory !== '') return directory
    } catch { /* environment missing: fall back for mixed/older records */ }
  }
  return typeof workspace.path === 'string' && workspace.path !== '' ? workspace.path : null
}

export class DeckRuntime {
  /** @param {object} ctx @param {object} config resolved plugin config */
  constructor(ctx, config) {
    this.ctx = ctx
    this.config = config
    this.store = new DeckStore(config.dataDir)
    this.registry = new AgentRegistry(ctx, config)
    this.git = new GitOps(ctx, config)
    this.remotes = new RemoteRegistry(config.workspace ?? dirname(config.dataDir))
    /** @type {Map<string, AcpConnection>} */
    this.connections = new Map()
    /** @type {Map<string, Promise<void>>} */
    this.starting = new Map()
    /** @type {Map<string, object>} */
    this.pendingApprovals = new Map()
    /** @type {Map<string, object>} last advertised mode catalog per agent */
    this.agentModes = new Map()
    /** @type {Map<string, {proc: object, buf: string, closed: boolean}>} per-thread shell terminals */
    this.terminals = new Map()
    /** @type {Set<(frame: object) => void>} */
    this.subscribers = new Set()
    this.disposed = false
  }

  /** Start (or reuse) a persistent bash shell in the thread worktree. */
  termEnsure(id) {
    const existing = this.terminals.get(id)
    if (existing !== undefined && !existing.closed) return existing
    const thread = this.store.getThread(id)
    if (thread === null) throw new DeckError('unknown thread')
    const env = { ...process.env, PATH: [dirname(process.execPath), process.env.PATH ?? ''].filter(Boolean).join(':'), PS1: '' }
    const proc = this.ctx.subprocess.spawn({
      argv: ['bash', '--norc', '--noprofile'],
      cwd: thread.cwd,
      stdio: { stdin: 'pipe', stdout: 'pipe', stderr: 'pipe' },
      graceMs: 2000,
      env,
    })
    const entry = { proc, buf: '', closed: false }
    const collect = stream => stream.on('data', chunk => {
      entry.buf = (entry.buf + chunk.toString().replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').replace(/\x1b\][^\x07]*\x07/g, '')).slice(-200000)
    })
    collect(proc.stdout)
    collect(proc.stderr)
    void proc.done.then(() => { entry.closed = true }).catch(() => { entry.closed = true })
    this.terminals.set(id, entry)
    return entry
  }

  termWrite(id, line) {
    if (typeof line !== 'string' || line.length > 4000) throw new DeckError('invalid terminal line')
    const entry = this.termEnsure(id)
    entry.proc.stdin.write(line + '\n')
    return { ok: true, offset: entry.buf.length }
  }

  termRead(id, from) {
    const entry = this.terminals.get(id)
    if (entry === undefined) return { text: '', offset: 0, running: false }
    const start = Math.max(0, Math.min(Number(from) || 0, entry.buf.length))
    return { text: entry.buf.slice(start), offset: entry.buf.length, running: !entry.closed }
  }

  termKill(id) {
    const entry = this.terminals.get(id)
    if (entry !== undefined) {
      entry.closed = true
      try { entry.proc.terminate() } catch { /* already gone */ }
      this.terminals.delete(id)
    }
    return { ok: true }
  }

  /** Current branch + local branches of the thread worktree. */
  async branchInfo(id) {
    const thread = this.store.getThread(id)
    if (thread === null) throw new DeckError('unknown thread')
    if (thread.isGit === false) return { current: null, branches: [] }
    const cur = await this.git.run(['git', 'rev-parse', '--abbrev-ref', 'HEAD'], thread.cwd)
    const list = await this.git.run(['git', 'branch', '--format=%(refname:short)'], thread.cwd)
    return {
      current: cur.exitCode === 0 ? cur.stdout.trim() : null,
      branches: list.exitCode === 0 ? list.stdout.split('\n').map(s => s.trim()).filter(Boolean) : [],
    }
  }

  /** Switch (or create+switch) branch in the thread worktree. */
  async switchBranch(id, name, create) {
    const thread = this.store.getThread(id)
    if (thread === null) throw new DeckError('unknown thread')
    if (thread.isGit === false) throw new DeckError('not a git repository')
    if (typeof name !== 'string' || !/^[\w][\w./-]{0,80}$/.test(name)) throw new DeckError('invalid branch name')
    const argv = create === true ? ['git', 'switch', '-c', name] : ['git', 'switch', name]
    const res = await this.git.run(argv, thread.cwd)
    if (res.exitCode !== 0) throw new DeckError(res.stderr.trim().slice(0, 200) || 'branch switch failed')
    this.publishMeta(id)
    return { ok: true, branch: name }
  }

  async start() {
    await this.registry.refresh()
    for (const thread of this.store.listThreads()) {
      if (this.store.getRepo(thread.repoPath) === null) {
        this.store.putRepo(thread.repoPath, { path: thread.repoPath, name: basename(thread.repoPath), addedAt: thread.createdAt })
      }
      if (thread.status === 'running' || thread.status === 'starting') {
        this.store.updateThread(thread.id, { status: 'idle', lastError: null })
      }
    }
    await this.store.flush()
  }

  // ----- live bus -----

  /** @param {(frame: object) => void} subscriber */
  subscribe(subscriber) {
    this.subscribers.add(subscriber)
    return () => this.subscribers.delete(subscriber)
  }

  publish(frame) {
    for (const subscriber of this.subscribers) {
      try { subscriber(frame) } catch { /* dead subscriber; api removes on close */ }
    }
  }

  /** Persist one thread event, then publish it. */
  async emit(threadId, event) {
    const stored = await this.store.appendEvent(threadId, event)
    this.publish({ kind: 'event', threadId, event: stored })
    return stored
  }

  /** Publish a meta/state frame (thread record or approval list changed). */
  publishMeta(threadId) {
    const thread = this.store.getThread(threadId)
    if (thread !== null) this.publish({ kind: 'thread', threadId, thread })
  }

  // ----- snapshot -----

  state() {
    return {
      threads: this.store.listThreads(),
      agents: this.registry.list().map(a => ({ ...a, modes: this.agentModes.get(a.id) ?? null })),
      repos: this.repoList(),
      approvals: [...this.pendingApprovals.values()].map(a => ({
        id: a.id, threadId: a.threadId, title: a.title, options: a.options, createdAt: a.createdAt,
      })),
      policies: ['ask', 'allow', 'reject'],
    }
  }

  repoList() {
    const known = new Map(this.store.listRepos().map(r => [r.path, r]))
    const suggestions = []
    try {
      const registry = this.ctx.get('workspaceRegistry')
      if (registry !== undefined && typeof registry.list === 'function') {
        const seen = new Set()
        for (const workspace of registry.list()) {
          const directory = workspaceDirectory(registry, workspace)
          if (directory !== null && !seen.has(directory)) {
            seen.add(directory)
            suggestions.push(directory)
          }
        }
      }
    } catch { /* optional service */ }
    return { registered: [...known.values()], suggestions: suggestions.filter(p => !known.has(p)) }
  }

  /** Serve an image file only inside registered workspace roots (path-traversal guarded). */
  async fsFile(path) {
    const target = normalize(String(path ?? ''))
    if (!target.startsWith('/')) throw new DeckError('absolute path required')
    const roots = this.store.listRepos().map(r => r.path)
    if (!roots.some(root => target === root || target.startsWith(root + '/'))) throw new DeckError('path outside registered workspaces')
    if (!existsSync(target) || !statSync(target).isFile()) throw new DeckError('not a readable file')
    const ext = target.slice(target.lastIndexOf('.') + 1).toLowerCase()
    const mime = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml' }[ext]
    if (mime === undefined) throw new DeckError('not an image type')
    const { readFile } = await import('node:fs/promises')
    const buf = await readFile(target)
    if (buf.byteLength > 8 * 1024 * 1024) throw new DeckError('image too large')
    return { mime, buf }
  }

  /** List subdirectories of a readable absolute path for the folder picker. */
  async fsChildren(path) {
    const target = normalize(String(path ?? ''))
    if (!target.startsWith('/') || !existsSync(target) || !statSync(target).isDirectory()) throw new DeckError('not a readable directory: ' + target)
    const entries = await readdir(target, { withFileTypes: true })
    const dirs = entries.filter(e => e.isDirectory()).map(e => ({ name: e.name, path: join(target, e.name), hidden: e.name.startsWith('.') }))
      .sort((a, b) => a.name.localeCompare(b.name)).slice(0, 500)
    return { path: target, parent: dirname(target), dirs }
  }

  /** Create a brand-new workspace directory, optionally git-initialized, and register it. */
  async createWorkspace({ name, parent, gitInit }) {
    const clean = String(name ?? '').trim()
    if (clean === '' || /[\\/:*?"<>|]/.test(clean)) throw new DeckError('invalid workspace name')
    const base = normalize(String(parent ?? ''))
    if (!base.startsWith('/') || !existsSync(base) || !statSync(base).isDirectory()) throw new DeckError('parent is not a readable directory')
    const target = join(base, clean)
    if (existsSync(target)) throw new DeckError('directory already exists: ' + target)
    const { mkdir } = await import('node:fs/promises')
    await mkdir(target)
    if (gitInit === true) await this.git.run(['git', 'init', '-q'], target)
    return await this.addRepo(target)
  }

  /** Unregister a workspace; refuses while threads still reference it. */
  async removeRepo(path) {
    const target = normalize(String(path ?? ''))
    if (this.store.listThreads().some(th => th.repoPath === target)) throw new DeckError('threads still use this workspace; delete them first')
    this.store.deleteRepo(target)
    this.publish({ kind: 'repos', repos: this.repoList() })
    return { ok: true }
  }

  async addRepo(path) {
    if (!existsSync(path) || !statSync(path).isDirectory()) throw new DeckError('not an existing directory: ' + path)
    const info = await this.git.repoInfo(path)
    const record = { path: info.root, name: basename(info.root), addedAt: Date.now(), isGit: info.isGit !== false }
    this.store.putRepo(info.root, record)
    this.publish({ kind: 'repos', repos: this.repoList() })
    return { ...record, info }
  }

  // ----- threads -----

  /**
   * Create a thread, optionally in a fresh worktree, and send its first task.
   * @param {object} request {repoPath, agentId, task?, title?, worktree?, base?, policy?}
   */
  async createThread(request) {
    const agent = this.registry.get(request.agentId)
    if (agent === null) throw new DeckError('unknown agent: ' + request.agentId)
    if (!agent.available) {
      await this.registry.refresh()
      if (!this.registry.get(request.agentId)?.available) throw new DeckError('agent not available: ' + request.agentId + ' (' + (agent.error ?? 'not detected') + ')')
    }
    const info = await this.git.repoInfo(request.repoPath)
    const id = newId('th')
    let worktree = null
    if (request.worktree !== false && info.isGit !== false) {
      worktree = await this.git.createWorktree(info.root, id, request.base ?? null)
    }
    const now = Date.now()
    const record = {
      id, title: request.title?.trim() || deriveTitle(request.task),
      repoPath: info.root, agentId: request.agentId,
      cwd: worktree?.path ?? info.root, worktree, isGit: info.isGit !== false,
      policy: request.policy ?? this.config.approvalPolicy,
      mode: request.mode ?? null, modes: null, currentModeId: null,
      status: 'idle', remoteSessionId: null, agentInfo: null, models: null,
      createdAt: now, updatedAt: now, lastError: null, lastStopReason: null, turnCount: 0,
    }
    this.store.createThread(record)
    if (this.store.getRepo(info.root) === null) {
      this.store.putRepo(info.root, { path: info.root, name: basename(info.root), addedAt: now, isGit: info.isGit !== false })
    }
    this.publishMeta(id)
    this.publish({ kind: 'repos', repos: this.repoList() })
    await this.emit(id, { type: 'system', text: 'thread created' + (worktree !== null ? ' in worktree ' + worktree.branch : ' on ' + (info.branch ?? 'HEAD')) })
    if (request.task !== undefined && request.task.trim() !== '') {
      await this.startTurn(id, request.task)
    }
    return this.store.getThread(id)
  }

  /** Ensure a live connection for the thread, resuming the remote session when possible. */
  async ensureConnection(thread) {
    const existing = this.connections.get(thread.id)
    if (existing !== undefined && existing.alive) return existing
    const pending = this.starting.get(thread.id)
    if (pending !== undefined) { await pending; return this.connections.get(thread.id) }
    const agent = this.registry.get(thread.agentId)
    if (agent === null || !agent.available) throw new DeckError('agent not available: ' + thread.agentId)
    if (agent.launch === null) throw new DeckError('agent has no launch spec: ' + thread.agentId + ' (' + (agent.error ?? '') + ')')
    const conn = new AcpConnection({
      ctx: this.ctx,
      thread: this.store.getThread(thread.id),
      launch: agent.launch,
      cwd: thread.cwd,
      config: this.config,
      onEvent: event => { void this.emit(thread.id, event) },
      onState: (state, detail) => {
        const normalized = state === 'ready' ? 'idle' : state
        this.store.updateThread(thread.id, { status: normalized, lastError: detail ?? null })
        void this.emit(thread.id, { type: 'status', status: normalized, detail: detail ?? null })
        this.publishMeta(thread.id)
      },
      onPermission: params => this.handlePermission(thread.id, params),
      onSession: (sessionId, info) => {
        if (info.modes != null) this.agentModes.set(thread.agentId, info.modes)
        this.store.updateThread(thread.id, { remoteSessionId: sessionId, agentInfo: info.agentInfo, models: info.models, modes: info.modes ?? null, currentModeId: info.currentModeId ?? null, configOptions: info.configOptions ?? null, currentModel: info.currentModel ?? null })
        this.publishMeta(thread.id)
      },
    })
    const startPromise = (async () => {
      try {
        await conn.start()
        this.connections.set(thread.id, conn)
      } catch (error) {
        await conn.dispose().catch(() => {})
        this.store.updateThread(thread.id, { status: 'error', lastError: String(error.message ?? error) })
        void this.emit(thread.id, { type: 'error', message: String(error.message ?? error) })
        this.publishMeta(thread.id)
        throw error
      } finally {
        this.starting.delete(thread.id)
      }
    })()
    this.starting.set(thread.id, startPromise.catch(() => {}))
    await startPromise
    return conn
  }

  /**
   * Start one prompt turn and return immediately with a completion promise.
   * Rejects synchronously when a turn is already running; turn failures are
   * persisted as error events and reject the completion promise.
   * @param {string} id @param {string} text
   * @returns {Promise<{turn: number, completion: Promise<{stopReason: string, turn: number}>}>}
   */
  async startTurn(id, text, attachments = []) {
    const thread = this.store.getThread(id)
    if (thread === null) throw new DeckError('unknown thread: ' + id)
    if (thread.status === 'archived') throw new DeckError('thread is archived')
    if (thread.status === 'running') throw new DeckError('a turn is already running; cancel it first')
    const conn = await this.ensureConnection(thread)
    const turn = (this.store.getThread(id).turnCount ?? 0) + 1
    this.store.updateThread(id, { turnCount: turn, status: 'running', lastError: null })
    this.publishMeta(id)
    await this.emit(id, { type: 'user_prompt', text, turn, attachments: attachments.map(a => a.name) })
    const completion = (async () => {
      try {
        if (thread.isGit !== false) {
          await this.git.checkpoint(thread.cwd, id, turn).catch(error => {
            void this.emit(id, { type: 'system', text: 'checkpoint failed: ' + String(error.message ?? error) })
          })
        }
        const stopReason = await conn.prompt(text, turn, attachments)
        this.store.updateThread(id, { status: 'idle', lastStopReason: stopReason })
        await this.emit(id, { type: 'turn_end', stopReason, turn })
        this.publishMeta(id)
        return { stopReason, turn }
      } catch (error) {
        if (this.disposed) throw error
        const message = String(error.message ?? error)
        this.store.updateThread(id, { status: conn.alive ? 'idle' : 'exited', lastError: message })
        await this.emit(id, { type: 'error', message, turn })
        this.publishMeta(id)
        throw new DeckError(message)
      }
    })()
    completion.catch(() => {})
    return { turn, completion }
  }

  /** Send one prompt turn and wait for its result. */
  async sendPrompt(id, text, attachments = []) {
    const { completion } = await this.startTurn(id, text, attachments)
    return await completion
  }

  /** Roll the worktree back to a checkpoint; current state is safety-snapshotted. */
  async rollback(id, turn) {
    const thread = this.threadOrThrow(id)
    if (thread.isGit === false) throw new DeckError('not a git repository')
    if (thread.status === 'running') throw new DeckError('cancel the running turn before rollback')
    if (thread.status === 'archived') throw new DeckError('thread is archived')
    const result = await this.git.rollback(thread.cwd, id, turn)
    await this.emit(id, { type: 'system', text: 'rolled back to turn ' + turn + ' (safety checkpoint saved)' })
    this.publishMeta(id)
    return result
  }

  /** Fork the thread's agent session into a new thread sharing the worktree. */
  async fork(id) {
    const thread = this.threadOrThrow(id)
    if (thread.status === 'running') throw new DeckError('cancel the running turn before fork')
    if (thread.status === 'archived') throw new DeckError('thread is archived')
    const conn = await this.ensureConnection(thread)
    const sessionId = await conn.fork()
    const now = Date.now()
    const newThreadId = newId('th')
    const record = {
      id: newThreadId, title: thread.title + ' (fork)',
      repoPath: thread.repoPath, agentId: thread.agentId,
      cwd: thread.cwd, worktree: thread.worktree,
      policy: thread.policy, mode: thread.mode, modes: thread.modes, currentModeId: thread.currentModeId,
      status: 'idle', remoteSessionId: sessionId, agentInfo: thread.agentInfo, models: thread.models,
      configOptions: thread.configOptions ?? null, currentModel: thread.currentModel ?? null,
      createdAt: now, updatedAt: now, lastError: null, lastStopReason: null, turnCount: 0,
    }
    this.store.createThread(record)
    this.publishMeta(newThreadId)
    await this.emit(newThreadId, { type: 'system', text: 'forked from ' + id + ' (shares worktree)' })
    return this.store.getThread(newThreadId)
  }

  /** @param {string} id @param {string} query file mention candidates */
  async listFiles(id, query) {
    const thread = this.threadOrThrow(id)
    return await this.git.listFiles(thread.cwd, query)
  }

  cancel(id) {
    const conn = this.connections.get(id)
    if (conn !== undefined) conn.cancel()
    this.cancelApprovals(id, 'cancelled')
  }

  // ----- approvals -----

  /** Route one ACP permission request through the thread policy or the UI. */
  async handlePermission(threadId, params) {
    const thread = this.store.getThread(threadId)
    const options = Array.isArray(params.options) ? params.options : []
    const policy = thread?.policy ?? this.config.approvalPolicy
    const title = params.toolCall?.title ?? params.toolCall?.kind ?? 'permission request'
    if (policy === 'allow') {
      const option = options.find(o => o.kind === 'allow_once') ?? options.find(o => o.kind === 'allow_always') ?? options[0]
      if (option !== undefined) {
        await this.emit(threadId, { type: 'approval', approvalId: newId('ap'), auto: true, title, options, status: 'decided', optionId: option.optionId })
        return { outcome: { outcome: 'selected', optionId: option.optionId } }
      }
      return { outcome: { outcome: 'cancelled' } }
    }
    if (policy === 'reject') {
      await this.emit(threadId, { type: 'approval', approvalId: newId('ap'), auto: true, title, options, status: 'decided', optionId: null })
      return { outcome: { outcome: 'cancelled' } }
    }
    const id = newId('ap')
    const outcome = await new Promise(resolve => {
      this.pendingApprovals.set(id, { id, threadId, title, options, createdAt: Date.now(), resolve })
      void this.emit(threadId, { type: 'approval', approvalId: id, title, options, status: 'pending',
        toolCallId: params.toolCall?.toolCallId ?? null, rawInput: params.toolCall?.rawInput ?? null })
      this.publish({ kind: 'approvals', approvals: this.state().approvals })
    })
    this.pendingApprovals.delete(id)
    this.publish({ kind: 'approvals', approvals: this.state().approvals })
    await this.emit(threadId, { type: 'approval_decided', approvalId: id, optionId: outcome.optionId ?? null, outcome: outcome.outcome })
    if (outcome.outcome === 'selected') return { outcome: { outcome: 'selected', optionId: outcome.optionId } }
    return { outcome: { outcome: 'cancelled' } }
  }

  /** Answer one pending approval from the UI or a chat tool. */
  async decide(approvalId, optionId) {
    const pending = this.pendingApprovals.get(approvalId)
    if (pending === undefined) throw new DeckError('approval is no longer pending: ' + approvalId)
    const option = pending.options.find(o => o.optionId === optionId)
    if (option === undefined) throw new DeckError('unknown option: ' + optionId)
    pending.resolve({ outcome: 'selected', optionId })
    return { ok: true }
  }

  /** Cancel every pending approval of a thread (turn cancel, archive, dispose). */
  cancelApprovals(threadId, reason) {
    for (const pending of [...this.pendingApprovals.values()]) {
      if (pending.threadId === threadId) {
        pending.resolve({ outcome: 'cancelled', reason })
        this.pendingApprovals.delete(pending.id)
      }
    }
    this.publish({ kind: 'approvals', approvals: this.state().approvals })
  }

  /** Switch the live agent session mode; persists the choice for resumes. */
  async setMode(id, modeId) {
    const thread = this.threadOrThrow(id)
    if (thread.status === 'archived') throw new DeckError('thread is archived')
    const conn = await this.ensureConnection(thread)
    await conn.setMode(modeId)
    this.store.updateThread(id, { mode: modeId, currentModeId: conn.currentModeId })
    await this.emit(id, { type: 'system', text: 'mode: ' + modeId })
    this.publishMeta(id)
    return this.store.getThread(id)
  }

  /** Switch model through the agent's config-option catalog. */
  async setModel(id, value) {
    const thread = this.threadOrThrow(id)
    if (thread.status === 'archived') throw new DeckError('thread is archived')
    const conn = await this.ensureConnection(thread)
    await conn.setModel(value)
    this.store.updateThread(id, { currentModel: value })
    await this.emit(id, { type: 'system', text: 'model: ' + value })
    this.publishMeta(id)
    return this.store.getThread(id)
  }

  setPolicy(id, policy) {
    if (!['ask', 'allow', 'reject'].includes(policy)) throw new DeckError('invalid policy: ' + policy)
    const thread = this.store.updateThread(id, { policy })
    if (thread === null) throw new DeckError('unknown thread: ' + id)
    this.publishMeta(id)
    return thread
  }

  // ----- git -----

  threadOrThrow(id) {
    const thread = this.store.getThread(id)
    if (thread === null) throw new DeckError('unknown thread: ' + id)
    return thread
  }

  async threadDiff(id, range = null) {
    const thread = this.threadOrThrow(id)
    if (thread.isGit === false) return { base: null, mergeBase: null, files: [], patch: '', truncated: false, untracked: [], turns: [], range: null, notGit: true }
    const turns = await this.git.listCheckpoints(thread.repoPath, id)
    const scoped = range !== null && range.to !== null && range.to !== undefined ? { ...range, threadId: id } : null
    const diff = await this.git.diff(thread.cwd, thread.worktree?.baseCommit ?? null, scoped)
    return { ...diff, turns }
  }

  async commit(id, message) {
    const thread = this.threadOrThrow(id)
    if (thread.isGit === false) throw new DeckError('not a git repository')
    const result = await this.git.commit(thread.cwd, message)
    await this.emit(id, { type: 'git', action: 'commit', ok: result.ok, detail: result.hash ?? result.reason ?? null })
    return result
  }

  async push(id) {
    const thread = this.threadOrThrow(id)
    if (thread.isGit === false) throw new DeckError('not a git repository')
    const branch = thread.worktree?.branch ?? (await this.git.repoInfo(thread.cwd)).branch
    if (branch === null) throw new DeckError('detached HEAD; cannot push')
    const result = await this.git.push(thread.cwd, branch)
    await this.emit(id, { type: 'git', action: 'push', ok: true, detail: branch })
    return result
  }

  async pullRequest(id, { title, body, base, draft }) {
    const thread = this.threadOrThrow(id)
    if (thread.isGit === false) throw new DeckError('not a git repository')
    const branch = thread.worktree?.branch ?? (await this.git.repoInfo(thread.cwd)).branch
    if (branch === null) throw new DeckError('detached HEAD; cannot open a PR')
    const result = await this.git.pullRequest(thread.cwd, {
      title: title ?? thread.title, body: body ?? '', base: base ?? undefined, head: branch, draft: draft === true,
    })
    await this.emit(id, { type: 'git', action: 'pr', ok: true, detail: result.url })
    return result
  }

  async prStatus(id) {
    const thread = this.threadOrThrow(id)
    if (thread.isGit === false) return null
    return await this.git.prStatus(thread.cwd)
  }

  /** Live connection diagnostics for troubleshooting stuck turns. */
  diagnostics(id) {
    const thread = this.threadOrThrow(id)
    const conn = this.connections.get(id)
    return {
      threadId: id,
      status: thread.status,
      connected: conn !== undefined && conn.alive,
      sessionId: conn?.sessionId ?? thread.remoteSessionId,
      currentModeId: conn?.currentModeId ?? thread.currentModeId,
      modes: (conn?.modes ?? thread.modes)?.availableModes ?? null,
      stderrTail: conn?.stderrTail ?? null,
      pendingApprovals: [...this.pendingApprovals.values()].filter(a => a.threadId === id).map(a => a.id),
    }
  }

  // ----- lifecycle -----

  async archive(id) {
    this.threadOrThrow(id)
    await this.disposeConnection(id)
    this.cancelApprovals(id, 'archived')
    this.store.updateThread(id, { status: 'archived' })
    await this.emit(id, { type: 'status', status: 'archived', detail: null })
    this.publishMeta(id)
  }

  async unarchive(id) {
    this.threadOrThrow(id)
    this.store.updateThread(id, { status: 'idle' })
    this.publishMeta(id)
  }

  async remove(id, { removeWorktree = true } = {}) {
    const thread = this.threadOrThrow(id)
    if (thread.status === 'running' || thread.status === 'starting') throw new DeckError('cancel the running turn before deleting')
    await this.disposeConnection(id)
    this.cancelApprovals(id, 'removed')
    await this.git.deleteCheckpoints(thread.repoPath, id).catch(() => {})
    const shared = thread.worktree !== null && this.store.listThreads().some(other => other.id !== id && other.worktree?.path === thread.worktree.path)
    if (thread.worktree !== null && removeWorktree && !shared) {
      await this.git.removeWorktree(thread.repoPath, thread.worktree.path, thread.worktree.branch).catch(async error => {
        await this.emit(id, { type: 'error', message: 'worktree cleanup failed: ' + String(error.message ?? error) })
      })
    }
    await this.store.deleteThread(id)
    this.publish({ kind: 'thread-removed', threadId: id })
  }

  /**
   * Hand the thread's worktree to another agent. The new agent starts a fresh
   * session with a context note; the worktree and history stay intact.
   */
  async handoff(id, agentId, note) {
    const thread = this.threadOrThrow(id)
    if (thread.status === 'running') throw new DeckError('cancel the running turn before handoff')
    const agent = this.registry.get(agentId)
    if (agent === null || !agent.available) throw new DeckError('agent not available: ' + agentId)
    const events = await this.store.readEvents(id, 0)
    const lastText = events.filter(e => e.type === 'agent_chunk').map(e => e.text).join('').slice(-2000)
    await this.disposeConnection(id)
    this.cancelApprovals(id, 'handoff')
    this.store.updateThread(id, { agentId, remoteSessionId: null, agentInfo: null, models: null, status: 'idle' })
    await this.emit(id, { type: 'handoff', from: thread.agentId, to: agentId, note: note ?? null })
    this.publishMeta(id)
    const intro = 'You are taking over this task from another coding agent in the same working directory.' +
      (note ? ' Handoff note: ' + note : '') +
      (lastText !== '' ? ' Previous agent last output (may be truncated):\n' + lastText : '') +
      '\nContinue the work. Inspect the current files and git status first.'
    return await this.startTurn(id, intro)
  }

  async disposeConnection(id) {
    const conn = this.connections.get(id)
    if (conn !== undefined) {
      this.connections.delete(id)
      await conn.dispose().catch(() => {})
    }
  }

  async dispose() {
    for (const id of [...this.terminals.keys()]) this.termKill(id)
    this.disposed = true
    for (const id of [...this.connections.keys()]) await this.disposeConnection(id)
    for (const pending of [...this.pendingApprovals.values()]) pending.resolve({ outcome: 'cancelled', reason: 'shutdown' })
    this.pendingApprovals.clear()
    for (const subscriber of this.subscribers) {
      try { subscriber({ kind: 'shutdown' }) } catch { /* closing */ }
    }
    this.subscribers.clear()
    await this.store.close()
  }
}

/** Expected deck failure with a user-facing message. */
export class DeckError extends Error {
  constructor(message) { super(message); this.name = 'DeckError' }
}
