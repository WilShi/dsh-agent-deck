/**
 * Agent registry: detects locally installed coding-agent CLIs and resolves
 * the ACP launch spec for each. Claude Code and Codex are driven through the
 * Zed ACP adapters installed as plugin dependencies; Kimi uses its native
 * ACP server; custom agents are plain command+args ACP servers.
 * @module
 */
import { readFileSync, existsSync, statSync, copyFileSync, writeFileSync } from 'node:fs'
import { DeckError } from './runtime.js'
import { rm } from 'node:fs/promises'
import { homedir } from 'node:os'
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

/** Popular coding agents offered for one-click install into a plugin-local prefix. */
export const CATALOG = [
  { id: 'claude', name: 'Claude Code', pkg: '@anthropic-ai/claude-code', bin: 'claude',
    desc: 'Anthropic Claude Code CLI (adapter-driven here).', home: 'https://claude.com/product/claude-code',
    configs: ['.claude/settings.json', '.claude.json'] },
  { id: 'codex', name: 'Codex', pkg: '@openai/codex', bin: 'codex',
    desc: 'OpenAI Codex CLI (adapter-driven here).', home: 'https://github.com/openai/codex',
    configs: ['.codex/config.toml'] },
  { id: 'kimi', name: 'Kimi Code', pkg: '@moonshot-ai/kimi-code', bin: 'kimi', nativeArgs: ['acp'],
    desc: 'Moonshot Kimi Code CLI, native ACP.', home: 'https://github.com/MoonshotAI/kimi-code',
    configs: ['.kimi/config.toml'] },
  { id: 'opencode', name: 'OpenCode', pkg: 'opencode-ai', bin: 'opencode', nativeArgs: ['acp'],
    desc: 'SST OpenCode terminal agent, native ACP.', home: 'https://opencode.ai',
    configs: ['.config/opencode/opencode.json'] },
  { id: 'gemini', name: 'Gemini CLI', pkg: '@google/gemini-cli', bin: 'gemini', nativeArgs: ['--experimental-acp'],
    desc: 'Google Gemini CLI, experimental ACP.', home: 'https://github.com/google-gemini/gemini-cli',
    configs: ['.gemini/settings.json'] },
  { id: 'copilot', name: 'Copilot CLI', pkg: '@github/copilot', bin: 'copilot', nativeArgs: ['--acp'],
    desc: 'GitHub Copilot CLI, ACP mode.', home: 'https://github.com/github/copilot-cli',
    configs: ['.copilot/config.json'] },
  { id: 'cursor', name: 'Cursor Agent', pkg: 'cursor-agent', bin: 'cursor-agent', nativeArgs: ['acp'],
    desc: 'Cursor CLI (agent), ACP mode; official installer recommended.', home: 'https://cursor.com/docs/cli',
    configs: ['.cursor/config.json'], experimental: true, manual: true },
  { id: 'qwen', name: 'Qwen Code', pkg: '@qwen-code/qwen-code', bin: 'qwen', nativeArgs: ['acp'],
    desc: 'Qwen Code CLI, ACP mode (requires /auth login).', home: 'https://github.com/QwenLM/qwen-code',
    configs: ['.qwen/settings.json'], experimental: true },
  { id: 'crush', name: 'Crush', pkg: 'crush', bin: 'crush', nativeArgs: ['acp'],
    desc: 'Charm Crush CLI, ACP mode.', home: 'https://github.com/charmbracelet/crush',
    configs: ['.config/crush/crush.json'], experimental: true },
  { id: 'droid', name: 'Droid', pkg: 'droid', bin: 'droid', nativeArgs: ['acp'],
    desc: 'Factory Droid CLI, ACP mode.', home: 'https://docs.factory.ai/cli',
    configs: ['.factory/config.json'], experimental: true },
  { id: 'antigravity', name: 'Antigravity', pkg: 'antigravity-cli', bin: 'antigravity', nativeArgs: ['acp'],
    desc: 'Google Antigravity CLI, ACP mode (official installer recommended).', home: 'https://antigravity.google/docs/cli/acp',
    configs: ['.antigravity/config.json'], manual: true, experimental: true },
]

