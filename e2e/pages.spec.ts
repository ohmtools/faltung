import { expect, m, test } from './app'

test('a property opens in the animator', async ({ app, page }) => {
  await app.open({ f: 'sin(t)', g: 'rect(t)' })
  await app.goTo(m.pageProperties)
  await expect(page.getByRole('heading', { name: 'Kommutativ' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Integral' })).toBeAttached()
  await page.getByRole('button', { name: m.showInAnimator }).click()
  await expect(app.plot).toBeVisible()
  await expect(app.pause).toBeVisible()
  await app.expectFields({ f: 'rect(t/T)', g: 'rect(t/T)', T: '1', a: '-2', b: '2' })
})

test('the language changes, stays and leaves the functions', async ({ app, page, isMobile }) => {
  await app.open({ f: 'tri(t/T)', g: 'rect(t/T)', T: '1', a: '-3', b: '3' })
  await page.getByRole('button', { name: m.settings }).click()
  if (isMobile) await page.getByRole('button', { name: m.settingsGeneral }).click()
  await page.getByRole('tab', { name: 'English' }).click()

  for (const again of [false, true]) {
    if (again) await page.reload()
    await expect(page.getByRole('tab', { name: 'Guide' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByText(/^t = −?\d\.\d{3} T$/).filter({ visible: true })).toBeVisible()
  }
  expect(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('f')).toBe('tri(t/T)')
})
