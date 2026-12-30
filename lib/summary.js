/**
 * Aggregation of folded usage samples into period, channel, and model views.
 *
 * Storage keeps one contribution map per session keyed by
 * `localDay|slot|provider|model`; each session also carries the working
 * directory it ran in. This module merges those maps for a query and
 * re-buckets the stored days into ISO weeks or calendar months (or the stored
 * clock slots into time-of-day buckets), so a stored day is always the atomic
 * unit and a timezone change only requires a reindex, never a re-bucket of
 * partial windows.
 *
 * @module dsh-token-usage/lib/summary
 */

/** Milliseconds in one day. */
const DAY_MS = 86_400_000

/**
 * Clock-of-day buckets: a day split into the four parts the panel can report.
 * Ordered as the waking day: morning, afternoon, evening, then the small hours.
 */
export const CLOCK_SLOTS = [
  { id: 'morning', start: 6, end: 12 },
  { id: 'afternoon', start: 12, end: 18 },
  { id: 'evening', start: 18, end: 24 },
  { id: 'midnight', start: 0, end: 6 },
]

/** Clock-slot ids in display order. */
export const CLOCK_SLOT_ORDER = CLOCK_SLOTS.map(slot => slot.id)

/**
 * Map a local hour to its clock-slot id.
 * @param {number} hour - Local hour, 0–23.
 * @returns {string} Slot id.
 */
export function slotOfHour(hour) {
  if (hour >= 6 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 18) return 'afternoon'
  if (hour >= 18) return 'evening'
  return 'midnight'
}

/** Local hours in display order, as the two-digit strings the index stores. */
export const HOUR_ORDER = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'))

/**
 * Build a formatter mapping an epoch millisecond time to its local hour of day.
 * The index stores the hour (not the daypart) because a daypart is derivable
 * from it, which keeps the per-hour drilldown possible from the same cache.
 * @param {string} timeZone - IANA timezone name.
 * @returns {(time: number) => string} Two-digit hour formatter.
 */
export function createHourFormatter(timeZone) {
  const formatter = new Intl.DateTimeFormat('en-CA', { timeZone, hour: '2-digit', hourCycle: 'h23' })
  return (time) => {
    const parts = formatter.formatToParts(new Date(typeof time === 'number' ? time : 0))
    const hour = Number(parts.find(part => part.type === 'hour')?.value ?? 0)
    return String(Number.isFinite(hour) ? hour : 0).padStart(2, '0')
  }
}

/**
 * Build a formatter mapping an epoch millisecond time to a local `YYYY-MM-DD`
 * day under one IANA timezone.
 * @param {string} timeZone - IANA timezone name.
 * @returns {(time: number) => string} Day formatter.
 */
export function createDayFormatter(timeZone) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  return (time) => formatter.format(new Date(typeof time === 'number' ? time : 0))
}

/**
 * Fold samples into a contribution map for one session.
 * @param {ReadonlyArray<object>} samples - Folded usage samples.
 * @param {(time: number) => string} formatDay - Local day formatter.
 * @param {(time: number) => string} [formatHour] - Local hour-of-day formatter.
 * @returns {Record<string, { fresh: number[], inherited: number[] }>} Contribution map;
 *   each side is `[input, output, cacheRead, cacheWrite, requests, decodeMs]`.
 */
export function contributeSamples(samples, formatDay, formatHour = () => 'unknown') {
  /** @type {Record<string, { fresh: number[], inherited: number[] }>} */
  const contribution = {}
  for (const sample of samples) {
    // Attempts that failed before the provider billed anything report a
    // zero-token usage sample; they are not requests worth counting.
    if (sample.input + sample.output + sample.cacheRead + sample.cacheWrite === 0) continue
    const day = formatDay(sample.time)
    const hour = formatHour(sample.time)
    const provider = sample.provider ?? 'unknown'
    const model = sample.model ?? 'unknown'
    const key = `${day}|${hour}|${provider}|${model}`
    const entry = contribution[key] ?? (contribution[key] = { fresh: [0, 0, 0, 0, 0, 0], inherited: [0, 0, 0, 0, 0, 0] })
    const bucket = sample.inherited ? entry.inherited : entry.fresh
    bucket[0] += sample.input
    bucket[1] += sample.output
    bucket[2] += sample.cacheRead
    bucket[3] += sample.cacheWrite
    bucket[4] += 1
    // Request wall clock, so a period can report its average tokens per second.
    bucket[5] += typeof sample.decodeMs === 'number' && sample.decodeMs > 0 ? sample.decodeMs : 0
  }
  return contribution
}

