import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import zlib from 'node:zlib'
import { createUsageStore } from '../lib/store.js'
import { createRouteHandler, isTrustedRequest, ROUTE_PREFIX } from '../lib/routes.js'
import { totalOf } from '../lib/summary.js'

const frame = (text) => zlib.zstdCompressSync(Buffer.from(text, 'utf8'))

const writeSession = (home, cwd, id, events, { frames = 1 } = {}) => {
  const dir = join(home, 'sessions', cwd, id)
  mkdirSync(dir, { recursive: true })
  const lines = events.map(event => JSON.stringify(event)).join('\n') + '\n'
  if (frames <= 1) {
    writeFileSync(join(dir, 'session.v4.jsonl.zstd'), frame(lines))
    return join(dir, 'session.v4.jsonl.zstd')
  }
  const chunkSize = Math.ceil(events.length / frames)
  const parts = []
  for (let index = 0; index < events.length; index += chunkSize) {
    parts.push(frame(events.slice(index, index + chunkSize).map(event => JSON.stringify(event)).join('\n') + '\n'))
  }
  writeFileSync(join(dir, 'session.v4.jsonl.zstd'), Buffer.concat(parts))
  return join(dir, 'session.v4.jsonl.zstd')
}

const header = (id) => ({ type: 'session', version: 4, id, createdAt: 1, cwd: '/' })
const usage = (seq, turn, step, provider, model, input, output, time) => ({
  type: 'assistant/message',
  seq,
  time,
  data: { turn, step, message: { source: { provider, model } }, usage: { inputTokens: input, outputTokens: output } },
})
const seed = (seq, inherited = false) => ({ type: 'session/end-seed', seq, time: 0, data: inherited ? { inherited: true } : {} })

/**
 * Build a temporary DSH home pair plus a legacy home beside it.
 * @returns {object} Fixture paths.
 */
function fixture() {
  const parent = mkdtempSync(join(tmpdir(), 'dtu-plugin-'))
  const home = join(parent, 'dsh-main')
  const legacy = join(parent, '.dsh-old')
  const october = Date.UTC(2026, 9, 1, 12, 0, 0)
  writeSession(home, '--cwd--', 'session-a', [
    header('session-a'),
    usage(1, 1, 1, 'alpha', 'm1', 10, 5, october),
    usage(2, 1, 2, 'alpha', 'm1', 20, 5, october + 1000),
  ])
  writeSession(home, '--cwd--', 'session-b', [
    header('session-b'),
    usage(1, 1, 1, 'beta', 'm2', 40, 10, october + 2000),
    seed(2, true),
    usage(3, 2, 1, 'beta', 'm2', 7, 3, october + 3000),
  ])
  // A smaller copy of session-a in the legacy home must lose to the current copy.
  writeSession(legacy, '--cwd--', 'session-a', [
    header('session-a'),
    usage(1, 1, 1, 'alpha', 'm1', 1, 1, october),
  ])
  writeSession(legacy, '--cwd--', 'session-c', [
    header('session-c'),
    usage(1, 1, 1, 'gamma', 'm3', 100, 50, october + 86_400_000),
  ])
  return { parent, home, legacy, cachePath: join(parent, 'cache.json') }
}

test('indexes current and legacy homes without double counting', async () => {
  const setup = fixture()
  const store = createUsageStore({ dshHome: setup.home, cachePath: setup.cachePath, timeZone: 'UTC', discoverLegacyHomes: true })
  await store.scanNow({})
  const status = store.getStatus()
  assert.equal(status.errors, 0)
  assert.equal(status.sessions, 3)
  assert.deepEqual(status.roots.map(root => root.kind), ['current', 'legacy'])

  const summary = store.getSummary(new URLSearchParams({
    granularity: 'day', from: '2026-10-01', to: '2026-10-31', includeInherited: '1',
  }))
  assert.equal(totalOf(summary.totals.fresh), 40 + 10 + 150)
  assert.equal(totalOf(summary.totals.inherited), 50)
  assert.equal(summary.totals.included.requests, 5)
  assert.deepEqual(summary.facets.models, ['m1', 'm2', 'm3'])
  store.dispose()
})

