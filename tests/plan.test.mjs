import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  nextInPlan,
  moveTopic,
  planLink,
  planPath,
  parsePlan,
  presets,
  toggleTopic,
} from '../src/plan.ts'
import { topics } from '../src/model.ts'

test('plans preserve the exact public lesson order across sets and never inherit private URL fields', () => {
  for (const { ids } of presets) {
    assert.deepEqual(parsePlan(ids.join(',')), ids)
    assert.equal(planPath(ids), 'plan/' + ids.join(','))
  }
  const hosted = new URL('https://lesson.example/family/index.html?name=private#zh/open')
  assert.equal(
    planLink(['camera', 'photo'], 'en', hosted),
    'https://lesson.example/family/#en/plan/camera,photo',
  )
  const offline = new URL('file:///workspace/example.html')
  assert.equal(
    planLink(['bus'], 'zh', offline),
    'https://a842869143-source.github.io/tap-postcard/#zh/plan/bus',
  )
  assert.deepEqual(parsePlan('favorite,weather,camera,alarm'), [
    'favorite',
    'weather',
    'camera',
    'alarm',
  ])
  for (const value of [
    '',
    'photo,',
    ',bus',
    'call,call',
    'photo%2Calarm',
    'camera,private',
    'constructor',
    '__proto__',
    'photo/watch',
    'open',
    'CALL',
    '  call',
    'photo,call,alarm,bus,type',
  ]) {
    assert.equal(parsePlan(value), undefined)
    assert.throws(() => planPath(value.split(',')))
  }
  assert.throws(() => planPath([]))
  assert.throws(() => planPath(['photo,alarm']))
})

test('choosing, removing and moving tasks is bounded and keeps the original plan intact', () => {
  const original = Object.freeze(['call', 'camera', 'bus', 'photo'])
  assert.equal(toggleTopic(original, 'alarm'), original)
  assert.deepEqual(toggleTopic(original, 'bus'), ['call', 'camera', 'photo'])
  assert.deepEqual(moveTopic(original, 'camera', 1), ['call', 'bus', 'camera', 'photo'])
  assert.deepEqual(moveTopic(original, 'camera', -1), ['camera', 'call', 'bus', 'photo'])
  assert.equal(moveTopic(original, 'call', -1), original)
  assert.equal(moveTopic(original, 'photo', 1), original)
  assert.equal(moveTopic(original, 'alarm', 1), original)
  assert.deepEqual(toggleTopic(['bus'], 'bus'), [])
  assert.deepEqual(toggleTopic(['photo'], 'bus'), ['photo', 'bus'])
})

test('next picks only unfinished tasks within the chosen plan, wrapping after a direct start', () => {
  const ids = ['weather', 'favorite', 'call', 'bus']
  assert.equal(nextInPlan(ids, []), 'weather')
  assert.equal(nextInPlan(ids, ['call', 'bus'], 'call'), 'weather')
  assert.equal(nextInPlan(ids, ['favorite'], 'weather'), 'call')
  assert.equal(nextInPlan(ids, topics), undefined)
  assert.equal(nextInPlan(['photo'], [], 'photo'), undefined)
})
