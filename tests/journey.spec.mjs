import { test, expect } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'

const press = async (page, x, y, touch = false) => {
  const target = page.locator('.screen')
  const box = await target.boundingBox()
  if (!box) throw new Error('Missing practice surface')
  const left = box.x + box.width * x,
    top = box.y + box.height * y
  if (touch) await page.touchscreen.tap(left, top)
  else await page.mouse.click(left, top)
}

const sequence = {
  photo: [
    [330, 576],
    [66, 488],
    [182, 201],
    [315, 62],
  ],
  call: [
    [330, 576],
    [294, 488],
    [180, 410],
  ],
  type: [
    [127, 300],
    [117, 228],
    [291, 421],
    [315, 62],
  ],
  alarm: [
    [316, 60],
    [180, 341],
    [315, 62],
  ],
}
async function completeStep(page, [x, y], touch = false) {
  const step = await page.locator('.instruction h1').innerText()
  await press(page, x / 360, y / 622, touch)
  await expect(page.locator('.screen.success')).toBeVisible()
  await expect(page.locator('main h1')).not.toHaveText(step)
}

test.describe('mobile taps', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  })
  for (const [id, points] of Object.entries(sequence)) {
    test('practice ' + id + ' using only taps, then hide cues', async ({ page }) => {
      await page.goto('/#zh/' + id)
      await expect(page.locator('.practice-label')).toBeVisible()
      for (const [i, point] of points.entries()) {
        await expect(page.locator('.count')).toContainText(i + 1 + ' / ' + points.length)
        await expect(page.locator('.screen')).toBeInViewport({ ratio: 0.98 })
        await completeStep(page, point, true)
      }
      await expect(page.locator('.finish h1')).toHaveText('这一遍练完了！')
      await page.getByRole('button', { name: '关掉提示，自己找' }).tap()
      await expect(page.locator('.ring')).toHaveCount(0)
      await press(page, 0.4, 0.6, true)
      await expect(page.locator('.feedback')).toContainText('没关系')
      await expect(page.locator('.ring')).toHaveCount(0)
      await press(page, 0.4, 0.6, true)
      await expect(page.locator('.ring')).toHaveCount(1)
    })
  }
  test('mark one missed step for private retry and ask without a screenshot', async ({ page }) => {
    await page.goto('/#zh/call')
    await page.getByRole('button', { name: '问家人' }).tap()
    await expect(page.locator('dialog textarea')).toHaveValue(/第 1 步/)
    await page.locator('.dialog-head button').tap()
    await page.getByRole('button', { name: '放大看' }).tap()
    await expect(page.locator('.lens img')).toBeVisible()
    await page.getByRole('button', { name: '帮我点这一步' }).tap()
    await expect(page.locator('.count')).toContainText('2 / 3')
    for (const point of sequence.call.slice(1)) await completeStep(page, point, true)
    await page.getByRole('button', { name: '只练刚才卡住的 1 步' }).tap()
    await expect(page.locator('.count')).toContainText('1 / 1')
    await expect(page.locator('.screen .ring')).toHaveCount(0)
    await completeStep(page, sequence.call[0], true)
    await expect(page.locator('.finish h1')).toBeVisible()
  })
})

test('QR deep link, keyboard journey, read-aloud has no remote fallback', async ({ page }) => {
  await page.addInitScript(() => {
    window.voiceCalls = 0
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => [{ localService: false, lang: 'zh-CN' }],
        speak: () => window.voiceCalls++,
        cancel: () => {},
      },
    })
  })
  await page.goto('/#zh/alarm')
  await page.locator('.speak').click()
  await expect(page.locator('.speech-note')).toContainText('本机语音')
  expect(await page.evaluate(() => window.voiceCalls)).toBe(0)
  for (const point of sequence.alarm) {
    void point
    await page.locator('.screen').press('Enter')
    await expect(page.locator('.screen.success')).toHaveCount(0)
  }
  await expect(page.locator('.finish h1')).toBeVisible()
  await page.locator('.finish button').first().click()
  await page.locator('.back').click()
  await expect(page.locator('.hello')).toBeVisible()
})

