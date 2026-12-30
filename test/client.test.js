import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')

/**
 * Execute the browser bundle in a stubbed browser context.
 * @param {object} hooks - Scripted hook state.
 * @returns {object} Captured bundle exports plus registration records.
 */
function loadBundle(hooks = {}) {
  const states = Array.isArray(hooks.states) ? [...hooks.states] : []
  const effects = []
  const setCalls = []
  let cursor = 0
  const React = {
    createElement(type, props, ...children) {
      return { type, props: { ...(props ?? {}), children } }
    },
    useState(initial) {
      const index = cursor++
      const value = index < states.length ? states[index] : (typeof initial === 'function' ? initial() : initial)
      return [value, (next) => { setCalls.push({ index, next }) }]
    },
    useEffect(callback) { effects.push(callback) },
    useRef(value) { return { current: value } },
  }
  const document = {
    getElementById() { return null },
    createElement() { return { id: '', textContent: '' } },
    head: { appendChild() {} },
    documentElement: { appendChild() {} },
  }
  let registration
  const window = {
    __ModuleLoader__: {
      load(entry) { registration = entry },
    },
    localStorage: hooks.localStorage ?? undefined,
  }
  const fetches = []
  const fetchStub = hooks.fetch ?? (() => Promise.reject(new Error('fetch not used in this test')))
  const context = {
    window,
    document,
    React,
    fetch: (url, options) => { fetches.push(String(url)); return fetchStub(url, options) },
    URLSearchParams,
    AbortController,
    setTimeout,
    clearTimeout,
    Intl,
    console,
    Date,
    Math,
    Number,
    String,
    Object,
    Array,
    Promise,
    JSON,
  }
  runInNewContext(source, context)
  assert.ok(registration, 'bundle registers itself with the module loader')
  const exports = registration.factory(specifier => {
    if (specifier === 'react') return React
    throw new Error(`unexpected external ${specifier}`)
  })
  return { registration, exports, effects, setCalls, fetches }
}

/**
 * Register the bundle and return the page component.
 * @param {object} bundle - Result of loadBundle.
 * @returns {Function} Page component.
 */
function pageOf(bundle) {
  const panels = []
  bundle.exports.apply({
    effect(callback) { return callback() },
    locale: { register: () => () => {}, bind: () => key => key },
    slots: {
      inject(slot, callback) { return callback() },
      register(options, component) { panels.push(component); return () => {} },
    },
  })
  return panels[0]
}

/**
 * Collect the `className` of every rendered node that carries one.
 * @param {any} node - Rendered tree.
 * @returns {string[]} Class names.
 */
function classNames (node) {
  const found = []
  anyNode(node, candidate => {
    if (typeof candidate?.props?.className === 'string' && candidate.props.className !== '') found.push(candidate.props.className)
    return false
  })
  return found
}

/**
 * Walk a rendered element tree.
 * @param {any} node - Element node.
 * @param {(value: any) => boolean} visit - Predicate.
 * @returns {boolean} Whether the predicate matched.
 */
function anyNode(node, visit) {
  if (node === null || node === undefined) return false
  if (visit(node)) return true
  if (Array.isArray(node)) return node.some(child => anyNode(child, visit))
  if (typeof node !== 'object') return false
  return anyNode(node.props?.children, visit)
}

test('registers a main panel, a sidebar icon, and dictionaries', () => {
  const { registration, exports } = loadBundle()
  assert.equal(registration.id, 'dsh-token-usage')
  assert.equal(Array.from(exports.inject).join(','), 'slots,layout,locale')

  const panels = []
  const sidebar = []
  const locales = []
  const ctx = {
    effect(callback) { return callback() },
    locale: {
      register(namespace, dicts) { locales.push([namespace, dicts]); return () => {} },
      bind() { return key => key },
    },
    slots: {
      inject(slot, callback) { return callback() },
      register(options, component) {
        if (options.name === 'main') panels.push(options)
        if (options.name === 'sidebar.panellist') sidebar.push([options, component])
        return () => {}
      },
    },
  }
  exports.apply(ctx)
  assert.equal(locales[0][0], 'dsh-token-usage')
  assert.ok(locales[0][1].zh['panel.label'])
  assert.ok(locales[0][1].en['panel.label'])
  assert.equal(panels.length, 1)
  assert.equal(panels[0].name, 'main')
  assert.equal(panels[0].key, 'token-usage')
  assert.equal(sidebar[0][0].id, 'token-usage')
  assert.equal(sidebar[0][0].label(), 'panel.label')
})

