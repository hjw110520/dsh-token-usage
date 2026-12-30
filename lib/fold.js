/**
 * Token-usage folding for one session log.
 *
 * The fold mirrors `@deepseek-ai/dsh-token-meter`'s `tokenUsage` session
 * projection so this plugin's numbers agree with the harness's own accounting:
 * a settlement reports usage once per `(turn, step)` and a later report for the
 * same pair replaces the previous one; `llm/retry-started` closes that slot so a
 * retried attempt is added rather than replacing the failed one.
 *
 * Samples keep the event time, the reporting provider/model, and whether the
 * event belongs to history inherited from a fork parent (`session/end-seed`
 * with `data.inherited === true`). Inherited samples are real tokens, but they
 * were already consumed by the parent session; callers may report them apart.
 *
 * @module dsh-token-usage/lib/fold
 */

/** Event types that may carry provider-reported usage. */
const USAGE_EVENT_TYPES = new Set(['assistant/message', 'assistant/attempt'])

/**
 * Normalize a provider usage record into the four token buckets.
 * @param {object} usage - Provider usage object.
 * @returns {{ input: number, output: number, cacheRead: number, cacheWrite: number }}
 */
export function normalizeUsage(usage) {
  const input = firstNumber(usage.inputTokens, usage.input_tokens, usage.promptTokens, usage.prompt_tokens)
  const output = firstNumber(usage.outputTokens, usage.output_tokens, usage.completionTokens, usage.completion_tokens)
  const cacheRead = firstNumber(usage.cacheReadTokens, usage.cachedTokens, usage.cached_tokens, usage.cache_read_tokens)
  const cacheWrite = firstNumber(usage.cacheWriteTokens, usage.cache_write_tokens)
  return { input, output, cacheRead, cacheWrite }
}

/**
 * Read the first finite number of the candidates.
 * @param {...unknown} values - Candidate fields.
 * @returns {number} The first finite number, or 0.
 */
function firstNumber(...values) {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) return value
  }
  return 0
}

/**
 * Extract the usage one settlement reports, preferring the settlement's own
 * `data.usage` and falling back to the last usage chunk embedded in its stream.
 * @param {object} event - `assistant/message` or `assistant/attempt` event.
 * @returns {ReturnType<typeof normalizeUsage> | null} Normalized usage or null.
 */
export function usageOf(event) {
  const direct = event?.data?.usage
  if (direct !== null && typeof direct === 'object') return normalizeUsage(direct)
  const stream = event?.data?.stream
  if (Array.isArray(stream)) {
    for (let index = stream.length - 1; index >= 0; index -= 1) {
      const candidate = stream[index]?.chunk?.usage ?? stream[index]?.usage
      if (candidate !== null && typeof candidate === 'object') return normalizeUsage(candidate)
    }
  }
  return null
}

/**
 * Find the seq boundary of history inherited from a fork parent.
 * The last `session/end-seed` carrying `data.inherited === true` marks the seed
 * boundary; events with a smaller seq belong to the parent's history.
 * @param {ReadonlyArray<object>} events - Session events in log order.
 * @returns {number} Boundary seq, or -1 when the session has no inherited seed.
 */
export function findInheritedUntil(events) {
  let boundary = -1
  for (const event of events) {
    if (event?.type !== 'session/end-seed') continue
    if (event?.data?.inherited !== true) continue
    if (typeof event.seq === 'number' && event.seq > boundary) boundary = event.seq
  }
  return boundary
}

/**
 * Compare the four token buckets of two samples.
 * @param {object} left - Sample.
 * @param {object} right - Sample.
 * @returns {boolean} Whether both report the same tokens.
 */
function sameBuckets(left, right) {
  return left.input === right.input
    && left.output === right.output
    && left.cacheRead === right.cacheRead
    && left.cacheWrite === right.cacheWrite
}

/**
 * Build the `turn/step` identity of an event that carries both numbers.
 * @param {object} event - Session event.
 * @returns {string | null} Identity key, or null when the event has no step.
 */
function stepKeyOf(event) {
  const turn = event?.data?.turn
  const step = event?.data?.step
  if (typeof turn !== 'number' || typeof step !== 'number') return null
  return `${turn}/${step}`
}

