/**
 * Deck view store: one registration-owned handle carrying the host snapshot,
 * per-thread event logs, and page interaction state. Written only through
 * actions; components read through useStore.
 * @module
 */
import { defineStore } from '@deepseek-ai/dsh-client-store'

/** Create the deck store handle (registration-owned). */
function readOrder() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('adeck-order') : null
    if (raw !== null) return JSON.parse(raw)
  } catch { /* defaults */ }
  return []
}

function readKeymap() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('adeck-keymap') : null
    if (raw !== null) return JSON.parse(raw)
  } catch { /* defaults */ }
  return {}
}

function readWidths() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('adeck-widths') : null
    if (raw !== null) {
      const parsed = JSON.parse(raw)
      return { left: Math.min(480, Math.max(220, Number(parsed.left) || 288)), right: Math.min(560, Math.max(300, Number(parsed.right) || 400)) }
    }
  } catch { /* fall through to defaults */ }
  return { left: 288, right: 400 }
}

export function createDeckStore() {
  return defineStore({
    init: () => ({
      ready: false,
      connection: 'connecting',
      threads: [],
      agents: [],
      repos: { registered: [], suggestions: [] },
      approvals: [],
      events: {},
      loaded: {},
      selectedThreadId: null,
      rightTab: 'changes',
      diffView: 'unified',
      keymap: readKeymap(),
      diff: {},
      diffLoading: {},
      pr: {},
      composer: {},
      dialog: null,
      leftOpen: false,
      rightOpen: true,
      paletteOpen: false,
      attachments: {},
      leftWidth: readWidths().left,
      rightWidth: readWidths().right,
      toast: null,
      toasts: [],
      snoozeUntil: 0,
      threadOrder: readOrder(),
      history: [],
      historyIndex: -1,
      busy: {},
    }),
    actions: {
      setSnapshot: (draft, snapshot) => {
        draft.threads = snapshot.threads ?? []
        draft.agents = snapshot.agents ?? []
        draft.repos = snapshot.repos ?? { registered: [], suggestions: [] }
        draft.approvals = snapshot.approvals ?? []
        draft.ready = true
        if (draft.selectedThreadId !== null && !draft.threads.some(t => t.id === draft.selectedThreadId)) {
          draft.selectedThreadId = draft.threads[0]?.id ?? null
        }
        if (draft.selectedThreadId === null && draft.threads.length > 0) {
          draft.selectedThreadId = draft.threads[0].id
        }
      },
      setConnection: (draft, state) => { draft.connection = state },
      upsertThread: (draft, thread) => {
        const index = draft.threads.findIndex(t => t.id === thread.id)
        if (index === -1) draft.threads.unshift(thread)
        else draft.threads[index] = thread
        draft.threads.sort((a, b) => b.updatedAt - a.updatedAt)
      },
      removeThread: (draft, id) => {
        draft.threads = draft.threads.filter(t => t.id !== id)
        if (draft.selectedThreadId === id) {
          draft.selectedThreadId = draft.threads[0]?.id ?? null
          draft.rightTab = 'changes'
        }
        draft.history = draft.history.filter(x => x !== id)
        draft.historyIndex = Math.min(draft.historyIndex, draft.history.length - 1)
        delete draft.events[id]
        delete draft.loaded[id]
        delete draft.diff[id]
        delete draft.pr[id]
        if (draft.selectedThreadId === id) draft.selectedThreadId = draft.threads[0]?.id ?? null
      },
      setEvents: (draft, id, events) => {
        draft.events[id] = events
        draft.loaded[id] = true
      },
      appendEvents: (draft, id, events) => {
        const existing = draft.events[id] ?? []
        const seen = new Set(existing.map(e => e.seq))
        for (const event of events) {
          if (seen.has(event.seq)) continue
          seen.add(event.seq)
          let lo = 0
          let hi = existing.length
          while (lo < hi) {
            const mid = (lo + hi) >> 1
            if (existing[mid].seq < event.seq) lo = mid + 1
            else hi = mid
          }
          existing.splice(lo, 0, event)
        }
        draft.events[id] = existing
      },
      setApprovals: (draft, approvals) => { draft.approvals = approvals },
      setRepos: (draft, repos) => { draft.repos = repos },
      select: (draft, id) => { draft.selectedThreadId = id; draft.history = [...draft.history.slice(0, draft.historyIndex + 1), id].slice(-40); draft.historyIndex = draft.history.length - 1 },
      setRightTab: (draft, tab) => { draft.rightTab = tab },
      setDiff: (draft, id, diff) => { draft.diff[id] = diff; draft.diffLoading[id] = false },
      setDiffLoading: (draft, id, loading) => { draft.diffLoading[id] = loading },
      setPr: (draft, id, pr) => { draft.pr[id] = pr },
      setComposer: (draft, id, text) => { draft.composer[id] = text },
      setDialog: (draft, dialog) => { draft.dialog = dialog },
      setLeftOpen: (draft, open) => { draft.leftOpen = open },
      setRightOpen: (draft, open) => { draft.rightOpen = open },
      setPaletteOpen: (draft, open) => { draft.paletteOpen = open },
      setLeftWidth: (draft, width) => { draft.leftWidth = width },
      setRightWidth: (draft, width) => { draft.rightWidth = width },
      setDiffView: (draft, view) => { draft.diffView = view },
      setKeymap: (draft, map) => { draft.keymap = map },
      pushToast: (draft, toast) => {
        if (Date.now() < draft.snoozeUntil && toast.tone !== 'error') return
        draft.toasts = [...draft.toasts.slice(-3), { id: Date.now() + Math.random(), ...toast }]
      },
      dismissToast: (draft, id) => { draft.toasts = draft.toasts.filter(x => x.id !== id) },
      snoozeToasts: (draft, minutes) => { draft.snoozeUntil = Date.now() + minutes * 60000; draft.toasts = draft.toasts.filter(x => x.tone === 'error') },
      setThreadOrder: (draft, order) => { draft.threadOrder = order },
      goHistory: (draft, delta) => {
        const next = draft.historyIndex + delta
        if (next >= 0 && next < draft.history.length) {
          draft.historyIndex = next
          draft.selectedThreadId = draft.history[next]
        }
      },
      addAttachment: (draft, id, att) => { (draft.attachments[id] ??= []).push(att) },
      removeAttachment: (draft, id, name) => { draft.attachments[id] = (draft.attachments[id] ?? []).filter(a => a.name !== name) },
      clearAttachments: (draft, id) => { draft.attachments[id] = [] },
      setToast: (draft, toast) => { draft.toast = toast },
      setBusy: (draft, key, value) => { draft.busy[key] = value },
    },
  })
}