test('renders the empty state before the first response', () => {
  const { exports } = loadBundle()
  const panels = []
  exports.apply({
    effect(callback) { return callback() },
    locale: { register: () => () => {}, bind: () => key => key },
    slots: {
      inject(slot, callback) { return callback() },
      register(options, component) { panels.push(component); return () => {} },
    },
  })
  const Page = panels[0]
  const tree = Page({ t: key => key })
  assert.equal(tree.props.className, 'dtu-page')
  assert.ok(anyNode(tree, node => node?.props?.className === 'dtu-head'))
})

test('renders summary data, tables, and the included basis', () => {
  const bucket = (input, output, cacheRead, requests) => ({ input, output, cacheRead, cacheWrite: 0, requests })
  const summary = {
    granularity: 'month',
    from: '2026-10-01',
    to: '2026-10-31',
    includeInherited: false,
    timeZone: 'Asia/Shanghai',
    totals: {
      fresh: bucket(100, 10, 1000, 3),
      inherited: bucket(50, 5, 500, 1),
      included: bucket(100, 10, 1000, 3),
    },
    series: [
      { key: '2026-10', from: '2026-10-01', to: '2026-10-31', fresh: bucket(100, 10, 1000, 3), inherited: bucket(50, 5, 500, 1), included: bucket(100, 10, 1000, 3) },
    ],
    byChannel: [
      { provider: 'alpha', fresh: bucket(100, 10, 1000, 3), inherited: bucket(50, 5, 500, 1), included: bucket(100, 10, 1000, 3) },
    ],
    byModel: [
      { provider: 'alpha', model: 'm1', fresh: bucket(100, 10, 1000, 3), inherited: bucket(50, 5, 500, 1), included: bucket(100, 10, 1000, 3) },
    ],
    facets: { providers: ['alpha'], models: ['m1'] },
  }
  const status = {
    active: false, phase: 'idle', processed: 1, total: 1, errors: 0, indexedAt: 1793692549694,
    sessions: 1, roots: [{ kind: 'current', dir: 'C:/dsh' }], timeZone: 'Asia/Shanghai', cachePath: 'x',
  }
  const { exports } = loadBundle({
    states: ['month', 'this-month', [], [], false, summary, status, null, false, false, false, null, 0, 0],
  })
  const panels = []
  exports.apply({
    effect(callback) { return callback() },
    locale: { register: () => () => {}, bind: () => key => key },
    slots: {
      inject(slot, callback) { return callback() },
      register(options, component) { panels.push(component); return () => {} },
    },
  })
  const Page = panels[0]
  const tree = Page({ t: key => key })
  const text = JSON.stringify(tree)
  assert.ok(text.includes('dtu-cards'))
  assert.ok(text.includes('alpha'))
  assert.ok(text.includes('dtu-chart'))
  assert.ok(text.includes('card.total'))
})

test('renders the indexed-but-empty state', () => {
  const status = {
    active: false, phase: 'idle', processed: 0, total: 0, errors: 0, indexedAt: 0,
    sessions: 0, roots: [], timeZone: 'UTC', cachePath: 'x',
  }
  const { exports } = loadBundle({ states: ['day', 'this-month', [], [], false, null, status, null, false, false, false, null, 0, 0] })
  const panels = []
  exports.apply({
    effect(callback) { return callback() },
    locale: { register: () => () => {}, bind: () => key => key },
    slots: {
      inject(slot, callback) { return callback() },
      register(options, component) { panels.push(component); return () => {} },
    },
  })
  const Page = panels[0]
  const tree = Page({ t: key => key })
  assert.ok(anyNode(tree, node => node?.props?.className === 'dtu-empty'))
})

/**
 * In-memory localStorage stand-in.
 * @param {object} [seed] - Initial entries.
 * @returns {object} Storage-like object with its backing map.
 */
function fakeStorage(seed = {}) {
  const backing = new Map(Object.entries(seed))
  return {
    backing,
    getItem(key) { return backing.has(key) ? backing.get(key) : null },
    setItem(key, value) { backing.set(key, String(value)) },
    removeItem(key) { backing.delete(key) },
  }
}

/**
 * Text of every active filter pill / chip.
 * @param {any} tree - Rendered tree.
 * @returns {string[]} Sorted labels.
 */
function activeFilters(tree) {
  const found = []
  anyNode(tree, node => {
    if (node?.props?.className === 'active') found.push(node.props.children[0])
    if (node?.props?.className === 'dtu-chip active') found.push(node.props.children[0])
    return false
  })
  return found.sort()
}

test('starts from the filters left behind by the previous visit', () => {
  const localStorage = fakeStorage({
    'dsh-token-usage/filters': JSON.stringify({
      granularity: 'month',
      preset: 'last-month',
      providers: ['beta'],
      models: ['m9'],
      includeInherited: true,
    }),
  })
  const bundle = loadBundle({ localStorage })
  const tree = pageOf(bundle)({ t: key => key })
  assert.deepEqual(activeFilters(tree), ['beta', 'granularity.month', 'm9', 'range.lastMonth'])
  assert.ok(anyNode(tree, node => node?.props?.type === 'checkbox' && node.props.checked === true))
})