/**
 * Time between the first and the last streamed chunk of one settlement.
 *
 * The harness records a timestamp on every stream chunk, so this is the
 * generation (decode) window: it excludes queueing and prefill, which is what
 * the harness's own `tok/s` badge divides by.
 * @param {unknown} stream - `data.stream` of a settlement event.
 * @returns {number} Decode milliseconds, or 0 when the stream is not timed.
 */
function decodeMsOf(stream) {
  if (!Array.isArray(stream)) return 0
  let first = null
  let last = null
  for (const entry of stream) {
    if (entry === null || typeof entry !== 'object') continue
    const at = entry.time
    if (typeof at !== 'number' || at <= 0) continue
    if (first === null) first = at
    last = at
  }
  return first !== null && last !== null && last > first ? last - first : 0
}

/**
 * Fold session events into usage samples.
 * @param {ReadonlyArray<object>} events - Session events in log order.
 * @param {object} [options] - Fold options.
 * @param {number} [options.inheritedUntil] - Inherited-history boundary seq.
 * @returns {Array<{ seq: number, time: number, turn: number, step: number, provider: string | null, model: string | null, input: number, output: number, cacheRead: number, cacheWrite: number, decodeMs: number, inherited: boolean }>} Samples in fold order.
 */
export function foldEvents(events, options = {}) {
  const inheritedUntil = options.inheritedUntil ?? findInheritedUntil(events)
  /** @type {Array<object>} */
  const samples = []
  /** @type {{ turn: number, step: number, index: number } | null} */
  let slot = null
  let header = { provider: null, model: null }
  /**
   * Start of the running attempt of each `(turn, step)`, so a settlement can
   * report how long its request took (served as the tooltip's token rate).
   * @type {Map<string, number>}
   */
  const attemptStartedAt = new Map()

  for (const event of events) {
    if (event === null || typeof event !== 'object') continue
    const type = event.type
    if (type === 'request/header') {
      const config = event?.data?.header?.config
      if (config !== null && typeof config === 'object') {
        header = {
          provider: typeof config.provider === 'string' ? config.provider : null,
          model: typeof config.model === 'string' ? config.model : null,
        }
      }
      continue
    }
    if (type === 'step/start' || type === 'llm/retry-started') {
      // A retry restarts the clock: the failed attempt's wait is not generation time.
      const key = stepKeyOf(event)
      if (key !== null && typeof event.time === 'number' && event.time > 0) attemptStartedAt.set(key, event.time)
      if (type === 'llm/retry-started'
        && slot !== null && slot.turn === event?.data?.turn && slot.step === event?.data?.step) slot = null
      continue
    }
    if (!USAGE_EVENT_TYPES.has(type)) continue

    const usage = usageOf(event)
    if (usage === null) continue
    const turn = typeof event?.data?.turn === 'number' ? event.data.turn : 0
    const step = typeof event?.data?.step === 'number' ? event.data.step : 0
    const source = event?.data?.message?.source
    const provider = typeof source?.provider === 'string' ? source.provider : header.provider
    const model = typeof source?.model === 'string' ? source.model : header.model
    const time = typeof event.time === 'number' ? event.time : 0
    const decodeMs = decodeMsOf(event?.data?.stream)
    const startedAt = attemptStartedAt.get(`${turn}/${step}`)
    const wallMs = startedAt !== undefined && time > startedAt ? time - startedAt : 0
    const sample = {
      seq: typeof event.seq === 'number' ? event.seq : -1,
      time,
      turn,
      step,
      provider,
      model,
      ...usage,
      // Generation time for the tooltip's token rate; an untimed stream falls
      // back to the request wall clock, which also carries queueing + prefill.
      decodeMs: decodeMs > 0 ? decodeMs : wallMs,
      inherited: typeof event.seq === 'number' && event.seq < inheritedUntil,
    }

    if (slot !== null && slot.turn === turn && slot.step === step) {
      const previous = samples[slot.index]
      if (previous !== undefined && sameBuckets(previous, sample)) continue
      samples[slot.index] = sample
    } else {
      samples.push(sample)
      slot = { turn, step, index: samples.length - 1 }
    }
  }
  return samples
}
