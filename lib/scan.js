/**
 * Session-log discovery and per-session file selection.
 *
 * A DSH home keeps one directory per logical session under `sessions/<cwd>/`,
 * or directly under `sessions/` in older layouts. A home that was migrated or
 * upgraded can hold several files for one session (v2/v3/v4 encodings, or a
 * copy left behind by an earlier home), so exactly one file per session is
 * used: the largest one, with modification time and path as deterministic
 * tie-breakers. Appends make a superset strictly larger, which keeps the rule
 * stable while a session is being written.
 *
 * @module dsh-token-usage/lib/scan
 */

import { existsSync, readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'

/** Environment variable that selects the DSH home. */
const DSH_HOME_ENV = 'DSH_HOME'

/** Directory name of the default DSH home. */
const DEFAULT_DSH_HOME_DIR = '.dsh'

/** A session file name ends with this suffix. */
const SESSION_FILE_SUFFIX = '.jsonl.zstd'

/** Maximum directory depth walked under a session root. */
const MAX_DEPTH = 6

/** Values that look like DSH homes when they sit beside the active home. */
const LEGACY_HOME_NAME = /^\.?dsh/i

/**
 * Resolve the active DSH home without importing harness packages.
 * @param {NodeJS.ProcessEnv} [env] - Environment to read.
 * @returns {string} Absolute home path.
 */
export function resolveDshHome(env = process.env) {
  const configured = env[DSH_HOME_ENV]
  if (typeof configured === 'string' && configured.trim() !== '') return resolve(configured.trim())
  return join(homedir(), DEFAULT_DSH_HOME_DIR)
}

/**
 * Session-directory name normalized to a stable per-session key: older homes
 * name the directory after the bare id, newer ones prefix it with `session-`.
 * @param {string} name - Directory name.
 * @returns {string} Normalized key.
 */
export function sessionKeyOf(name) {
  return name.startsWith('session-') ? name.slice('session-'.length) : name
}

/**
 * List every candidate session log file under one root.
 * @param {string} root - Absolute `sessions` directory.
 * @returns {string[]} Absolute file paths.
 */
export function listSessionFiles(root) {
  const found = []
  const walk = (dir, depth) => {
    if (depth > MAX_DEPTH || !existsSync(dir)) return
    let entries
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const child = join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(child, depth + 1)
      } else if (entry.isFile() && entry.name.endsWith(SESSION_FILE_SUFFIX)) {
        found.push(child)
      }
    }
  }
  walk(root, 0)
  return found
}

/**
 * Discover additional homes beside the active one.
 * A directory qualifies when its name looks like a DSH home and it contains a
 * `sessions` directory.
 * @param {string} dshHome - Active home.
 * @returns {string[]} Absolute legacy `sessions` roots.
 */
export function discoverLegacyRoots(dshHome) {
  const parent = dirname(resolve(dshHome))
  const self = resolve(dshHome)
  const roots = []
  let entries
  try {
    entries = readdirSync(parent, { withFileTypes: true })
  } catch {
    return roots
  }
  for (const entry of entries) {
    if (!entry.isDirectory() || !LEGACY_HOME_NAME.test(entry.name)) continue
    const home = resolve(parent, entry.name)
    if (home === self) continue
    const sessions = join(home, 'sessions')
    if (existsSync(sessions)) roots.push(sessions)
  }
  roots.sort()
  return roots
}

/**
 * Resolve the set of session roots to read.
 * @param {object} options - Root selection.
 * @param {string} options.dshHome - Active DSH home.
 * @param {string[]} [options.legacySessionRoots] - Explicit extra roots.
 * @param {boolean} [options.discoverLegacyHomes] - Auto-detect sibling homes.
 * @returns {Array<{ kind: 'current' | 'legacy', dir: string }>}
 */
export function resolveSessionRoots({ dshHome, legacySessionRoots = [], discoverLegacyHomes = true }) {
  const roots = [{ kind: 'current', dir: join(dshHome, 'sessions') }]
  const seen = new Set(roots.map(root => resolve(root.dir)))
  for (const raw of legacySessionRoots) {
    if (typeof raw !== 'string' || raw.trim() === '') continue
    const dir = resolve(raw.trim())
    if (seen.has(dir)) continue
    seen.add(dir)
    roots.push({ kind: 'legacy', dir })
  }
  if (discoverLegacyHomes) {
    for (const dir of discoverLegacyRoots(dshHome)) {
      const absolute = resolve(dir)
      if (seen.has(absolute)) continue
      seen.add(absolute)
      roots.push({ kind: 'legacy', dir: absolute })
    }
  }
  return roots
}

/**
 * Pick the winning file per session key from every candidate file.
 * @param {Array<{ file: string, root: string, kind: string }>} candidates - Files found across roots.
 * @returns {Map<string, { key: string, file: string, root: string, kind: string, size: number, mtimeMs: number }>}
 */
export function selectSessionFiles(candidates) {
  const chosen = new Map()
  for (const candidate of candidates) {
    const key = sessionKeyOf(basename(dirname(candidate.file)))
    let size = 0
    let mtimeMs = 0
    try {
      const stat = statSync(candidate.file)
      size = stat.size
      mtimeMs = stat.mtimeMs
    } catch {
      continue
    }
    const next = { ...candidate, key, size, mtimeMs }
    const previous = chosen.get(key)
    if (previous === undefined
      || size > previous.size
      || (size === previous.size && mtimeMs > previous.mtimeMs)
      || (size === previous.size && mtimeMs === previous.mtimeMs && candidate.file > previous.file)) {
      chosen.set(key, next)
    }
  }
  return chosen
}

/**
 * Collect the winning file for every session across the configured roots.
 * @param {object} options - Root selection options plus an optional file lister.
 * @param {string} options.dshHome - Active DSH home.
 * @param {string[]} [options.legacySessionRoots] - Explicit extra roots.
 * @param {boolean} [options.discoverLegacyHomes] - Auto-detect sibling homes.
 * @param {(root: string) => string[]} [options.listFiles] - Test seam.
 * @returns {{ roots: Array<{ kind: string, dir: string }>, sessions: Map<string, object> }}
 */
export function collectSessionFiles(options) {
  const roots = resolveSessionRoots(options)
  const listFiles = options.listFiles ?? listSessionFiles
  const candidates = []
  for (const root of roots) {
    for (const file of listFiles(root.dir)) {
      candidates.push({ file, root: root.dir, kind: root.kind })
    }
  }
  return { roots, sessions: selectSessionFiles(candidates) }
}
