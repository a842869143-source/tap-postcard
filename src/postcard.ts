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
import { clamp, publicLink, topics } from './model.ts'
import icon from '../art/icon.svg'
import patches from '../art/patches.webp'
import type { Lesson, Point } from './model.ts'

// Keep the same row-major order in the app, printable sheet and exported picture.
export const paperTints = ['#e5efff', '#def5ec', '#fff0cc', '#ffe6de'] as const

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
    const rows: string[] = []
    let line = ''
    for (const part of s.match(/[A-Za-z0-9]+|[^\s]|\s+/gu) ?? []) {
      const tokens = c.measureText(part).width > w ? Array.from(part) : [part]
      for (const token of tokens) {
        if (line && c.measureText(line + token).width > w) {
          rows.push(line.trim())
          line = ''
        }
        line += token
      }
    }
    if (line.trim()) rows.push(line.trim())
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
function closeUp(c: Brush, img: HTMLImageElement, p: Point, X: number, Y: number) {
  const W = 506,
    H = 274
  const scale = Math.max(W / (img.naturalWidth * 0.61), H / (img.naturalHeight * 0.72))
  const fullW = img.naturalWidth * scale,
    fullH = img.naturalHeight * scale
  const ox = clamp(fullW * p.x - W / 2, 0, fullW - W),
    oy = clamp(fullH * p.y - H / 2, 0, fullH - H)
  const x = X + fullW * p.x - ox,
    y = Y + fullH * p.y - oy
  c.save()
  box(c, X - 5, Y - 5, W + 10, H + 10, 25, '#b0c1eb')
  rounded(c, X, Y, W, H, 22)
  c.clip()
  c.drawImage(img, X - ox, Y - oy, fullW, fullH)
  c.restore()
  for (const [color, width, r] of [
    ['#ffffff', 18, 76],
    ['#dc4313', 10, 76],
  ] as const) {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
}

export async function makeCard(lesson: Lesson): Promise<Blob> {
  const wire = serialize(lesson)
  const H = height(lesson.steps.length, wire.length)
  const c = surface(PAPER, H)
  const zh = lesson.lang === 'zh'
  const sample = !!lesson.topic
  const theme = lesson.topic ? topics.indexOf(lesson.topic) : 0
  const tint = paperTints[theme]!
  const logo = await image(icon)
  box(c, 0, 0, PAPER, HEADER, 0, tint)
  c.drawImage(logo, 48, 28, 68, 68)
  label(c, zh ? '放心点  ·  手机练习图' : 'TapPostcard  ·  Phone practice', 134, 63, 35, INK, 700)
  if (sample) drawBadge(c, await image(patches), theme, 647, 76, 202)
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
    sample ? (zh ? '扫码直接练' : 'Scan to practice') : zh ? '扫码后选这张图' : 'Scan, pick this image',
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
    closeUp(c, img, s.point, 630, top + 492)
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
  const blob = await new Promise<Blob>((resolve, reject) =>
    c.canvas.toBlob(b => (b ? resolve(b) : reject(new Error('encode'))), 'image/png'),
  )
  c.canvas.width = 0
  return blob
}

export async function openCard(file: File): Promise<Lesson> {
  const img = await fromFile(file)
  const W = img.naturalWidth,
    H = img.naturalHeight
  // Read only the bottom band. Never interpret QR links, HTML, scripts or image metadata.
  const bandHeight = Math.min(H, Math.ceil((1200 * W) / PAPER))
  if (W > 6000 || W < MIN_WIDTH || H <= W) throw new Error('invalid-card')
  const strip = surface(W, bandHeight, true)
  strip.drawImage(img, 0, bandHeight - H)
  const pixels = strip.getImageData(0, 0, W, bandHeight).data
  const plan = readPlan(W, H, (x, y) => {
    const i = ((y + bandHeight - H) * W + x) * 4
    return pixels[i]! + pixels[i + 1]! + pixels[i + 2]! < 420
  })
  strip.canvas.width = 0
  const steps = plan.steps.map((s, i) => {
    const r = screenBox(s, i)
    const w = Math.round((r.w * W) / PAPER),
      h = Math.round((r.h * W) / PAPER)
    const c = surface(Math.min(w, r.w), Math.min(h, r.h))
    c.drawImage(img, (r.x * W) / PAPER, (r.y * W) / PAPER, w, h, 0, 0, c.canvas.width, c.canvas.height)
    return { text: s.text, point: s.point, ...frame(c) }
  })
  return { title: plan.title, lang: plan.lang, steps }
}