test('falls back to the defaults when the stored selection is unusable', () => {
  for (const stored of ['{oops', JSON.stringify({ granularity: 'year', preset: 'yesterday', providers: 'beta' })]) {
    const bundle = loadBundle({ localStorage: fakeStorage({ 'dsh-token-usage/filters': stored }) })
    const tree = pageOf(bundle)({ t: key => key })
    assert.deepEqual(activeFilters(tree), ['granularity.day', 'range.thisMonth'])
    assert.ok(anyNode(tree, node => node?.props?.type === 'checkbox' && node.props.checked === false))
  }
})

test('writes the selection back so the next visit restores it', () => {
  const localStorage = fakeStorage()
  const never = () => new Promise(() => {})
  const bundle = loadBundle({ localStorage, fetch: never })
  pageOf(bundle)({ t: key => key })
  for (const effect of bundle.effects) effect()
  assert.deepEqual(JSON.parse(localStorage.getItem('dsh-token-usage/filters')), {
    granularity: 'day',
    preset: 'this-month',
    from: '',
    to: '',
    providers: [],
    models: [],
    workspaces: [],
    includeInherited: false,
  })

  const next = loadBundle({ localStorage })
  assert.deepEqual(activeFilters(pageOf(next)({ t: key => key })), ['granularity.day', 'range.thisMonth'])
})

test('renders the four dayparts of the slot granularity', () => {
  const bucket = (input, requests) => ({ input, output: 0, cacheRead: 0, cacheWrite: 0, requests })
  const rows = ['morning', 'afternoon', 'evening', 'midnight'].map((key, index) => ({
    key, from: null, to: null, fresh: bucket(10 * (index + 1), 1), inherited: bucket(0, 0), included: bucket(10 * (index + 1), 1),
  }))
  const summary = {
    granularity: 'slot', from: null, to: null, includeInherited: false, timeZone: 'Asia/Shanghai',
    totals: { fresh: bucket(100, 4), inherited: bucket(0, 0), included: bucket(100, 4) },
    series: rows, byChannel: [], byModel: [], facets: { providers: [], models: [] },
  }
  const status = {
    active: false, phase: 'idle', processed: 0, total: 0, errors: 0, indexedAt: 1,
    sessions: 0, roots: [], timeZone: 'Asia/Shanghai', cachePath: 'x',
  }
  const bundle = loadBundle({
    states: ['slot', 'all', [], [], false, summary, status, null, false, false, false, null, 0, 0],
  })
  const labels = { 'slot.morning': '上午', 'slot.afternoon': '下午', 'slot.evening': '晚上', 'slot.midnight': '午夜' }
  const tree = pageOf(bundle)({ t: key => labels[key] ?? key })
  const text = JSON.stringify(tree)
  assert.ok(text.includes('上午 · 06:00–12:00'))
  assert.ok(text.includes('午夜 · 00:00–06:00'))
  assert.ok(activeFilters(tree).includes('granularity.slot'))
})

/** Summary with one period row whose hours are known, for the drilldown tests. */
function drilldownFixture() {
  const bucket = (input, requests) => ({ input, output: 0, cacheRead: 0, cacheWrite: 0, requests })
  const day = {
    key: '2026-11-04', from: '2026-11-04', to: '2026-11-04',
    fresh: bucket(1_000, 10), inherited: bucket(0, 0), included: bucket(1_000, 10),
  }
  const summary = {
    granularity: 'day', from: '2026-11-04', to: '2026-11-04', includeInherited: false, timeZone: 'UTC',
    totals: { fresh: bucket(1_000, 10), inherited: bucket(0, 0), included: bucket(1_000, 10) },
    series: [day], byChannel: [], byModel: [], byWorkspace: [],
    facets: { providers: [], models: [], workspaces: [] },
  }
  const hourlyRow = (hour) => {
    const value = (hour + 1) * 10
    return {
      key: String(hour).padStart(2, '0'), from: '2026-11-04', to: '2026-11-04',
      fresh: bucket(value, 1), inherited: bucket(0, 0), included: bucket(value, 1),
    }
  }
  const hourly = {
    granularity: 'hour', from: '2026-11-04', to: '2026-11-04', includeInherited: false, timeZone: 'UTC',
    totals: { fresh: bucket(2_760, 24), inherited: bucket(0, 0), included: bucket(2_760, 24) },
    series: Array.from({ length: 24 }, (_, hour) => hourlyRow(hour)),
    byChannel: [], byModel: [], byWorkspace: [],
    facets: { providers: [], models: [], workspaces: [] },
  }
  return { summary, hourly }
}

