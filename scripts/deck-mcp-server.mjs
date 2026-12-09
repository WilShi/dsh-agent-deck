/**
 * Deck MCP server: exposes deck control-plane tools to DSH sessions over stdio.
 * Registered into DSH mcpManager by the host plugin; talks to the deck HTTP API.
 * @module
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'

const BASE = process.env.DECK_BASE ?? 'http://127.0.0.1:54861'
const API = BASE + '/agent-deck/api'
const call = async (path, options = {}) => {
  const resp = await fetch(API + path, {
    method: options.method ?? 'GET',
    ...(options.body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(options.body) } : {}),
  })
  return { ok: resp.ok, status: resp.status, body: await resp.json().catch(() => ({})) }
}
const text = value => ({ content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 1) }] })

const server = new McpServer({ name: 'agent-deck', version: '0.1.0' })
server.registerTool('deck_list_threads', { description: 'List deck coding-agent threads with status and workspace.', inputSchema: {} }, async () => {
  const r = await call('/state')
  return text((r.body.threads ?? []).map(t => ({ id: t.id, title: t.title, status: t.status, agent: t.agentId, cwd: t.cwd })))
})
server.registerTool('deck_create_thread', { description: 'Create a deck thread in a registered repo and start its first turn.', inputSchema: { repoPath: z.string(), task: z.string(), agentId: z.string().optional(), title: z.string().optional() } }, async args => {
  const r = await call('/threads', { method: 'POST', body: { repoPath: args.repoPath, task: args.task, agentId: args.agentId ?? 'claude', title: args.title, worktree: true, policy: 'allow' } })
  return text(r.body)
})
server.registerTool('deck_thread_diff', { description: 'Working-tree diff of a deck thread vs its base.', inputSchema: { threadId: z.string() } }, async args => {
  const r = await call('/threads/' + args.threadId + '/diff')
  return text({ files: r.body.files, patch: (r.body.patch ?? '').slice(0, 20000) })
})
server.registerTool('deck_decide_approval', { description: 'Answer a pending deck approval (allow/reject option id).', inputSchema: { approvalId: z.string(), optionId: z.string() } }, async args => {
  const r = await call('/approvals/' + args.approvalId + '/decide', { method: 'POST', body: { optionId: args.optionId } })
  return text(r.body)
})
server.registerTool('deck_term_run', { description: 'Run a shell command in the thread worktree terminal and return recent output.', inputSchema: { threadId: z.string(), line: z.string() } }, async args => {
  await call('/threads/' + args.threadId + '/term', { method: 'POST', body: { line: args.line } })
  await new Promise(r => setTimeout(r, 900))
  const r = await call('/threads/' + args.threadId + '/term?from=0')
  return text((r.body.text ?? '').slice(-4000))
})
server.registerTool('deck_switch_branch', { description: 'Switch (or create) a git branch in the thread worktree.', inputSchema: { threadId: z.string(), name: z.string(), create: z.boolean().optional() } }, async args => {
  const r = await call('/threads/' + args.threadId + '/branch', { method: 'POST', body: { name: args.name, create: args.create === true } })
  return text(r.body)
})
await server.connect(new StdioServerTransport())
