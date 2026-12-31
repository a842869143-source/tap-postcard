import encodeQR from 'qr'
import {
  CELL,
  MIN_WIDTH,
  HEADER,
  MARGIN,
  PAPER,
  ROW,
  drawPattern,
  height,
  readPlan,
  screenBox,
  serialize,
} from './format.ts'
import { BLUE, FONT, INK, box, frame, fromFile, image, label, rounded, surface } from './images.ts'
import type { Brush } from './images.ts'
import { detailCrop } from './rehearsal.ts'
import { outline } from './cues.ts'
import { png } from './encode.ts'
import { wrap } from './wrap.ts'
import { groupOf, publicLink, topics, slotOf } from './model.ts'
import icon from '../art/icon.svg'
import { patches } from './patches.ts'
import type { Lesson, Step } from './model.ts'

// Keep the same row-major order in the app, printable sheet and exported picture.
export const paperTints = [
  '#e5efff',
  '#def5ec',
  '#fff0cc',
  '#ffe6de',
  '#dff0fd',
  '#dcf3e5',
  '#e9e6fc',
  '#ffe4e9',
] as const

export function drawBadge(
  c: Brush,
  sprite: HTMLImageElement,
  i: number,
  x: number,
  y: number,
  size: number,
) {
  const unit = sprite.naturalWidth / 2
  c.drawImage(sprite, (i % 2) * unit, Math.floor(i / 2) * unit, unit, unit, x, y, size, size)
}

export function qrMatrix(link: string) {
  return encodeQR(link, 'raw', { ecc: 'medium', border: 4 })
}

function printQr(c: Brush, link: string) {
  const m = qrMatrix(link)
  const scale = Math.max(1, Math.floor(270 / m.length))
  const left = 1030 - Math.floor((m.length * scale) / 2)
  const top = 157 - Math.floor((m.length * scale) / 2)
  box(c, 888, 15, 284, 284, 26, 'white')
  c.fillStyle = INK
  for (let y = 0; y < m.length; y++)
    m[y]!.forEach((on, x) => {
      if (on) c.fillRect(left + x * scale, top + y * scale, scale, scale)
    })
}

export function lines(
  c: Brush,
  s: string,
  x: number,
  center: number,
  w: number,
  h: number,
  max: number,
  align: CanvasTextAlign = 'left',
) {
  for (let size = max; size >= 16; size -= 2) {
    c.font = '700 ' + size + 'px ' + FONT
    const rows = wrap(s, w, text => c.measureText(text).width)
    if (size > Math.max(16, max - 8) && rows.length > 1 && Array.from(rows.at(-1)!).length === 1)
      continue
    const gap = Math.round(size * 1.35)
    if (gap * rows.length <= h || size === 16) {
      rows.forEach((row, i) =>
        label(c, row, x, center + (i - (rows.length - 1) / 2) * gap, size, INK, 700, align),
      )
      return
    }
  }
}

// The zoom is printed separately from the unmarked frame. It can never bleed
// into the independent attempt when the image is read back.
function closeUp(c: Brush, img: HTMLImageElement, step: Step, X: number, Y: number) {
  const W = 506,
    H = 274
  const crop = detailCrop(step, W, H)
  c.save()
  box(c, X - 5, Y - 5, W + 10, H + 10, 25, '#b0c1eb')
  rounded(c, X, Y, W, H, 22)
  c.clip()
  c.drawImage(img, crop.x, crop.y, crop.w, crop.h, X, Y, W, H)
  // A tap may be on the very first pixel after a crop. Keep the highlight
  // clipped too, or its left edge can mark the reusable screen next door.
  outline(c, step, X + crop.atX * W, Y + crop.atY * H, W / crop.w, 76, 10)
  c.restore()
}

