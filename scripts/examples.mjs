// Run after npm run build. Only fictional built-in data goes into examples/.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const winChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser = await chromium.launch({
  executablePath: process.env.TEST_BROWSER || (existsSync(winChrome) ? winChrome : undefined),
})
const file = pathToFileURL(resolve('dist/TapPostcard.html')).href
const context = await browser.newContext({
  offline: true,
  reducedMotion: 'reduce',
  viewport: { width: 1344, height: 940 },
})

async function saveClick(page, selector, path) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator(selector).click()])
  await file.saveAs(path)
}

try {
  await Promise.all(
    ['media', 'examples/zh', 'examples/en', 'dist/kit'].map(name => mkdir(name, { recursive: true })),
  )
  for (const lang of ['zh', 'en']) {
    const page = await context.newPage()
    await page.goto(file + '#' + lang)
    await page.waitForSelector('.hello')
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: 'media/home-' + lang + '.png', fullPage: true })
    for (const topic of ['photo', 'call', 'type', 'alarm']) {
      await page.locator('.' + topic + ' .tile-share').click()
      const path = 'examples/' + lang + '/' + topic + '.png'
      await saveClick(page, 'dialog a[download]', path)
      await page.keyboard.press('Escape')
      const recipient = await context.newPage()
      await recipient.goto(file + '#' + lang + '/open')
      await recipient.locator('input[type=file]').setInputFiles(path)
      await recipient.locator('.screen').waitFor()
      await recipient.close()
      console.log('Saved and re-opened ' + path)
    }
    await page.locator('.collection-head button').click()
    await saveClick(page, '.handout a[download]', 'examples/' + lang + '/classroom.png')
    await page.pdf({
      path: 'dist/kit/classroom-' + lang + '.pdf',
      preferCSSPageSize: true,
      printBackground: true,
    })
    await page.close()
  }
} finally {
  await browser.close()
}