/**
 * Split a contribution key into its parts.
 *
 * The second field is the local **hour** of day (`00`–`23`); the daypart a row
 * belongs to is derived from it, so both the 时段 view and the per-hour
 * drilldown come from the same index.
 * @param {string} key - `day|hour|provider|model`.
 * @returns {{ day: string, hour: string, slot: string, provider: string, model: string }} Parsed parts.
 */
export function parseContributionKey(key) {
  const parts = key.split('|')
  const withHour = (day, hour, provider, model) => {
    const numeric = Number(hour)
    const valid = hour !== 'unknown' && Number.isInteger(numeric) && numeric >= 0 && numeric <= 23
    return {
      day,
      hour: valid ? String(numeric).padStart(2, '0') : 'unknown',
      slot: valid ? slotOfHour(numeric) : 'unknown',
      provider,
      model,
    }
  }
  if (parts.length >= 4) return withHour(parts[0], parts[1], parts.slice(2, -1).join('|'), parts[parts.length - 1])
  if (parts.length === 3) return withHour(parts[0], 'unknown', parts[1], parts[2])
  return withHour(key, 'unknown', 'unknown', 'unknown')
}

/**
 * Parse a `YYYY-MM-DD` string as a UTC-midnight date for pure calendar math.
 * @param {string} day - Local day string.
 * @returns {Date} UTC date at midnight.
 */
function utcDateOf(day) {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(Date.UTC(year, (month ?? 1) - 1, date ?? 1))
}

/**
 * Format a UTC date as `YYYY-MM-DD`.
 * @param {Date} date - UTC date.
 * @returns {string} Date string.
 */
function isoDay(date) {
  return date.toISOString().slice(0, 10)
}

/**
 * Monday of the ISO week containing `day`.
 * @param {string} day - Local day string.
 * @returns {Date} UTC date of that Monday.
 */
function mondayOf(day) {
  const date = utcDateOf(day)
  const offset = (date.getUTCDay() + 6) % 7
  date.setUTCDate(date.getUTCDate() - offset)
  return date
}

/**
 * ISO week number and its Monday/Sunday bounds.
 * @param {string} day - Local day string.
 * @returns {{ key: string, from: string, to: string }} Week descriptor.
 */
export function isoWeekOf(day) {
  const monday = mondayOf(day)
  const thursday = new Date(monday.getTime() + 3 * DAY_MS)
  const isoYear = thursday.getUTCFullYear()
  const firstThursday = new Date(Date.UTC(isoYear, 0, 4))
  const firstMonday = mondayOf(isoDay(firstThursday))
  const week = 1 + Math.round((monday.getTime() - firstMonday.getTime()) / (7 * DAY_MS))
  const sunday = new Date(monday.getTime() + 6 * DAY_MS)
  return {
    key: `${isoYear}-W${String(week).padStart(2, '0')}`,
    from: isoDay(monday),
    to: isoDay(sunday),
  }
}

/**
 * Bucket one stored day for the requested granularity.
 * @param {string} day - Local day string.
 * @param {'day'|'week'|'month'} granularity - Requested granularity.
 * @returns {{ key: string, from: string, to: string }} Bucket descriptor.
 */
export function bucketOf(day, granularity) {
  if (granularity === 'month') {
    const month = day.slice(0, 7)
    const [year, index] = month.split('-').map(Number)
    const last = new Date(Date.UTC(year, index, 0)).getUTCDate()
    return { key: month, from: `${month}-01`, to: `${month}-${String(last).padStart(2, '0')}` }
  }
  if (granularity === 'week') return isoWeekOf(day)
  return { key: day, from: day, to: day }
}

/**
 * Zeroed token bucket plus request count and request wall clock.
 * @returns {{ input: number, output: number, cacheRead: number, cacheWrite: number, requests: number, decodeMs: number }} Empty bucket.
 */
function emptyBucket() {
  return { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, requests: 0, decodeMs: 0 }
}

/**
 * Add one stored bucket array into a token bucket.
 * @param {object} target - Bucket to grow.
 * @param {number[]} value - `[input, output, cacheRead, cacheWrite, requests, decodeMs]`
 *   (the trailing duration is absent in caches written before it was recorded).
 * @returns {void}
 */
function addBucket(target, value) {
  target.input += value[0]
  target.output += value[1]
  target.cacheRead += value[2]
  target.cacheWrite += value[3]
  target.requests += value[4]
  target.decodeMs += typeof value[5] === 'number' && Number.isFinite(value[5]) ? value[5] : 0
}

/**
 * Clone a bucket.
 * @param {object} source - Bucket.
 * @returns {object} Detached bucket.
 */
function cloneBucket(source) {
  return {
    input: source.input,
    output: source.output,
    cacheRead: source.cacheRead,
    cacheWrite: source.cacheWrite,
    requests: source.requests,
    decodeMs: source.decodeMs,
  }
}