export async function makeCard(lesson: Lesson): Promise<Blob> {
  const wire = serialize(lesson)
  const H = height(lesson.steps.length, wire.length)
  const c = surface(PAPER, H)
  try {
    const zh = lesson.lang === 'zh'
    const sample = !!lesson.topic
    const theme = lesson.topic ? topics.indexOf(lesson.topic) : 0
    const tint = paperTints[theme]!
    const logo = await image(icon)
    box(c, 0, 0, PAPER, HEADER, 0, tint)
    c.drawImage(logo, 48, 28, 68, 68)
    label(c, zh ? '放心点  ·  手机练习图' : 'TapPostcard  ·  Phone practice', 134, 63, 35, INK, 700)
    if (lesson.topic)
      drawBadge(c, await image(patches[groupOf(lesson.topic)]), slotOf(lesson.topic), 647, 76, 202)
    lines(c, lesson.title, 48, 180, sample ? 585 : 803, 174, 70)
    label(
      c,
      zh ? '在图片上练习，不会操作真实手机。' : 'Practice picture only. No real actions.',
      52,
      309,
      34,
      INK,
      500,
    )
    printQr(c, publicLink(lesson.topic ?? 'open', lesson.lang, location))
    label(
      c,
      sample
        ? zh
          ? '扫码直接练'
          : 'Scan to practice'
        : zh
          ? '扫码后选这张图'
          : 'Scan, pick this image',
      1030,
      328,
      25,
      BLUE,
      700,
      'center',
    )
    for (let i = 0; i < lesson.steps.length; i++) {
      const s = lesson.steps[i]!
      const top = HEADER + ROW * i
      const img = await image(s.src)
      const b = screenBox(s, i)
      // Keep the original screen rectangle clear so the v1 reader can reuse it.
      box(c, 0, top, PAPER, ROW, 0, '#fcfbf7')
      box(c, 20, top + 20, 580, ROW - 40, 36, tint)
      if (i) {
        c.fillStyle = '#cbd3df'
        for (let x = 34; x < PAPER - 34; x += 32) c.fillRect(x, top, 18, 3)
      }
      box(c, b.x - 10, b.y - 10, b.w + 20, b.h + 20, 17, INK)
      c.drawImage(img, b.x, b.y, b.w, b.h)
      box(c, 630, top + 70, 158, 72, 36, BLUE)
      label(
        c,
        zh ? '第 ' + (i + 1) + ' 步' : 'Step ' + (i + 1),
        709,
        top + 106,
        36,
        'white',
        700,
        'center',
      )
      for (let j = 0; j < lesson.steps.length; j++) {
        box(c, 826 + j * 63, top + 99, 52, 14, 7, j <= i ? BLUE : '#d9dfeb')
      }
      lines(c, s.text, 630, top + 275, 515, 236, 50)
      label(c, zh ? '看这里，点圈里的位置' : 'Tap the circled spot', 630, top + 443, 33, BLUE, 700)
      closeUp(c, img, s, 630, top + 492)
    }
    const y = HEADER + ROW * lesson.steps.length
    label(
      c,
      zh
        ? '请保留整张图。打开「放心点」，选择「打开练习图」。'
        : 'Keep the full image. In TapPostcard, choose “Open a card”.',
      MARGIN,
      y + 46,
      33,
      INK,
      700,
    )
    label(
      c,
      zh
        ? '下方点阵保存了文字和点按位置。转发前，请检查整张图是否有隐私。'
        : 'The strip stores text and tap positions. Check for private details before sharing.',
      MARGIN,
      y + 98,
      26,
      '#485c80',
      500,
    )
    c.fillStyle = INK
    drawPattern(wire, H, (x, y) => c.fillRect(x, y, CELL, CELL))
    return await png(c.canvas)
  } finally {
    c.canvas.width = 0
  }
}

export async function openCard(file: File): Promise<Lesson> {
  return readCard(await fromFile(file))
}

export function readCard(img: HTMLImageElement): Lesson {
  const W = img.naturalWidth,
    H = img.naturalHeight
  // Read only the bottom band. Never interpret QR links, HTML, scripts or image metadata.
  const bandHeight = Math.min(H, Math.ceil((1200 * W) / PAPER))
  if (W > 6000 || W < MIN_WIDTH || H <= W) throw new Error('invalid-card')
  const strip = surface(W, bandHeight, true)
  strip.drawImage(img, 0, bandHeight - H)
  const pixels = strip.getImageData(0, 0, W, bandHeight).data
  strip.canvas.width = 0
  const plan = readPlan(W, H, (x, y) => {
    const i = ((y + bandHeight - H) * W + x) * 4
    return pixels[i]! + pixels[i + 1]! + pixels[i + 2]! < 420
  })
  const steps = plan.steps.map((s, i) => {
    const r = screenBox(s, i)
    const w = Math.round((r.w * W) / PAPER),
      h = Math.round((r.h * W) / PAPER)
    // A resized wide picture can round to e.g. 101 × 25. Keep every
    // reconstructed frame inside the same v1 bounds for another round trip.
    const cw = Math.min(w, r.w),
      ch = Math.min(h, r.h)
    const c = surface(Math.max(cw, Math.ceil(ch / 5)), Math.max(ch, Math.ceil(cw / 4)))
    c.drawImage(img, (r.x * W) / PAPER, (r.y * W) / PAPER, w, h, 0, 0, c.canvas.width, c.canvas.height)
    return { text: s.text, point: s.point, ...frame(c) }
  })
  return { title: plan.title, lang: plan.lang, steps }
}
