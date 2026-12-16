import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isRemoteAuthorized } from '../../src/host-v27/api.js'
import { clientConfigFor } from '../../src/host-v27/mcp-bridge.js'

test('0.3 remote auth: admitted peer or connection.admit authorizes', () => {
  const req = { headers: {} }
  assert.equal(isRemoteAuthorized(req, {}, { id: 'peer' }), true)
  assert.equal(isRemoteAuthorized(req, { admit: () => ({ peer: { id: 'peer' } }) }, undefined), true)
  assert.equal(isRemoteAuthorized(req, { admit: () => ({ rejection: 401 }) }, undefined), false)
  assert.equal(isRemoteAuthorized(req, { admit: () => { throw new Error('denied') } }, undefined), false)
})

test('0.2 remote auth: connection.isAuthenticated still honored', () => {
  const req = { headers: {} }
  assert.equal(isRemoteAuthorized(req, { isAuthenticated: () => true }, undefined), true)
  assert.equal(isRemoteAuthorized(req, { isAuthenticated: () => false }, undefined), false)
  assert.equal(isRemoteAuthorized(req, {}, undefined), false)
})

test('mcp client config: 0.2 path calls toClientConfig(name, entry)', async () => {
  const entry = { transport: 'stdio', command: 'node', args: ['x'], env: {}, cwd: '' }
  let called
  const manager = {
    config: { servers: { get: () => ({}) } },
    registrations: new Map([['srv', entry]]),
    toClientConfig: (...args) => { called = args; return { ...entry, serverName: 'srv' } },
  }
  const config = await clientConfigFor(manager, 'srv', undefined)
  assert.equal(called[0], 'srv')
  assert.equal(called[1], entry)
  assert.equal(config.command, 'node')
})

test('mcp client config: 0.3 path rebuilds from configured entries and expands templates', async () => {
  const entry = { transport: 'streamable-http', url: 'https://example.test/${credential:TOKEN}', headers: {}, env: {} }
  const manager = { config: { servers: { get: () => ({ srv: entry }) } } }
  const ctx = { get: (name) => name === 'credentials' ? { resolve: async (ref) => ref === 'TOKEN' ? { value: 'secret', source: 'test' } : undefined } : undefined }
  const config = await clientConfigFor(manager, 'srv', ctx)
  assert.equal(config.url, 'https://example.test/secret')
  assert.equal(config.transport, 'streamable-http')
  await assert.rejects(clientConfigFor(manager, 'absent', ctx), /server not configured/)
})
