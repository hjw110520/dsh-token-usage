/**
 * DSH Token 用量 plugin — host half.
 *
 * Indexes the token usage recorded in local DSH session logs and serves the
 * aggregates the browser panel renders. The page lives in `client.js`; this
 * entry only owns the index, the cache, and the loopback analytics routes.
 *
 * The plugin reads session files directly instead of going through
 * `ctx.sessionQuery`: the same directory layout backs every DSH home, which
 * lets one implementation cover both the active installation and the older
 * homes left behind by previous installs.
 *
 * @module dsh-token-usage
 */

import { createUsageStore } from './lib/store.js'
import { resolveDshHome } from './lib/scan.js'
import { createRouteHandler, ROUTE_PREFIX } from './lib/routes.js'

/** Cordis plugin name; must match the browser bundle's registration id. */
export const name = 'dsh-token-usage'

/** Routes need the web carrier, but only the web composition has one. */
export const inject = []

/**
 * Normalize the plugin config coming from the loader row.
 * @param {unknown} raw - Raw config.
 * @returns {{ timeZone?: string, cachePath?: string, legacySessionRoots: string[], discoverLegacyHomes: boolean, scanDebounceMs?: number }} Config.
 */
function normalizeConfig(raw) {
  const value = raw !== null && typeof raw === 'object' ? raw : {}
  return {
    timeZone: typeof value.timeZone === 'string' && value.timeZone !== '' ? value.timeZone : undefined,
    cachePath: typeof value.cachePath === 'string' && value.cachePath !== '' ? value.cachePath : undefined,
    legacySessionRoots: Array.isArray(value.legacySessionRoots)
      ? value.legacySessionRoots.filter(item => typeof item === 'string')
      : [],
    discoverLegacyHomes: value.discoverLegacyHomes !== false,
    scanDebounceMs: typeof value.scanDebounceMs === 'number' && value.scanDebounceMs >= 200
      ? value.scanDebounceMs
      : undefined,
  }
}

/**
 * Apply the host plugin.
 * @param {import('@deepseek-ai/cordis').Context} ctx - Host plugin context.
 * @param {unknown} [config] - Row config.
 * @returns {void}
 */
export function apply(ctx, config) {
  const settings = normalizeConfig(config)
  const dshHome = resolveDshHome()
  const store = createUsageStore({
    dshHome,
    timeZone: settings.timeZone,
    cachePath: settings.cachePath,
    legacySessionRoots: settings.legacySessionRoots,
    discoverLegacyHomes: settings.discoverLegacyHomes,
    scanDebounceMs: settings.scanDebounceMs,
  })

  ctx.effect(() => {
    store.start()
    return () => store.dispose()
  }, 'dsh-token-usage: index lifecycle')

  ctx.on('session/event', () => {
    store.noteActivity()
  })

  // The web carrier is absent in headless compositions; the index still builds
  // there, and the routes materialize if a carrier is mounted later.
  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(
      () => webCtx.webServer.register({
        kind: 'prefix',
        path: ROUTE_PREFIX,
        handler: createRouteHandler({ store }),
      }),
      'dsh-token-usage: analytics routes',
    )
  })

  console.log(`[dsh-token-usage] indexed from ${dshHome} (legacy discovery ${settings.discoverLegacyHomes ? 'on' : 'off'})`)
}
