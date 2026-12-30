/**
 * HTTP routes for the token-usage page.
 *
 * The routes are read-only analytics served on the loopback web carrier, so
 * they require no cookie: the only caller is the page loaded from the same
 * origin. Every request is fenced by an explicit loopback Host/Origin check,
 * and the one mutating endpoint additionally requires a custom header that a
 * cross-site form cannot set.
 *
 * @module dsh-token-usage/lib/routes
 */

/** Path prefix owned by this plugin. */
export const ROUTE_PREFIX = '/_dsh/dsh-token-usage'

/** Loopback host names accepted by the trust fence. */
const LOOPBACK_HOSTS = new Set(['127.0.0.1', '::1', 'localhost'])

/** Header required on the reindex endpoint. */
const ACTION_HEADER = 'x-dsh-token-usage'

/**
 * Extract the hostname of a Host or Origin authority.
 * @param {string | undefined} value - Header value.
 * @returns {string | null} Lower-case hostname, or null when unparsable.
 */
function hostnameOf(value) {
  if (typeof value !== 'string' || value.trim() === '') return null
  let authority = value.trim()
  if (authority.includes('://')) {
    try {
      return new URL(authority).hostname.toLowerCase()
    } catch {
      return null
    }
  }
  if (authority.startsWith('[')) {
    const end = authority.indexOf(']')
    return end === -1 ? null : authority.slice(1, end).toLowerCase()
  }
  const colon = authority.lastIndexOf(':')
  if (colon === -1) return authority.toLowerCase()
  return authority.slice(0, colon).toLowerCase()
}

/**
 * Decide whether an Origin value may call the analytics routes.
 * Browser pages can only send `http(s)` origins, so those must be loopback;
 * a non-web scheme (for example the Desktop shell's `dsh:` protocol) is the
 * app itself and is allowed without weakening the browser fence.
 * @param {string} origin - Origin header value.
 * @returns {boolean} Whether the origin is trusted.
 */
function isTrustedOrigin(origin) {
  try {
    const url = new URL(origin)
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return LOOPBACK_HOSTS.has(url.hostname.toLowerCase())
    }
    return true
  } catch {
    return false
  }
}

/**
 * Decide whether a request comes from this machine.
 * @param {import('node:http').IncomingMessage} request - Incoming request.
 * @returns {boolean} Whether the request may proceed.
 */
export function isTrustedRequest(request) {
  const host = hostnameOf(request.headers.host)
  if (host === null || !LOOPBACK_HOSTS.has(host)) return false
  const origin = request.headers.origin
  if (origin !== undefined && !isTrustedOrigin(origin)) return false
  return true
}

/**
 * Write one JSON response.
 * @param {import('node:http').ServerResponse} response - Response.
 * @param {number} status - HTTP status.
 * @param {unknown} body - JSON-serializable body.
 * @returns {void}
 */
function json(response, status, body) {
  const payload = JSON.stringify(body)
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(payload),
  })
  response.end(payload)
}

/**
 * Build the request handler for the plugin routes.
 * @param {object} deps - Handler dependencies.
 * @param {object} deps.store - Usage store engine.
 * @returns {(request: import('node:http').IncomingMessage, response: import('node:http').ServerResponse) => void} Handler.
 */
export function createRouteHandler({ store }) {
  return (request, response) => {
    try {
      if (!isTrustedRequest(request)) {
        json(response, 403, { ok: false, error: 'loopback requests only' })
        return
      }
      const url = new URL(request.url ?? '/', 'http://127.0.0.1')
      const path = url.pathname
      if (path === `${ROUTE_PREFIX}/api/status`) {
        if (request.method !== 'GET' && request.method !== 'HEAD') {
          json(response, 405, { ok: false, error: 'method not allowed' })
          return
        }
        json(response, 200, { ok: true, ...store.getStatus() })
        return
      }
      if (path === `${ROUTE_PREFIX}/api/summary`) {
        if (request.method !== 'GET' && request.method !== 'HEAD') {
          json(response, 405, { ok: false, error: 'method not allowed' })
          return
        }
        json(response, 200, { ok: true, ...store.getSummary(url.searchParams) })
        return
      }
      if (path === `${ROUTE_PREFIX}/api/reindex`) {
        if (request.method !== 'POST') {
          json(response, 405, { ok: false, error: 'method not allowed' })
          return
        }
        if (request.headers[ACTION_HEADER] !== '1') {
          json(response, 400, { ok: false, error: `missing ${ACTION_HEADER}: 1 header` })
          return
        }
        json(response, 202, { ok: true, accepted: true })
        void store.reindex()
        return
      }
      if (path === `${ROUTE_PREFIX}/api/refresh`) {
        if (request.method !== 'POST') {
          json(response, 405, { ok: false, error: 'method not allowed' })
          return
        }
        if (request.headers[ACTION_HEADER] !== '1') {
          json(response, 400, { ok: false, error: `missing ${ACTION_HEADER}: 1 header` })
          return
        }
        json(response, 202, { ok: true, accepted: true })
        void store.scanNow({})
        return
      }
      json(response, 404, { ok: false, error: 'not found' })
    } catch (error) {
      console.warn(`[dsh-token-usage] route failed: ${error instanceof Error ? error.message : String(error)}`)
      if (!response.headersSent) json(response, 500, { ok: false, error: 'internal error' })
      else response.end()
    }
  }
}
