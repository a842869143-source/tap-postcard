import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const base = 'https://a842869143-source.github.io/tap-postcard/'
const offline = pathToFileURL(resolve('dist/TapPostcard.html')).href

async function complete(page, indices = [0, 1, 2, 3]) {
  for (const index of indices) {
    await page.locator('.practice[data-step="' + index + '"] .screen').press('Enter')
  }
  await expect(page.locator('.finish')).toBeVisible()
}

async function saveFile(page, path) {
  const download = page.waitForEvent('download')
  await page.locator('dialog a[download]').click()
  const file = await download
  await file.saveAs(path)
  return file.suggestedFilename()
}

async function fakeShare(page) {
  await page.addInitScript(() => {
    window.shares = []
    Object.defineProperties(navigator, {
      share: {
        configurable: true,
        value: async data =>
          window.shares.push(
            data.files
              ? {
                  keys: Object.keys(data),
                  name: data.files[0].name,
                  mime: data.files[0].type,
                }
              : data.url,
          ),
      },
      canShare: { configurable: true, value: () => true },
      clipboard: { configurable: true, value: { writeText: async value => window.shares.push(value) } },
    })
  })
}

test('watch runs once, replays, pauses on blur, and never earns a practice stamp', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#zh/call/watch')
  const demo = page.locator('.walk')
  await expect(demo).toHaveClass(/is-playing/)
  await expect(demo).toHaveAttribute('data-step', '1', { timeout: 7000 })
  await expect(demo).toHaveClass(/is-ended/, { timeout: 13000 })
  await expect(demo).toHaveAttribute('data-step', '2')
  await page.locator('.play-toggle').click()
  await expect(demo).toHaveClass(/is-playing/)
  await expect(demo).toHaveAttribute('data-step', '0')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect(demo).not.toHaveClass(/is-playing/)
  await page.keyboard.press('Tab')
  await page.locator('.back').click()
  await expect(page.locator('.lesson-tile')).toHaveCount(4)
  await expect(page.locator('.seal')).toHaveCount(0)
})