/**
 * Sum a fresh bucket and an optional inherited bucket into `included`.
 * @param {object} fresh - Fresh bucket.
 * @param {object} inherited - Inherited bucket.
 * @param {boolean} includeInherited - Whether to add the inherited bucket.
 * @returns {object} Included bucket.
 */
function combineBuckets(fresh, inherited, includeInherited) {
  if (!includeInherited) return cloneBucket(fresh)
  return {
    input: fresh.input + inherited.input,
    output: fresh.output + inherited.output,
    cacheRead: fresh.cacheRead + inherited.cacheRead,
    cacheWrite: fresh.cacheWrite + inherited.cacheWrite,
    requests: fresh.requests + inherited.requests,
    decodeMs: fresh.decodeMs + inherited.decodeMs,
  }
}

/**
 * Validate and normalize one summary query.
 * @param {URLSearchParams} params - Request query parameters.
 * @returns {object} Normalized query.
 */
export function parseSummaryQuery(params) {
  const granularity = ['day', 'week', 'month', 'slot', 'hour'].includes(params.get('granularity') ?? '')
    ? params.get('granularity')
    : 'day'
  const from = normalizeDay(params.get('from'))
  const to = normalizeDay(params.get('to'))
  const providers = splitList(params.get('providers'))
  const models = splitList(params.get('models'))
  const workspaces = splitList(params.get('workspaces'))
  const includeInherited = params.get('includeInherited') !== '0'
  return { granularity, from, to, providers, models, workspaces, includeInherited }
}

/**
 * Normalize one `YYYY-MM-DD` query value.
 * @param {string | null} value - Raw query value.
 * @returns {string | null} Validated day or null.
 */
function normalizeDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  return value
}

/**
 * Split a comma-separated filter list.
 * @param {string | null} value - Raw query value.
 * @returns {string[]} Values.
 */
function splitList(value) {
  if (typeof value !== 'string' || value.trim() === '') return []
  return value.split(',').map(item => item.trim()).filter(item => item !== '')
}

/**
 * Merge per-session contributions and aggregate one query.
 * @param {Iterable<{ cwd: string, contribution: Record<string, { fresh: number[], inherited: number[] }> }>} sessions - Indexed sessions.
 * @param {string} timeZone - Stored timezone of the contributions.
 * @param {object} query - Parsed summary query.
 * @returns {object} Summary payload.
 */
