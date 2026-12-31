import test from 'node:test'
import assert from 'node:assert/strict'
import {
  doubleTap,
  gestureDone,
  gestureIds,
  gestureStart,
  holdPhase,
  isGesture,
  nextGesture,
  photoDirection,
  pinchLevel,
  turnPhoto,
  zoomLevel,
} from '../src/gestures.ts'

const start = { x: 150, y: 200, at: 100 }

test('only the four exercise names can select a gesture', () => {
  assert.deepEqual(gestureIds, ['hold', 'swipe', 'drag', 'zoom'])
  for (const id of gestureIds) {
    assert.ok(isGesture(id))
    assert.equal(gestureDone(gestureStart, id), false)
  }
  for (const invalid of ['', 'Hold', 'swipe/', 'zoom/1', 'photo', 'toString']) {
    assert.equal(isGesture(invalid), false)
  }
})

test('hold waits a full second, allows slight drift and cancels a slide away', () => {
  assert.equal(holdPhase(start, { ...start, at: 1099 }), 'holding')
  assert.equal(holdPhase(start, { ...start, x: 166, y: 211, at: 1100 }), 'complete')
  assert.equal(holdPhase(start, { ...start, x: 181, at: 1200 }), 'moved')
})

test('a horizontal swipe can turn the album either way without a speed requirement', () => {
  assert.equal(photoDirection(start, { x: 89, y: 250 }, 600), 1)
  assert.equal(photoDirection(start, { x: 187, y: 179 }, 300), -1)
  assert.equal(photoDirection(start, { x: 135, y: 197 }, 200), 0)
  assert.equal(photoDirection(start, { x: 100, y: 280 }, 300), 0)
  assert.equal(photoDirection(start, { x: 100, y: 150 }, 300), 0)
  assert.equal(photoDirection(start, { x: 100, y: 220 }, 0), 0)
  assert.equal(turnPhoto(null, 1, 3), 1)
  assert.equal(turnPhoto(null, -1, 3), 2)
  assert.equal(turnPhoto(2, 1, 3), 0)
  assert.equal(gestureDone({ ...gestureStart, swipe: 0 }, 'swipe'), true)
})

test('pinching uses the original span, bounds magnification and ignores unreliable contacts', () => {
  assert.equal(pinchLevel(100, 60, 90), 150)
  assert.equal(pinchLevel(150, 60, 120), 300)
  assert.equal(pinchLevel(180, 80, 60), 135)
  assert.equal(pinchLevel(220, 80, 10), 100)
  assert.equal(pinchLevel(125, 1, 160), 125)
  assert.equal(pinchLevel(125, 0, 0), 125)
  assert.equal(pinchLevel(125, 60, NaN), 125)
  assert.equal(zoomLevel(301), 300)
  assert.equal(zoomLevel(99), 100)
})

test('two deliberate taps close together are an alternative to a pinch', () => {
  assert.equal(doubleTap(undefined, start), false)
  assert.equal(doubleTap(start, { ...start, x: 164, at: 650 }), true)
  assert.equal(doubleTap(start, { ...start, at: 651 }), false)
  assert.equal(doubleTap(start, { ...start, y: 234, at: 200 }), false)
})

test('start anywhere, finish the others, and revisit a single target', () => {
  const values = { ...gestureStart, swipe: 1, zoom: 150 }
  assert.equal(nextGesture(values, 'zoom'), 'hold')
  values.hold = true
  assert.equal(nextGesture(values, 'hold'), 'drag')
  values.drag = 69
  assert.equal(gestureDone(values, 'drag'), false)
  values.drag = 70
  assert.ok(gestureIds.every(id => gestureDone(values, id)))
  assert.equal(nextGesture(values, 'drag'), undefined)
  assert.equal(nextGesture({ ...values, zoom: 149 }, 'swipe'), 'zoom')
  assert.equal(nextGesture({ ...values, swipe: null }, 'drag'), 'swipe')
  assert.equal(gestureStart.hold, false)
})
