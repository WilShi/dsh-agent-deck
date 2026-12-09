import { test } from 'node:test'
import assert from 'node:assert/strict'
import { foldTimeline, splitPatch } from '../../src/client/timeline.js'

test('timeline: folds chunks by turn and messageId, merges tool updates', () => {
  const events = [
    { seq: 1, type: 'user_prompt', text: 'do it', turn: 1 },
    { seq: 2, type: 'agent_chunk', text: 'Hel', turn: 1, messageId: 'm1' },
    { seq: 3, type: 'agent_chunk', text: 'lo', turn: 1, messageId: 'm1' },
    { seq: 4, type: 'agent_chunk', text: 'New message', turn: 1, messageId: 'm2' },
    { seq: 5, type: 'tool_call', toolCallId: 'tc1', title: 'Edit', kind: 'edit', status: 'pending', locations: [], content: [], turn: 1 },
    { seq: 6, type: 'tool_update', toolCallId: 'tc1', status: 'completed', content: [{ type: 'text', text: 'ok' }], title: null, kind: null, locations: null, rawOutput: null, turn: 1 },
    { seq: 7, type: 'approval', approvalId: 'ap1', title: 'Run', options: [{ optionId: 'o1', name: 'Allow', kind: 'allow_once' }], status: 'pending', turn: 1 },
    { seq: 8, type: 'approval_decided', approvalId: 'ap1', optionId: 'o1', outcome: 'selected' },
    { seq: 9, type: 'turn_end', stopReason: 'end_turn', turn: 1 },
  ]
  const items = foldTimeline(events)
  const agents = items.filter(i => i.kind === 'agent')
  assert.equal(agents.length, 2)
  assert.equal(agents[0].text, 'Hello')
  assert.equal(agents[1].text, 'New message')
  const tool = items.find(i => i.kind === 'tool')
  assert.equal(tool.status, 'completed')
  assert.equal(tool.title, 'Edit')
  assert.deepEqual(tool.content, [{ type: 'text', text: 'ok' }])
  const approval = items.find(i => i.kind === 'approval')
  assert.equal(approval.state, 'decided')
  assert.equal(approval.optionId, 'o1')
  assert.equal(items.at(-1).kind, 'turn_end')
})

test('timeline: plan replaces per turn; handoff and errors render', () => {
  const events = [
    { seq: 1, type: 'plan', entries: [{ content: 'a', status: 'pending' }], turn: 1 },
    { seq: 2, type: 'plan', entries: [{ content: 'a', status: 'completed' }], turn: 1 },
    { seq: 3, type: 'handoff', from: 'claude', to: 'codex', note: 'take over' },
    { seq: 4, type: 'error', message: 'boom' },
  ]
  const items = foldTimeline(events)
  assert.equal(items.filter(i => i.kind === 'plan').length, 1)
  assert.equal(items[0].entries[0].status, 'completed')
  assert.equal(items[1].kind, 'handoff')
  assert.equal(items[2].kind, 'error')
})

test('splitPatch: per-file sections with line kinds', () => {
  const patch = 'diff --git a/x.js b/x.js\nindex 111..222 100644\n--- a/x.js\n+++ b/x.js\n@@ -1 +1 @@\n-old\n+new\ndiff --git a/y.js b/y.js\n--- a/y.js\n+++ b/y.js\n@@ -1 +1 @@\n-a\n+b\n'
  const files = splitPatch(patch)
  assert.equal(files.length, 2)
  assert.equal(files[0].path, 'x.js')
  assert.equal(files[0].lines.filter(l => l.kind === 'add').length, 1)
  assert.equal(files[0].lines.filter(l => l.kind === 'del').length, 1)
  assert.equal(files[1].path, 'y.js')
})
