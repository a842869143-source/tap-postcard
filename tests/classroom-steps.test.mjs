import test from 'node:test'
import assert from 'node:assert/strict'
import { classDeck } from '../src/classroom-steps.ts'
import { totals, titles } from '../src/lessons.ts'
import { topics } from '../src/model.ts'
import { planLink } from '../src/plan.ts'

function lesson(topic, lang = 'zh') {
  return {
    topic,
    lang,
    title: titles[topic][lang === 'zh' ? 0 : 1],
    steps: Array.from({ length: totals[topic] }, (_, n) => ({
      text: 'Answer ' + n,
      src: topic + '-' + n,
      point: { x: 0.91, y: 0.96 },
      w: 720,
      h: 1244,
    })),
  }
}

test('each public step starts with a question in the selected language and reuses the original frame', () => {
  for (const lang of ['zh', 'en']) {
    for (const topic of topics) {
      const original = lesson(topic, lang)
      const deck = classDeck([original])
      assert.equal(deck.lang, lang)
      assert.equal(deck.slides.length, totals[topic])
      deck.slides.forEach(({ n, question, step }, index) => {
        assert.equal(n, index)
        assert.match(question, lang === 'zh' ? /[\u4e00-\u9fff].*？$/ : /^[a-zA-Z].*\?$/)
        assert.notEqual(question, step.text)
        assert.equal(step, original.steps[n])
      })
    }
  }
})

test('topic shortcuts and takeaway link preserve the whole mixed plan without marking progress', () => {
  const ids = ['camera', 'favorite', 'photo', 'weather']
  const lessons = ids.map(topic => lesson(topic, 'en'))
  const before = structuredClone(lessons)
  const deck = classDeck(lessons)
  assert.deepEqual(deck.starts, [0, 3, 7, 11])
  assert.deepEqual(deck.ids, ids)
  assert.deepEqual(
    deck.starts.map(i => deck.slides[i].topic),
    ids,
  )
  assert.deepEqual(
    deck.starts.map(i => deck.slides[i].n),
    [0, 0, 0, 0],
  )
  assert.deepEqual(lessons, before)
  const url = planLink(deck.ids, deck.lang, {
    protocol: 'https:',
    href: 'https://example.com/?q=anything#anything',
  })
  assert.equal(url, 'https://example.com/#en/plan/camera,favorite,photo,weather')
})

test('refuse the whole deck for private, duplicate, partial, oversized or mixed-language input', () => {
  const photo = lesson('photo')
  for (const invalid of [
    [],
    [photo, { ...lesson('bus'), topic: undefined }],
    [{ ...photo, topic: 'unknown' }],
    [photo, photo],
    [{ ...photo, steps: photo.steps.slice(1) }],
    [photo, lesson('camera', 'en')],
    topics.slice(0, 5).map(id => lesson(id)),
  ]) {
    assert.equal(classDeck(invalid), null)
  }
})