test('fences routes to loopback and validates methods', () => {
  const setup = fixture()
  const store = createUsageStore({ dshHome: setup.home, cachePath: setup.cachePath, timeZone: 'UTC', discoverLegacyHomes: true })
  const handler = createRouteHandler({ store })

  const call = (options = {}) => {
    const result = { status: 0, body: '' }
    const response = {
      headersSent: false,
      writeHead(status) { result.status = status; this.headersSent = true },
      end(body) { result.body = body === undefined ? '' : String(body) },
    }
    handler({
      method: options.method ?? 'GET',
      url: options.url ?? `${ROUTE_PREFIX}/api/status`,
      headers: { host: options.host ?? '127.0.0.1:3080', ...(options.headers ?? {}) },
    }, response)
    return result
  }

  assert.equal(call().status, 200)
  assert.equal(JSON.parse(call().body).ok, true)
  assert.equal(call({ url: `${ROUTE_PREFIX}/api/summary?granularity=month` }).status, 200)
  assert.equal(call({ host: '192.168.1.5:3080' }).status, 403)
  assert.equal(call({ url: `${ROUTE_PREFIX}/api/nope` }).status, 404)
  assert.equal(call({ method: 'POST', url: `${ROUTE_PREFIX}/api/summary` }).status, 405)
  assert.equal(call({ method: 'POST', url: `${ROUTE_PREFIX}/api/reindex` }).status, 400)
  assert.equal(call({ method: 'POST', url: `${ROUTE_PREFIX}/api/reindex`, headers: { 'x-dsh-token-usage': '1' } }).status, 202)
  assert.equal(call({ method: 'POST', url: `${ROUTE_PREFIX}/api/refresh`, headers: { 'x-dsh-token-usage': '1' } }).status, 202)
  assert.equal(call({ method: 'GET', url: `${ROUTE_PREFIX}/api/refresh` }).status, 405)
  store.dispose()
})

test('trust fence accepts loopback origins only', () => {
  assert.equal(isTrustedRequest({ headers: { host: '127.0.0.1:1' } }), true)
  assert.equal(isTrustedRequest({ headers: { host: '[::1]:1' } }), true)
  assert.equal(isTrustedRequest({ headers: { host: 'localhost:1' } }), true)
  assert.equal(isTrustedRequest({ headers: { host: '127.0.0.1:1', origin: 'http://evil.example' } }), false)
  assert.equal(isTrustedRequest({ headers: { host: '127.0.0.1:1', origin: 'http://127.0.0.1:1' } }), true)
  assert.equal(isTrustedRequest({ headers: { host: '127.0.0.1:1', origin: 'dsh://host' } }), true)
  assert.equal(isTrustedRequest({ headers: {} }), false)
})

test('apply registers an optional web carrier route and session observer', async () => {
  const setup = fixture()
  const previous = process.env.DSH_HOME
  process.env.DSH_HOME = setup.home
  try {
    const { apply } = await import('../index.js')
    const disposers = []
    let route
    const webCtx = {
      effect(callback) { const dispose = callback(); disposers.push(dispose); return dispose },
      webServer: { register(candidate) { route = candidate; return () => {} } },
    }
    const ctx = {
      effect(callback) { const dispose = callback(); disposers.push(dispose); return dispose },
      on() { return () => {} },
      inject(deps, callback) { assert.deepEqual(deps, ['webServer']); callback(webCtx); return () => {} },
    }
    apply(ctx, { discoverLegacyHomes: true, cachePath: join(setup.parent, 'apply-cache.json') })
    assert.equal(route.kind, 'prefix')
    assert.equal(route.path, ROUTE_PREFIX)
    for (const dispose of disposers) if (typeof dispose === 'function') dispose()
  } finally {
    if (previous === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previous
  }
})
