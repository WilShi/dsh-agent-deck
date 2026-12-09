/**
 * Agent registry: detects locally installed coding-agent CLIs and resolves
 * the ACP launch spec for each. Claude Code and Codex are driven through the
 * Zed ACP adapters installed as plugin dependencies; Kimi uses its native
 * ACP server; custom agents are plain command+args ACP servers.
 * @module
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const PLUGIN_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

/** Built-in agent definitions. detect names the CLI whose login state is used. */
const BUILTINS = [
  { id: 'claude', name: 'Claude Code', detect: 'claude', adapter: '@agentclientprotocol/claude-agent-acp',
    notes: 'Uses your local Claude Code login. Driven through the claude-code-acp adapter.' },
  { id: 'codex', name: 'Codex', detect: 'codex', adapter: '@zed-industries/codex-acp',
    notes: 'Uses your local Codex login. Driven through the codex-acp adapter.' },
  { id: 'kimi', name: 'Kimi Code', detect: 'kimi', nativeArgs: ['acp'],
    notes: 'Native kimi acp. Requires a Kimi account login (kimi login); third-party model config alone is not enough.' },
]

/** Resolve an installed adapter package to its bin entry file. */
function adapterEntry(packageName) {
  try {
    const pkgDir = join(PLUGIN_ROOT, 'node_modules', packageName)
    const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'))
    const bin = typeof pkg.bin === 'string' ? pkg.bin : Object.values(pkg.bin ?? {})[0]
    if (bin === undefined) return null
    return join(pkgDir, bin)
  } catch { return null }
}

export class AgentRegistry {
  /**
   * @param {object} ctx host context (subprocess service)
   * @param {object} config resolved plugin config
   */
  constructor(ctx, config) {
    this.ctx = ctx
    this.config = config
    /** @type {Map<string, object>} */
    this.entries = new Map()
    for (const def of BUILTINS) {
      this.entries.set(def.id, { ...def, kind: 'builtin', available: false, path: null, launch: null, error: null })
    }
    for (const custom of config.customAgents) {
      this.entries.set(custom.id, { ...custom, kind: 'custom', detect: custom.command, available: false, path: null, launch: null, error: null })
    }
  }

  list() { return [...this.entries.values()].map(e => ({
    id: e.id, name: e.name, kind: e.kind, available: e.available, path: e.path,
    notes: e.notes ?? null, error: e.error, disabled: e.disabled === true,
  })) }

  get(id) { return this.entries.get(id) ?? null }

  /** Re-detect every agent; safe to call repeatedly. */
  async refresh() {
    const baseEnv = { ...process.env }
    await Promise.all([...this.entries.values()].map(async entry => {
      const override = this.config.agents[entry.id] ?? {}
      if (override.disabled === true || entry.disabled === true) {
        entry.available = false; entry.disabled = true; entry.launch = null
        entry.error = 'disabled by configuration'
        return
      }
      entry.disabled = false
      const detectCommand = override.command ?? entry.detect
      try {
        const resolved = await this.ctx.subprocess.resolveExecutable(detectCommand, baseEnv)
        entry.path = resolved
        entry.available = true
        entry.error = null
        entry.launch = this.launchSpec(entry, override, resolved)
      } catch (error) {
        entry.available = false
        entry.path = null
        entry.launch = null
        entry.error = detectCommand + ' not found on PATH'
      }
    }))
    return this.list()
  }

  /** Build the spawn spec for one agent. */
  launchSpec(entry, override, resolvedCli) {
    const pathDirs = [dirname(resolvedCli), dirname(process.execPath)]
    const augmentedPath = [...new Set([...pathDirs, ...(process.env.PATH ?? '').split(':')])].filter(Boolean).join(':')
    /** @type {Record<string, string>} */
    const env = { PATH: augmentedPath }
    for (const name of this.config.forwardEnv) {
      const value = process.env[name]
      if (value !== undefined) env[name] = value
    }
    Object.assign(env, override.env ?? {}, entry.env ?? {})
    if (override.command !== undefined && entry.kind === 'custom') {
      return { argv: [override.command, ...(override.args ?? entry.args ?? [])], env }
    }
    if (entry.adapter !== undefined) {
      const adapterFile = adapterEntry(entry.adapter)
      if (adapterFile === null) {
        entry.available = false
        entry.error = 'adapter ' + entry.adapter + ' is not installed; run pnpm install in the plugin directory'
        return null
      }
      return { argv: [process.execPath, adapterFile, ...(override.args ?? [])], env }
    }
    const args = override.args ?? entry.args ?? entry.nativeArgs ?? []
    return { argv: [override.command ?? resolvedCli, ...args], env }
  }
}
