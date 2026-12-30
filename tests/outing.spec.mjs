import { expect, test } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const offline = pathToFileURL(resolve('dist/TapPostcard.html')).href
const points = {
  weather: [
    [115, 270],
    [180, 366],
    [81, 403],
  ],
  bus: [
    [245, 270],
    [68, 429],
    [261, 266],
    [180, 516],
  ],
  camera: [
    [115, 413],
    [180, 541],
    [60, 541],
  ],
  favorite: [
    [245, 413],
    [180, 211],
    [113, 526],
    [180, 526],
  ],
}

async function tap(page, selector, x, y) {
  const b = await page.locator(selector).boundingBox()
  await page.touchscreen.tap(b.x + (b.width * x) / 360, b.y + (b.height * y) / 622)
}
async function next(page, n) {
  await expect(page.locator('.practice')).toHaveAttribute('data-step', String(n))
}
test.describe('simulated outing', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  for (const [id, steps] of Object.entries(points)) {
    test(id + ' works offline by touch, including the zoomed controls', async ({ page, context }) => {
      const requests = []
      page.on('request', req => {
        if (/^https?:/.test(req.url())) requests.push(req.url())
      })
      await context.setOffline(true)
      await page.goto(offline + '#zh')
      await page.locator('.outing-tab').tap()
      await expect(page.locator('.lesson-tile')).toHaveCount(4)
      await page.locator('.' + id + ' .tile-start').tap()
      for (const [n, [x, y]] of steps.entries()) {
        await next(page, n)
        if (n % 2 === 0) {
          await tap(page, '.screen', x, y)
        } else {
          await page.locator('.controls .soft').tap()
          const mark = page.locator('dialog .lens .ring')
          await expect(mark).toBeInViewport({ ratio: 0.98 })
          const b = await mark.boundingBox()
          await page.touchscreen.tap(b.x + b.width * 0.82, b.y + b.height * 0.5)
        }
      }
      await expect(page.locator('.finish')).toBeVisible()
      await expect(page.getByRole('button', { name: /只练刚才/ })).toHaveCount(0)
      await page.locator('.back').tap()
      await expect(page.locator('.' + id + ' .seal')).toHaveText('已练过')
      expect(requests).toEqual([])
    })
  }
  test('a wrong tap in the enlarged view stays in place and can be read by a local voice', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.spoken = []
      Object.defineProperties(window, {
        speechSynthesis: {
          configurable: true,
          value: {
            cancel: () => {},
            getVoices: () => [{ lang: 'zh-CN', localService: true }],
            speak: req => window.spoken.push(req.text),
          },
        },
        SpeechSynthesisUtterance: {
          configurable: true,
          value: class {
            constructor(text) {
              this.text = text
            }
          },
        },
      })
    })
    await page.goto('/#zh/call')
    await page.locator('.controls .soft').tap()
    const b = await page.locator('.lens img').boundingBox()
    await page.touchscreen.tap(b.x + (b.width * 284) / 360, b.y + (b.height * 576) / 622)
    await expect(page.locator('dialog [role=status]')).toContainText('表情')
    await page.locator('dialog .lens-heading button').tap()
    expect((await page.evaluate(() => window.spoken)).at(-1)).toMatch(/表情/)
    await page.touchscreen.tap(b.x + (b.width * 330) / 360, b.y + (b.height * 576) / 622)
    await next(page, 1)
    await tap(page, '.screen', 294, 488)
    await next(page, 2)
    await tap(page, '.screen', 180, 410)
    await expect(page.getByRole('button', { name: '只练刚才卡住的 1 步' })).toBeVisible()
  })
})

test('bookmarks survive back, forward, language changes and early exit, without browser storage', async ({
  page,
}) => {
  await page.goto('/#en/outing')
  await page.locator('.bus .tile-start').click()
  await page.locator('.screen').press('Enter')
  await expect(page.locator('.screen.success')).toBeVisible()
  await expect(page.locator('.fine-actions button:disabled')).toHaveCount(3)
  await page.locator('.back').click()
  const resume = page.locator('.hero-actions [data-resume=bus]')
  await expect(resume).toHaveText(/Step 2/)
  await page.goBack()
  await next(page, 1)
  await page.goForward()
  await expect(resume).toHaveText(/Step 2/)
  await page.locator('.daily-tab').click()
  await page.locator('.watch-entry').click()
  await page.locator('.back').click()
  await expect(page.locator('[data-resume]')).toHaveCount(0)
  await page.locator('.outing-tab').click()
  await page.getByRole('button', { name: '中文' }).click()
  await expect(resume).toHaveText(/第 2 步/)
  await resume.click()
  await next(page, 1)
  for (const n of [1, 2, 3]) {
    await next(page, n)
    await page.locator('.screen').press('Enter')
  }
  await page.locator('.back').click()
  await expect(page.locator('.bus .seal')).toBeVisible()
  await expect(page.locator('[data-resume]')).toHaveCount(0)
  expect(await page.evaluate(() => [sessionStorage.length, localStorage.length, history.state])).toEqual(
    [0, 0, null],
  )
  await page.reload()
  await expect(page.locator('.outing-tab')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.seal')).toHaveCount(0)
})

test('a short landscape screen keeps the full button and magnifier in view in large type', async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#en/bus')
  await page.locator('.tools [aria-pressed]').click()
  for (let i = 0; i < 4; i++) {
    await next(page, i)
    await expect(page.locator('.screen .ring')).toBeInViewport({ ratio: 0.97 })
    await page.locator('.controls .soft').click()
    await expect(page.locator('.lens .ring')).toBeInViewport({ ratio: 0.97 })
    await page.locator('.lens').press('Enter')
  }
  await expect(page.locator('.finish')).toBeVisible()
})

for (const route of ['default', 'unsupported', 'unavailable']) {
  test('PNG export and import when the background encoder is ' + route, async ({ page, context }) => {
    if (route !== 'default')
      await page.addInitScript(mode => {
        Object.defineProperty(window, 'Worker', {
          configurable: true,
          value:
            mode === 'unsupported'
              ? undefined
              : class {
                  constructor() {
                    throw new Error('worker blocked')
                  }
                },
        })
      }, route)
    await context.setOffline(true)
    await page.goto(offline + '#en/outing')
    await page.locator('.weather .tile-share').click()
    const card = page.locator('.card-preview img')
    await expect(card).toBeVisible()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('dialog a[download]').click(),
    ])
    expect(download.suggestedFilename()).toBe('TapPostcard-weather.png')
    await page.keyboard.press('Escape')
    await page.locator('.open-banner .btn').click()
    await page.locator('input[type=file]').setInputFiles(await download.path())
    await expect(page.locator('.practice-title')).toHaveText('Check the forecast')
    await expect(page.locator('.count')).toContainText('1 / 3')
    await page.locator('.page-head .blue').click()
    await expect(page.getByTestId('guide-open')).toBeDisabled()
    await expect(page.locator('dialog .qr')).toHaveCount(0)
  })
}

test('the final step offers a related lesson with a specific reassurance, without autoplaying', async ({
  page,
}) => {
  await page.goto('/#en/camera')
  for (let i = 0; i < 3; i++) {
    await next(page, i)
    await page.locator('.screen').press('Enter')
  }
  await expect(page.locator('.finish p')).toContainText('camera stayed off')
  await expect(page.locator('.next-topic')).toContainText('Save a favorite')
  await page.locator('.next-topic').press('Enter')
  await expect(page.locator('.practice')).toHaveAttribute('data-topic', 'favorite')
  await next(page, 0)
})
