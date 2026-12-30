import test from 'node:test'
import assert from 'node:assert/strict'
import { groups, topics, isTopic, slotOf, groupOf, nextTopic } from '../src/model.ts'
import { cueFor } from '../src/cues.ts'
import { detailCrop, fromDetail } from '../src/rehearsal.ts'
import { accepts, wrongSpot } from '../src/targets.ts'
import { wrap } from '../src/wrap.ts'
import { totals, titles } from '../src/lessons.ts'

const axes = { w: 360, h: 622 }
const tiny = { w: 138, h: 238 }
const at = (x, y) => ({ x: x / 360, y: y / 622 })
const sample = (topic, n, pos) => ({
  topic,
  steps: Array.from({ length: n + 1 }, (_, i) => ({ ...axes, point: pos, cue: cueFor(topic, i, 'zh') })),
})

test('each pack maps four original badges to four known public routes', () => {
  assert.equal(topics.length, 8)
  assert.equal(new Set(topics).size, 8)
  assert.equal(
    topics.reduce((n, t) => n + totals[t], 0),
    28,
  )
  for (const name of Object.keys(groups)) {
    assert.equal(groups[name].length, 4)
    groups[name].forEach((id, slot) => {
      assert.equal(groupOf(id), name)
      assert.equal(slotOf(id), slot)
      assert.ok(isTopic(id) && titles[id].every(Boolean))
    })
  }
  for (const value of ['open', 'create', 'sheet', 'outing', 'constructor', 'camera/extra', '../bus'])
    assert.ok(!isTopic(value))
})

test('a short landscape screen never counts a neighboring control as correct', () => {
  for (const [id, n, good, wrong] of [
    [
      'call',
      2,
      [180, 410],
      [
        [180, 469],
        [180, 449],
        [285, 487],
      ],
    ],
    [
      'alarm',
      1,
      [180, 341],
      [
        [114, 341],
        [247, 341],
      ],
    ],
    [
      'type',
      2,
      [291, 421],
      [
        [222, 421],
        [179, 421],
      ],
    ],
    ['photo', 0, [330, 576], [[283, 580]]],
    [
      'bus',
      2,
      [261, 266],
      [
        [170, 264],
        [55, 280],
      ],
    ],
    [
      'weather',
      1,
      [180, 366],
      [
        [90, 390],
        [236, 360],
      ],
    ],
    [
      'camera',
      1,
      [180, 541],
      [
        [80, 543],
        [284, 540],
      ],
    ],
    [
      'favorite',
      1,
      [180, 211],
      [
        [110, 211],
        [244, 220],
      ],
    ],
  ]) {
    const lesson = sample(id, n, at(...good))
    assert.ok(accepts(lesson, n, at(...good), tiny))
    for (const p of wrong) assert.equal(accepts(lesson, n, at(...p), tiny), false, id + ' ' + p)
  }
  assert.match(wrongSpot(sample('call', 2, at(180, 410)), 2, at(180, 469))[0], /语音/)
})

test('visible button outlines fit the zoom window and accept their inside edge', () => {
  for (const [id, n, x, y] of [
    ['bus', 0, 245, 270],
    ['bus', 1, 68, 429],
    ['bus', 2, 261, 266],
    ['bus', 3, 180, 516],
    ['camera', 2, 60, 541],
    ['weather', 2, 81, 403],
    ['favorite', 3, 180, 526],
    ['call', 2, 180, 410],
    ['type', 3, 315, 62],
    ['photo', 3, 315, 62],
    ['alarm', 2, 315, 62],
  ]) {
    const lesson = sample(id, n, at(x, y)),
      step = lesson.steps[n]
    const crop = detailCrop(step)
    const half = (step.cue.w * step.w) / 2 / crop.w
    assert.ok(crop.atX - half >= 0 && crop.atX + half <= 1, id + ' ' + n)
    for (const dir of [-1, 0, 1]) {
      const { p, display } = fromDetail(
        step,
        { x: crop.atX + dir * half * 0.92, y: crop.atY },
        { w: 354, h: 207 },
      )
      assert.ok(accepts(lesson, n, p, display), id + ' ' + n)
    }
    if (step.cue.labelBelow) assert.ok(crop.y + crop.h >= y + 76)
  }
})
test('zoomed taps map back to the same pixel, including noncentral and extreme private images', () => {
  for (const [w, h] of [
    [720, 1244],
    [400, 1400],
    [1440, 400],
    [700, 700],
  ]) {
    for (const x of [0, 0.03, 0.4, 0.95, 1])
      for (const y of [0, 0.05, 0.6, 0.9, 1]) {
        const step = { w, h, point: { x, y } }
        const crop = detailCrop(step)
        const { p, display } = fromDetail(step, { x: crop.atX, y: crop.atY }, { w: 280, h: 164 })
        assert.ok(Math.abs(p.x - x) < 1e-6 && Math.abs(p.y - y) < 1e-6)
        assert.ok(Math.abs(display.w / display.h - w / h) < 1e-6)
      }
  }
})
test('card and GIF captions preserve quoted labels, bus numbers and English punctuation', () => {
  const measure = s => Array.from(s).length
  for (const [text, width, last] of [
    ['At Bookshop, choose Bus 12.', 26, '12.'],
    ['Choose the sunflower photo.', 26, 'photo.'],
    ['Find the rain. Tap Afternoon.', 26, 'Afternoon.'],
    ['在书店站，选「12 路」', 10, '「12 路」'],
    ['保存这张图。', 5, '图。'],
  ]) {
    const lines = wrap(text, width, measure)
    assert.equal(lines.at(-1), last)
    assert.ok(lines.every(line => measure(line) <= width))
  }
  const long = 'abc🌻'.repeat(13)
  const lines = wrap(long, 6, measure)
  assert.equal(lines.join(''), long)
  assert.ok(lines.every(line => measure(line) <= 6))
})

test('the next suggestion skips completed lessons, wraps within its set, and stops at four', () => {
  assert.equal(nextTopic('bus', ['camera']), 'favorite')
  assert.equal(nextTopic('favorite', []), 'weather')
  assert.equal(nextTopic('alarm', ['photo', 'type']), 'call')
  assert.equal(nextTopic('call', ['photo', 'type', 'alarm']), undefined)
})
