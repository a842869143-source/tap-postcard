import { clamp, MAX_TITLE } from './model.ts'
import type { Lesson, Step, Point, Size } from './model.ts'

// A review may have gaps. Keep the original order, but never the public URL
// of a full lesson. Its QR needs to open the reader, like any other custom PNG.
export function reviewLesson(lesson: Lesson, selected: readonly number[]): Lesson {
  const steps = lesson.steps.filter((_, i) => selected.includes(i))
  if (!steps.length) throw new Error('empty-review')
  const suffix = lesson.lang === 'zh' ? ' · 复习' : ' · Review'
  return {
    title: lesson.title.length + suffix.length <= MAX_TITLE ? lesson.title + suffix : lesson.title,
    lang: lesson.lang,
    steps,
  }
}

export function stepDuration(text: string, slow = false): number {
  // Extra reading time for a full sentence. Long captions stay visible for up to 12 s.
  const units = Array.from(text).reduce((n, c) => n + (c.charCodeAt(0) < 128 ? 0.42 : 1), 0)
  return Math.round(clamp(2400 + units * 91, 3500, 7000) * (slow ? 1.7 : 1))
}

// Shared crop for the zoom dialog, step picker, demo and GIF. Edge targets
// keep their actual positions when the crop hits a screen boundary.
export function detailCrop(step: Step, width = 280, height = 164) {
  // Icons need their caption beneath them, and text buttons may be wider
  // than a centered 55% crop. Fit both while keeping the target point fixed.
  const cue = step.cue
  const minHeight = cue?.labelBelow ? step.h * 0.228 : 0
  const fraction = Math.min(
    1,
    Math.max(0.55, (cue?.w ?? 0) * 1.15, (minHeight * width) / height / step.w),
  )
  const scale = Math.max(width / (step.w * fraction), height / (step.h * 0.63))
  const w = width / scale
  const h = height / scale
  const x = clamp(step.point.x * step.w - w / 2, 0, step.w - w)
  const y = clamp(step.point.y * step.h - h * (cue?.labelBelow ? 0.39 : 0.5), 0, step.h - h)
  return {
    x,
    y,
    w,
    h,
    atX: (step.point.x * step.w - x) / w,
    atY: (step.point.y * step.h - y) / h,
  }
}

// Map a click in the visible crop back into normalized original coordinates.
// The minimum tap size is in CSS pixels, so scale the hit test to the full
// image as displayed inside the lens, not the smaller picture underneath.
export function fromDetail(step: Step, point: Point, size: Size) {
  const crop = detailCrop(step)
  return {
    p: { x: (crop.x + point.x * crop.w) / step.w, y: (crop.y + point.y * crop.h) / step.h },
    display: { w: (size.w * step.w) / crop.w, h: (size.h * step.h) / crop.h },
  }
}