test('demo controls respect reduced motion and return to the current unassisted step', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#en')
  await page.locator('.watch-entry').click()
  await expect(page).toHaveURL(/#en\/photo\/watch$/)
  await expect(page.locator('.walk')).not.toHaveClass(/is-playing/)
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.chapter').nth(1)).toHaveAttribute('aria-current', 'step')
  await page.locator('.slow').click()
  await expect(page.locator('.slow')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('.chapter').nth(3).click()
  await expect(page.locator('.walk h1')).toContainText('Send')
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('.walk')).toHaveAttribute('data-step', '2')
  await page.locator('.try-now').click()
  await expect(page).toHaveURL(/#en\/photo$/)
  await expect(page.locator('.count')).toContainText('1 / 4')
  await page.locator('.screen').press('Enter')
  await expect(page.locator('.count')).toContainText('2 / 4')
  await page.getByRole('button', { name: 'Hide circles' }).click()
  await page.locator('.see-demo').click()
  await expect(page.locator('.walk')).toHaveAttribute('data-step', '1')
  await page.locator('.next').click()
  await expect(page.locator('.try-now')).toHaveText('Resume at step 2')
  await page.keyboard.press('Escape')
  await expect(page.locator('.count')).toContainText('2 / 4')
  await expect(page.locator('.screen .ring')).toHaveCount(0)
  await expect(page.locator('.instruction h1')).toContainText('Album')
})

test('the sharing choice follows the current mode, changes QR and strips query parameters', async ({
  page,
}) => {
  await fakeShare(page)
  await page.goto('/?secret=test#zh/photo/watch')
  await page.locator('.page-head .blue').click()
  await expect(page.locator('.poster-preview img')).toBeVisible()
  await expect(page.locator('.walk')).not.toHaveClass(/is-playing/)
  const qr = page.locator('dialog .qr path')
  const first = await qr.getAttribute('d')
  await page.getByRole('button', { name: '复制演示链接' }).click()
  await page.getByRole('button', { name: '分享演示链接' }).click()
  await page.locator('.practice-link').click()
  await expect(page.locator('.card-preview img')).toBeVisible()
  await expect(page.locator('dialog .make-gif')).toHaveCount(0)
  expect(await qr.getAttribute('d')).not.toEqual(first)
  await page.getByRole('button', { name: '复制练习链接' }).click()
  await page.locator('.demo-link').click()
  await expect(qr).toHaveAttribute('d', first)
  expect(await page.evaluate(() => window.shares)).toEqual([
    base + '#zh/photo/watch',
    base + '#zh/photo/watch',
    base + '#zh/photo',
  ])
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog')).toHaveCount(0)
  await expect(page.locator('.walk')).not.toHaveClass(/is-playing/)
  await page.keyboard.press('Escape')
  await expect(page.locator('.screen')).toBeVisible()
})

test('choose nonconsecutive steps, reopen a review PNG, repeat just those steps and return to the full lesson', async ({
  page,
  context,
}, testInfo) => {
  await page.goto('/#zh/photo')
  await page.locator('.screen').click({ position: { x: 15, y: 40 } })
  await expect(page.locator('.feedback.try')).toBeVisible()
  await complete(page)
  await page.locator('.choose-steps').click()
  const choices = page.locator('.pick-step')
  await expect(choices.first().locator('input')).toBeChecked()
  await page.locator('.picker-summary button').click()
  await expect(page.locator('.pick-step.chosen')).toHaveCount(4)
  await page.locator('.picker-summary button').click()
  await expect(page.locator('.picker-actions .primary')).toBeDisabled()
  for (const n of [3, 1]) await choices.nth(n).click()
  await page.locator('.picker-actions .soft').click()
  await expect(page.locator('.card-preview img')).toBeVisible()
  await expect(page.locator('dialog .share-switch,dialog a[download]')).toHaveCount(0)
  await expect(page.locator('.make-gif')).toBeDisabled()
  await page.getByRole('checkbox').check()
  const png = testInfo.outputPath('two-steps.png')
  expect(await saveFile(page, png)).toBe('TapPostcard-practice.png')
  const second = await context.newPage()
  await second.goto('/#zh/open')
  await second.locator('input[type=file]').setInputFiles(png)
  await expect(second.locator('.instruction h1')).toContainText('相册')
  await expect(second.locator('.count')).toContainText('1 / 2')
  await expect(second.locator('.practice-title')).toContainText('复习')
  await second.locator('.screen').press('Enter')
  await expect(second.locator('.instruction h1')).toContainText('发送')
  await second.locator('.see-demo').click()
  await expect(second.locator('.chapter')).toHaveCount(2)
  await expect(second).toHaveURL(/#zh\/open$/)
  await second.close()
  await page.keyboard.press('Escape')
  await page.locator('.choose-steps').click()
  for (const n of [0, 1, 3]) await choices.nth(n).click()
  await page.locator('.picker-actions .primary').click()
  await expect(page.locator('.count')).toContainText('1 / 2')
  await expect(page.locator('.screen .ring')).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('.see-demo').click()
  await expect(page.locator('.walk')).toHaveAttribute('data-step', '1')
  await expect(page.locator('.try-now')).toHaveText('轮到我练')
  await page.locator('.try-now').click()
  await page.locator('.practice[data-step="1"] .screen').press('Enter')
  await expect(page.locator('.count')).toContainText('2 / 2')
  await page.locator('.see-demo').click()
  await expect(page.locator('.walk')).toHaveAttribute('data-step', '3')
  await expect(page.locator('.try-now')).toHaveText('回到第 2 步练习')
  await page.locator('.try-now').click()
  await expect(page.locator('.count')).toContainText('2 / 2')
  await complete(page, [3])
  await page.getByRole('button', { name: '从头练全部步骤' }).click()
  await expect(page.locator('.count')).toContainText('1 / 4')
  await expect(page.locator('.screen .ring')).toHaveCount(1)
})

test('an offline reader accepts a pasted PNG, handles a GIF separately and never reads the clipboard', async ({
  page,
}) => {
  await page.context().setOffline(true)
  await page.goto(offline + '#en/open')
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'watch.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') })
  await expect(page.getByRole('alert')).toContainText('GIF')
  const data = await readFile('examples/en/photo.png', 'base64')
  const paste = () =>
    page.evaluate(data => {
      const list = new DataTransfer()
      list.items.add(
        new File([Uint8Array.from(atob(data), ch => ch.charCodeAt(0))], 'from-clipboard.png', {
          type: 'image/png',
        }),
      )
      return document.dispatchEvent(
        new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: list }),
      )
    }, data)
  await page.locator('.preferences .round').last().click()
  await expect(page.locator('dialog')).toBeVisible()
  expect(await paste()).toBe(true)
  await page.keyboard.press('Escape')
  expect(await paste()).toBe(false)
  await expect(page.locator('.count')).toContainText('1 / 4')
  await page.locator('.see-demo').click()
  await expect(page.locator('.chapter')).toHaveCount(4)
  await expect(page).toHaveURL(/#en\/open$/)
})