/** Page state array with the hourly comparison seeded. */
function pickStates(granularity, preset, summary, picks, hourlyMap, hourHover = null) {
  return [granularity, preset, [], [], false, summary, null, null, false, false, false, null, 0, 0, null,
    { from: '', to: '' }, [], picks, hourlyMap, hourHover]
}

/** Every bar column of a rendered page. */
function barsOf(tree) {
  const bars = []
  anyNode(tree, node => {
    const classes = typeof node?.props?.className === 'string' ? node.props.className.split(' ') : []
    if (classes.indexOf('dtu-bar-col') !== -1) bars.push(node)
    return false
  })
  return bars
}

/** Summary of several day bars, one per key, for the comparison tests. */
function multiDayFixture(keys) {
  const bucket = (input, requests) => ({ input, output: 0, cacheRead: 0, cacheWrite: 0, requests })
  const rows = keys.map((key, index) => {
    const value = (index + 1) * 100
    return {
      key, from: key, to: key,
      fresh: bucket(value, index + 1), inherited: bucket(0, 0), included: bucket(value, index + 1),
    }
  })
  const total = rows.reduce((sum, row) => sum + row.included.input, 0)
  return {
    granularity: 'day', from: keys[0], to: keys[keys.length - 1], includeInherited: false, timeZone: 'UTC',
    totals: { fresh: bucket(total, 0), inherited: bucket(0, 0), included: bucket(total, 0) },
    series: rows, byChannel: [], byModel: [], byWorkspace: [], facets: { providers: [], models: [], workspaces: [] },
  }
}

/** One picked bar, matching what a click on bar `index` of `key` produces. */
function pickOf(key, index, hourFrom = 0, hourTo = 23) {
  return { id: `${key}#${index}`, from: key, to: key, label: key, hourFrom, hourTo }
}

test('clicking a bar adds it to the comparison and clicking again removes it', () => {
  const summary = multiDayFixture(['2026-11-02'])
  const bundle = loadBundle({ states: pickStates('day', 'today', summary, [], {}) })
  const bars = barsOf(pageOf(bundle)({ t: key => key }))
  assert.equal(bars.length, 1)
  bars[0].props.onClick()
  const opened = bundle.setCalls[0].next([])
  assert.equal(opened.length, 1)
  assert.deepEqual(
    { from: opened[0].from, to: opened[0].to, hourFrom: opened[0].hourFrom, hourTo: opened[0].hourTo },
    { from: '2026-11-02', to: '2026-11-02', hourFrom: 0, hourTo: 23 },
  )
  // The same bar again leaves the comparison empty.
  assert.deepEqual(bundle.setCalls[0].next(opened), [])
})

test('the oldest pick makes room once the comparison is full', () => {
  const keys = Array.from({ length: 9 }, (_, index) => `2026-11-0${index + 1}`)
  const bundle = loadBundle({ states: pickStates('day', 'today', multiDayFixture(keys), [], {}) })
  const bars = barsOf(pageOf(bundle)({ t: key => key }))
  assert.equal(bars.length, 9)
  let picks = []
  for (let index = 0; index < 9; index += 1) {
    bars[index].props.onClick()
    picks = bundle.setCalls[bundle.setCalls.length - 1].next(picks)
  }
  assert.equal(picks.length, 8)
  assert.equal(picks[0].id, '2026-11-02#1')
  assert.equal(picks[7].id, '2026-11-09#8')
})

test('draws no hourly line until a bar is clicked', () => {
  const { summary } = drilldownFixture()
  const bundle = loadBundle({
    states: ['day', 'today', [], [], false, summary, null, null, false, false, false, null, 0, 0, null],
  })
  const tree = pageOf(bundle)({ t: key => key })
  const text = JSON.stringify(tree)
  assert.ok(!text.includes('dtu-line'))
  assert.ok(!text.includes('polyline'))
  assert.ok(text.includes('hour.hint'))
})

test('draws one point per hour for a single picked bar', () => {
  const { summary, hourly } = drilldownFixture()
  const picks = [{ id: '2026-11-04#0', from: '2026-11-04', to: '2026-11-04', label: '2026-11-04', hourFrom: 0, hourTo: 23 }]
  const bundle = loadBundle({
    states: pickStates('day', 'today', summary, picks, { '2026-11-04#0': hourly }),
  })
  const tree = pageOf(bundle)({ t: key => key })
  const { dots, polyline } = linePartsOf(tree)
  assert.equal(dots.length, 24)
  assert.ok(polyline !== null)
  assert.equal(polyline.props.points.split(' ').length, 24)
  assert.ok(JSON.stringify(tree).includes('section.hourly'))
})

