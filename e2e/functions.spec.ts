import { eventually, expect, m, numberIn, picture, test } from './app'

test('another formula changes the plot, the values and the title', async ({ app, page, isMobile }) => {
  await app.openPausedAt(0.5)
  const [drawn, curve] = [await picture(app.plot), await app.resultCurve()]
  const title = page.getByRole('heading', { name: 'Rechteck ∗ Rechteck' })
  if (!isMobile) await expect(title).toBeVisible()

  await app.openEditor()
  await app.field('f').fill('2 tri(t/T)')
  await app.closeEditor()

  await eventually(() => numberIn(app.result)).toBeCloseTo(1.5, 1)
  expect(await app.resultCurve()).not.toBe(curve)
  await eventually(() => picture(app.plot)).not.toBe(drawn)
  await expect(title).toHaveCount(0)
})

test('a broken formula says what is wrong and leaves the last result', async ({ app, page, isMobile }) => {
  await app.openPausedAt(0.4)
  const [drawn, curve, value] = [await picture(app.plot), await app.resultCurve(), await app.result.innerText()]

  await app.openEditor()
  await app.field('g').fill('3 rect(t/T) + foo')
  await expect(page.getByText('Unbekannt: foo').first()).toBeVisible()
  await expect(app.field('g')).toHaveAttribute('aria-invalid', 'true')
  await app.closeEditor()
  if (isMobile) await expect(page.getByText('g: Unbekannt: foo')).toBeVisible()
  expect(await app.resultCurve()).toBe(curve)
  await expect(app.result).toHaveText(value)

  await app.openEditor()
  await app.field('g').fill('rect(t/T)')
  await expect(page.getByText('Unbekannt: foo')).toHaveCount(0)
  await app.closeEditor()
  await eventually(() => picture(app.plot)).toBe(drawn)
})

test('swapping exchanges f and g, not the result', async ({ app, page }) => {
  await app.openPausedAt(0.5, { f: 'rect(t/T)', g: '2 u(t)*exp(-t/T)' })
  const [drawn, value] = [await picture(app.plot), await app.result.innerText()]

  await app.openEditor()
  await page.getByRole('button', { name: m.swap }).click()
  await expect(app.field('f')).toHaveValue('2 u(t)*exp(-t/T)')
  await expect(app.field('g')).toHaveValue('rect(t/T)')
  await app.closeEditor()

  await eventually(() => picture(app.plot)).not.toBe(drawn)
  await expect(app.result).toHaveText(value)
})

test('range and T say where t runs, and wrong ones are refused', async ({ app, page }) => {
  await app.openPausedAt(0, { f: 'rect(t)', g: 'rect(t/T)' })
  await app.openEditor()
  await app.field('from').fill('-1,5')
  await expect(app.t).toHaveText('t = −1,500 T')
  await app.field('to').fill('-3')
  await expect(page.getByText(m.rangeOrder).first()).toBeVisible()
  await app.field('to').fill('1.5')
  await expect(page.getByText(m.rangeOrder)).toHaveCount(0)
  await app.field('T').fill('0')
  await expect(page.getByText(m.periodPositive).first()).toBeVisible()
  await app.field('T').fill('2')
  await expect(page.getByText(m.periodPositive)).toHaveCount(0)
  await app.closeEditor()

  await expect(app.t).toHaveText('t = −1,500 T')
  await app.timeline.fill('500')
  await eventually(() => numberIn(app.result)).toBeCloseTo(0.5, 1)
  await app.timeline.fill('1000')
  await expect(app.t).toHaveText('t = 1,500 T')
})

test('an example brings its functions and range and plays from the start', async ({ app }) => {
  await app.openPausedAt(0.9)
  await app.chooseExample('RC-Glied ∗ Sprung')
  await expect(app.pause).toBeVisible()
  await eventually(() => numberIn(app.t)).toBeLessThan(1)
  const t = await numberIn(app.t)
  await eventually(() => numberIn(app.t)).toBeGreaterThan(t)
  await app.expectFields({ f: 'u(t)*exp(-t/T)/T', g: 'u(t)', T: '1', a: '-1', b: '5' })
})

test('what was entered is still there after reloading', async ({ app, page }) => {
  const edited = { f: 'tri(t/T)', g: '2*rect(t/T)', T: '2', a: '-3', b: '3' }
  await app.open()
  await app.openEditor()
  await app.field('f').fill(edited.f)
  await app.field('g').fill(edited.g)
  await app.field('T').fill(edited.T)
  await app.field('from').fill(edited.a)
  await app.field('to').fill(edited.b)
  await app.closeEditor()
  await expect(page).toHaveURL(/T=2&a=-3&b=3$/)

  await page.reload()
  await app.expectFields(edited)
  await app.timeline.fill('0')
  await expect(app.t).toHaveText('t = −3,000 T')
})
