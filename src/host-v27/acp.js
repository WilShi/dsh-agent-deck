/**
 * Long-lived ACP client connection for one deck thread. Spawns the agent
 * through ctx.subprocess, speaks Agent Client Protocol over stdio with the
 * public SDK, surfaces every session update kind, and routes permission
 * requests to the deck approval flow. One process per active thread; prompts
 * reuse the same session until dispose.
 * @module
 */
import { Readable as NodeReadable, Writable as NodeWritable } from 'node:stream'
import { client as createAcpClientApp, methods, ndJsonStream, PROTOCOL_VERSION } from '@agentclientprotocol/sdk'

const STDERR_TAIL_CHARS = 4000

/** Extract renderable text from an ACP content block. */
function contentText(content) {
  if (content === undefined || content === null) return ''
  if (content.type === 'text') return content.text ?? ''
  if (content.type === 'resource_link') return '[' + (content.name ?? content.uri ?? 'resource') + '](' + (content.uri ?? '') + ')'
  if (content.type === 'resource' && content.resource?.text !== undefined) return content.resource.text
  if (content.type === 'image') return '[image]'
  if (content.type === 'audio') return '[audio]'
  return ''
}

/** Map tool-call content items to render-safe JSON. */
function toolContent(items) {
  if (!Array.isArray(items)) return []
  return items.map(item => {
    if (item.type === 'content') return { type: 'text', text: contentText(item.content) }
    if (item.type === 'diff') {
      if (item.patch?.text !== undefined) return { type: 'patch', path: item.path ?? null, text: item.patch.text }
      return { type: 'diff', path: item.path, oldText: item.oldText ?? null, newText: item.newText ?? '' }
    }
    if (item.type === 'terminal') return { type: 'terminal', terminalId: item.terminalId }
    return { type: 'unknown' }
  })
}

/** @param {Promise<T>} promise @param {number} ms @param {string} label @template T */
function withTimeout(promise, ms, label) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label + ' timed out after ' + ms + 'ms')), ms)
    promise.then(value => { clearTimeout(timer); resolve(value) }, error => { clearTimeout(timer); reject(error) })
  })
}

export class AcpConnection {
  /**
   * @param {object} options
   * @param {object} options.ctx host context
   * @param {object} options.thread persisted thread record (read for remoteSessionId)
   * @param {{argv: string[], env: Record<string,string>}} options.launch spawn spec
   * @param {string} options.cwd agent working directory
   * @param {(event: object) => void} options.onEvent deck event sink (already seq-tagged by runtime)
   * @param {(params: object) => Promise<object>} options.onPermission resolves the ACP permission outcome
   * @param {(state: string, detail?: string) => void} options.onState thread status transitions
   * @param {(sessionId: string, info: object) => void} options.onSession persists the remote session id
   * @param {object} options.config resolved plugin config
   */
  constructor({ ctx, thread, launch, cwd, onEvent, onPermission, onState, onSession, config }) {
    this.ctx = ctx
    this.thread = thread
    this.launch = launch
    this.cwd = cwd
    this.onEvent = onEvent
    this.onPermission = onPermission
    this.onState = onState
    this.onSession = onSession
    this.config = config
    this.child = null
    this.agent = null
    this.sessionId = null
    this.agentInfo = null
    this.capabilities = null
    this.models = null
    this.modes = null
    this.currentModeId = null
    this.configOptions = null
    this.currentModel = null
    this.currentTurn = 0
    this.replaying = false
    this.disposing = false
    this.stderrTail = ''
    this.alive = false
  }

