import { test, expect } from '@playwright/test'
import { build } from 'esbuild'
import { resolve } from 'node:path'

const decoder = (
  await build({
    stdin: { contents: "export {default as read} from 'qr/decode.js'", resolveDir: process.cwd() },
    bundle: true,
    format: 'iife',
    globalName: 'verifyQr',
    write: false,
  })
).outputFiles[0].text

for (const lang of ['zh', 'en'])
  test(
    'Each ' + lang + ' sheet code opens exactly one practice, and can be printed',
    async ({ page, browserName }) => {
      await page.addInitScript({ content: decoder + '\n;window.verifyQr=verifyQr;' })
      await page.goto('/#' + lang + '/sheet')
      await expect(page.locator('.paper-image')).toBeVisible()
      const urls = await page.locator('.paper-image').evaluate(img => {
        const c = document.createElement('canvas')
        const ctx = c.getContext('2d', { willReadFrequently: true })
        c.width = 430
        c.height = 430
        return [0, 1, 2, 3].map(i => {
          ctx.drawImage(
            img,
            62 + (i % 2) * 670 + 107,
            564 + Math.floor(i / 2) * 603 + 91,
            430,
            430,
            0,
            0,
            430,
            430,
          )
          return window.verifyQr.read(ctx.getImageData(0, 0, 430, 430))
        })
      })
      expect(urls).toEqual(
        ['photo', 'call', 'type', 'alarm'].map(
          id => 'https://a842869143-source.github.io/tap-postcard/#' + lang + '/' + id,
        ),
      )
      if (browserName === 'chromium') {
        const pdf = await page.pdf({
          path: resolve('dist/qa', 'sheet-' + lang + '.pdf'),
          preferCSSPageSize: true,
          printBackground: true,
        })
        expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1)
      }
      await page.screenshot({ path: resolve('dist/qa', 'sheet-' + lang + '.png'), fullPage: true })
      await page.locator('.paper-links button').first().click()
      await expect(page.locator('.count')).toContainText('1 / 4')
    },
  )
