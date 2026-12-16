/**
 * dsh-agent-deck host entry: a unified control plane for local coding agents.
 * One function plugin mounts the deck runtime, its HTTP/SSE API, and the
 * chat-facing deck tools; the browser half is discovered via dsh.client.
 * @module
 */
import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'
import { isAbsolute, join, resolve } from 'node:path'
import { DeckRuntime } from './runtime.js'
import { createApiHandler, API_PREFIX } from './api.js'
import { registerDeckTools } from './tools.js'

export const name = '@wilshi/dsh-agent-deck'
export const inject = ['webServer', 'subprocess', 'tools', 'mcpManager']

const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))

/**
 * Resolve explicit defaults for every deployment-varying choice.
 * @param {object} config raw cordis row config
 */
export function resolveConfig(config = {}) {
  const dshHome = process.env.DSH_HOME ?? join(homedir(), '.dsh')
  const dataDir = config.dataDir ?? join(dshHome, 'agent-deck')
  if (!isAbsolute(dataDir)) throw new Error('agent-deck: dataDir must be an absolute path')
  const approvalPolicy = config.approvalPolicy ?? 'ask'
  if (!['ask', 'allow', 'reject'].includes(approvalPolicy)) throw new Error('agent-deck: invalid approvalPolicy ' + approvalPolicy)
  const customAgents = (config.customAgents ?? []).map(agent => {
    if (typeof agent.id !== 'string' || typeof agent.name !== 'string' || typeof agent.command !== 'string') {
      throw new Error('agent-deck: customAgents entries need id, name, and command')
    }
    if (!isAbsolute(agent.command)) throw new Error('agent-deck: custom agent command must be absolute: ' + agent.command)
    return { id: agent.id, name: agent.name, command: agent.command, args: agent.args ?? [], env: agent.env ?? {}, notes: agent.notes ?? null }
  })
  const forwardEnv = config.forwardEnv ?? []
  if (!Array.isArray(forwardEnv) || forwardEnv.some(n => typeof n !== 'string')) throw new Error('agent-deck: forwardEnv must be a string array')
  return {
    version: pkg.version,
    dataDir: resolve(dataDir),
    approvalPolicy,
    branchPrefix: config.branchPrefix ?? 'deck/',
    initTimeoutMs: config.initTimeoutMs ?? 30000,
    sessionTimeoutMs: config.sessionTimeoutMs ?? 60000,
    disposeEofGraceMs: config.disposeEofGraceMs ?? 6000,
    disposeGraceMs: config.disposeGraceMs ?? 3000,
    gitTimeoutMs: config.gitTimeoutMs ?? 120000,
    worktreeTimeoutMs: config.worktreeTimeoutMs ?? 300000,
    pushTimeoutMs: config.pushTimeoutMs ?? 120000,
    ghTimeoutMs: config.ghTimeoutMs ?? 120000,
    maxBodyBytes: config.maxBodyBytes ?? 12 * 1024 * 1024,
    maxDiffBytes: config.maxDiffBytes ?? 4 * 1024 * 1024,
    forwardEnv,
    agents: config.agents ?? {},
    customAgents,
  }
}

/**
 * Mount the deck.
 * @param {object} ctx host context
 * @param {object} config raw cordis row config
 */
export function apply(ctx, config = {}) {
  const resolved = resolveConfig(config)
  const runtime = new DeckRuntime(ctx, resolved)
  ctx.effect(() => {
    const started = runtime.start()
    started.catch(error => console.error('[agent-deck] startup failed:', error))
    return async () => {
      await started.catch(() => {})
      await runtime.dispose()
    }
  }, 'agent-deck: runtime')
  ctx.effect(
    // 0.3.0 WebRoutes default to auth 'required' (Connection admits via cookie); state it explicitly.
    () => ctx.webServer.register({ kind: 'prefix', path: API_PREFIX, auth: 'required', handler: createApiHandler(runtime, resolved, ctx.get('connection')) }),
    'agent-deck: api route',
  )
  ctx.effect(() => registerDeckTools(ctx, runtime), 'agent-deck: tools')
  ctx.effect(() => {
    const modules = ctx.get('clientModules')
    if (modules !== undefined && typeof modules.rebuilt === 'function') {
      try { modules.rebuilt(pkg.name) } catch { /* entry not loaded yet */ }
    }
  }, 'agent-deck: refresh client artifact rev')
  ctx.effect(() => {
    const manager = ctx.get('mcpManager')
    if (manager === undefined || typeof manager.register !== 'function') return
    return manager.register('agent-deck', {
      transport: 'stdio',
      command: process.execPath,
      args: [join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'scripts', 'deck-mcp-server.mjs')],
      env: { DECK_BASE: 'http://127.0.0.1:' + ctx.webServer.port },
      cwd: join(dirname(fileURLToPath(import.meta.url)), '..', '..'),
      startupTimeoutMs: 20000,
    })
  }, 'agent-deck: mcp server')
}
