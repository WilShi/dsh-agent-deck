import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveConfig } from '../../src/host/index.js'
import { isSameOrigin, isLoopbackRequest } from '../../src/host/api.js'

test('config: defaults resolved', () => {
  const config = resolveConfig({})
  assert.equal(config.approvalPolicy, 'ask')
  assert.equal(config.branchPrefix, 'deck/')
  assert.ok(config.dataDir.endsWith('agent-deck'))
  assert.equal(config.maxBodyBytes, 12 * 1024 * 1024)
})

test('config: invalid values fail loud', () => {
  assert.throws(() => resolveConfig({ approvalPolicy: 'yolo' }))
  assert.throws(() => resolveConfig({ dataDir: 'relative/path' }))
  assert.throws(() => resolveConfig({ customAgents: [{ id: 'x', name: 'X', command: 'not-absolute' }] }))
  assert.throws(() => resolveConfig({ forwardEnv: 'PATH' }))
})

test('config: custom agent accepted with absolute command', () => {
  const config = resolveConfig({ customAgents: [{ id: 'x', name: 'X', command: '/bin/echo', args: ['hi'] }] })
  assert.equal(config.customAgents[0].id, 'x')
  assert.deepEqual(config.customAgents[0].args, ['hi'])
})

test('api: loopback detection', () => {
  assert.equal(isLoopbackRequest({ socket: { remoteAddress: '127.0.0.1' } }), true)
  assert.equal(isLoopbackRequest({ socket: { remoteAddress: '::1' } }), true)
  assert.equal(isLoopbackRequest({ socket: { remoteAddress: '::ffff:127.0.0.1' } }), true)
  assert.equal(isLoopbackRequest({ socket: { remoteAddress: '192.168.1.5' } }), false)
  assert.equal(isLoopbackRequest({}), false)
})

test('api: same-origin enforcement', () => {
  assert.equal(isSameOrigin({ headers: { host: 'a.test', origin: 'http://a.test' } }), true)
  assert.equal(isSameOrigin({ headers: { host: 'a.test', origin: 'http://evil.test' } }), false)
  assert.equal(isSameOrigin({ headers: { host: 'a.test' } }), true)
  assert.equal(isSameOrigin({ headers: { host: 'a.test', 'sec-fetch-site': 'cross-site' } }), false)
  assert.equal(isSameOrigin({ headers: { host: 'a.test', origin: 'not a url' } }), false)
})
