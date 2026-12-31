// Run after npm run build. Only fictional built-in data goes into examples/.
import { chromium } from 'playwright'
import { groups, topics } from '../src/model.ts'
import { titles, totals } from '../src/lessons.ts'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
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
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map(image => image.decode()))
    })
    await page.screenshot({ path: 'media/home-' + lang + '.png', fullPage: true })
    for (const topic of topics) {
      if (topic === groups.outing[0]) {
        await page.locator('.outing-tab').click()
        await page.locator('.weather .badge img').evaluate(img => img.decode())
        await page.evaluate(async () => {
          await Promise.all([...document.images].map(im => im.decode()))
        })
        await page.screenshot({ path: 'media/outing-' + lang + '.png', fullPage: true })
      }
      await page.locator('.' + topic + ' .tile-share').click()
      const path = 'examples/' + lang + '/' + topic + '.png'
      await saveClick(page, 'dialog a[download$=".png"]', path)
      await page.locator('.demo-link').click()
      await page.locator('.make-gif').click()
      const motion = 'examples/' + lang + '/' + topic + '.gif'
      await saveClick(page, 'dialog a[download$=".gif"]', motion)
      const gif = await readFile(motion)
      if (
        gif.subarray(0, 6).toString() !== 'GIF89a' ||
        gif.readUInt16LE(6) !== 640 ||
        gif.readUInt16LE(8) !== 936
      )
        throw new Error('Unexpected GIF output for ' + motion)
      await page.keyboard.press('Escape')
      const recipient = await context.newPage()
      await recipient.goto(file + '#' + lang + '/open')
      await recipient.locator('input[type=file]').setInputFiles(path)
      await recipient.locator('.screen').waitFor()
      assert.equal(
        await recipient.locator('.practice-title').innerText(),
        titles[topic][lang === 'zh' ? 0 : 1],
      )
      assert.ok((await recipient.locator('.count').innerText()).includes('1 / ' + totals[topic]))
      await recipient.close()
      console.log('Saved ' + motion + ' and re-opened ' + path)
    }
    await page.locator('.open-sheet').click()
    let daily
    for (const [pack, name] of [
      ['daily', 'classroom'],
      ['outing', 'outing'],
    ]) {
      await page.locator('.' + pack + '-tab').click()
      await page.locator('.paper-image').evaluate(img => img.decode())
      await saveClick(page, '.handout a[download]', 'examples/' + lang + '/' + name + '.png')
      const sheet = await page.pdf({
        path: 'dist/kit/' + name + '-' + lang + '.pdf',
        preferCSSPageSize: true,
        printBackground: true,
      })
      const raw = sheet.toString('latin1')
      assert.equal(raw.match(/\/Type\s*\/Page\b/g)?.length, 1)
      for (const id of groups[pack])
        assert.ok(
          raw.includes('https://a842869143-source.github.io/tap-postcard/#' + lang + '/' + id),
          'Missing PDF target ' + id,
        )
      await page.locator('.open-book').click()
      await page.waitForSelector('[data-testid="guide-print"]:enabled')
      const guides = page.locator('.guide-paper')
      assert.equal(await guides.count(), 4)
      assert.deepEqual(
        await guides.locator('.guide-link').evaluateAll(links => links.map(el => el.href)),
        groups[pack].map(id => 'https://a842869143-source.github.io/tap-postcard/#' + lang + '/' + id),
      )
      // The PDF contains the same eight guides a teacher can print in two
      // batches in the app. Only clone nodes from this offline example tab.
      if (pack === 'daily') {
        daily = await page.evaluateHandle(() => {
          const first = document.createDocumentFragment()
          for (const item of document.querySelectorAll('.guide-paper')) {
            const copy = item.cloneNode(true)
            const title = copy.querySelector('h3')
            title.id += '-daily'
            copy.setAttribute('aria-labelledby', title.id)
            first.append(copy)
          }
          return first
        })
        await page.keyboard.press('Escape')
      } else {
        await page.evaluate(async pages => {
          document.querySelector('.guide-preview').prepend(pages)
          await document.fonts.ready
          await Promise.all([...document.querySelectorAll('.guide-paper img')].map(img => img.decode()))
        }, daily)
        await daily.dispose()
        const book = await page.pdf({
          path: 'media/post/handbook-' + lang + '.pdf',
          preferCSSPageSize: true,
          printBackground: false,
          tagged: true,
        })
        assert.equal(book.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, topics.length)
        console.log('Verified eight printable guides in ' + lang)
      }
    }
    await page.close()

    // The invitation has one public QR. Only step-by-step lesson images use
    // the interactive PNG format. Print the same reminders available in-app.
    const extras = await context.newPage()
    await extras.goto(file + '#' + lang + '/plan/camera,favorite,photo')
    await extras.locator('.plan-share').click()
    await saveClick(extras, '.save-plan', 'examples/' + lang + '/plan.png')
    await extras.keyboard.press('Escape')
    await extras.goto(file + '#' + lang + '/safety')
    await extras.locator('.view-reminders').click()
    await extras.locator('.safety-end a').waitFor()
    await extras.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map(img => img.decode()))
    })
    const tips = await extras.pdf({
      path: 'dist/kit/safety-' + lang + '.pdf',
      preferCSSPageSize: true,
      printBackground: false,
      tagged: true,
    })
    assert.equal(tips.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, 1)
    await extras.close()
    console.log('Saved the shared plan and one-page safety guide in ' + lang)
  }
} finally {
  await browser.close()
}
