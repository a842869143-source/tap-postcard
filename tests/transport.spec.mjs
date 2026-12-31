import { test, expect } from '@playwright/test'
import { build } from 'esbuild'
import { writeFile, mkdir } from 'node:fs/promises'

const fixture = (
  await build({
    stdin: {
      contents:
        "export {cropStep} from './src/crop.ts';export {demo} from './src/lessons.ts';export {makeCard,openCard} from './src/postcard.ts';export {fromFile,surface} from './src/images.ts';",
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

test('a tap on a cropped edge cannot paint its zoom ring onto the original picture', async ({
  page,
}) => {
  await page.goto('about:blank')
  await page.addScriptTag({ content: fixture })
  const result = await page.evaluate(async () => {
    const { cropStep, surface, makeCard, openCard } = transport
    const before = surface(600, 800)
    before.fillStyle = '#116a55'
    before.fillRect(0, 0, 600, 800)
    const step = await cropStep(
      {
        w: 600,
        h: 800,
        point: { x: 50 / 600, y: 0.5 },
        text: 'Try here',
        src: before.canvas.toDataURL(),
        masks: [],
      },
      { x: 50, y: 32, w: 514, h: 736 },
    )
    const blob = await makeCard({ lang: 'en', title: 'Edge', steps: [step] })
    const restored = await openCard(new File([blob], 'edge.png', { type: 'image/png' }))
    const img = new Image()
    img.src = restored.steps[0].src
    await img.decode()
    const out = surface(514, 736)
    out.drawImage(img, 0, 0)
    const bytes = out.getImageData(0, 0, 514, 736).data
    let changed = 0
    for (let i = 0; i < bytes.length; i += 4)
      if (bytes[i] !== 17 || bytes[i + 1] !== 106 || bytes[i + 2] !== 85) changed++
    return { point: restored.steps[0].point, changed }
  })
  expect(result).toEqual({ point: { x: 0, y: 0.5 }, changed: 0 })
})

test('a resized wide crop can be re-exported and read a second time', async ({ page }) => {
  await page.goto('about:blank')
  await page.addScriptTag({ content: fixture })
  const result = await page.evaluate(async () => {
    const { surface, makeCard, openCard, fromFile } = transport
    const wide = surface(316, 80)
    wide.fillStyle = '#605ea0'
    wide.fillRect(0, 0, 316, 80)
    const original = {
      lang: 'en',
      title: 'Wide',
      steps: [{ text: 'Tap', point: { x: 0.5, y: 0.5 }, w: 316, h: 80, src: wide.canvas.toDataURL() }],
    }
    const source = await makeCard(original)
    const img = await fromFile(new File([source], 'source.png', { type: 'image/png' }))
    const resized = surface(235, Math.round((img.height * 235) / img.width))
    resized.imageSmoothingEnabled = false
    resized.drawImage(img, 0, 0, resized.canvas.width, resized.canvas.height)
    const bytes = await new Promise(resolve => resized.canvas.toBlob(resolve))
    const first = await openCard(new File([bytes], 'small.png', { type: 'image/png' }))
    const again = await makeCard(first)
    const second = await openCard(new File([again], 'again.png', { type: 'image/png' }))
    return { title: second.title, point: second.steps[0].point }
  })
  expect(result).toEqual({ title: 'Wide', point: { x: 0.5, y: 0.5 } })
})
