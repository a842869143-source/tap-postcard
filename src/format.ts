// TapPostcard v1. The postcard's *visible* ink carries only text, geometry and language.
// Each bit is a 10 × 10 square. Rows start at the bottom, so the decoder can read
// the short header without knowing the total height. See notes/format.md.
import { clamp, MAX_STEPS, MAX_TEXT, MAX_TITLE, validText } from './model.ts'
import type { Lang, Size, Rect, Instruction } from './model.ts'

export interface Plan {
  lang: Lang
  title: string
  steps: (Instruction & Size)[]
}
export const PAPER = 1200
export const HEADER = 368
export const ROW = 832
export const FOOTER = 144
export const MARGIN = 40
export const CELL = 10
export const MIN_WIDTH = 220
export const COLUMNS = (PAPER - 2 * MARGIN) / CELL
const MAGIC = [0x54, 0x50, 0x30, 0x31] // TP01
const MAX_PAYLOAD = 1536
const PREFIX = 8
type WireStep = [string, number, number, number, number]

function requireValid(ok: unknown): asserts ok {
  if (!ok) throw new Error('invalid-card')
}

function checksum(payload: Uint8Array) {
  // Fletcher-16 catches accidental damage. This is not an authenticity check.
  let a = 0,
    b = 0
  for (const v of payload) {
    a = (a + v) % 255
    b = (b + a) % 255
  }
  return (b << 8) | a
}

function isInt(v: unknown, min: number, max: number): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
}

export function serialize(lesson: Plan): Uint8Array {
  requireValid(lesson.lang === 'zh' || lesson.lang === 'en')
  requireValid(validText(lesson.title, MAX_TITLE))
  requireValid(lesson.steps.length >= 1 && lesson.steps.length <= MAX_STEPS)
  const steps = lesson.steps.map(({ text, point, w, h }): WireStep => {
    requireValid(validText(text, MAX_TEXT) && isInt(w, 1, 8192) && isInt(h, 1, 8192))
    requireValid(w / h >= 0.2 && w / h <= 4)
    requireValid([point.x, point.y].every(n => Number.isFinite(n) && n >= 0 && n <= 1))
    return [text, Math.round(point.x * 1000), Math.round(point.y * 1000), w, h]
  })
  // Construct a new array explicitly so originals, masks, paths etc. cannot be serialized.
  const bytes = new TextEncoder().encode(JSON.stringify([lesson.lang, lesson.title, steps]))
  requireValid(bytes.length <= MAX_PAYLOAD)
  const wire = new Uint8Array(PREFIX + bytes.length)
  const head = new DataView(wire.buffer)
  wire.set(MAGIC)
  head.setUint16(4, bytes.length)
  head.setUint16(6, checksum(bytes))
  wire.set(bytes, PREFIX)
  return wire
}

function readLength(bytes: Uint8Array) {
  requireValid(bytes.length >= PREFIX && MAGIC.every((v, i) => bytes[i] === v))
  const n = new DataView(bytes.buffer, bytes.byteOffset, bytes.length).getUint16(4)
  requireValid(n > 0 && n <= MAX_PAYLOAD)
  return PREFIX + n
}

export function parse(bytes: Uint8Array): Plan {
  requireValid(bytes.length === readLength(bytes))
  const payload = bytes.subarray(PREFIX)
  requireValid(checksum(payload) === new DataView(bytes.buffer, bytes.byteOffset).getUint16(6))
  const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(payload))
  requireValid(Array.isArray(data) && data.length === 3)
  const [lang, title, rows] = data
  requireValid((lang === 'zh' || lang === 'en') && validText(title, MAX_TITLE))
  requireValid(Array.isArray(rows) && rows.length > 0 && rows.length <= MAX_STEPS)
  const steps = rows.map((row: unknown) => {
    requireValid(Array.isArray(row) && row.length === 5)
    const [text, x, y, w, h] = row
    requireValid(
      validText(text, MAX_TEXT) &&
        isInt(x, 0, 1000) &&
        isInt(y, 0, 1000) &&
        isInt(w, 1, 8192) &&
        isInt(h, 1, 8192) &&
        w / h >= 0.2 &&
        w / h <= 4,
    )
    return { text, point: { x: x / 1000, y: y / 1000 }, w, h }
  })
  return { lang, title, steps }
}

export function height(steps: number, bytes: number) {
  return HEADER + steps * ROW + FOOTER + Math.ceil((bytes * 8) / COLUMNS) * CELL + MARGIN
}

export function screenBox(size: Size, i: number): Rect {
  const scale = Math.min(514 / size.w, 736 / size.h)
  const w = Math.round(size.w * scale),
    h = Math.round(size.h * scale)
  return { x: Math.round(310 - w / 2), y: HEADER + ROW * i + Math.round((ROW - h) / 2), w, h }
}

export function drawPattern(bytes: Uint8Array, H: number, fill: (x: number, y: number) => void) {
  for (let index = 0; index < bytes.length * 8; index++) {
    if (bytes[index >> 3]! & (128 >> (index % 8))) {
      fill(MARGIN + (index % COLUMNS) * CELL, H - MARGIN - (Math.floor(index / COLUMNS) + 1) * CELL)
    }
  }
}

export function readPlan(w: number, h: number, isInk: (x: number, y: number) => boolean): Plan {
  requireValid(w >= MIN_WIDTH && w <= 6000 && h > w && h < w * 5)
  function read(count: number, scaleY: number) {
    const bytes = new Uint8Array(count)
    for (let k = 0; k < count; k++) {
      let byte = 0
      for (let bit = 0; bit < 8; bit++) {
        const i = k * 8 + bit
        const x = ((MARGIN + ((i % COLUMNS) + 0.5) * CELL) * w) / PAPER
        const y = h - (MARGIN + (Math.floor(i / COLUMNS) + 0.5) * CELL) * scaleY
        byte = (byte << 1) | +isInk(clamp(Math.floor(x), 0, w - 1), clamp(Math.floor(y), 0, h - 1))
      }
      bytes[k] = byte
    }
    return bytes
  }
  const count = readLength(read(PREFIX, w / PAPER))
  const rows = Math.round(((h * PAPER) / w - height(0, count)) / ROW)
  const H = height(rows, count)
  requireValid(rows >= 1 && rows <= MAX_STEPS && Math.abs(h - (w * H) / PAPER) <= 4)
  const result = parse(read(count, h / H))
  requireValid(result.steps.length === rows)
  return result
}