test('single file runs without a server and has no external assets', async ({ page, context }) => {
  const requests = []
  page.on('request', r => {
    if (/^https?:/.test(r.url())) requests.push(r.url())
  })
  await context.setOffline(true)
  await page.goto(pathToFileURL(resolve('dist/TapPostcard.html')).href + '#en/photo')
  await expect(page.locator('h1')).toContainText('message box')
  await completeStep(page, sequence.photo[0])
  await page.locator('.tools .blue').click()
  await expect(page.locator('.card-preview img')).toBeVisible()
  await expect(page.locator('a[download]')).toHaveAttribute('download', 'TapPostcard-photo.png')
  expect(requests).toEqual([])
})

test('offline app shell serves a fresh navigation without caching user data', async ({
  page,
  context,
}) => {
  await page.goto('/#zh')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)
  await page.reload()
  await page.locator('.hero-actions button').first().click()
  await completeStep(page, sequence.photo[0])
  const urls = await page.evaluate(async () =>
    Promise.all(
      (await caches.keys()).map(async k =>
        (await (await caches.open(k)).keys()).map(r => new URL(r.url).pathname),
      ),
    ),
  )
  expect(urls.flat().sort()).toEqual([
    '/app-192.png',
    '/app-512.png',
    '/app-maskable.png',
    '/icon.svg',
    '/index.html',
    '/manifest.webmanifest',
  ])
})

test('corrupt/non-card image remains local, with actionable fallback', async ({ page }) => {
  await page.goto('/#en/open')
  await page.locator('input[type=file]').setInputFiles({
    name: 'phony.png',
    mimeType: 'image/png',
    buffer: Buffer.from('<svg onload="throw 1"/>'),
  })
  await expect(page.getByRole('alert')).toContainText('original')
  await expect(page.locator('.screen')).toHaveCount(0)
})

test('edit, redact, review, download, re-open, retry, remix, no upload', async ({
  page,
  context,
}, testInfo) => {
  await page.goto('/#zh/create')
  const sample = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 392
    c.height = 804
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#f4fcff'
    ctx.fillRect(0, 0, 392, 804)
    ctx.fillStyle = '#ff0000'
    ctx.fillRect(60, 35, 220, 160)
    ctx.fillStyle = '#008860'
    ctx.fillRect(78, 630, 251, 90)
    ctx.font = 'bold 27px sans-serif'
    ctx.fillStyle = 'white'
    ctx.fillText('TEST', 169, 680)
    return c.toDataURL().split(',')[1]
  })
  const attempted = []
  page.on('request', r => {
    if (/^https?:/.test(r.url()) && new URL(r.url()).hostname === '127.0.0.1')
      attempted.push([r.method(), r.url()])
  })
  await page.locator('input[type=file]').setInputFiles({
    name: 'private_original.png',
    mimeType: 'image/png',
    buffer: Buffer.from(sample, 'base64'),
  })
  await page.locator('.editor-actions button').last().click()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.locator('.steps-bar input').fill('本机制作 💌')
  await page.locator('.edit-form textarea').fill('请点下方绿色按钮')
  const b = await page.locator('.paint').boundingBox()
  const spot = (x, y) => [b.x + x * b.width, b.y + y * b.height]
  await page.mouse.click(...spot(0.51, 0.84))
  await page.locator('.mode button').last().click()
  await page.mouse.click(...spot(0.05, 0.025))
  await page.mouse.click(...spot(0.88, 0.29))
  await expect(page.locator('.mask')).toHaveCount(1)
  await page.getByRole('button', { name: '撤销遮挡' }).click()
  await expect(page.locator('.mask')).toHaveCount(0)
  await page.mouse.move(...spot(0.05, 0.025))
  await page.mouse.down()
  await page.mouse.move(...spot(0.88, 0.29), { steps: 5 })
  await page.mouse.up()
  await expect(page.locator('.mask')).toHaveCount(1)
  await page.getByRole('button', { name: '试练' }).click()
  await expect(page.locator('.instruction h1')).toHaveText('请点下方绿色按钮')
  await page.locator('.back').click()
  await page.locator('.editor-actions button').last().click()
  await expect(page.locator('.card-preview img')).toBeVisible()
  await expect(page.locator('a[download]')).toHaveCount(0)
  await page.getByRole('checkbox').check()
  const promise = page.waitForEvent('download')
  await page.locator('a[download]').click()
  const file = await promise
  const path = testInfo.outputPath('received.png')
  await file.saveAs(path)
  expect(file.suggestedFilename()).toBe('TapPostcard-practice.png')
  expect((await readFile(path)).includes('private_original')).toBe(false)
  expect(page.url()).not.toContain('本机')
  expect(attempted).toEqual([])
  expect(
    await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]),
  ).toEqual([])
  const recipient = await context.newPage()
  await recipient.goto('/#zh/open')
  await recipient.locator('input[type=file]').setInputFiles(path)
  await expect(recipient.locator('.practice-label')).toContainText('本机制作 💌')
  const pixel = await recipient.locator('.screen img').evaluate(img => {
    const c = document.createElement('canvas')
    c.width = img.naturalWidth
    c.height = img.naturalHeight
    const ctx = c.getContext('2d')
    ctx.drawImage(img, 0, 0)
    return Array.from(ctx.getImageData(c.width * 0.3, c.height * 0.14, 1, 1).data)
  })
  expect(pixel).toEqual([24, 39, 75, 255])
  await press(recipient, 0.5, 0.84)
  await expect(recipient.locator('.finish')).toBeVisible()
  await recipient.getByRole('button', { name: '用这份练习改一张' }).click()
  await expect(recipient.locator('.edit-form textarea')).toHaveValue('请点下方绿色按钮')
  await expect(recipient.getByRole('button', { name: '撤销遮挡' })).toBeDisabled()
})