test('compares several picked bars with one line each', () => {
  const keys = ['2026-11-02', '2026-11-03', '2026-11-04']
  const summary = multiDayFixture(keys)
  const picks = [pickOf('2026-11-02', 0), pickOf('2026-11-04', 2)]
  const hourlyMap = {
    '2026-11-02#0': hourlyFixture({ 9: 100, 10: 200 }),
    '2026-11-04#2': hourlyFixture({ 14: 300, 15: 400 }),
  }
  const tree = pageOf(loadBundle({ states: pickStates('day', 'today', summary, picks, hourlyMap) }))({ t: key => key })

  const polylines = []
  const legends = []
  anyNode(tree, node => {
    if (node?.type === 'polyline') polylines.push(node)
    const classes = typeof node?.props?.className === 'string' ? node.props.className.split(' ') : []
    if (classes.indexOf('dtu-legend-item') !== -1) legends.push(node)
    return false
  })
  assert.equal(polylines.length, 2)
  assert.notEqual(polylines[0].props.style.stroke, polylines[1].props.style.stroke)
  assert.equal(legends.length, 2)
  // Both lines share one hour domain (09–15): the 14:00 line stays on the right
  // instead of being stretched across the whole width.
  const coordinates = polylines.map(line => line.props.points.split(' ').map(pair => pair.split(',').map(Number)))
  assert.ok(coordinates.every(points => points.every(([x, y]) => x > 0 && x < 100 && y >= 0 && y <= 100)))
  assert.ok(coordinates[0][0][0] < 25)
  assert.ok(coordinates[1][0][0] > 70)
  // Both lines share one hour domain (09–15), so they line up instead of each
  // being stretched across the plot.
  const { xlabels, dots } = linePartsOf(tree)
  assert.deepEqual(xlabels, ['09', '10', '11', '12', '13', '14', '15'])
  // Dots are only drawn for a lone line; several lines keep the plot clean.
  assert.equal(dots.length, 0)
})

test('hovering an hour lists every line of the comparison', () => {
  const keys = ['2026-11-02', '2026-11-03']
  const picks = [pickOf('2026-11-02', 0), pickOf('2026-11-03', 1)]
  const hourlyMap = {
    '2026-11-02#0': hourlyFixture({ 9: 100, 10: 200 }),
    '2026-11-03#1': hourlyFixture({ 9: 50, 10: 40 }),
  }
  const tree = pageOf(loadBundle({
    states: pickStates('day', 'today', multiDayFixture(keys), picks, hourlyMap, 10),
  }))({ t: key => key })

  const rows = []
  let guide = false
  anyNode(tree, node => {
    const classes = typeof node?.props?.className === 'string' ? node.props.className.split(' ') : []
    if (classes.indexOf('dtu-tip-row') !== -1) rows.push(node)
    if (classes.indexOf('dtu-line-guide') !== -1) guide = true
    return false
  })
  assert.ok(guide)
  assert.equal(rows.length, 2)
  // Sorted by volume: the 200-token line leads the 40-token one.
  assert.deepEqual(rows.map(row => row.props.children[0][1].props.children[0]), ['200', '40'])
  assert.ok(JSON.stringify(tree).includes('10:00–11:00'))
})

test('a picked daypart line covers only its own hours', () => {
  const { summary, hourly } = drilldownFixture()
  const picks = [{ id: 'morning#0', from: '2026-11-04', to: '2026-11-04', label: '上午 · 06:00–12:00', hourFrom: 6, hourTo: 11 }]
  const bundle = loadBundle({
    states: pickStates('slot', 'today', summary, picks, { 'morning#0': hourly }),
  })
  const labels = { 'slot.morning': '上午' }
  const tree = pageOf(bundle)({ t: key => labels[key] ?? key })
  const { dots, xlabels } = linePartsOf(tree)
  assert.equal(dots.length, 6)
  assert.deepEqual(xlabels, ['06', '07', '08', '09', '10', '11'])
})

/** Hourly payload for one day with the given per-hour token counts. */
function hourlyFixture(values) {
  const bucket = (input, requests) => ({ input, output: 0, cacheRead: 0, cacheWrite: 0, requests })
  const series = Array.from({ length: 24 }, (_, hour) => {
    const value = values[hour] ?? 0
    const requests = value > 0 ? 1 : 0
    return {
      key: String(hour).padStart(2, '0'), from: '2026-11-04', to: '2026-11-04',
      fresh: bucket(value, requests), inherited: bucket(0, 0), included: bucket(value, requests),
    }
  })
  const total = series.reduce((sum, row) => sum + row.included.input, 0)
  return {
    granularity: 'hour', from: '2026-11-04', to: '2026-11-04', includeInherited: false, timeZone: 'UTC',
    totals: { fresh: bucket(total, 0), inherited: bucket(0, 0), included: bucket(total, 0) },
    series, byChannel: [], byModel: [], byWorkspace: [], facets: { providers: [], models: [], workspaces: [] },
  }
}

