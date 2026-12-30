import { expect, test } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const offline = pathToFileURL(resolve('dist/TapPostcard.html')).href

// The button must invoke the browser once, never the real printer in tests.
test.beforeEach(async ({ page }) => {
  await page.context().setOffline(true)
  await page.addInitScript(() => {
    window.printCalls = 0
    window.print = () => window.printCalls++
  })
})

async function checkPaper(page, browserName, count) {
  const paper = page.getByTestId('guide-paper')
  await expect(page.getByTestId('guide-print')).toBeEnabled()
  await expect(paper.getByRole('checkbox')).toHaveCount(count)
  await expect(paper.locator('.guide-screens img')).toHaveCount(count * 2)
  await page.evaluate(() => document.fonts.ready)
  await page.emulateMedia({ media: 'print' })
  await expect(paper).toBeVisible()
  await expect(
    page.locator('.page-head, main, .dialog-head, .guide-controls').filter({ visible: true }),
  ).toHaveCount(0)
  const overflow = await paper.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return [...el.querySelectorAll('li, strong, .guide-reminder')].some(node => {
      const r = node.getBoundingClientRect()
      return (
        r.right > rect.right + 1 || r.bottom > rect.bottom + 1 || node.scrollWidth > node.clientWidth + 1
      )
    })
  })
  expect(overflow).toBe(false)
  if (browserName === 'chromium') {
    // Check the PDF too. A native modal can look right on screen yet print
    // blank, repeat on every page or be clipped to the viewport.
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: false })
    const data = pdf.toString('latin1')
    expect(data.match(/\/Type\s*\/Page\b/g)).toHaveLength(1)
    expect(data).toMatch(/\/Subtype\s*\/Image\b/)
  }
  await page.emulateMedia({ media: 'screen' })
}

