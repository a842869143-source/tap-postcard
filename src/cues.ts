import { rounded } from './images.ts'
import type { Brush } from './images.ts'
import type { Cue, Lang, Size, Step, Topic } from './model.ts'

// Outline the entire control. The captions and sizes below are drawn on
// a 360 x 622 stage, but all consumers use fractions of the source image.
export function cueFor(id: Topic, n: number, lang: Lang): Cue | undefined {
  const box = (w: number, h: number, labelBelow = false) => ({ w: w / 360, h: h / 622, labelBelow })
  switch (id) {
    case 'photo':
    case 'call':
      if (n === 1) return box(86, 86, true)
      if (id === 'call' && n === 2) return box(lang === 'zh' ? 130 : 172, 62)
      if (id === 'photo' && n === 3) return box(84, 52)
      break
    case 'type':
      if (n === 3) return box(84, 52)
      break
    case 'alarm':
      if (n === 1) return box(100, 66)
      if (n === 2) return box(84, 52)
      break
    case 'weather':
      if (n === 0) return box(94, 94, true)
      if (n === 1) return box(106, 56)
      return box(119, 63)
    case 'bus':
      if (n === 0) return box(94, 94, true)
      if (n === 1) return box(104, 60)
      if (n === 2) return box(152, 66)
      return box(273, 58)
    case 'camera':
      return n === 0 ? box(94, 94, true) : n === 1 ? box(97, 97) : box(84, 84)
    case 'favorite':
      if (n === 0) return box(94, 94, true)
      if (n === 2) return box(52, 55)
      if (n === 3) return box(250, 66)
  }
}

// Reused by all HTML highlights. Physical sizes differ between the phone,
// zoom dialog and chapter list but the ring always surrounds the same pixels.
export function cueStyle(step: Step, source: Size = step) {
  if (!step.cue) return {}
  return {
    width: (100 * step.cue.w * step.w) / source.w + '%',
    height: (100 * step.cue.h * step.h) / source.h + '%',
    borderRadius: '999px',
  }
}

// Match the outline on the exported card and GIF to the one in practice.
export function outline(
  c: Brush,
  step: Step,
  x: number,
  y: number,
  scale: number,
  radius: number,
  stroke: number,
) {
  const width = step.cue ? step.cue.w * step.w * scale : radius * 2
  const height = step.cue ? step.cue.h * step.h * scale : radius * 2
  rounded(c, x - width / 2, y - height / 2, width, height, Math.min(width, height) / 2)
  c.strokeStyle = '#fff'
  c.lineWidth = stroke * 1.85
  c.stroke()
  c.strokeStyle = '#d9430f'
  c.lineWidth = stroke
  c.stroke()
}
