import { expect, test } from '@playwright/test'

async function surface(target) {
  await target.scrollIntoViewIfNeeded()
  const b = await target.boundingBox()
  return (x, y = 0.5) => ({ x: b.x + b.width * x, y: b.y + b.height * y })
}

test('release early, hold, turn photos both ways, brighten and double-click to zoom', async ({
  page,
}) => {
  await page.goto('/#zh/gestures')
  const panel = page.locator('.gesture-panel')
  const hold = panel.locator('.gesture-hold')
  const next = panel.locator('.gesture-next')
  const photo = panel.locator('.gesture-photo')
  await hold.click()
  await expect(panel.getByRole('status')).toContainText('再试一次')
  await expect(next).toHaveCount(0)
  await hold.hover()
  await page.mouse.down()
  await expect(hold).toHaveAttribute('aria-pressed', 'true')
  await page.mouse.up()
  await next.click()

  async function slide(target, x1, x2, y2 = 0.5) {
    const at = await surface(target)
    const start = at(x1),
      end = at(x2, y2)
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(end.x, end.y, { steps: 6 })
    await page.mouse.up()
  }
  await slide(photo, 0.5, 0.52, 0.85)
  await expect(photo).toHaveText('1 / 3')
  await expect(next).toHaveCount(0)
  await slide(photo, 0.8, 0.2)
  await expect(photo).toHaveText('2 / 3')
  await slide(photo, 0.2, 0.8)
  await expect(photo).toHaveText('1 / 3')
  await next.click()
  const slider = panel.getByRole('slider')
  await expect(slider).toHaveValue('30')
  await slide(slider, 0.31, 0.88)
  expect(Number(await slider.inputValue())).toBeGreaterThanOrEqual(70)
  await next.click()
  await photo.dblclick()
  await expect(photo).toHaveText('150%')
  await expect(panel).toHaveAttribute('data-finished', 'true')

  await panel.locator('.gesture-retry').click()
  await expect(photo).toHaveText('100%')
  await expect(panel.locator('.gesture-checked')).toHaveCount(3)
  await photo.dblclick()
  await next.click()
  await expect(panel).toHaveAttribute('data-gesture', 'hold')
  await expect(panel.locator('.gesture-checked')).toHaveCount(0)
  await panel.getByRole('button', { name: '滑动', exact: true }).click()
  await expect(page).toHaveURL(/#zh\/gestures\/swipe$/)
  await expect(photo).toHaveText('1 / 3')
})

test('keyboard practice from the zoom link wraps back to unfinished gestures', async ({ page }) => {
  await page.goto('/#en/gestures/zoom')
  const panel = page.locator('.gesture-panel')
  const photo = panel.locator('.gesture-photo')
  const next = panel.locator('.gesture-next')
  await photo.press('ArrowRight')
  await expect(photo).toHaveText('125%')
  await photo.press('=')
  await next.press('Enter')
  await panel.getByRole('button', { name: 'Select photo' }).press('Space')
  await next.press('Enter')
  await photo.press('ArrowLeft')
  await expect(photo).toHaveText('3 / 3')
  await next.press('Enter')
  await panel.getByRole('slider').press('End')
  await expect(next).toHaveText('Start over')
  await page.reload()
  await expect(panel).toHaveAttribute('data-gesture', 'drag')
  await expect(panel.getByRole('slider')).toHaveValue('30')
  await expect(panel.locator('.gesture-checked')).toHaveCount(0)
})

test.describe('phone gestures', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })

  test('one-tap alternatives work in large text without a timed or multi-finger action', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 650 })
    await page.goto('/#zh/gestures')
    await page.locator('.tools [aria-pressed]').tap()
    const panel = page.locator('.gesture-panel')
    await panel.locator('.gesture-hold').tap()
    await expect(panel).toHaveAttribute('data-complete', 'false')
    for (const [id, taps] of [
      ['hold', 1],
      ['swipe', 1],
      ['drag', 4],
      ['zoom', 2],
    ]) {
      await expect(panel).toHaveAttribute('data-gesture', id)
      for (let i = 0; i < taps; i++) await panel.locator('.gesture-alt button').last().tap()
      await expect(panel).toHaveAttribute('data-complete', 'true')
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
        true,
      )
      if (id !== 'zoom') await panel.locator('.gesture-next').tap()
    }
    await expect(panel).toHaveAttribute('data-finished', 'true')
  })

  test('trusted touch input holds, swipes, drags and spreads two fingers without zooming the page', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Multi-touch injection uses the Chromium DevTools protocol')
    await page.goto('/#zh/gestures')
    const session = await page.context().newCDPSession(page)
    const touch = (type, ...touchPoints) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints })
    const panel = page.locator('.gesture-panel')
    const hold = panel.locator('.gesture-hold')
    const next = panel.locator('.gesture-next')
    const photo = panel.locator('.gesture-photo')
    await touch('touchStart', (await surface(hold))(0.5))
    await expect(hold).toHaveAttribute('aria-pressed', 'true')
    await touch('touchEnd')
    await next.tap()

    for (const [target, from, to] of [
      [photo, 0.75, 0.25],
      [panel.getByRole('slider'), 0.31, 0.9],
    ]) {
      const at = await surface(target)
      await touch('touchStart', at(from))
      await touch('touchMove', at(0.5))
      await touch('touchMove', at(to))
      await touch('touchEnd')
      await expect(panel).toHaveAttribute('data-complete', 'true')
      await next.tap()
    }
    const at = await surface(photo)
    const fingers = gap => [
      { ...at(0.5 - gap), id: 1 },
      { ...at(0.5 + gap), id: 2 },
    ]
    await touch('touchStart', ...fingers(0.1))
    await touch('touchMove', ...fingers(0.14))
    await touch('touchMove', ...fingers(0.21))
    await touch('touchEnd')
    await expect(panel).toHaveAttribute('data-finished', 'true')
    expect(await page.evaluate(() => visualViewport.scale)).toBeCloseTo(1)
    await session.detach()
  })
})

