import { test, expect } from '@playwright/test'

const button = (page, name) => page.getByRole('button', { name, exact: true })
const tabs = page => page.locator('.step-tabs button:not(.add-step)')
async function sample(page, lang) {
  await page.goto('/#' + lang + '/create')
  await page.locator('.start-card .soft').click()
  await expect(tabs(page)).toHaveCount(4)
}
async function cover(page) {
  await page.locator('.mode button').last().click()
  const paint = page.locator('.paint')
  await paint.click({ position: { x: 12, y: 12 } })
  await paint.click({ position: { x: 82, y: 88 } })
  await expect(paint.locator('.mask')).toHaveCount(1)
}

test('text groups, keyboard taps, native typing guards and draft boundaries', async ({ page }) => {
  await sample(page, 'en')
  const title = page.locator('.steps-bar input')
  const hint = page.locator('.edit-form textarea')
  const paint = page.locator('.paint')
  const oldTitle = await title.inputValue()
  const oldHint = await hint.inputValue()
  const oldTap = await paint.locator('.ring').getAttribute('style')
  const undo = button(page, 'Undo')
  const redo = button(page, 'Redo')
  await expect(undo).toBeDisabled()
  await title.fill('My card')
  await hint.fill('')
  await hint.pressSequentially('First tap')
  const ignored = (target, composing) =>
    target.evaluate(
      (el, isComposing) =>
        el.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: 'z',
            ctrlKey: true,
            bubbles: true,
            cancelable: true,
            isComposing,
          }),
        ),
      composing,
    )
  expect(await ignored(hint, false)).toBe(true)
  expect(await ignored(title, false)).toBe(true)
  expect(await ignored(paint, true)).toBe(true)
  await paint.focus()
  await page.keyboard.press('Control+z')
  await expect(hint).toHaveValue(oldHint)
  await expect(title).toHaveValue('My card')
  await page.keyboard.press('Control+z')
  await expect(title).toHaveValue(oldTitle)
  await page.keyboard.press('Control+y')
  await page.keyboard.press('Control+Shift+z')
  await expect(hint).toHaveValue('First tap')
  await paint.press('ArrowDown')
  await paint.press('Shift+ArrowRight')
  await paint.press('Enter')
  await expect(paint.locator('.ring')).not.toHaveAttribute('style', oldTap)
  await undo.click()
  await expect(paint.locator('.ring')).toHaveAttribute('style', oldTap)
  await hint.fill('')
  await expect(redo).toBeDisabled()
  await expect(page.locator('.ready-count')).toHaveText('3/4 ready')
  await expect(tabs(page).first()).toHaveAccessibleName(/needs an instruction/)
  await undo.click()
  await page.locator('.editor-actions .primary').click()
  await expect(page.locator('dialog')).toBeVisible()
  await page.keyboard.press('Control+z')
  await page.keyboard.press('Escape')
  await expect(title).toHaveValue('My card')
  await page.locator('.editor-actions .soft').click()
  await expect(page.locator('.practice')).toBeVisible()
  await page.locator('.back').click()
  await expect(undo).toBeDisabled()
  await expect(redo).toBeDisabled()
  await expect(hint).toHaveValue('First tap')
  await title.fill('Private title')
  page.once('dialog', d => d.accept())
  await button(page, 'Clear').click()
  await page.keyboard.press('Control+z')
  await expect(page.locator('.start-card')).toBeVisible()
  await page.locator('.start-card .soft').click()
  await expect(title).toHaveValue(oldTitle)
  await expect(undo).toBeDisabled()
  await expect(redo).toBeDisabled()
})