/** Collected line-chart dots and x captions of a rendered tree. */
function linePartsOf(tree) {
  const dots = []
  const xlabels = []
  let polyline = null
  anyNode(tree, node => {
    if (node?.props?.className === 'dtu-line-dot') dots.push(node)
    if (node?.type === 'polyline') polyline = node
    const classes = typeof node?.props?.className === 'string' ? node.props.className.split(' ') : []
    if (classes.indexOf('dtu-line-xlabel') !== -1 && node.props.children[0] !== '') xlabels.push(node.props.children[0])
    return false
  })
  return { dots, xlabels, polyline }
}

test('drops the silent hours at both ends of the line', () => {
  const picks = [pickOf('2026-11-04', 0)]
  const bundle = loadBundle({
    states: pickStates('day', 'today', drilldownFixture().summary, picks, {
      '2026-11-04#0': hourlyFixture({ 9: 100, 10: 300, 11: 200, 14: 400, 15: 50 }),
    }),
  })
  const { dots, xlabels } = linePartsOf(pageOf(bundle)({ t: key => key }))
  // 00–08 and 16–23 are silent, so only 09–15 is drawn; 12/13 stay as a dip.
  assert.equal(dots.length, 7)
  assert.deepEqual(xlabels, ['09', '10', '11', '12', '13', '14', '15'])
})

test('says so when the whole picked window is silent', () => {
  const picks = [{ id: 'midnight#0', from: '2026-11-04', to: '2026-11-04', label: '午夜', hourFrom: 0, hourTo: 5 }]
  const bundle = loadBundle({
    states: pickStates('slot', 'today', drilldownFixture().summary, picks, { 'midnight#0': hourlyFixture({}) }),
  })
  const tree = pageOf(bundle)({ t: key => key })
  const { dots, polyline } = linePartsOf(tree)
  assert.equal(dots.length, 0)
  assert.equal(polyline, null)
  assert.ok(JSON.stringify(tree).includes('hour.empty'))
})

test('asks the host for every picked range in hourly granularity', async () => {
  const keys = ['2026-11-02', '2026-11-03']
  const picks = [pickOf('2026-11-02', 0), pickOf('2026-11-03', 1)]
  const hourly = hourlyFixture({ 10: 100 })
  const bundle = loadBundle({
    states: pickStates('day', 'today', multiDayFixture(keys), picks, {}),
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve(hourly) }),
  })
  pageOf(bundle)({ t: key => key })
  // effects[0] is the panel query, effects[1] the comparison queries.
  bundle.effects[1]()
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(bundle.fetches.length, 2)
  assert.ok(bundle.fetches.every(url => url.includes('granularity=hour')))
  assert.ok(bundle.fetches[0].includes('from=2026-11-02'))
  assert.ok(bundle.fetches[1].includes('from=2026-11-03'))
})

test('keeps row identity independent of the row label', () => {
  const bucket = (input, requests) => ({ input, output: 0, cacheRead: 0, cacheWrite: 0, requests })
  // A stale host answers a slot query with three day buckets, so every row is
  // labelled with the same date. React keys must stay distinct anyway: duplicate
  // keys make a table append rows on update instead of replacing them.
  const rows = ['2026-11-04', '2026-11-04', '2026-11-04'].map(key => ({
    key, from: key, to: key, fresh: bucket(10, 1), inherited: bucket(0, 0), included: bucket(10, 1),
  }))
  const summary = {
    granularity: 'day', from: '2026-11-04', to: '2026-11-04', includeInherited: false, timeZone: 'Asia/Shanghai',
    totals: { fresh: bucket(30, 3), inherited: bucket(0, 0), included: bucket(30, 3) },
    series: rows, byChannel: [], byModel: [], facets: { providers: [], models: [] },
  }
  const bundle = loadBundle({
    states: ['slot', 'today', [], [], false, summary, null, null, false, false, false, null, 0, 0],
  })
  const labels = { 'common.unknown': '未知' }
  const tree = pageOf(bundle)({ t: key => labels[key] ?? key })

  const keys = []
  const cellLabels = []
  anyNode(tree, node => {
    if (node?.type === 'tr' && typeof node.props?.key === 'string' && node.props.key.startsWith('period-')) {
      keys.push(node.props.key)
      const cells = node.props.children[0]
      cellLabels.push(cells[0].props.children[0])
    }
    return false
  })
  assert.equal(keys.length, 3)
  assert.equal(new Set(keys).size, 3, 'row keys are unique even when labels collide')
  // The unknown bucket id must not leak the raw date into the 时段 column.
  assert.deepEqual(cellLabels, ['未知', '未知', '未知'])
})

