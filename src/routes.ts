import { demo } from './lessons.ts'
import { isTopic } from './model.ts'
import type { Lang, Lesson, Group, Bookmark } from './model.ts'
import { defaultPlan, parsePlan, planPath } from './plan.ts'
import type { Plan } from './plan.ts'
import { isGesture } from './gestures.ts'
import type { GestureId } from './gestures.ts'

export type Page =
  | 'home'
  | 'sheet'
  | 'open'
  | 'create'
  | 'practice'
  | 'preview'
  | 'plan'
  | 'classroom'
  | 'gestures'
  | 'safety'
export type Route = {
  page: Page
  lang: Lang
  lesson?: Lesson
  watching?: boolean
  watchAt?: number
  group?: Group
  resume?: Bookmark
  plan?: Plan
  // Temporary practice of checked tasks. Do not include this in the URL.
  repeat?: Plan
  badPlan?: boolean
  gesture?: GestureId
}

export function current(): Route {
  const [prefix = '', id = '', mode = '', chapter = '', ...extra] = location.hash.slice(1).split('/')
  const lang = prefix === 'en' ? 'en' : 'zh'
  if (id === 'gestures') return { lang, page: 'gestures', gesture: isGesture(mode) ? mode : 'hold' }
  if (id === 'safety') return { lang, page: 'safety' }
  if (id === 'plan') {
    if (!mode && !chapter && !extra.length) return { lang, page: 'plan', plan: defaultPlan }
    const plan = parsePlan(mode)
    if (plan) {
      // A temporary review lives in the current component. On refresh or
      // history restoration return to the plan without replaying a selection.
      if ((!chapter || chapter === 'review') && !extra.length) return { lang, page: 'plan', plan }
      if (chapter === 'class' && !extra.length) return { lang, page: 'classroom', plan }
      if (
        isTopic(chapter) &&
        plan.includes(chapter) &&
        (!extra.length || (extra.length === 1 && extra[0] === 'watch'))
      )
        return {
          lang,
          page: 'practice',
          lesson: demo(chapter, lang),
          watching: extra[0] === 'watch',
          plan,
        }
    }
    return { lang, page: 'plan', plan: defaultPlan, badPlan: true }
  }
  if (isTopic(id)) {
    const lesson = demo(id, lang)
    const watching = mode === 'watch'
    // A family help link starts a paused demo. Never skip a practice step.
    const watchAt =
      watching && !extra.length && /^[1-5]$/.test(chapter) && Number(chapter) <= lesson.steps.length
        ? Number(chapter) - 1
        : undefined
    return { lang, page: 'practice', lesson, watching, watchAt }
  }
  const group =
    id === 'outing' || (['sheet', 'open', 'create'].includes(id) && mode === 'outing')
      ? 'outing'
      : 'daily'
  return { lang, group, page: id === 'create' || id === 'open' || id === 'sheet' ? id : 'home' }
}

// Only public route names belong in history. Never serialize a private title,
// screenshot, selected review steps, answers or completion state.
export function routeHash(route: Route, group: Group): string {
  const root = '#' + route.lang
  // Do not turn a malformed link into a valid plan on a language change.
  if (route.page === 'plan' && route.badPlan) return root + '/plan/invalid'
  if (route.plan && route.repeat) return root + '/' + planPath(route.plan) + '/review'
  const suffix = group === 'outing' ? '/outing' : ''
  switch (route.page) {
    case 'home':
      return root + suffix
    case 'open':
    case 'sheet':
      return root + '/' + route.page + suffix
    case 'create':
    case 'preview':
      return root + '/create' + suffix
    case 'gestures':
      return root + '/gestures/' + (route.gesture ?? 'hold')
    case 'safety':
      return root + '/safety'
    case 'plan':
    case 'classroom':
      return (
        root + '/' + planPath(route.plan ?? defaultPlan) + (route.page === 'classroom' ? '/class' : '')
      )
    case 'practice': {
      if (!route.lesson?.topic) return root + '/open' + suffix
      const plan = route.plan ? planPath(route.plan) + '/' : ''
      return root + '/' + plan + route.lesson.topic + (route.watching ? '/watch' : '')
    }
  }
}