test('duplicate, reorder, remove and batch covers keep the intended step selected', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await sample(page, 'zh')
  const undo = button(page, '撤销')
  const redo = button(page, '重做')
  const masks = page.locator('.paint .mask')
  const copy = button(page, '复制这一步')
  const spread = page.locator('.spread-covers')
  await cover(page)
  const mask = await masks.getAttribute('style')
  const tap = await page.locator('.paint .ring').getAttribute('style')
  const hint = await page.locator('.edit-form textarea').inputValue()
  await copy.click()
  await expect(tabs(page)).toHaveCount(5)
  await expect(copy).toBeDisabled()
  await expect(tabs(page).nth(1)).toHaveAttribute('aria-current', 'step')
  await expect(masks).toHaveAttribute('style', mask)
  await expect(page.locator('.paint .ring')).toHaveAttribute('style', tap)
  await expect(page.locator('.edit-form textarea')).toHaveValue(hint)
  await button(page, '撤销遮挡').click()
  await expect(masks).toHaveCount(0)
  await tabs(page).first().click()
  await expect(masks).toHaveCount(1)
  await undo.click()
  await expect(tabs(page).nth(1)).toHaveAttribute('aria-current', 'step')
  await expect(masks).toHaveCount(1)
  let message
  page.once('dialog', async d => {
    message = d.message()
    await d.dismiss()
  })
  await spread.click()
  expect(message).toContain('第 3、4、5 步')
  await expect(spread).toBeVisible()
  page.once('dialog', d => d.accept())
  await spread.click()
  await expect(spread).toHaveCount(0)
  await expect(page.locator('.edit-feedback')).toContainText('逐步检查')
  for (const i of [2, 3, 4]) {
    await tabs(page).nth(i).click()
    await expect(masks).toHaveCount(1)
  }
  await undo.click()
  await expect(tabs(page).nth(1)).toHaveAttribute('aria-current', 'step')
  await tabs(page).last().click()
  await expect(masks).toHaveCount(0)
  await redo.click()
  await button(page, '后移这一步').click()
  await expect(tabs(page).nth(2)).toHaveAttribute('aria-current', 'step')
  page.once('dialog', d => d.accept())
  await button(page, '移除这一步').click()
  await expect(tabs(page)).toHaveCount(4)
  await undo.click()
  await expect(tabs(page).nth(2)).toHaveAttribute('aria-current', 'step')
  await undo.click()
  await expect(tabs(page).nth(1)).toHaveAttribute('aria-current', 'step')
  await expect(masks).toHaveCount(1)
  const inside = await masks.evaluate(el => ({
    x: (parseFloat(el.style.left) + parseFloat(el.style.width) / 2) / 100,
    y: (parseFloat(el.style.top) + parseFloat(el.style.height) / 2) / 100,
  }))
  await page.locator('.editor-actions .soft').click()
  for (let i = 0; i < 5; i++) {
    const screen = page.locator('.practice[data-step="' + i + '"] .screen')
    const pixel = await screen.locator('img').evaluate(async (img, p) => {
      await img.decode()
      const c = document.createElement('canvas')
      const ctx = c.getContext('2d')
      ctx.drawImage(
        img,
        Math.floor(img.naturalWidth * p.x),
        Math.floor(img.naturalHeight * p.y),
        1,
        1,
        0,
        0,
        1,
        1,
      )
      return Array.from(ctx.getImageData(0, 0, 1, 1).data)
    }, inside)
    expect(pixel).toEqual([24, 39, 75, 255])
    if (i !== 4) await screen.press('Enter')
  }
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0])
})

test('an unfinished cover blocks review and an empty card cannot recover a previous draft', async ({
  page,
}) => {
  await page.goto('/#en/create')
  const fixture = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 320
    c.height = 640
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#ff0000'
    ctx.fillRect(0, 0, 320, 640)
    return c.toDataURL().split(',')[1]
  })
  const picture = { name: 'fixture.png', mimeType: 'image/png', buffer: Buffer.from(fixture, 'base64') }
  const input = page.locator('input[type=file]')
  await input.setInputFiles(picture)
  await page.locator('.steps-bar input').fill('Private')
  await page.locator('.edit-form textarea').fill('Tap')
  await page.locator('.paint').click()
  await page.locator('.mode button').last().click()
  await page.locator('.paint').click({ position: { x: 20, y: 20 } })
  await page.locator('.editor-actions .primary').click()
  await expect(page.getByRole('alert')).toContainText('Finish the cover')
  await expect(page.locator('dialog')).toHaveCount(0)
  await button(page, 'Undo').click()
  await expect(page.locator('.paint .ring')).toHaveCount(1)
  await cover(page)
  await page.locator('.mode button').first().click()
  await page.locator('.paint').click({ position: { x: 40, y: 40 } })
  await expect(page.locator('.ready-count')).toHaveText('Check 1 step')
  await expect(tabs(page).first()).toHaveAccessibleName(/tap covered/)
  await button(page, 'Undo').click()
  await expect(page.locator('.ready-count')).toHaveText('1/1 ready')
  const choose = page.waitForEvent('filechooser')
  await button(page, 'Replace').click()
  await (await choose).setFiles(picture)
  await expect(page.locator('.paint .mask, .paint .ring')).toHaveCount(0)
  await button(page, 'Undo').click()
  await expect(page.locator('.paint .mask, .paint .ring')).toHaveCount(2)
  page.once('dialog', d => d.accept())
  await button(page, 'Remove step').click()
  await expect(page.locator('.empty-history')).toBeVisible()
  await button(page, 'Undo').click()
  await expect(page.locator('.paint .mask, .paint .ring')).toHaveCount(2)
  await button(page, 'Redo').click()
  await input.setInputFiles(picture)
  await expect(page.locator('.steps-bar input')).toHaveValue('')
  await button(page, 'Undo').click()
  await expect(button(page, 'Undo')).toBeDisabled()
  page.once('dialog', d => d.accept())
  await button(page, 'Clear history').click()
  await page.keyboard.press('Control+Shift+z')
  await expect(page.locator('.empty-history,.paint')).toHaveCount(0)
})

test('blur cancels an unconfirmed point, and a private guide returns focus to its trigger', async ({
  page,
}) => {
  await sample(page, 'en')
  const paint = page.locator('.paint')
  const ring = paint.locator('.ring')
  const saved = await ring.getAttribute('style')
  await paint.press('ArrowLeft')
  await expect(ring).not.toHaveAttribute('style', saved)
  await page.keyboard.press('Tab')
  await expect(ring).toHaveAttribute('style', saved)
  await paint.press('Enter')
  await expect(ring).toHaveAttribute('style', saved)
  const open = page.locator('.editor-actions .primary')
  await open.press('Enter')
  await page.locator('.consent input').check()
  await page.getByTestId('guide-open').click()
  await expect(page.getByTestId('guide-paper')).toBeVisible()
  await expect(page.locator('dialog .qr, dialog a[href]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
})
