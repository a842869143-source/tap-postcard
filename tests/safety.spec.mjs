import { test, expect } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const file = pathToFileURL(resolve('dist/TapPostcard.html')).href
const host = 'https://a842869143-source.github.io/tap-postcard/#'

test.beforeEach(async ({ page }) => {
  await page.context().setOffline(true)
  await page.addInitScript(() => {
    window.actions = []
    window.print = () => window.actions.push('print')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async text => window.actions.push(text) },
    })
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => [
          { lang: 'en-US', localService: false },
          { lang: 'zh-CN', localService: true },
        ],
        speak: req => window.actions.push(req.text),
        cancel: () => {},
      },
    })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: class {
        constructor(text) {
          this.text = text
        }
      },
    })
  })
})

test('scam practice has no live messages, offers private read-aloud, revisits only uncertain situations and prints one A4 sheet', async ({
  page,
  browserName,
}) => {
  const requests = []
  page.on('request', r => {
    if (/^https?:/.test(r.url())) requests.push(r.url())
  })
  await page.goto(file + '#zh')
  await page.locator('.go-safety').click()
  const exercise = page.locator('.safety-exercise')
  const choice = k => page.locator('[data-choice=' + k + ']')
  const step = page.locator('.safety-next')
  await page.locator('.read-safety').click()
  const first = await page.evaluate(() => window.actions)
  expect(first).toHaveLength(1)
  expect(first[0]).toContain('快递短信')
  for (const id of ['parcel', 'family', 'code', 'screen']) {
    await expect(exercise).toHaveAttribute('data-scene', id)
    await expect(exercise.locator('input,a,textarea,form')).toHaveCount(0)
    if (['parcel', 'screen'].includes(id)) {
      await choice('risky').click()
      await expect(page.locator('.safety-feedback')).toContainText('先停一下')
      await expect(step).toHaveCount(0)
      await page.locator('.view-reminders').click()
      await expect(page.locator('.safety-summary-list li')).toHaveCount(4)
      await page.locator('.safety-resume').click()
      await expect(exercise).toHaveAttribute('data-answer', 'risky')
      await page.locator('.share-activity').click()
      await page.locator('.copy-choice').click()
      expect(await page.evaluate(() => window.actions.at(-1))).toBe(host + 'zh/safety')
      await page.keyboard.press('Escape')
    }
    await choice('safer').click()
    await expect(page.locator('.safety-feedback')).toContainText('这样更稳妥')
    await expect(choice('risky')).toHaveAttribute('aria-disabled', 'true')
    await step.click()
  }
  await expect(page.locator('.safety-summary-list li')).toHaveCount(4)
  await expect(page.locator('.safety-retry')).toContainText('2 题')
  await page.locator('.safety-print').click()
  expect(await page.evaluate(() => window.actions.at(-1))).toBe('print')
  await expect(page.locator('.safety-end a')).toHaveAttribute('href', host + 'zh/safety')
  if (browserName === 'chromium') {
    const data = (await page.pdf({ preferCSSPageSize: true, printBackground: false })).toString('latin1')
    expect(data.match(/\/Type\s*\/Page\b/g)).toHaveLength(1)
    expect(data).toContain(host + 'zh/safety')
  }
  await page.locator('.safety-retry').click()
  for (const id of ['parcel', 'screen']) {
    await expect(exercise).toHaveAttribute('data-scene', id)
    await expect(exercise.locator('.safety-pick').first()).toHaveAttribute('data-choice', 'safer')
    await choice('safer').click()
    await step.click()
  }
  await expect(page.locator('.safety-retry')).toHaveCount(0)
  await page.locator('.safety-all').click()
  await expect(exercise).toHaveAttribute('data-scene', 'parcel')
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0])
  expect(requests).toEqual([])
})

test('small English phones show the next action after a choice and never use a remote voice', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto(file + '#en/safety')
  await page.locator('.preferences [aria-pressed]').click()
  await page.locator('.read-safety').click()
  await expect(page.locator('.safety-message [role=status]')).toContainText('No local voice')
  expect(await page.evaluate(() => window.actions)).toEqual([])
  for (let i = 0; i < 4; i++) {
    await page.locator('[data-choice=safer]').click()
    await expect(page.locator('.safety-next')).toBeInViewport({ ratio: 0.95 })
    await page.locator('.safety-next').click()
  }
  if (browserName === 'chromium') {
    const pdf = await page.pdf({ preferCSSPageSize: true })
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1)
  }
})

test('sharing a gesture carries only its public ID, with a manual copy option when clipboard access fails', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }),
  )
  await page.goto(file + '?discard=1#en/gestures/drag')
  await page.locator('.gesture-choices button').last().click()
  await page.locator('.share-activity').click()
  await page.locator('.copy-choice').click()
  await expect(page.locator('.invite-text')).toHaveValue(host + 'en/gestures/zoom')
  await page.keyboard.press('Escape')
  await expect(page.locator('.gesture-panel')).toHaveAttribute('data-gesture', 'zoom')
  await page.locator('.preferences button').nth(1).click()
  await expect(page.locator('.gesture-panel')).toHaveAttribute('data-gesture', 'zoom')
  await expect(page).toHaveURL(/#zh\/gestures\/zoom$/)
})

test('using the browser print command during a question prints reminders without losing the answer', async ({
  page,
  browserName,
}) => {
  await page.goto(file + '#en/safety')
  await page.locator('.read-safety').click()
  await page.locator('.preferences button').nth(1).click()
  await page.locator('.read-safety').click()
  await expect(page.locator('.safety-message [role=status]')).toHaveCount(0)
  await page.locator('[data-choice=risky]').click()
  if (browserName === 'chromium') {
    const pdf = await page.pdf({ preferCSSPageSize: true })
    expect(pdf.toString('latin1').includes(host + 'zh/safety')).toBe(true)
    expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1)
  }
  await expect(page.locator('.safety-exercise')).toHaveAttribute('data-answer', 'risky')
})

test('the reminder code keeps its PDF link and its normal tap restarts locally', async ({ page }) => {
  await page.goto(file + '#zh/safety')
  await page.locator('[data-choice=safer]').click()
  await page.locator('.safety-next').click()
  await page.locator('.view-reminders').click()
  const again = page.locator('.safety-end a')
  await expect(again).toHaveAttribute('href', host + 'zh/safety')
  await again.click()
  await expect(page.locator('.safety-exercise')).toHaveAttribute('data-scene', 'parcel')
  await expect(page.locator('.safety-exercise')).toHaveAttribute('data-answer', '')
  await expect(page).toHaveURL(file + '#zh/safety')
  expect(page.context().pages()).toHaveLength(1)
})
