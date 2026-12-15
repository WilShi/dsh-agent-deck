/**
 * Read-only bridge into DSH-configured MCP servers (Jira/Linear/etc):
 * list tools and call read-only tools so deck threads can be seeded from issues.
 * @module
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const READ_ONLY = /(^|[_-])(list|search|get|read|query|fetch)([_-]|$)/i

export async function withMcpClient(manager, name, fn) {
  const listed = manager.list().find(s => s.name === name)
  if (listed === undefined || listed.configured !== true) throw new Error('server not configured in DSH: ' + name)
  const config = manager.toClientConfig(name)
  const transport = config.transport === 'stdio'
    ? new StdioClientTransport({ command: config.command, args: config.args ?? [], env: { ...process.env, ...(config.env ?? {}) }, cwd: config.cwd || undefined })
    : new StreamableHTTPClientTransport(new URL(config.url))
  const client = new Client({ name: 'agent-deck-bridge', version: '0.1.0' })
  await client.connect(transport)
  try {
    return await fn(client)
  } finally {
    await client.close().catch(() => {})
  }
}

export async function listMcpTools(manager, name) {
  return withMcpClient(manager, name, async client => {
    const res = await client.listTools()
    return (res.tools ?? []).map(t => ({ name: t.name, description: t.description ?? '' }))
  })
}

export async function callMcpReadOnly(manager, name, tool, args) {
  if (!READ_ONLY.test(tool)) throw new Error('only read-only tools allowed via deck bridge: ' + tool)
  return withMcpClient(manager, name, async client => {
    const res = await client.callTool({ name: tool, arguments: args ?? {} })
    return res
  })
}
