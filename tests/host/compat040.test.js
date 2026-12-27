import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DeckRuntime, workspaceDirectory } from '../../src/host-v27/runtime.js'
import { createDeckFileSource } from '../../src/client/deck-input-source.js'

test('0.4 workspace directory: default environment mainDirectory replaces removed Workspace.path', () => {
  const registry = { environments: { mainDirectory: id => id === 'env1' ? '/env/main' : (() => { throw new Error('unknown environment') })() } }
  assert.equal(workspaceDirectory(registry, { defaultEnvironmentId: 'env1' }), '/env/main')
  assert.equal(workspaceDirectory(registry, { defaultEnvironmentId: 'env1', path: '/old/ignored' }), '/env/main')
})

test('0.4 workspace directory: unavailable environment falls back to a legacy path', () => {
  const registry = { environments: { mainDirectory: () => { throw new Error('unknown environment') } } }
  assert.equal(workspaceDirectory(registry, { defaultEnvironmentId: 'gone', path: '/legacy/repo' }), '/legacy/repo')
  assert.equal(workspaceDirectory(registry, { defaultEnvironmentId: 'gone' }), null)
  assert.equal(workspaceDirectory(undefined, { path: '/legacy/repo' }), '/legacy/repo')
  assert.equal(workspaceDirectory({}, {}), null)
})

test('0.4 repoList: suggestions come from environments.mainDirectory and dedupe', () => {
  const registry = {
    list: () => [
      { title: 'a', defaultEnvironmentId: 'e1' },
      { title: 'b', defaultEnvironmentId: 'e2' },
      { title: 'empty', defaultEnvironmentId: 'e3' },
    ],
    environments: { mainDirectory: id => ({ e1: '/work/a', e2: '/work/a', e3: '/work/b' })[id] },
  }
  const self = { ctx: { get: name => name === 'workspaceRegistry' ? registry : undefined }, store: { listRepos: () => [] } }
  assert.deepEqual(DeckRuntime.prototype.repoList.call(self), { registered: [], suggestions: ['/work/a', '/work/b'] })
})

test('0.4 repoList: 0.3 Workspace.path records still produce suggestions', () => {
  const registry = { list: () => [{ path: '/legacy/repo' }] }
  const self = { ctx: { get: name => name === 'workspaceRegistry' ? registry : undefined }, store: { listRepos: () => [] } }
  assert.deepEqual(DeckRuntime.prototype.repoList.call(self), { registered: [], suggestions: ['/legacy/repo'] })
  const known = [{ path: '/legacy/repo', name: 'repo' }]
  const self2 = { ctx: { get: () => registry }, store: { listRepos: () => known } }
  assert.deepEqual(DeckRuntime.prototype.repoList.call(self2), { registered: known, suggestions: [] })
})

test('0.4 input trigger source: @ contract candidates() and text pick outcome', async () => {
  const calls = []
  const source = createDeckFileSource({
    api: { files: async (id, query) => { calls.push([id, query]); return { ok: true, body: { files: ['src/a.js', 'README.md'] } } } },
    getSelectedThreadId: () => 'th_1',
    getThread: () => ({ cwd: '/repo/' }),
  })
  assert.equal(source.trigger, '@')
  assert.equal(source.name, 'deck')
  assert.equal(typeof source.candidates, 'function')
  assert.equal(typeof source.onPick, 'function')
  const items = await source.candidates({ sessionId: 's1' }, { query: 'a' })
  assert.deepEqual(calls, [['th_1', 'a']])
  assert.deepEqual(items.map(i => i.name), ['src/a.js', 'README.md'])
  assert.equal(items[0].value, '/repo/src/a.js')
  assert.deepEqual(source.onPick({ candidate: items[0] }), { text: '/repo/src/a.js ' })
  assert.equal(source.onPick({ candidate: {} }), undefined)
})

test('0.4 input trigger source: no selected thread → no files API call; query failures degrade to []', async () => {
  let called = false
  const idle = createDeckFileSource({
    api: { files: async () => { called = true; return { ok: true, body: { files: [] } } } },
    getSelectedThreadId: () => null,
    getThread: () => null,
  })
  assert.deepEqual(await idle.candidates({ sessionId: 's1' }, { query: '' }), [])
  assert.equal(called, false)
  const failing = createDeckFileSource({
    api: { files: async () => ({ ok: false, body: { error: 'nope' } }) },
    getSelectedThreadId: () => 'th_1',
    getThread: () => ({}),
  })
  assert.deepEqual(await failing.candidates({ sessionId: 's1' }, {}), [])
  const thrown = createDeckFileSource({
    api: { files: async () => { throw new Error('network') } },
    getSelectedThreadId: () => 'th_1',
    getThread: () => ({}),
  })
  assert.deepEqual(await thrown.candidates({ sessionId: 's1' }, {}), [])
})
