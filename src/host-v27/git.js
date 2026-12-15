/**
 * Git and GitHub operations for deck threads, run through ctx.subprocess so
 * every child is credential-scrubbed and owned by the managed process range.
 * Worktrees live under <repo>/.git/agent-deck/worktrees (never tracked).
 * @module
 */
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { rm } from 'node:fs/promises'

const GH_ENV = { GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1', GH_PAGER: '', NO_COLOR: '1' }

export class GitOps {
  /** @param {object} ctx @param {object} config resolved plugin config */
  constructor(ctx, config) {
    this.ctx = ctx
    this.config = config
  }

  /**
   * Run one command to completion, capturing bounded output.
   * @param {string[]} argv @param {string} cwd @param {object} [options]
   * @returns {Promise<{exitCode: number, stdout: string, stderr: string, truncated: boolean}>}
   */
  async run(argv, cwd, options = {}) {
    const timeoutMs = options.timeoutMs ?? this.config.gitTimeoutMs
    const maxBytes = options.maxBytes ?? 8 * 1024 * 1024
    const handle = this.ctx.subprocess.spawn({
      argv, cwd,
      stdio: { stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' },
      graceMs: 3000,
      env: { ...options.env },
    })
    let stdout = '', stderr = '', bytes = 0, truncated = false
    const collect = (stream, key) => {
      stream.on('data', chunk => {
        bytes += chunk.length
        if (bytes <= maxBytes) {
          if (key === 'out') stdout += chunk.toString()
          else stderr += chunk.toString()
        } else truncated = true
      })
    }
    collect(handle.stdout, 'out')
    collect(handle.stderr, 'err')
    const timer = setTimeout(() => handle.terminate(), timeoutMs)
    try {
      const outcome = await handle.done
      return { exitCode: outcome.exitCode ?? -1, stdout, stderr, truncated }
    } finally {
      clearTimeout(timer)
    }
  }

  /** @param {string} path any directory inside a repository */
  async repoInfo(path) {
    const root = await this.run(['git', 'rev-parse', '--show-toplevel'], path)
    if (root.exitCode !== 0) {
      return { root: path, branch: null, head: null, dirty: false, remoteUrl: null, changes: [], isGit: false }
    }
    const repoRoot = root.stdout.trim()
    const [branch, head, status, remote] = await Promise.all([
      this.run(['git', 'branch', '--show-current'], repoRoot),
      this.run(['git', 'rev-parse', 'HEAD'], repoRoot),
      this.run(['git', 'status', '--porcelain=v1'], repoRoot),
      this.run(['git', 'remote', 'get-url', 'origin'], repoRoot),
    ])
    return {
      root: repoRoot,
      branch: branch.stdout.trim() || null,
      head: head.exitCode === 0 ? head.stdout.trim() : null,
      dirty: status.stdout.trim() !== '',
      remoteUrl: remote.exitCode === 0 ? remote.stdout.trim() : null,
      changes: parsePorcelain(status.stdout),
      isGit: true,
    }
  }

  /** @param {string} repoRoot */
  async listBranches(repoRoot) {
    const result = await this.run(['git', 'branch', '--format=%(refname:short)'], repoRoot)
    if (result.exitCode !== 0) throw new DeckGitError(result.stderr.trim() || 'git branch failed')
    const current = await this.run(['git', 'branch', '--show-current'], repoRoot)
    return { current: current.stdout.trim() || null, local: result.stdout.split('\n').filter(Boolean) }
  }

  /**
   * Create an isolated worktree + branch for a thread.
   * @param {string} repoRoot @param {string} threadId @param {string|null} base
   */
  async createWorktree(repoRoot, threadId, base) {
    const branch = this.config.branchPrefix + threadId
    const path = join(repoRoot, '.git', 'agent-deck', 'worktrees', threadId)
    const baseRef = base ?? 'HEAD'
    const baseCommit = await this.run(['git', 'rev-parse', baseRef], repoRoot)
    if (baseCommit.exitCode !== 0) throw new DeckGitError('unknown base revision: ' + baseRef)
    const added = await this.run(['git', 'worktree', 'add', path, '-b', branch, baseRef], repoRoot, { timeoutMs: this.config.worktreeTimeoutMs })
    if (added.exitCode !== 0) throw new DeckGitError(added.stderr.trim() || 'git worktree add failed')
    return { path, branch, base: baseRef, baseCommit: baseCommit.stdout.trim() }
  }

  /** @param {string} repoRoot @param {string} path @param {string} branch @param {boolean} keepBranch */
  async removeWorktree(repoRoot, path, branch, keepBranch = false) {
    const removed = await this.run(['git', 'worktree', 'remove', '--force', path], repoRoot, { timeoutMs: this.config.worktreeTimeoutMs })
    if (removed.exitCode !== 0) throw new DeckGitError(removed.stderr.trim() || 'git worktree remove failed')
    if (!keepBranch) await this.run(['git', 'branch', '-D', branch], repoRoot)
  }

  /** @param {string} repoRoot */
  async listWorktrees(repoRoot) {
    const result = await this.run(['git', 'worktree', 'list', '--porcelain'], repoRoot)
    const out = []
    let current = {}
    for (const line of result.stdout.split('\n')) {
      if (line.startsWith('worktree ')) current = { path: line.slice(9) }
      else if (line.startsWith('branch ')) current.branch = line.slice(7).replace('refs/heads/', '')
      else if (line === '' && current.path !== undefined) { out.push(current); current = {} }
    }
    if (current.path !== undefined) out.push(current)
    return out
  }

  /**
   * All thread changes against a base: tracked diff plus untracked file list.
   * @param {string} cwd thread working directory @param {string|null} base
   */
  async diff(cwd, base, range = null) {
    let mergeBase = null
    if (base !== null && base !== 'HEAD') {
      const mb = await this.run(['git', 'merge-base', base, 'HEAD'], cwd)
      mergeBase = mb.exitCode === 0 ? mb.stdout.trim() : base
    }
    let against = mergeBase ?? 'HEAD'
    let headRef = null
    if (range !== null && range.to !== null && range.to !== undefined) {
      headRef = 'refs/deck/checkpoints/' + range.threadId + '/' + range.to
      against = range.from !== null && range.from !== undefined
        ? 'refs/deck/checkpoints/' + range.threadId + '/' + range.from
        : (mergeBase ?? 'HEAD')
    }
    const diffArgs = headRef !== null ? [against, headRef] : [against]
    const [nameStatus, numstat, patch, untracked] = await Promise.all([
      this.run(['git', 'diff', '--name-status', ...diffArgs], cwd),
      this.run(['git', 'diff', '--numstat', ...diffArgs], cwd),
      this.run(['git', 'diff', ...diffArgs], cwd, { maxBytes: this.config.maxDiffBytes }),
      headRef !== null ? Promise.resolve({ stdout: '' }) : this.run(['git', 'ls-files', '--others', '--exclude-standard'], cwd),
    ])
    const stats = new Map()
    for (const line of numstat.stdout.split('\n')) {
      if (line === '') continue
      const [add, del, ...rest] = line.split('\t')
      stats.set(rest.join('\t'), { additions: add === '-' ? null : Number(add), deletions: del === '-' ? null : Number(del) })
    }
    const files = []
    for (const line of nameStatus.stdout.split('\n')) {
      if (line === '') continue
      const parts = line.split('\t')
      const status = parts[0][0]
      const path = parts[parts.length - 1]
      const stat = stats.get(path) ?? {}
      files.push({ path, status, additions: stat.additions ?? null, deletions: stat.deletions ?? null })
    }
    return {
      base: against, mergeBase, files,
      patch: patch.stdout, truncated: patch.truncated,
      untracked: untracked.stdout.split('\n').filter(Boolean).map(path => ({ path })),
      range: headRef !== null ? { from: range.from ?? null, to: range.to } : null,
    }
  }

  /** Stage everything and commit. @param {string} cwd @param {string} message */
  async commit(cwd, message) {
    const added = await this.run(['git', 'add', '-A'], cwd)
    if (added.exitCode !== 0) throw new DeckGitError(added.stderr.trim() || 'git add failed')
    const staged = await this.run(['git', 'diff', '--cached', '--quiet'], cwd)
    if (staged.exitCode === 0) return { ok: false, reason: 'nothing-to-commit' }
    const committed = await this.run(['git', 'commit', '-m', message], cwd)
    if (committed.exitCode !== 0) throw new DeckGitError(committed.stderr.trim() || committed.stdout.trim() || 'git commit failed')
    const head = await this.run(['git', 'rev-parse', 'HEAD'], cwd)
    return { ok: true, hash: head.stdout.trim() }
  }

  /** @param {string} cwd @param {string} branch */
  async push(cwd, branch) {
    const remote = await this.run(['git', 'remote', 'get-url', 'origin'], cwd)
    if (remote.exitCode !== 0) throw new DeckGitError('no origin remote configured')
    const pushed = await this.run(['git', 'push', '-u', 'origin', branch], cwd, { timeoutMs: this.config.pushTimeoutMs })
    if (pushed.exitCode !== 0) throw new DeckGitError(pushed.stderr.trim() || 'git push failed')
    return { ok: true, branch, remote: remote.stdout.trim(), output: pushed.stderr.trim() }
  }

  /** Create a GitHub PR with the signed-in gh CLI. */
  async pullRequest(cwd, { title, body, base, head, draft }) {
    const argv = ['gh', 'pr', 'create', '--title', title, '--body', body, '--head', head]
    if (base !== undefined && base !== null && base !== '') argv.push('--base', base)
    if (draft === true) argv.push('--draft')
    const created = await this.run(argv, cwd, { timeoutMs: this.config.ghTimeoutMs, env: GH_ENV })
    if (created.exitCode !== 0) throw new DeckGitError(created.stderr.trim() || 'gh pr create failed')
    const url = (created.stdout.match(/https:\/\/\S+\/pull\/\d+/) ?? [created.stdout.trim()])[0]
    return { ok: true, url }
  }

  /**
   * Capture the whole worktree (incl. untracked) as a hidden checkpoint commit
   * for one turn, without touching the user's branch or index.
   * @param {string} cwd @param {string} threadId @param {number} turn
   */
  async checkpoint(cwd, threadId, turn) {
    const indexFile = join(tmpdir(), 'deck-index-' + threadId + '-' + turn)
    const env = { GIT_INDEX_FILE: indexFile }
    try {
      const added = await this.run(['git', 'add', '-A'], cwd, { env })
      if (added.exitCode !== 0) throw new DeckGitError(added.stderr.trim() || 'checkpoint add failed')
      const tree = await this.run(['git', 'write-tree'], cwd, { env })
      if (tree.exitCode !== 0) throw new DeckGitError(tree.stderr.trim() || 'write-tree failed')
      const commit = await this.run(['git', 'commit-tree', tree.stdout.trim(), '-p', 'HEAD', '-m', 'deck checkpoint turn ' + turn], cwd)
      if (commit.exitCode !== 0) throw new DeckGitError(commit.stderr.trim() || 'commit-tree failed')
      const ref = 'refs/deck/checkpoints/' + threadId + '/' + turn
      const updated = await this.run(['git', 'update-ref', ref, commit.stdout.trim()], cwd)
      if (updated.exitCode !== 0) throw new DeckGitError(updated.stderr.trim() || 'update-ref failed')
      return commit.stdout.trim()
    } finally {
      await rm(indexFile, { force: true }).catch(() => {})
    }
  }

  /**
   * Restore tracked files to a checkpoint without moving the branch HEAD.
   * A safety checkpoint of the current state is captured first.
   * @param {string} cwd @param {string} threadId @param {number|string} turn
   */
  async rollback(cwd, threadId, turn) {
    const ref = 'refs/deck/checkpoints/' + threadId + '/' + turn
    const rev = await this.run(['git', 'rev-parse', '--verify', ref], cwd)
    if (rev.exitCode !== 0) throw new DeckGitError('no checkpoint for turn ' + turn)
    const safetyTurn = 'safety-' + Date.now()
    await this.checkpoint(cwd, threadId, safetyTurn)
    const restored = await this.run(['git', 'read-tree', '-u', '--reset', rev.stdout.trim()], cwd)
    if (restored.exitCode !== 0) throw new DeckGitError(restored.stderr.trim() || 'rollback failed')
    return { commit: rev.stdout.trim(), safetyRef: 'refs/deck/checkpoints/' + threadId + '/' + safetyTurn }
  }

  /** @param {string} cwd @param {string} query tracked+untracked file paths matching query */
  async listFiles(cwd, query, limit = 50) {
    const listed = await this.run(['git', 'ls-files', '-co', '--exclude-standard'], cwd)
    if (listed.exitCode !== 0) return []
    const q = String(query ?? '').toLowerCase()
    return listed.stdout.split('\n').filter(Boolean)
      .filter(path => q === '' || path.toLowerCase().includes(q))
      .slice(0, limit)
  }

  /** @param {string} repoRoot @param {string} threadId sorted turn numbers with checkpoints */
  async listCheckpoints(repoRoot, threadId) {
    const listed = await this.run(['git', 'for-each-ref', '--format=%(refname:short)', 'refs/deck/checkpoints/' + threadId], repoRoot)
    if (listed.exitCode !== 0) return []
    return listed.stdout.split('\n').filter(Boolean).map(name => Number(name.split('/').pop())).filter(n => Number.isFinite(n)).sort((a, b) => a - b)
  }

  /** @param {string} repoRoot @param {string} threadId */
  async deleteCheckpoints(repoRoot, threadId) {
    const turns = await this.listCheckpoints(repoRoot, threadId)
    for (const turn of turns) {
      await this.run(['git', 'update-ref', '-d', 'refs/deck/checkpoints/' + threadId + '/' + turn], repoRoot).catch(() => {})
    }
  }

  /** @param {string} cwd current PR for the branch, when one exists */
  async prStatus(cwd) {
    const viewed = await this.run(['gh', 'pr', 'view', '--json', 'url,state,title,statusCheckRollup'], cwd, { timeoutMs: this.config.ghTimeoutMs, env: GH_ENV })
    if (viewed.exitCode !== 0) return null
    try { return JSON.parse(viewed.stdout) } catch { return null }
  }
}

/** Parse git status --porcelain=v1 output into {path, status} rows. */
function parsePorcelain(text) {
  const out = []
  for (const line of text.split('\n')) {
    if (line === '') continue
    out.push({ path: line.slice(3), status: line.slice(0, 2).trim() || '??' })
  }
  return out
}

/** Expected git/gh failure with a user-facing message. */
export class DeckGitError extends Error {
  constructor(message) { super(message); this.name = 'DeckGitError' }
}
