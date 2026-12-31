import test from 'node:test'
import assert from 'node:assert/strict'
import { canCrop, croppedMasks, croppedTap, cropStep } from '../src/crop.ts'
import { parse, serialize } from '../src/format.ts'
import { coversTap, duplicateStep, EditHistory } from '../src/history.ts'
import { maskBox, pastedImages } from '../src/images.ts'
import { ready } from '../src/model.ts'

const step = {
  src: 'original',
  w: 320,
  h: 640,
  text: 'Tap the star',
  point: { x: 0.5, y: 0.5 },
  masks: [
    { x: 0, y: 0, w: 0.5, h: 0.5 },
    { x: 0.125, y: 0.125, w: 0.125, h: 0.125 },
    { x: 0.75, y: 0.75, w: 0.25, h: 0.25 },
    { x: 0.625, y: 0.625, w: 0.375, h: 0.375 },
  ],
}
const box = { x: 80, y: 160, w: 160, h: 320 }

test('reject unchanged, out-of-frame, non-integer, tiny and too narrow crops before decoding', async () => {
  for (const region of [
    { x: 0, y: 0, w: 320, h: 640 },
    { ...box, x: -1 },
    { ...box, x: 161 },
    { ...box, y: 321 },
    { ...box, w: 159.5 },
    { ...box, y: NaN },
    { ...box, w: 63 },
    { ...box, h: 0 },
    { ...box, w: 64 },
    { x: 0, y: 0, w: 256, h: 64 },
  ]) {
    assert.equal(canCrop(step, region), false)
    await assert.rejects(cropStep(step, region), /shape/)
  }
  for (const region of [
    box,
    { x: 0, y: 0, w: 64, h: 64 },
    { x: 0, y: 0, w: 82, h: 400 },
    { x: 0, y: 0, w: 316, h: 80 },
  ])
    assert.equal(canCrop(step, region), true)
})

test('a tap must stay on a retained pixel, including the very last pixel at the image edge', () => {
  assert.deepEqual(croppedTap(step, box), { x: 0.5, y: 0.5 })
  assert.equal(croppedTap({ ...step, point: null }, box), null)
  for (const point of [
    { x: 0.75, y: 0.5 },
    { x: 0.5, y: 0.75 },
    { x: 0.2499, y: 0.5 },
  ]) {
    const after = croppedTap({ ...step, point }, box)
    assert.equal(after, null)
    assert.equal(ready({ ...step, point: after }), false)
  }
  for (const [region, old, expected] of [
    [box, { x: 0.25, y: 0.25 }, { x: 0, y: 0 }],
    [
      { ...box, w: 240, h: 480 },
      { x: 1, y: 1 },
      { x: 1, y: 1 },
    ],
    [
      { x: 100, y: 200, w: 100, h: 200 },
      { x: 0.5, y: 0.5 },
      { x: 0.6, y: 0.6 },
    ],
  ]) {
    const point = croppedTap({ ...step, point: old }, region)
    assert.deepEqual(point, expected)
    const wire = serialize({ title: 'Practice', lang: 'en', steps: [{ ...step, ...region, point }] })
    assert.deepEqual(parse(wire).steps, [{ w: region.w, h: region.h, text: step.text, point }])
  }
})

test('clip every overlapping cover and discard outside covers without changing the source', () => {
  const original = structuredClone(step)
  const masks = croppedMasks(step, box)
  assert.deepEqual(
    masks.map(r => maskBox(r, box)),
    [
      { x: 0, y: 0, w: 80, h: 160 },
      { x: 120, y: 240, w: 40, h: 80 },
    ],
  )
  assert.deepEqual(step, original)
  assert.deepEqual(croppedMasks({ ...step, masks: [] }, box), [])
  const marked = { ...step, point: { x: 0.26, y: 0.26 } }
  assert.ok(coversTap({ ...marked, ...box, point: croppedTap(marked, box), masks }))
})

