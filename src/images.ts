import { MAX_FILE_SIZE, MAX_PIXELS, MAX_TITLE, ready, validText } from './model.ts'
import type { Draft, DraftStep, Frame, Lesson, Rect, Size } from './model.ts'

export type Brush = CanvasRenderingContext2D
export const INK = '#18274b'
export const BLUE = '#214edc'
export const FONT =
  '"Segoe UI", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif'

export function surface(w: number, h: number, read = false) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d', { alpha: false, willReadFrequently: read })
  if (!c) throw new Error('canvas')
  c.fillStyle = '#fff'
  c.fillRect(0, 0, w, h)
  return c
}

export async function image(src: string): Promise<HTMLImageElement> {
  const el = new Image()
  return new Promise((resolve, reject) => {
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error('image'))
    el.src = src
  })
}

export function sizeOK({ w, h }: Size) {
  return w > 0 && h > 0 && w <= 16000 && h <= 16000 && w * h <= MAX_PIXELS
}

// Reject unsupported formats (in particular SVG/HTML), and bound the decoded size
// before letting the browser allocate a full pixel buffer. EXIF orientation is
// subsequently applied by the browser, not inferred from the header.
export function inspectBytes(bytes: Uint8Array): Size {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const u16 = (i: number) => data.getUint16(i)
  const u32 = (i: number) => data.getUint32(i)
  if (u32(0) === 0x89504e47 && u32(4) === 0x0d0a1a0a && u32(12) === 0x49484452)
    return { w: u32(16), h: u32(20) }
  if (u16(0) === 0xffd8) {
    let i = 2
    while (i < bytes.length - 9 && bytes[i] === 255) {
      while (bytes[i] === 255) i++
      const tag = bytes[i++]!
      if (tag === 0xd9 || tag === 0xda) break
      if (tag >= 0xc0 && tag <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(tag)) {
        return { w: u16(i + 5), h: u16(i + 3) }
      }
      const len = u16(i)
      if (len < 2) break
      i += len
    }
  }
  if (u32(0) === 0x52494646 && u32(8) === 0x57454250) {
    const code = u32(12)
    if (code === 0x56503858)
      return { w: (data.getUint32(24, true) & 0xffffff) + 1, h: (data.getUint32(26, true) >>> 8) + 1 }
    if (code === 0x56503820)
      return { w: data.getUint16(26, true) & 0x3fff, h: data.getUint16(28, true) & 0x3fff }
    if (code === 0x5650384c) {
      const dimensions = data.getUint32(21, true)
      return { w: (dimensions & 0x3fff) + 1, h: ((dimensions >>> 14) & 0x3fff) + 1 }
    }
  }
  throw new Error('file-type')
}

export async function fromFile(file: File) {
  if (!file.size || file.size > MAX_FILE_SIZE) throw new Error('file-size')
  const size = inspectBytes(new Uint8Array(await file.slice(0, 524288).arrayBuffer()))
  if (!sizeOK(size)) throw new Error('file-size')
  const src = URL.createObjectURL(file)
  try {
    const img = await image(src)
    if (!sizeOK({ w: img.naturalWidth, h: img.naturalHeight })) throw new Error('file-size')
    return img
  } finally {
    URL.revokeObjectURL(src)
  }
}

export function frame(ctx: Brush): Frame {
  const canvas = ctx.canvas
  const src = canvas.toDataURL('image/png')
  if (!src.startsWith('data:image/png')) throw new Error('canvas')
  return { w: canvas.width, h: canvas.height, src }
}

// Keep new screenshots and crops inside the postcard reader's aspect-ratio limits.
export function screenshotShape({ w, h }: Size) {
  return Math.min(w, h) >= 64 && w / h >= 0.205 && w / h <= 3.95
}

// Only use files in a user-initiated paste event. Some browsers expose the
// same file in both lists, so consult items only if files was empty.
export function pastedImages(data: DataTransfer | null): File[] {
  if (!data) return []
  const files = Array.from(data.files ?? [])
  if (!files.length) {
    for (const item of Array.from(data.items ?? [])) {
      if (item.kind !== 'file') continue
      const file = item.getAsFile()
      if (file) files.push(file)
    }
  }
  return files.filter(f => !f.type || f.type.startsWith('image/'))
}

export async function loadDraftImage(file: File): Promise<DraftStep> {
  const img = await fromFile(file)
  const W = img.naturalWidth,
    H = img.naturalHeight
  if (!screenshotShape({ w: W, h: H })) throw new Error('shape')
  const r = Math.min(1, 1080 / W, 1920 / H)
  const c = surface(Math.round(W * r), Math.round(H * r))
  c.drawImage(img, 0, 0, c.canvas.width, c.canvas.height)
  return { ...frame(c), point: null, masks: [], text: '' }
}

export function maskBox(mask: Rect, size: Size): Rect {
  const x = Math.floor(mask.x * size.w),
    y = Math.floor(mask.y * size.h)
  return {
    x,
    y,
    w: Math.ceil((mask.x + mask.w) * size.w) - x,
    h: Math.ceil((mask.y + mask.h) * size.h) - y,
  }
}

// A tap exactly on a pixel boundary can land a rounding error to its left
// after a crop (e.g. 29 / 100 * 100). Both the crop and cover check use this.
export function tapPixel(value: number, length: number) {
  return Math.min(length - 1, Math.floor(value * length + 1e-9))
}

export async function flatten(draft: Draft): Promise<Lesson> {
  if (!validText(draft.title, MAX_TITLE) || !draft.steps.length) throw new Error('incomplete')
  const steps = []
  for (const s of draft.steps) {
    if (!ready(s)) throw new Error('incomplete')
    const c = surface(s.w, s.h)
    c.drawImage(await image(s.src), 0, 0, s.w, s.h)
    // Paint first. Every downstream screen, close-up and export comes from this bitmap.
    c.fillStyle = INK
    for (const mask of s.masks) {
      const r = maskBox(mask, s)
      c.fillRect(r.x, r.y, r.w, r.h)
    }
    steps.push({ ...frame(c), text: s.text.trim(), point: { ...s.point } })
    c.canvas.width = 0
  }
  return { title: draft.title.trim(), lang: draft.lang, steps }
}

export function rounded(c: Brush, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath()
  const k = Math.min(w / 2, h / 2, r)
  c.moveTo(x + k, y)
  c.arcTo(x + w, y, x + w, y + h, k)
  c.arcTo(x + w, y + h, x, y + h, k)
  c.arcTo(x, y + h, x, y, k)
  c.arcTo(x, y, x + w, y, k)
  c.closePath()
}

export function box(c: Brush, x: number, y: number, w: number, h: number, r: number, color: string) {
  c.fillStyle = color
  rounded(c, x, y, w, h, r)
  c.fill()
}

export function label(
  c: Brush,
  txt: string,
  x: number,
  y: number,
  size: number,
  color = INK,
  weight = 600,
  align: CanvasTextAlign = 'left',
) {
  c.font = weight + ' ' + size + 'px ' + FONT
  c.fillStyle = color
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(txt, x, y)
}