test('warns when the running host half answers with another granularity', async () => {
  const stale = {
    granularity: 'day', from: null, to: null, includeInherited: false, timeZone: 'Asia/Shanghai',
    totals: {
      fresh: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, requests: 0 },
      inherited: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, requests: 0 },
      included: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, requests: 0 },
    },
    series: [], byChannel: [], byModel: [], facets: { providers: [], models: [] },
  }
  const bundle = loadBundle({
    states: ['slot', 'this-month', [], [], false, null, null, null, true, false, false, null, 0, 0, null],
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve(stale) }),
  })
  pageOf(bundle)({ t: key => key })
  bundle.effects[0]()
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.ok(bundle.setCalls.some(call => call.next === 'notice.hostStale'))
})

test('queries the hand-picked date range and keeps it across visits', async () => {
  const empty = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, requests: 0 }
  const payload = {
    granularity: 'day', from: '2026-09-01', to: '2026-09-30', includeInherited: false, timeZone: 'UTC',
    totals: { fresh: empty, inherited: empty, included: empty },
    series: [], byChannel: [], byModel: [], facets: { providers: [], models: [] },
  }
  const localStorage = fakeStorage()
  const bundle = loadBundle({
    states: ['day', 'custom', [], [], false, null, null, null, true, false, false, null, 0, 0, null,
      { from: '2026-09-01', to: '2026-09-30' }],
    localStorage,
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve(payload) }),
  })
  const tree = pageOf(bundle)({ t: key => key })

  const dates = []
  anyNode(tree, node => {
    if (node?.props?.className === 'dtu-date') dates.push(node.props.value)
    return false
  })
  assert.deepEqual(dates, ['2026-09-01', '2026-09-30'])
  assert.ok(activeFilters(tree).includes('range.custom'))

  bundle.effects[0]()
  bundle.effects[bundle.effects.length - 1]()
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.ok(bundle.fetches[0].includes('from=2026-09-01'))
  assert.ok(bundle.fetches[0].includes('to=2026-09-30'))

  const saved = JSON.parse(localStorage.getItem('dsh-token-usage/filters'))
  assert.equal(saved.preset, 'custom')
  assert.equal(saved.from, '2026-09-01')
  assert.equal(saved.to, '2026-09-30')
})

test('swaps inverted hand-picked bounds and tolerates one open end', async () => {
  const empty = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, requests: 0 }
  const payload = {
    granularity: 'day', from: '2026-09-01', to: '2026-09-30', includeInherited: false, timeZone: 'UTC',
    totals: { fresh: empty, inherited: empty, included: empty },
    series: [], byChannel: [], byModel: [], facets: { providers: [], models: [] },
  }
  const bundle = loadBundle({
    states: ['day', 'custom', [], [], false, null, null, null, true, false, false, null, 0, 0, null,
      { from: '2026-09-30', to: '2026-09-01' }],
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve(payload) }),
  })
  pageOf(bundle)({ t: key => key })
  bundle.effects[0]()
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.ok(bundle.fetches[0].includes('from=2026-09-01&to=2026-09-30'))
})

test('shows the average TPS only in the hover tooltip', () => {
  const bucket = (output, requests, decodeMs) => ({ input: 0, output, cacheRead: 0, cacheWrite: 0, requests, decodeMs })
  const day = {
    key: '2026-11-04', from: '2026-11-04', to: '2026-11-04',
    fresh: bucket(400, 2, 5_000), inherited: bucket(0, 0, 0), included: bucket(400, 2, 5_000),
  }
  const summary = {
    granularity: 'day', from: '2026-11-04', to: '2026-11-04', includeInherited: false, timeZone: 'UTC',
    totals: { fresh: bucket(400, 2, 5_000), inherited: bucket(0, 0, 0), included: bucket(400, 2, 5_000) },
    series: [day], byChannel: [], byModel: [], facets: { providers: [], models: [] },
  }
  const labels = { 'tip.tps': '平均 TPS' }
  const states = hover => ['day', 'today', [], [], false, summary, null, null, false, false, false, hover, 0, 0]

  const hovering = loadBundle({ states: states(0) })
  const hoverText = JSON.stringify(pageOf(hovering)({ t: key => labels[key] ?? key }))
  assert.ok(hoverText.includes('dtu-tip'))
  assert.ok(hoverText.includes('平均 TPS'))
  // 400 output tokens over 5 s of generation.
  assert.ok(hoverText.includes('80.0 tok/s'))

  const idle = loadBundle({ states: states(null) })
  const idleText = JSON.stringify(pageOf(idle)({ t: key => labels[key] ?? key }))
  assert.ok(!idleText.includes('dtu-tip'))
  assert.ok(!idleText.includes('tok/s'))
  assert.ok(!idleText.includes('平均 TPS'))
})