test('gesture demos step by step with reduced motion and never earn practice credit', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#zh/gestures')
  const guide = page.locator('.gesture-guide')
  const panel = page.locator('.gesture-panel')
  for (let i = 0; i < 4; i++) {
    await panel.locator('.gesture-choices button').nth(i).click()
    await panel.locator('.motion-open').click()
    await expect(guide.locator('.motion-buttons .btn')).toHaveText('播放')
    await expect(guide.locator('.motion-sketch')).toHaveAttribute('data-stage', '0')
    for (const stage of [1, 2]) {
      await guide.locator('.motion-buttons button').last().click()
      await expect(guide.locator('.motion-caption strong')).toHaveText(stage + 1 + ' / 3')
    }
    await expect(guide.locator('.motion-buttons .btn')).toHaveText('再看一遍')
    await guide.locator('.motion-try').click()
    await expect(panel).toHaveAttribute('data-complete', 'false')
    await expect(panel.locator('.gesture-checked')).toHaveCount(0)
  }
})

test('an animated gesture guide pauses, advances and can be replayed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#en/gestures/swipe')
  await page.locator('.motion-open').click()
  const play = page.locator('.motion-buttons .btn')
  await expect(play).toHaveText('Pause')
  await play.click()
  await expect(play).toHaveText('Play')
  await play.click()
  await expect(play).toHaveText('Replay', { timeout: 8000 })
  await play.click()
  await expect(page.locator('.motion-sketch')).toHaveAttribute('data-stage', '0')
  await page.keyboard.press('Escape')
  await expect(page.locator('.gesture-panel')).toHaveAttribute('data-complete', 'false')
})

test('pausing the illustration also freezes an in-flight gesture', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#en/gestures/drag')
  await page.locator('.motion-open').click()
  const action = page.locator('.motion-buttons .btn')
  await expect(action).toHaveText('Pause')
  const result = await page.locator('.motion-sketch').evaluate(
    guide =>
      new Promise(resolve => {
        const fallback = setTimeout(() => resolve('transition did not start'), 6500)
        guide.addEventListener(
          'transitionstart',
          async () => {
            clearTimeout(fallback)
            const tick = () => new Promise(done => requestAnimationFrame(done))
            await tick()
            document.querySelector('.motion-buttons .btn').click()
            await tick()
            await tick()
            const transitions = guide.getAnimations({ subtree: true })
            const times = transitions.map(a => a.currentTime)
            for (let f = 0; f < 6; f++) await tick()
            resolve(
              transitions.length > 0 &&
                transitions.every((a, i) => a.playState === 'paused' && a.currentTime === times[i]),
            )
          },
          { once: true },
        )
      }),
  )
  expect(result).toBe(true)
  await expect(action).toHaveText('Play')
  await action.click()
  await expect(action).toHaveText('Replay', { timeout: 5000 })
})

test('only a stationary, completed touch on Next can replace a suppressed click', async ({ page }) => {
  await page.goto('/#zh/gestures/swipe')
  const panel = page.locator('.gesture-panel')
  await page.locator('.gesture-alt button').last().click()
  const next = page.locator('.gesture-next')
  await next.scrollIntoViewIfNeeded()
  const count = await next.evaluate(async button => {
    const box = button.getBoundingClientRect()
    let fired = 0
    button.addEventListener('click', () => fired++)
    const send = (type, dx = 0, extra = {}) =>
      button.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          pointerType: 'touch',
          pointerId: 1,
          isPrimary: true,
          clientX: box.x + box.width / 2 + dx,
          clientY: box.y + box.height / 2,
          ...extra,
        }),
      )
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
    send('pointerdown')
    send('pointercancel')
    send('pointerup')
    await frame()
    send('pointerdown')
    send('pointermove', 42)
    send('pointerup')
    await frame()
    send('pointerdown')
    send('pointerdown', 8, { pointerId: 2, isPrimary: false })
    send('pointerup')
    send('pointerup', 8, { pointerId: 2, isPrimary: false })
    await frame()
    send('pointerdown')
    send('pointerup', box.width)
    await frame()
    const ignored = fired === 0
    send('pointerdown')
    send('pointerup')
    await frame()
    return { ignored, fired }
  })
  expect(count).toEqual({ ignored: true, fired: 1 })
  await expect(panel).toHaveAttribute('data-gesture', 'drag')
})
