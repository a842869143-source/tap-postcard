import { expect, test } from '@playwright/test'
import { decoder } from '../scripts/qr-test.mjs'
import encode from 'qr'
import { totals } from '../src/lessons.ts'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const url = 'https://a842869143-source.github.io/tap-postcard/#'
const offline = pathToFileURL(resolve('dist/TapPostcard.html')).href

async function complete(page, id, from = 0) {
  for (let n = from; n < totals[id]; n++) {
    const item = page.locator('.practice[data-topic="' + id + '"][data-step="' + n + '"] .screen')
    await item.press('Enter')
  }
  await expect(page.locator('.finish')).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    window.outgoing = []
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async text => window.outgoing.push(text) },
    })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async data => window.outgoing.push(data.url),
    })
  })
})

test('build an ordered plan across sets, preserve progress, finish and review only chosen tasks', async ({
  page,
}) => {
  await page.goto('/#zh')
  await page.locator('.go-plan').click()
  await page.locator('.edit-plan').click()
  await page.locator('.pick-footer .text-btn').click()
  const apply = page.locator('.apply-plan')
  await expect(apply).toBeDisabled()
  for (const id of ['bus', 'call', 'alarm', 'photo'])
    await page.locator('.pick-topic[data-topic=' + id + ']').click()
  await expect(page.locator('.pick-topic[data-topic=weather]')).toBeDisabled()
  await page.locator('.picked-order [data-topic=photo] .remove-task').click()
  await page.locator('.picked-order [data-topic=call] .move-up').click()
  await apply.click()
  await expect(page).toHaveURL(/#zh\/plan\/call,bus,alarm$/)
  await page.locator('.plan-start').click()
  await page.locator('.screen').press('Enter')
  await expect(page.locator('.practice')).toHaveAttribute('data-step', '1')
  await page.locator('.back').click()
  await expect(page.locator('.plan-start')).toContainText('第 2 步')
  await page.locator('.plan-list [data-topic=alarm]').click()
  await page.locator('.screen').press('Enter')
  await page.locator('.back').click()
  await expect(page.locator('.plan-list button')).toContainText(['继续第 2 步', '4 步', '继续第 2 步'])
  await page.locator('.preferences button').nth(1).click()
  await expect(page).toHaveURL(/#en\/plan\/call,bus,alarm$/)
  await page.locator('.plan-start').click()
  await complete(page, 'call', 1)
  await expect(page.locator('.continue-plan')).toContainText('Find the next bus')
  await page.locator('.continue-plan').click()
  await complete(page, 'bus')
  await page.locator('.continue-plan').click()
  await complete(page, 'alarm', 1)
  await expect(page.locator('.continue-plan')).toHaveText('Return to plan')
  await page.locator('.continue-plan').click()
  await expect(page.locator('.plan-heading')).toContainText('3 / 3')
  await page.locator('.plan-write').click()
  await page.locator('.plan-reply input').nth(1).check()
  const note = await page.locator('.invite-text').inputValue()
  expect(note).toContain('Find the next bus')
  expect(note).not.toMatch(/call|alarm|#|https?:/i)
  expect(await page.evaluate(() => window.outgoing)).toEqual([])
  await page.locator('.copy-choice').click()
  expect(await page.evaluate(() => window.outgoing)).toEqual([note])
  await page.locator('.reply-retry').click()
  await expect(page).toHaveURL(/#en\/plan\/call,bus,alarm\/review$/)
  await expect(page.locator('.practice')).toHaveAttribute('data-topic', 'bus')
  await complete(page, 'bus')
  await page.locator('.continue-plan').click()
  await expect(page.locator('.plan-heading')).toContainText('3 / 3')
  await page.locator('.start-over').click()
  await expect(page.locator('.practice')).toHaveAttribute('data-step', '0')
  await page.locator('.back').click()
  await expect(page.locator('.plan-heading')).toContainText('0 / 3')
  await page.locator('.back').click()
  await page.locator('.go-plan').click()
  await expect(page).toHaveURL(/#en\/plan\/call,bus,alarm$/)
  expect(await page.evaluate(() => [history.state, localStorage.length, sessionStorage.length])).toEqual(
    [null, 0, 0],
  )
})

test('decode the saved invitation for 1–4 tasks, without private URL fields or progress', async ({
  page,
}) => {
  await page.addInitScript({ content: decoder + '\n;window.verifyQr=verifyQr;' })
  for (const [i, items] of [
    'type',
    'weather,bus',
    'camera,favorite,photo',
    'favorite,weather,camera,alarm',
  ].entries()) {
    const lang = i % 2 === 0 ? 'zh' : 'en'
    await page.goto('/?private=test#' + lang + '/plan/' + items)
    await page.locator('.plan-share').click()
    const expected = url + lang + '/plan/' + items
    const img = page.locator('.invite-image img')
    await img.waitFor()
    await expect(page.locator('.save-plan')).toHaveAttribute('href', await img.getAttribute('src'))
    const actual = await img.evaluate(async img => {
      await img.decode()
      const side = 318
      const c = document.createElement('canvas')
      c.width = c.height = side
      const ctx = c.getContext('2d')
      ctx.drawImage(img, 708, img.naturalHeight - 368, side, side, 0, 0, side, side)
      return window.verifyQr.read(ctx.getImageData(0, 0, side, side))
    })
    expect(actual).toBe(expected)
    await page.locator('.copy-choice').click()
    await page.locator('.invite-body button.soft').click()
    expect(await page.evaluate(() => window.outgoing.slice(-2))).toEqual([expected, expected])
    const src = await img.getAttribute('src')
    await page.keyboard.press('Escape')
    const reader = await page.context().newPage()
    await reader.goto(offline + '#zh/open')
    await reader.locator('input[type=file]').setInputFiles({
      name: 'family.png',
      mimeType: 'image/png',
      buffer: Buffer.from(src.split(',')[1], 'base64'),
    })
    await expect(reader.locator('.plan-list li')).toHaveCount(i + 1)
    await expect(reader).toHaveURL(offline + '#zh/plan/' + items)
    await reader.close()
  }
})

test('custom plan prints only selected guides in order when offline, with usable public links', async ({
  page,
  browserName,
}) => {
  await page.context().setOffline(true)
  await page.goto(offline + '#zh/plan/bus,call')
  await page.locator('.plan-print').click()
  await expect(page.getByTestId('guide-print')).toBeEnabled()
  await expect(page.getByTestId('guide-paper')).toHaveCount(2)
  await expect(page.locator('.guide-heading h3')).toHaveText(['查公交到站', '打视频电话'])
  expect(await page.locator('.guide-link').evaluateAll(nodes => nodes.map(a => a.href))).toEqual([
    url + 'zh/bus',
    url + 'zh/call',
  ])
  if (browserName === 'chromium') {
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: false })
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(2)
  }
  await page.getByTestId('guide-back').click()
  await page.locator('.plan-class').click()
  await expect(page.locator('.classroom')).toHaveAttribute('data-topic', 'bus')
  await page.locator('.class-exit').click()
  await page.locator('.edit-plan').click()
  await page.locator('.quick-plans button').nth(1).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('.plan-list button')).toHaveCount(2)
})

test('invalid or unrelated plan routes give a clear fallback and cannot open a custom lesson', async ({
  page,
}) => {
  for (const path of [
    'photo,photo',
    'photo/call',
    'bus,open',
    'unknown',
    'camera,call,bus,alarm,type',
    'camera/class/extra',
  ]) {
    await page.goto('/#en/plan/' + path)
    await expect(page.locator('.plan-wrap [role=alert]')).toBeVisible()
    await expect(page.locator('.creator,.classroom,.screen')).toHaveCount(0)
    await page.locator('.preferences button').nth(1).click()
    await expect(page).toHaveURL(/#zh\/plan\/invalid$/)
    await page.reload()
    await expect(page.locator('.plan-wrap [role=alert]')).toBeVisible()
    await page.locator('.preferences button').nth(1).click()
    await page.locator('.plan-share').click()
    await expect(page.locator('.invite-url')).toHaveText(url + 'en/plan/camera,favorite,photo')
    await page.keyboard.press('Escape')
  }
})

test('plan demonstration, class mode and practice do not overwrite a regular bookmark', async ({
  page,
}) => {
  await page.goto('/#zh/outing')
  await page.locator('.bus .tile-start').click()
  await page.locator('.screen').press('Enter')
  await page.locator('.back').click()
  await page.locator('.go-plan').click()
  await page.locator('.edit-plan').click()
  await page.locator('.quick-plans button').nth(1).click()
  await page.locator('.apply-plan').click()
  await page.locator('.plan-list [data-topic=bus]').click()
  await expect(page.locator('.practice')).toHaveAttribute('data-step', '0')
  await page.locator('.screen').press('Enter')
  await page.locator('.see-demo').click()
  await expect(page).toHaveURL(/#zh\/plan\/alarm,weather,bus\/bus\/watch$/)
  await page.locator('.back').click()
  await expect(page.locator('.plan-heading')).toContainText('0 / 3')
  await page.locator('.plan-class').click()
  await page.locator('.class-end').click()
  await page.locator('.class-exit').click()
  await page.locator('.back').click()
  await expect(page.locator('[data-resume=bus]')).toContainText('第 2 步')
  await page.locator('.go-plan').click()
  await expect(page.locator('.plan-list [data-topic=bus]')).toContainText('继续第 2 步')
  await page.reload()
  await expect(page.locator('.plan-list [data-topic=bus]')).not.toContainText('继续')
})

test('a cross-set plan keeps the original home set and shows unfinished repeats', async ({ page }) => {
  await page.goto('/#zh')
  await page.locator('.go-plan').click()
  await page.locator('.plan-start').click()
  await complete(page, 'camera')
  await page.locator('.back').click()
  await page.locator('.plan-list [data-topic=camera]').click()
  await page.locator('.screen').press('Enter')
  await page.locator('.back').click()
  await expect(page.locator('.plan-list [data-topic=camera]')).toContainText('重练到第 2 步')
  await page.locator('.back').click()
  await expect(page.locator('.daily-tab')).toHaveAttribute('aria-pressed', 'true')
})

test('one phone opens both four-code sheets locally, without visiting any scanned URL', async ({
  page,
}) => {
  await page.context().setOffline(true)
  const requests = []
  page.on('request', request => {
    if (/^https?:/.test(request.url())) requests.push(request.url())
  })
  for (const [name, ids] of [
    ['classroom', 'photo,call,type,alarm'],
    ['outing', 'weather,bus,camera,favorite'],
  ]) {
    await page.goto(offline + '#en/open')
    await page.locator('input[type=file]').setInputFiles('examples/zh/' + name + '.png')
    await expect(page.locator('.plan-list li')).toHaveCount(4)
    await expect(page).toHaveURL(offline + '#en/plan/' + ids)
    await page.locator('.plan-start').click()
    await expect(page.locator('.practice')).toHaveAttribute('data-topic', ids.split(',')[0])
  }
  expect(requests).toEqual([])
})

test('unrelated codes and mixed sheets never open links or silently change a plan', async ({ page }) => {
  await page.context().setOffline(true)
  await page.goto(offline + '#en/open')
  const second = 'https://unrelated.example/#zh/plan/photo'
  for (const text of [
    second,
    url + 'zh/plan/photo,call',
    url + 'en/plan/photo?name=extra',
    url + 'zh/plan/missing',
    url + 'zh/plan/photo/class',
    url + 'zh/plan/photo#other',
    'mixed',
  ]) {
    const sheet = text === 'mixed'
    const list = (sheet ? ['zh/photo', 'zh/call', 'zh/type', 'en/alarm'].map(t => url + t) : [text]).map(
      str => encode(str, 'raw', { ecc: 'medium', border: 4 }),
    )
    const png = await page.evaluate(
      ({ list, sheet }) => {
        const c = document.createElement('canvas')
        c.width = sheet ? 1440 : 1080
        c.height = sheet ? 2036 : 920
        const ctx = c.getContext('2d')
        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, c.width, c.height)
        ctx.fillStyle = '#000'
        list.forEach((m, i) => {
          const size = sheet ? 430 : 318
          const block = Math.floor(size / m.length)
          const pad = Math.floor((size - block * m.length) / 2)
          const x = (sheet ? 169 + (i % 2) * 670 : 708) + pad
          const y = (sheet ? 655 + Math.floor(i / 2) * 603 : 552) + pad
          m.forEach((row, r) =>
            row.forEach((on, k) => {
              if (on) ctx.fillRect(x + k * block, y + r * block, block, block)
            }),
          )
        })
        return c.toDataURL().split(',')[1]
      },
      { list, sheet },
    )
    await page
      .locator('input[type=file]')
      .setInputFiles({ name: 'invite.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
    await expect(page.locator('.reader [role=alert]')).toContainText('original')
    await expect(page.locator('.reader .primary')).toBeEnabled()
    await expect(page).toHaveURL(offline + '#en/open')
    await page.reload()
  }
  expect(page.context().pages()).toHaveLength(1)
})

test('browser back leaves a private two-task review without changing progress or storing checked topics', async ({
  page,
}) => {
  await page.goto('/#zh/plan/call,weather')
  await page.locator('.plan-start').click()
  for (const id of ['call', 'weather']) {
    await complete(page, id)
    await page.locator('.continue-plan').click()
  }
  await page.locator('.plan-write').click()
  for (const item of await page.locator('.plan-reply input').all()) await item.check()
  await page.locator('.reply-retry').click()
  await expect(page).toHaveURL(/#zh\/plan\/call,weather\/review$/)
  await complete(page, 'call')
  await page.locator('.continue-plan').click()
  await expect(page.locator('.practice')).toHaveAttribute('data-topic', 'weather')
  await page.locator('.screen').press('Enter')
  await expect(page.locator('.practice')).toHaveAttribute('data-step', '1')
  await expect(page).toHaveURL(/#zh\/plan\/call,weather\/review$/)
  expect(await page.evaluate(() => history.state)).toBeNull()
  await page.goBack()
  await expect(page.locator('.plan-heading')).toContainText('2 / 2')
  await expect(page.locator('.plan-item').nth(1)).toContainText('练完了')
  await page.goForward()
  await expect(page.locator('.plan-heading')).toContainText('2 / 2')
  await page.reload()
  await expect(page.locator('.plan-heading')).toContainText('0 / 2')
})
