import { expect, test } from '@playwright/test'
import { decoder } from '../scripts/qr-test.mjs'

async function question(page, topic, n) {
  const board = page.locator('.classroom')
  await expect(board).toHaveAttribute('data-topic', topic)
  await expect(board).toHaveAttribute('data-step', String(n))
  await expect(board.locator('h1')).toHaveText(/[?？]$/)
  await expect(board.locator('.ring, .class-detail')).toHaveCount(0)
}

test('teach a mixed plan, scan the takeaway and return without marking any practice done', async ({
  page,
}) => {
  await page.addInitScript({ content: decoder + '\n;window.verifyQr=verifyQr;' })
  await page.goto('/?omit=1#zh/plan/camera,favorite,photo/class')
  await expect(page.locator('.class-prev')).toBeDisabled()
  for (const [topic, steps] of [
    ['camera', 3],
    ['favorite', 4],
    ['photo', 4],
  ]) {
    for (let n = 0; n < steps; n++) {
      await question(page, topic, n)
      await page.locator('.class-reveal').click()
      await expect(page.locator('.class-phone .ring')).toBeVisible()
      await expect(page.locator('.class-detail .lens-inner .ring')).toBeVisible()
      await page.locator('.class-next').click()
    }
  }
  const qr = page.locator('.class-takeaway .qr')
  await expect(qr).toBeVisible()
  const url = await qr.evaluate(async svg => {
    const copy = svg.cloneNode(true)
    const size = copy.viewBox.baseVal.width * 6
    copy.setAttribute('width', size)
    copy.setAttribute('height', size)
    const img = new Image()
    img.src =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(new XMLSerializer().serializeToString(copy))
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0)
    return window.verifyQr.read(ctx.getImageData(0, 0, size, size))
  })
  expect(url).toBe('https://a842869143-source.github.io/tap-postcard/#zh/plan/camera,favorite,photo')
  await page.locator('.class-resume').click()
  await expect(page.locator('.classroom h1')).toContainText('发送')
  await page.locator('.class-end').click()
  await page.locator('.class-restart').click()
  await question(page, 'camera', 0)
  await page.locator('.class-exit').click()
  await expect(page.locator('.plan-wrap .plan-heading')).toContainText('0 / 3')
  await expect(page).toHaveURL(/#zh\/plan\/camera,favorite,photo$/)
})

test('a presenter can switch topics, revisit a question and leave full screen', async ({ page }) => {
  await page.goto('/#en/plan/bus,alarm/class')
  await question(page, 'bus', 0)
  const full = page.locator('.class-fullscreen')
  if (
    await page.evaluate(() => document.fullscreenEnabled && !!HTMLElement.prototype.requestFullscreen)
  ) {
    await full.click()
    await expect(full).toHaveAccessibleName('Exit full screen')
    expect(await page.locator('.classroom').evaluate(el => document.fullscreenElement === el)).toBe(true)
    await full.click()
    await expect(full).toHaveAccessibleName('Full screen')
  } else await expect(full).toHaveCount(0)

  await page.keyboard.press('2')
  await question(page, 'alarm', 0)
  await page.locator('.class-prev').click()
  await question(page, 'bus', 3)
  await page.keyboard.press('r')
  await expect(page.locator('.classroom h1')).toContainText('2 stops away')
  await page.keyboard.press('r')
  await question(page, 'bus', 3)
  await page.keyboard.press('ArrowRight')
  await question(page, 'alarm', 0)
  await page.locator('.class-topic[data-topic="bus"]').click()
  await page.keyboard.press('PageDown')
  await question(page, 'bus', 1)
  await page.keyboard.press('End')
  await expect(page.locator('.class-takeaway .qr')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await question(page, 'bus', 1)
  await page.keyboard.press('Escape')
  await expect(page.locator('.plan-wrap .plan-heading')).toContainText('0 / 2')
})

test('the full view and close-up point to the same edge control on small phones', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#en/plan/photo/class')
  await page.locator('.class-reveal').click()
  for (const [width, height] of [
    [320, 568],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height })
    const centers = await page.locator('.classroom .ring').evaluateAll(rings =>
      rings.map(ring => {
        const img = ring.parentElement.querySelector('img').getBoundingClientRect()
        const r = ring.getBoundingClientRect()
        return [(r.x + r.width / 2 - img.x) / img.width, (r.y + r.height / 2 - img.y) / img.height]
      }),
    )
    expect(centers).toHaveLength(2)
    for (const [x, y] of centers) {
      expect(x).toBeCloseTo(330 / 360, 2)
      expect(y).toBeCloseTo(576 / 622, 2)
    }
    await expect(page.locator('.class-phone .ring')).toBeInViewport({ ratio: 0.98 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width + 1,
    )
  }
})

test('holding Enter on Next advances only one step in a classroom', async ({ page }) => {
  await page.goto('/#zh/plan/photo/class')
  await page.locator('.class-next').focus()
  await page.keyboard.down('Enter')
  await page.keyboard.down('Enter')
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await question(page, 'photo', 1)
  await page.keyboard.press('Enter')
  await question(page, 'photo', 2)
})
