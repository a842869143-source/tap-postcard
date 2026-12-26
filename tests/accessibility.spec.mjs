import { test, expect } from '@playwright/test'

test('Axe review of home, reader, editor, guided practice, zoom and share controls', async ({
  page,
}) => {
  await page.addInitScript({ path: 'node_modules/axe-core/axe.min.js' })
  const problems = []
  async function audit(view) {
    const issues = await test.step(view, () =>
      page.evaluate(async () => {
        await document.fonts.ready
        const { violations } = await window.axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
        })
        return violations.map(v => [v.id, v.nodes.slice(0, 5).map(n => n.target.join(' '))])
      }),
    )
    if (issues.length) problems.push({ view, issues })
  }
  await page.goto('/#zh')
  await audit('home')
  await page.locator('.hero-actions .primary').click()
  await audit('practice')
  await page.locator('.controls .soft').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.locator('.lens img')).toBeVisible()
  await audit('zoom')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.locator('.back').click()
  await page.locator('.hero-actions .white').click()
  await audit('reader')
  await page.locator('.back').click()
  await page.locator('.section-line button').click()
  await audit('pick files')
  await page.locator('.start-card .soft').click()
  await audit('editor')
  await page.locator('.editor-actions .primary').click()
  await expect(page.locator('.card-preview img')).toBeVisible()
  await audit('review')
  expect(problems).toEqual([])
})
