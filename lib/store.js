/**
 * Session-usage index: incremental scan, per-session contributions, and cache.
 *
 * The index is a derived cache, never the source of truth: each entry is the
 * contribution map of one session log at a known file size and modification
 * time, and a file that changed is re-read and replaces its previous entry.
 * That makes the first run a backfill, every later run a stat-only pass, and a
 * lost cache a rebuild rather than data loss.
 *
 * @module dsh-token-usage/lib/store
 */

import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { collectSessionFiles } from './scan.js'
import { readSessionFile } from './zstd.js'
import { foldEvents } from './fold.js'
import { contributeSamples, createDayFormatter, createHourFormatter, parseSummaryQuery, summarize } from './summary.js'

/**
 * Cache format version; a mismatch triggers a rebuild.
 * 4 added the per-bucket request duration (the sixth contribution column).
 * 5 stores the local hour of day instead of the daypart, so the hourly
 *   drilldown can be served from the same index (the daypart is derived).
 */
const CACHE_VERSION = 5

/** Yield to the event loop between session reads. */
const yieldToLoop = () => new Promise(resolve => setImmediate(resolve))

/**
 * Create the usage index engine.
 * @param {object} options - Engine options.
 * @param {string} options.dshHome - Active DSH home.
 * @param {string} [options.timeZone] - IANA timezone; defaults to the host zone.
 * @param {string} [options.cachePath] - Cache file path.
 * @param {string[]} [options.legacySessionRoots] - Extra session roots.
 * @param {boolean} [options.discoverLegacyHomes] - Auto-detect sibling homes.
 * @param {number} [options.scanDebounceMs] - Activity debounce.
 * @param {(root: string) => string[]} [options.listFiles] - Test seam.
 * @returns {object} Engine.
 */
