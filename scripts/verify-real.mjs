/**
 * Real-data verification harness for the token-usage index.
 *
 * Runs the same scan, fold, and aggregation the host plugin uses against the
 * local DSH homes, writes its cache beside this script, and prints the monthly
 * totals plus the October acceptance numbers. It never writes into a DSH home.
 *
 * Usage: node scripts/verify-real.mjs [dshHome]
 */

import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createUsageStore } from '../lib/store.js'
import { resolveDshHome } from '../lib/scan.js'
import { totalOf } from '../lib/summary.js'

const here = dirname(fileURLToPath(import.meta.url))
const dshHome = process.argv[2] ?? process.env.DSH_HOME ?? resolveDshHome()
const cachePath = join(here, '..', '.verify-cache.json')

const store = createUsageStore({ dshHome, cachePath })
console.log(`[verify] dshHome=${dshHome}`)
console.log(`[verify] cache=${cachePath}`)
const started = Date.now()
await store.scanNow({})
const elapsed = Date.now() - started
const status = store.getStatus()
console.log(`[verify] scanned ${status.sessions} sessions in ${(elapsed / 1000).toFixed(1)}s, ${status.errors} read errors`)
for (const root of status.roots) console.log(`[verify] root ${root.kind}: ${root.dir}`)
if (status.errorSamples.length > 0) console.log('[verify] errors:', status.errorSamples)

const params = (month) => new URLSearchParams({
  granularity: 'month',
  from: `${month}-01`,
  to: `${month}-31`,
  includeInherited: '1',
})
for (const month of ['2026-08', '2026-09', '2026-10', '2026-11']) {
  const summary = store.getSummary(params(month))
  console.log(
    `[verify] ${month} total=${summary.totals.included && totalOf(summary.totals.included)}`,
    `fresh=${totalOf(summary.totals.fresh)}`,
    `inherited=${totalOf(summary.totals.inherited)}`,
    `requests=${summary.totals.included?.requests ?? 0}`,
  )
}

const october = store.getSummary(new URLSearchParams({
  granularity: 'month',
  from: '2026-10-01',
  to: '2026-10-31',
  includeInherited: '1',
}))
const octoberTotal = totalOf(october.totals.included)
const octoberFresh = totalOf(october.totals.fresh)
const octoberInherited = totalOf(october.totals.inherited)
const requests = october.totals.included.requests
const dayparts = store.getSummary(new URLSearchParams({
  granularity: 'slot',
  from: '2026-10-01',
  to: '2026-10-31',
  includeInherited: '1',
}))
const daypartSum = dayparts.series.reduce((sum, row) => sum + totalOf(row.included), 0)
const daypartKeys = dayparts.series.map(row => row.key).join(',')
console.log('\n[verify] October 2026 by daypart')
for (const row of dayparts.series) {
  console.log(`  ${row.key.padEnd(10)} ${String(totalOf(row.included)).padStart(12)}  requests=${row.included.requests}`)
}
console.log(`  sum ${daypartSum} (<- must equal the October total)`)

const workspaceSum = october.byWorkspace.reduce((sum, row) => sum + totalOf(row.included), 0)
console.log('\n[verify] October 2026 by workspace (top 8)')
for (const row of october.byWorkspace.slice(0, 8)) {
  console.log(`  ${String(totalOf(row.included)).padStart(12)}  requests=${String(row.included.requests).padStart(6)}  ${row.workspace}`)
}
console.log(`  ${october.byWorkspace.length} workspaces, sum ${workspaceSum} (<- must equal the October total)`)

// The hourly drilldown: one clock day, and its hours must add up to the daypart
// totals the panel shows next to it.
const hourly = store.getSummary(new URLSearchParams({
  granularity: 'hour',
  from: '2026-10-01',
  to: '2026-10-31',
  includeInherited: '1',
}))
const hourlySum = hourly.series.reduce((sum, row) => sum + totalOf(row.included), 0)
console.log('\n[verify] October 2026 by hour of day')
for (const row of hourly.series) {
  console.log(`  ${row.key}:00  ${String(totalOf(row.included)).padStart(12)}  requests=${String(row.included.requests).padStart(6)}`)
}
console.log(`  ${hourly.series.length} hours, sum ${hourlySum} (<- must equal the October total)`)
const hourSum = (from, to) => hourly.series
  .filter(row => Number(row.key) >= from && Number(row.key) <= to)
  .reduce((sum, row) => sum + totalOf(row.included), 0)
const slotTotals = Object.fromEntries(dayparts.series.map(row => [row.key, totalOf(row.included)]))
const slotMatches = hourSum(6, 11) === slotTotals.morning
  && hourSum(12, 17) === slotTotals.afternoon
  && hourSum(18, 23) === slotTotals.evening
  && hourSum(0, 5) === slotTotals.midnight
console.log(`  hour groups match the four dayparts: ${slotMatches}`)
const peakHour = hourly.series.reduce((best, row) => (totalOf(row.included) > totalOf(best.included) ? row : best), hourly.series[0])
console.log(`  busiest hour ${peakHour.key}:00 (${formatPeak(totalOf(peakHour.included))})`)

function formatPeak(value) {
  return `${value} tokens`
}

const expected = {
  total: 2_949_098_386,
  fresh: 2_555_600_598,
  inherited: 393_497_788,
  requests: 15_226,
}

// Generation rate: output tokens over the time the harness spent streaming them.
const octoberDecodeMs = october.totals.included.decodeMs
const octoberOutput = october.totals.included.output
const octoberTps = octoberDecodeMs > 0 ? octoberOutput / (octoberDecodeMs / 1000) : 0
console.log('\n[verify] October 2026 token rate')
console.log(`  output     ${octoberOutput}`)
console.log(`  decode     ${(octoberDecodeMs / 1000).toFixed(0)}s across ${requests} requests`)
console.log(`  average    ${octoberTps.toFixed(1)} tok/s`)
for (const row of dayparts.series) {
  const tps = row.included.decodeMs > 0 ? row.included.output / (row.included.decodeMs / 1000) : 0
  console.log(`  ${row.key.padEnd(10)} ${tps.toFixed(1).padStart(8)} tok/s   output=${row.included.output}`)
}

console.log('\n[verify] October 2026')
console.log(`  total      ${octoberTotal}   expected ${expected.total}`)
console.log(`  fresh      ${octoberFresh}   expected ${expected.fresh}`)
console.log(`  inherited  ${octoberInherited}   expected ${expected.inherited}`)
console.log(`  requests   ${requests}   expected ${expected.requests}`)
const within = (actual, want) => Math.abs(actual - want) <= want * 0.001
const pass = within(octoberTotal, expected.total)
  && within(octoberFresh, expected.fresh)
  && within(octoberInherited, expected.inherited)
  && within(requests, expected.requests)
  && daypartSum === octoberTotal
  && daypartKeys === 'morning,afternoon,evening,midnight'
  && workspaceSum === octoberTotal
  && hourly.series.length === 24 && hourlySum === octoberTotal && slotMatches
  && octoberTps > 0 && octoberTps < 1000
console.log(pass ? '\n[verify] PASS (within 0.1%)' : '\n[verify] FAIL')
if (!pass) process.exitCode = 1
