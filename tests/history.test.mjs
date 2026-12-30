import test from 'node:test'
import assert from 'node:assert/strict'
import { coversTap, duplicateStep, EditHistory, planCovers } from '../src/history.ts'
import { MAX_STEPS } from '../src/model.ts'

const cover = { x: 0.125, y: 0.25, w: 0.25, h: 0.125 }
const step = src => ({
  src,
  w: 320,
  h: 640,
  text: '点右上角',
  point: { x: 0.8, y: 0.1 },
  masks: [{ ...cover }],
})
const draft = () => ({ title: '练一练', lang: 'zh', steps: [step('first'), step('second')] })
const at = (draft, index = 0) => ({ draft, index })

test('a duplicated step keeps the original covers, hint and tap, with independent geometry', () => {
  const start = draft()
  const next = duplicateStep(start, 0)
  assert.deepEqual(next.steps, [start.steps[0], start.steps[0], start.steps[1]])
  assert.equal(start.steps.length, 2)
  assert.equal(next.steps[0], start.steps[0])
  assert.notEqual(next.steps[1], start.steps[0])
  assert.notEqual(next.steps[1].masks, start.steps[0].masks)
  next.steps[1].point.x = 0
  next.steps[1].masks[0].w = 0.9
  assert.deepEqual(start, draft())
  start.steps[1].point = null
  assert.equal(duplicateStep(start, 1).steps[2].point, null)
  assert.equal(duplicateStep(start, -1), undefined)
  assert.equal(duplicateStep(start, 2), undefined)
  assert.equal(duplicateStep({ ...start, steps: Array(MAX_STEPS).fill(step('pic')) }, 1), undefined)
})

test('bulk covering only appends missing pixel boxes to same-size steps and undoes in one action', () => {
  const history = new EditHistory()
  const start = draft()
  const other = { ...cover, x: 0.5 }
  start.steps[0].masks.push(other, { ...other })
  start.steps[1].masks.push({ ...cover, y: 0.5 })
  start.steps.push(
    { ...step('wide'), w: 640 },
    { ...step('short'), h: 320 },
    { ...step('blank'), masks: [] },
  )
  const before = structuredClone(start)
  const next = planCovers(start, 0)
  assert.deepEqual(next.targets, [1, 4])
  assert.deepEqual(next.draft.steps[1].masks, [...start.steps[1].masks, other])
  assert.deepEqual(next.draft.steps[4].masks, [cover, other])
  assert.notEqual(next.draft.steps[4].masks[0], start.steps[0].masks[0])
  for (const i of [0, 2, 3]) assert.equal(next.draft.steps[i], start.steps[i])
  assert.deepEqual(start, before)
  assert.equal(planCovers(next.draft, 0), undefined)
  assert.equal(planCovers(start, 4), undefined)
  history.record(at(start), at(next.draft))
  assert.deepEqual(history.undo(), at(before))
  assert.deepEqual(history.redo(), at(next.draft))
})

test('different relative coordinates that paint exactly the same pixels are not duplicated', () => {
  const start = draft()
  start.steps[1].masks[0] = { ...cover, x: cover.x + 0.001, w: cover.w - 0.001 }
  assert.equal(planCovers(start, 0), undefined)
})

test('covered tap warnings use painted pixels and include the last pixel at an edge', () => {
  const marked = step('covered')
  assert.equal(coversTap(marked), false)
  marked.point = { x: 0.125, y: 0.25 }
  assert.equal(coversTap(marked), true)
  marked.point = { x: 1, y: 1 }
  marked.masks = [{ x: 0.9, y: 0.9, w: 0.1, h: 0.1 }]
  assert.equal(coversTap(marked), true)
  marked.point = null
  assert.equal(coversTap(marked), false)
})

test('undo and redo restore the selected step for structural edits and discard abandoned branches', () => {
  const history = new EditHistory()
  const start = at(draft(), 1)
  const copied = at(duplicateStep(start.draft, 1), 2)
  const moved = at({ ...copied.draft, steps: copied.draft.steps.toReversed() }, 0)
  history.record(start, copied)
  history.record(copied, moved)
  assert.deepEqual(history.undo(), copied)
  assert.deepEqual(history.undo(), start)
  assert.equal(history.undo(), undefined)
  assert.deepEqual(history.redo(), copied)
  history.record(copied, at({ ...copied.draft, title: '另一个标题' }, 2), 'title')
  assert.equal(history.canRedo, false)
  assert.equal(history.redo(), undefined)
  assert.deepEqual(history.undo(), copied)
  history.clear()
  assert.equal(history.undo(), undefined)
  assert.equal(history.redo(), undefined)
})

test('text editing coalesces per field and focus session, including cancelled IME input', () => {
  const history = new EditHistory()
  const start = at(draft())
  const middle = at({ ...start.draft, title: 'd' })
  const renamed = at({ ...start.draft, title: '打电话' })
  const typed = at({ ...renamed.draft, steps: [{ ...step('first'), text: '点图标' }, step('second')] })
  history.record(start, middle, 'title')
  history.record(middle, at({ ...start.draft }), 'title')
  assert.equal(history.canUndo, false)
  history.record(start, middle, 'title')
  history.record(middle, renamed, 'title')
  history.record(renamed, typed, 'text')
  history.endInput()
  history.record(typed, renamed, 'text')
  assert.deepEqual(history.undo(), typed)
  assert.deepEqual(history.undo(), renamed)
  assert.deepEqual(history.undo(), start)
  assert.equal(history.canUndo, false)
  assert.deepEqual(history.redo(), renamed)
})

test('history caps both edit count and the number of distinct retained screenshots', () => {
  const history = new EditHistory()
  let a = at(draft())
  for (let i = 1; i <= 100; i++) {
    const b = at({ ...a.draft, title: String(i) })
    history.record(a, b)
    a = b
  }
  const recovered = []
  while (history.canUndo) recovered.push(history.undo())
  assert.equal(recovered.length, 32)
  assert.equal(recovered.at(-1).draft.title, '68')
  history.clear()
  for (let i = 0; i < 30; i++) {
    const b = at({ ...a.draft, steps: [step('unique-' + i)] })
    history.record(a, b)
    a = b
  }
  const images = new Set([a.draft.steps[0].src])
  while (history.canUndo) images.add(history.undo().draft.steps[0].src)
  assert.equal(images.size, MAX_STEPS * 2)
  assert.equal(images.has('unique-0'), false)
})
