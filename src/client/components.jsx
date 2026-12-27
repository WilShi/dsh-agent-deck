/**
 * Deck presentation components v2: native primitives (Button, Modal,
 * DisclosureRow, DiffBlock, FileTypeIcon, relativeTime) plus owned surfaces.
 * Plain props in, JSX out; all copy through t.
 * @module
 */
import { useMemo, useRef, useState, useEffect } from 'react'
import { Button, Modal, DisclosureRow, DiffBlock, FileTypeIcon, relativeTime } from '@deepseek-ai/dsh-client-ui-primitives'
import { foldTimeline, splitPatch } from './timeline.js'
import { Markdown, highlight } from './markdown.jsx'

const DIFF_LABELS = t => ({
  codeLabel: t('code.label'), wrapLabel: t('code.wrap'), unwrapLabel: t('code.unwrap'),
  copy: t('common.copy'), copied: t('common.copied'),
  collapseAria: t('code.collapse'), expandAria: n => t('code.expand') + ' ' + n,
  collapse: t('code.collapse'), expand: n => t('code.expand') + ' ' + n,
})

/** Per-agent brand glyph (original marks, not vendor logos). */
export function AgentGlyph({ agent, size = 16 }) {
  const paths = {
    claude: 'M8 1.5 L9.8 6.2 L14.5 8 L9.8 9.8 L8 14.5 L6.2 9.8 L1.5 8 L6.2 6.2 Z',
    codex: 'M8 1.5 L13.6 4.75 L13.6 11.25 L8 14.5 L2.4 11.25 L2.4 4.75 Z',
    kimi: 'M10.5 2 A6.5 6.5 0 1 0 14 10.5 A5.2 5.2 0 0 1 10.5 2 Z',
  }
  return (
    <span className="adeck-agent-glyph" data-agent={paths[agent] !== undefined ? agent : 'custom'}>
      <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
        <path d={paths[agent] ?? 'M2.5 2.5 h11 v11 h-11 Z'} fill="currentColor" />
      </svg>
    </span>
  )
}

function KindIcon({ kind }) {
  const d = {
    read: 'M2 3 h12 v10 H2 Z M5 6 h6 M5 9 h6',
    edit: 'M3 11 L11 3 l2 2 L5 13 H3 Z',
    execute: 'M3 4 l4 4 -4 4 M9 12 h5',
    search: 'M7 3 a4 4 0 1 0 0 8 a4 4 0 0 0 0 -8 M10 10 l4 4',
    think: 'M8 2 a5 5 0 0 1 5 5 c0 2 -1 3 -2 4 v2 H5 v-2 c-1 -1 -2 -2 -2 -4 a5 5 0 0 1 5 -5 Z',
    fetch: 'M8 2 a6 6 0 1 0 0 12 a6 6 0 0 0 0 -12 M2 8 h12 M8 2 c3 3 3 9 0 12',
  }[kind] ?? 'M3 3 h10 v10 H3 Z'
  return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
}

function Chev({ open }) {
  return <svg className="adeck-chev" data-open={open} width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 6 l4 4 4-4" /></svg>
}

function RelTime({ at, t }) {
  const rel = relativeTime(at, Date.now())
  if (rel.unit === 'now') return <span>{t('time.now')}</span>
  return <span>{rel.n} {t('time.' + rel.unit)}</span>
}

export function StatusTag({ status }) {
  return <span className="adeck-status-tag" data-status={status}>{status}</span>
}

/** Left column: repository groups with rich thread rows. */
/** Token-styled popover select: keyboard + AX friendly replacement for native select. */
export function Select({ value, onChange, options, label, title, size = 'md', width, style }) {
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const onDoc = e => { if (ref.current !== null && !ref.current.contains(e.target)) setOpen(false) }
    const onKey = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey) }
  }, [open])
  const current = options.find(o => o.value === value)
  return (
    <span className="adeck-select-wrap" ref={ref} style={style}>
      <button type="button" className="adeck-select" data-size={size} aria-label={label} title={title ?? label}
        aria-haspopup="listbox" aria-expanded={open}
        style={width !== undefined ? { width, minWidth: 0 } : undefined}
        onClick={() => { setOpen(!open); setHi(Math.max(0, options.findIndex(o => o.value === value))) }}
        onKeyDown={e => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true); setHi(h => Math.min(options.length - 1, Math.max(0, h + (e.key === 'ArrowDown' ? 1 : -1)))) }
          else if (e.key === 'Enter' && open) { e.preventDefault(); onChange(options[hi]?.value ?? value); setOpen(false) }
        }}>
        <span className="adeck-select-value">{current?.label ?? value}</span>
        <span className="adeck-select-caret" aria-hidden="true">▾</span>
      </button>
      {open && (
        <span className="adeck-select-pop" role="listbox">
          {options.map((o, i) => (
            <button type="button" key={o.value} role="option" aria-selected={o.value === value} className="adeck-select-opt" data-hi={i === hi}
              onMouseEnter={() => setHi(i)}
              onClick={() => { onChange(o.value); setOpen(false) }}>{o.label}</button>
          ))}
        </span>
      )}
    </span>
  )
}

export function ThreadList({ threads, approvals, repos, selectedId, onSelect, onAddRepo, onNewThread, order, onReorder, onArchive, onUnarchive, onDelete, t }) {
  const [collapsed, setCollapsed] = useState(() => new Set())
  const [ctxMenu, setCtxMenu] = useState(null)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('recent')
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = q === '' ? threads : threads.filter(th => (th.title + ' ' + th.agentId + ' ' + (th.worktree?.branch ?? '')).toLowerCase().includes(q))
    const sorted = [...base]
    if (sort === 'name') sorted.sort((a, b) => a.title.localeCompare(b.title))
    else if (sort === 'turns') sorted.sort((a, b) => b.turnCount - a.turnCount)
    else sorted.sort((a, b) => b.updatedAt - a.updatedAt)
    if (sort === 'recent' && (order ?? []).length > 0) {
      const rank = new Map(order.map((id, i) => [id, i]))
      sorted.sort((a, b) => (rank.get(a.id) ?? 1e9) - (rank.get(b.id) ?? 1e9))
    }
    return sorted
  }, [threads, query, sort, order])
  const groups = useMemo(() => {
    const map = new Map()
    for (const thread of filtered) {
      const key = thread.repoPath
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(thread)
    }
    if (query.trim() === '') {
      for (const repo of repos?.registered ?? []) {
        if (!map.has(repo.path)) map.set(repo.path, [])
      }
    }
    const entries = [...map.entries()]
    entries.sort((a, b) => (a[1].length === 0 ? 0 : 1) - (b[1].length === 0 ? 0 : 1))
    return entries
  }, [filtered, repos, query])
  const pending = new Set(approvals.map(a => a.threadId))
  const toggle = repo => setCollapsed(prev => {
    const next = new Set(prev)
    if (next.has(repo)) next.delete(repo); else next.add(repo)
    return next
  })
  const row = thread => (
    <div key={thread.id} className="adeck-thread-row" data-selected={thread.id === selectedId}
      title={(thread.worktree?.branch ?? thread.repoPath) + ' · ' + thread.turnCount + ' ' + t('threads.turns')}
      onClick={() => onSelect(thread.id)} role="button" tabIndex={0}
      draggable onDragStart={event => event.dataTransfer.setData('text/deck-thread', thread.id)}
      onDragOver={event => event.preventDefault()}
      onDrop={event => {
        event.preventDefault()
        const from = event.dataTransfer.getData('text/deck-thread')
        if (from !== '' && from !== thread.id) onReorder(from, thread.id)
      }}
      onKeyDown={event => { if (event.key === 'Enter') onSelect(thread.id) }}
      onContextMenu={event => { event.preventDefault(); setCtxMenu({ thread, x: event.clientX, y: event.clientY }) }}>
      <span className="adeck-row-top">
        <AgentGlyph agent={thread.agentId} />
        <span className="adeck-row-title">{thread.title}</span>
        <span className="adeck-dot" data-status={thread.status} />
      </span>
      <span className="adeck-row-meta">
        {thread.worktree !== null && <span className="adeck-chip">{thread.worktree.branch}</span>}
        {pending.has(thread.id) && <span className="adeck-chip" data-tone="warn">{t('approval.pending')}</span>}
        <span className="adeck-meta-time"><RelTime at={thread.updatedAt} t={t} /></span>
      </span>
    </div>
  )
  return (
    <>
      <div className="adeck-section-title">{t('threads.title')}<span className="adeck-count">{threads.length}</span>
        <span className="adeck-spacer" />
        <Button variant="ghost" size="sm" aria-label={t('repos.manage')} title={t('repos.manage')} onClick={onAddRepo}
          icon={<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M8 3 v10 M3 8 h10" /></svg>} />
      </div>
      <div style={{ padding: '0 12px 6px', display: 'flex', gap: 6 }}>
        <input className="adeck-input" data-size="sm" style={{ fontSize: 12, padding: '4px 10px', flex: 1, minWidth: 0 }} placeholder={t('threads.filter')} value={query} onChange={event => setQuery(event.target.value)} />
        <Select size="sm" label={t('sort.label')} value={sort} onChange={setSort} width={76} style={{ flex: 'none' }}
          options={[{ value: 'recent', label: t('sort.recent') }, { value: 'name', label: t('sort.name') }, { value: 'turns', label: t('sort.turns') }]} />
      </div>
      {ctxMenu !== null && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 39 }} onClick={() => setCtxMenu(null)} onContextMenu={event => { event.preventDefault(); setCtxMenu(null) }} />
          <div className="adeck-menu-pop" style={{ position: 'fixed', left: Math.min(ctxMenu.x, window.innerWidth - 230), top: Math.min(ctxMenu.y, window.innerHeight - 130), zIndex: 40 }}>
            {ctxMenu.thread.status === 'archived'
              ? <button className="adeck-menu-item" onClick={() => { onUnarchive(ctxMenu.thread.id); setCtxMenu(null) }}>{t('thread.unarchive')}</button>
              : <button className="adeck-menu-item" onClick={() => { onArchive(ctxMenu.thread.id); setCtxMenu(null) }}>{t('thread.archive')}</button>}
            <button className="adeck-menu-item" data-danger="true" onClick={() => { onDelete(ctxMenu.thread.id); setCtxMenu(null) }}>{t('thread.remove')}</button>
          </div>
        </>
      )}
      <div className="adeck-thread-list">
        {threads.length === 0 && <div className="adeck-system-row" style={{ padding: '4px 10px' }}>{t('threads.empty')}</div>}
        {threads.length > 0 && filtered.length === 0 && <div className="adeck-system-row" style={{ padding: '4px 10px' }}>{t('threads.noMatch')}</div>}
        {groups.map(([repo, list]) => {
          const open = !collapsed.has(repo)
          const name = repo.split('/').filter(Boolean).pop() ?? repo
          return (
            <div key={repo} className="adeck-repo-group">
              <button className="adeck-repo-head" data-open={open} onClick={() => toggle(repo)} title={repo}>
                <Chev open={open} />
                <span className="adeck-repo-name">{name}</span>
                {(repos?.registered ?? []).find(r => r.path === repo)?.isGit === false && <span className="adeck-chip" data-tone="warn">{t('repos.nonGit')}</span>}
                <span className="adeck-count">{list.length}</span>
              </button>
              {open && list.filter(th => th.status !== 'archived').map(row)}
              {open && (() => {
                const archived = list.filter(th => th.status === 'archived')
                if (archived.length === 0) return null
                const archOpen = collapsed.has(repo + '::arch')
                return (
                  <>
                    <button className="adeck-repo-head adeck-archived-head" onClick={() => toggle(repo + '::arch')}>
                      <Chev open={archOpen} />
                      <span className="adeck-repo-name">{t('threads.archivedGroup')}</span>
                      <span className="adeck-count">{archived.length}</span>
                    </button>
                    {archOpen && archived.map(row)}
                  </>
                )
              })()}
              {open && list.length === 0 && (
                <div className="adeck-repo-empty">
                  <span>{t('repos.empty')}</span>
                  <Button variant="ghost" size="sm" onClick={() => onNewThread(repo)}>{t('header.newThread')}</Button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}

/** One tool call as a native disclosure row with diff/text body. */
function stripFences(text) {
  const lines = String(text ?? '').split('\n')
  if (lines.length > 1 && /^\s*```[a-zA-Z0-9_-]*\s*$/.test(lines[0])) lines.shift()
  if (lines.length > 0 && /^\s*```\s*$/.test(lines[lines.length - 1])) lines.pop()
  return lines.join('\n')
}

export function ToolCard({ item, t }) {
  const [open, setOpen] = useState(false)
  const diffs = item.content.filter(c => c.type === 'diff')
  const patches = item.content.filter(c => c.type === 'patch')
  const texts = item.content.filter(c => c.type === 'text').map(c => c.text).join('')
  const hasBody = texts !== '' || diffs.length > 0 || patches.length > 0 || item.rawOutput != null || item.rawInput != null
  const running = item.status === 'in_progress' || item.status === 'pending'
  return (
    <div className="adeck-msg">
      <DisclosureRow
        icon={<KindIcon kind={item.toolKind} />}
        title={item.title || item.toolCallId}
        open={open}
        expandable={hasBody}
        onToggle={() => setOpen(!open)}
        running={running}
        expandOnRowClick
        collapsedContent={item.locations.length > 0 ? <span className="adeck-tool-loc">{item.locations.map(l => l.path).join(', ')}</span> : undefined}
        headerAccessory={<StatusTag status={item.status} />}
      >
        <div className="adeck-tool-body">
          {diffs.length > 0 && <DiffBlock diffs={diffs.map(d => ({ path: d.path, oldText: d.oldText, newText: d.newText }))} labels={DIFF_LABELS(t)} />}
          {patches.map((p, i) => <pre key={i} className="adeck-pre">{p.text}</pre>)}
          {texts !== '' && <pre className="adeck-pre">{stripFences(texts)}</pre>}
          {item.rawInput != null && <pre className="adeck-pre">{JSON.stringify(item.rawInput, null, 2)}</pre>}
          {item.rawOutput != null && <pre className="adeck-pre">{typeof item.rawOutput === 'string' ? stripFences(item.rawOutput) : JSON.stringify(item.rawOutput, null, 2)}</pre>}
        </div>
      </DisclosureRow>
    </div>
  )
}

function ThoughtRow({ item, t }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="adeck-msg">
      <DisclosureRow icon={<KindIcon kind="think" />} title={t('timeline.thought')} open={open} expandable onToggle={() => setOpen(!open)} expandOnRowClick>
        <div className="adeck-thought-body">{item.text}</div>
      </DisclosureRow>
    </div>
  )
}

/** Numbered unified diff lines. */
function CopyMsg({ text, t }) {
  const [copied, setCopied] = useState(false)
  return (
    <button className="adeck-copy" title={t('code.copy')} aria-label={t('code.copy')}
      onClick={() => {
        if (typeof navigator !== 'undefined' && navigator.clipboard !== undefined) {
          void navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) })
        }
      }}>{copied ? '✓' : '⧉'}</button>
  )
}

function wordTokens(s) { return s.match(/\S+|\s+/g) ?? [] }

/** LCS word-level marks for a paired del/add line; null when too large. */
export function wordMarks(oldText, newText) {
  const a = wordTokens(oldText)
  const b = wordTokens(newText)
  const n = a.length
  const m = b.length
  if (n * m > 40000) return null
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const oldMarks = []
  const newMarks = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) { oldMarks.push({ text: a[i], mark: false }); newMarks.push({ text: b[j], mark: false }); i++; j++ }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { oldMarks.push({ text: a[i], mark: true }); i++ }
    else { newMarks.push({ text: b[j], mark: true }); j++ }
  }
  while (i < n) oldMarks.push({ text: a[i++], mark: true })
  while (j < m) newMarks.push({ text: b[j++], mark: true })
  return { oldMarks, newMarks }
}

