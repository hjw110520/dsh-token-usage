import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  bucketOf, contributeSamples, createDayFormatter, createHourFormatter, parseContributionKey, parseSummaryQuery,
  slotOfHour, summarize, totalOf,
} from '../lib/summary.js'

const sample = (time, provider, model, input, output, cacheRead = 0, inherited = false) => ({
  time, provider, model, input, output, cacheRead, cacheWrite: 0, inherited,
})

const contributionOf = (samples, formatDay) => contributeSamples(samples, formatDay)

/** One indexed session entry around a contribution map. */
const sessionOf = (contribution, cwd = 'C:/ws') => ({ cwd, contribution })

/** Summarize plain contribution maps, all attributed to the same workspace. */
const summaryOf = (maps, timeZone, query) => summarize(maps.map(map => sessionOf(map)), timeZone, query)

test('formats days under the configured timezone', () => {
  const format = createDayFormatter('Asia/Shanghai')
  assert.equal(format(Date.UTC(2026, 9, 31, 16, 0, 0)), '2026-11-01')
  assert.equal(format(Date.UTC(2026, 9, 31, 15, 59, 0)), '2026-10-31')
})

test('buckets days into ISO weeks and calendar months', () => {
  assert.deepEqual(bucketOf('2026-10-28', 'week'), { key: '2026-W44', from: '2026-10-26', to: '2026-11-01' })
  assert.deepEqual(bucketOf('2026-01-01', 'week'), { key: '2026-W01', from: '2025-12-29', to: '2026-01-04' })
  assert.deepEqual(bucketOf('2026-02-10', 'month'), { key: '2026-02', from: '2026-02-01', to: '2026-02-28' })
  assert.deepEqual(bucketOf('2026-10-28', 'day'), { key: '2026-10-28', from: '2026-10-28', to: '2026-10-28' })
})

test('skips zero-token samples', () => {
  const format = createDayFormatter('UTC')
  const contribution = contributionOf([
    { ...sample(Date.UTC(2026, 9, 1), 'p', 'm', 0, 0), inherited: false },
    sample(Date.UTC(2026, 9, 1), 'p', 'm', 5, 1),
  ], format)
  assert.equal(Object.values(contribution)[0].fresh[4], 1)
})

test('summarizes totals, series, channels, and models with filters', () => {
  const format = createDayFormatter('UTC')
  const contributions = [
    contributionOf([
      sample(Date.UTC(2026, 9, 1, 12), 'alpha', 'm1', 10, 1),
      sample(Date.UTC(2026, 9, 2, 12), 'alpha', 'm1', 20, 2),
      sample(Date.UTC(2026, 9, 8, 12), 'beta', 'm2', 30, 3),
    ], format),
    contributionOf([
      sample(Date.UTC(2026, 9, 1, 13), 'alpha', 'm1', 100, 10, 0, true),
    ], format),
  ]
  const query = parseSummaryQuery(new URLSearchParams({
    granularity: 'week',
    from: '2026-10-01',
    to: '2026-10-31',
    includeInherited: '1',
  }))
  const summary = summaryOf(contributions, 'UTC', query)
  assert.equal(totalOf(summary.totals.fresh), 66)
  assert.equal(totalOf(summary.totals.inherited), 110)
  assert.equal(totalOf(summary.totals.included), 176)
  assert.equal(summary.totals.included.requests, 4)
  assert.deepEqual(summary.facets.providers, ['alpha', 'beta'])
  assert.deepEqual(summary.series.map(row => row.key), ['2026-W40', '2026-W41'])
  assert.equal(totalOf(summary.series[0].included), 143)
  assert.equal(summary.byChannel[0].provider, 'alpha')
  assert.equal(summary.byModel.length, 2)

  const filtered = summaryOf(contributions, 'UTC', parseSummaryQuery(new URLSearchParams({
    granularity: 'month', from: '2026-10-01', to: '2026-10-31', providers: 'beta',
  })))
  assert.equal(totalOf(filtered.totals.included), 33)
  assert.deepEqual(filtered.facets.providers, ['alpha', 'beta'])
})

test('excludes inherited tokens unless requested', () => {
  const format = createDayFormatter('UTC')
  const contributions = [contributionOf([
    sample(Date.UTC(2026, 9, 1, 12), 'a', 'm', 10, 1, 0, true),
  ], format)]
  const excluded = summaryOf(contributions, 'UTC', parseSummaryQuery(new URLSearchParams({ from: '2026-10-01', to: '2026-10-31', includeInherited: '0' })))
  const included = summaryOf(contributions, 'UTC', parseSummaryQuery(new URLSearchParams({ from: '2026-10-01', to: '2026-10-31', includeInherited: '1' })))
  assert.equal(totalOf(excluded.totals.included), 0)
  assert.equal(totalOf(included.totals.included), 11)
})

