import { test, expect } from '@playwright/test'

test('the home artwork and display fonts work offline at both text sizes', async ({ page }) => {
  await page.goto('/#zh')
  await expect(page.locator('.lesson-tile')).toHaveCount(4)
  await page.context().setOffline(true)
  for (const lang of ['zh', 'en']) {
    if (lang === 'en') await page.getByRole('button', { name: 'English' }).click()
    for (const big of [false, true]) {
      const size = page.locator('.preferences [aria-pressed]')
      if ((await size.getAttribute('aria-pressed')) !== String(big)) await size.click()
      for (const width of [320, 360, 390, 430, 520, 609, 620, 621, 670, 768, 800, 1024, 1200, 1440]) {
        await page.setViewportSize({ width, height: 844 })
        // Wait for <picture> to switch sources across the 620px breakpoint.
        await page.waitForFunction(() => {
          const image = document.querySelector('.hello-art')
          return (
            image.complete &&
            image.naturalHeight > 0 &&
            (image.naturalWidth === image.naturalHeight) === innerWidth <= 620
          )
        })
        const defects = await page.evaluate(async () => {
          const failures = []
          await document.fonts.ready
          for (const face of ['CardRounded', 'CardSC']) {
            const loaded = await document.fonts.load('700 20px ' + face, face === 'CardSC' ? '点' : 'A')
            if (!loaded.length || loaded.some(font => font.status !== 'loaded')) failures.push(face)
          }
          const pictures = [...document.querySelectorAll('.hello-art,.tile-start .badge img')]
          await Promise.all(pictures.map(i => i.decode()))
          if (pictures.length !== 5 || pictures.some(i => !i.naturalWidth || !i.width))
            failures.push('missing art')
          for (const button of document.querySelectorAll('button')) {
            const r = button.getBoundingClientRect()
            if (
              r.width &&
              (r.width < 43.9 || r.height < 43.9 || r.right > innerWidth + 1 || r.left < -1)
            )
              failures.push(button.className)
          }
          const hero = document.querySelector('.hello-art').getBoundingClientRect()
          // The daily image includes the wall. In both drawings the people
          // begin at 55% across. Check the actual figures, not the blank wall.
          const pocket = innerWidth <= 620
          if (Math.abs(hero.width / hero.height - (pocket ? 1 : 2.4)) > 0.03)
            failures.push('distorted artwork')
          for (const item of document.querySelectorAll(
            '.hero-actions .btn,.hello-copy h1,.hello-copy p',
          )) {
            const range = document.createRange()
            range.selectNodeContents(item)
            const rects = item.matches('button')
              ? [item.getBoundingClientRect()]
              : [...range.getClientRects()]
            for (const r of rects) {
              if (
                r.right > hero.left + hero.width * 0.55 &&
                r.bottom > hero.top + hero.height * (pocket ? 0.54 : 0.11)
              )
                failures.push(
                  'portrait overlaps ' +
                    item.tagName +
                    ' by ' +
                    Math.ceil(r.right - hero.left - hero.width * 0.55),
                )
            }
          }
          if (document.documentElement.scrollWidth > innerWidth + 1) failures.push('horizontal scroll')
          return failures
        })
        expect.soft(defects, lang + ' ' + width + ' large=' + big).toEqual([])
      }
    }
  }
})

test('a practice mark follows the task across languages and clears on reload', async ({ page }) => {
  await page.goto('/#zh')
  await page.locator('.lesson-tile.alarm .tile-start').click()
  const screen = page.locator('.screen')
  await screen.press('Enter')
  await expect(page.locator('.count')).toContainText('2 / 3')
  await page.locator('.back').click()
  await expect(page.locator('.seal')).toHaveCount(0)
  await page.locator('.lesson-tile.alarm .tile-start').click()
  for (let i = 1; i <= 3; i++) {
    await expect(page.locator('.count')).toContainText(i + ' / 3')
    await screen.press('Enter')
  }
  await expect(page.locator('.finish')).toBeVisible()
  await page.locator('.back').click()
  await expect(page.locator('.seal')).toHaveCount(1)
  await expect(page.locator('.alarm .seal')).toHaveText('已练过')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('.alarm .seal')).toHaveText('Done')
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0])
  await page.reload()
  await expect(page.locator('.lesson-tile')).toHaveCount(4)
  await expect(page.locator('.seal')).toHaveCount(0)
})

test('the zoom lens keeps an edge target aligned on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  for (const lang of ['zh', 'en']) {
    await page.goto('/#' + lang + '/photo')
    await page.reload()
    await page.locator('.tools [aria-pressed]').click()
    await expect(page.locator('.screen')).toBeInViewport({ ratio: 0.99 })
    await expect(page.locator('.controls .soft')).toBeInViewport({ ratio: 0.98 })
    await page.locator('.controls .soft').click()
    await expect(page.locator('.lens img')).toBeVisible()
    const target = await page.locator('.lens').evaluate(lens => {
      const img = lens.querySelector('img').getBoundingClientRect()
      const ring = lens.querySelector('.ring').getBoundingClientRect()
      const box = lens.getBoundingClientRect()
      return {
        fits:
          lens.scrollWidth <= lens.clientWidth + 1 && ring.right < box.right && ring.bottom < box.bottom,
        x: (ring.left + ring.width / 2 - img.left) / img.width,
        y: (ring.top + ring.height / 2 - img.top) / img.height,
      }
    })
    expect(target.fits).toBe(true)
    expect(target.x).toBeCloseTo(330 / 360, 2)
    expect(target.y).toBeCloseTo(576 / 622, 2)
    await page.keyboard.press('Escape')
  }
})

test('demo controls and tap positions remain clear in narrow, landscape and large-text views', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const lang of ['zh', 'en']) {
    await page.goto('/#' + lang + '/type/watch')
    await page.locator('.walk').waitFor()
    for (const big of [false, true]) {
      const size = page.locator('.tools [aria-pressed]')
      if ((await size.getAttribute('aria-pressed')) !== String(big)) await size.click()
      for (const [width, height] of [
        [320, 568],
        [390, 844],
        [568, 320],
        [844, 390],
        [1366, 768],
      ]) {
        await page.setViewportSize({ width, height })
        const failures = await page.evaluate(async () => {
          await document.fonts.ready
          const list = []
          const rect = q => document.querySelector(q).getBoundingClientRect()
          const lens = rect('.walk-lens'),
            hole = rect('.focus-hole')
          if (
            hole.right > lens.left &&
            hole.left < lens.right &&
            hole.bottom > lens.top &&
            hole.top < lens.bottom
          )
            list.push('magnifier covers tap')
          if (document.documentElement.scrollWidth > innerWidth + 1) list.push('overflow')
          for (const el of document.querySelectorAll('.transport button,.chapter,.try-now')) {
            const r = el.getBoundingClientRect()
            if (
              r.width < 43.9 ||
              r.height < 43.9 ||
              r.right > innerWidth + 1 ||
              r.left < 0 ||
              el.scrollWidth > r.width + 1
            )
              list.push(el.className)
          }
          return list
        })
        expect.soft(failures, lang + ' ' + width + 'x' + height + ' large=' + big).toEqual([])
      }
    }
  }
})
