import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findInheritedUntil, foldEvents, normalizeUsage, usageOf } from '../lib/fold.js'

const usageEvent = (seq, turn, step, provider, model, input, output, cacheRead = 0) => ({
  type: 'assistant/message',
  seq,
  time: 1000 + seq,
  data: {
    turn,
    step,
    message: { source: { provider, model } },
    usage: { inputTokens: input, outputTokens: output, cacheReadTokens: cacheRead },
  },
})

test('normalizes provider usage field spellings', () => {
  assert.deepEqual(normalizeUsage({ prompt_tokens: 1, completion_tokens: 2, cached_tokens: 3 }), {
    input: 1,
    output: 2,
    cacheRead: 3,
    cacheWrite: 0,
  })
})

test('folds one settlement into one sample', () => {
  const samples = foldEvents([usageEvent(1, 1, 1, 'p', 'm', 10, 5)])
  assert.equal(samples.length, 1)
  assert.deepEqual(
    { input: samples[0].input, output: samples[0].output, provider: samples[0].provider, model: samples[0].model },
    { input: 10, output: 5, provider: 'p', model: 'm' },
  )
})

test('a second report for the same turn/step replaces the previous sample', () => {
  const samples = foldEvents([
    usageEvent(1, 1, 1, 'p', 'm', 10, 5),
    usageEvent(2, 1, 1, 'p', 'm', 12, 7),
  ])
  assert.equal(samples.length, 1)
  assert.equal(samples[0].seq, 2)
  assert.equal(samples[0].input, 12)
})

test('an identical replacement is ignored', () => {
  const samples = foldEvents([
    usageEvent(1, 1, 1, 'p', 'm', 10, 5),
    usageEvent(2, 1, 1, 'p', 'm', 10, 5),
  ])
  assert.equal(samples.length, 1)
  assert.equal(samples[0].seq, 1)
})

test('a retried attempt adds its own usage after llm/retry-started', () => {
  const samples = foldEvents([
    { type: 'assistant/attempt', seq: 1, time: 1, data: { turn: 1, step: 1, stream: [{ chunk: { usage: { inputTokens: 10, outputTokens: 0 } } }] } },
    { type: 'llm/retry-started', seq: 2, time: 2, data: { turn: 1, step: 1 } },
    usageEvent(3, 1, 1, 'p', 'm', 20, 5),
  ])
  assert.equal(samples.length, 2)
  assert.equal(samples[0].input + samples[1].input, 30)
})

test('reads usage from the last stream chunk when data.usage is absent', () => {
  const usage = usageOf({
    type: 'assistant/attempt',
    data: {
      stream: [
        { chunk: { usage: { inputTokens: 1, outputTokens: 1 } } },
        { chunk: { usage: { inputTokens: 7, outputTokens: 3 } } },
      ],
    },
  })
  assert.deepEqual(usage, { input: 7, output: 3, cacheRead: 0, cacheWrite: 0 })
})

test('marks events before an inherited seed boundary', () => {
  const events = [
    usageEvent(1, 1, 1, 'p', 'm', 10, 0),
    { type: 'session/end-seed', seq: 2, time: 2, data: { inherited: true } },
    usageEvent(3, 2, 1, 'p', 'm', 20, 0),
  ]
  assert.equal(findInheritedUntil(events), 2)
  const samples = foldEvents(events)
  assert.equal(samples[0].inherited, true)
  assert.equal(samples[1].inherited, false)
})

test('falls back to the latest request header for provider and model', () => {
  const samples = foldEvents([
    {
      type: 'request/header',
      seq: 0,
      time: 0,
      data: { header: { config: { provider: 'router', model: 'trae-v4.1' } } },
    },
    {
      type: 'assistant/attempt',
      seq: 1,
      time: 1,
      data: { turn: 1, step: 1, stream: [{ chunk: { usage: { inputTokens: 3, outputTokens: 1 } } }] },
    },
  ])
  assert.equal(samples[0].provider, 'router')
  assert.equal(samples[0].model, 'trae-v4.1')
})

test('measures generation time from the stream chunks', () => {
  const samples = foldEvents([
    { type: 'step/start', seq: 0, time: 1_000, data: { turn: 1, step: 1 } },
    {
      type: 'assistant/message',
      seq: 1,
      time: 9_000,
      data: {
        turn: 1,
        step: 1,
        message: { source: { provider: 'p', model: 'm' } },
        usage: { inputTokens: 10, outputTokens: 500 },
        // Prefill 1s, then 4s of generation: the rate must divide by the latter.
        stream: [
          { type: 'chunk', time: 2_000, chunk: { type: 'block-start' } },
          { type: 'chunk', time: 4_000, chunk: { type: 'text' } },
          { type: 'chunk', time: 6_000, chunk: { type: 'finish' } },
        ],
      },
    },
  ])
  assert.equal(samples[0].decodeMs, 4_000)
  assert.equal(samples[0].output / (samples[0].decodeMs / 1000), 125)
})

test('falls back to the request wall clock when the stream is untimed', () => {
  const samples = foldEvents([
    { type: 'step/start', seq: 0, time: 1_000, data: { turn: 1, step: 1 } },
    {
      type: 'assistant/message',
      seq: 1,
      time: 3_000,
      data: { turn: 1, step: 1, usage: { inputTokens: 10, outputTokens: 20 } },
    },
  ])
  assert.equal(samples[0].decodeMs, 2_000)
})

test('a retry restarts the generation clock', () => {
  const samples = foldEvents([
    { type: 'step/start', seq: 0, time: 1_000, data: { turn: 1, step: 1 } },
    { type: 'llm/retry-started', seq: 1, time: 5_000, data: { turn: 1, step: 1 } },
    {
      type: 'assistant/message',
      seq: 2,
      time: 8_000,
      data: { turn: 1, step: 1, usage: { inputTokens: 10, outputTokens: 20 } },
    },
  ])
  assert.equal(samples[0].decodeMs, 3_000)
})

test('reports no generation time when the log has neither stream nor step', () => {
  const samples = foldEvents([usageEvent(1, 1, 1, 'p', 'm', 10, 5)])
  assert.equal(samples[0].decodeMs, 0)
})