  /** Spawn, handshake, and establish (or resume) the agent session. */
  async start() {
    this.onState('starting')
    this.child = this.ctx.subprocess.spawn({
      argv: this.launch.argv,
      cwd: this.cwd,
      stdio: { stdin: 'pipe', stdout: 'pipe', stderr: 'pipe' },
      graceMs: this.config.disposeGraceMs,
      env: this.launch.env,
    })
    this.child.stderr.on('data', chunk => {
      this.stderrTail = (this.stderrTail + chunk.toString()).slice(-STDERR_TAIL_CHARS)
    })
    void this.child.done.then(outcome => {
      this.alive = false
      if (this.disposing) return
      const detail = 'agent process exited (code ' + String(outcome.exitCode) + ')' +
        (this.stderrTail.trim() !== '' ? ': ' + this.stderrTail.trim().slice(-600) : '')
      this.onState('exited', detail)
      this.onEvent({ type: 'error', message: detail })
    })

    const app = createAcpClientApp({ name: 'dsh-agent-deck' })
      .onNotification(methods.client.session.update, ({ params }) => {
        this.handleUpdate(params.update)
        return Promise.resolve()
      })
      .onRequest(methods.client.session.requestPermission, async ({ params }) => {
        return await this.onPermission(params)
      })
    const connection = app.connect(ndJsonStream(
      NodeWritable.toWeb(this.child.stdin),
      NodeReadable.toWeb(this.child.stdout),
    ))
    this.agent = connection.agent
    this.alive = true

    const init = await withTimeout(
      this.agent.request(methods.agent.initialize, { protocolVersion: PROTOCOL_VERSION, clientCapabilities: {} }),
      this.config.initTimeoutMs, 'initialize' + (this.stderrTail.trim() !== '' ? ' (agent stderr: ' + this.stderrTail.trim().slice(-400) + ')' : ''))
    this.agentInfo = init.agentInfo ?? null
    this.capabilities = init.agentCapabilities ?? {}
    this.onEvent({ type: 'system', text: 'connected: ' + (this.agentInfo?.name ?? 'agent') + (this.agentInfo?.version ? ' ' + this.agentInfo.version : '') })

    const previous = this.thread.remoteSessionId
    if (previous != null && this.capabilities.loadSession === true) {
      this.replaying = true
      try {
        const loaded = await withTimeout(this.agent.request(methods.agent.session.load, { sessionId: previous, cwd: this.cwd, mcpServers: [] }),
          this.config.sessionTimeoutMs, 'session/load')
        this.sessionId = previous
        this.modes = loaded?.modes ?? this.modes
        this.currentModeId = loaded?.modes?.currentModeId ?? this.currentModeId
        if (loaded?.configOptions !== undefined) this.captureConfigOptions(loaded.configOptions)
        this.onEvent({ type: 'system', text: 'resumed previous agent session' })
      } catch (error) {
        this.onEvent({ type: 'system', text: 'resume failed (' + String(error.message ?? error) + '); started a fresh session' })
        await this.newSession()
      } finally {
        this.replaying = false
      }
    } else {
      await this.newSession()
    }
    const desired = this.thread.mode ?? null
    if (desired !== null && (this.modes?.availableModes ?? []).some(m => m.id === desired)) {
      await this.setMode(desired)
    }
    this.onSession(this.sessionId, { agentInfo: this.agentInfo, models: this.models, modes: this.modes, currentModeId: this.currentModeId, configOptions: this.configOptions, currentModel: this.currentModel })
    this.onState('ready')
  }

  async newSession() {
    const session = await withTimeout(
      this.agent.request(methods.agent.session.new, { cwd: this.cwd, mcpServers: [] }),
      this.config.sessionTimeoutMs, 'session/new')
    this.sessionId = session.sessionId
    this.models = session.models ?? null
    this.modes = session.modes ?? null
    this.currentModeId = session.modes?.currentModeId ?? null
    this.captureConfigOptions(session.configOptions)
  }

  /** Read the v2 config-option catalog (model select etc.). */
  captureConfigOptions(options) {
    this.configOptions = Array.isArray(options) ? options : null
    const model = (this.configOptions ?? []).find(o => o.category === 'model' && o.type === 'select')
    this.currentModel = model?.currentValue ?? null
  }

  /** Switch model through the v2 config-option API. */
  async setModel(value) {
    if (!this.alive || this.sessionId === null) throw new Error('agent connection is not ready')
    await this.agent.request(methods.agent.session.setConfigOption, { sessionId: this.sessionId, configId: 'model', value })
    this.currentModel = value
  }

