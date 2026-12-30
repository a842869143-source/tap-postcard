import { MAX_STEPS } from './model.ts'
import type { Draft, DraftStep, Rect } from './model.ts'
import { maskBox } from './images.ts'

interface Snapshot {
  draft: Draft
  index: number
}
interface Edit {
  before: Snapshot
  after: Snapshot
}
export type TextField = 'title' | 'text'

// A snapshot shares the existing immutable steps and image strings. Cap retained images
// separately so repeatedly replacing a screenshot cannot retain 32 large PNGs.
const MAX_EDITS = 32
const MAX_IMAGES = 2 * MAX_STEPS

export class EditHistory {
  private edits: Edit[] = []
  private position = 0
  private typing?: TextField

  get canUndo() {
    return this.position > 0
  }
  get canRedo() {
    return this.position < this.edits.length
  }
  endInput() {
    this.typing = undefined
  }
  clear() {
    this.edits.length = this.position = 0
    this.endInput()
  }

  record(before: Snapshot, after: Snapshot, field?: TextField) {
    if (before.draft === after.draft) return
    const last = this.edits[this.position - 1]
    this.edits.length = this.position
    // Treat one focus session as one edit, including IME composition and native undo.
    if (
      field &&
      this.typing === field &&
      last?.after.draft === before.draft &&
      last.after.index === before.index
    ) {
      last.after = after
      const value = ({ draft, index }: Snapshot) =>
        field === 'title' ? draft.title : draft.steps[index]?.text
      if (value(last.before) === value(after)) {
        this.edits.pop()
        this.position--
        this.endInput()
      }
      return
    }
    this.typing = field
    this.edits.push({ before, after })
    const images = new Set(after.draft.steps.map(s => s.src))
    for (let i = this.edits.length - 1; i >= 0; i--) {
      for (const step of this.edits[i]!.before.draft.steps) images.add(step.src)
      if (images.size > MAX_IMAGES || this.edits.length - i > MAX_EDITS) {
        this.edits.splice(0, i + 1)
        break
      }
    }
    this.position = this.edits.length
  }

  undo() {
    this.endInput()
    return this.canUndo ? this.edits[--this.position]!.before : undefined
  }
  redo() {
    this.endInput()
    return this.canRedo ? this.edits[this.position++]!.after : undefined
  }
}

export function duplicateStep(draft: Draft, index: number): Draft | undefined {
  const step = draft.steps[index]
  if (!step || draft.steps.length >= MAX_STEPS) return
  const steps = draft.steps.slice()
  steps.splice(index + 1, 0, {
    ...step,
    point: step.point && { ...step.point },
    masks: step.masks.map(mask => ({ ...mask })),
  })
  return { ...draft, steps }
}

export function coversTap(step: DraftStep) {
  if (!step.point) return false
  const x = Math.min(step.w - 1, Math.floor(step.point.x * step.w))
  const y = Math.min(step.h - 1, Math.floor(step.point.y * step.h))
  return step.masks.some(mask => {
    const r = maskBox(mask, step)
    return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h
  })
}

// Compare the exact pixels that flatten() will paint, even if two gestures
// differ by a fraction of a pixel. Never transfer across different dimensions.
export function planCovers(draft: Draft, index: number) {
  const source = draft.steps[index]
  if (!source?.masks.length || draft.steps.length < 2) return
  const key = (mask: Rect) => {
    const { x, y, w, h } = maskBox(mask, source)
    return [x, y, w, h].join(',')
  }
  const targets: number[] = []
  const steps = draft.steps.map((step, i) => {
    if (i === index || step.w !== source.w || step.h !== source.h) return step
    const seen = new Set(step.masks.map(key))
    const additions: Rect[] = []
    for (const mask of source.masks) {
      const id = key(mask)
      if (seen.has(id)) continue
      seen.add(id)
      additions.push({ ...mask })
    }
    if (!additions.length) return step
    targets.push(i)
    return { ...step, masks: [...step.masks, ...additions] }
  })
  if (targets.length) return { draft: { ...draft, steps }, targets }
}