function collectMarkPairs(lines) {
  const pairs = []
  for (let k = 0; k < lines.length; k++) {
    if (lines[k].kind === 'del') {
      let dEnd = k
      while (dEnd < lines.length && lines[dEnd].kind === 'del') dEnd++
      let aEnd = dEnd
      while (aEnd < lines.length && lines[aEnd].kind === 'add') aEnd++
      const count = Math.min(dEnd - k, aEnd - dEnd)
      for (let p = 0; p < count; p++) pairs.push({ oldKey: k + p, newKey: dEnd + p, a: lines[k + p].text.slice(1), b: lines[dEnd + p].text.slice(1) })
      k = aEnd - 1
    }
  }
  return pairs
}

function computeMarksSync(pairs) {
  const marks = new Map()
  for (const p of pairs) {
    const wm = wordMarks(p.a, p.b)
    if (wm !== null) { marks.set(p.oldKey, wm.oldMarks); marks.set(p.newKey, wm.newMarks) }
  }
  return marks
}

let marksWorker = null
let marksSeq = 0
const marksPending = new Map()
function getMarksWorker() {
  if (marksWorker !== null) return marksWorker
  try {
    const code = 'const wordTokens = ' + wordTokens.toString() + ';const wordMarks = ' + wordMarks.toString() + ';self.onmessage=e=>{const {id,pairs}=e.data;const out=pairs.map(p=>wordMarks(p.a,p.b));self.postMessage({id,out})}'
    marksWorker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })))
    marksWorker.onmessage = e => { const r = marksPending.get(e.data.id); if (r !== undefined) { marksPending.delete(e.data.id); r(e.data.out) } }
    marksWorker.onerror = () => { marksWorker = null; for (const [id, r] of marksPending) { marksPending.delete(id); r(null) } }
  } catch { marksWorker = null }
  return marksWorker
}

/** Word-level marks; large diffs computed in a blob Worker with sync fallback. */
export function useWordMarks(lines) {
  const pairs = useMemo(() => collectMarkPairs(lines), [lines])
  const [marks, setMarks] = useState(() => computeMarksSync(pairs))
  useEffect(() => {
    if (pairs.length <= 40) { setMarks(computeMarksSync(pairs)); return }
    const worker = getMarksWorker()
    if (worker === null) { setMarks(computeMarksSync(pairs)); return }
    let alive = true
    const id = ++marksSeq
    marksPending.set(id, out => {
      if (!alive) return
      if (out === null) { setMarks(computeMarksSync(pairs)); return }
      const m = new Map()
      out.forEach((wm, i) => { if (wm !== null) { m.set(pairs[i].oldKey, wm.oldMarks); m.set(pairs[i].newKey, wm.newMarks) } })
      setMarks(m)
    })
    worker.postMessage({ id, pairs })
    return () => { alive = false; marksPending.delete(id) }
  }, [pairs])
  return marks
}

export function DiffLines({ lines, t }) {
  const [limit, setLimit] = useState(400)
  useEffect(() => { setLimit(400) }, [lines])
  const marks = useWordMarks(lines)
  let oldNum = 0
  let newNum = 0
  const visible = lines.slice(0, limit)
  return (
    <div className="adeck-diffview">
      {visible.map((line, i) => {
        if (line.kind === 'hunk') {
          const m = line.text.match(/@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/)
          if (m !== null) { oldNum = Number(m[1]); newNum = Number(m[2]) }
          return <div key={i} className="adeck-diff-line" data-kind="hunk"><span className="adeck-diff-num" /><span className="adeck-diff-text">{line.text}</span></div>
        }
        let num = ''
        if (line.kind === 'add') { num = newNum++; }
        else if (line.kind === 'del') { num = oldNum++; }
        else if (line.kind === 'ctx') { num = newNum; oldNum++; newNum++ }
        return (
          <div key={i} className="adeck-diff-line" data-kind={line.kind}>
            <span className="adeck-diff-num">{line.kind === 'meta' ? '' : num}</span>
            <span className="adeck-diff-text">
              {marks.has(i)
                ? <>{line.text[0]}{marks.get(i).map((tok, ti) => <span key={ti} className={tok.mark ? (line.kind === 'del' ? 'adeck-word-del' : 'adeck-word-add') : undefined}>{tok.text}</span>)}</>
                : (line.kind === 'add' || line.kind === 'del')
                  ? <>{line.text[0]}{highlight(line.text.slice(1), '').map((tok, ti) => <span key={ti} className={'adeck-tok-' + tok.t}>{tok.text}</span>)}</>
                  : line.text}
            </span>
          </div>
        )
      })}
      {lines.length > limit && (
        <Button variant="ghost" size="sm" onClick={() => setLimit(l => l + 400)}>+{lines.length - limit} {t('diff.more')}</Button>
      )}
    </div>
  )
}

