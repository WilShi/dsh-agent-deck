/**
 * Same-origin JSON API client plus the live SSE stream. All state lives on
 * the host; this module only transports.
 * @module
 */
const BASE = '/agent-deck/api'

/**
 * @param {string} path
 * @param {{method?: string, body?: unknown}} [options]
 * @returns {Promise<{ok: boolean, status: number, body: any}>}
 */
async function call(path, options = {}) {
  try {
    const resp = await fetch(BASE + path, {
      method: options.method ?? 'GET',
      ...(options.body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(options.body) } : {}),
    })
    return { ok: resp.ok, status: resp.status, body: await resp.json().catch(() => ({})) }
  } catch (error) {
    return { ok: false, status: 0, body: { error: String(error?.message ?? error) } }
  }
}

export const api = {
  state: () => call('/state'),
  events: (id, from = 0) => call('/threads/' + id + '/events?from=' + from),
  createThread: request => call('/threads', { method: 'POST', body: request }),
  prompt: (id, text, attachments) => call('/threads/' + id + '/prompt', { method: 'POST', body: { text, attachments: attachments ?? [] } }),
  cancel: id => call('/threads/' + id + '/cancel', { method: 'POST' }),
  policy: (id, policy) => call('/threads/' + id + '/policy', { method: 'POST', body: { policy } }),
  setMode: (id, modeId) => call('/threads/' + id + '/mode', { method: 'POST', body: { modeId } }),
  archive: id => call('/threads/' + id + '/archive', { method: 'POST' }),
  unarchive: id => call('/threads/' + id + '/unarchive', { method: 'POST' }),
  remove: (id, keepWorktree) => call('/threads/' + id + (keepWorktree ? '?keepWorktree=true' : ''), { method: 'DELETE' }),
  handoff: (id, agentId, note) => call('/threads/' + id + '/handoff', { method: 'POST', body: { agentId, note } }),
  diff: (id, range) => call('/threads/' + id + '/diff' + (range != null && range.to != null ? '?to=' + range.to + (range.from != null ? '&from=' + range.from : '') : '')),
  setModel: (id, value) => call('/threads/' + id + '/model', { method: 'POST', body: { value } }),
  rollback: (id, turn) => call('/threads/' + id + '/rollback', { method: 'POST', body: { turn } }),
  fork: id => call('/threads/' + id + '/fork', { method: 'POST', body: {} }),
  files: (id, query) => call('/threads/' + id + '/files?query=' + encodeURIComponent(query ?? '')),
  fsChildren: path => call('/fs/children?path=' + encodeURIComponent(path)),
  createWorkspace: body => call('/workspaces', { method: 'POST', body }),
  removeRepo: path => call('/repos?path=' + encodeURIComponent(path), { method: 'DELETE' }),
  catalog: () => call('/agents/catalog'),
  installAgent: (id, scope) => call('/agents/' + id + '/install', { method: 'POST', body: { scope } }),
  uninstallAgent: (id, scope) => call('/agents/' + id + '/uninstall', { method: 'POST', body: { scope } }),
  agentConfigs: id => call('/agents/' + id + '/configs'),
  agentConfigRead: (id, path) => call('/agents/' + id + '/config?path=' + encodeURIComponent(path)),
  agentConfigSave: (id, path, content) => call('/agents/' + id + '/config', { method: 'POST', body: { path, content } }),
  agentConfigRestore: (id, path) => call('/agents/' + id + '/config/restore', { method: 'POST', body: { path } }),
  commit: (id, message) => call('/threads/' + id + '/commit', { method: 'POST', body: { message } }),
  push: id => call('/threads/' + id + '/push', { method: 'POST' }),
  pr: (id, body) => call('/threads/' + id + '/pr', { method: 'POST', body }),
  prStatus: id => call('/threads/' + id + '/pr'),
  decide: (approvalId, optionId) => call('/approvals/' + approvalId + '/decide', { method: 'POST', body: { optionId } }),
  refreshAgents: () => call('/agents/refresh', { method: 'POST' }),
  repos: () => call('/repos'),
  termRead: (id, from) => call('/threads/' + id + '/term?from=' + (from ?? 0)),
  termWrite: (id, line) => call('/threads/' + id + '/term', { method: 'POST', body: { line } }),
  termKill: id => call('/threads/' + id + '/term/kill', { method: 'POST', body: {} }),
  branchInfo: id => call('/threads/' + id + '/branch'),
  switchBranch: (id, name, create) => call('/threads/' + id + '/branch', { method: 'POST', body: { name, create } }),
  dshSessions: q => call('/dsh/sessions?q=' + encodeURIComponent(q ?? '')),
  mcpServers: () => call('/mcp/servers'),
  credDescribe: ref => call('/credentials/describe?ref=' + encodeURIComponent(ref)),
  credResolve: ref => call('/credentials/resolve?ref=' + encodeURIComponent(ref)),
  credSet: (ref, value) => call('/credentials/set', { method: 'POST', body: { ref, value } }),
  credUnset: ref => call('/credentials/unset', { method: 'POST', body: { ref } }),
  mcpRestart: name => call('/mcp/servers/' + name + '/restart', { method: 'POST', body: {} }),
  mcpProbe: name => call('/mcp/probe', { method: 'POST', body: { name } }),
  mcpTools: server => call('/mcp/tools', { method: 'POST', body: { server } }),
  remoteList: () => call('/remote/connections'),
  remoteAdd: conn => call('/remote/connections', { method: 'POST', body: conn }),
  remoteRemove: id => call('/remote/connections/' + id, { method: 'DELETE' }),
  remoteExec: (id, command) => call('/remote/exec', { method: 'POST', body: { id, command } }),
  remoteBrowse: (id, path) => call('/remote/list', { method: 'POST', body: { id, path } }),
  mcpCall: (server, tool, args) => call('/mcp/call', { method: 'POST', body: { server, tool, args } }),
  dshSession: id => call('/dsh/sessions/' + id),
  addRepo: path => call('/repos', { method: 'POST', body: { path } }),
  branches: path => call('/branches?path=' + encodeURIComponent(path)),
}

/**
 * Open the live event stream with automatic reconnect.
 * @param {(frame: object) => void} onFrame
 * @param {(state: string) => void} onStatus connecting | live | reconnecting | offline
 * @returns {{close: () => void}}
 */
export function openEventStream(onFrame, onStatus) {
  let source = null
  let closed = false
  let everOpened = false
  const connect = () => {
    if (closed) return
    onStatus(everOpened ? 'reconnecting' : 'connecting')
    source = new EventSource(BASE + '/events')
    source.onopen = () => { everOpened = true; onStatus('live') }
    source.onmessage = message => {
      try { onFrame(JSON.parse(message.data)) } catch { /* malformed frame */ }
    }
    source.onerror = () => {
      if (closed) return
      onStatus(navigator.onLine === false ? 'offline' : 'reconnecting')
    }
  }
  connect()
  return {
    close() {
      closed = true
      if (source !== null) source.close()
    },
  }
}
