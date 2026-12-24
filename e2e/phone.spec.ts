import { eventually, expect, m, redLineX, test } from './app'

test('a tap on the plot brings t there', async ({ app }) => {
  await app.open()
  const { width, height } = (await app.plot.boundingBox())!
  await app.plot.tap({ position: { x: 0.7 * width, y: height / 2 } })
  await expect(app.play).toBeVisible()
  await eventually(async () => Math.abs((await redLineX(app.plot)) - 0.7 * width)).toBeLessThan(2)
})

test('building blocks go in at the caret of the field used last', async ({ app, page }) => {
  await app.openPausedAt(0.5)
  await app.openEditor()
  const blocks = page.getByRole('group', { name: m.insert })

  await app.field('g').fill('2*')
  await blocks.getByRole('button', { name: 'tri()' }).tap()
  await expect(app.field('g')).toHaveValue('2*tri()')
  await page.keyboard.type('t/')
  await blocks.getByRole('button', { name: 'T', exact: true }).tap()
  await expect(app.field('g')).toHaveValue('2*tri(t/T)')
  await expect(app.field('g')).toBeFocused()

  await app.closeEditor()
  await expect(page.getByText('g = 2*tri(t/T)')).toBeVisible()
})

test('“Back” leaves the settings, not the app, and keeps the functions', async ({ app, page }) => {
  await app.open()
  await app.openEditor()
  await app.field('f').fill('tri(t/T)')
  await app.closeEditor()
  await page.getByRole('button', { name: m.settings }).click()
  await expect(page.getByRole('region', { name: m.settings })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('region', { name: m.settings })).toHaveCount(0)
  await expect(page.getByText('f = tri(t/T)')).toBeVisible()
  await expect(app.pause).toBeVisible()
})
