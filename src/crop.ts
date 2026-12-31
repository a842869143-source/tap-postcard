import { frame, image, maskBox, screenshotShape, surface, tapPixel } from './images.ts'
import { clamp } from './model.ts'
import type { DraftStep, Point, Rect, Size } from './model.ts'

// All crop edges are integer pixel boundaries. The right and bottom edges
// are exclusive, except for a tap at the very end of the original image.
export function canCrop(size: Size, box: Rect) {
  const { x, y, w, h } = box
  return (
    [x, y, w, h].every(Number.isInteger) &&
    x >= 0 &&
    y >= 0 &&
    x + w <= size.w &&
    y + h <= size.h &&
    (w !== size.w || h !== size.h) &&
    screenshotShape(box)
  )
}

export function croppedTap({ w, h, point }: DraftStep, box: Rect): Point | null {
  if (!point || !box.w || !box.h) return null
  const x = tapPixel(point.x, w) - box.x
  const y = tapPixel(point.y, h) - box.y
  if (x < 0 || y < 0 || x >= box.w || y >= box.h) return null
  return { x: clamp((point.x * w - box.x) / box.w), y: clamp((point.y * h - box.y) / box.h) }
}

// Intersect the pixels flatten() actually covers. Keep the normalized edges
// inside those same pixels even when e.g. 29 / 100 * 100 is just below 29.
function coveredInterval(start: number, end: number, length: number) {
  let pos = start / length
  if (pos * length < start) pos += Number.EPSILON
  let span = (end - start) / length
  if ((pos + span) * length > end) span -= 4 * Number.EPSILON
  return [pos, span] as const
}

export function croppedMasks(step: DraftStep, box: Rect): Rect[] {
  const masks: Rect[] = []
  for (const mask of step.masks) {
    const r = maskBox(mask, step)
    const left = Math.max(0, r.x - box.x)
    const top = Math.max(0, r.y - box.y)
    const right = Math.min(box.w, r.x + r.w - box.x)
    const bottom = Math.min(box.h, r.y + r.h - box.y)
    if (right <= left || bottom <= top) continue
    const [x, w] = coveredInterval(left, right, box.w)
    const [y, h] = coveredInterval(top, bottom, box.h)
    masks.push({ x, y, w, h })
  }
  return masks
}

// The new step owns a fresh, tightly sized PNG. Only the in-memory undo
// history (or another step using the same picture) can retain the old frame.
export async function cropStep(step: DraftStep, box: Rect): Promise<DraftStep> {
  if (!canCrop(step, box)) throw new Error('shape')
  const img = await image(step.src)
  if (img.naturalWidth !== step.w || img.naturalHeight !== step.h) throw new Error('image')
  const { x, y, w, h } = box
  const c = surface(w, h)
  try {
    c.imageSmoothingEnabled = false
    c.drawImage(img, x, y, w, h, 0, 0, w, h)
    return {
      ...frame(c),
      text: step.text,
      point: croppedTap(step, box),
      masks: croppedMasks(step, box),
    }
  } finally {
    c.canvas.width = 0
  }
}
