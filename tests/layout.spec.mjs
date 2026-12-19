import { test, expect } from '@playwright/test'
import { resolve } from 'node:path'

test('Check phone and desktop layouts for overflow', async ({ page }) => {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => {
    if (m.type() === 'error') errors.push(m.text())
  })
  for (const width of [1392, 390, 320, 768, 1024]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : width === 320 ? 650 : 910 })
    await page.goto('/#zh')
    await expect(page.locator('h1')).toBeVisible()
    async function check(name, shot = true) {
      if (shot)
        await page.screenshot({
          path: resolve('dist/qa', name + '-' + width + '.png'),
          fullPage: true,
          animations: 'disabled',
        })
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)
      expect.soft(overflow, name + ' @ ' + width).toBeFalsy()
    }
    await check('home')
    await page.locator('.hero-actions .primary').click()
    await check('practice')
    await page.locator('.back').click()
    await page.locator('.tile-share').first().click()
    await expect(page.locator('.card-preview img')).toBeVisible()
    await check('share', width === 390 || width === 1392)
    await page.keyboard.press('Escape')
    await page.locator('.section-line button').click()
    await check('create', width === 390 || width === 1392)
    await page.locator('.start-card .soft').click()
    await check('editor', width === 390 || width === 1392)
    await page.locator('.back').click()
    await page.getByRole('button', { name: 'English' }).click()
    await page.locator('.tools [aria-pressed]').click()
    await check('english-large')
    await page.locator('.hero-actions .primary').click()
    await check('practice-en-large', width === 390 || width === 1392)
    if (width === 1392) await page.locator('.back').click()
    await page.goto('/#zh')
    await page.reload()
  }
  expect(errors).toEqual([])
})
