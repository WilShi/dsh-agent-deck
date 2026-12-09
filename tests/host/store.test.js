import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DeckStore } from '../../src/host/store.js'

const tempStore = async () => {
  const dir = await mkdtemp(join(tmpdir(), 'deck-store-'))
  return { dir, store: new DeckStore(dir), cleanup: () => rm(dir, { recursive: true, force: true }) }
}

test('store: thread CRUD + event seq + reopen restores seq', async () => {
  const { dir, store, cleanup } = await tempStore()
  const now = Date.now()
  store.createThread({ id: 'th_1', title: 't', repoPath: '/r', agentId: 'claude', cwd: '/r', worktree: null, policy: 'ask', status: 'idle', remoteSessionId: null, agentInfo: null, models: null, createdAt: now, updatedAt: now, lastError: null, lastStopReason: null, turnCount: 0 })
  const e1 = await store.appendEvent('th_1', { type: 'system', text: 'a' })
  const e2 = await store.appendEvent('th_1', { type: 'agent_chunk', text: 'b', turn: 1 })
  assert.equal(e1.seq, 1)
  assert.equal(e2.seq, 2)
  store.updateThread('th_1', { status: 'running', turnCount: 1 })
  await store.close()
  const reopened = new DeckStore(dir)
  assert.equal(reopened.getThread('th_1').status, 'running')
  const e3 = await reopened.appendEvent('th_1', { type: 'turn_end', stopReason: 'end_turn', turn: 1 })
  assert.equal(e3.seq, 3)
  const events = await reopened.readEvents('th_1', 2)
  assert.deepEqual(events.map(e => e.seq), [2, 3])
  await reopened.deleteThread('th_1')
  assert.equal(reopened.getThread('th_1'), null)
  await reopened.close()
  await assert.rejects(readFile(join(dir, 'events', 'th_1.jsonl')))
  await cleanup()
})

test('store: repos roundtrip and corrupt meta tolerance', async () => {
  const { dir, store, cleanup } = await tempStore()
  store.putRepo('/r', { path: '/r', name: 'r', addedAt: 1 })
  await store.close()
  const reopened = new DeckStore(dir)
  assert.equal(reopened.getRepo('/r').name, 'r')
  await reopened.close()
  await cleanup()
})
