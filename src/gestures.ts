import { clamp } from './model.ts'
import type { Point } from './model.ts'

export const gestureIds = ['hold', 'swipe', 'drag', 'zoom'] as const
export type GestureId = (typeof gestureIds)[number]

export function isGesture(value: string): value is GestureId {
  return (gestureIds as readonly string[]).includes(value)
}

export const holdMs = 1000
export const brightnessGoal = 70
export const zoomGoal = 150

// A null photo means the first picture is visible but hasn't been changed yet.
// Coming back to picture zero after swiping still counts as a successful turn.
export interface GestureValues {
  hold: boolean
  swipe: number | null
  drag: number
  zoom: number
}
export const gestureStart: Readonly<GestureValues> = { hold: false, swipe: null, drag: 30, zoom: 100 }

export function gestureDone(values: GestureValues, id: GestureId): boolean {
  switch (id) {
    case 'hold':
      return values.hold
    case 'swipe':
      return values.swipe !== null
    case 'drag':
      return values.drag >= brightnessGoal
    case 'zoom':
      return values.zoom >= zoomGoal
  }
}

// A direct link may start at any exercise. Visit the remaining ones in order.
export function nextGesture(values: GestureValues, id: GestureId): GestureId | undefined {
  const i = gestureIds.indexOf(id)
  return [...gestureIds.slice(i + 1), ...gestureIds.slice(0, i)].find(key => !gestureDone(values, key))
}

export function distance(a: Point, b: Point) {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

export type Tap = Point & { at: number }

export function holdPhase(start: Tap, current: Tap) {
  if (distance(start, current) > 28) return 'moved'
  return current.at - start.at >= holdMs ? 'complete' : 'holding'
}

// No velocity requirement. Allow a little hand tremor and ignore page scrolling.
export function photoDirection(from: Point, to: Point, width: number): -1 | 0 | 1 {
  const dx = to.x - from.x
  const threshold = clamp(width * 0.12, 28, 60)
  if (width > 0 && Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(to.y - from.y)) {
    return dx < 0 ? 1 : -1
  }
  return 0
}

export function turnPhoto(photo: number | null, by: -1 | 1, count: number) {
  return ((photo ?? 0) + count + by) % count
}

export function zoomLevel(value: number) {
  return clamp(Math.round(value), 100, 300)
}

// Recompute from the original span each time, so event rate cannot affect scale.
export function pinchLevel(level: number, startSpan: number, span: number) {
  if (startSpan < 12 || !Number.isFinite(startSpan) || !Number.isFinite(span)) return level
  return zoomLevel((level * span) / startSpan)
}

export function doubleTap(first: Tap | undefined, second: Tap) {
  if (!first) return false
  const elapsed = second.at - first.at
  return elapsed >= 0 && elapsed <= 550 && distance(first, second) <= 32
}
