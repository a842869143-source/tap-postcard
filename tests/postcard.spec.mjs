import { test, expect } from '@playwright/test'
import { build } from 'esbuild'
const { outputFiles } = await build({
  stdin: {
    contents:
      "export * from './src/images.ts'; export * from './src/postcard.ts'; export * from './src/format.ts'; export {default as decodeQR} from 'qr/decode.js';",
    resolveDir: process.cwd(),
  },
  bundle: true,
  loader: { '.svg': 'dataurl', '.webp': 'dataurl' },
  write: false,
  format: 'iife',
  globalName: 'post',
})
const fixture = outputFiles[0].text

for (const count of [1, 3, 5])
  test(
    count + ' panels retain flat masks, labels & taps through PNG and JPEG resizing',
    async ({ page }) => {
      await page.goto('about:blank')
      await page.addScriptTag({ content: fixture })
      const results = await page.evaluate(async n => {
        const { surface, frame, image, flatten, makeCard, openCard, fromFile, decodeQR } = post
        const c = surface(392, 804)
        c.fillStyle = '#ff0000'
        c.fillRect(110, 150, 130, 105)
        c.fillStyle = '#006020'
        c.fillRect(147, 555, 72, 76)
        const draft = {
          title: '家人相册 💌',
          lang: 'zh',
          steps: Array.from({ length: n }, (_, i) => ({
            ...frame(c),
            text: '第' + (i + 1) + '步  轻点绿色按钮。',
            point: { x: 0.455, y: 0.732 },
            masks: [{ x: 0.2, y: 0.12, w: 0.5, h: 0.26 }],
          })),
        }
        const lesson = await flatten(draft)
        const blob = await makeCard(lesson)
        const img = await fromFile(new File([blob], 'photo.png', { type: blob.type }))
        const q = surface(310, 310)
        q.drawImage(img, -866, 0)
        const url = decodeQR(q.getImageData(0, 0, 310, 310))
        const checks = []
        for (const [longest, kind, quality] of [
          [img.height, 'image/png', 1],
          [2048, 'image/jpeg', 0.65],
          [1600, 'image/jpeg', 0.52],
          [1920, 'image/webp', 0.63],
        ]) {
          const h = Math.min(longest, img.height)
          const b = surface(Math.round((img.width * h) / img.height), h)
          b.drawImage(img, 0, 0, b.canvas.width, b.canvas.height)
          const data = await new Promise(resolve => b.canvas.toBlob(resolve, kind, quality))
          const card = await openCard(new File([data], 'received', { type: kind }))
          const first = card.steps[0]
          const small = surface(first.w, first.h, true)
          small.drawImage(await image(first.src), 0, 0)
          const pixel = (x, y) => Array.from(small.getImageData(x * first.w, y * first.h, 1, 1).data)
          checks.push({
            title: card.title,
            n: card.steps.length,
            masked: pixel(0.4, 0.25),
            target: pixel(first.point.x, first.point.y),
            last: card.steps.at(-1).text,
            kind,
            w: b.canvas.width,
          })
        }
        return { url, checks }
      }, count)
      expect(results.url).toBe('https://a842869143-source.github.io/tap-postcard/#zh/open')
      for (const item of results.checks) {
        expect(item.title).toBe('家人相册 💌')
        expect(item.n).toBe(count)
        expect(item.last).toBe('第' + count + '步  轻点绿色按钮。')
        expect(item.masked[0]).toBeLessThan(50)
        expect(item.masked[2]).toBeGreaterThan(50)
        expect(item.target[1]).toBeGreaterThan(70)
        expect(item.target[0]).toBeLessThan(35)
      }
    },
  )
