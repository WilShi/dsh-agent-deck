/**
 * Agent Deck browser entry: registers the global console page (keyed main
 * panel + sidebar entry), owns the live SSE fold into the deck store, and
 * exposes plain data/callbacks to components through the inject face.
 * @module
 */
import { createDeckStore } from './store.js'
import { api, openEventStream } from './api.js'
import { en, zh, NS } from './locale.js'
import { injectStyles } from './styles.js'
import { createDeckFileSource } from './deck-input-source.js'
import { DeckPage } from './DeckPage.jsx'

export const name = '@wilshi/dsh-agent-deck'
export const inject = ['slots', 'locale', 'layout', 'theme']

const PANEL_ID = 'agent-deck'

/** The sidebar glyph; the sidebar owns the button, label, and selected state. */
function DeckPanelIcon({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" aria-hidden="true">
      <path d="M64 22 L104 42 L64 62 L24 42 Z" fill="currentColor" opacity="0.9" />
      <path d="M24 64 L64 84 L104 64" fill="none" stroke="currentColor" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" opacity="0.65" />
      <path d="M24 86 L64 106 L104 86" fill="none" stroke="currentColor" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" opacity="0.4" />
    </svg>
  )
}

/**
 * Mount the deck page and its live data fold.
 * @param {object} ctx browser plugin context
 */