const catalogById = id => CATALOG.find(c => c.id === id) ?? null
const localBinDir = id => join(PLUGIN_ROOT, '.agents', id, 'node_modules', '.bin')
const localBin = (id, bin) => join(localBinDir(id), bin)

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
    for (const def of CATALOG) {
      if (!this.entries.has(def.id)) {
        this.entries.set(def.id, { id: def.id, name: def.name, kind: 'catalog', detect: def.bin, nativeArgs: def.nativeArgs, available: false, path: null, launch: null, error: null })
      }
    }
    for (const custom of config.customAgents) {
      this.entries.set(custom.id, { ...custom, kind: 'custom', detect: custom.command, available: false, path: null, launch: null, error: null })
    }
  }

  /** Catalog plus install state for the install dialog. */
  catalog() {
    return CATALOG.map(def => {
      const entry = this.entries.get(def.id)
      return {
        id: def.id, name: def.name, pkg: def.pkg, desc: def.desc, home: def.home,
        localInstalled: existsSync(localBin(def.id, def.bin)),
        systemInstalled: entry?.available === true && !existsSync(localBin(def.id, def.bin)),
        available: entry?.available === true,
        experimental: def.experimental === true,
        manual: def.manual === true,
        notes: entry?.notes ?? null,
      }
    })
  }

  /** Install one catalog agent locally (plugin prefix) or globally (npm -g). */
  async install(id, scope = 'local') {
    const def = catalogById(id)
    if (def === null) throw new DeckError('unknown catalog agent: ' + id)
    if (scope !== 'local' && scope !== 'global') throw new DeckError('invalid install scope')
    const prefix = join(PLUGIN_ROOT, '.agents', id)
    const env = { ...process.env, PATH: [dirname(process.execPath), process.env.PATH ?? ''].filter(Boolean).join(':') }
    const argv = scope === 'global'
      ? ['npm', 'install', '-g', '--no-audit', '--no-fund', '--cache', join(PLUGIN_ROOT, '.npm-cache'), def.pkg]
      : ['npm', 'install', '--no-audit', '--no-fund', '--prefix', prefix, '--cache', join(PLUGIN_ROOT, '.npm-cache'), def.pkg]
    const handle = this.ctx.subprocess.spawn({
      argv,
      cwd: PLUGIN_ROOT,
      stdio: { stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' },
      graceMs: 5000,
      env,
    })
    let log = ''
    const collect = stream => stream.on('data', chunk => { log = (log + chunk.toString()).slice(-4000) })
    collect(handle.stdout)
    collect(handle.stderr)
    const timer = setTimeout(() => handle.terminate(), 300000)
    let exitCode = -1
    try {
      const outcome = await handle.done
      exitCode = outcome.exitCode ?? -1
    } finally {
      clearTimeout(timer)
    }
    await this.refresh()
    return { ok: exitCode === 0, exitCode, log }
  }

  /** Remove a local or global install of one catalog agent. */
  async uninstall(id, scope = 'local') {
    const def = catalogById(id)
    if (def === null) throw new DeckError('unknown catalog agent: ' + id)
    if (scope === 'global') {
      const env = { ...process.env, PATH: [dirname(process.execPath), process.env.PATH ?? ''].filter(Boolean).join(':') }
      const handle = this.ctx.subprocess.spawn({
        argv: ['npm', 'uninstall', '-g', '--no-audit', '--no-fund', def.pkg],
        cwd: PLUGIN_ROOT,
        stdio: { stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' },
        graceMs: 5000,
        env,
      })
      let log = ''
      const collect = stream => stream.on('data', chunk => { log = (log + chunk.toString()).slice(-2000) })
      collect(handle.stdout)
      collect(handle.stderr)
      const outcome = await handle.done
      await this.refresh()
      return { ok: (outcome.exitCode ?? -1) === 0, log }
    }
    await rm(join(PLUGIN_ROOT, '.agents', id), { recursive: true, force: true })
    await this.refresh()
    return { ok: true }
  }

  /** Whitelisted config files for one catalog agent. */
  configs(id) {
    const def = catalogById(id)
    if (def === null) throw new DeckError('unknown catalog agent: ' + id)
    return def.configs.map(rel => {
      const path = join(homedir(), rel)
      let exists = false
      let size = 0
      let mtime = null
      try {
        const st = statSync(path)
        exists = st.isFile()
        size = st.size
        mtime = st.mtimeMs
      } catch { exists = false }
      return { path, label: rel, exists, size, mtime }
    })
  }

  configAbs(id, path) {
    const def = catalogById(id)
    if (def === null) throw new DeckError('unknown catalog agent: ' + id)
    const allowed = def.configs.map(rel => join(homedir(), rel))
    if (!allowed.includes(path)) throw new DeckError('config path not whitelisted')
    return path
  }

  readConfig(id, path) {
    const abs = this.configAbs(id, path)
    if (!existsSync(abs)) return { content: '', exists: false }
    const buf = readFileSync(abs)
    if (buf.byteLength > 1024 * 1024) throw new DeckError('config too large to edit in app')
    return { content: buf.toString('utf8'), exists: true }
  }

  writeConfig(id, path, content) {
    const abs = this.configAbs(id, path)
    if (typeof content !== 'string' || content.length > 1024 * 1024) throw new DeckError('invalid config content')
    let backup = null
    if (existsSync(abs)) {
      backup = abs + '.deck-bak'
      copyFileSync(abs, backup)
    }
    writeFileSync(abs, content)
    return { ok: true, backup }
  }

  /** Restore the .deck-bak backup over the live config file. */
  restoreConfig(id, path) {
    const abs = this.configAbs(id, path)
    const backup = abs + '.deck-bak'
    if (!existsSync(backup)) throw new DeckError('no backup for this config')
    copyFileSync(backup, abs)
    return { ok: true }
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
      const def = catalogById(entry.id)
      const local = def !== null && existsSync(localBin(def.id, def.bin)) ? localBin(def.id, def.bin) : null
      try {
        const resolved = local ?? await this.ctx.subprocess.resolveExecutable(detectCommand, baseEnv)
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
    const localDirs = CATALOG.filter(c => existsSync(localBinDir(c.id))).map(c => localBinDir(c.id))
    const pathDirs = [...localDirs, dirname(resolvedCli), dirname(process.execPath)]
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
