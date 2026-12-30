import { test, expect } from '@playwright/test'
import { decoder } from '../scripts/qr-test.mjs'
import { resolve } from 'node:path'

const packs = {
  daily: ['photo', 'call', 'type', 'alarm'],
  outing: ['weather', 'bus', 'camera', 'favorite'],
}
for (const [group, topics] of Object.entries(packs)) {
  const suffix = group === 'outing' ? '/outing' : ''
  for (const lang of ['zh', 'en'])
    test(
      'Each ' + group + ' ' + lang + ' sheet code opens exactly one practice, and can be printed',
      async ({ page, browserName }) => {
        await page.addInitScript({ content: decoder + '\n;window.verifyQr=verifyQr;' })
        await page.goto('/#' + lang + '/sheet' + suffix)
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
          topics.map(id => 'https://a842869143-source.github.io/tap-postcard/#' + lang + '/' + id),
        )
        const links = page.locator('.paper-target')
        expect(await links.evaluateAll(list => list.map(el => el.href))).toEqual(urls)
        if (browserName === 'chromium') {
          const pdf = await page.pdf({
            path: resolve('dist/qa', 'sheet-' + group + '-' + lang + '.pdf'),
            preferCSSPageSize: true,
            printBackground: true,
          })
          expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1)
          for (const url of urls) expect(pdf.toString('latin1')).toContain(url)
        }
        await page.screenshot({
          path: resolve('dist/qa', 'sheet-' + group + '-' + lang + '.png'),
          fullPage: true,
        })
        await links.last().click()
        await expect(page.locator('.practice')).toHaveAttribute('data-topic', topics.at(-1))
        await page.locator('.back').click()
        await page.locator('.open-sheet').click()
        await page.locator('.paper-links button').first().click()
        await expect(page.locator('.count')).toContainText(group === 'outing' ? '1 / 3' : '1 / 4')
      },
    )

  for (const lang of ['zh', 'en'])
    test(
      'both ' + group + ' ' + lang + ' sharing modes scan to the specified public route',
      async ({ page }) => {
        await page.addInitScript({ content: decoder + '\n;window.verifyQr=verifyQr;' })
        await page.goto('/?private=omit#' + lang + suffix)
        for (const topic of topics) {
          await page.locator('.lesson-tile.' + topic + ' .tile-share').click()
          for (const watching of [false, true]) {
            if (watching) await page.locator('.demo-link').click()
            const url = await page.locator('dialog .qr').evaluate(async svg => {
              const copy = svg.cloneNode(true)
              const size = copy.viewBox.baseVal.width * 6
              copy.setAttribute('width', size)
              copy.setAttribute('height', size)
              const data = new XMLSerializer().serializeToString(copy)
              const im = new Image()
              im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(data)
              await im.decode()
              const c = document.createElement('canvas')
              c.width = c.height = size
              const ctx = c.getContext('2d')
              ctx.drawImage(im, 0, 0)
              return window.verifyQr.read(ctx.getImageData(0, 0, size, size))
            })
            expect(url).toBe(
              'https://a842869143-source.github.io/tap-postcard/#' +
                lang +
                '/' +
                topic +
                (watching ? '/watch' : ''),
            )
          }
          await page.keyboard.press('Escape')
          await expect(page.locator('dialog')).toHaveCount(0)
        }
      },
    )
}

test('four printable pages keep the current pack, order, links and focus', async ({
  page,
  browserName,
}) => {
  await page.goto('/?secret=omit#en/sheet')
  await page.locator('.outing-tab').press('Enter')
  await expect(page.locator('.outing-tab')).toBeFocused()
  await expect(page).toHaveURL(/#en\/sheet\/outing$/)
  await page.locator('.open-book').press('Enter')
  const guides = page.getByTestId('guide-paper')
  await expect(guides).toHaveCount(4)
  await expect(page.getByTestId('guide-print')).toBeEnabled()
  const urls = await guides.locator('.guide-link').evaluateAll(links => links.map(link => link.href))
  expect(urls).toEqual(
    packs.outing.map(id => 'https://a842869143-source.github.io/tap-postcard/#en/' + id),
  )
  await expect(guides.locator('.qr')).toHaveCount(4)
  await expect(guides.getByRole('checkbox')).toHaveCount(14)
  await guides.last().getByRole('checkbox').first().check()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.paper-image')).toBeHidden()
  await expect(guides.first()).toBeVisible()
  if (browserName === 'chromium') {
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: false })
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(4)
  }
  await page.emulateMedia({ media: 'screen' })
  await page.keyboard.press('Escape')
  await expect(page.locator('.open-book')).toBeFocused()
  await page.locator('.paper-copy > .back').click()
  await expect(page.locator('.bus .tile-start')).toBeVisible()
})
