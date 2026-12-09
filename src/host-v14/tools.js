/**
 * Chat-facing deck tools: the DSH agent can list, start, drive, review, and
 * ship deck threads without leaving the conversation.
 * @module
 */

const text = value => [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }]

/** Fold the final turn's agent text out of persisted events. */
function lastTurnText(events, turn) {
  return events.filter(e => e.type === 'agent_chunk' && (turn === undefined || e.turn === turn)).map(e => e.text).join('')
}

/**
 * Register all deck tools.
 * @param {object} ctx host context with the tools service
 * @param {object} runtime DeckRuntime
 * @returns {() => void} disposer removing every registration
 */
export function registerDeckTools(ctx, runtime) {
  const disposers = []
  const register = tool => { disposers.push(ctx.tools.register(tool)) }

  register({
    name: 'deck_threads',
    description: 'List Agent Deck threads (local coding-agent tasks) with status, agent, repo, and branch, plus any pending permission approvals. Use this to see what coding agents are working on.',
    parameters: { type: 'object', additionalProperties: false, properties: {} },
    output: { schema: { type: 'object' }, render: (_args, value) => text(value) },
    async execute() {
      const state = runtime.state()
      return {
        threads: state.threads.map(t => ({
          id: t.id, title: t.title, agent: t.agentId, status: t.status, repo: t.repoPath,
          branch: t.worktree?.branch ?? null, worktree: t.worktree !== null,
          turns: t.turnCount, lastError: t.lastError, updatedAt: t.updatedAt,
        })),
        pendingApprovals: state.approvals,
        agents: state.agents.map(a => ({ id: a.id, name: a.name, available: a.available })),
      }
    },
  })

  register({
    name: 'deck_start',
    description: 'Start a new Agent Deck thread: a local coding agent (claude, codex, kimi, or a custom ACP agent) works on a task in a repository, optionally in an isolated git worktree. Returns immediately; progress streams to the Agent Deck page. Use deck_wait to collect the result.',
    parameters: {
      type: 'object', additionalProperties: false, required: ['repoPath', 'agentId', 'task'],
      properties: {
        repoPath: { type: 'string', description: 'Absolute path of the git repository (or a directory inside it).' },
        agentId: { type: 'string', description: 'Agent to drive: claude, codex, kimi, or a configured custom agent id.' },
        task: { type: 'string', description: 'Complete standalone instruction for the agent; it cannot see this conversation.' },
        title: { type: 'string', description: 'Short thread title.' },
        worktree: { type: 'boolean', description: 'Run in a fresh isolated worktree (default true).' },
        base: { type: 'string', description: 'Base revision for the worktree branch (default HEAD).' },
        policy: { type: 'string', enum: ['ask', 'allow', 'reject'], description: 'Permission policy: ask surfaces approvals in the deck UI (default), allow auto-approves, reject denies.' },
      },
    },
    output: { schema: { type: 'object' }, render: (_args, value) => text(value) },
    async execute(args) {
      const thread = await runtime.createThread(args)
      return { threadId: thread.id, status: thread.status, title: thread.title, branch: thread.worktree?.branch ?? null, cwd: thread.cwd }
    },
  })

  register({
    name: 'deck_send',
    description: 'Send a follow-up prompt to an existing Agent Deck thread. The agent keeps its session context. Rejects while a turn is running.',
    parameters: {
      type: 'object', additionalProperties: false, required: ['threadId', 'text'],
      properties: { threadId: { type: 'string' }, text: { type: 'string' } },
    },
    output: { schema: { type: 'object' }, render: (_args, value) => text(value) },
    async execute(args) {
      const { turn } = await runtime.startTurn(args.threadId, args.text)
      return { ok: true, turn }
    },
  })

  register({
    name: 'deck_wait',
    description: 'Wait for the running turn of an Agent Deck thread to finish and return its final agent text and stop reason. Poll deck_threads first when unsure whether a turn is running.',
    parameters: {
      type: 'object', additionalProperties: false, required: ['threadId'],
      properties: {
        threadId: { type: 'string' },
        timeoutMs: { type: 'number', description: 'Max wait in milliseconds (default 600000).' },
      },
    },
    output: { schema: { type: 'object' }, render: (_args, value) => text(value) },
    async execute(args, exec) {
      const timeoutMs = Number.isFinite(args.timeoutMs) ? args.timeoutMs : 600000
      const deadline = Date.now() + timeoutMs
      const id = args.threadId
      for (;;) {
        const thread = runtime.store.getThread(id)
        if (thread === null) throw new Error('unknown thread: ' + id)
        if (thread.status !== 'running' && thread.status !== 'starting') {
          const events = await runtime.store.readEvents(id, 0)
          const finalText = lastTurnText(events, thread.turnCount).slice(-12000)
          return { status: thread.status, stopReason: thread.lastStopReason, text: finalText, lastError: thread.lastError, turns: thread.turnCount }
        }
        if (Date.now() > deadline) return { status: thread.status, timedOut: true, turns: thread.turnCount }
        if (exec.signal?.aborted === true) throw new Error('aborted')
        await new Promise(resolve => setTimeout(resolve, 500))
      }
    },
  })

  register({
    name: 'deck_diff',
    description: 'Review an Agent Deck thread\'s changes: file list with stats, untracked files, and the unified diff against its base (truncated for context safety).',
    parameters: {
      type: 'object', additionalProperties: false, required: ['threadId'],
      properties: { threadId: { type: 'string' }, includePatch: { type: 'boolean', description: 'Include the unified diff text (default true, truncated to 20000 chars).' } },
    },
    output: { schema: { type: 'object' }, render: (_args, value) => text(value) },
    async execute(args) {
      const diff = await runtime.threadDiff(args.threadId)
      const includePatch = args.includePatch !== false
      return {
        base: diff.base, files: diff.files, untracked: diff.untracked, truncated: diff.truncated,
        ...(includePatch ? { patch: diff.patch.slice(0, 20000) } : {}),
      }
    },
  })

  register({
    name: 'deck_decide',
    description: 'Answer a pending Agent Deck permission approval. List pending approvals with deck_threads; option ids come from the approval\'s options array.',
    parameters: {
      type: 'object', additionalProperties: false, required: ['approvalId', 'optionId'],
      properties: { approvalId: { type: 'string' }, optionId: { type: 'string' } },
    },
    output: { schema: { type: 'object' }, render: (_args, value) => text(value) },
    async execute(args) {
      return await runtime.decide(args.approvalId, args.optionId)
    },
  })

  register({
    name: 'deck_ship',
    description: 'Ship an Agent Deck thread\'s work: commit all changes, optionally push the branch, and optionally open a GitHub PR with the signed-in gh CLI. Returns commit hash, push result, and PR URL.',
    parameters: {
      type: 'object', additionalProperties: false, required: ['threadId'],
      properties: {
        threadId: { type: 'string' },
        message: { type: 'string', description: 'Commit message (default: deck: thread changes).' },
        push: { type: 'boolean', description: 'Push the branch to origin (default false).' },
        pr: {
          type: 'object', additionalProperties: false,
          description: 'Open a GitHub PR after pushing; implies push.',
          properties: {
            title: { type: 'string' }, body: { type: 'string' }, base: { type: 'string' }, draft: { type: 'boolean' },
          },
        },
      },
    },
    output: { schema: { type: 'object' }, render: (_args, value) => text(value) },
    async execute(args) {
      const out = {}
      out.commit = await runtime.commit(args.threadId, args.message ?? 'deck: thread changes')
      const wantPush = args.push === true || args.pr !== undefined
      if (wantPush) out.push = await runtime.push(args.threadId)
      if (args.pr !== undefined) out.pr = await runtime.pullRequest(args.threadId, args.pr)
      return out
    },
  })

  return () => { for (const dispose of disposers) dispose() }
}
