/**
 * Read-only bridge into DSH-configured MCP servers (Jira/Linear/etc):
 * list tools and call read-only tools so deck threads can be seeded from issues.
 * @module
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const READ_ONLY = /(^|[_-])(list|search|get|read|query|fetch)([_-]|$)/i
const CREDENTIAL_TOKEN = /\$\{credential:([A-Za-z_][A-Za-z0-9_]*)\}/g

/** Expand `${credential:REF}` templates when a 0.3 manager hands over raw entries. */
async function expandTemplate(value, ctx) {
  if (typeof value !== 'string' || !value.includes('${credential:')) return value
  const credentials = ctx?.get?.('credentials')
  if (credentials === undefined) throw new Error('credentials service unavailable for MCP template')
  let out = ''
  let cursor = 0
  for (const match of value.matchAll(CREDENTIAL_TOKEN)) {
    const ref = match[1]
    const found = await credentials.resolve(ref)
    if (found === undefined || typeof found.value !== 'string') throw new Error('credential not configured for MCP template: ' + ref)
    out += value.slice(cursor, match.index) + found.value
    cursor = match.index + match[0].length
  }
  return out + value.slice(cursor)
}

async function expandTemplates(record, ctx) {
  const out = {}
  for (const [key, value] of Object.entries(record ?? {})) out[key] = await expandTemplate(value, ctx)
  return out
}

/**
 * Resolve one server's client configuration across DSH versions.
 * 0.2.x exposes `manager.toClientConfig(name, entry)`; 0.3.0 removed that
 * method and keeps the same resolved entry shapes in its volatile config and
 * registration maps. Rebuild the config there (including credential templates)
 * so the MCP SDK transports keep working.
 */
export async function clientConfigFor(manager, name, ctx) {
  const configured = manager.config?.servers?.get?.() ?? {}
  const entry = manager.registrations?.get?.(name) ?? configured[name]
  if (entry === undefined) throw new Error('server not configured in DSH: ' + name)
  // 0.2.x toClientConfig takes (name, entry); 0.3.0 removed the method.
  const config = typeof manager.toClientConfig === 'function' ? manager.toClientConfig(name, entry) : entry
  return {
    ...config,
    env: await expandTemplates(config.env, ctx),
    headers: await expandTemplates(config.headers, ctx),
    url: await expandTemplate(config.url, ctx),
  }
}

export async function withMcpClient(manager, name, fn, ctx) {
  const listed = manager.list().find(s => s.name === name)
  if (listed === undefined || listed.configured !== true) throw new Error('server not configured in DSH: ' + name)
  const config = await clientConfigFor(manager, name, ctx)
  const transport = config.transport === 'stdio'
    ? new StdioClientTransport({ command: config.command, args: config.args ?? [], env: { ...process.env, ...(config.env ?? {}) }, cwd: config.cwd || undefined })
    : new StreamableHTTPClientTransport(new URL(config.url), config.headers && Object.keys(config.headers).length > 0
      ? { requestInit: { headers: config.headers } }
      : undefined)
  const client = new Client({ name: 'agent-deck-bridge', version: '0.1.0' })
  await client.connect(transport)
  try {
    return await fn(client)
  } finally {
    await client.close().catch(() => {})
  }
}

export async function listMcpTools(manager, name, ctx) {
  return withMcpClient(manager, name, async client => {
    const res = await client.listTools()
    return (res.tools ?? []).map(t => ({ name: t.name, description: t.description ?? '' }))
  }, ctx)
}

export async function callMcpReadOnly(manager, name, tool, args, ctx) {
  if (!READ_ONLY.test(tool)) throw new Error('only read-only tools allowed via deck bridge: ' + tool)
  return withMcpClient(manager, name, async client => {
    const res = await client.callTool({ name: tool, arguments: args ?? {} })
    return res
  }, ctx)
}
