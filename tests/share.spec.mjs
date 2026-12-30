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
  await expect(page.locator('dialog textarea')).not.toHaveValue(/纯文字|私人练习|https?:|\/watch\//)
})

test('sample lets a recipient try the actual image reader with no files', async ({ page }) => {
  await page.goto('/#en/open')
  await page.getByRole('button', { name: 'No picture? Try a sample card' }).click()
  await expect(page.locator('.instruction h1')).toContainText('message box')
  await expect(page.locator('.count')).toContainText('1 / 4')
})

test('ask for help with an exact, paused step without giving practice credit', async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    window.copies = []
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async text => window.copies.push(text) },
    })
  })
  await page.goto('/?name=omit#zh/bus')
  for (let i = 0; i < 2; i++)
    await page.locator('.practice[data-step="' + i + '"] .screen').press('Enter')
  await expect(page.locator('.practice')).toHaveAttribute('data-step', '2')
  await page.getByRole('button', { name: '问家人' }).click()
  expect(await page.evaluate(() => window.copies)).toHaveLength(0)
  await page.getByRole('button', { name: '复制这句话' }).click()
  const [message] = await page.evaluate(() => window.copies)
  expect(message).toContain('第 3 步')
  expect(message).not.toMatch(/omit|name=|file:/)
  const link = new URL(message.split('\n').at(-1))
  expect(link.href).toBe('https://a842869143-source.github.io/tap-postcard/#zh/bus/watch/3')
  const receiver = await context.newPage()
  await receiver.emulateMedia({ reducedMotion: 'no-preference' })
  await receiver.goto('/' + link.hash)
  await expect(receiver.locator('.walk')).toHaveAttribute('data-step', '2')
  await expect(receiver.locator('.walk')).not.toHaveClass(/is-playing/)
  await expect(receiver.locator('.walk h1')).toContainText('开往公园')
  await expect(receiver.locator('.try-now')).toHaveText('从第 1 步开始练')
  await receiver.locator('.try-now').click()
  await expect(receiver.locator('.practice')).toHaveAttribute('data-step', '0')
  await receiver.locator('.back').click()
  await expect(receiver.locator('.seal,.group-count,[data-resume]')).toHaveCount(0)
  await receiver.close()
})

test('malformed chapter links start at the beginning and valid links also work in the same tab', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#en/camera/watch/3')
  await expect(page.locator('.walk')).toHaveAttribute('data-step', '2')
  await expect(page.locator('.try-now')).toHaveText('Practice from step 1')
  await page.goto('/#en/camera/watch/2')
  await expect(page.locator('.walk')).toHaveAttribute('data-step', '1')
  for (const bad of ['0', '4', '-1', '02', '2/x', 'untrusted']) {
    await page.goto('/#en/camera/watch/' + bad)
    await expect(page.locator('.walk')).toHaveAttribute('data-step', '0')
  }
})
