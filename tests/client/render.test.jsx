/**
 * Client render tests: real store engine + ReactDOMServer render of the deck
 * page with seeded state. Catches JSX/runtime crashes before GUI install.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderToString } from 'react-dom/server'
import { createDeckStore } from '../../src/client/store.js'
import { DeckPage } from '../../src/client/DeckPage.jsx'
import { CommandPalette, Composer, ChangesPanel, NewThreadDialog, DiffLines, wordMarks, HandoffDialog, ConfirmDeleteDialog, InstallDialog, AgentConfigDialog, DshSessionsDialog, TerminalPanel, SplitDiff, BranchBar, KeybindingsDialog, CredentialsDialog, IssuesDialog, ToastStack } from '../../src/client/components.jsx'
import { Markdown } from '../../src/client/markdown.jsx'
import { en } from '../../src/client/locale.js'

const t = key => en[key] ?? key
const noop = () => {}
const asyncNull = async () => null

function harness() {
  const store = createDeckStore()
  const instance = store.create()
  const props = {
    useStore: selector => selector(instance.getSnapshot()),
    actions: instance.actions,
    t,
    openNewThread: noop, openHandoff: noop, openConfirmDelete: noop, closeDialog: noop,
    selectThread: noop, createThread: asyncNull, sendPrompt: asyncNull, cancel: noop,
    setPolicy: noop, decide: noop, archive: noop, unarchive: noop, remove: noop, handoff: noop,
    loadDiff: noop, commit: asyncNull, push: noop, openPr: asyncNull, refreshAgents: noop,
    addRepo: asyncNull, loadBranches: async () => ({ ok: false }), setComposer: noop, setRightTab: noop, toast: noop,
  }
  return { instance, props }
}

const thread = {
  id: 'th_1', title: 'Acceptance thread', repoPath: '/repo', agentId: 'claude', cwd: '/repo/wt',
  worktree: { path: '/repo/wt', branch: 'deck/th_1', base: 'HEAD', baseCommit: 'abc' },
  policy: 'ask', status: 'running', remoteSessionId: 'sess-1', agentInfo: { name: 'Claude', version: '2.1' },
  models: null, createdAt: 1700000000000, updatedAt: 1700000000000, lastError: null, lastStopReason: null, turnCount: 1,
}

test('empty state renders', () => {
  const { props } = harness()
  const html = renderToString(<DeckPage {...props} />)
  assert.ok(html.includes('adeck-page'))
  assert.ok(html.includes(en['empty.title']))
})

test('thread view renders timeline, approval, composer, changes panel', () => {
  const { instance, props } = harness()
  instance.actions.setSnapshot({
    threads: [thread],
    agents: [{ id: 'claude', name: 'Claude Code', kind: 'builtin', available: true, path: '/bin/claude', notes: null, error: null, disabled: false }],
    repos: { registered: [{ path: '/repo', name: 'repo', addedAt: 1 }], suggestions: [] },
    approvals: [{ id: 'ap_1', threadId: 'th_1', title: 'Edit greet.js', options: [{ optionId: 'o1', name: 'Allow once', kind: 'allow_once' }], createdAt: 1 }],
  })
  instance.actions.setEvents('th_1', [
    { seq: 1, ts: 1, type: 'user_prompt', text: 'change greeting', turn: 1 },
    { seq: 2, ts: 2, type: 'agent_chunk', text: 'Working on it', turn: 1, messageId: null },
    { seq: 3, ts: 3, type: 'thought_chunk', text: 'thinking', turn: 1, messageId: null },
    { seq: 4, ts: 4, type: 'tool_call', toolCallId: 'tc1', title: 'Edit greet.js', kind: 'edit', status: 'in_progress', locations: [{ path: '/repo/wt/greet.js' }], content: [], rawInput: null, turn: 1 },
    { seq: 5, ts: 5, type: 'plan', entries: [{ content: 'edit file', priority: 'high', status: 'in_progress' }], turn: 1 },
    { seq: 6, ts: 6, type: 'approval', approvalId: 'ap_1', title: 'Edit greet.js', options: [{ optionId: 'o1', name: 'Allow once', kind: 'allow_once' }], status: 'pending', turn: 1 },
  ])
  instance.actions.setDiff('th_1', {
    base: 'abc', mergeBase: 'abc',
    files: [{ path: 'greet.js', status: 'M', additions: 1, deletions: 1 }],
    patch: 'diff --git a/greet.js b/greet.js\n--- a/greet.js\n+++ b/greet.js\n@@ -1 +1 @@\n-Hello\n+Hi\n',
    truncated: false, untracked: [],
  })
  const html = renderToString(<DeckPage {...props} />)
  assert.ok(html.includes('Acceptance thread'))
  assert.ok(html.includes('change greeting'))
  assert.ok(html.includes('Working on it'))
  assert.ok(html.includes('Edit greet.js'))
  assert.ok(html.includes(en['approval.title']))
  assert.ok(html.includes('Allow once'))
  assert.ok(html.includes('greet.js'))
  assert.ok(html.includes('adeck-word-add'))
  assert.ok(html.includes('>Hi</span>'))
  assert.ok(html.includes(en['composer.placeholder']))
  assert.ok(html.includes(en['git.commit']))
})

test('dialogs render', () => {
  const { instance, props } = harness()
  instance.actions.setSnapshot({
    threads: [thread], agents: [{ id: 'claude', name: 'Claude Code', available: true }, { id: 'codex', name: 'Codex', available: true }],
    repos: { registered: [{ path: '/repo', name: 'repo' }], suggestions: [] }, approvals: [],
  })
  instance.actions.setDialog({ kind: 'new-thread' })
  let html = renderToString(<DeckPage {...props} />)
  assert.ok(html.includes(en['dialog.title']))
  assert.ok(html.includes(en['dialog.task']))
  instance.actions.setDialog({ kind: 'handoff' })
  html = renderToString(<DeckPage {...props} />)
  assert.ok(html.includes(en['thread.handoff']))
  instance.actions.setDialog({ kind: 'confirm-delete' })
  html = renderToString(<DeckPage {...props} />)
  assert.ok(html.includes(en['thread.remove']))
})

test('markdown: headings, fences, inline code, bold, links, lists', () => {
  const html = renderToString(<Markdown text={'# Title\n\nsome \`code\` and **bold** and [link](https://x.y)\n\n- a\n- b\n\n\`\`\`js\nlet x=1\n\`\`\`\n'} />)
  assert.ok(html.includes('<h1'))
  assert.ok(html.includes('adeck-codecard'))
  assert.ok(html.includes('adeck-inline'))
  assert.ok(html.includes('<strong>'))
  assert.ok(html.includes('href="https://x.y"'))
  assert.ok(html.includes('<ul>'))
  assert.ok(html.includes('adeck-tok-kw'))
  assert.ok(html.includes('>let</span>'))
  assert.ok(html.includes('adeck-tok-num'))
  assert.ok(html.includes('adeck-copy'))
})

test('new thread dialog preselects first registered repo', () => {
  const { props } = harness()
  const html = renderToString(<NewThreadDialog repos={{ registered: [{ path: '/x/demo', name: 'demo', isGit: true }], suggestions: [] }} agents={[{ id: 'claude', name: 'Claude Code', available: true }]} threads={[]} onClose={() => {}} onCreate={() => {}} onAddRepo={() => {}} loadBranches={async () => ({ ok: true, body: { branches: [] } })} t={props.t} />)
  assert.ok(html.includes('adeck-select-value') && html.includes('/x/demo'))
})

test('new thread dialog derives repos from threads when store empty', () => {
  const { props } = harness()
  const html = renderToString(<NewThreadDialog repos={{ registered: [], suggestions: [] }} agents={[{ id: 'claude', name: 'Claude Code', available: true }]} threads={[{ id: 't1', repoPath: '/x/demo', agentId: 'claude' }]} onClose={() => {}} onCreate={() => {}} onAddRepo={() => {}} loadBranches={async () => ({ ok: true, body: { branches: [] } })} t={props.t} />)
  assert.ok(html.includes('adeck-select-value') && html.includes('/x/demo'))
})

test('terminal panel renders input and controls', () => {
  const { props } = harness()
  const html = renderToString(<TerminalPanel text="$ ls\nREADME.md" running={true} onWrite={() => {}} onKill={() => {}} onClear={() => {}} t={props.t} />)
  assert.ok(html.includes('README.md'))
  assert.ok(html.includes('adeck-term-input'))
})

test('split diff renders two columns with word marks', () => {
  const { props } = harness()
  const lines = [
    { kind: 'hunk', text: '@@ -1,2 +1,2 @@' },
    { kind: 'ctx', text: ' line1' },
    { kind: 'del', text: '-old value' },
    { kind: 'add', text: '+new value' },
  ]
  const html = renderToString(<SplitDiff lines={lines} t={props.t} />)
  assert.ok(html.includes('adeck-split-col'))
  assert.ok(html.includes('adeck-word-del') || html.includes('adeck-word-add'))
})

test('branch bar renders current branch and switch', () => {
  const { props } = harness()
  const html = renderToString(<BranchBar branch={{ current: 'main', branches: ['main', 'dev'] }} onSwitch={() => {}} t={props.t} />)
  assert.ok(html.includes('main'))
  assert.ok(html.includes('aria-haspopup="listbox"'))
})

test('keybindings dialog lists actions and defaults', () => {
  const { props } = harness()
  const html = renderToString(<KeybindingsDialog keymap={{}} defaults={{ palette: 'Cmd+Shift+K', newThread: 'Cmd+Shift+N', toggleRight: 'Cmd+Shift+R', toggleLeft: 'Cmd+Shift+L', term: 'Cmd+Shift+T' }} onRebind={() => {}} onReset={() => {}} onClose={() => {}} t={props.t} />)
  assert.ok(html.includes('Cmd+Shift+K'))
})

test('credentials dialog renders key value controls', () => {
  const { props } = harness()
  const html = renderToString(<CredentialsDialog onClose={() => {}} onDescribe={async () => ({})} onResolve={async () => ({})} onSet={async () => {}} onUnset={async () => {}} t={props.t} />)
  assert.ok(html.includes('type="password"'))
})

test('issues dialog shows empty state without configured servers', () => {
  const { props } = harness()
  const html = renderToString(<IssuesDialog servers={[]} onClose={() => {}} onTools={async () => []} onCall={async () => ({})} onSeed={() => {}} t={props.t} />)
  assert.ok(html.includes(props.t('issues.none')))
})

test('toast stack renders snooze and dismiss', () => {
  const { props } = harness()
  const html = renderToString(<ToastStack toasts={[{ id: 1, text: 'hi', tone: 'ok' }]} onDismiss={() => {}} onSnooze={() => {}} t={props.t} />)
  assert.ok(html.includes('hi'))
  assert.ok(html.includes(props.t('toast.snooze')))
})

test('config editor masks secrets until revealed', async () => {
  const { props } = harness()
  const html = renderToString(<AgentConfigDialog agents={[{ id: 'claude', name: 'Claude' }]} initialAgent="claude" onClose={() => {}} loadConfigs={async () => ({ configs: [{ path: '/x/settings.json', label: 'settings.json', exists: true }] })} readConfig={async () => ({ content: '{"env":{"ANTHROPIC_AUTH_TOKEN":"secret-token","OTHER":"ok"}}' })} saveConfig={async () => ({ ok: true })} restoreConfig={async () => ({ ok: true })} copyPath={() => {}} t={props.t} />)
  assert.ok(!html.includes('secret-token'))
})

test('dsh sessions dialog renders list and search', () => {
  const { props } = harness()
  const html = renderToString(<DshSessionsDialog sessions={[{ id: 'session-x', title: 'DSH chat', cwd: '/w', turns: 3 }]} query="" onQuery={() => {}} onClose={() => {}} onPick={() => {}} t={props.t} />)
  assert.ok(html.includes('DSH chat'))
  assert.ok(html.includes('/w'))
})

test('handoff dialog renders target agents and note', () => {
  const { props } = harness()
  const html = renderToString(<HandoffDialog thread={thread} agents={[{ id: 'codex', name: 'Codex', available: true }]} onClose={() => {}} onHandoff={() => {}} t={props.t} />)
  assert.ok(html.includes('Codex'))
  assert.ok(html.includes('<textarea'))
})

test('delete dialog offers keep-worktree choice', () => {
  const { props } = harness()
  const html = renderToString(<ConfirmDeleteDialog thread={thread} onClose={() => {}} onConfirm={() => {}} t={props.t} />)
  assert.ok(html.includes('type="checkbox"'))
})

test('install dialog tolerates wrapped catalog payload', () => {
  const { props } = harness()
  const html = renderToString(<InstallDialog catalog={{ catalog: [{ id: 'x', name: 'X', pkg: 'x', desc: '', home: '', localInstalled: false, available: false }] }} busyId={null} log={null} onClose={() => {}} onInstall={() => {}} onUninstall={() => {}} t={props.t} />)
  assert.ok(html.includes('Install'))
})

test('install dialog lists catalog packages and actions', () => {
  const { props } = harness()
  const html = renderToString(<InstallDialog catalog={[{ id: 'opencode', name: 'OpenCode', pkg: 'opencode-ai', desc: 'd', home: 'h', localInstalled: false, available: false }]} busyId={null} log={null} onClose={() => {}} onInstall={() => {}} onUninstall={() => {}} t={props.t} />)
  assert.ok(html.includes('OpenCode'))
  assert.ok(html.includes('opencode-ai'))
  assert.ok(html.includes('Install'))
})

test('config dialog renders agent selector and editor surface', () => {
  const html = renderToString(<AgentConfigDialog agents={[{ id: 'claude', name: 'Claude Code' }]} initialAgent="claude" onClose={() => {}}
    loadConfigs={async () => ({ configs: [] })} readConfig={async () => ({ content: '{}' })} saveConfig={async () => ({ ok: true })}
    restoreConfig={async () => ({ ok: true })} copyPath={() => {}} t={harness().props.t} />)
  assert.ok(html.includes('Claude Code'))
  assert.ok(html.includes('adeck-select'))
})

test('archived thread disables composer and shows notice', () => {
  const { instance, props } = harness()
  instance.actions.setSnapshot({ threads: [{ ...thread, status: 'archived' }], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] })
  instance.actions.select('th_1')
  const html = renderToString(<DeckPage {...props} />)
  assert.ok(html.includes('disabled'))
})

test('empty deck shows onboarding empty state', () => {
  const { instance, props } = harness()
  instance.actions.setSnapshot({ threads: [], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] })
  const html = renderToString(<DeckPage {...props} />)
  assert.ok(html.includes(en['empty.title']))
})

test('panel resizers render as separators', () => {
  const { instance, props } = harness()
  instance.actions.setSnapshot({ threads: [thread], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] })
  instance.actions.select('th_1')
  const html = renderToString(<DeckPage {...props} />)
  assert.equal((html.match(/role="separator"/g) ?? []).length, 2)
})

test('word-level diff marks paired changes', () => {
  const { oldMarks, newMarks } = wordMarks('const a = 1', 'const a = 2')
  assert.ok(oldMarks.some(m => m.mark && m.text === '1'))
  assert.ok(newMarks.some(m => m.mark && m.text === '2'))
  assert.ok(!newMarks.some(m => m.mark && m.text === 'const'))
})

test('markdown images resolve through workspace file route', () => {
  const html = renderToString(<Markdown text={'![shot](swatch.png)'} resolveImage={(url) => '/agent-deck/api/fs/file?path=/repo/' + url} />)
  assert.ok(html.includes('<img'))
  assert.ok(html.includes('fs/file?path='))
  const http = renderToString(<Markdown text={'![x](https://x.y/a.png)'} resolveImage={(url) => url} />)
  assert.ok(http.includes('src="https://x.y/a.png"'))
})

test('diff viewer caps render and offers more', () => {
  const lines = Array.from({ length: 500 }, (_, i) => ({ kind: 'ctx', text: 'line ' + i }))
  const html = renderToString(<DiffLines lines={lines} t={(k) => k} />)
  assert.ok(html.includes('diff.more'))
  assert.ok(!html.includes('line 499'))
})

test('markdown: callouts, tasks, path links', () => {
  const html = renderToString(<Markdown text={'> **Warning**: careful\n\n- [x] done\n- [ ] todo\n\nsee `src/a.js` now'} onPathClick={() => {}} copyLabel="copy" />)
  assert.ok(html.includes('adeck-callout'))
  assert.ok(html.includes('data-tone="warn"'))
  assert.ok(html.includes('adeck-task'))
  assert.ok(html.includes('adeck-inline-link'))
})

test('markdown: blockquote, table, hr, ordered list', () => {
  const html = renderToString(<Markdown text={'> quoted\n\n| a | b |\n| - | - |\n| 1 | 2 |\n\n---\n\n1. first\n2. second\n'} />)
  assert.ok(html.includes('<blockquote>'))
  assert.ok(html.includes('<table>'))
  assert.ok(html.includes('<hr'))
  assert.ok(html.includes('<ol>'))
})

test('new thread dialog preselects from store snapshot', () => {
  const { instance, props } = harness()
  instance.actions.setSnapshot({ threads: [thread], agents: [], repos: { registered: [{ path: '/repo', name: 'repo', addedAt: 1 }], suggestions: [] }, approvals: [] })
  const html = renderToString(<NewThreadDialog repos={instance.getSnapshot().repos} agents={[]} threads={[thread]} onClose={() => {}} onCreate={() => {}} onAddRepo={() => {}} loadBranches={async () => []} t={props.t} />)
  assert.ok(html.includes('adeck-select-value') && html.includes('/repo'))
})

test('changes panel shows rollback button for turn range', () => {
  const { instance, props } = harness()
  instance.actions.setSnapshot({ threads: [thread], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] })
  instance.actions.setDiff('th_1', { base: 'x', mergeBase: 'x', files: [], patch: '', truncated: false, untracked: [], turns: [1], range: { from: null, to: 1 } })
  const html = renderToString(<ChangesPanel thread={thread} diff={instance.getSnapshot().diff.th_1} loading={false} pr={null} onRefresh={() => {}} onCommit={() => {}} onPush={() => {}} onPr={() => {}} onRange={() => {}} onRollback={() => {}} busy={{}} t={props.t} />)
  assert.ok(html.includes('回滚到此回合') || html.includes('Roll back to this turn'))
})

test('command palette lists actions and threads', () => {
  const { instance, props } = harness()
  instance.actions.setSnapshot({ threads: [thread], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] })
  const html = renderToString(<CommandPalette threads={[thread]} actions={[{ id: 'new', label: 'New thread', run: () => {} }]} onClose={() => {}} onThread={() => {}} t={props.t} />)
  assert.ok(html.includes('New thread'))
  assert.ok(html.includes('Acceptance thread'))
})

test('composer shows attachment chips', () => {
  const { instance, props } = harness()
  instance.actions.setSnapshot({ threads: [thread], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] })
  const html = renderToString(<Composer thread={thread} draft="hi" attachments={[{ name: 'shot.png', mimeType: 'image/png', data: 'x' }]} onSend={() => {}} onCancel={() => {}} onPolicy={{ draft: () => {}, set: () => {}, mode: () => {}, model: () => {} }} onAttach={() => {}} onRemoveAttach={() => {}} onMention={async () => ({ files: [] })} t={props.t} />)
  assert.ok(html.includes('shot.png'))
})

test('thread list groups by repository', () => {
  const { instance, props } = harness()
  instance.actions.setSnapshot({
    threads: [thread, { ...thread, id: 'th_2', repoPath: '/other/repo', title: 'other thread' }],
    agents: [], repos: { registered: [], suggestions: [] }, approvals: [],
  })
  const html = renderToString(<DeckPage {...props} />)
  assert.ok(html.includes('demo-repo') || html.includes('repo'))
  assert.ok(html.includes('other'))
  assert.ok(html.includes('adeck-repo-group'))
})

test('diff viewer renders line numbers', () => {
  const { instance, props } = harness()
  instance.actions.setSnapshot({ threads: [thread], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] })
  instance.actions.setDiff('th_1', {
    base: 'abc', mergeBase: 'abc',
    files: [{ path: 'greet.js', status: 'M', additions: 1, deletions: 0 }],
    patch: 'diff --git a/greet.js b/greet.js\n--- a/greet.js\n+++ b/greet.js\n@@ -0,0 +5 @@\n+added line\n',
    truncated: false, untracked: [],
  })
  const html = renderToString(<DeckPage {...props} />)
  assert.ok(html.includes('adeck-diff-num'))
  assert.ok(html.includes('>5</span>'))
  assert.ok(html.includes('>added</span>'))
  assert.ok(html.includes('>line</span>'))
})

test('endpoint error shows guidance hint', () => {
  const { instance, props } = harness()
  instance.actions.setSnapshot({ threads: [thread], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] })
  instance.actions.setEvents('th_1', [{ seq: 1, ts: 1, type: 'error', message: 'stream disconnected before completion: error sending request for url (http://x)' }])
  const html = renderToString(<DeckPage {...props} />)
  assert.ok(html.includes('model endpoint failed to connect'))
})

test('archived thread shows unarchive and notice', () => {
  const { instance, props } = harness()
  instance.actions.setSnapshot({ threads: [{ ...thread, status: 'archived' }], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] })
  const html = renderToString(<DeckPage {...props} />)
  assert.ok(html.includes(en['composer.archived']))
})
