import { test, expect } from '@playwright/test'
import { build } from 'esbuild'
import { writeFile, mkdir } from 'node:fs/promises'

const fixture = (
  await build({
    stdin: {
      contents:
        "export {demo} from './src/lessons.ts';export {makeCard,openCard} from './src/postcard.ts';export {fromFile,surface} from './src/images.ts';",
      resolveDir: process.cwd(),
    },
    bundle: true,
    loader: { '.svg': 'dataurl', '.webp': 'dataurl' },
    write: false,
    format: 'iife',
    globalName: 'transport',
  })
).outputFiles[0].text

test('exercise loss and size boundaries with a saved 5-step picture', async ({ page, browserName }) => {
  await page.goto('about:blank')
  await page.addScriptTag({ content: fixture })
  const rows = await page.evaluate(async () => {
    const { demo, makeCard, openCard, fromFile, surface } = transport
    const lesson = demo('photo', 'zh')
    lesson.steps.push({ ...lesson.steps[1], text: '回到刚才的相册，试一试相同位置。' })
    const input = await makeCard(lesson)
    const image = await fromFile(new File([input], 'source.png', { type: input.type }))
    const results = []
    for (const edge of [2560, 2048, 1920, 1600, 1440, 1280, 1080, 960, 720]) {
      for (const quality of [0.82, 0.55, 0.35]) {
        const w = Math.round((image.width * edge) / image.height)
        const ctx = surface(w, edge)
        ctx.drawImage(image, 0, 0, w, edge)
        const blob = await new Promise(ok => ctx.canvas.toBlob(ok, 'image/jpeg', quality))
        let ok = false
        try {
          const restored = await openCard(new File([blob], 'resize.jpg', { type: blob.type }))
          ok =
            restored.steps.length === 5 &&
            restored.title === lesson.title &&
            restored.steps.every(
              (s, i) =>
                s.text === lesson.steps[i].text &&
                Math.abs(s.point.x - lesson.steps[i].point.x) < 0.001 &&
                Math.abs(s.point.y - lesson.steps[i].point.y) < 0.001,
            )
        } catch {
          /* An explicit rejection is correct for unreadable cards. */
        }
        results.push({ edge, width: w, quality, ok })
        ctx.canvas.width = 0
      }
    }
    const crop = surface(image.width, image.height - 70)
    crop.drawImage(image, 0, 0)
    const cropped = await new Promise(ok => crop.canvas.toBlob(ok, 'image/png'))
    let rejected = false
    try {
      await openCard(new File([cropped], 'cut.png', { type: cropped.type }))
    } catch {
      rejected = true
    }
    return { results, rejected }
  })
  await mkdir('dist/qa', { recursive: true })
  await writeFile('dist/qa/transport-' + browserName + '.json', JSON.stringify(rows, null, 2))
  console.log(
    browserName + ' transfer checks',
    rows.results.filter(r => r.ok).length + '/' + rows.results.length,
    'unreadable',
    rows.results.filter(r => !r.ok).map(r => r.edge + '@' + r.quality),
  )
  expect(rows.rejected).toBe(true)
  expect(rows.results.filter(r => r.width < 220).every(r => !r.ok)).toBe(true)
  expect(rows.results.filter(r => r.edge >= 1600 && r.quality >= 0.55).every(r => r.ok)).toBe(true)
})