test('omits the TPS row when the index holds no generation time', () => {
  const bucket = output => ({ input: 0, output, cacheRead: 0, cacheWrite: 0, requests: 1 })
  const row = { key: '2026-11-04', from: '2026-11-04', to: '2026-11-04', fresh: bucket(10), inherited: bucket(0), included: bucket(10) }
  const summary = {
    granularity: 'day', from: '2026-11-04', to: '2026-11-04', includeInherited: false, timeZone: 'UTC',
    totals: { fresh: bucket(10), inherited: bucket(0), included: bucket(10) },
    series: [row], byChannel: [], byModel: [], facets: { providers: [], models: [] },
  }
  const bundle = loadBundle({
    states: ['day', 'today', [], [], false, summary, null, null, false, false, false, 0, 0, 0],
  })
  const text = JSON.stringify(pageOf(bundle)({ t: key => key }))
  assert.ok(text.includes('dtu-tip'))
  assert.ok(!text.includes('tok/s'))
})

test('asks for the whole previous ISO week', async () => {
  const empty = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, requests: 0 }
  const payload = {
    granularity: 'day', from: null, to: null, includeInherited: false, timeZone: 'UTC',
    totals: { fresh: empty, inherited: empty, included: empty },
    series: [], byChannel: [], byModel: [], facets: { providers: [], models: [] },
  }
  const bundle = loadBundle({
    states: ['day', 'last-week', [], [], false, null, null, null, true, false, false, null, 0, 0, null],
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve(payload) }),
  })
  const tree = pageOf(bundle)({ t: key => key })
  assert.ok(activeFilters(tree).includes('range.lastWeek'))

  const now = new Date()
  const offset = (now.getDay() + 6) % 7
  const thisMonday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset)
  const lastMonday = new Date(thisMonday.getFullYear(), thisMonday.getMonth(), thisMonday.getDate() - 7)
  const lastSunday = new Date(thisMonday.getFullYear(), thisMonday.getMonth(), thisMonday.getDate() - 1)
  const day = date => date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')

  bundle.effects[0]()
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.ok(bundle.fetches[0].includes(`from=${day(lastMonday)}`))
  assert.ok(bundle.fetches[0].includes(`to=${day(lastSunday)}`))
  // Exactly seven days, the last of them the day before this week starts.
  assert.equal((lastSunday - lastMonday) / 86_400_000, 6)
})

test('lists workspaces by base name and queries the selected one', async () => {
  const bucket = (input, requests) => ({ input, output: 0, cacheRead: 0, cacheWrite: 0, requests })
  const summary = {
    granularity: 'day', from: null, to: null, includeInherited: false, timeZone: 'UTC',
    totals: { fresh: bucket(10, 1), inherited: bucket(0, 0), included: bucket(10, 1) },
    series: [{
      key: '2026-10-01', from: '2026-10-01', to: '2026-10-01',
      fresh: bucket(10, 1), inherited: bucket(0, 0), included: bucket(10, 1),
    }],
    byChannel: [], byModel: [],
    byWorkspace: [
      { workspace: 'D:/Documents/deepseek-harness/default-workspace', fresh: bucket(10, 1), inherited: bucket(0, 0), included: bucket(10, 1) },
      { workspace: 'C:/Users/me/AndroidProject/py-lib-maker', fresh: bucket(0, 0), inherited: bucket(0, 0), included: bucket(0, 0) },
    ],
    facets: {
      providers: [],
      models: [],
      workspaces: ['D:/Documents/deepseek-harness/default-workspace', 'C:/Users/me/AndroidProject/py-lib-maker'],
    },
  }
  const bundle = loadBundle({
    states: ['day', 'all', [], [], false, summary, null, null, false, false, false, null, 0, 0, null,
      { from: '', to: '' }, ['C:/Users/me/AndroidProject/py-lib-maker']],
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve(summary) }),
  })
  const tree = pageOf(bundle)({ t: key => key })
  const text = JSON.stringify(tree)
  // The table keeps the full path, the chip shows only the last segment.
  assert.ok(text.includes('D:/Documents/deepseek-harness/default-workspace'))
  assert.ok(text.includes('py-lib-maker'))
  assert.ok(text.includes('dtu-chip active'))

  bundle.effects[0]()
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.ok(bundle.fetches[0].includes('workspaces='))
})

