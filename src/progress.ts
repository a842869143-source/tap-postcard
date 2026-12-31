import { useCallback, useRef, useState } from 'preact/hooks'
import { groupOf } from './model.ts'
import type { Topic, Bookmark, Group } from './model.ts'
import type { Plan } from './plan.ts'

interface Attempt {
  done: Topic[]
  positions: Partial<Record<Topic, Bookmark>>
}

// Progress is deliberately confined to this tab's memory. A plan is keyed by
// its exact order, so a new plan opens cleanly even if it shares some tasks.
// The home sets still keep one resume point per set.
export function useProgress(plan?: Plan) {
  const marks = useRef<Partial<Record<Group, Bookmark>>>({})
  const [completed, record] = useState<Topic[]>([])
  const plans = useRef(new Map<string, Attempt>())
  const key = plan?.join()
  const attempt = useCallback((id: string) => {
    const saved = plans.current.get(id)
    if (saved) return saved
    const run: Attempt = { done: [], positions: {} }
    plans.current.set(id, run)
    return run
  }, [])
  const savePosition = useCallback(
    (mark: Bookmark) => {
      if (key) {
        const run = attempt(key)
        if (mark.at > 0) run.positions[mark.topic] = mark
        else delete run.positions[mark.topic]
        return
      }
      const group = groupOf(mark.topic)
      if (mark.at > 0) marks.current[group] = mark
      else if (marks.current[group]?.topic === mark.topic) delete marks.current[group]
    },
    [key, attempt],
  )

  const finish = useCallback(
    (topic: Topic) => {
      if (key) {
        const run = attempt(key)
        delete run.positions[topic]
        if (!run.done.includes(topic)) run.done = [...run.done, topic]
      } else {
        const group = groupOf(topic)
        if (marks.current[group]?.topic === topic) delete marks.current[group]
      }
      record(current => (current.includes(topic) ? current : [...current, topic]))
    },
    [key, attempt],
  )

  const bookmark = useCallback((topic: Topic, within?: Plan) => {
    if (within) return plans.current.get(within.join())?.positions[topic]
    const mark = marks.current[groupOf(topic)]
    return mark?.topic === topic ? mark : undefined
  }, [])

  return {
    bookmark,
    completed,
    marks: marks.current,
    savePosition,
    finish,
    progress: (key && plans.current.get(key)?.done) || [],
    restart: (ids: Plan) => plans.current.delete(ids.join()),
  }
}