/** Approval card with server-provided option buttons. */
export function ApprovalCard({ item, pending, onDecide, t }) {
  const [deciding, setDeciding] = useState(false)
  const live = item.state === 'pending' && pending && !deciding
  return (
    <div className="adeck-approval adeck-msg" data-state={item.state} id={'approval-' + item.approvalId}>
      <div className="adeck-approval-title">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="var(--dsw-alias-state-warn-label)" strokeWidth="1.5" aria-hidden="true"><path d="M8 1.5 L14.5 13 H1.5 Z M8 6 v3.5 M8 11.5 v.5" /></svg>
        {t('approval.title')}: {item.title}
      </div>
      <div className="adeck-approval-meta">
        {item.auto ? (item.optionId !== null ? t('approval.auto') : t('approval.autoRejected'))
          : live ? t('approval.pending')
          : item.state === 'cancelled' ? t('approval.cancelled')
          : t('approval.decided') + (item.optionId !== null ? ' · ' + item.optionId : '')}
      </div>
      {item.rawInput != null && <pre className="adeck-pre" style={{ marginBottom: 9 }}>{JSON.stringify(item.rawInput, null, 2).slice(0, 1200)}{JSON.stringify(item.rawInput, null, 2).length > 1200 ? t('approval.truncated') : ''}</pre>}
      {live && (
        <div className="adeck-approval-actions">
          {item.options.map(option => (
            <Button key={option.optionId}
              variant={option.kind.includes('always') ? 'outline' : option.kind.startsWith('allow') ? 'primary' : option.kind.startsWith('reject') ? 'outline' : 'ghost'}
              size="sm" onClick={async () => { setDeciding(true); const result = await onDecide(item.approvalId, option.optionId); if (result === null || result === undefined) setDeciding(false) }}>
              {option.name}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}

/** The streaming conversation timeline. */
export function TimelineView({ events, approvals, onDecide, thread, onPathClick, resolveImage, t }) {
  const items = useMemo(() => foldTimeline(events), [events])
  const scrollRef = useRef(null)
  const stickRef = useRef(true)
  const [atBottom, setAtBottom] = useState(true)
  useEffect(() => {
    const node = scrollRef.current
    if (node !== null && stickRef.current) node.scrollTop = node.scrollHeight
  }, [items])
  const onScroll = () => {
    const node = scrollRef.current
    if (node !== null) {
      stickRef.current = node.scrollHeight - node.scrollTop - node.clientHeight < 90
      setAtBottom(stickRef.current)
    }
  }
  const jumpDown = () => {
    const node = scrollRef.current
    if (node !== null) { node.scrollTop = node.scrollHeight; stickRef.current = true; setAtBottom(true) }
  }
  const pendingIds = new Set(approvals.map(a => a.id))
  return (
    <div className="adeck-timeline" ref={scrollRef} onScroll={onScroll}>
      {!atBottom && <button className="adeck-jump" onClick={jumpDown}>↓ {t('timeline.jump')}</button>}
      {items.map(item => {
        switch (item.kind) {
          case 'user': return <div key={item.key} className="adeck-msg adeck-msg-user">{item.text}</div>
          case 'agent': return (
            <div key={item.key} className="adeck-agent-block">
              <div className="adeck-msg-meta">
                <AgentGlyph agent={thread?.agentId ?? 'claude'} />
                <span>{thread?.currentModel ?? thread?.agentId ?? ''}</span>
                <span className="adeck-spacer" />
                <CopyMsg text={item.text} t={t} />
              </div>
              <Markdown text={item.text} onPathClick={onPathClick} copyLabel={t('code.copy')} resolveImage={resolveImage} />
            </div>
          )
          case 'thought': return <ThoughtRow key={item.key} item={item} t={t} />
          case 'tool': return <ToolCard key={item.key} item={item} t={t} />
          case 'plan': return (
            <div key={item.key} className="adeck-plan adeck-msg">
              <div className="adeck-section-title" style={{ padding: '0 0 6px' }}>{t('timeline.plan')}</div>
              {item.entries.map((entry, i) => (
                <div key={i} className="adeck-plan-entry" data-status={entry.status}>
                  <span className="adeck-plan-mark">{entry.status === 'completed' ? '✓' : entry.status === 'in_progress' ? '▶' : '○'}</span>
                  <span className="adeck-plan-text">{entry.content}</span>
                </div>
              ))}
            </div>
          )
          case 'approval': return <ApprovalCard key={item.key} item={item} pending={pendingIds.has(item.approvalId)} onDecide={onDecide} t={t} />
          case 'turn_end': return <div key={item.key} className="adeck-turn-sep">{t('timeline.turnEnd')} · {item.stopReason}</div>
          case 'error': return (
            <div key={item.key} className="adeck-error-row adeck-msg">
              {item.message}
              {/stream disconnected|Reconnecting|error sending request/i.test(String(item.message)) && (
                <div className="adeck-hint" style={{ marginTop: 6 }}>{t('error.endpointHint')}</div>
              )}
            </div>
          )
          case 'handoff': return <div key={item.key} className="adeck-turn-sep">{t('timeline.handoff')} {item.to}{item.note ? ' · ' + item.note : ''}</div>
          case 'git': return <div key={item.key} className="adeck-system-row"><span>⎇</span>{item.action}{item.detail ? ': ' + item.detail : ''}{item.ok ? '' : ' (failed)'}</div>
          case 'system': return <div key={item.key} className="adeck-system-row">{item.text}</div>
          default: return null
        }
      })}
    </div>
  )
}

/** Bottom composer card. */
export function Composer({ thread, draft, attachments, onSend, onCancel, onPolicy, onAttach, onRemoveAttach, onMention, t }) {
  const running = thread.status === 'running' || thread.status === 'starting'
  const archived = thread.status === 'archived'
  const [mention, setMention] = useState(null)
  const fileRef = useRef(null)
  const [sending, setSending] = useState(false)
  const submit = async () => {
    const text = (draft ?? '').trim()
    const pathAtts = (attachments ?? []).filter(a => typeof a.path === 'string')
    const imgAtts = (attachments ?? []).filter(a => typeof a.data === 'string')
    const full = text + (pathAtts.length > 0 ? '\n' + pathAtts.map(a => '@' + a.path).join('\n') : '')
    if ((text === '' && (attachments ?? []).length === 0) || running || archived || sending) return
    setSending(true)
    try { await onSend(full, imgAtts) } finally { setSending(false) }
  }
  const readFiles = files => {
    for (const file of Array.from(files ?? [])) {
      if (!/^image\//.test(file.type)) {
        if (typeof file.path === 'string' && file.path !== '') onAttach({ name: file.name, path: file.path })
        continue
      }
      const reader = new FileReader()
      reader.onload = () => {
        const url = String(reader.result ?? '')
        onAttach({ name: file.name, mimeType: file.type, data: url.slice(url.indexOf(',') + 1) })
      }
      reader.readAsDataURL(file)
    }
  }
  const pickMention = path => {
    onPolicy.draft((draft ?? '').replace(/@([^\s@]*)$/, '@' + path + ' '))
    setMention(null)
  }
  const [metaOpen, setMetaOpen] = useState(false)
  const [narrow, setNarrow] = useState(false)
  const cardRef = useRef(null)
  useEffect(() => {
    const node = cardRef.current
    if (node === null || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) setNarrow(entry.contentRect.width < 520)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  const modeName = (thread.modes?.availableModes ?? []).find(m => m.id === (thread.currentModeId ?? thread.mode))?.name
  const modelOpt = (thread.configOptions ?? []).find(o => o.category === 'model' && o.type === 'select')
  const metaSelects = (
    <>
      <Select size="sm" width={110} label={t('policy.label')} value={thread.policy} onChange={onPolicy.set}
        options={['ask', 'allow', 'reject'].map(p => ({ value: p, label: t('policy.' + p) }))} />
      {(thread.modes?.availableModes ?? []).length > 0 && (
        <Select size="sm" label={t('mode.label')} title={t('mode.hint')} value={thread.currentModeId ?? thread.mode ?? ''} onChange={onPolicy.mode}
          options={thread.modes.availableModes.map(m => ({ value: m.id, label: m.name }))} />
      )}
      {modelOpt !== undefined && (
        <Select size="sm" label={t('model.label')} value={thread.currentModel ?? modelOpt.currentValue ?? ''} onChange={onPolicy.model}
          options={(modelOpt.options ?? []).map(o => ({ value: o.value, label: o.name }))} />
      )}
    </>
  )
  return (
    <div className="adeck-composer">
      {archived && <div className="adeck-system-row" style={{ marginBottom: 6 }}>{t('composer.archived')}</div>}
      <div className="adeck-composer-card" ref={cardRef}>
        <textarea className="adeck-textarea" rows={2} placeholder={t('composer.placeholder')} title={t('composer.hintFull')} value={draft ?? ''} disabled={archived}
          onChange={event => {
            const value = event.target.value
            onPolicy.draft(value)
            const match = /@([^\s@]*)$/.exec(value)
            if (match !== null) {
              const query = match[1]
              void onMention(query).then(result => {
                setMention(current => (current === null || current.query === query ? { query, items: result?.files ?? [], index: 0 } : current))
              })
            } else setMention(null)
          }}
          onPaste={event => {
            if ((event.clipboardData?.files ?? []).length > 0) { event.preventDefault(); readFiles(event.clipboardData.files) }
          }}
          onKeyDown={event => {
            if (mention !== null && mention.items.length > 0) {
              if (event.key === 'ArrowDown') { event.preventDefault(); setMention({ ...mention, index: (mention.index + 1) % mention.items.length }); return }
              if (event.key === 'ArrowUp') { event.preventDefault(); setMention({ ...mention, index: (mention.index - 1 + mention.items.length) % mention.items.length }); return }
              if (event.key === 'Enter' || event.key === 'Tab') { event.preventDefault(); pickMention(mention.items[mention.index]); return }
              if (event.key === 'Escape') { setMention(null); return }
            }
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); submit() }
          }} />
        {mention !== null && mention.items.length > 0 && (
          <div className="adeck-mention-pop">
            {mention.items.map((path, i) => (
              <button key={path} className="adeck-mention-item" data-active={i === mention.index}
                onMouseDown={event => { event.preventDefault(); pickMention(path) }}>{path}</button>
            ))}
          </div>
        )}
        {(attachments ?? []).length > 0 && (
          <div className="adeck-attach-row">
            {attachments.map(att => (
              <span key={att.name} className="adeck-attach-chip" title={att.path ?? att.name}>{att.path !== undefined ? '📄 ' : ''}{att.name}
                <button aria-label={t('composer.removeAttach')} onClick={() => onRemoveAttach(att.name)}>×</button>
              </span>
            ))}
          </div>
        )}
        <div className="adeck-composer-row">
          {narrow ? (
            <span className="adeck-composer-compact">
              <Button variant="toolbar" size="sm" aria-expanded={metaOpen} title={t('composer.meta')} onClick={() => setMetaOpen(!metaOpen)}
                icon={<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M3 5 h10 M3 8 h10 M3 11 h10" /><circle cx="6" cy="5" r="1.4" fill="currentColor" /><circle cx="10" cy="8" r="1.4" fill="currentColor" /><circle cx="7" cy="11" r="1.4" fill="currentColor" /></svg>}>
                <span className="adeck-compact-label">{t('policy.' + thread.policy) + ' · ' + (modeName ?? t('mode.default')) + ' · ' + (thread.currentModel ?? 'auto')}</span>
              </Button>
              {metaOpen && <div className="adeck-composer-pop">{metaSelects}</div>}
            </span>
          ) : (
            <span className="adeck-composer-meta" title={t('policy.label')}>{metaSelects}</span>
          )}
          <Button variant="ghost" size="sm" aria-label={t('composer.attach')} title={t('composer.attach')} onClick={() => fileRef.current?.click()}
            icon={<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M13 7.5 l-5.5 5.5 a3 3 0 0 1 -4.2 -4.2 l6-6 a2 2 0 0 1 2.8 2.8 l-6 6 a1 1 0 0 1 -1.4 -1.4 l5.5-5.5" /></svg>} />
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,.txt,.md,.js,.ts,.jsx,.tsx,.json,.py,.go,.rs,.java,.sh,.yaml,.yml,.toml,.csv,.log" multiple style={{ display: 'none' }}
            onChange={event => { readFiles(event.target.files); event.target.value = '' }} />
          <span className="adeck-spacer" />
          {running
            ? <Button variant="outline" size="sm" onClick={onCancel} icon={<svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="3" width="10" height="10" rx="2" fill="currentColor" /></svg>}>{t('composer.cancel')}</Button>
            : <Button variant="primary" size="sm" disabled={archived || sending || (draft ?? '').trim() === ''} onClick={submit} icon={<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 13 V3 M4 7 l4 -4 4 4" /></svg>}>{t('composer.send')}</Button>}
        </div>
      </div>
    </div>
  )
}

/** Right panel: changes, diff, delivery. */
export function FolderPicker({ initialPath, browse, onChange, t }) {
  const [current, setCurrent] = useState(initialPath)
  const [data, setData] = useState(null)
  const [showHidden, setShowHidden] = useState(false)
  const [error, setError] = useState(null)
  useEffect(() => {
    let alive = true
    setData(null)
    setError(null)
    void browse(current).then(result => {
      if (!alive) return
      if (result === null || result === undefined) setError(t('picker.failed'))
      else setData(result)
    })
    return () => { alive = false }
  }, [current, browse, t])
  const crumbRef = useRef(null)
  useEffect(() => {
    if (crumbRef.current !== null) crumbRef.current.scrollLeft = crumbRef.current.scrollWidth
  }, [current])
  const go = path => { setCurrent(path); onChange(path) }
  const segments = current.split('/').filter(Boolean)
  const dirs = (data?.dirs ?? []).filter(d => showHidden || !d.hidden)
  const up = current.slice(0, current.lastIndexOf('/')) || '/'
  return (
    <div className="adeck-picker">
      <div className="adeck-picker-bar">
        <Button variant="ghost" size="sm" aria-label={t('picker.up')} title={t('picker.up')} disabled={current === '/'} onClick={() => go(up)}>
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 13 V3 M4 7 l4 -4 4 4" /></svg>
        </Button>
        <span className="adeck-picker-crumbs" ref={crumbRef}>
          <button onClick={() => go('/')}>/</button>
          {segments.map((seg, i) => (
            <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              {i > 0 && <span className="adeck-sep">/</span>}
              <button onClick={() => go('/' + segments.slice(0, i + 1).join('/'))}>{seg}</button>
            </span>
          ))}
        </span>
        <label className="adeck-check" style={{ marginLeft: 'auto', flex: 'none' }}>
          <input type="checkbox" checked={showHidden} onChange={event => setShowHidden(event.target.checked)} />{t('picker.hidden')}
        </label>
      </div>
      <div className="adeck-picker-list">
        {error !== null && <div className="adeck-error">{error}</div>}
        {data === null && error === null && <div className="adeck-system-row">{t('picker.loading')}</div>}
        {data !== null && dirs.length === 0 && <div className="adeck-system-row">{t('picker.empty')}</div>}
        {dirs.map(d => (
          <button key={d.path} className="adeck-picker-row" onClick={() => go(d.path)} title={d.path}>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true"><path d="M2 4.5 h4 l1.5 1.5 h6.5 v7 a1 1 0 0 1 -1 1 h-10 a1 1 0 0 1 -1 -1 z" /></svg>
            <span>{d.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function WorkspaceDialog({ repos, threads, onClose, onAdd, onCreate, onRemove, browse, loadRepos, t }) {
  const [liveRepos, setLiveRepos] = useState(repos)
  useEffect(() => {
    let alive = true
    const attempt = async tries => {
      for (let i = 0; i < tries && alive; i++) {
        try {
          const r = await fetch('/agent-deck/api/repos')
          const body = r.ok ? await r.json() : null
          if (body !== null && Array.isArray(body.registered) && body.registered.length > 0) { setLiveRepos(body); return }
        } catch { /* host not ready yet */ }
        await new Promise(res => setTimeout(res, 1500))
      }
    }
    void attempt(6)
    return () => { alive = false }
  }, [])
  const [dir, setDir] = useState(() => {
    const first = repos?.registered?.[0]?.path
    return first !== undefined ? (first.slice(0, first.lastIndexOf('/')) || '/') : '/'
  })
  const [name, setName] = useState('')
  const [gitInit, setGitInit] = useState(true)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [openReg, setOpenReg] = useState(false)
  const [openDsh, setOpenDsh] = useState(false)
  const [openBrowse, setOpenBrowse] = useState(false)
  const pickRef = useRef(null)
  const counts = new Map()
  for (const thread of threads) counts.set(thread.repoPath, (counts.get(thread.repoPath) ?? 0) + 1)
  const derivedWs = []
  for (const thread of threads ?? []) {
    if (typeof thread.repoPath === 'string' && thread.repoPath !== '' && !derivedWs.some(r => r.path === thread.repoPath)) {
      derivedWs.push({ path: thread.repoPath, name: thread.repoPath.split('/').filter(Boolean).pop() ?? thread.repoPath, isGit: thread.isGit })
    }
  }
  const wsList = (liveRepos?.registered ?? []).length > 0 ? liveRepos.registered : derivedWs
  const add = async path => {
    if (busy) return
    setBusy(true)
    setError(null)
    const result = await onAdd(path)
    setBusy(false)
    if (result === null || result === undefined) setError(t('repos.addFailed'))
  }
  const create = async () => {
    if (name.trim() === '' || busy) return
    setBusy(true)
    setError(null)
    const result = await onCreate({ name: name.trim(), parent: dir, gitInit })
    setBusy(false)
    if (result === null || result === undefined) setError(t('workspace.createFailed'))
    else setName('')
  }
  const onPicked = event => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    const first = files[0]
    const absolute = first?.path
    const relative = first?.webkitRelativePath ?? ''
    if (typeof absolute === 'string' && absolute !== '' && relative !== '') {
      setDir(absolute.slice(0, absolute.length - relative.length).replace(/\/$/, '') || '/')
    } else if (files.length > 0) {
      setOpenBrowse(true)
    }
  }
  return (
    <Modal open onClose={onClose} title={t('workspace.title')} description={t('workspace.subtitle')} closeLabel={t('dialog.cancel')}>
      <div className="adeck-ws-body">
        <section className="adeck-ws-card">
          <div className="adeck-ws-head">
            <span className="adeck-ws-title">{t('workspace.browse')}</span>
            <span className="adeck-hint">{t('workspace.pickHint')}</span>
          </div>
          <div className="adeck-ws-actions">
            <Button variant="primary" size="sm" onClick={() => pickRef.current?.click()}
              icon={<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true"><path d="M2 4.5 h4 l1.5 1.5 h6.5 v7 a1 1 0 0 1 -1 1 h-10 a1 1 0 0 1 -1 -1 z" /></svg>}>
              {t('workspace.pick')}
            </Button>
            <code className="adeck-ws-path" title={dir}>{dir}</code>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => void add(dir)}>{t('workspace.addSelected')}</Button>
          </div>
          <input ref={pickRef} type="file" multiple style={{ display: 'none' }} {...{ webkitdirectory: '' }} onChange={onPicked} />
          <button className="adeck-linklike" onClick={() => setOpenBrowse(!openBrowse)}>{openBrowse ? t('workspace.hideBrowse') : t('workspace.showBrowse')}</button>
          {openBrowse && <FolderPicker initialPath={dir} browse={browse} onChange={setDir} t={t} />}
        </section>
        <section className="adeck-ws-card">
          <div className="adeck-ws-head">
            <span className="adeck-ws-title">{t('workspace.create')}</span>
            <span className="adeck-hint">{t('workspace.createHint')}</span>
          </div>
          <div className="adeck-ws-create">
            <input className="adeck-input" placeholder={t('workspace.namePlaceholder')} value={name}
              onChange={event => setName(event.target.value)}
              onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void create() } }} />
            <label className="adeck-check">
              <input type="checkbox" checked={gitInit} onChange={event => setGitInit(event.target.checked)} />{t('workspace.gitInit')}
            </label>
            <Button variant="outline" size="sm" disabled={busy || name.trim() === ''} onClick={() => void create()}>{t('workspace.createBtn')}</Button>
          </div>
        </section>
        {error !== null && <div className="adeck-error">{error}</div>}
        <DisclosureRow icon={<span className="adeck-chip">{wsList.length}</span>} title={t('repos.registered')}
          open={openReg} expandable onToggle={() => setOpenReg(!openReg)}>
          <div className="adeck-ws-list">
            {wsList.map(repo => (
              <div key={repo.path} className="adeck-ws-row">
                <div className="adeck-ws-row-main">
                  <span className="adeck-ws-name">{repo.name}</span>
                  <code className="adeck-ws-row-path" title={repo.path}>{repo.path}</code>
                </div>
                <div className="adeck-ws-row-side">
                  {repo.isGit === false && <span className="adeck-chip" data-tone="warn">{t('repos.nonGit')}</span>}
                  <span className="adeck-chip">{counts.get(repo.path) ?? 0} {t('threads.turns')}</span>
                  <Button variant="ghost" size="sm" className="adeck-ws-remove" aria-label={t('workspace.remove')} title={t('workspace.remove')} onClick={() => void onRemove(repo.path)}>
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M3 4.5 h10 M6.5 4.5 V3 h3 v1.5 M4.5 4.5 l.7 8.5 h5.6 l.7 -8.5 M6.5 7 v4 M9.5 7 v4" /></svg>
                  </Button>
                </div>
              </div>
            ))}
            {wsList.length === 0 && <div className="adeck-system-row">{t('repos.none')}</div>}
          </div>
        </DisclosureRow>
        {(liveRepos?.suggestions ?? []).length > 0 && (
          <DisclosureRow icon={<span className="adeck-chip">{(liveRepos?.suggestions ?? []).length}</span>} title={t('repos.fromDsh')}
            open={openDsh} expandable onToggle={() => setOpenDsh(!openDsh)}>
            <div className="adeck-ws-chips">
              {(liveRepos?.suggestions ?? []).map(path => (
                <button key={path} className="adeck-ws-chip" title={path} onClick={() => void add(path)}>
                  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true"><path d="M2 4.5 h4 l1.5 1.5 h6.5 v7 a1 1 0 0 1 -1 1 h-10 a1 1 0 0 1 -1 -1 z" /></svg>
                  {path.split('/').filter(Boolean).pop() ?? path}
                </button>
              ))}
            </div>
          </DisclosureRow>
        )}
      </div>
    </Modal>
  )
}

export function DshSessionsDialog({ sessions, query, onQuery, onClose, onPick, t }) {
  return (
    <Modal open onClose={onClose} title={t('dsh.title')} description={t('dsh.subtitle')} closeLabel={t('dialog.cancel')}>
      <input className="adeck-input" autoFocus placeholder={t('dsh.search')} value={query}
        onChange={event => onQuery(event.target.value)} />
      <div className="adeck-ws-list" style={{ marginTop: 10 }}>
        {(sessions ?? []).map(s => (
          <div key={s.id} className="adeck-ws-row" style={{ cursor: 'pointer' }} onClick={() => onPick(s)}>
            <div className="adeck-ws-row-main">
              <span className="adeck-ws-name">{s.title ?? s.id}</span>
              <code className="adeck-ws-row-path" title={s.cwd ?? ''}>{s.cwd ?? ''}</code>
            </div>
            <div className="adeck-ws-row-side">
              <span className="adeck-chip">{s.turns ?? 0} {t('threads.turns')}</span>
              <Button variant="outline" size="sm" onClick={event => { event.stopPropagation(); onPick(s) }}>{t('dsh.pick')}</Button>
            </div>
          </div>
        ))}
        {(sessions ?? []).length === 0 && <div className="adeck-system-row">{t('dsh.empty')}</div>}
      </div>
    </Modal>
  )
}

export function InstallDialog({ catalog, busyId, log, onClose, onInstall, onUninstall, t }) {
  const [scope, setScope] = useState('local')
  return (
    <Modal open onClose={onClose} title={t('install.title')} description={t('install.subtitle')} closeLabel={t('dialog.cancel')}>
      <div className="adeck-git-row" style={{ marginBottom: 8 }}>
        <span className="adeck-hint">{t('install.scope')}</span>
        <label className="adeck-check"><input type="radio" name="install-scope" checked={scope === 'local'} onChange={() => setScope('local')} />{t('install.localScope')}</label>
        <label className="adeck-check"><input type="radio" name="install-scope" checked={scope === 'global'} onChange={() => setScope('global')} />{t('install.globalScope')}</label>
      </div>
      <div className="adeck-install-list">
        {(Array.isArray(catalog) ? catalog : []).map(a => (
          <div key={a.id} className="adeck-install-card">
            <div className="adeck-install-main">
              <span className="adeck-ws-name">{a.name}</span>
              <span className="adeck-hint">{a.desc}</span>
              <code className="adeck-ws-row-path">{a.pkg}</code>
            </div>
            <div className="adeck-ws-row-side">
              {a.experimental && <span className="adeck-chip" data-tone="warn">{t('install.experimental')}</span>}
              {a.localInstalled && <span className="adeck-chip">{t('install.local')}</span>}
              {a.systemInstalled && <span className="adeck-chip">{t('install.global')}</span>}
              <span className="adeck-chip" data-tone={a.available ? 'ok' : 'warn'}>{a.available ? t('install.ready') : t('install.missing')}</span>
              {(a.localInstalled || a.systemInstalled)
                ? <Button variant="outline" size="sm" disabled={busyId === a.id} onClick={() => onUninstall(a.id, a.localInstalled ? 'local' : 'global')}>{t('install.uninstall')}</Button>
                : a.manual
                  ? <a className="adeck-inline-link" href={a.home} target="_blank" rel="noreferrer">{t('install.official')}</a>
                  : <Button variant="primary" size="sm" disabled={busyId === a.id} onClick={() => onInstall(a.id, scope)}>{busyId === a.id ? t('install.busy') : t('install.install')}</Button>}
            </div>
          </div>
        ))}
      </div>
      {log !== null && log !== undefined && <pre className="adeck-pre adeck-install-log">{log}</pre>}
    </Modal>
  )
}

/** Mask likely secret values in config text (display-only). */
function maskSecrets(text) {
  return text.replace(/("(?:[^"]*(?:TOKEN|KEY|SECRET|PASSWORD|PASSWD|CREDENTIAL)[^"]*)"\s*:\s*)"((?:[^"\\]|\\.)*)"/gi, (m, k) => k + '"••••••••"')
    .replace(/^((?:[A-Z0-9_]*(?:TOKEN|KEY|SECRET|PASSWORD|PASSWD|CREDENTIAL)[A-Z0-9_]*)\s*=\s*)(.+)$/gim, (m, k) => k + '••••••••')
}

export function AgentConfigDialog({ agents, initialAgent, onClose, loadConfigs, readConfig, saveConfig, restoreConfig, copyPath, t }) {
  const [agentId, setAgentId] = useState(initialAgent ?? agents[0]?.id ?? 'claude')
  const [configs, setConfigs] = useState(null)
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  useEffect(() => {
    let alive = true
    setConfigs(null)
    setEditing(null)
    setError(null)
    void loadConfigs(agentId).then(result => { if (alive) setConfigs(result?.configs ?? []) })
    return () => { alive = false }
  }, [agentId, loadConfigs])
  const startEdit = async path => {
    setBusy(true)
    setError(null)
    const result = await readConfig(agentId, path)
    setBusy(false)
    if (result === null || result === undefined) setError(t('config.readFailed'))
    else setEditing({ path, content: maskSecrets(result.content), original: result.content, revealed: false })
  }
  const save = async () => {
    if (editing === null || busy || !editing.revealed) return
    if (/\.json$/.test(editing.path)) {
      try { JSON.parse(editing.content) } catch { setError(t('config.invalidJson')); return }
    }
    setBusy(true)
    setError(null)
    const result = await saveConfig(agentId, editing.path, editing.content)
    setBusy(false)
    if (result === null || result === undefined) setError(t('config.saveFailed'))
    else {
      setEditing({ ...editing, original: editing.content })
      void loadConfigs(agentId).then(result2 => setConfigs(result2?.configs ?? []))
    }
  }
  const restore = async () => {
    if (editing === null || busy) return
    setBusy(true)
    const result = await restoreConfig(agentId, editing.path)
    setBusy(false)
    if (result !== null && result !== undefined) {
      const fresh = await readConfig(agentId, editing.path)
      if (fresh !== null && fresh !== undefined) setEditing({ path: editing.path, content: editing.revealed ? fresh.content : maskSecrets(fresh.content), original: fresh.content, revealed: editing.revealed })
    }
  }
  return (
    <Modal open onClose={onClose} title={t('config.title')} description={t('config.subtitle')} closeLabel={t('dialog.cancel')}>
      <div className="adeck-field">
        <label>Agent</label>
        <Select label={t('agentconfig.agent')} value={agentId} onChange={setAgentId} options={agents.map(a => ({ value: a.id, label: a.name }))} />
      </div>
      <div className="adeck-ws-list" style={{ marginTop: 10 }}>
        {(configs ?? []).map(c => (
          <div key={c.path} className="adeck-ws-row" style={{ cursor: c.exists ? 'pointer' : 'default' }}
            onClick={() => { if (c.exists && !busy) void startEdit(c.path) }}>
            <div className="adeck-ws-row-main">
              <span className="adeck-ws-name">{c.label}</span>
              <code className="adeck-ws-row-path" title={c.path}>{c.path}</code>
            </div>
            <div className="adeck-ws-row-side">
              <span className="adeck-chip" data-tone={c.exists ? 'ok' : 'warn'}>{c.exists ? t('config.exists') : t('config.missing')}</span>
              <Button variant="ghost" size="sm" disabled={busy || !c.exists} onClick={event => { event.stopPropagation(); void startEdit(c.path) }}>{t('config.edit')}</Button>
              <Button variant="ghost" size="sm" onClick={event => { event.stopPropagation(); copyPath(c.path) }}>{t('config.copy')}</Button>
            </div>
          </div>
        ))}
        {configs !== null && configs.length === 0 && <div className="adeck-system-row">{t('config.none')}</div>}
      </div>
      {error !== null && <div className="adeck-error">{error}</div>}
      {editing !== null && (
        <div className="adeck-config-editor">
          <div className="adeck-ws-head">
            <span className="adeck-ws-title">{editing.path}</span>
            {editing.content !== editing.original && <span className="adeck-chip" data-tone="warn">{t('config.dirty')}</span>}
          </div>
          <textarea className="adeck-textarea adeck-config-textarea" rows={14} value={editing.content}
            onChange={event => setEditing({ ...editing, content: event.target.value })} />
          <div className="adeck-git-row">
            <Button variant="ghost" size="sm" onClick={() => setEditing({ ...editing, content: editing.revealed ? maskSecrets(editing.original) : editing.original, revealed: !editing.revealed })}>{editing.revealed ? t('config.hideSecrets') : t('config.showSecrets')}</Button>
            <Button variant="primary" size="sm" disabled={busy || !editing.revealed || editing.content === editing.original} title={editing.revealed ? undefined : t('config.revealToSave')} onClick={() => void save()}>{t('config.save')}</Button>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => void restore()}>{t('config.restore')}</Button>
            <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>{t('dialog.cancel')}</Button>
            <span className="adeck-hint">{t('config.backupHint')}</span>
          </div>
        </div>
      )}
    </Modal>
  )
}

export function CommandPalette({ threads, actions, onClose, onThread, t }) {
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const q = query.trim().toLowerCase()
  const items = [
    ...actions.filter(a => a.label.toLowerCase().includes(q)).map(a => ({ kind: 'action', id: a.id, label: a.label, run: a.run })),
    ...threads.filter(th => th.title.toLowerCase().includes(q)).slice(0, 8).map(th => ({ kind: 'thread', id: th.id, label: th.title, run: () => onThread(th.id) })),
  ]
  const active = items[Math.min(index, Math.max(items.length - 1, 0))]
  return (
    <Modal open onClose={onClose} title={t('palette.title')} closeLabel={t('dialog.cancel')}>
      <input className="adeck-input" autoFocus placeholder={t('palette.placeholder')} value={query}
        onChange={event => { setQuery(event.target.value); setIndex(0) }}
        onKeyDown={event => {
          if (event.key === 'ArrowDown') { event.preventDefault(); setIndex(i => Math.min(i + 1, items.length - 1)) }
          else if (event.key === 'ArrowUp') { event.preventDefault(); setIndex(i => Math.max(i - 1, 0)) }
          else if (event.key === 'Enter' && active !== undefined) { event.preventDefault(); active.run(); onClose() }
        }} />
      <div className="adeck-palette-list">
        {items.map((item, i) => (
          <button key={item.kind + item.id} className="adeck-palette-item" data-active={i === index}
            onMouseEnter={() => setIndex(i)} onClick={() => { item.run(); onClose() }}>
            <span className="adeck-chip">{item.kind === 'action' ? t('palette.action') : t('palette.thread')}</span>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label}</span>
          </button>
        ))}
        {items.length === 0 && <div className="adeck-system-row">{t('palette.empty')}</div>}
      </div>
    </Modal>
  )
}

export function SplitDiff({ lines, t }) {
  const marks = useWordMarks(lines)
  let oldNum = 0
  let newNum = 0
  const rows = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (line.kind === 'hunk') {
      const m = line.text.match(/@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/)
      if (m !== null) { oldNum = Number(m[1]); newNum = Number(m[2]) }
      rows.push({ hunk: line.text })
      i++
      continue
    }
    if (line.kind === 'del') {
      let dEnd = i
      while (dEnd < lines.length && lines[dEnd].kind === 'del') dEnd++
      let aEnd = dEnd
      while (aEnd < lines.length && lines[aEnd].kind === 'add') aEnd++
      const n = Math.max(dEnd - i, aEnd - dEnd)
      for (let p = 0; p < n; p++) {
        const dl = i + p < dEnd ? lines[i + p] : null
        const al = dEnd + p < aEnd ? lines[dEnd + p] : null
        rows.push({ old: dl, nw: al, oldNum: dl !== null ? oldNum++ : null, newNum: al !== null ? newNum++ : null, mo: marks.get(i + p), mn: marks.get(dEnd + p) })
      }
      i = aEnd
      continue
    }
    if (line.kind === 'add') { rows.push({ old: null, nw: line, oldNum: null, newNum: newNum++, mn: marks.get(i) }); i++; continue }
    rows.push({ old: line, nw: line, oldNum: oldNum++, newNum: newNum++, ctx: true })
    i++
  }
  const cell = (line, num, marksArr, side) => {
    if (line === null || line === undefined) return <div className="adeck-diff-line" data-kind="empty"><span className="adeck-diff-num" /><span className="adeck-diff-text" /></div>
    return (
      <div className="adeck-diff-line" data-kind={line.kind}>
        <span className="adeck-diff-num">{num ?? ''}</span>
        <span className="adeck-diff-text">
          {marksArr !== undefined
            ? <>{line.text[0]}{marksArr.map((tok, ti) => <span key={ti} className={tok.mark ? (side === 'old' ? 'adeck-word-del' : 'adeck-word-add') : undefined}>{tok.text}</span>)}</>
            : line.text}
        </span>
      </div>
    )
  }
  return (
    <div className="adeck-split">
      <div className="adeck-split-col">
        <div className="adeck-split-head">old</div>
        {rows.map((r, ri) => r.hunk !== undefined
          ? <div key={ri} className="adeck-diff-line" data-kind="hunk"><span className="adeck-diff-num" /><span className="adeck-diff-text">{r.hunk}</span></div>
          : <div key={ri}>{cell(r.old, r.oldNum, r.mo, 'old')}</div>)}
      </div>
      <div className="adeck-split-col">
        <div className="adeck-split-head">new</div>
        {rows.map((r, ri) => r.hunk !== undefined
          ? <div key={ri} className="adeck-diff-line" data-kind="hunk"><span className="adeck-diff-num" /><span className="adeck-diff-text">{r.hunk}</span></div>
          : <div key={ri}>{cell(r.nw, r.newNum, r.mn, 'new')}</div>)}
      </div>
    </div>
  )
}

export function TerminalPanel({ text, running, error, onWrite, onKill, onClear, t }) {
  const [input, setInput] = useState('')
  const preRef = useRef(null)
  useEffect(() => {
    const node = preRef.current
    if (node !== null) node.scrollTop = node.scrollHeight
  }, [text])
  return (
    <div className="adeck-term">
      <pre className="adeck-term-pre" ref={preRef}>{text === '' ? t('term.empty') : text}</pre>
      <form className="adeck-term-row" onSubmit={event => { event.preventDefault(); if (input.trim() !== '') { onWrite(input); setInput('') } }}>
        <input className="adeck-input adeck-term-input" autoFocus placeholder={t('term.placeholder')} value={input} onChange={event => setInput(event.target.value)} />
        <Button variant="primary" size="sm" type="submit">{t('term.run')}</Button>
      </form>
      <div className="adeck-git-row">
        <Button variant="ghost" size="sm" onClick={onClear}>{t('term.clear')}</Button>
        <Button variant="outline" size="sm" onClick={onKill}>{t('term.kill')}</Button>
        {error === true ? <span className="adeck-chip" data-tone="warn">{t('term.error')}</span> : <span className="adeck-hint">{running ? 'running' : 'idle'}</span>}
      </div>
    </div>
  )
}

export function BranchBar({ branch, onSwitch, t }) {
  const [sel, setSel] = useState('')
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  if (branch === null || branch === undefined || branch.current === null) return null
  const current = sel === '' ? branch.current : sel
  return (
    <div className="adeck-branch-bar">
      <span className="adeck-chip" title={t('branch.label')}>{branch.current}</span>
      {!creating && (
        <>
          <Select size="sm" width={130} label={t('branch.label')} value={current} onChange={setSel} options={(branch.branches ?? []).map(b => ({ value: b, label: b }))} />
          <Button variant="outline" size="sm" disabled={current === branch.current} onClick={() => onSwitch(current, false)}>{t('branch.switch')}</Button>
        </>
      )}
      {creating && (
        <>
          <input className="adeck-input" style={{ width: 130 }} placeholder={t('branch.create')} value={name} onChange={event => setName(event.target.value)} />
          <Button variant="primary" size="sm" disabled={name.trim() === ''} onClick={() => { onSwitch(name.trim(), true); setCreating(false); setName('') }}>{t('branch.create')}</Button>
        </>
      )}
      <Button variant="ghost" size="sm" onClick={() => setCreating(!creating)}>{creating ? t('dialog.cancel') : t('branch.create')}</Button>
    </div>
  )
}

export function RemoteDialog({ connections, onClose, onAdd, onRemove, onExec, onBrowse, t }) {
  const [form, setForm] = useState({ name: '', host: '', port: '22', user: '', keyPath: '' })
  const [sel, setSel] = useState('')
  const [cmd, setCmd] = useState('')
  const [out, setOut] = useState(null)
  const valid = form.name !== '' && form.host !== ''
  return (
    <Modal open onClose={onClose} title={t('remote.title')} description={t('remote.subtitle')} closeLabel={t('dialog.cancel')}>
      <div className="adeck-ws-list">
        {(connections ?? []).map(c => (
          <div key={c.id} className="adeck-ws-row">
            <div className="adeck-ws-row-main">
              <span className="adeck-ws-name">{c.name}</span>
              <code className="adeck-ws-row-path">{c.user}@{c.host}:{c.port}</code>
            </div>
            <div className="adeck-ws-row-side">
              <Button variant="ghost" size="sm" onClick={() => setSel(c.id)}>{t('remote.use')}</Button>
              <Button variant="outline" size="sm" onClick={() => onRemove(c.id)}>{t('remote.remove')}</Button>
            </div>
          </div>
        ))}
        {(connections ?? []).length === 0 && <div className="adeck-system-row">{t('remote.empty')}</div>}
      </div>
      <div className="adeck-git-row">
        <input className="adeck-input" placeholder={t('remote.name')} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        <input className="adeck-input" placeholder={t('remote.host')} value={form.host} onChange={e => setForm({ ...form, host: e.target.value })} />
        <input className="adeck-input" placeholder="22" value={form.port} onChange={e => setForm({ ...form, port: e.target.value })} />
      </div>
      <div className="adeck-git-row">
        <input className="adeck-input" placeholder={t('remote.user')} value={form.user} onChange={e => setForm({ ...form, user: e.target.value })} />
        <input className="adeck-input" placeholder={t('remote.keyPath')} value={form.keyPath} onChange={e => setForm({ ...form, keyPath: e.target.value })} />
        <Button variant="primary" size="sm" disabled={!valid} onClick={async () => { await onAdd({ ...form, port: Number(form.port) || 22 }); setForm({ name: '', host: '', port: '22', user: '', keyPath: '' }) }}>{t('remote.add')}</Button>
      </div>
      {sel !== '' && (
        <>
          <div className="adeck-term-row">
            <input className="adeck-input adeck-term-input" placeholder={t('remote.command')} value={cmd} onChange={e => setCmd(e.target.value)} />
            <Button variant="primary" size="sm" disabled={cmd === ''} onClick={async () => setOut(await onExec(sel, cmd))}>{t('remote.run')}</Button>
            <Button variant="outline" size="sm" onClick={async () => setOut((await onBrowse(sel, '.')).join('\n'))}>{t('remote.browse')}</Button>
          </div>
          {out !== null && <pre className="adeck-pre adeck-install-log">{String(out).slice(0, 3000)}</pre>}
        </>
      )}
    </Modal>
  )
}

export function IssuesDialog({ servers, onClose, onTools, onCall, onSeed, t }) {
  const [server, setServer] = useState('')
  const [tools, setTools] = useState([])
  const [tool, setTool] = useState('')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const configured = (servers ?? []).filter(s => s.configured === true)
  useEffect(() => {
    if (server === '') return
    let alive = true
    void onTools(server).then(list => { if (alive) { setTools(list); setTool(list[0]?.name ?? '') } })
    return () => { alive = false }
  }, [server, onTools])
  const textOf = r => (r?.content ?? []).map(c => c.text ?? '').join('\n')
  return (
    <Modal open onClose={onClose} title={t('issues.title')} description={t('issues.subtitle')} closeLabel={t('dialog.cancel')}>
      <div className="adeck-field">
        <label>{t('issues.server')}</label>
        <Select label={t('issues.server')} value={server} onChange={setServer} options={[{ value: '', label: t('issues.pick') }, ...configured.map(s => ({ value: s.name, label: s.name }))]} />
      </div>
      {configured.length === 0 && <div className="adeck-system-row">{t('issues.none')}</div>}
      {server !== '' && (
        <>
          <div className="adeck-field">
            <label>{t('issues.tool')}</label>
            <Select label={t('issues.tool')} value={tool} onChange={setTool} options={tools.map(x => ({ value: x.name, label: x.name }))} />
          </div>
          <div className="adeck-term-row">
            <input className="adeck-input adeck-term-input" placeholder={t('issues.query')} value={query} onChange={event => setQuery(event.target.value)} />
            <Button variant="primary" size="sm" disabled={tool === ''} onClick={async () => setResults(await onCall(server, tool, { query }))}>{t('issues.fetch')}</Button>
          </div>
          {results !== null && (
            <>
              <pre className="adeck-pre adeck-install-log">{textOf(results).slice(0, 1500)}</pre>
              <Button variant="outline" size="sm" onClick={() => onSeed(server + ' / ' + tool + '\n' + textOf(results).slice(0, 1200))}>{t('issues.seed')}</Button>
            </>
          )}
        </>
      )}
    </Modal>
  )
}

export function CredentialsDialog({ onClose, onDescribe, onResolve, onSet, onUnset, t }) {
  const [ref, setRef] = useState('')
  const [value, setValue] = useState('')
  const [info, setInfo] = useState(null)
  const valid = /^[\w.-]{1,80}$/.test(ref)
  return (
    <Modal open onClose={onClose} title={t('cred.title')} description={t('cred.subtitle')} closeLabel={t('dialog.cancel')}>
      <div className="adeck-field">
        <label>{t('cred.ref')}</label>
        <input className="adeck-input" placeholder="ANTHROPIC_API_KEY" value={ref} onChange={event => { setRef(event.target.value); setInfo(null) }} />
      </div>
      <div className="adeck-field">
        <label>{t('cred.value')}</label>
        <input className="adeck-input" type="password" value={value} onChange={event => setValue(event.target.value)} />
      </div>
      <div className="adeck-git-row">
        <Button variant="primary" size="sm" disabled={!valid || value === ''} onClick={() => void onSet(ref, value)}>{t('cred.set')}</Button>
        <Button variant="outline" size="sm" disabled={!valid} onClick={() => void onUnset(ref)}>{t('cred.unset')}</Button>
        <Button variant="ghost" size="sm" disabled={!valid} onClick={async () => setInfo({ describe: await onDescribe(ref), resolve: await onResolve(ref) })}>{t('cred.inspect')}</Button>
      </div>
      {info !== null && <pre className="adeck-pre adeck-install-log">{JSON.stringify(info, null, 1)}</pre>}
    </Modal>
  )
}

export function McpDialog({ servers, onClose, onRestart, onProbe, t }) {
  const [probeResult, setProbeResult] = useState(null)
  return (
    <Modal open onClose={onClose} title={t('mcp.title')} description={t('mcp.subtitle')} closeLabel={t('dialog.cancel')}>
      <div className="adeck-ws-list">
        {(servers ?? []).map(s => (
          <div key={s.name} className="adeck-ws-row">
            <div className="adeck-ws-row-main">
              <span className="adeck-ws-name">{s.name}</span>
              <code className="adeck-ws-row-path">{s.configured ? t('mcp.configured') : t('mcp.runtime')}</code>
            </div>
            <div className="adeck-ws-row-side">
              <span className="adeck-chip" data-tone={s.status?.state === 'connected' ? 'ok' : 'warn'}>{s.status?.state ?? 'unknown'}</span>
              <Button variant="ghost" size="sm" onClick={async () => setProbeResult(await onProbe(s.name))}>{t('mcp.probe')}</Button>
              <Button variant="outline" size="sm" onClick={() => onRestart(s.name)}>{t('mcp.restart')}</Button>
            </div>
          </div>
        ))}
        {(servers ?? []).length === 0 && <div className="adeck-system-row">{t('mcp.empty')}</div>}
      </div>
      {probeResult !== null && <pre className="adeck-pre adeck-install-log">{JSON.stringify(probeResult, null, 1).slice(0, 1200)}</pre>}
    </Modal>
  )
}

export function KeybindingsDialog({ keymap, defaults, onRebind, onReset, onClose, t }) {
  const [capturing, setCapturing] = useState(null)
  useEffect(() => {
    if (capturing === null) return
    const onKey = event => {
      event.preventDefault()
      event.stopPropagation()
      if (event.key === 'Escape') { setCapturing(null); return }
      const mods = []
      if (event.metaKey) mods.push('Cmd')
      if (event.ctrlKey) mods.push('Ctrl')
      if (event.altKey) mods.push('Alt')
      if (event.shiftKey) mods.push('Shift')
      const key = event.key.length === 1 ? event.key.toUpperCase() : event.key
      onRebind(capturing, [...mods, key].join('+'))
      setCapturing(null)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [capturing, onRebind])
  const ids = ['palette', 'newThread', 'toggleRight', 'toggleLeft', 'term', 'archiveThread', 'deleteThread']
  return (
    <Modal open onClose={onClose} title={t('keys.title')} description={t('keys.subtitle')} closeLabel={t('dialog.cancel')}
      footer={<Button variant="ghost" size="sm" onClick={onReset}>{t('keys.reset')}</Button>}>
      {ids.map(id => (
        <div key={id} className="adeck-keys-row">
          <span>{t('keys.' + id)}</span>
          <Button variant="outline" size="sm" className="adeck-keys-combo" onClick={() => setCapturing(id)}>
            {capturing === id ? t('keys.press') : (keymap[id] ?? defaults[id])}
          </Button>
        </div>
      ))}
    </Modal>
  )
}

export function ChangesPanel({ thread, diff, loading, pr, onRefresh, onCommit, onPush, onPr, onRange, onRollback, busy, t, view, onView, branch, onBranch }) {
  const [confirmRollback, setConfirmRollback] = useState(false)
  const [file, setFile] = useState(null)
  const [message, setMessage] = useState('')
  const [prOpen, setPrOpen] = useState(false)
  const [prTitle, setPrTitle] = useState(thread.title)
  const [prBody, setPrBody] = useState('')
  const [prBase, setPrBase] = useState('')
  const [prDraft, setPrDraft] = useState(false)
  const files = useMemo(() => diff !== undefined ? splitPatch(diff.patch) : [], [diff])
  const selected = files.find(f => f.path === file) ?? files[0] ?? null
  const untracked = diff?.untracked ?? []
  const total = (diff?.files.length ?? 0) + untracked.length
  return (
    <div className="adeck-right-body">
      <div className="adeck-panel-head">
        <span className="adeck-section-title">{t('diff.title')}{total > 0 && <span className="adeck-count">{total}</span>}</span>
        {(diff?.turns ?? []).length > 0 && (
          <Select size="sm" width={110} style={{ flex: 'none' }} label={t('diff.rangeWhole')}
            value={diff?.range ? String(diff.range.to) : ''}
            onChange={v => onRange(v === '' ? null : { to: Number(v), from: Number(v) > 1 ? Number(v) - 1 : null })}
            options={[{ value: '', label: t('diff.rangeWhole') }, ...diff.turns.map(turn => ({ value: String(turn), label: t('diff.rangeTurn') + ' ' + turn }))]} />
        )}
        {diff?.range != null && (
          <Button variant="outline" size="sm" onClick={() => setConfirmRollback(true)}>{t('rollback.button')}</Button>
        )}
        <Button variant="ghost" size="sm" onClick={onRefresh} disabled={loading}>{t('diff.refresh')}</Button>
        <Button variant="ghost" size="sm" onClick={() => onView(view === 'split' ? 'unified' : 'split')}>{view === 'split' ? t('diff.unified') : t('diff.split')}</Button>
        <BranchBar branch={branch} onSwitch={onBranch} t={t} />
      </div>
      <Modal open={confirmRollback} onClose={() => setConfirmRollback(false)} title={t('rollback.title')} tone="warning" closeLabel={t('dialog.cancel')}
        footer={<>
          <Button variant="ghost" size="sm" onClick={() => setConfirmRollback(false)}>{t('dialog.cancel')}</Button>
          <Button variant="primary" size="sm" onClick={() => { setConfirmRollback(false); onRollback(diff.range.to) }}>{t('rollback.confirm')}</Button>
        </>}>
        {t('rollback.body')}
      </Modal>
      {loading && <div className="adeck-system-row">{t('diff.loading')}</div>}
      {!loading && diff === undefined && <div className="adeck-system-row">{t('diff.notLoaded')}</div>}
      {!loading && diff?.notGit === true && <div className="adeck-system-row" style={{ padding: '10px 4px' }}>{t('diff.notGit')}</div>}
      {!loading && diff !== undefined && total === 0 && diff.notGit !== true && (
        <div className="adeck-system-row" style={{ flexDirection: 'column', alignItems: 'center', gap: 8, padding: '18px 0' }}>
          <svg width="40" height="32" viewBox="0 0 40 32" fill="none" stroke="var(--dsw-alias-label-tertiary)" strokeWidth="1.5" aria-hidden="true">
            <path d="M10 6 v14 M10 20 a6 6 0 0 0 6 6 h8" strokeLinecap="round" />
            <circle cx="10" cy="5" r="3" /><circle cx="28" cy="26" r="3" />
            <path d="M24 10 h8 M28 6 v8" strokeLinecap="round" opacity="0.6" />
          </svg>
          {t('diff.empty')}
        </div>
      )}
      {diff !== undefined && diff.files.map(entry => (
        <div key={entry.path} className="adeck-file-row" data-active={selected?.path === entry.path} onClick={() => setFile(entry.path)}>
          <FileTypeIcon path={entry.path} size={14} />
          <span className="adeck-file-path">{entry.path}</span>
          <span className="adeck-file-stat">
            {entry.additions !== null && <span className="adeck-add">+{entry.additions} </span>}
            {entry.deletions !== null && <span className="adeck-del">-{entry.deletions}</span>}
          </span>
        </div>
      ))}
      {untracked.map(entry => (
        <div key={'u' + entry.path} className="adeck-file-row">
          <FileTypeIcon path={entry.path} size={14} />
          <span className="adeck-file-path">{entry.path}</span>
          <span className="adeck-chip" data-tone="warn">{t('diff.untracked')}</span>
        </div>
      ))}
      {selected !== null && (
        <>
          <div className="adeck-diffview-head" style={{ position: 'static', borderRadius: 'var(--dsw-radius-sm)' }}>
            <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{selected.path}</span>
            <CopyMsg text={selected.path} t={t} />
          </div>
          {view === 'split' ? <SplitDiff lines={selected.lines} t={t} /> : <DiffLines lines={selected.lines} t={t} />}
        </>
      )}
      {diff?.truncated && <div className="adeck-system-row">{t('diff.truncated')}</div>}
      {pr != null && (
        <div className="adeck-pr-card">
          <span>{t('git.prExists')} · {pr.state}</span>
          <a className="adeck-pr-link" href={pr.url} target="_blank" rel="noreferrer">{pr.title}</a>
        </div>
      )}
      {!diff?.notGit && (<div className="adeck-git-actions">
        <input className="adeck-input" placeholder={t('git.commitPlaceholder')} value={message} onChange={event => setMessage(event.target.value)} />
        <div className="adeck-git-row">
          <Button variant="outline" size="sm" disabled={busy.commit} onClick={async () => { const r = await onCommit(message); if (r?.ok) setMessage('') }}>{t('git.commit')}</Button>
          <Button variant="outline" size="sm" disabled={busy.push} onClick={onPush}>{t('git.push')}</Button>
        </div>
        {!prOpen
          ? <Button variant="ghost" size="sm" onClick={() => setPrOpen(true)}>{t('git.pr')}</Button>
          : (
            <>
              <input className="adeck-input" placeholder={t('git.prTitle')} value={prTitle} onChange={event => setPrTitle(event.target.value)} />
              <textarea className="adeck-textarea" placeholder={t('git.prBody')} value={prBody} onChange={event => setPrBody(event.target.value)} />
              <div className="adeck-git-row">
                <input className="adeck-input" placeholder={t('git.prBase')} value={prBase} onChange={event => setPrBase(event.target.value)} />
                <label className="adeck-check" style={{ flex: 'none' }}><input type="checkbox" checked={prDraft} onChange={event => setPrDraft(event.target.checked)} />{t('git.prDraft')}</label>
              </div>
              <div className="adeck-git-row">
                <Button variant="primary" size="sm" disabled={busy.pr} onClick={async () => { const r = await onPr({ title: prTitle, body: prBody, base: prBase || undefined, draft: prDraft }); if (r) setPrOpen(false) }}>{t('git.prCreate')}</Button>
                <Button variant="ghost" size="sm" onClick={() => setPrOpen(false)}>{t('common.close')}</Button>
              </div>
            </>
          )}
      </div>)}
    </div>
  )
}

/** Right panel: facts and lifecycle. */
export function InfoPanel({ thread, agents, onPolicy, onArchive, onUnarchive, onRemove, onHandoff, t }) {
  const rows = [
    [t('info.agent'), (thread.agentInfo?.name ?? thread.agentId) + (thread.agentInfo?.version ? ' ' + thread.agentInfo.version : ''), true],
    [t('info.repo'), thread.repoPath, false],
    [t('info.mode'), thread.currentModeId ?? thread.mode ?? '—', false],
    [t('info.model'), thread.currentModel ?? '—', false],
    [t('info.branch'), thread.worktree?.branch ?? '—', false],
    [t('info.worktree'), thread.worktree?.path ?? t('info.none'), false],
    [t('info.base'), thread.worktree?.base ?? t('info.none'), false],
    [t('info.session'), thread.remoteSessionId ?? t('info.none'), false],
    [t('info.created'), new Date(thread.createdAt).toLocaleString(), true],
    [t('info.turns'), String(thread.turnCount), true],
    [t('info.stopReason'), thread.lastStopReason ?? t('info.none'), true],
  ]
  return (
    <div className="adeck-right-body">
      <dl className="adeck-info-grid">
        {rows.map(([key, value, plain]) => (
          <FragmentRow key={key} label={key} value={value} plain={plain} />
        ))}
      </dl>
      {thread.lastError !== null && <div className="adeck-error-row">{t('info.lastError')}: {thread.lastError}</div>}
      <div className="adeck-field">
        <label>{t('policy.label')}</label>
        <span className="adeck-seg">
          {['ask', 'allow', 'reject'].map(policy => (
            <button key={policy} data-active={thread.policy === policy} onClick={() => onPolicy(policy)}>{t('policy.' + policy)}</button>
          ))}
        </span>
      </div>
      <div className="adeck-git-actions">
        <Button variant="outline" size="sm" onClick={onHandoff}>{t('thread.handoff')}</Button>
        {thread.status === 'archived'
          ? <Button variant="ghost" size="sm" onClick={onUnarchive}>{t('thread.unarchive')}</Button>
          : <Button variant="ghost" size="sm" onClick={onArchive}>{t('thread.archive')}</Button>}
        <Button variant="outline" size="sm" onClick={onRemove}>{t('thread.remove')}</Button>
      </div>
    </div>
  )
}

function FragmentRow({ label, value, plain }) {
  return (<><dt>{label}</dt><dd className={plain ? 'adeck-plain' : undefined}>{value}</dd></>)
}

/** New-thread dialog on the native modal. */
export function NewThreadDialog({ repos, agents, threads, initialRepo, initialTask, onClose, onCreate, onAddRepo, loadBranches, loadRepos, t }) {
  const [liveRepos, setLiveRepos] = useState(repos)
  useEffect(() => {
    let alive = true
    const attempt = async tries => {
      for (let i = 0; i < tries && alive; i++) {
        try {
          const r = await fetch('/agent-deck/api/repos')
          const body = r.ok ? await r.json() : null
          if (body !== null && Array.isArray(body.registered) && body.registered.length > 0) { setLiveRepos(body); return }
        } catch { /* host not ready yet */ }
        await new Promise(res => setTimeout(res, 1500))
      }
    }
    void attempt(6)
    return () => { alive = false }
  }, [])
  const initialRepoPath = typeof initialRepo === 'string' ? initialRepo : (initialRepo?.path ?? '')
  const [repoPath, setRepoPath] = useState(initialRepoPath !== '' ? initialRepoPath : (repos.registered[0]?.path ?? ''))
  const [newRepo, setNewRepo] = useState('')
  useEffect(() => {
    if (repoPath === '' && repoList[0] !== undefined) setRepoPath(repoList[0].path)
  }, [liveRepos, repoPath, threads])
  const [agentId, setAgentId] = useState(agents.find(a => a.available)?.id ?? agents[0]?.id ?? '')
  const [task, setTask] = useState(initialTask ?? '')
  const [title, setTitle] = useState('')
  const [worktree, setWorktree] = useState(true)
  const snapRepos = (typeof window !== 'undefined' && window.__adeck !== undefined) ? window.__adeck.getSnapshot() : null
  const effThreads = (threads ?? []).length > 0 ? threads : (snapRepos?.threads ?? [])
  const derivedRepos = []
  for (const th of effThreads) {
    if (typeof th.repoPath === 'string' && th.repoPath !== '' && !derivedRepos.some(r => r.path === th.repoPath)) {
      derivedRepos.push({ path: th.repoPath, name: th.repoPath.split('/').filter(Boolean).pop() ?? th.repoPath, isGit: th.isGit })
    }
  }
  const repoList = (liveRepos?.registered ?? []).length > 0 ? liveRepos.registered
    : ((snapRepos?.repos?.registered ?? []).length > 0 ? snapRepos.repos.registered : derivedRepos)
  const effectiveRepo = (typeof repoPath === 'string' && repoPath !== '') ? repoPath : (repoList[0]?.path ?? '')
  const selectedRepo = repoList.find(r => r.path === effectiveRepo)
  const nonGit = selectedRepo?.isGit === false
  const dataLens = repoList.length + '/' + (threads ?? []).length + '/' + (liveRepos?.registered ?? []).length + '/' + (snapRepos?.repos?.registered ?? []).length + '/' + (snapRepos?.threads ?? []).length
  const [base, setBase] = useState('')
  const [branches, setBranches] = useState(null)
  const [policy, setPolicy] = useState('ask')
  const [mode, setMode] = useState('')
  const [error, setError] = useState(null)
  const [creating, setCreating] = useState(false)
  const agentModes = agents.find(a => a.id === agentId)?.modes ?? (threads ?? []).find(th => th.agentId === agentId && th.modes != null)?.modes ?? null
  useEffect(() => { setBase('') }, [effectiveRepo])
  useEffect(() => { setMode('') }, [agentId])
  useEffect(() => {
    if (effectiveRepo === '' || !worktree) { setBranches(null); return }
    let alive = true
    loadBranches(effectiveRepo).then(result => { if (alive && result.ok) setBranches(result.body) })
    return () => { alive = false }
  }, [effectiveRepo, worktree])
  const submit = async () => {
    if (effectiveRepo === '') { setError(t('dialog.repoRequired')); return }
    if (task.trim() === '') { setError(t('dialog.taskRequired')); return }
    setCreating(true)
    try {
      const body = await onCreate({ repoPath: effectiveRepo, agentId, task, title: title || undefined, worktree: worktree && !nonGit, base: base || undefined, policy, mode: mode || undefined })
      if (body === null) setError(t('toast.failed'))
    } finally { setCreating(false) }
  }
  return (
    <Modal open onClose={onClose} title={t('dialog.title')} closeLabel={t('common.close')}
      footer={
        <div className="adeck-dialog-actions">
          <Button variant="ghost" onClick={onClose}>{t('dialog.cancel')}</Button>
          <Button variant="primary" disabled={creating} onClick={submit}>{t('dialog.create')}</Button>
        </div>
      }>
      <div className="adeck-dialog-body">
        <div className="adeck-field">
          <label>{t('dialog.repo')}</label>
          <Select label={t('dialog.repo')} value={effectiveRepo} onChange={setRepoPath}
            options={[{ value: '', label: t('dialog.repoPick') }, ...repoList.map(r => ({ value: r.path, label: r.name + ' · ' + r.path })), ...(liveRepos?.suggestions ?? []).map(p => ({ value: p, label: p }))]} />
          <div className="adeck-git-row" style={{ marginTop: 2 }}>
            <input className="adeck-input" placeholder={t('repos.placeholder')} value={newRepo} onChange={event => setNewRepo(event.target.value)} />
            <Button variant="outline" size="sm" style={{ flex: 'none' }} onClick={async () => {
              if (newRepo.trim() === '') return
              const added = await onAddRepo(newRepo.trim())
              if (added !== null) { setRepoPath(added.path); setNewRepo('') }
            }}>{t('repos.add')}</Button>
          </div>
        </div>
        <div className="adeck-field">
          <label>{t('dialog.agent')}</label>
          <div className="adeck-agent-pick">
            {agents.map(agent => (
              <button key={agent.id} className="adeck-agent-option" data-selected={agent.id === agentId} data-available={agent.available}
                disabled={!agent.available} onClick={() => setAgentId(agent.id)}>
                <AgentGlyph agent={agent.id} />
                {agent.name}
              </button>
            ))}
          </div>
        </div>
        <div className="adeck-field-row">
          <div className="adeck-field">
            <label>{t('dialog.titleLabel')}</label>
            <input className="adeck-input" value={title} onChange={event => setTitle(event.target.value)} />
          </div>
          <div className="adeck-field">
            <label>{t('dialog.policy')}</label>
            <Select label={t('dialog.policy')} value={policy} onChange={setPolicy} options={['ask', 'allow', 'reject'].map(p => ({ value: p, label: t('policy.' + p) }))} />
          </div>
          {agentModes !== null && (
            <div className="adeck-field">
              <label>{t('mode.label')}</label>
              <Select label={t('mode.label')} value={mode} onChange={setMode} options={[{ value: '', label: t('mode.default') }, ...agentModes.availableModes.map(m => ({ value: m.id, label: m.name }))]} />
            </div>
          )}
        </div>
        <div className="adeck-field">
          <label>{t('dialog.task')}</label>
          <textarea className="adeck-textarea" rows={5} placeholder={t('dialog.taskPlaceholder')} value={task} onChange={event => setTask(event.target.value)} />
        </div>
        <label className="adeck-check">
          <input type="checkbox" checked={worktree && !nonGit} disabled={nonGit} onChange={event => setWorktree(event.target.checked)} />
          {t('dialog.worktree')}{nonGit && <span className="adeck-hint">（{t('repos.nonGit')}）</span>}
        </label>
        {worktree && (
          <div className="adeck-field">
            <label>{t('dialog.base')}</label>
            <Select label={t('dialog.base')} value={base} onChange={setBase} options={[{ value: '', label: t('dialog.baseDefault') }, ...(branches?.local ?? []).map(b => ({ value: b, label: b }))]} />
          </div>
        )}
        {error !== null && <div className="adeck-error-row">{error}</div>}
      </div>
    </Modal>
  )
}

/** Handoff dialog. */
export function HandoffDialog({ thread, agents, onClose, onHandoff, t }) {
  const candidates = agents.filter(a => a.available && a.id !== thread.agentId)
  const [agentId, setAgentId] = useState(candidates[0]?.id ?? '')
  const [note, setNote] = useState('')
  return (
    <Modal open onClose={onClose} title={t('thread.handoff')} closeLabel={t('common.close')}
      footer={
        <div className="adeck-dialog-actions">
          <Button variant="ghost" onClick={onClose}>{t('dialog.cancel')}</Button>
          <Button variant="primary" disabled={agentId === ''} onClick={() => { onHandoff(agentId, note || undefined); onClose() }}>{t('thread.handoffStart')}</Button>
        </div>
      }>
      <div className="adeck-dialog-body">
        <div className="adeck-field">
          <label>{t('dialog.agent')}</label>
          <div className="adeck-agent-pick">
            {candidates.map(agent => (
              <button key={agent.id} className="adeck-agent-option" data-selected={agent.id === agentId} onClick={() => setAgentId(agent.id)}>
                <AgentGlyph agent={agent.id} />{agent.name}
              </button>
            ))}
          </div>
        </div>
        <div className="adeck-field">
          <label>{t('thread.handoffNote')}</label>
          <textarea className="adeck-textarea" rows={3} value={note} onChange={event => setNote(event.target.value)} />
        </div>
      </div>
    </Modal>
  )
}

/** Delete confirmation. */
export function ConfirmDeleteDialog({ thread, diff, onClose, onConfirm, onArchive, t }) {
  const [removeWorktree, setRemoveWorktree] = useState(false)
  return (
    <Modal open onClose={onClose} title={t('thread.remove')} closeLabel={t('common.close')} tone="warning" description={thread.title}
      footer={
        <div className="adeck-dialog-actions">
          <Button variant="ghost" onClick={onClose}>{t('dialog.cancel')}</Button>
          <Button variant="ghost" onClick={() => { onArchive(); onClose() }}>{t('thread.archiveInstead')}</Button>
          <Button variant="outline" data-danger="true" disabled={thread.status === 'running' || thread.status === 'starting'} onClick={() => { onConfirm(!removeWorktree); onClose() }}>{t('thread.remove')}</Button>
        </div>
      }>
      {(thread.status === 'running' || thread.status === 'starting') && <div className="adeck-error-row">{t('delete.runningWarning')}</div>}
      {((diff?.files?.length ?? 0) + (diff?.untracked?.length ?? 0)) > 0 && <div className="adeck-error-row">{t('delete.dirtyWarning').replace('{n}', String((diff?.files?.length ?? 0) + (diff?.untracked?.length ?? 0)))}</div>}
      {thread.worktree !== null && (
        <label className="adeck-check">
          <input type="checkbox" checked={removeWorktree} onChange={event => setRemoveWorktree(event.target.checked)} />
          {t('thread.removeWorktree')}
        </label>
      )}
    </Modal>
  )
}

/** Transient toast. */
export function Toast({ toast }) {
  return <div className="adeck-toast" data-tone={toast.tone}>{toast.text}</div>
}

export function ToastStack({ toasts, onDismiss, onSnooze, t }) {
  useEffect(() => {
    if ((toasts ?? []).length === 0) return
    const timer = setTimeout(() => { for (const x of toasts) { if (x.tone !== 'error') onDismiss(x.id) } }, 5000)
    return () => clearTimeout(timer)
  }, [toasts, onDismiss])
  if ((toasts ?? []).length === 0) return null
  return (
    <div className="adeck-toast-stack">
      {toasts.map(x => (
        <div key={x.id} className="adeck-toast" data-tone={x.tone}>
          <span>{x.text}</span>
          {x.action !== undefined && <button className="adeck-toast-action" onClick={() => { x.action.run(); onDismiss(x.id) }}>{x.action.label}</button>}
          <button className="adeck-toast-x" aria-label={t('toast.dismiss')} onClick={() => onDismiss(x.id)}>×</button>
        </div>
      ))}
      <button className="adeck-toast-snooze" onClick={() => onSnooze(10)}>{t('toast.snooze')}</button>
    </div>
  )
}

/** Empty page state with artwork and agent availability. */
export function EmptyState({ agents, onNewThread, onRefreshAgents, t }) {
  const anyAvailable = agents.some(a => a.available)
  return (
    <div className="adeck-empty">
      <svg className="adeck-empty-art" width="120" height="96" viewBox="0 0 128 100" fill="none" aria-hidden="true">
        <path d="M64 8 L104 28 L64 48 L24 28 Z" fill="var(--dsw-alias-brand-primary)" opacity="0.85" />
        <path d="M24 50 L64 70 L104 50" stroke="var(--dsw-alias-brand-primary)" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" opacity="0.5" />
        <path d="M24 72 L64 92 L104 72" stroke="var(--dsw-alias-brand-primary)" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" opacity="0.25" />
      </svg>
      <h2>{t('empty.title')}</h2>
      <p>{t('empty.body')}</p>
      <div className="adeck-empty-steps">
        <span className="adeck-chip">{t('empty.step1')}</span>
        <span className="adeck-chip">{t('empty.step2')}</span>
        <span className="adeck-chip">{t('empty.step3')}</span>
      </div>
      <div className="adeck-empty-agents">
        {agents.map(agent => (
          <span key={agent.id} className="adeck-empty-agent" data-available={agent.available}>
            <AgentGlyph agent={agent.id} size={20} />
            {agent.name}
            <span className="adeck-hint">{agent.available ? t('status.idle') : t('dialog.unavailable')}</span>
          </span>
        ))}
      </div>
      {!anyAvailable && <p className="adeck-error-row">{t('empty.noAgents')}</p>}
      <div className="adeck-git-row" style={{ flex: 'none' }}>
        <Button variant="primary" onClick={onNewThread}>{t('header.newThread')}</Button>
        <Button variant="ghost" onClick={onRefreshAgents}>{t('header.refreshAgents')}</Button>
      </div>
    </div>
  )
}