test('an offline custom GIF contains a flattened mask, never a hidden source image or a custom link', async ({
  page,
}, testInfo) => {
  await fakeShare(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.context().setOffline(true)
  const network = []
  page.on('request', r => {
    if (/^https?:/.test(r.url())) network.push(r.url())
  })
  await page.goto(offline + '#zh/create')
  const fixture = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 400
    c.height = 800
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, 400, 800)
    ctx.fillStyle = '#fd00fd'
    ctx.fillRect(90, 66, 190, 112)
    ctx.fillStyle = '#118874'
    ctx.fillRect(140, 650, 130, 80)
    return c.toDataURL().split(',')[1]
  })
  await page.locator('input[type=file]').setInputFiles({
    name: 'family-photo.png',
    mimeType: 'image/png',
    buffer: Buffer.from(fixture, 'base64'),
  })
  await page.locator('.steps-bar input').fill('私下试一遍')
  await page.locator('.edit-form textarea').fill('看下方的绿色按钮')
  const b = await page.locator('.paint').boundingBox()
  const tap = (x, y) => page.mouse.click(b.x + b.width * x, b.y + b.height * y)
  await tap(0.5, 0.86)
  await page.locator('.mode button').last().click()
  await tap(0.06, 0.025)
  await tap(0.93, 0.31)
  await expect(page.locator('.mask')).toHaveCount(1)
  await page.locator('.editor-actions .soft').click()
  await page.locator('.see-demo').click()
  await expect(page.locator('.walk h1')).toHaveText('看下方的绿色按钮')
  await expect(page).toHaveURL(/#zh\/create$/)
  await page.locator('.page-head .blue').click()
  await expect(page.locator('.card-preview img')).toBeVisible()
  await expect(page.locator('.share-switch,.qr,dialog a[download]')).toHaveCount(0)
  await expect(page.locator('.make-gif')).toBeDisabled()
  await page.getByRole('checkbox').check()
  await page.locator('.make-gif').click()
  await expect(page.locator('.movie-preview img')).toHaveAttribute('src', /^data:image\/png/)
  await page.locator('.preview-motion').click()
  await expect(page.locator('.movie-preview img')).toHaveAttribute('src', /^blob:/)
  await page.getByRole('button', { name: '分享动图' }).click()
  const gif = testInfo.outputPath('view.gif')
  expect(await saveFile(page, gif)).toBe('TapPostcard-practice.gif')
  const data = await readFile(gif)
  expect(data.subarray(0, 6).toString()).toBe('GIF89a')
  expect(data.includes('family-photo')).toBe(false)
  expect([data.readUInt16LE(6), data.readUInt16LE(8)]).toEqual([640, 936])
  const check = await page.evaluate(async data => {
    const bytes = Uint8Array.from(atob(data), ch => ch.charCodeAt(0))
    const c = document.createElement('canvas')
    c.width = 640
    c.height = 936
    const ctx = c.getContext('2d', { willReadFrequently: true })
    const inspect = image => {
      ctx.drawImage(image, 0, 0)
      const rgba = ctx.getImageData(0, 0, 640, 936).data
      let leaked = 0
      for (let k = 0; k < rgba.length; k += 4)
        if (rgba[k] > 210 && rgba[k + 1] < 50 && rgba[k + 2] > 210) leaked++
      return { leaked, mask: [...ctx.getImageData(310, 346, 1, 1).data].slice(0, 3) }
    }
    if (!window.ImageDecoder) {
      const img = new Image()
      img.src = 'data:image/gif;base64,' + data
      await img.decode()
      return [inspect(img)]
    }
    const decoder = new ImageDecoder({ type: 'image/gif', data: bytes })
    await decoder.tracks.ready
    const results = []
    for (let i = 0; i < decoder.tracks.selectedTrack.frameCount; i++) {
      const { image } = await decoder.decode({ frameIndex: i })
      results.push(inspect(image))
      image.close()
    }
    decoder.close()
    return results
  }, data.toString('base64'))
  expect(check.length).toBe(await page.evaluate(() => (window.ImageDecoder ? 2 : 1)))
  for (const frame of check) expect(frame.leaked).toBe(0)
  expect(check[0].mask.every(v => v < 95)).toBe(true)
  expect(await page.evaluate(() => window.shares)).toEqual([
    { keys: ['files'], name: 'TapPostcard-practice.gif', mime: 'image/gif' },
  ])
  await page.locator('.back-to-card').click()
  await expect(page.locator('.make-gif')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('.walk')).toBeVisible()
  expect(network).toEqual([])
})

test('a GIF export can be closed and retried when the platform refuses file sharing', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: async () => {} })
    Object.defineProperty(navigator, 'canShare', {
      value: () => {
        throw Error('unsupported files')
      },
    })
  })
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  await page.goto('/#en')
  await page.locator('.photo .tile-share').click()
  await page.locator('.demo-link').click()
  await page.locator('.make-gif').click()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog')).toHaveCount(0)
  await page.locator('.photo .tile-share').click()
  await page.locator('.demo-link').click()
  await page.locator('.make-gif').click()
  await expect(page.locator('dialog a[download]')).toHaveAttribute('download', 'TapPostcard-photo.gif')
  await expect(page.getByRole('button', { name: 'Share GIF' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  expect(errors).toEqual([])
})
