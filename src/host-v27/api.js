/**
 * HTTP API for the deck client: JSON endpoints plus one SSE stream under
 * /agent-deck/api. Mutations and reads require a same-origin (or non-browser)
 * caller; thread progress rides the SSE stream instead of blocking requests.
 * @module
 */
import { DeckError } from './runtime.js'
import { listDshSessions, getDshSession, handoffSeed } from './dsh.js'
import { listMcpTools, callMcpReadOnly } from './mcp-bridge.js'
import { DeckGitError } from './git.js'

export const API_PREFIX = '/agent-deck/api'
const SSE_HEARTBEAT_MS = 15000
const CLIENT_MODULE_ID = '@wilshi/dsh-agent-deck'

/**
 * Enforce same-origin for browser callers: an absent Origin header means a
 * non-browser caller; otherwise the Origin host must match the request host.
 * @param {import('node:http').IncomingMessage} req
 */
export function isSameOrigin(req) {
  const origin = req.headers.origin
  const fetchSite = typeof req.headers['sec-fetch-site'] === 'string' ? req.headers['sec-fetch-site'] : undefined
  if (origin === undefined) return fetchSite === undefined || fetchSite === 'same-origin' || fetchSite === 'none'
  try {
    const parsed = new URL(origin)
    const host = req.headers.host ?? ''
    return parsed.host === host
  } catch { return false }
}

/** @param {import('node:http').ServerResponse} res @param {number} status @param {unknown} body */
function sendJson(res, status, body) {
  const text = JSON.stringify(body)
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(text)
}

/** Read a bounded JSON request body. */
function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', chunk => {
      size += chunk.length
      if (size > maxBytes) { reject(new DeckError('request body too large')); req.destroy(); return }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (chunks.length === 0) { resolve({}); return }
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))) } catch { reject(new DeckError('invalid JSON body')) }
    })
    req.on('error', reject)
  })
}

/** Live event stream: every persisted event plus meta frames. */
function handleEvents(req, res, runtime) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  })
  res.write('retry: 3000\n\n')
  const send = frame => { res.write('data: ' + JSON.stringify(frame) + '\n\n') }
  send({ kind: 'hello', ts: Date.now() })
  send({ kind: 'repos', repos: runtime.repoList() })
  const unsubscribe = runtime.subscribe(send)
  const heartbeat = setInterval(() => { try { res.write(': hb\n\n') } catch { /* closed */ } }, SSE_HEARTBEAT_MS)
  req.on('close', () => {
    clearInterval(heartbeat)
    unsubscribe()
    try { res.end() } catch { /* already closed */ }
  })
}

/**
 * True when a non-loopback caller reached this route with an authenticated
 * DSH peer. 0.3.0 hands the admitted Peer to the route handler and no longer
 * exposes connection.isAuthenticated; older hosts expose connection.admit.
 */
export function isRemoteAuthorized(req, connection, peer) {
  if (peer !== undefined) return true
  if (typeof connection?.isAuthenticated === 'function') return connection.isAuthenticated(req) === true
  if (typeof connection?.admit === 'function') {
    try { return connection.admit(req)?.peer !== undefined } catch { return false }
  }
  return false
}

/** True when the request comes from the local machine. */
export function isLoopbackRequest(req) {
  const peer = req.socket?.remoteAddress ?? ''
  return peer === '127.0.0.1' || peer === '::1' || peer === '::ffff:127.0.0.1'
}

/**
 * Build the prefix handler for the deck API.
 * @param {object} runtime DeckRuntime
 * @param {object} config resolved plugin config
 * @param {object} [connection] optional host connection service for remote auth
 */