export function createUsageStore(options) {
  const timeZone = options.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC'
  const formatDay = createDayFormatter(timeZone)
  const formatHour = createHourFormatter(timeZone)
  const cachePath = options.cachePath ?? join(options.dshHome, 'cache', 'dsh-token-usage', 'index.json')
  const scanDebounceMs = options.scanDebounceMs ?? 1500
  const dshHome = options.dshHome
  const legacySessionRoots = options.legacySessionRoots ?? []
  const discoverLegacyHomes = options.discoverLegacyHomes !== false
  const listFiles = options.listFiles

  /** @type {Map<string, { sid: string | null, cwd: string | null, file: string, size: number, mtimeMs: number, maxSeq: number, contribution: Record<string, { fresh: number[], inherited: number[] }> }>} */
  const sessions = new Map()
  const status = {
    active: false,
    phase: /** @type {'idle' | 'scan' | 'decode'} */ ('idle'),
    processed: 0,
    total: 0,
    errors: 0,
    startedAt: 0,
    indexedAt: 0,
  }
  /** @type {Array<{ file: string, message: string }>} */
  const errors = []
  let roots = []
  let saveTimer = null
  let scanTimer = null
  let scanning = false
  let queued = false
  let disposed = false

  /**
   * Load the persisted cache into memory.
   * @returns {void}
   */
  const loadCache = () => {
    let parsed
    try {
      parsed = JSON.parse(readFileSync(cachePath, 'utf8'))
    } catch {
      return
    }
    if (parsed === null || typeof parsed !== 'object') return
    if (parsed.version !== CACHE_VERSION || parsed.timeZone !== timeZone) return
    if (parsed.sessions === null || typeof parsed.sessions !== 'object') return
    for (const [key, entry] of Object.entries(parsed.sessions)) {
      if (entry === null || typeof entry !== 'object') continue
      sessions.set(key, {
        sid: typeof entry.sid === 'string' ? entry.sid : null,
        cwd: typeof entry.cwd === 'string' && entry.cwd !== '' ? entry.cwd : null,
        file: typeof entry.file === 'string' ? entry.file : '',
        size: Number(entry.size) || 0,
        mtimeMs: Number(entry.mtimeMs) || 0,
        maxSeq: Number(entry.maxSeq) || -1,
        contribution: entry.contribution !== null && typeof entry.contribution === 'object' ? entry.contribution : {},
      })
    }
    status.indexedAt = Number(parsed.indexedAt) || 0
  }

  /**
   * Persist the current sessions map atomically.
   * @returns {void}
   */
  const saveCache = () => {
    if (disposed && saveTimer !== null) return
    const payload = {
      version: CACHE_VERSION,
      timeZone,
      indexedAt: status.indexedAt,
      sessions: Object.fromEntries(sessions),
    }
    try {
      mkdirSync(dirname(cachePath), { recursive: true })
      const temporary = `${cachePath}.tmp`
      writeFileSync(temporary, JSON.stringify(payload))
      renameSync(temporary, cachePath)
    } catch (error) {
      console.warn(`[dsh-token-usage] cache write failed: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  /**
   * Schedule a debounced cache write.
   * @returns {void}
   */
  const scheduleSave = () => {
    if (saveTimer !== null || disposed) return
    saveTimer = setTimeout(() => {
      saveTimer = null
      saveCache()
    }, 800)
    if (typeof saveTimer.unref === 'function') saveTimer.unref()
  }

  /**
   * Record one session read failure without failing the scan.
   * @param {string} file - Session file.
   * @param {unknown} error - Failure.
   * @returns {void}
   */
  const recordError = (file, error) => {
    status.errors += 1
    const message = error instanceof Error ? error.message : String(error)
    errors.push({ file, message })
    if (errors.length > 20) errors.shift()
    console.warn(`[dsh-token-usage] read failed: ${file}: ${message}`)
  }

  /**
   * Read one session file into its contribution map.
   * @param {string} file - Absolute session file.
   * @returns {{ sid: string | null, cwd: string | null, maxSeq: number, contribution: object }} Index entry.
   */
  const indexSession = (file) => {
    const { header, events, maxSeq } = readSessionFile(file)
    return {
      sid: typeof header?.id === 'string' ? header.id : null,
      cwd: typeof header?.cwd === 'string' && header.cwd !== '' ? header.cwd : null,
      maxSeq,
      contribution: contributeSamples(foldEvents(events), formatDay, formatHour),
    }
  }

  /**
   * Run one scan pass over all session roots.
   * @param {object} [scanOptions] - Scan options.
   * @param {boolean} [scanOptions.rebuild] - Discard cached contributions first.
   * @returns {Promise<void>}
   */
  const scanNow = async (scanOptions = {}) => {
    if (disposed) return
    if (scanning) {
      queued = true
      return
    }
    scanning = true
    status.active = true
    status.phase = 'scan'
    status.processed = 0
    status.total = 0
    status.errors = 0
    status.startedAt = Date.now()
    try {
      const collected = collectSessionFiles({
        dshHome,
        legacySessionRoots,
        discoverLegacyHomes,
        listFiles,
      })
      roots = collected.roots
      const found = collected.sessions
      status.total = found.size
      if (scanOptions.rebuild === true) sessions.clear()

      for (const [key, meta] of found) {
        if (disposed) break
        const previous = sessions.get(key)
        if (scanOptions.rebuild !== true && previous !== undefined
          && previous.size === meta.size && previous.mtimeMs === meta.mtimeMs) {
          status.processed += 1
          continue
        }
        status.phase = 'decode'
        try {
          const entry = indexSession(meta.file)
          sessions.set(key, {
            sid: entry.sid,
            cwd: entry.cwd,
            file: meta.file,
            size: meta.size,
            mtimeMs: meta.mtimeMs,
            maxSeq: entry.maxSeq,
            contribution: entry.contribution,
          })
          scheduleSave()
        } catch (error) {
          recordError(meta.file, error)
          if (previous === undefined) {
            sessions.set(key, {
              sid: null,
              cwd: null,
              file: meta.file,
              size: meta.size,
              mtimeMs: meta.mtimeMs,
              maxSeq: -1,
              contribution: {},
            })
          }
        }
        status.processed += 1
        await yieldToLoop()
      }

      if (scanOptions.rebuild === true) {
        for (const key of [...sessions.keys()]) {
          if (!found.has(key)) sessions.delete(key)
        }
      }
      status.indexedAt = Date.now()
    } catch (error) {
      recordError('<scan>', error)
    } finally {
      status.active = false
      status.phase = 'idle'
      scanning = false
      scheduleSave()
    }
    if (queued && !disposed) {
      queued = false
      void scanNow({})
    }
  }

  /**
   * Schedule a debounced scan after session activity.
   * @returns {void}
   */
  const noteActivity = () => {
    if (disposed) return
    if (scanTimer !== null) clearTimeout(scanTimer)
    scanTimer = setTimeout(() => {
      scanTimer = null
      void scanNow({})
    }, scanDebounceMs)
    if (typeof scanTimer.unref === 'function') scanTimer.unref()
  }

  /**
   * Read the current index status.
   * @returns {object} Status payload.
   */
  const getStatus = () => ({
    active: status.active,
    phase: status.phase,
    processed: status.processed,
    total: status.total,
    errors: status.errors,
    errorSamples: errors.slice(-5),
    indexedAt: status.indexedAt,
    sessions: sessions.size,
    roots: roots.map(root => ({ kind: root.kind, dir: root.dir })),
    timeZone,
    cachePath,
  })

  /**
   * Aggregate one summary query over every indexed session.
   * @param {URLSearchParams} params - Query parameters.
   * @returns {object} Summary payload.
   */
  const getSummary = (params) => {
    const query = parseSummaryQuery(params)
    const sessionsForQuery = []
    for (const entry of sessions.values()) {
      sessionsForQuery.push({ cwd: entry.cwd ?? 'unknown', contribution: entry.contribution })
    }
    return summarize(sessionsForQuery, timeZone, query)
  }

  /**
   * Start the engine: load the cache and begin the first scan.
   * @returns {void}
   */
  const start = () => {
    loadCache()
    const timer = setTimeout(() => {
      if (!disposed) void scanNow({})
    }, 1500)
    if (typeof timer.unref === 'function') timer.unref()
  }

  /**
   * Stop timers and flush the cache.
   * @returns {void}
   */
  const dispose = () => {
    if (saveTimer !== null) clearTimeout(saveTimer)
    if (scanTimer !== null) clearTimeout(scanTimer)
    saveTimer = null
    scanTimer = null
    saveCache()
    disposed = true
  }

  /**
   * Drop every contribution and the cache file, then rescan from scratch.
   * @returns {Promise<void>}
   */
  const reindex = async () => {
    sessions.clear()
    errors.length = 0
    try {
      rmSync(cachePath, { force: true })
    } catch {
      // A missing cache is the same state as a cleared one.
    }
    await scanNow({ rebuild: true })
  }

  return {
    start,
    dispose,
    noteActivity,
    scanNow,
    getStatus,
    getSummary,
    reindex,
  }
}