test('a tap on the first covered pixel stays covered after re-normalizing its position', () => {
  const marked = {
    ...step,
    point: { x: 49 / 320, y: 0.3 },
    masks: [{ x: 49 / 320, y: 0.26, w: 0.1, h: 0.12 }],
  }
  const region = { x: 20, y: 120, w: 100, h: 320 }
  const point = croppedTap(marked, region)
  assert.equal(point.x, 0.29)
  assert.ok(coversTap(marked))
  assert.ok(coversTap({ ...marked, ...region, point, masks: croppedMasks(marked, region) }))
})

test('repeated crops keep fractional privacy cover edges on exactly the same pixels', () => {
  let pic = {
    ...step,
    w: 443,
    h: 931,
    masks: Array.from({ length: 100 }, (_, i) => ({
      x: (i + 0.25) / 200,
      y: (i + 0.4) / 200,
      w: 0.451,
      h: 0.483,
    })),
  }
  const expected = pic.masks.map(mask => maskBox(mask, pic))
  for (let n = 1; n <= 100; n++) {
    const cut = { x: 1, y: 2, w: pic.w - 2, h: pic.h - 4 }
    const masks = croppedMasks(pic, cut)
    pic = { ...pic, w: cut.w, h: cut.h, masks }
    assert.deepEqual(
      masks.map(m => maskBox(m, pic)),
      expected.map(m => {
        const x = Math.max(0, m.x - n),
          y = Math.max(0, m.y - 2 * n)
        return { x, y, w: Math.min(pic.w, m.x + m.w - n) - x, h: Math.min(pic.h, m.y + m.h - 2 * n) - y }
      }),
    )
  }
})

test('a crop draws only the selected pixels into a fresh frame and undoes as one edit', async t => {
  const draws = []
  const canvas = {
    getContext: () => ({
      canvas,
      fillRect() {},
      drawImage(img, ...rects) {
        draws.push([img.src, ...rects])
      },
    }),
    toDataURL: () => 'data:image/png;base64,cropped',
  }
  const previous = { Image: globalThis.Image, document: globalThis.document }
  t.after(() => Object.assign(globalThis, previous))
  globalThis.Image = class {
    naturalWidth = step.w
    naturalHeight = step.h
    set src(url) {
      this.url = url
      this.onload()
    }
    get src() {
      return this.url
    }
  }
  globalThis.document = { createElement: () => canvas }
  const draft = duplicateStep({ title: 'Practice', lang: 'en', steps: [step] }, 0)
  const cropped = await cropStep(draft.steps[1], box)
  assert.deepEqual(draws, [['original', 80, 160, 160, 320, 0, 0, 160, 320]])
  assert.deepEqual(cropped, {
    src: 'data:image/png;base64,cropped',
    w: 160,
    h: 320,
    text: step.text,
    point: croppedTap(step, box),
    masks: croppedMasks(step, box),
  })
  const history = new EditHistory()
  const before = { draft, index: 1 }
  const after = { draft: { ...draft, steps: [step, cropped] }, index: 1 }
  history.record(before, after)
  assert.equal(history.undo(), before)
  assert.equal(history.canUndo, false)
  assert.equal(history.redo(), after)
  assert.equal(draft.steps[0].src, 'original')
  assert.equal(draft.steps[1].src, 'original')
})

test('paste accepts user-provided images only once, including items-only clipboard events', () => {
  const file = new File(['test'], 'screen.png', { type: 'image/png' })
  const other = new File(['text'], 'note.txt', { type: 'text/plain' })
  const items = [
    { kind: 'string' },
    { kind: 'file', getAsFile: () => null },
    { kind: 'file', getAsFile: () => file },
  ]
  assert.deepEqual(pastedImages(null), [])
  assert.deepEqual(pastedImages({ files: [other] }), [])
  assert.deepEqual(pastedImages({ files: [], items }), [file])
  assert.deepEqual(pastedImages({ files: [file, other], items }), [file])
})