export function apply(ctx) {
  const t = ctx.locale.bind(NS)
  ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'agent-deck: dictionaries')
  ctx.effect(injectStyles, 'agent-deck: stylesheet')

  const handle = createDeckStore()
  const instance = handle.create()
  if (typeof window !== 'undefined' && window.__adeck === undefined) window.__adeck = instance
  const store = { ...handle, create: () => instance }
  const actions = instance.actions

  /** @type {Map<string, number>} highest persisted seq seen per thread */
  const lastSeq = new Map()
  const noteSeq = (id, events) => {
    for (const event of events) lastSeq.set(id, Math.max(lastSeq.get(id) ?? 0, event.seq))
  }

  const refresh = async () => {
    const result = await api.state()
    if (result.ok) actions.setSnapshot(result.body)
  }
  const loadHistory = async id => {
    const result = await api.events(id, 0)
    if (result.ok) { actions.setEvents(id, result.body.events); noteSeq(id, result.body.events) }
  }
  const fillGap = async id => {
    const from = (lastSeq.get(id) ?? 0) + 1
    const result = await api.events(id, from)
    if (result.ok && result.body.events.length > 0) { actions.appendEvents(id, result.body.events); noteSeq(id, result.body.events) }
  }

  const onFrame = frame => {
    switch (frame.kind) {
      case 'hello':
        void refresh().then(() => {
          for (const id of Object.keys(instance.getSnapshot().loaded)) void fillGap(id)
        })
        break
      case 'event':
        actions.appendEvents(frame.threadId, [frame.event])
        noteSeq(frame.threadId, [frame.event])
        if (frame.event.type === 'turn_end' || frame.event.type === 'git') {
          void loadDiff(frame.threadId)
          void api.prStatus(frame.threadId).then(result => { if (result.ok) actions.setPr(frame.threadId, result.body.pr) })
        }
        break
      case 'thread':
        actions.upsertThread(frame.thread)
        break
      case 'thread-removed':
        actions.removeThread(frame.threadId)
        break
      case 'approvals': {
        const previous = new Set(instance.getSnapshot().approvals.map(a => a.id))
        actions.setApprovals(frame.approvals)
        for (const approval of frame.approvals) {
          if (!previous.has(approval.id)) {
            actions.pushToast({ text: t('toast.approvalWaiting') + ': ' + approval.title, tone: 'warn', action: { label: t('toast.view'), run: () => {
              face.selectThread(approval.threadId)
              setTimeout(() => document.getElementById('approval-' + approval.approvalId)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350)
            } } })
          }
        }
        break
      }
      case 'repos':
        actions.setRepos(frame.repos)
        break
      case 'shutdown':
        actions.setConnection('offline')
        break
      default:
        break
    }
  }

  ctx.effect(() => {
    void refresh()
    const stream = openEventStream(onFrame, state => actions.setConnection(state))
    return () => stream.close()
  }, 'agent-deck: live stream')

  // Self-heal: whenever a thread is selected and its history is not loaded
  // (remount, hot swap, auto-pick), fetch it exactly once.
  const loadingHistory = new Set()
  const ensureHistory = id => {
    if (id === null || loadingHistory.has(id)) return
    if (instance.getSnapshot().loaded[id]) return
    loadingHistory.add(id)
    void loadHistory(id).finally(() => loadingHistory.delete(id))
  }
  const loadingDiff = new Set()
  const ensureDiff = id => {
    if (id === null || loadingDiff.has(id)) return
    const snap = instance.getSnapshot()
    if (snap.diff[id] !== undefined || snap.diffLoading[id] === true) return
    loadingDiff.add(id)
    void loadDiff(id).finally(() => loadingDiff.delete(id))
  }
  const loadingPr = new Set()
  const ensurePr = id => {
    if (id === null || loadingPr.has(id)) return
    if (instance.getSnapshot().pr[id] !== undefined) return
    loadingPr.add(id)
    void api.prStatus(id).then(result => {
      if (result.ok) actions.setPr(id, result.body.pr)
    }).finally(() => loadingPr.delete(id))
  }
  ctx.effect(
    () => instance.subscribe(() => {
      const id = instance.getSnapshot().selectedThreadId
      ensureHistory(id)
      ensureDiff(id)
      ensurePr(id)
    }),
    'agent-deck: history self-heal',
  )

  const toast = (text, tone = 'info') => {
    actions.pushToast({ text, tone })
  }
  const forkBusy = new Set()
  const guard = async (fn, okText) => {
    const result = await fn()
    if (!result.ok) { toast(result.body?.error ?? t('toast.failed'), 'error'); return null }
    if (okText !== undefined) toast(okText)
    return result.body
  }

  const loadDiff = async (id, range) => {
    actions.setDiffLoading(id, true)
    const result = await api.diff(id, range)
    if (result.ok) actions.setDiff(id, result.body)
    else { actions.setDiffLoading(id, false); toast(result.body?.error ?? t('toast.failed'), 'error') }
  }

  const face = {
    openNewThread: repo => actions.setDialog({ kind: 'new-thread', repo: repo ?? null }),
    openAddRepo: () => actions.setDialog({ kind: 'add-repo' }),
    browse: path => api.fsChildren(path).then(result => (result.ok ? result.body : null)),
    resolveImage: (url, cwd) => {
      if (/^https?:\/\//.test(url)) return url
      const abs = url.startsWith('/') ? url : (cwd ?? '') + '/' + url
      return '/agent-deck/api/fs/file?path=' + encodeURIComponent(abs)
    },
    copyPath: path => {
      if (typeof navigator !== 'undefined' && navigator.clipboard !== undefined) void navigator.clipboard.writeText(path)
      toast(t('toast.copied'), 'ok')
    },
    createWorkspace: body => guard(() => api.createWorkspace(body), t('workspace.created')),
    removeRepo: path => guard(() => api.removeRepo(path), t('workspace.removed')),
    openHandoff: () => actions.setDialog({ kind: 'handoff' }),
    openConfirmDelete: () => actions.setDialog({ kind: 'confirm-delete' }),
    closeDialog: () => actions.setDialog(null),
    selectThread: id => {
      actions.select(id)
      if (!instance.getSnapshot().loaded[id]) void loadHistory(id)
      void loadDiff(id)
      void api.prStatus(id).then(result => { if (result.ok) actions.setPr(id, result.body.pr) })
    },
    createThread: async request => {
      const body = await guard(() => api.createThread(request), t('toast.threadCreated'))
      if (body !== null) {
        actions.setDialog(null)
        actions.select(body.thread.id)
        void loadHistory(body.thread.id)
        void loadDiff(body.thread.id)
        void api.prStatus(body.thread.id).then(result => { if (result.ok) actions.setPr(body.thread.id, result.body.pr) })
      }
      return body
    },
    sendPrompt: async (id, text, attachments) => {
      const body = await guard(() => api.prompt(id, text, attachments))
      if (body !== null) { actions.setComposer(id, ''); actions.clearAttachments(id) }
      return body
    },
    rollback: (id, turn) => guard(() => api.rollback(id, turn), t('rollback.done')).then(body => {
      if (body !== null) void loadDiff(id)
      return body
    }),
    fork: id => {
      if (forkBusy.has(id)) return Promise.resolve(null)
      const th = instance.getSnapshot().threads.find(x => x.id === id)
      if (th?.status === 'running' || th?.status === 'starting') { toast(t('toast.forkRunning'), 'error'); return Promise.resolve(null) }
      forkBusy.add(id)
      return guard(async () => {
      const body = await api.fork(id)
      if (body !== null) { actions.select(body.thread.id); void loadHistory(body.thread.id); toast(t('fork.done'), 'ok') }
      return body
      }).finally(() => forkBusy.delete(id))
    },
    listFiles: (id, query) => api.files(id, query).then(result => (result.ok ? result.body : { files: [] })),
    setPaletteOpen: open => actions.setPaletteOpen(open),
    setDialog: dialog => actions.setDialog(dialog),
    setTheme: pref => { const theme = ctx.get('theme'); if (theme !== undefined) theme.setTheme(pref) },
    setLeftWidth: width => actions.setLeftWidth(width),
    setDiffView: view => actions.setDiffView(view),
    setKeymap: map => actions.setKeymap(map),
    dismissToast: id => actions.dismissToast(id),
    snoozeToasts: minutes => actions.snoozeToasts(minutes),
    setThreadOrder: order => actions.setThreadOrder(order),
    goHistory: delta => actions.goHistory(delta),
    setRightWidth: width => actions.setRightWidth(width),
    addAttachment: (id, att) => actions.addAttachment(id, att),
    removeAttachment: (id, name) => actions.removeAttachment(id, name),
    cancel: id => guard(() => api.cancel(id)),
    setPolicy: (id, policy) => guard(() => api.policy(id, policy)),
    setMode: (id, modeId) => guard(() => api.setMode(id, modeId)),
    setModel: (id, value) => guard(() => api.setModel(id, value)),
    toggleLeft: () => actions.setLeftOpen(!instance.getSnapshot().leftOpen),
    setRightOpen: open => actions.setRightOpen(open),
    decide: (approvalId, optionId) => guard(() => api.decide(approvalId, optionId)),
    archive: id => {
      const th = instance.getSnapshot().threads.find(x => x.id === id)
      if (th?.status === 'running' || th?.status === 'starting') { toast(t('toast.archiveRunning'), 'error'); return Promise.resolve(null) }
      return guard(async () => {
        const result = await api.archive(id)
        if (result.ok) {
          actions.pushToast({
            text: t('toast.archived'), tone: 'info',
            action: { label: t('toast.undo'), run: () => { void api.unarchive(id).then(() => actions.pushToast({ text: t('toast.unarchived'), tone: 'ok' })) } },
          })
        }
        return result
      })
    },
    unarchive: id => guard(() => api.unarchive(id), t('toast.unarchived')),
    remove: (id, keepWorktree) => guard(() => api.remove(id, keepWorktree), t('toast.removed')),
    handoff: (id, agentId, note) => guard(() => api.handoff(id, agentId, note), t('toast.handoffStarted')),
    loadDiff,
    loadDiffRange: (id, range) => loadDiff(id, range),
    commit: async (id, message) => {
      const result = await api.commit(id, message)
      if (!result.ok) { toast(result.body?.error ?? t('toast.failed'), 'error'); return null }
      if (result.body.ok) { toast(t('git.committed') + ' ' + String(result.body.hash).slice(0, 7)); void loadDiff(id) }
      else toast(t('git.nothing'))
      return result.body
    },
    push: id => guard(() => api.push(id), t('git.pushed')),
    openPr: async (id, body) => {
      const created = await guard(() => api.pr(id, body), t('git.prOpened'))
      if (created !== null) {
        void api.prStatus(id).then(result => { if (result.ok) actions.setPr(id, result.body.pr) })
      }
      return created
    },
    refreshAgents: () => guard(() => api.refreshAgents()),
    catalog: () => api.catalog().then(result => (result.ok ? (result.body.catalog ?? []) : null)),
    loadRepos: () => api.repos().then(result => (result.ok ? result.body : null)),
    termRead: (id, from) => api.termRead(id, from).then(result => (result.ok ? result.body : { error: true, text: '', offset: from, running: false })),
    termWrite: (id, line) => guard(() => api.termWrite(id, line)).then(result => {
      if (result !== null) setTimeout(() => { void loadDiff(id) }, 700)
      return result
    }),
    termKill: id => guard(() => api.termKill(id)),
    branchInfo: id => api.branchInfo(id).then(result => (result.ok ? result.body : null)),
    switchBranch: (id, name, create) => guard(() => api.switchBranch(id, name, create), t('branch.switched')),
    searchDsh: q => api.dshSessions(q).then(result => (result.ok ? (result.body.sessions ?? []) : [])),
    mcpServers: () => api.mcpServers().then(result => (result.ok ? (result.body.servers ?? []) : [])),
    credDescribe: ref => api.credDescribe(ref).then(result => (result.ok ? result.body : null)),
    credResolve: ref => api.credResolve(ref).then(result => (result.ok ? result.body : null)),
    credSet: (ref, value) => guard(() => api.credSet(ref, value), t('cred.saved')),
    credUnset: ref => guard(() => api.credUnset(ref), t('cred.removed')),
    mcpRestart: name => guard(() => api.mcpRestart(name), t('mcp.restarted')),
    mcpProbe: name => api.mcpProbe(name).then(result => (result.ok ? result.body.status : null)),
    mcpTools: server => api.mcpTools(server).then(result => (result.ok ? (result.body.tools ?? []) : [])),
    remoteList: () => api.remoteList().then(result => (result.ok ? (result.body.connections ?? []) : [])),
    remoteAdd: conn => guard(() => api.remoteAdd(conn), t('remote.added')),
    remoteRemove: id => guard(() => api.remoteRemove(id), t('remote.removed')),
    remoteExec: (id, command) => api.remoteExec(id, command).then(result => (result.ok ? result.body.output : (result.body?.error ?? 'error'))),
    remoteBrowse: (id, path) => api.remoteBrowse(id, path).then(result => (result.ok ? (result.body.entries ?? []) : [])),
    mcpCall: (server, tool, args) => guard(() => api.mcpCall(server, tool, args)),
    dshSeed: id => api.dshSession(id).then(result => (result.ok ? result.body : null)),
    healRepos: repos => actions.setRepos(repos),
    installAgent: (id, scope) => guard(() => api.installAgent(id, scope), t('install.done')),
    uninstallAgent: (id, scope) => guard(() => api.uninstallAgent(id, scope), t('install.removed')),
    loadConfigs: id => api.agentConfigs(id).then(result => (result.ok ? result.body : null)),
    readConfig: (id, path) => api.agentConfigRead(id, path).then(result => (result.ok ? result.body : null)),
    saveConfig: (id, path, content) => guard(() => api.agentConfigSave(id, path, content), t('config.saved')),
    restoreConfig: (id, path) => guard(() => api.agentConfigRestore(id, path), t('config.restored')),
    openInstall: () => actions.setDialog({ kind: 'install' }),
    openAgentConfig: agent => actions.setDialog({ kind: 'agent-config', agent }),
    addRepo: path => guard(() => api.addRepo(path), t('repos.added')),
    loadBranches: path => api.branches(path),
    setComposer: (id, text) => actions.setComposer(id, text),
    setRightTab: tab => actions.setRightTab(tab),
    toast,
  }

  // DSH 0.4 input-trigger contract: an `@` source with candidates() + onPick().
  // The old lexicon/'#' source never satisfied the contract (0.2.2–0.4 all
  // require candidates) and '#' is not a trigger character. ctx.inject keeps
  // the hook optional: a composition without input-trigger still loads the
  // deck page, and the source attaches whenever the service becomes ready.
  const deckFileSource = createDeckFileSource({
    api,
    getSelectedThreadId: () => instance.getSnapshot().selectedThreadId,
    getThread: id => instance.getSnapshot().threads.find(thread => thread.id === id) ?? null,
  })
  const attachDeckFileSource = scope => {
    const triggers = scope.get?.('inputTriggers') ?? ctx.get('inputTriggers')
    if (triggers === undefined || typeof triggers.registerSource !== 'function') return
    try { scope.effect(() => triggers.registerSource(deckFileSource), 'agent-deck: file trigger source') } catch { /* optional service */ }
  }
  if (typeof ctx.inject === 'function') {
    ctx.inject(['inputTriggers'], attachDeckFileSource)
  } else {
    ctx.effect(() => attachDeckFileSource(ctx), 'agent-deck: file trigger source (legacy)')
  }
  ctx.effect(
    () => ctx.slots.inject('main', () => ctx.slots.register({
      name: 'main', key: PANEL_ID, locale: NS, store, inject: () => face,
    }, DeckPage)),
    'agent-deck: console page',
  )
  ctx.effect(
    () => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
      name: 'sidebar.panellist', id: PANEL_ID, order: 30, label: () => t('panel'), locale: NS,
    }, DeckPanelIcon)),
    'agent-deck: sidebar entry',
  )
}