  /** Switch the agent session mode (permission behavior) when advertised. */
  async setMode(modeId) {
    if (!this.alive || this.sessionId === null) throw new Error('agent connection is not ready')
    await this.agent.request(methods.agent.session.setMode, { sessionId: this.sessionId, modeId })
    this.currentModeId = modeId
  }

  /** Fold one session/update notification into deck events. */
  handleUpdate(update) {
    if (this.replaying) return
    const turn = this.currentTurn
    switch (update.sessionUpdate) {
      case 'agent_message_chunk':
        this.onEvent({ type: 'agent_chunk', text: contentText(update.content), turn, messageId: update.messageId ?? null })
        break
      case 'agent_thought_chunk':
        this.onEvent({ type: 'thought_chunk', text: contentText(update.content), turn, messageId: update.messageId ?? null })
        break
      case 'tool_call':
        this.onEvent({ type: 'tool_call', toolCallId: update.toolCallId, title: update.title ?? '', kind: update.kind ?? 'other',
          status: update.status ?? 'pending', locations: update.locations ?? [], rawInput: update.rawInput ?? null,
          content: toolContent(update.content), turn })
        break
      case 'tool_call_update':
        this.onEvent({ type: 'tool_update', toolCallId: update.toolCallId, status: update.status ?? null,
          content: toolContent(update.content), rawOutput: update.rawOutput ?? null,
          title: update.title ?? null, kind: update.kind ?? null, locations: update.locations ?? null, turn })
        break
      case 'plan':
        this.onEvent({ type: 'plan', entries: update.entries ?? [], turn })
        break
      case 'current_mode_update':
        this.currentModeId = update.currentModeId ?? update.modeId ?? this.currentModeId
        this.onEvent({ type: 'system', text: 'mode: ' + String(this.currentModeId ?? ''), turn })
        break
      case 'user_message_chunk':
      case 'available_commands_update':
        break
      default:
        break
    }
  }

  /**
   * Send one prompt turn and wait for its stop reason.
   * @param {string} text @param {number} turn
   * @returns {Promise<string>} stopReason
   */
  async prompt(text, turn, attachments = []) {
    if (!this.alive || this.sessionId === null) throw new Error('agent connection is not ready')
    this.currentTurn = turn
    const result = await this.agent.request(methods.agent.session.prompt, {
      sessionId: this.sessionId,
      prompt: [{ type: 'text', text }, ...attachments.map(a => ({ type: 'image', data: a.data, mimeType: a.mimeType }))],
    })
    return result.stopReason ?? 'end_turn'
  }

  /** Fork the remote session into a new session id (ACP session/fork). */
  async fork() {
    if (!this.alive || this.sessionId === null) throw new Error('agent connection is not ready')
    const result = await this.agent.request(methods.agent.session.fork, { sessionId: this.sessionId, cwd: this.cwd })
    return result.sessionId
  }

  /** Ask the agent to cancel the current turn. */
  cancel() {
    if (this.alive && this.sessionId !== null) {
      void this.agent.notify(methods.agent.session.cancel, { sessionId: this.sessionId }).catch(() => {})
    }
  }

  /** Select a model when the agent advertised a model list. */
  async setModel(modelId) {
    if (!this.alive || this.sessionId === null) throw new Error('agent connection is not ready')
    await this.agent.request(methods.agent.session.set_model, { sessionId: this.sessionId, modelId })
  }

  /** EOF stdin, then terminate the managed process range; idempotent. */
  async dispose() {
    if (this.disposing) return
    this.disposing = true
    this.cancel()
    if (this.child === null) return
    try { this.child.stdin.end() } catch { /* already closed */ }
    const eofGrace = new Promise(resolve => {
      const timer = setTimeout(resolve, this.config.disposeEofGraceMs)
      void this.child.done.then(() => { clearTimeout(timer); resolve() })
    })
    await eofGrace
    this.child.terminate()
    await this.child.waitForExit().catch(() => {})
    this.alive = false
  }
}
