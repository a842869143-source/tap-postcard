import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

// Supply only synthetic paste-event data. Never touch the system clipboard.
function paste(page, target = '.creator', withText = false) {
  return page.locator(target).evaluate(async (el, text) => {
    const canvas = document.createElement('canvas')
    canvas.width = 400
    canvas.height = 800
    const c = canvas.getContext('2d')
    c.fillStyle = '#fff'
    c.fillRect(0, 0, 400, 800)
    c.fillStyle = '#ff00ff'
    c.fillRect(0, 0, 400, 70) // Must be cropped out.
    c.fillRect(14, 222, 110, 62) // Needs a cover across the left crop edge.
    c.fillStyle = '#1a8952'
    c.fillRect(215, 408, 90, 80)
    const blob = await new Promise(done => canvas.toBlob(done))
    const data = new DataTransfer()
    data.items.add(new File([blob], 'private.png', { type: blob.type }))
    if (text) data.setData('text/plain', 'Caption')
    return el.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
    )
  }, withText)
}

async function spot(el, x, y, touch = false) {
  await el.scrollIntoViewIfNeeded()
  const { width, height } = await el.boundingBox()
  const position = { x: width * x, y: height * y }
  if (touch) await el.tap({ position })
  else await el.click({ position })
}

test('paste, drag a reverse crop, download and play the redacted PNG in another tab', async ({
  page,
  context,
}, testInfo) => {
  await page.goto('/#en/create')
  await expect(page.locator('.paste-help kbd')).toContainText('Ctrl')
  expect(await paste(page)).toBe(false)
  await expect(page.locator('.edit-feedback')).toContainText('Pasted 1 screenshot')
  expect(await paste(page, '.steps-bar input', true)).toBe(true)
  await page.locator('.steps-bar input').fill('Our picture')
  await page.locator('.edit-form textarea').fill('Tap green')
  const paint = page.locator('.paint')
  await spot(paint, 0.65, 0.56)
  await page.getByRole('button', { name: 'Cover details' }).click()
  await spot(paint, 0.02, 0.25)
  await expect(page.locator('.crop-open')).toBeDisabled()
  await spot(paint, 0.42, 0.4)
  await spot(paint, 0.55, 0.02)
  await spot(paint, 0.8, 0.08)
  await expect(paint.locator('.mask')).toHaveCount(2)
  await page.locator('.crop-open').click()
  expect(await paste(page, '.crop-stage')).toBe(true)
  const stage = page.locator('.crop-stage')
  await stage.scrollIntoViewIfNeeded()
  const b = await stage.boundingBox()
  await page.mouse.move(b.x + 0.9 * b.width, b.y + 0.8 * b.height)
  await page.mouse.down()
  await page.mouse.move(b.x + 0.1 * b.width, b.y + 0.2 * b.height, { steps: 8 })
  await page.mouse.up()
  await page.locator('.crop-apply').click()
  await expect(page.locator('dialog')).toHaveCount(0)
  await expect(paint.locator('.mask')).toHaveCount(1)
  await expect(page.locator('.ready-count')).toHaveText('1/1 ready')
  await page.locator('.editor-actions .primary').click()
  await page.locator('.consent input').check()
  const download = page.waitForEvent('download')
  await page.locator('dialog a[download]').click()
  const file = testInfo.outputPath('cropped.png')
  await (await download).saveAs(file)
  // Search the whole exported PNG, including the independently printed close-up.
  const leaked = await page.evaluate(
    async data => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + data
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      for (let i = 0; i < pixels.length; i += 4)
        if (pixels[i] > 210 && pixels[i + 1] < 50 && pixels[i + 2] > 210) return true
      return false
    },
    await readFile(file, 'base64'),
  )
  expect(leaked).toBe(false)
  const other = await context.newPage()
  await other.goto('/#en/open')
  await other.locator('input[type=file]').setInputFiles(file)
  await expect(other.locator('.instruction h1')).toHaveText('Tap green')
  const pixels = await other.locator('.screen img').evaluate(async img => {
    await img.decode()
    const canvas = document.createElement('canvas')
    const w = (canvas.width = img.naturalWidth)
    const h = (canvas.height = img.naturalHeight)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0)
    const rgb = (x, y) => Array.from(ctx.getImageData(w * x, h * y, 1, 1).data)
    return { ratio: w / h, cover: rgb(0.08, 0.2), target: rgb(0.6875, 0.6) }
  })
  expect(Math.abs(pixels.ratio - 2 / 3)).toBeLessThan(0.02)
  expect(pixels.cover).toEqual([24, 39, 75, 255])
  expect(pixels.target).toEqual([26, 137, 82, 255])
  const [x, y] = await other
    .locator('.screen .ring')
    .evaluate(el => [el.style.left, el.style.top].map(v => parseFloat(v) / 100))
  expect(Math.abs(x - 0.6875)).toBeLessThan(0.015)
  expect(Math.abs(y - 0.6)).toBeLessThan(0.015)
  await spot(other.locator('.screen'), x, y)
  await expect(other.locator('.finish')).toBeVisible()
})

