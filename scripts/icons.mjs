// Regenerate the checked-in launcher artwork only when the envelope changes.
// Building the HTML itself never needs a running browser.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
const svg = await readFile('art/icon.svg', 'utf8')
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser = await chromium.launch({
  executablePath: process.env.TEST_BROWSER || (existsSync(chrome) ? chrome : undefined),
})
try {
  const page = await browser.newPage({ offline: true })
  for (const [name, size, scale] of [
    ['192', 192, 0.86],
    ['512', 512, 0.86],
    ['maskable', 512, 0.69],
  ]) {
    const png = await page.evaluate(
      async ({ svg, size, scale }) => {
        const im = new Image()
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
        await im.decode()
        const c = document.createElement('canvas')
        c.width = c.height = size
        const ctx = c.getContext('2d')
        ctx.fillStyle = '#fff9ec'
        ctx.fillRect(0, 0, size, size)
        const pad = ((1 - scale) * size) / 2
        ctx.shadowColor = '#24378626'
        ctx.shadowBlur = size * 0.028
        ctx.shadowOffsetY = size * 0.022
        ctx.drawImage(im, pad, pad, size * scale, size * scale)
        return c.toDataURL().split(',')[1]
      },
      { svg, size, scale },
    )
    await writeFile('art/app-' + name + '.png', Buffer.from(png, 'base64'))
  }
} finally {
  await browser.close()
}
