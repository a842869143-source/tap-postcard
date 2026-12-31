import { isTopic, publicLink } from './model.ts'
import type { Topic, Lang } from './model.ts'

// A plan is a short, ordered list of public lesson names. It has no free text,
// private cards, saved state or identifying token. One item is useful in class.
export const planLimit = 4
export type Plan = readonly Topic[]
export const presets = [
  { title: ['分享照片', 'Photo walk'], ids: ['camera', 'favorite', 'photo'] },
  { title: ['出门前', 'Day trip'], ids: ['alarm', 'weather', 'bus'] },
  { title: ['和家人联系', 'Family time'], ids: ['type', 'call', 'photo'] },
] as const satisfies readonly { title: readonly [string, string]; ids: Plan }[]
export const defaultPlan: Plan = presets[0].ids

// Reject malformed paths as a whole. Silently dropping or reordering an
// unknown item could send a relative to a different lesson than intended.
export function parsePlan(raw: string): Topic[] | undefined {
  if (!raw || raw.length > 40) return
  const ids = raw.split(',')
  if (ids.length <= planLimit && new Set(ids).size === ids.length && ids.every(isTopic)) return ids
}

export function planPath(ids: Plan): string {
  if (!ids.every(isTopic) || !parsePlan(ids.join(','))) throw new Error('invalid-plan')
  return 'plan/' + ids.join(',')
}

export function planLink(ids: Plan, lang: Lang, location: Location): string {
  return publicLink('', lang, location) + '/' + planPath(ids)
}

export function moveTopic(ids: Plan, id: Topic, by: -1 | 1): Plan {
  const start = ids.indexOf(id)
  const end = start + by
  if (start < 0 || end < 0 || end >= ids.length) return ids
  const next = ids.slice()
  next.splice(start, 1)
  next.splice(end, 0, id)
  return next
}

export function toggleTopic(ids: Plan, id: Topic): Plan {
  if (ids.includes(id)) return ids.filter(item => item !== id)
  return ids.length < planLimit ? [...ids, id] : ids
}

export function nextInPlan(ids: Plan, completed: Plan, after?: Topic): Topic | undefined {
  const index = after ? ids.indexOf(after) : -1
  return [...ids.slice(index + 1), ...ids.slice(0, index < 0 ? 0 : index)].find(
    id => !completed.includes(id),
  )
}
