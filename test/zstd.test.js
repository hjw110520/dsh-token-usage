import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import zlib from 'node:zlib'
import { decodeFrames, frameOffsets, parseRecords, readSessionFile } from '../lib/zstd.js'

const frame = (text) => zlib.zstdCompressSync(Buffer.from(text, 'utf8'))

test('decodes a concatenation of zstd frames', () => {
  const buffer = Buffer.concat([
    frame('{"a":1}\n'),
    frame('{"a":2}\n'),
    frame('{"a":3}\n'),
  ])
  assert.equal(frameOffsets(buffer).length, 3)
  assert.equal(decodeFrames(buffer), '{"a":1}\n{"a":2}\n{"a":3}\n')
})

test('stops at a truncated trailing frame instead of throwing', () => {
  const complete = frame('{"a":1}\n')
  const tail = frame('{"a":2}\n').subarray(0, 4)
  const text = decodeFrames(Buffer.concat([complete, tail]))
  assert.equal(text, '{"a":1}\n')
})

test('ignores malformed JSONL lines', () => {
  const records = parseRecords('{"ok":1}\nnot json\n\n{"ok":2}\n')
  assert.deepEqual(records, [{ ok: 1 }, { ok: 2 }])
})

test('reads a session header and its events', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dtu-zstd-'))
  const file = join(dir, 'session.v4.jsonl.zstd')
  writeFileSync(file, frame([
    JSON.stringify({ type: 'session', version: 4, id: 'session-a' }),
    JSON.stringify({ type: 'step/start', seq: 0, time: 1 }),
    JSON.stringify({ type: 'assistant/message', seq: 1, time: 2 }),
  ].join('\n') + '\n'))
  const parsed = readSessionFile(file)
  assert.equal(parsed.header.id, 'session-a')
  assert.equal(parsed.events.length, 2)
  assert.equal(parsed.maxSeq, 1)
})