export function summarize(sessions, timeZone, query) {
  const totals = { fresh: emptyBucket(), inherited: emptyBucket() }
  /** @type {Map<string, { key: string, from: string, to: string, fresh: object, inherited: object }>} */
  const series = new Map()
  /** @type {Map<string, { provider: string, fresh: object, inherited: object }>} */
  const channels = new Map()
  /** @type {Map<string, { provider: string, model: string, fresh: object, inherited: object }>} */
  const models = new Map()
  /** @type {Map<string, { workspace: string, fresh: object, inherited: object }>} */
  const workspaces = new Map()
  const facets = { providers: new Set(), models: new Set(), workspaces: new Set() }

  for (const session of sessions) {
    const cwd = typeof session?.cwd === 'string' && session.cwd !== '' ? session.cwd : 'unknown'
    const contribution = session?.contribution ?? {}
    for (const [key, entry] of Object.entries(contribution)) {
      const { day, hour, slot, provider, model } = parseContributionKey(key)
      if (query.from !== null && day < query.from) continue
      if (query.to !== null && day > query.to) continue
      facets.providers.add(provider)
      facets.models.add(model)
      facets.workspaces.add(cwd)
      if (query.providers.length > 0 && !query.providers.includes(provider)) continue
      if (query.models.length > 0 && !query.models.includes(model)) continue
      if (query.workspaces.length > 0 && !query.workspaces.includes(cwd)) continue

      addBucket(totals.fresh, entry.fresh)
      addBucket(totals.inherited, entry.inherited)

      // Clock-slot and hour granularities ignore the day and report the parts of
      // the day across the whole range, so one bar answers "when do I spend most"
      // and the drilldown answers the same question per clock hour.
      const bucket = query.granularity === 'slot'
        ? { key: slot, from: query.from, to: query.to }
        : query.granularity === 'hour'
          ? { key: hour, from: query.from, to: query.to }
          : bucketOf(day, query.granularity)
      let bucketRow = series.get(bucket.key)
      if (bucketRow === undefined) {
        bucketRow = { key: bucket.key, from: bucket.from, to: bucket.to, fresh: emptyBucket(), inherited: emptyBucket() }
        series.set(bucket.key, bucketRow)
      }
      addBucket(bucketRow.fresh, entry.fresh)
      addBucket(bucketRow.inherited, entry.inherited)

      let channelRow = channels.get(provider)
      if (channelRow === undefined) {
        channelRow = { provider, fresh: emptyBucket(), inherited: emptyBucket() }
        channels.set(provider, channelRow)
      }
      addBucket(channelRow.fresh, entry.fresh)
      addBucket(channelRow.inherited, entry.inherited)

      const modelKey = `${provider}\u0000${model}`
      let modelRow = models.get(modelKey)
      if (modelRow === undefined) {
        modelRow = { provider, model, fresh: emptyBucket(), inherited: emptyBucket() }
        models.set(modelKey, modelRow)
      }
      addBucket(modelRow.fresh, entry.fresh)
      addBucket(modelRow.inherited, entry.inherited)

      let workspaceRow = workspaces.get(cwd)
      if (workspaceRow === undefined) {
        workspaceRow = { workspace: cwd, fresh: emptyBucket(), inherited: emptyBucket() }
        workspaces.set(cwd, workspaceRow)
      }
      addBucket(workspaceRow.fresh, entry.fresh)
      addBucket(workspaceRow.inherited, entry.inherited)
    }
  }

  const includeInherited = query.includeInherited
  // A daypart view keeps all four buckets even when one has no data, so the
  // chart does not change shape between ranges. An entirely empty result stays
  // empty and is reported as "no data" by the panel.
  if (query.granularity === 'slot' && series.size > 0) {
    for (const id of CLOCK_SLOT_ORDER) {
      if (series.has(id)) continue
      series.set(id, { key: id, from: query.from, to: query.to, fresh: emptyBucket(), inherited: emptyBucket() })
    }
  }
  // The hourly drilldown always plots a full day, so a quiet hour is a zero
  // point on the line instead of a missing gap.
  if (query.granularity === 'hour' && series.size > 0) {
    for (const hour of HOUR_ORDER) {
      if (series.has(hour)) continue
      series.set(hour, { key: hour, from: query.from, to: query.to, fresh: emptyBucket(), inherited: emptyBucket() })
    }
  }
  const decorate = (row) => ({
    ...row,
    included: combineBuckets(row.fresh, row.inherited, includeInherited),
  })

  const seriesRows = [...series.values()]
    .sort((left, right) => (query.granularity === 'slot'
      ? slotRank(left.key) - slotRank(right.key)
      : query.granularity === 'hour' ? hourRank(left.key) - hourRank(right.key) : left.key.localeCompare(right.key)))
    .map(decorate)
  const channelRows = [...channels.values()]
    .sort((left, right) => compareTotals(right, left, includeInherited))
    .map(decorate)
  const modelRows = [...models.values()]
    .sort((left, right) => compareTotals(right, left, includeInherited))
    .map(decorate)
  const workspaceRows = [...workspaces.values()]
    .sort((left, right) => compareTotals(right, left, includeInherited))
    .map(decorate)

  return {
    granularity: query.granularity,
    from: query.from,
    to: query.to,
    includeInherited,
    timeZone,
    totals: {
      fresh: totals.fresh,
      inherited: totals.inherited,
      included: combineBuckets(totals.fresh, totals.inherited, includeInherited),
    },
    series: seriesRows,
    byChannel: channelRows,
    byModel: modelRows,
    byWorkspace: workspaceRows,
    facets: {
      providers: [...facets.providers].sort(),
      models: [...facets.models].sort(),
      workspaces: [...facets.workspaces].sort(),
    },
  }
}

/**
 * Position of one clock slot in display order; unknown slots sort last.
 * @param {string} key - Slot id.
 * @returns {number} Rank.
 */
function slotRank(key) {
  const index = CLOCK_SLOT_ORDER.indexOf(key)
  return index === -1 ? CLOCK_SLOT_ORDER.length : index
}

/**
 * Position of one hour in display order; unknown hours sort last.
 * @param {string} key - Two-digit hour.
 * @returns {number} Rank.
 */
function hourRank(key) {
  const hour = Number(key)
  return Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : 99
}

/**
 * Compare two aggregated rows by their included token volume.
 * @param {object} left - Row with fresh/inherited buckets.
 * @param {object} right - Row with fresh/inherited buckets.
 * @param {boolean} includeInherited - Whether inherited tokens count.
 * @returns {number} Sort order.
 */
function compareTotals(left, right, includeInherited) {
  const volume = (row) => totalOf(row.fresh) + (includeInherited ? totalOf(row.inherited) : 0)
  return volume(left) - volume(right)
}

/**
 * Sum one bucket's tokens (requests excluded).
 * @param {object} bucket - Token bucket.
 * @returns {number} Token total.
 */
export function totalOf(bucket) {
  return bucket.input + bucket.output + bucket.cacheRead + bucket.cacheWrite
}
