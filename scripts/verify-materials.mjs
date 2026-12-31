// Scan the delivered bytes. An HTML href test alone misses broken crops and
// QR codes that changed during printing. Needs Poppler and no network.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { groups, topics } from '../src/model.ts'
import { decoder } from './qr-test.mjs'

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser = await chromium.launch({
  executablePath: process.env.TEST_BROWSER || (existsSync(chrome) ? chrome : undefined),
})
const site = 'https://a842869143-source.github.io/tap-postcard/#'
let nCodes = 0,
  nLinks = 0
const dpi = 144

function pdf(path, expected) {
  const options = { windowsHide: true, maxBuffer: 20 * 1024 * 1024 }
  const links = execFileSync('pdfinfo', ['-url', path], options)
    .toString()
    .match(/https?:\/\/\S+/g)
  assert.deepEqual(links, expected, 'Check the PDF links in ' + path)
  nLinks += links.length
  // With no output prefix, pdftoppm sends this one page to stdout.
  return (page = 1) =>
    execFileSync(
      'pdftoppm',
      ['-f', String(page), '-l', String(page), '-singlefile', '-r', String(dpi), '-png', path],
      options,
    )
}

try {
  const tab = await browser.newPage({ offline: true })
  await tab.addScriptTag({ content: decoder + '\n;window.verifyQr=verifyQr;' })
  async function scan(image, boxes, expected, label) {
    const src = 'data:image/png;base64,' + image.toString('base64')
    const actual = await tab.evaluate(
      async ({ src, boxes }) => {
        const img = new Image()
        img.src = src
        await img.decode()
        const c = document.createElement('canvas')
        const ctx = c.getContext('2d', { willReadFrequently: true })
        return boxes.map(([x, y, width]) => {
          const side = Math.round(width)
          c.width = c.height = side
          ctx.drawImage(img, -Math.round(x), -Math.round(y))
          try {
            return window.verifyQr.read(ctx.getImageData(0, 0, side, side))
          } catch {
            return null
          }
        })
      },
      { src, boxes },
    )
    assert.deepEqual(actual, expected, label)
    nCodes += expected.length
  }

  for (const lang of ['zh', 'en']) {
    const link = id => site + lang + '/' + id
    const example = name => readFileSync('examples/' + lang + '/' + name + '.png')
    const guide = pdf('media/post/handbook-' + lang + '.pdf', topics.map(link))
    for (const [i, id] of topics.entries()) {
      await scan(example(id), [[888, 15, 284]], [link(id)], lang + ' card ' + id)
      await scan(guide(i + 1), [[978, 51, 160]], [link(id)], lang + ' guide ' + id)
    }
    await scan(
      readFileSync('media/post/sunflower-' + lang + '.png'),
      [[888, 15, 284]],
      [link('open')],
      lang + ' sample',
    )
    for (const [name, group] of [
      ['classroom', groups.daily],
      ['outing', groups.outing],
    ]) {
      const boxes = group.map((_, i) => [169 + (i % 2) * 670, 655 + Math.floor(i / 2) * 603, 430])
      const links = group.map(link)
      await scan(example(name), boxes, links, lang + ' ' + name + ' PNG')
      // 190 mm wide, centered on A4 paper, 9 mm from the top.
      const mm = dpi / 25.4,
        scale = (mm * 190) / 1440
      const sheet = pdf('dist/kit/' + name + '-' + lang + '.pdf', links)
      await scan(
        sheet(),
        boxes.map(([x, y, w]) => [10 * mm + x * scale, 9 * mm + y * scale, w * scale]),
        links,
        lang + ' ' + name + ' PDF',
      )
    }
    await scan(
      example('plan'),
      [[708, 884, 318]],
      [link('plan/camera,favorite,photo')],
      lang + ' plan invitation',
    )
    const safety = pdf('dist/kit/safety-' + lang + '.pdf', [link('safety')])
    // 41 mm code in the last row of a one-page reminder, including its quiet zone.
    await scan(safety(), [[315, 1294, 243]], [link('safety')], lang + ' reminders')
    const cutouts = pdf('media/post/lesson-cards-' + lang + '.pdf', groups.daily.map(link))
    // The four take-home cards are an independent, fixed A4 layout.
    const cells = groups.daily.map((_, i) =>
      [20 + 151 * (i % 2), 159 + 199 * Math.floor(i / 2), 58].map(v => (v * dpi) / 39),
    )
    await scan(cutouts(), cells, groups.daily.map(link), lang + ' take-home cards')
    console.log('All examples and classroom files passed for ' + lang)
  }
  console.log(nCodes + ' QR codes decoded and ' + nLinks + ' PDF links checked.')
} finally {
  await browser.close()
}
