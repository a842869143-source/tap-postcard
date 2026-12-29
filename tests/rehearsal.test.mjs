import test from 'node:test'
import assert from 'node:assert/strict'
import { MAX_TEXT, MAX_TITLE } from '../src/model.ts'
import { stepDuration, reviewLesson, detailCrop } from '../src/rehearsal.ts'

const lesson = {
  title: '发一张照片',
  lang: 'zh',
  topic: 'photo',
  steps: Array.from({ length: 4 }, (_, n) => ({
    text: '第' + (n + 1) + '步',
    w: 360,
    h: 622,
    point: { x: 0.9, y: 0.1 },
    src: 'frame-' + n,
  })),
}
test('a review retains only selected frames in lesson order, without a public route', () => {
  const before = structuredClone(lesson)
  const subset = reviewLesson(lesson, [3, 1, 1, 8, -1])
  assert.deepEqual(subset, {
    lang: 'zh',
    title: '发一张照片 · 复习',
    steps: [lesson.steps[1], lesson.steps[3]],
  })
  assert.deepEqual(lesson, before)
  assert.throws(() => reviewLesson(lesson, []), /empty-review/)
  assert.throws(() => reviewLesson(lesson, [-1, 4]), /empty-review/)
  assert.equal(reviewLesson({ ...lesson, lang: 'en', title: 'Photo' }, [0]).title, 'Photo · Review')
  const title = '摄'.repeat(MAX_TITLE - 2) + '🌻'
  assert.equal(reviewLesson({ ...lesson, title }, [0]).title, title)
  assert.ok(!('topic' in reviewLesson(lesson, [0, 1, 2, 3])))
})
test('demo timing leaves reading time and has a firm upper bound', () => {
  assert.equal(stepDuration(''), 3500)
  assert.equal(stepDuration('短句', true), 5950)
  assert.ok(stepDuration('t'.repeat(MAX_TEXT)) > 3500)
  assert.equal(stepDuration('看'.repeat(MAX_TEXT)), 7000)
  assert.equal(stepDuration('看'.repeat(MAX_TEXT), true), 11900)
})
test('every crop keeps its target and aspect ratio at screen edges and on wide screens', () => {
  for (const [w, h] of [
    [360, 622],
    [1024, 280],
    [290, 1560],
    [400, 400],
  ]) {
    for (const [cw, ch] of [
      [280, 164],
      [380, 192],
    ]) {
      for (const x of [0, 0.01, 0.45, 0.96, 1])
        for (const y of [0, 0.02, 0.52, 0.91, 1]) {
          const c = detailCrop({ point: { x, y }, w, h }, cw, ch)
          assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.w <= w + 1e-6 && c.y + c.h <= h + 1e-6)
          assert.ok(c.atX >= -1e-6 && c.atX <= 1 + 1e-6 && c.atY >= -1e-6 && c.atY <= 1 + 1e-6)
          assert.ok(Math.abs(c.w / c.h - cw / ch) < 1e-6)
          assert.ok(Math.abs(x * w - (c.x + c.w * c.atX)) < 1e-6)
          assert.ok(Math.abs(y * h - (c.y + c.h * c.atY)) < 1e-6)
        }
    }
  }
})
