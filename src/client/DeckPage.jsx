/**
 * The Agent Deck console page v2: branded header, repository-grouped thread
 * list, native disclosure timeline, delivery panel, native modals.
 * @module
 */
import { useEffect, useRef, useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  ThreadList, TimelineView, Composer, ChangesPanel, InfoPanel,
  NewThreadDialog, HandoffDialog, ConfirmDeleteDialog, Toast, EmptyState, AgentGlyph, CommandPalette, WorkspaceDialog,
  InstallDialog, AgentConfigDialog, DshSessionsDialog, TerminalPanel, KeybindingsDialog, McpDialog, CredentialsDialog, ToastStack, IssuesDialog, RemoteDialog,
} from './components.jsx'

/**
 * @param {object} props derived shares: useStore/actions/t plus the inject face
 */
export function DeckPage(props) {
  const t = props.t
  const connection = props.useStore(s => s.connection)
  const threads = props.useStore(s => s.threads)
  const agents = props.useStore(s => s.agents)
  const repos = props.useStore(s => s.repos)
  const approvals = props.useStore(s => s.approvals)
  const selectedId = props.useStore(s => s.selectedThreadId)
  const events = props.useStore(s => (s.selectedThreadId !== null ? s.events[s.selectedThreadId] : undefined))
  const rightTab = props.useStore(s => s.rightTab)
  const diffView = props.useStore(s => s.diffView)
  const keymap = props.useStore(s => s.keymap)
  const [term, setTerm] = useState({ text: '', offset: 0, running: false })
  const [branch, setBranch] = useState(null)
  const diff = props.useStore(s => (s.selectedThreadId !== null ? s.diff[s.selectedThreadId] : undefined))
  const diffLoading = props.useStore(s => (s.selectedThreadId !== null ? s.diffLoading[s.selectedThreadId] === true : false))
  const pr = props.useStore(s => (s.selectedThreadId !== null ? s.pr[s.selectedThreadId] : undefined))
  const draft = props.useStore(s => (s.selectedThreadId !== null ? s.composer[s.selectedThreadId] ?? '' : ''))
  const dialog = props.useStore(s => s.dialog)
  const leftOpen = props.useStore(s => s.leftOpen)
  const leftWidth = props.useStore(s => s.leftWidth)
  const rightWidth = props.useStore(s => s.rightWidth)
  const rightOpen = props.useStore(s => s.rightOpen)
  const paletteOpen = props.useStore(s => s.paletteOpen)
  const attachments = props.useStore(s => s.attachments)
  const toast = props.useStore(s => s.toast)
  const toasts = props.useStore(s => s.toasts)
  const threadOrder = props.useStore(s => s.threadOrder)
  const historyIndex = props.useStore(s => s.historyIndex)
  const historyLen = props.useStore(s => s.history.length)
  const thread = threads.find(x => x.id === selectedId) ?? null
  const dragRef = useRef(null)
  useEffect(() => {
    try { localStorage.setItem('adeck-widths', JSON.stringify({ left: leftWidth, right: rightWidth })) } catch { /* storage unavailable */ }
  }, [leftWidth, rightWidth])
  useEffect(() => {
    if (dialog === null) return
    void props.loadRepos().then(repos => { if (repos !== null && repos !== undefined) props.healRepos(repos) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialog])
  const startDrag = side => event => {
    event.preventDefault()
    const node = rootRef.current
    if (node === null) return
    const rect = node.getBoundingClientRect()
    dragRef.current = { side, rect }
    document.body.setAttribute('data-resizing', side)
    const move = ev => {
      const d = dragRef.current
      if (d === null) return
      if (d.side === 'left') props.setLeftWidth(Math.min(480, Math.max(220, ev.clientX - d.rect.left)))
      else props.setRightWidth(Math.min(560, Math.max(300, d.rect.right - ev.clientX)))
    }
    const up = () => {
      dragRef.current = null
      document.body.removeAttribute('data-resizing')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  const [menuOpen, setMenuOpen] = useState(false)
  const [gitBusy, setGitBusy] = useState({})
  const [installBusy, setInstallBusy] = useState(null)
  const [installLog, setInstallLog] = useState(null)
  const [catalog, setCatalog] = useState(null)
  const [mcpServers, setMcpServers] = useState([])
  const [remoteConns, setRemoteConns] = useState([])
  const [dshQuery, setDshQuery] = useState('')
  const [dshSessions, setDshSessions] = useState([])
  const [paletteDsh, setPaletteDsh] = useState([])
  useEffect(() => {
    if (dialog?.kind !== 'dsh-sessions') return
    let alive = true
    const timer = setTimeout(() => {
      void props.searchDsh(dshQuery).then(list => { if (alive) setDshSessions(list) })
    }, 250)
    return () => { alive = false; clearTimeout(timer) }
  }, [dialog, dshQuery, props])
  useEffect(() => {
    if (!paletteOpen) return
    let alive = true
    void props.searchDsh('').then(list => { if (alive) setPaletteDsh(list.slice(0, 6)) })
    return () => { alive = false }
  }, [paletteOpen, props])
  const pickDshSession = async session => {
    const detail = await props.dshSeed(session.id)
    const seed = detail?.seed ?? ('Continue work from DSH session: ' + (session.title ?? session.id))
    let repo = session.cwd ?? undefined
    if (repo !== undefined && !(repos?.registered ?? []).some(r => r.path === repo)) {
      const added = await props.addRepo(repo)
      if (added === null || added === undefined) repo = undefined
    }
    props.setDialog({ kind: 'new-thread', repo, task: seed })
  }
  useEffect(() => {
    if (dialog?.kind === 'install') void props.catalog().then(setCatalog)
    if (dialog?.kind === 'mcp' || dialog?.kind === 'issues') void props.mcpServers().then(setMcpServers)
    if (dialog?.kind === 'remote') void props.remoteList().then(setRemoteConns)
  }, [dialog, props])
  const rootRef = useRef(null)
  const swipeRef = useRef(null)
  const [compact, setCompact] = useState(false)
  const keyDefaults = { palette: 'Cmd+Shift+K', newThread: 'Cmd+Shift+N', toggleRight: 'Cmd+Shift+R', toggleLeft: 'Cmd+Shift+L', term: 'Cmd+Shift+T', archiveThread: 'Backspace', deleteThread: 'Cmd+Backspace' }
  useEffect(() => {
    try { localStorage.setItem('adeck-keymap', JSON.stringify(keymap)) } catch { /* storage unavailable */ }
  }, [keymap])
  useEffect(() => {
    const comboOf = event => {
      const mods = []
      if (event.metaKey) mods.push('Cmd')
      if (event.ctrlKey) mods.push('Ctrl')
      if (event.altKey) mods.push('Alt')
      if (event.shiftKey) mods.push('Shift')
      const key = event.key.length === 1 ? event.key.toUpperCase() : event.key
      return [...mods, key].join('+')
    }
    const onKey = event => {
      const combo = comboOf(event)
      const bind = id => keymap[id] ?? keyDefaults[id]
      if (combo === bind('palette')) { event.preventDefault(); props.setPaletteOpen(true) }
      else if (combo === bind('newThread')) { event.preventDefault(); props.openNewThread() }
      else if (combo === bind('toggleRight')) { event.preventDefault(); props.setRightOpen(!rightOpen) }
      else if (combo === bind('toggleLeft')) { event.preventDefault(); props.toggleLeft() }
      else if (combo === bind('term')) { event.preventDefault(); props.setRightOpen(true); props.setRightTab('term') }
      else if (thread !== null && !(event.target instanceof HTMLElement && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA' || event.target.tagName === 'SELECT' || event.target.isContentEditable))) {
        if (combo === bind('deleteThread')) {
          event.preventDefault()
          props.openConfirmDelete()
        } else if (combo === bind('archiveThread')) {
          event.preventDefault()
          if (thread.status === 'archived') props.unarchive(thread.id)
          else props.archive(thread.id)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [props, keymap, rightOpen, thread])
  useEffect(() => {
    setTerm({ text: '', offset: 0, running: false, error: false })
  }, [thread?.id])
  useEffect(() => {
    if (rightTab !== 'term' || thread === null) return
    let alive = true
    let offset = 0
    const tick = async () => {
      const body = await props.termRead(thread.id, offset)
      if (body === null || body === undefined) return
      if (body.error === true) { if (alive) setTerm(prev => ({ ...prev, error: true, running: false })); return }
      offset = body.offset
      if (alive && body.text !== '') setTerm(prev => ({ text: prev.text + body.text, offset: body.offset, running: body.running, error: false }))
      else if (alive) setTerm(prev => ({ ...prev, running: body.running, error: false }))
    }
    void tick()
    const timer = setInterval(() => void tick(), 900)
    return () => { alive = false; clearInterval(timer) }
  }, [rightTab, thread?.id, props])
  useEffect(() => {
    if (thread === null) { setBranch(null); return }
    let alive = true
    void props.branchInfo(thread.id).then(body => { if (alive) setBranch(body) })
    return () => { alive = false }
  }, [thread, props])
  useEffect(() => {
    const node = rootRef.current
    if (node === null || typeof ResizeObserver === 'undefined') return undefined
    const measure = () => setCompact(node.getBoundingClientRect().left < 80)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  const runningCount = threads.filter(x => x.status === 'running' || x.status === 'starting').length

  const runGit = async (key, fn) => {
    setGitBusy(prev => ({ ...prev, [key]: true }))
    try { await fn() } finally { setGitBusy(prev => ({ ...prev, [key]: false })) }
  }

  return (
    <div className="adeck-page" ref={rootRef} data-left={leftOpen ? 'open' : 'closed'}>
      <header className="adeck-header" data-compact={compact ? 'true' : 'false'}>
        <Button variant="ghost" size="sm" className="adeck-left-toggle" aria-label={t('left.toggle')} onClick={props.toggleLeft}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M2 4 h12 M2 8 h12 M2 12 h12" /></svg>
        </Button>
        <Button variant="ghost" size="sm" aria-label={t('palette.title')} title={t('palette.title') + ' (Cmd+Shift+K)'} onClick={() => props.setPaletteOpen(true)}
          icon={<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M5 5 h6 M5 8 h6 M5 11 h4" /><rect x="2" y="2" width="12" height="12" rx="3" /></svg>} />
        <span className="adeck-brand">
          <span className="adeck-brand-mark">
            <svg width="15" height="15" viewBox="0 0 128 128" aria-hidden="true">
              <path d="M64 22 L104 42 L64 62 L24 42 Z" fill="currentColor" />
              <path d="M24 64 L64 84 L104 64 M24 86 L64 106 L104 86" fill="none" stroke="currentColor" strokeWidth="10" strokeLinejoin="round" strokeLinecap="round" opacity="0.7" />
            </svg>
          </span>
          <h1>{t('panel')}</h1>
        </span>
        <span className="adeck-sub">{t('header.subtitle')}</span>
        <span className="adeck-spacer" />
        {approvals.length > 0 && <button className="adeck-stat adeck-approval-stat" onClick={() => { props.selectThread(approvals[0].threadId); setTimeout(() => document.getElementById('approval-' + approvals[0].id)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350) }}><b>{approvals.length}</b> {t('header.pendingApprovals')}</button>}
        {runningCount > 0 && <span className="adeck-stat"><b>{runningCount}</b> {t('header.running')}</span>}
        <span className="adeck-conn">
          <span className="adeck-conn-dot" data-state={connection} />
          {t('connection.' + connection)}
        </span>
        <Button variant="primary" size="sm" onClick={() => props.openNewThread()}>{t('header.newThread')}</Button>
      </header>
      <div className="adeck-body">
        <aside className="adeck-left" style={{ "--adeck-left-w": leftWidth + "px" }}>
          <ThreadList threads={threads} approvals={approvals} repos={repos} selectedId={selectedId} onSelect={props.selectThread}
            onAddRepo={() => props.openAddRepo()} onNewThread={repo => props.openNewThread(repo)}
                order={threadOrder} onReorder={(from, to) => {
                  const ids = threads.map(x => x.id)
                  const a = ids.indexOf(from)
                  const b = ids.indexOf(to)
                  if (a < 0 || b < 0) return
                  ids.splice(a, 1)
                  ids.splice(b, 0, from)
                  props.setThreadOrder(ids)
                  try { localStorage.setItem('adeck-order', JSON.stringify(ids)) } catch { /* ignore */ }
                }}
                onArchive={id => props.archive(id)} onUnarchive={id => props.unarchive(id)}
                onDelete={id => { props.selectThread(id); props.openConfirmDelete() }} t={t} />
          <div className="adeck-left-footer">
            <div className="adeck-agent-chips">
              {agents.map(agent => (
                <button key={agent.id} className="adeck-agent-chip" data-available={agent.available}
                  title={agent.available ? agent.path ?? agent.name : agent.error ?? agent.name}
                  onClick={() => props.openAgentConfig(agent.id)}>
                  <AgentGlyph agent={agent.id} size={12} />
                  {agent.name}
                </button>
              ))}
            </div>
            <Button variant="ghost" size="sm" aria-label={t('install.title')} title={t('install.title')} onClick={props.openInstall}
              icon={<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M8 3 v10 M3 8 h10" /></svg>} />
            <Button variant="ghost" size="sm" onClick={props.refreshAgents}>{t('header.refreshAgents')}</Button>
          </div>
        </aside>
        <div className="adeck-resizer" role="separator" aria-orientation="vertical" aria-label={t('resize.left')} tabIndex={0}
          onPointerDown={startDrag('left')} onDoubleClick={() => props.setLeftWidth(288)}
          onKeyDown={event => {
            if (event.key === 'ArrowLeft') props.setLeftWidth(Math.max(220, leftWidth - 16))
            if (event.key === 'ArrowRight') props.setLeftWidth(Math.min(480, leftWidth + 16))
          }} />
        <main className="adeck-center" onTouchStart={event => { const t = event.touches[0]; swipeRef.current = { x: t.clientX, y: t.clientY, edge: t.clientX < 28 || t.clientX > window.innerWidth - 28 } }} onTouchEnd={event => { const start = swipeRef.current; if (start?.edge !== true) return; const dx = event.changedTouches[0].clientX - start.x; const dy = event.changedTouches[0].clientY - start.y; if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2) props.goHistory(dx < 0 ? 1 : -1) }}>
          {thread === null
            ? <EmptyState agents={agents} onNewThread={() => props.openNewThread()} onRefreshAgents={props.refreshAgents} t={t} />
            : (
              <>
                <div className="adeck-thread-head">
                  <AgentGlyph agent={thread.agentId} size={18} />
                  <span className="adeck-title">{thread.title}</span>
                  <span className="adeck-chip" data-tone="brand">{thread.agentId}</span>
                  <span className="adeck-status-pill"><span className="adeck-dot" data-status={thread.status} />{t('status.' + thread.status)}</span>
                  <Button variant="ghost" size="sm" aria-label={t('history.back')} title={t('history.back')} disabled={historyIndex <= 0} onClick={() => props.goHistory(-1)}>←</Button>
                  <Button variant="ghost" size="sm" aria-label={t('history.forward')} title={t('history.forward')} disabled={historyIndex >= historyLen - 1} onClick={() => props.goHistory(1)}>→</Button>
                  <div className="adeck-menu">
                    <Button variant="ghost" size="sm" onClick={() => setMenuOpen(!menuOpen)} aria-label={t('menu.label')}>⋯</Button>
                    {menuOpen && (
                      <>
                        <div style={{ position: 'fixed', inset: 0, zIndex: 30 }} onClick={() => setMenuOpen(false)} />
                        <div className="adeck-menu-pop">
                          <button className="adeck-menu-item" onClick={() => { setMenuOpen(false); props.fork(thread.id) }}>{t('menu.fork')}</button>
              <button className="adeck-menu-item" onClick={() => { setMenuOpen(false); props.openHandoff() }}>{t('thread.handoff')}</button>
              <button className="adeck-menu-item" onClick={() => { setMenuOpen(false); props.setDialog({ kind: 'dsh-sessions' }) }}>{t('dsh.menu')}</button>
                          {thread.status === 'archived'
                            ? <button className="adeck-menu-item" onClick={() => { setMenuOpen(false); props.unarchive(thread.id) }}>{t('thread.unarchive')}</button>
                            : <button className="adeck-menu-item" onClick={() => { setMenuOpen(false); props.archive(thread.id) }}>{t('thread.archive')}</button>}
                          <button className="adeck-menu-item" data-danger="true" onClick={() => { setMenuOpen(false); props.openConfirmDelete() }}>{t('thread.remove')}</button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
                <TimelineView events={events ?? []} approvals={approvals} onDecide={props.decide} thread={thread} onPathClick={props.copyPath}
              resolveImage={(url) => props.resolveImage(url, thread?.cwd)} t={t} />
                <Composer
                  thread={thread}
                  draft={draft}
                  attachments={attachments[thread.id] ?? []}
                  onAttach={att => props.addAttachment(thread.id, att)}
                  onRemoveAttach={name => props.removeAttachment(thread.id, name)}
                  onMention={query => props.listFiles(thread.id, query)}
                  onSend={(text, atts) => props.sendPrompt(thread.id, text, atts)}
                  onCancel={() => props.cancel(thread.id)}
                  onPolicy={{
                    draft: text => props.setComposer(thread.id, text),
                    set: policy => props.setPolicy(thread.id, policy),
                    mode: modeId => props.setMode(thread.id, modeId),
                    model: value => props.setModel(thread.id, value),
                  }}
                  t={t}
                />
              </>
            )}
        </main>
        {thread !== null && rightOpen && (
          <div className="adeck-resizer" role="separator" aria-orientation="vertical" aria-label={t('resize.right')} tabIndex={0}
            onPointerDown={startDrag('right')} onDoubleClick={() => props.setRightWidth(400)}
            onKeyDown={event => {
              if (event.key === 'ArrowLeft') props.setRightWidth(Math.min(560, rightWidth + 16))
              if (event.key === 'ArrowRight') props.setRightWidth(Math.max(300, rightWidth - 16))
            }} />
        )}
        {thread !== null && (
          <aside className="adeck-right" data-collapsed={rightOpen ? 'false' : 'true'} style={{ '--adeck-right-w': rightWidth + 'px' }}>
            {!rightOpen && (
              <button className="adeck-right-rail" aria-label={t('right.expand')} title={t('right.expand')} onClick={() => props.setRightOpen(true)}>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3 L5 8 l5 5" /></svg>
                {(((diff?.files ?? []).length) + ((diff?.untracked ?? []).length)) > 0 && (
                  <span className="adeck-count">{(diff.files.length + diff.untracked.length)}</span>
                )}
              </button>
            )}
            {rightOpen && (<>
            <div className="adeck-tabs">
              <button className="adeck-tab" data-active={rightTab === 'changes'} onClick={() => props.setRightTab('changes')}>{t('diff.title')}</button>
              <button className="adeck-tab" data-active={rightTab === 'info'} onClick={() => props.setRightTab('info')}>{t('diff.info')}</button>
              <button className="adeck-tab" data-active={rightTab === 'term'} onClick={() => props.setRightTab('term')}>{t('term.title')}</button>
              <span className="adeck-spacer" />
              <Button variant="ghost" size="sm" aria-label={t('right.collapse')} title={t('right.collapse')} onClick={() => props.setRightOpen(false)}>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3 l5 5 -5 5" /></svg>
              </Button>
            </div>
            {rightTab === 'changes'
              ? (
                <ChangesPanel
                  key={thread.id}
                  thread={thread} diff={diff} loading={diffLoading} pr={pr} busy={gitBusy}
                  onRefresh={() => props.loadDiff(thread.id)}
                  onRange={range => props.loadDiffRange(thread.id, range)}
                  onRollback={turn => props.rollback(thread.id, turn)}
                  view={diffView} onView={v => props.setDiffView(v)} branch={branch}
                  onBranch={async (name, create) => { await props.switchBranch(thread.id, name, create); void props.branchInfo(thread.id).then(setBranch); void props.loadDiff(thread.id) }}
                  onCommit={message => runGit('commit', () => props.commit(thread.id, message || undefined))}
                  onPush={() => runGit('push', () => props.push(thread.id))}
                  onPr={body => runGit('pr', () => props.openPr(thread.id, body))}
                  t={t}
                />
              )
              : rightTab === 'term'
                ? (
                  <TerminalPanel text={term.text} running={term.running} error={term.error}
                    onWrite={line => void props.termWrite(thread.id, line)}
                    onKill={() => { void props.termKill(thread.id); setTerm({ text: '', offset: 0, running: false }) }}
                    onClear={() => setTerm(prev => ({ ...prev, text: '' }))}
                    t={t} />
                )
                : (
                <InfoPanel
                  thread={thread} agents={agents}
                  onPolicy={policy => props.setPolicy(thread.id, policy)}
                  onArchive={() => props.archive(thread.id)}
                  onUnarchive={() => props.unarchive(thread.id)}
                  onRemove={() => props.openConfirmDelete()}
                  onHandoff={() => props.openHandoff()}
                  t={t}
                />
              )}
            </>)}
          </aside>
        )}
      </div>
      {dialog?.kind === 'new-thread' && (
        <NewThreadDialog repos={repos} agents={agents} threads={threads} initialRepo={dialog?.repo ?? undefined} initialTask={dialog?.task ?? undefined} onClose={props.closeDialog}
          onCreate={props.createThread} onAddRepo={props.addRepo} loadBranches={props.loadBranches} loadRepos={props.loadRepos} t={t} />
      )}
      {dialog?.kind === 'handoff' && thread !== null && (
        <HandoffDialog thread={thread} agents={agents} onClose={props.closeDialog}
          onHandoff={(agentId, note) => props.handoff(thread.id, agentId, note)} t={t} />
      )}
      {dialog?.kind === 'confirm-delete' && thread !== null && (
        <ConfirmDeleteDialog thread={thread} diff={diff} onClose={props.closeDialog}
          onConfirm={keepWorktree => props.remove(thread.id, keepWorktree)}
          onArchive={() => props.archive(thread.id)} t={t} />
      )}
      {dialog?.kind === 'remote' && (
        <RemoteDialog connections={remoteConns} onClose={props.closeDialog}
          onAdd={async conn => { await props.remoteAdd(conn); setRemoteConns(await props.remoteList()) }}
          onRemove={async id => { await props.remoteRemove(id); setRemoteConns(await props.remoteList()) }}
          onExec={(id, cmd) => props.remoteExec(id, cmd)} onBrowse={(id, p) => props.remoteBrowse(id, p)} t={t} />
      )}
      {dialog?.kind === 'issues' && (
        <IssuesDialog servers={mcpServers} onClose={props.closeDialog}
          onTools={s => props.mcpTools(s)} onCall={(s, tool, args) => props.mcpCall(s, tool, args)}
          onSeed={seed => props.setDialog({ kind: 'new-thread', task: seed })} t={t} />
      )}
      {dialog?.kind === 'credentials' && (
        <CredentialsDialog onClose={props.closeDialog}
          onDescribe={ref => props.credDescribe(ref)} onResolve={ref => props.credResolve(ref)}
          onSet={(ref, value) => props.credSet(ref, value)} onUnset={ref => props.credUnset(ref)} t={t} />
      )}
      {dialog?.kind === 'mcp' && (
        <McpDialog servers={mcpServers} onClose={props.closeDialog}
          onRestart={name => void props.mcpRestart(name).then(() => props.mcpServers().then(setMcpServers))}
          onProbe={name => props.mcpProbe(name)} t={t} />
      )}
      {dialog?.kind === 'keybindings' && (
        <KeybindingsDialog keymap={keymap} defaults={keyDefaults}
          onRebind={(id, combo) => {
            const next = { ...keymap, [id]: combo }
            for (const other of Object.keys(next)) { if (other !== id && next[other] === combo) delete next[other] }
            props.setKeymap(next)
          }}
          onReset={() => props.setKeymap({})}
          onClose={props.closeDialog} t={t} />
      )}
      {dialog?.kind === 'dsh-sessions' && (
        <DshSessionsDialog sessions={dshSessions} query={dshQuery} onQuery={setDshQuery}
          onClose={props.closeDialog} onPick={s => void pickDshSession(s)} t={t} />
      )}
      {dialog?.kind === 'install' && (
        <InstallDialog catalog={catalog} busyId={installBusy} log={installLog} onClose={props.closeDialog} t={t}
          onInstall={async (id, scope) => {
            setInstallBusy(id)
            setInstallLog(null)
            const result = await props.installAgent(id, scope)
            setInstallLog(result?.log ?? null)
            setInstallBusy(null)
            void props.refreshAgents()
            void props.catalog().then(setCatalog)
          }}
          onUninstall={async (id, scope) => {
            setInstallBusy(id)
            await props.uninstallAgent(id, scope)
            setInstallBusy(null)
            void props.refreshAgents()
            void props.catalog().then(setCatalog)
          }} />
      )}
      {dialog?.kind === 'agent-config' && (
        <AgentConfigDialog agents={agents} initialAgent={dialog.agent} onClose={props.closeDialog} t={t}
          loadConfigs={props.loadConfigs} readConfig={props.readConfig} saveConfig={props.saveConfig}
          restoreConfig={props.restoreConfig} copyPath={props.copyPath} />
      )}
      {dialog?.kind === 'add-repo' && (
        <WorkspaceDialog repos={repos} threads={threads} onClose={props.closeDialog} onAdd={props.addRepo} loadRepos={props.loadRepos}
          onCreate={props.createWorkspace} onRemove={props.removeRepo} browse={props.browse} t={t} />
      )}
      {paletteOpen && (
        <CommandPalette threads={threads} t={t} onClose={() => props.setPaletteOpen(false)}
          onThread={id => props.selectThread(id)}
          actions={[
            { id: 'new', label: t('palette.newThread'), run: () => props.openNewThread() },
            { id: 'install', label: t('install.title'), run: () => props.openInstall() },
            { id: 'config', label: t('config.title'), run: () => props.openAgentConfig(thread?.agentId) },
            { id: 'dsh', label: t('dsh.title'), run: () => props.setDialog({ kind: 'dsh-sessions' }) },
            { id: 'keys', label: t('keys.title'), run: () => props.setDialog({ kind: 'keybindings' }) },
            { id: 'mcp', label: t('mcp.title'), run: () => props.setDialog({ kind: 'mcp' }) },
            { id: 'cred', label: t('cred.title'), run: () => props.setDialog({ kind: 'credentials' }) },
            { id: 'issues', label: t('issues.title'), run: () => props.setDialog({ kind: 'issues' }) },
            { id: 'remote', label: t('remote.title'), run: () => props.setDialog({ kind: 'remote' }) },
            { id: 'theme-light', label: t('theme.light'), run: () => props.setTheme('light') },
            { id: 'theme-dark', label: t('theme.dark'), run: () => props.setTheme('dark') },
            { id: 'theme-system', label: t('theme.system'), run: () => props.setTheme('system') },
            ...paletteDsh.map(s => ({ id: 'dsh-' + s.id, label: (s.title ?? s.id) + ' · DSH', run: () => void pickDshSession(s) })),
            { id: 'right', label: t('palette.toggleRight'), run: () => props.setRightOpen(!rightOpen) },
            { id: 'left', label: t('palette.toggleLeft'), run: () => props.toggleLeft() },
            ...(thread !== null ? [
              { id: 'refresh', label: t('palette.refreshDiff'), run: () => props.loadDiff(thread.id) },
              { id: 'fork', label: t('menu.fork'), run: () => props.fork(thread.id) },
              { id: 'archive', label: thread.status === 'archived' ? t('thread.unarchive') : t('thread.archive'), run: () => (thread.status === 'archived' ? props.unarchive(thread.id) : props.archive(thread.id)) },
            ] : []),
          ]} />
      )}
      {toast !== null && <Toast toast={toast} />}
      <ToastStack toasts={toasts} onDismiss={id => props.dismissToast(id)} onSnooze={m => props.snoozeToasts(m)} t={t} />
    </div>
  )
}
