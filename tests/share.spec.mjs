import { expect, test } from '@playwright/test'

test('public previews use one static cover and never request it during practice', async ({ page }) => {
  const requests = []
  page.on('request', r => requests.push(r.url()))
  await page.goto('/?private=test#zh/photo')
  await expect(page.locator('.practice-label')).toBeVisible()
  const cover = 'https://a842869143-source.github.io/tap-postcard/share.jpg'
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', cover)
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', cover)
  expect(requests.some(url => url.includes('share.jpg'))).toBe(false)
  const image = await page.request.get('/share.jpg')
  expect(image.headers()['content-type']).toBe('image/jpeg')
  expect((await image.body()).length).toBeLessThan(1_000_000)
})

// Intercept the Web Share and clipboard interfaces inside an isolated test page.
// No OS share panel, contacts, real clipboard or delivery service are involved.
test('share sample as URL and personal card as reviewed picture only', async ({ page }) => {
  await page.addInitScript(() => {
    window.items = []
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async data => {
        window.items.push(
          data.files ? { keys: Object.keys(data), files: data.files.map(file => file.type) } : data,
        )
      },
    })
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true })
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async text => window.items.push(text) },
    })
  })
  await page.goto('/?private=test#zh')
  await page.locator('.call .tile-share').click()
  await page.getByRole('button', { name: '分享链接' }).click()
  await page.getByRole('button', { name: '改成自己的练习图' }).click()
  await page.locator('.steps-bar input').fill('私人练习')
  await page.locator('.edit-form textarea').fill('<b>这是纯文字</b>')
  await page.locator('.editor-actions .primary').click()
  await page.locator('.card-preview img').waitFor()
  await expect(page.getByRole('button', { name: '分享练习图' })).toBeDisabled()
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: '分享练习图' }).click()
  await page.getByRole('button', { name: '复制打开方法' }).click()
  const items = await page.evaluate(() => window.items)
  expect(items).toHaveLength(3)
  expect(items[0].url).toBe('https://a842869143-source.github.io/tap-postcard/#zh/call')
  expect(items[1]).toEqual({ keys: ['files'], files: ['image/png'] })
  expect(items[2]).toContain('/#zh/open')
  expect(JSON.stringify(items)).not.toMatch(/私人练习|纯文字|private=test/)
  await page.keyboard.press('Escape')
  await page.locator('.editor-actions .soft').click()
  await expect(page.locator('.instruction h1')).toHaveText('<b>这是纯文字</b>')
  await expect(page.locator('.instruction b')).toHaveCount(0)
  await page.getByRole('button', { name: '问家人' }).click()
  await expect(page.locator('dialog textarea')).not.toHaveValue(/纯文字/)
})

test('sample lets a recipient try the actual image reader with no files', async ({ page }) => {
  await page.goto('/#en/open')
  await page.getByRole('button', { name: 'No picture? Try a sample card' }).click()
  await expect(page.locator('.instruction h1')).toContainText('message box')
  await expect(page.locator('.count')).toContainText('1 / 4')
})