test('normalizes query defaults and filter lists', () => {
  const query = parseSummaryQuery(new URLSearchParams({ granularity: 'quarter', providers: ' a , b ,' }))
  assert.equal(query.granularity, 'day')
  assert.deepEqual(query.providers, ['a', 'b'])
  assert.equal(query.includeInherited, true)
  assert.equal(parseSummaryQuery(new URLSearchParams({ granularity: 'slot' })).granularity, 'slot')
})

test('stores the local hour of day and derives the daypart from it', () => {
  const format = createHourFormatter('Asia/Shanghai')
  const localHour = (hour) => Date.UTC(2026, 10, 1, hour) - 8 * 3_600_000
  assert.equal(format(localHour(0)), '00')
  assert.equal(format(localHour(6)), '06')
  assert.equal(format(localHour(23)), '23')
  assert.equal(slotOfHour(0), 'midnight')
  assert.equal(slotOfHour(5), 'midnight')
  assert.equal(slotOfHour(6), 'morning')
  assert.equal(slotOfHour(11), 'morning')
  assert.equal(slotOfHour(12), 'afternoon')
  assert.equal(slotOfHour(17), 'afternoon')
  assert.equal(slotOfHour(18), 'evening')
  assert.equal(slotOfHour(23), 'evening')
})

test('keeps clock hours apart in the contribution map', () => {
  const contribution = contributeSamples([
    sample(Date.UTC(2026, 9, 1, 9), 'p', 'm', 5, 0),
    sample(Date.UTC(2026, 9, 1, 13), 'p', 'm', 7, 0),
  ], createDayFormatter('UTC'), createHourFormatter('UTC'))
  assert.deepEqual(Object.keys(contribution).sort(), [
    '2026-10-01|09|p|m',
    '2026-10-01|13|p|m',
  ])
  assert.deepEqual(parseContributionKey('2026-10-01|13|p|m'), {
    day: '2026-10-01', hour: '13', slot: 'afternoon', provider: 'p', model: 'm',
  })
})

test('aggregates the four dayparts in waking order without losing day buckets', () => {
  const contributions = [contributeSamples([
    sample(Date.UTC(2026, 9, 1, 9), 'p', 'm', 10, 0),
    sample(Date.UTC(2026, 9, 1, 14), 'p', 'm', 20, 0),
    sample(Date.UTC(2026, 9, 2, 20), 'p', 'm', 30, 0),
    sample(Date.UTC(2026, 9, 3, 3), 'p', 'm', 40, 0),
  ], createDayFormatter('UTC'), createHourFormatter('UTC'))]
  const range = { from: '2026-10-01', to: '2026-10-31' }

  const dayparts = summaryOf(contributions, 'UTC', parseSummaryQuery(new URLSearchParams({ granularity: 'slot', ...range })))
  assert.deepEqual(dayparts.series.map(row => row.key), ['morning', 'afternoon', 'evening', 'midnight'])
  assert.deepEqual(dayparts.series.map(row => totalOf(row.included)), [10, 20, 30, 40])
  assert.equal(dayparts.totals.included.requests, 4)

  const days = summaryOf(contributions, 'UTC', parseSummaryQuery(new URLSearchParams({ granularity: 'day', ...range })))
  assert.deepEqual(days.series.map(row => row.key), ['2026-10-01', '2026-10-02', '2026-10-03'])
  assert.deepEqual(days.series.map(row => totalOf(row.included)), [30, 30, 40])

  const oneDay = summaryOf(contributions, 'UTC', parseSummaryQuery(new URLSearchParams({
    granularity: 'slot', from: '2026-10-01', to: '2026-10-01',
  })))
  assert.deepEqual(oneDay.series.map(row => row.key), ['morning', 'afternoon', 'evening', 'midnight'])
  assert.deepEqual(oneDay.series.map(row => totalOf(row.included)), [10, 20, 0, 0])

  const empty = summaryOf(contributions, 'UTC', parseSummaryQuery(new URLSearchParams({
    granularity: 'slot', from: '2026-01-01', to: '2026-01-31',
  })))
  assert.deepEqual(empty.series, [])
})