test('launcher PNGs and every shortcut are available from the offline shell', async ({
  page,
  context,
}) => {
  await page.goto('/#zh')
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)
  const spec = await page.evaluate(async () => {
    // CacheStorage avoids connecting to a server. The page CSP deliberately
    // does not allow arbitrary fetch even for an installed copy.
    const manifest = await (await caches.match(new URL('./manifest.webmanifest', location.href))).json()
    const pngs = []
    for (const icon of manifest.icons.filter(i => i.type === 'image/png')) {
      const image = new Image()
      image.src = icon.src
      await image.decode()
      pngs.push([image.naturalWidth, image.naturalHeight, icon.purpose])
    }
    return { pngs, targets: manifest.shortcuts.map(s => s.url) }
  })
  expect(spec.pngs).toEqual([
    [192, 192, 'any'],
    [512, 512, 'any'],
    [512, 512, 'maskable'],
  ])
  expect(spec.targets).toEqual(['./#zh/open', './#zh/outing', './#zh/create', './#zh/gestures'])
  for (const [i, selector] of ['.reader', '.hello.outing', '.creator', '.gesture-panel'].entries()) {
    await page.goto('/' + spec.targets[i].slice(2))
    await page.reload()
    await expect(page.locator(selector)).toBeVisible()
  }
})

test('help distinguishes the standalone file, a cached site and a missing offline shell', async ({
  page,
  context,
}) => {
  await page.goto('/#zh')
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await page.locator('.preferences .round').click()
  await expect(page.locator('.offline-info')).toHaveAttribute('data-offline', 'ready')
  await expect(page.locator('.offline-info small')).toHaveText(/^v\d+\.\d+\.\d+$/)
  await page.keyboard.press('Escape')
  // This browser context is disposable. Remove one public test response.
  await page.evaluate(async () => {
    const name = (await caches.keys()).find(k => k.startsWith('tappostcard:'))
    await (await caches.open(name)).delete('./index.html')
  })
  await page.locator('.preferences .round').click()
  await expect(page.locator('.offline-info')).toHaveAttribute('data-offline', 'unknown')
  await context.setOffline(true)
  const { pathToFileURL } = await import('node:url')
  const { resolve } = await import('node:path')
  await page.goto(pathToFileURL(resolve('dist/TapPostcard.html')).href + '#en')
  await page.locator('.preferences .round').click()
  await expect(page.locator('.offline-info')).toHaveAttribute('data-offline', 'file')
  await expect(page.locator('.offline-info a')).toHaveCount(0)
})

test('an immediate deep link during startup reaches the requested lesson and still goes back', async ({
  page,
}) => {
  await page.addInitScript(() => {
    document.addEventListener(
      'DOMContentLoaded',
      () => {
        if (location.hash !== '#zh') return
        // Some browsers replace an entry navigated before load. Keep one
        // explicit home entry for the back-navigation assertion.
        history.pushState(null, '', '#zh')
        location.hash = 'zh/safety'
      },
      { once: true },
    )
  })
  await page.goto(pathToFileURL(resolve('dist/TapPostcard.html')).href + '#zh')
  await expect(page.locator('.safety-exercise')).toBeVisible()
  await page.goBack()
  await expect(page.locator('.hello')).toBeVisible()
})