test('keyboard corners, one-pixel adjustments, Escape, reset and undo operate independently', async ({
  page,
}) => {
  await page.goto('/#en/create')
  await paste(page)
  const open = page.locator('.crop-open')
  const stage = page.locator('.crop-stage')
  const size = page.locator('.crop-size strong')
  await open.press('Enter')
  await stage.press('Enter')
  await stage.press('ArrowRight')
  await stage.press('ArrowDown')
  await stage.press('Enter')
  await expect(page.locator('.crop-apply')).toBeDisabled()
  await expect(page.locator('#crop-status')).toContainText('64')
  await page.locator('.crop-reset').press('Enter')
  await stage.press('Enter')
  for (let i = 0; i < 8; i++) await stage.press('ArrowRight')
  for (let i = 0; i < 6; i++) await stage.press('ArrowDown')
  await stage.press('Shift+ArrowRight')
  await stage.press('Enter')
  await expect(size).toHaveText('81 × 120 px')
  await stage.press('Control+z')
  await expect(size).toHaveText('81 × 120 px')
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  await open.press('Enter')
  await expect(size).toHaveText('400 × 800 px')
  await page.locator('.crop-fine summary').press('Enter')
  await page.locator('.crop-fine input').first().press('ArrowRight')
  await expect(size).toHaveText('400 × 799 px')
  await page.locator('.crop-apply').press('Enter')
  const original = page.locator('.paint img')
  await expect(original).toHaveAttribute('height', '799')
  await page.locator('.paint').press('Control+z')
  await expect(original).toHaveAttribute('height', '800')
  await page.locator('.paint').press('Control+Shift+z')
  await expect(original).toHaveAttribute('height', '799')
})

test.describe('phone crop', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
  test('tap opposite corners, cancel or remove a tap, then undo from another step', async ({ page }) => {
    await page.goto('/#zh/create')
    await paste(page)
    await page.locator('.steps-bar input').fill('练习')
    await page.locator('.edit-form textarea').fill('点绿色')
    const paint = page.locator('.paint')
    await spot(paint, 0.65, 0.56, true)
    await page.locator('.duplicate-step').tap()
    const select = async () => {
      await page.locator('.crop-open').tap()
      const stage = page.locator('.crop-stage')
      await spot(stage, 0.09, 0.2, true)
      await expect(page.locator('.crop-apply')).toBeDisabled()
      await spot(stage, 0.42, 0.78, true)
      await expect(page.locator('#crop-status')).toContainText('重新标位置')
    }
    await select()
    await page.locator('.crop-actions .outline').tap()
    await expect(paint.locator('.ring')).toHaveCount(1)
    await select()
    await page.locator('.crop-apply').tap()
    await expect(paint.locator('.ring')).toHaveCount(0)
    await expect(page.locator('.edit-feedback')).toContainText('重新标位置')
    await page.locator('.editor-actions .primary').tap()
    await expect(page.getByRole('alert')).toContainText('待标位置')
    await expect(page.locator('dialog')).toHaveCount(0)
    const tabs = page.locator('.step-tabs button:not(.add-step)')
    await tabs.first().tap()
    await expect(paint.locator('img')).toHaveAttribute('width', '400')
    await page.getByRole('button', { name: '撤销', exact: true }).tap()
    await expect(tabs.nth(1)).toHaveAttribute('aria-current', 'step')
    await expect(paint.locator('.ring')).toHaveCount(1)
    await page.getByRole('button', { name: '重做', exact: true }).tap()
    await expect(paint.locator('.ring')).toHaveCount(0)
    await spot(paint, 0.5, 0.5, true)
    await expect(page.locator('.ready-count')).toContainText('2/2')
  })
})
