export type Lang = 'zh' | 'en'
// Groups fit the four tickets on a single A4 handout. Their order matches
// the quadrants of each group's fabric illustration.
export const groups = {
  daily: ['photo', 'call', 'type', 'alarm'],
  outing: ['weather', 'bus', 'camera', 'favorite'],
} as const
export type Group = keyof typeof groups
export const topics = [...groups.daily, ...groups.outing] as const
export type Topic = (typeof topics)[number]
export type Outing = (typeof groups.outing)[number]

export function groupOf(topic: Topic): Group {
  return (groups.outing as readonly Topic[]).includes(topic) ? 'outing' : 'daily'
}

export function slotOf(topic: Topic) {
  return (groups[groupOf(topic)] as readonly Topic[]).indexOf(topic)
}
// Continue within this set, wrapping once so a deep link can be the starting point.
export function nextTopic(current: Topic, completed: readonly Topic[]): Topic | undefined {
  const pack = groups[groupOf(current)]
  const at = slotOf(current)
  return [...pack.slice(at + 1), ...pack.slice(0, at)].find(id => !completed.includes(id))
}

// Only a built-in lesson can leave a bookmark. Never store the lesson itself.
export interface Bookmark {
  topic: Topic
  at: number
  free: boolean
  tricky: number[]
}
export interface Point {
  x: number
  y: number
}
export interface Size {
  w: number
  h: number
}
export type Rect = Point & Size
export interface Frame extends Size {
  src: string
}
export interface Instruction {
  text: string
  point: Point
}
// Optional artwork geometry for fictional controls only. It is not part of
// the postcard format, and is discarded when a user remixes a lesson.
export type Cue = Size & { labelBelow?: boolean }
export type Step = Frame & Instruction & { cue?: Cue }
export interface Lesson {
  lang: Lang
  title: string
  topic?: Topic
  steps: Step[]
}
export interface DraftStep extends Frame {
  text: string
  point: Point | null
  masks: Rect[]
}
export interface Draft {
  title: string
  lang: Lang
  steps: DraftStep[]
}

export const MAX_STEPS = 5
export const MAX_TITLE = 36
export const MAX_TEXT = 52
export const MAX_FILE_SIZE = 16 * 1024 * 1024
export const MAX_PIXELS = 24_000_000
export const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value))

export function relativePoint(clientX: number, clientY: number, rect: DOMRect): Point {
  return { x: clamp((clientX - rect.left) / rect.width), y: clamp((clientY - rect.top) / rect.height) }
}

export function rectangle(a: Point, b: Point): Rect {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }
}

// Keep the touch target at least 56px even at the edges. No invisible skip button.
export function targetRect(point: Point, size: Size): Rect {
  const side = Math.max(56, Math.min(86, size.w * 0.215))
  const w = Math.min(size.w, side)
  const h = Math.min(size.h, side)
  return {
    x: clamp(point.x * size.w - w / 2, 0, size.w - w),
    y: clamp(point.y * size.h - h / 2, 0, size.h - h),
    w,
    h,
  }
}

export function hit(point: Point, target: Point, size: Size): boolean {
  const rect = targetRect(target, size)
  return (
    point.x * size.w >= rect.x &&
    point.x * size.w <= rect.x + rect.w &&
    point.y * size.h >= rect.y &&
    point.y * size.h <= rect.y + rect.h
  )
}

export function validText(s: unknown, max: number): s is string {
  return (
    typeof s === 'string' &&
    !!s.trim() &&
    s.length <= max &&
    !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(s)
  )
}

export function ready(s: DraftStep): s is DraftStep & { point: Point } {
  return !!s.point && validText(s.text, MAX_TEXT)
}

export function remix(lesson: Lesson): Draft {
  return {
    title: lesson.title,
    lang: lesson.lang,
    steps: lesson.steps.map(({ src, w, h, point, text }) => ({ src, w, h, point, text, masks: [] })),
  }
}

export function isTopic(id: string): id is Topic {
  return (topics as readonly string[]).includes(id)
}

export const publicSite = 'https://a842869143-source.github.io/tap-postcard/'
export function publicLink(route: Topic | 'open' | '', lang: Lang, location: Location): string {
  // Rebuild from origin/path. Never forward incoming query strings or other fragments.
  const base = location.protocol === 'https:' ? new URL('./', location.href).href : publicSite
  return base + '#' + lang + (route ? '/' + route : '')
}
