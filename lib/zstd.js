/**
 * Multi-frame zstd reading for DSH session logs.
 *
 * A session log is an append-only file whose every append is one complete zstd
 * frame; `zlib.zstdDecompressSync` decodes only the first frame, so the file is
 * walked frame by frame here. A tail that is still being written (or a frame
 * this Node build cannot decode) ends the walk instead of failing the read.
 *
 * @module dsh-token-usage/lib/zstd
 */

import { readFileSync } from 'node:fs'
import zlib from 'node:zlib'

/** Frame magic number, little endian on disk. */
const ZSTD_MAGIC = 0xfd2fb528

/** Skippable-frame magic range `0x184D2A50..0x184D2A5F`. */
const SKIPPABLE_MASK = 0xfffffff0
const SKIPPABLE_MAGIC = 0x184d2a50

/**
 * Return `[start, end)` offsets of every complete zstd frame in `buffer`.
 * Truncated trailing data is ignored.
 * @param {Buffer} buffer - Compressed bytes.
 * @returns {Array<[number, number]>} Frame spans in file order.
 */
export function frameOffsets(buffer) {
  const frames = []
  let pos = 0
  while (pos + 4 <= buffer.length) {
    const magic = buffer.readUInt32LE(pos)
    if ((magic & SKIPPABLE_MASK) === SKIPPABLE_MAGIC) {
      if (pos + 8 > buffer.length) break
      const size = buffer.readUInt32LE(pos + 4)
      const next = pos + 8 + size
      if (next > buffer.length) break
      pos = next
      continue
    }
    if (magic !== ZSTD_MAGIC) break
    let p = pos + 4
    const descriptor = buffer[p]
    p += 1
    const fcsFlag = descriptor >> 6
    const singleSegment = (descriptor >> 5) & 1
    const checksum = (descriptor >> 2) & 1
    const dictFlag = descriptor & 3
    if (!singleSegment) p += 1
    p += [0, 1, 2, 4][dictFlag]
    p += fcsFlag === 0 ? (singleSegment ? 1 : 0) : [0, 2, 4, 8][fcsFlag]
    let last = false
    while (!last) {
      if (p + 3 > buffer.length) return frames
      const header = buffer[p] | (buffer[p + 1] << 8) | (buffer[p + 2] << 16)
      p += 3
      last = (header & 1) === 1
      const blockType = (header >> 1) & 3
      const blockSize = header >> 3
      p += blockType === 1 ? 1 : blockSize
      if (p > buffer.length) return frames
    }
    if (checksum) p += 4
    if (p > buffer.length) return frames
    frames.push([pos, p])
    pos = p
  }
  return frames
}

/**
 * Decode every complete frame of a concatenated zstd stream.
 * A frame that fails to decompress ends the result (it is treated as a
 * partially written tail), so a concurrently appended log never throws.
 * @param {Buffer} buffer - Compressed bytes.
 * @returns {string} Concatenated UTF-8 text of the decodable prefix.
 */
export function decodeFrames(buffer) {
  const parts = []
  for (const [start, end] of frameOffsets(buffer)) {
    try {
      parts.push(zlib.zstdDecompressSync(buffer.subarray(start, end)))
    } catch {
      break
    }
  }
  return Buffer.concat(parts).toString('utf8')
}

/**
 * Read and decode one session log file.
 * @param {string} file - Absolute path.
 * @returns {string} Decoded JSONL text.
 */
export function readLogText(file) {
  return decodeFrames(readFileSync(file))
}

/**
 * Parse JSONL text into records, skipping malformed lines (a partially written
 * tail line is expected when the file is being appended to).
 * @param {string} text - Decoded log text.
 * @returns {Array<object>} Parsed records in file order.
 */
export function parseRecords(text) {
  const records = []
  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (trimmed === '') continue
    try {
      const record = JSON.parse(trimmed)
      if (record !== null && typeof record === 'object') records.push(record)
    } catch {
      // Ignore a torn or unknown line.
    }
  }
  return records
}

/**
 * Read one session file into its header and event records.
 * The header is the leading `{ type: 'session' }` record; every other record
 * with a numeric `seq` is treated as an event.
 * @param {string} file - Absolute path.
 * @returns {{ header: object | null, events: Array<object>, maxSeq: number }}
 */
export function readSessionFile(file) {
  const records = parseRecords(readLogText(file))
  let header = null
  const events = []
  let maxSeq = -1
  for (const record of records) {
    if (header === null && record.type === 'session' && typeof record.id === 'string') {
      header = record
      continue
    }
    if (typeof record.seq === 'number') {
      events.push(record)
      if (record.seq > maxSeq) maxSeq = record.seq
    }
  }
  return { header, events, maxSeq }
}