export function createApiHandler(runtime, config, connection) {
  return async function handler(req, res, peer) {
    try {
      const url = new URL(req.url ?? '/', 'http://deck.local')
      const path = url.pathname.startsWith(API_PREFIX) ? url.pathname.slice(API_PREFIX.length) : url.pathname
      if (!isSameOrigin(req)) return sendJson(res, 403, { error: 'cross-origin request rejected', code: 'CROSS_ORIGIN' })
      if (!isLoopbackRequest(req) && connection !== undefined && !isRemoteAuthorized(req, connection, peer)) {
        return sendJson(res, 401, { error: 'authentication required for remote access', code: 'AUTH' })
      }
      const method = req.method ?? 'GET'
      const segments = path.split('/').filter(Boolean)

      if (method === 'GET' && path === '/events') return handleEvents(req, res, runtime)
      if (method === 'GET' && path === '/state') return sendJson(res, 200, runtime.state())
      if (method === 'GET' && path === '/version') return sendJson(res, 200, { name: 'dsh-agent-deck', version: config.version })
      if (method === 'GET' && path === '/agents') return sendJson(res, 200, { agents: runtime.registry.list() })
      if (method === 'POST' && path === '/agents/refresh') return sendJson(res, 200, { agents: await runtime.registry.refresh() })
      if (method === 'GET' && path === '/agents/catalog') return sendJson(res, 200, { catalog: runtime.registry.catalog() })
      if (method === 'GET' && /^\/threads\/[\w-]+\/term$/.test(path)) {
        return sendJson(res, 200, runtime.termRead(path.split('/')[2], url.searchParams.get('from') ?? 0))
      }
      if (method === 'GET' && /^\/threads\/[\w-]+\/branch$/.test(path)) {
        return sendJson(res, 200, await runtime.branchInfo(path.split('/')[2]))
      }
      if (method === 'POST' && /^\/threads\/[\w-]+\/(term|term\/kill|branch)$/.test(path)) {
        const parts = path.split('/')
        const id = parts[2]
        const action = parts.slice(3).join('/')
        const body = await readBody(req, config.maxBodyBytes)
        if (action === 'term') return sendJson(res, 200, runtime.termWrite(id, body.line))
        if (action === 'term/kill') return sendJson(res, 200, runtime.termKill(id))
        if (action === 'branch') return sendJson(res, 200, await runtime.switchBranch(id, body.name, body.create === true))
      }
      if (method === 'GET' && path === '/debug/graph') {
        const modules = runtime.ctx.get('clientModules')
        if (modules === undefined) return sendJson(res, 200, { modules: false })
        const entries = modules.graph?.()?.entries
        const row = Array.isArray(entries) ? entries.find(e => e.id === CLIENT_MODULE_ID || e.id === 'dsh-agent-deck') : undefined
        const id = row?.id ?? CLIENT_MODULE_ID
        return sendJson(res, 200, { rev: row?.rev ?? null, baseline: modules.artifactBaseline?.(id) ?? null, path: modules.clientPath?.(id) ?? null })
      }
      if (method === 'GET' && path === '/remote/connections') return sendJson(res, 200, { connections: runtime.remotes.list() })
      if (method === 'POST' && path === '/remote/connections') {
        const body = await readBody(req, config.maxBodyBytes)
        return sendJson(res, 200, { id: runtime.remotes.add(body) })
      }
      if (method === 'DELETE' && /^\/remote\/connections\/[\w]+$/.test(path)) {
        runtime.remotes.remove(path.split('/')[3])
        return sendJson(res, 200, { ok: true })
      }
      if (method === 'POST' && path === '/remote/exec') {
        const body = await readBody(req, config.maxBodyBytes)
        return sendJson(res, 200, { output: await runtime.remotes.exec(body.id, body.command) })
      }
      if (method === 'POST' && path === '/remote/list') {
        const body = await readBody(req, config.maxBodyBytes)
        return sendJson(res, 200, { entries: await runtime.remotes.listDir(body.id, body.path) })
      }
      if (method === 'POST' && path === '/mcp/tools') {
        const manager = runtime.ctx.get('mcpManager')
        if (manager === undefined) throw new DeckError('mcpManager unavailable')
        const body = await readBody(req, config.maxBodyBytes)
        return sendJson(res, 200, { tools: await listMcpTools(manager, body.server, runtime.ctx) })
      }
      if (method === 'POST' && path === '/mcp/call') {
        const manager = runtime.ctx.get('mcpManager')
        if (manager === undefined) throw new DeckError('mcpManager unavailable')
        const body = await readBody(req, config.maxBodyBytes)
        return sendJson(res, 200, await callMcpReadOnly(manager, body.server, body.tool, body.args, runtime.ctx))
      }
      if (method === 'GET' && path === '/credentials/describe') {
        const creds = runtime.ctx.get('credentials')
        if (creds === undefined) throw new DeckError('credentials unavailable')
        const ref = url.searchParams.get('ref') ?? ''
        if (!/^[\w.-]{1,80}$/.test(ref)) throw new DeckError('invalid credential ref')
        return sendJson(res, 200, await creds.describe(ref))
      }
      if (method === 'GET' && path === '/credentials/resolve') {
        const creds = runtime.ctx.get('credentials')
        if (creds === undefined) throw new DeckError('credentials unavailable')
        const ref = url.searchParams.get('ref') ?? ''
        if (!/^[\w.-]{1,80}$/.test(ref)) throw new DeckError('invalid credential ref')
        const found = await creds.resolve(ref)
        return sendJson(res, 200, { present: found !== undefined, source: found?.source ?? null })
      }
      if (method === 'POST' && /^\/credentials\/(set|unset)$/.test(path)) {
        const creds = runtime.ctx.get('credentials')
        if (creds === undefined) throw new DeckError('credentials unavailable')
        const body = await readBody(req, config.maxBodyBytes)
        if (typeof body.ref !== 'string' || !/^[\w.-]{1,80}$/.test(body.ref)) throw new DeckError('invalid credential ref')
        if (path.endsWith('/set')) {
          if (typeof body.value !== 'string' || body.value === '' || body.value.length > 4000) throw new DeckError('invalid credential value')
          await creds.set(body.ref, body.value)
        } else {
          await creds.unset(body.ref)
        }
        return sendJson(res, 200, { ok: true })
      }
      if (method === 'GET' && path === '/mcp/servers') {
        const manager = runtime.ctx.get('mcpManager')
        if (manager === undefined) throw new DeckError('mcpManager unavailable')
        return sendJson(res, 200, { servers: manager.list() })
      }
      if (method === 'POST' && /^\/mcp\/servers\/[\w-]+\/restart$/.test(path)) {
        const manager = runtime.ctx.get('mcpManager')
        if (manager === undefined) throw new DeckError('mcpManager unavailable')
        await manager.restart(path.split('/')[3])
        return sendJson(res, 200, { ok: true })
      }
      if (method === 'POST' && path === '/mcp/probe') {
        const manager = runtime.ctx.get('mcpManager')
        if (manager === undefined) throw new DeckError('mcpManager unavailable')
        const body = await readBody(req, config.maxBodyBytes)
        const status = await manager.probe(body.name)
        return sendJson(res, 200, { status })
      }
      if (method === 'GET' && path === '/dsh/sessions') {
        return sendJson(res, 200, { sessions: listDshSessions(url.searchParams.get('q') ?? '', Math.min(Number(url.searchParams.get('limit') ?? '30'), 100)) })
      }
      if (method === 'GET' && /^\/dsh\/sessions\/[\w-]+$/.test(path)) {
        const rec = getDshSession(path.split('/')[3])
        if (rec === null) throw new DeckError('unknown dsh session')
        return sendJson(res, 200, { session: rec, seed: handoffSeed(rec) })
      }
      if (method === 'GET' && /^\/agents\/[\w-]+\/configs$/.test(path)) {
        const id = path.split('/')[2]
        return sendJson(res, 200, { configs: runtime.registry.configs(id) })
      }
      if (method === 'GET' && /^\/agents\/[\w-]+\/config$/.test(path)) {
        const id = path.split('/')[2]
        return sendJson(res, 200, runtime.registry.readConfig(id, url.searchParams.get('path') ?? ''))
      }
      if (method === 'POST' && /^\/agents\/[\w-]+\/(install|uninstall|config|config\/restore)$/.test(path)) {
        const parts = path.split('/')
        const id = parts[2]
        const action = parts.slice(3).join('/')
        const body = await readBody(req, config.maxBodyBytes)
        if (action === 'install') return sendJson(res, 200, await runtime.registry.install(id, body.scope === 'global' ? 'global' : 'local'))
        if (action === 'uninstall') return sendJson(res, 200, await runtime.registry.uninstall(id, body.scope === 'global' ? 'global' : 'local'))
        if (action === 'config') return sendJson(res, 200, runtime.registry.writeConfig(id, body.path, body.content))
        if (action === 'config/restore') return sendJson(res, 200, runtime.registry.restoreConfig(id, body.path))
      }
      if (method === 'GET' && path === '/fs/file') {
        const file = await runtime.fsFile(url.searchParams.get('path') ?? '')
        res.writeHead(200, { 'Content-Type': file.mime, 'Content-Length': file.buf.byteLength, 'Cache-Control': 'private, max-age=60' })
        res.end(file.buf)
        return
      }
      if (method === 'GET' && path === '/fs/children') {
        return sendJson(res, 200, await runtime.fsChildren(url.searchParams.get('path') ?? ''))
      }
      if (method === 'POST' && path === '/workspaces') {
        const body = await readBody(req, config.maxBodyBytes)
        return sendJson(res, 200, await runtime.createWorkspace(body))
      }
      if (method === 'DELETE' && path === '/repos') {
        return sendJson(res, 200, await runtime.removeRepo(url.searchParams.get('path') ?? ''))
      }
      if (method === 'GET' && path === '/repos') return sendJson(res, 200, runtime.repoList())
      if (method === 'POST' && path === '/repos') {
        const body = await readBody(req, config.maxBodyBytes)
        if (typeof body.path !== 'string' || body.path === '') throw new DeckError('path is required')
        return sendJson(res, 200, await runtime.addRepo(body.path))
      }
      if (method === 'GET' && path === '/branches') {
        const repoPath = url.searchParams.get('path')
        if (repoPath === null || repoPath === '') throw new DeckError('path query parameter is required')
        const info = await runtime.git.repoInfo(repoPath)
        return sendJson(res, 200, await runtime.git.listBranches(info.root))
      }
      if (method === 'POST' && path === '/threads') {
        const body = await readBody(req, config.maxBodyBytes)
        if (typeof body.repoPath !== 'string' || body.repoPath === '') throw new DeckError('repoPath is required')
        if (typeof body.agentId !== 'string' || body.agentId === '') throw new DeckError('agentId is required')
        const thread = await runtime.createThread(body)
        return sendJson(res, 200, { thread })
      }
      if (segments[0] === 'approvals' && segments[2] === 'decide' && method === 'POST') {
        const body = await readBody(req, config.maxBodyBytes)
        if (typeof body.optionId !== 'string') throw new DeckError('optionId is required')
        return sendJson(res, 200, await runtime.decide(segments[1], body.optionId))
      }
      if (segments[0] === 'threads' && segments[1] !== undefined) {
        const id = segments[1]
        const action = segments[2]
        if (method === 'GET' && action === 'events') {
          const from = Number(url.searchParams.get('from') ?? '0')
          const limit = Math.min(Number(url.searchParams.get('limit') ?? '20000'), 50000)
          return sendJson(res, 200, { events: await runtime.store.readEvents(id, Number.isFinite(from) ? from : 0, limit) })
        }
        if (method === 'GET' && action === 'files') {
          return sendJson(res, 200, { files: await runtime.listFiles(id, url.searchParams.get('query') ?? '') })
        }
        if (method === 'GET' && action === 'diff') {
          const fromRaw = url.searchParams.get('from')
          const toRaw = url.searchParams.get('to')
          const range = toRaw !== null ? { from: fromRaw !== null ? Number(fromRaw) : null, to: Number(toRaw) } : null
          return sendJson(res, 200, await runtime.threadDiff(id, range))
        }
        if (method === 'GET' && action === 'pr') return sendJson(res, 200, { pr: await runtime.prStatus(id) })
        if (method === 'GET' && action === 'diagnostics') return sendJson(res, 200, runtime.diagnostics(id))
        if (method === 'DELETE' && action === undefined) {
          const keepWorktree = url.searchParams.get('keepWorktree') === 'true'
          await runtime.remove(id, { removeWorktree: !keepWorktree })
          return sendJson(res, 200, { ok: true })
        }
        if (method === 'POST') {
          const body = await readBody(req, config.maxBodyBytes)
          switch (action) {
            case 'prompt': {
              if (typeof body.text !== 'string' || body.text.trim() === '') throw new DeckError('text is required')
              const attachments = Array.isArray(body.attachments) ? body.attachments : []
              for (const att of attachments) {
                if (typeof att?.name !== 'string' || typeof att?.data !== 'string' || !/^image\/(png|jpeg|webp|gif)$/.test(String(att?.mimeType))) throw new DeckError('invalid attachment')
                if (att.data.length > 8 * 1024 * 1024) throw new DeckError('attachment too large')
              }
              const { turn } = await runtime.startTurn(id, body.text, attachments)
              return sendJson(res, 200, { ok: true, turn })
            }
            case 'cancel':
              runtime.cancel(id)
              return sendJson(res, 200, { ok: true })
            case 'policy':
              return sendJson(res, 200, { thread: runtime.setPolicy(id, body.policy) })
            case 'mode': {
              if (typeof body.modeId !== 'string') throw new DeckError('modeId is required')
              return sendJson(res, 200, { thread: await runtime.setMode(id, body.modeId) })
            }
            case 'model': {
              if (typeof body.value !== 'string') throw new DeckError('value is required')
              return sendJson(res, 200, { thread: await runtime.setModel(id, body.value) })
            }
            case 'rollback': {
              const turn = Number(body.turn)
              if (!Number.isFinite(turn)) throw new DeckError('turn is required')
              return sendJson(res, 200, await runtime.rollback(id, turn))
            }
            case 'fork': {
              return sendJson(res, 200, { thread: await runtime.fork(id) })
            }
            case 'archive':
              await runtime.archive(id)
              return sendJson(res, 200, { ok: true })
            case 'unarchive':
              await runtime.unarchive(id)
              return sendJson(res, 200, { ok: true })
            case 'handoff': {
              if (typeof body.agentId !== 'string') throw new DeckError('agentId is required')
              const { turn } = await runtime.handoff(id, body.agentId, body.note)
              return sendJson(res, 200, { ok: true, turn })
            }
            case 'commit': {
              const message = typeof body.message === 'string' && body.message.trim() !== '' ? body.message.trim() : 'deck: thread changes'
              return sendJson(res, 200, await runtime.commit(id, message))
            }
            case 'push':
              return sendJson(res, 200, await runtime.push(id))
            case 'pr':
              return sendJson(res, 200, await runtime.pullRequest(id, body))
            default:
              break
          }
        }
      }
      return sendJson(res, 404, { error: 'no such endpoint: ' + method + ' ' + path, code: 'NOT_FOUND' })
    } catch (error) {
      const expected = error instanceof DeckError || error instanceof DeckGitError
      const status = expected ? 400 : 500
      if (!expected) console.error('[agent-deck] api failure:', error)
      return sendJson(res, status, { error: String(error.message ?? error), code: expected ? 'DECK' : 'INTERNAL' })
    }
  }
}