test('printing a demo leaves the check marks, sharing mode and practice intact', async ({
  page,
  browserName,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(offline + '#zh/photo/watch')
  await page.locator('.page-head .blue').click()
  await page.getByTestId('guide-open').click()
  await expect(page.getByTestId('guide-back')).toBeFocused()
  await expect(page.locator('#guide-title')).toHaveText('发一张照片')
  const checks = page.getByTestId('guide-paper').getByRole('checkbox')
  await checks.last().check()
  await page.getByTestId('guide-print').click()
  expect(await page.evaluate(() => window.printCalls)).toBe(1)
  await checkPaper(page, browserName, 4)
  await expect(checks.last()).toBeChecked()
  await page.getByTestId('guide-back').click()
  await expect(page.getByTestId('guide-open')).toBeFocused()
  await expect(page.locator('.demo-link')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(page.locator('.walk')).not.toHaveClass(/is-playing/)
  await expect(page.locator('body')).not.toHaveClass(/guide-active/)
})

test('a guide opened from home stays available when the browser blocks printing', async ({
  page,
  browserName,
}) => {
  await page.goto(offline + '#en')
  await page.locator('.call .tile-share').click()
  await page.getByTestId('guide-open').click()
  await page.evaluate(() => {
    window.print = () => {
      throw new Error('Unsupported print interface')
    }
  })
  await page.getByTestId('guide-print').click()
  await expect(page.locator('.guide-controls [role=status]')).toContainText('browser menu')
  await checkPaper(page, browserName, 3)
  await page.keyboard.press('Escape')
  await expect(page.locator('.lesson-row')).toBeVisible()
})

test('a private guide respects covers and fits five mixed screens with maximum text on a single sheet', async ({
  page,
  browserName,
}) => {
  const requests = []
  page.on('request', r => {
    if (/^https?:/.test(r.url())) requests.push(r.url())
  })
  await page.goto(offline + '#zh/create')
  const pictures = await page.evaluate(() =>
    [
      [800, 260],
      [400, 800],
    ].map(([w, h]) => {
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const ctx = c.getContext('2d')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#f0f'
      ctx.fillRect(w * 0.1, h * 0.1, w * 0.15, h * 0.15)
      ctx.fillStyle = '#185'
      ctx.fillRect(w * 0.8, h * 0.8, w * 0.18, h * 0.18)
      return c.toDataURL().split(',')[1]
    }),
  )
  await page.locator('input[type=file]').setInputFiles(
    Array.from({ length: 5 }, (_, i) => ({
      name: 'screen-' + i + '.png',
      mimeType: 'image/png',
      buffer: Buffer.from(pictures[i % 2], 'base64'),
    })),
  )
  const title = '我的指南'.repeat(9)
  const text = '查看右下'.repeat(13)
  await page.locator('.steps-bar input').fill(title)
  for (let i = 0; i < 5; i++) {
    await page.locator('.step-tabs button').nth(i).click()
    await page.locator('.edit-form textarea').fill(text)
    const screen = page.locator('.paint')
    const { width, height } = await screen.boundingBox()
    const tap = (x, y) => screen.click({ position: { x: x * width, y: y * height } })
    await tap(0.91, 0.89)
    if (i === 0) {
      await page.locator('.mode button').last().click()
      await tap(0.04, 0.04)
      await tap(0.35, 0.35)
      await expect(page.locator('.mask')).toHaveCount(1)
    }
  }
  await page.locator('.editor-actions .primary').click()
  await expect(page.getByTestId('guide-open')).toBeDisabled()
  await page.locator('.consent input').check()
  await page.getByTestId('guide-open').click()
  await expect(page.locator('#guide-title')).toHaveText(title)
  await expect(page.locator('.guide-list strong')).toHaveText(Array(5).fill(text))
  await checkPaper(page, browserName, 5)
  const mask = await page
    .locator('.guide-whole img')
    .first()
    .evaluate(img => {
      const c = document.createElement('canvas')
      c.width = img.naturalWidth
      c.height = img.naturalHeight
      const ctx = c.getContext('2d')
      ctx.drawImage(img, 0, 0)
      return [...ctx.getImageData(c.width * 0.2, c.height * 0.2, 1, 1).data].slice(0, 3)
    })
  expect(mask).toEqual([24, 39, 75])
  const aligned = await page.locator('.guide-screens').evaluateAll(rows =>
    rows.every(row => {
      const [whole, detail] = row.querySelectorAll('img')
      if (whole.src !== detail.src) return false
      return [...row.children].every(view => {
        const image = view.querySelector('img').getBoundingClientRect()
        const ring = view.querySelector('.guide-spot').getBoundingClientRect()
        return (
          Math.abs((ring.x + ring.width / 2 - image.x) / image.width - 0.91) < 0.02 &&
          Math.abs((ring.y + ring.height / 2 - image.y) / image.height - 0.89) < 0.02
        )
      })
    }),
  )
  expect(aligned).toBe(true)
  expect(requests).toEqual([])
})

for (const selected of [[1], [3, 1]])
  test(
    'a phone guide includes only ' + selected.length + ' review step(s) in lesson order',
    async ({ page, browserName }) => {
      await page.goto(offline + '#en/photo')
      for (let i = 0; i < 4; i++)
        await page.locator('.practice[data-step="' + i + '"] .screen').press('Enter')
      await page.locator('.choose-steps').click()
      for (const i of selected) await page.locator('.pick-step').nth(i).click()
      await page.locator('.picker-actions .soft').click()
      await expect(page.getByTestId('guide-open')).toBeDisabled()
      await page.locator('.consent input').check()
      await page.setViewportSize({ width: 320, height: 615 })
      await page.getByTestId('guide-open').click()
      await expect(page.locator('#guide-title')).toHaveText('Send a photo · Review')
      await expect(page.locator('.guide-list strong')).toHaveText(
        ['Tap Album.', 'Tap Send at the top right.'].slice(0, selected.length),
      )
      expect(
        await page.locator('.guide-preview').evaluate(el => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true)
      await checkPaper(page, browserName, selected.length)
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(page.locator('.finish')).toBeVisible()
    },
  )
