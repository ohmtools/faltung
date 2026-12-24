import { eventually, expect, m, numberIn, picture, test } from './app'

const STEPS = ['Spiegeln', 'Verschieben', 'Multiplizieren', 'Integrieren']

test('leads through its steps, forwards and back', async ({ app, page }) => {
  await app.open()
  await app.goTo(m.pageGuide)
  const plotOf = (step: number) => page.getByRole('img', { name: m.guidePlotLabel(STEPS[step]) })
  const expectStep = async (step: number) => {
    await expect(page.getByText(`Schritt ${step + 1} von 4`)).toBeVisible()
    await expect(plotOf(step)).toBeVisible()
  }
  await expectStep(0)
  await expect(page.getByRole('button', { name: m.previous })).toBeDisabled()
  const mirrored = await picture(plotOf(0), 'still')

  for (const step of [1, 2, 3]) {
    await page.getByRole('button', { name: m.next }).click()
    await expectStep(step)
  }
  await expect(page.getByRole('button', { name: m.toAnimator })).toBeVisible()
  await expect(app.t).toHaveText('t = 0,400 T')
  expect(await picture(plotOf(3))).not.toBe(mirrored)

  for (const step of [2, 1, 0]) {
    await page.getByRole('button', { name: m.previous }).click()
    await expectStep(step)
  }
  await eventually(() => picture(plotOf(0))).toBe(mirrored)
})

test('its slider moves t, the area and the plot', async ({ app, page }) => {
  await app.open()
  await app.goTo(m.pageGuide)
  await page.getByRole('button', { name: m.next }).click()
  const plot = page.getByRole('img', { name: m.guidePlotLabel(STEPS[1]) })
  const area = page.getByText(/^Fläche = \S+ T$/)
  const [drawn, value] = [await picture(plot, 'still'), await numberIn(area)]

  const slider = page.getByRole('slider', { name: m.time })
  await slider.press('Home')
  await expect(app.t).toHaveText('t = −1,500 T')
  await expect(slider).toHaveAttribute('aria-valuetext', 't = −1,500 T')
  await expect(area).toHaveText('Fläche = 0,000 T')
  await eventually(() => picture(plot)).not.toBe(drawn)
  await slider.press('End')
  await expect(app.t).toHaveText('t = 2,500 T')
  expect(await numberIn(area)).toBeLessThan(value)
})

test('another example goes through the steps and on into the animator', async ({ app, page, isMobile }) => {
  await app.open()
  await app.goTo(m.pageGuide)
  const plot = page.getByRole('img', { name: m.guidePlotLabel(STEPS[0]) })
  const drawn = await picture(plot, 'still')

  await page.getByRole('button', { name: m.example('Rechteck ∗ Exp-Abfall') }).click()
  await page.getByRole(isMobile ? 'button' : 'menuitem', { name: 'Exp-Abfall ∗ Rechteck' }).click()
  await expect(page.getByRole('button', { name: m.example('Exp-Abfall ∗ Rechteck') })).toBeVisible()
  await eventually(() => picture(plot)).not.toBe(drawn)

  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: m.next }).click()
  await page.getByRole('button', { name: m.toAnimator }).click()
  await expect(app.plot).toBeVisible()
  await expect(app.pause).toBeVisible()
  await app.expectFields({ f: 'u(t)*exp(-2t/T)', g: 'rect(t/T-0.5)', T: '1', a: '-1.5', b: '3' })
})