test('reports a full day of hourly buckets for the drilldown', () => {
  const contributions = [contributeSamples([
    sample(Date.UTC(2026, 9, 1, 9), 'p', 'm', 10, 0),
    sample(Date.UTC(2026, 9, 1, 9, 30), 'p', 'm', 5, 0),
    sample(Date.UTC(2026, 9, 2, 14), 'p', 'm', 20, 0),
  ], createDayFormatter('UTC'), createHourFormatter('UTC'))]

  const hours = summaryOf(contributions, 'UTC', parseSummaryQuery(new URLSearchParams({
    granularity: 'hour', from: '2026-10-01', to: '2026-10-31',
  })))
  // Always 24 points, in clock order, so a quiet hour is a zero on the line.
  assert.equal(hours.series.length, 24)
  assert.equal(hours.series[0].key, '00')
  assert.equal(hours.series[23].key, '23')
  assert.deepEqual(hours.series.map(row => totalOf(row.included)), [
    ...Array.from({ length: 9 }, () => 0), 15, ...Array.from({ length: 4 }, () => 0), 20, ...Array.from({ length: 9 }, () => 0),
  ])
  assert.equal(hours.series.reduce((sum, row) => sum + totalOf(row.included), 0), 35)

  // One drilldown day keeps the hours of that day only.
  const oneDay = summaryOf(contributions, 'UTC', parseSummaryQuery(new URLSearchParams({
    granularity: 'hour', from: '2026-10-01', to: '2026-10-01',
  })))
  assert.equal(oneDay.series.length, 24)
  assert.equal(oneDay.series.find(row => row.key === '09').included.requests, 2)
  assert.equal(totalOf(oneDay.series.find(row => row.key === '14').included), 0)

  const nothing = summaryOf(contributions, 'UTC', parseSummaryQuery(new URLSearchParams({
    granularity: 'hour', from: '2026-01-01', to: '2026-01-31',
  })))
  assert.deepEqual(nothing.series, [])
})

test('breaks sessions down by workspace and filters on it', () => {
  const format = createDayFormatter('UTC')
  const sessions = [
    sessionOf(contributionOf([sample(Date.UTC(2026, 9, 1, 12), 'p', 'm', 10, 0)], format), 'D:/ws/alpha'),
    sessionOf(contributionOf([sample(Date.UTC(2026, 9, 2, 12), 'p', 'm', 30, 0)], format), 'D:/ws/beta'),
    sessionOf({}, 'D:/ws/never-used'),
  ]
  const range = { from: '2026-10-01', to: '2026-10-31' }

  const all = summarize(sessions, 'UTC', parseSummaryQuery(new URLSearchParams(range)))
  assert.deepEqual(all.byWorkspace.map(row => row.workspace), ['D:/ws/beta', 'D:/ws/alpha'])
  assert.deepEqual(all.byWorkspace.map(row => totalOf(row.included)), [30, 10])
  assert.deepEqual(all.facets.workspaces, ['D:/ws/alpha', 'D:/ws/beta'])

  const onlyAlpha = summarize(sessions, 'UTC', parseSummaryQuery(new URLSearchParams({
    ...range, workspaces: 'D:/ws/alpha',
  })))
  assert.equal(totalOf(onlyAlpha.totals.included), 10)
  assert.deepEqual(onlyAlpha.byWorkspace.map(row => row.workspace), ['D:/ws/alpha'])
  // Facets stay complete so the panel can always offer the other workspaces.
  assert.deepEqual(onlyAlpha.facets.workspaces, ['D:/ws/alpha', 'D:/ws/beta'])

  const unknown = summarize([sessionOf({
    '2026-10-01|09|p|m': { fresh: [5, 0, 0, 0, 1], inherited: [0, 0, 0, 0, 0] },
  }, '')], 'UTC', parseSummaryQuery(new URLSearchParams(range)))
  assert.deepEqual(unknown.byWorkspace.map(row => row.workspace), ['unknown'])
})

test('carries generation time into every bucket', () => {
  const format = createDayFormatter('UTC')
  const withTime = (time, output, decodeMs) => ({ ...sample(time, 'p', 'm', 10, output), decodeMs })
  const contribution = contributionOf([
    withTime(Date.UTC(2026, 9, 1, 8), 100, 2_000),
    withTime(Date.UTC(2026, 9, 1, 9), 300, 3_000),
  ], format)
  assert.equal(Object.values(contribution)[0].fresh[5], 5_000)

  const summary = summaryOf([contribution], 'UTC', parseSummaryQuery(new URLSearchParams({
    granularity: 'day', from: '2026-10-01', to: '2026-10-31', includeInherited: '1',
  })))
  assert.equal(summary.totals.included.decodeMs, 5_000)
  assert.equal(summary.series[0].included.decodeMs, 5_000)
  // 400 output tokens over 5 s of generation.
  assert.equal(summary.series[0].included.output, 400)
  assert.equal(summary.series[0].included.output / (summary.series[0].included.decodeMs / 1000), 80)
})

test('tolerates contribution rows written before generation time existed', () => {
  const legacy = { '2026-10-01|09|p|m': { fresh: [5, 2, 0, 0, 1], inherited: [0, 0, 0, 0, 0] } }
  const summary = summaryOf([legacy], 'UTC', parseSummaryQuery(new URLSearchParams({
    granularity: 'day', from: '2026-10-01', to: '2026-10-31',
  })))
  assert.equal(summary.series[0].included.decodeMs, 0)
  assert.equal(totalOf(summary.series[0].included), 7)
})
