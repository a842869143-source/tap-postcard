// A GIF is a viewing copy. It is never decoded as a lesson. Accept only a
// Lesson (already flattened by the editor), never a raw editor draft.
import { GIFEncoder, quantize, applyPalette } from 'gifenc'
import { BLUE, INK, box, label, image, rounded, surface } from './images.ts'
import { lines, paperTints } from './postcard.ts'
import { detailCrop, stepDuration } from './rehearsal.ts'
import { topics } from './model.ts'
import type { Brush } from './images.ts'
import type { Lesson } from './model.ts'
import icon from '../art/icon.svg'

const W = 640,
  H = 936
const ORANGE = '#d84a14'

function target(c: Brush, x: number, y: number, r: number) {
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.strokeStyle = 'white'
  c.lineWidth = 13
  c.stroke()
  c.strokeStyle = ORANGE
  c.lineWidth = 7
  c.stroke()
}

function paintStep(
  c: Brush,
  lesson: Lesson,
  at: number,
  screen: HTMLImageElement,
  logo: HTMLImageElement,
  zoom: boolean,
) {
  const zh = lesson.lang === 'zh',
    step = lesson.steps[at]!
  const theme = lesson.topic ? topics.indexOf(lesson.topic) : 0
  c.fillStyle = '#fffcf5'
  c.fillRect(0, 0, W, H)
  c.drawImage(logo, 29, 23, 46, 46)
  lines(c, lesson.title, 88, 46, 360, 73, 29)
  box(c, W - 162, 21, 132, 50, 25, BLUE)
  label(
    c,
    (zh ? '第 ' : 'Step ') + (at + 1) + ' / ' + lesson.steps.length + (zh ? ' 步' : ''),
    W - 96,
    46,
    22,
    'white',
    700,
    'center',
  )
  const block = (W - 60 + 9) / lesson.steps.length
  lesson.steps.forEach((_, n) => box(c, 30 + block * n, 90, block - 9, 8, 4, n <= at ? BLUE : '#d8dfed'))
  lines(c, step.text, W / 2, 165, W - 62, 116, 43, 'center')
  box(c, 20, 230, W - 40, 624, 31, paperTints[theme]!)
  const scale = Math.min(536 / step.w, 560 / step.h)
  const w = step.w * scale,
    h = step.h * scale
  const x = (W - w) / 2,
    y = 542 - h / 2
  const tx = x + w * step.point.x,
    ty = y + h * step.point.y
  box(c, x - 7, y - 7, w + 14, h + 14, 13, INK)
  c.drawImage(screen, x, y, w, h)
  target(c, tx, ty, 32)
  if (zoom) {
    const width = 380,
      height = 192
    const left = (W - width) / 2,
      top = ty > 542 ? 270 : 622
    const crop = detailCrop(step, width, height)
    const cx = left + width * crop.atX,
      cy = top + height * crop.atY
    c.save()
    c.setLineDash([5, 9])
    c.strokeStyle = '#113c79'
    c.lineWidth = 4
    const vx = cx - tx,
      vy = cy - ty,
      len = Math.hypot(vx, vy)
    c.beginPath()
    c.moveTo(tx + (vx * 42) / len, ty + (vy * 42) / len)
    c.lineTo(cx, cy)
    c.stroke()
    c.restore()
    box(c, left - 9, top - 9, width + 18, height + 18, 23, BLUE)
    box(c, left - 6, top - 6, width + 12, height + 12, 21, 'white')
    c.save()
    rounded(c, left, top, width, height, 16)
    c.clip()
    c.drawImage(screen, crop.x, crop.y, crop.w, crop.h, left, top, width, height)
    c.restore()
    target(c, cx, cy, 38)
  }
  label(c, zh ? '放心点  ·  操作演示' : 'TapPostcard  ·  Demo', 32, 893, 24, INK, 700)
  label(c, zh ? '只看图，不会操作手机' : 'Pictures only', W - 32, 893, 21, '#485b78', 500, 'right')
}

// The demo QR and its preview refer to the same built-in lesson. Only
// render the first still here. Animated encoding requires an explicit click.
export async function demoPoster(lesson: Lesson) {
  const [screen, logo] = await Promise.all([image(lesson.steps[0]!.src), image(icon)])
  const c = surface(W, H, true)
  try {
    paintStep(c, lesson, 0, screen, logo, false)
    return c.canvas.toDataURL('image/png')
  } finally {
    c.canvas.width = 0
  }
}

export async function makeClip(lesson: Lesson, signal: AbortSignal, progress: (done: number) => void) {
  const c = surface(W, H, true)
  const encoder = GIFEncoder()
  const logo = await image(icon)
  let still = ''
  try {
    for (const [i, step] of lesson.steps.entries()) {
      const screen = await image(step.src)
      const ms = stepDuration(step.text)
      for (const zoom of [false, true]) {
        // Yield between bounded frames so that Close remains responsive.
        await new Promise<void>(resolve => window.setTimeout(resolve, 0))
        if (signal.aborted) throw new DOMException('Cancelled', 'AbortError')
        paintStep(c, lesson, i, screen, logo, zoom)
        if (i === 0 && !zoom) still = c.canvas.toDataURL('image/png')
        const rgba = c.getImageData(0, 0, W, H).data
        // A bounded 4096-bin pass avoids long quantization pauses for photos.
        const palette = quantize(rgba, 256, { format: 'rgb444' })
        encoder.writeFrame(applyPalette(rgba, palette), W, H, {
          palette,
          delay: zoom ? ms * 0.58 : ms * 0.42,
          repeat: 0,
          dispose: 1,
        })
      }
      progress(i + 1)
    }
    encoder.finish()
    const file = new File([encoder.bytes()], 'TapPostcard-' + (lesson.topic || 'practice') + '.gif', {
      type: 'image/gif',
    })
    return { file, still }
  } finally {
    c.canvas.width = 0
  }
}
