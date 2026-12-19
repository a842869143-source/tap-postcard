import test from 'node:test'
import assert from 'node:assert/strict'
import {
  drawPattern,
  height,
  parse,
  readPlan,
  serialize,
  screenBox,
  CELL,
  PAPER,
} from '../src/format.ts'
import { accepts, wrongSpot } from '../src/targets.ts'
import { hit, targetRect, publicLink } from '../src/model.ts'

const example = n => ({
  title: '看看照片 🌅',
  lang: 'zh',
  steps: Array.from({ length: n }, (_, i) => ({
    text: '第' + (i + 1) + '步，点一下「相册」。',
    point: { x: 0.125, y: 0.875 },
    w: 360,
    h: 780,
  })),
})

test('Wire packet discloses only the listed fields, never the original picture or path', () => {
  const lesson = example(3)
  const encoded = serialize({
    ...lesson,
    filename: 'PRIVATE',
    steps: lesson.steps.map(s => ({ ...s, src: 'PRIVATE', masks: ['PRIVATE'] })),
  })
  assert.deepEqual(parse(encoded), lesson)
  assert.ok(!new TextDecoder().decode(encoded).includes('PRIVATE'))
})

test('One to five panels survive proportional scaling and rounding', () => {
  for (let n = 1; n <= 5; n++) {
    const plan = example(n)
    const bytes = serialize(plan)
    const H = height(n, bytes.length)
    const pixels = new Set()
    drawPattern(bytes, H, (x, y) => pixels.add(y * PAPER + x))
    for (const w of [220, 241, 265, 300, 331, 405, 558, 720, 1024, 1200, 1600]) {
      const h = Math.round((H * w) / PAPER)
      const sample = (x, y) =>
        pixels.has(
          (H - Math.ceil(((h - y - 0.5) * H) / h / CELL) * CELL) * PAPER +
            Math.floor(((x + 0.5) * PAPER) / w / CELL) * CELL,
        )
      assert.deepEqual(readPlan(w, h, sample), plan)
    }
    const rect = screenBox(plan.steps.at(-1), n - 1)
    assert.ok(rect.y + rect.h < H)
  }
})

test('Reject broken, undersized, truncated or malformed cards instead of guessing', () => {
  const wire = serialize(example(1))
  assert.throws(() => parse(wire.subarray(0, 10)))
  wire[9] ^= 1
  assert.throws(() => parse(wire))
  assert.throws(() => readPlan(1200, 2750, () => true))
  assert.throws(() => readPlan(219, 900, () => false))
  for (const sample of [
    example(0),
    example(6),
    { ...example(1), lang: 'xx' },
    { ...example(1), title: '\u202eevil' },
  ]) {
    assert.throws(() => serialize(sample))
  }
  const bad = example(1)
  bad.steps[0].point.y = Infinity
  assert.throws(() => serialize(bad))
})

test('Hit zones remain large and reachable at corners, in both orientations', () => {
  for (const size of [
    { w: 280, h: 600 },
    { w: 610, h: 300 },
  ]) {
    for (const point of [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 0.5, y: 0.5 },
    ]) {
      const b = targetRect(point, size)
      assert.ok(
        b.w >= 56 && b.h >= 56 && b.x >= 0 && b.y >= 0 && b.x + b.w <= size.w && b.y + b.h <= size.h,
      )
      assert.ok(hit(point, point, size))
    }
    assert.equal(hit({ x: 0.7, y: 0.8 }, { x: 0.1, y: 0.3 }, size), false)
  }
})

test('A neighbouring control is not counted as the plus button, while labels work', () => {
  const size = { w: 220, h: 380 }
  const lesson = {
    topic: 'photo',
    steps: [{ point: { x: 330 / 360, y: 576 / 622 } }, { point: { x: 66 / 360, y: 488 / 622 } }],
  }
  const smile = { x: 284 / 360, y: 576 / 622 }
  assert.equal(accepts(lesson, 0, smile, size), false)
  assert.match(wrongSpot(lesson, 0, smile)[0], /表情/)
  assert.ok(accepts(lesson, 1, { x: 66 / 360, y: 543 / 622 }, size))
})

test('Share link contains no query string, custom title, local path or prior hash', () => {
  assert.equal(
    publicLink('open', 'zh', new URL('https://example.org/guide/index.html?private#a')),
    'https://example.org/guide/#zh/open',
  )
  assert.equal(
    publicLink('photo', 'en', new URL('file:///private/lesson.html')),
    'https://a842869143-source.github.io/tap-postcard/#en/photo',
  )
})
