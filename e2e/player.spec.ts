import {
  distanceIn30Frames,
  eventually,
  expect,
  expectToMoveOn,
  expectToStandStill,
  m,
  numberIn,
  picture,
  redLineX,
  test,
} from './app'

test('plays by itself, stands still when paused and plays on from there', async ({ app }) => {
  await app.open()
  await expectToMoveOn(app)

  await app.pause.click()
  await expect(app.play).toBeVisible()
  await expectToStandStill(app)

  const pausedAt = await numberIn(app.t)
  await app.play.click()
  await expect(app.pause).toBeVisible()
  await expectToMoveOn(app)
  expect(await numberIn(app.t)).toBeGreaterThan(pausedAt)
})

test('the values and the red line follow the timeline', async ({ app }) => {
  await app.open()
  const middle = (await app.plot.boundingBox())!.width / 2

  await app.timeline.fill('500')
  await expect(app.play).toBeVisible()
  await expect(app.t).toHaveText('t = 0,000 T')
  await eventually(() => numberIn(app.result)).toBeCloseTo(1, 1)
  await eventually(() => redLineX(app.plot)).toBeCloseTo(middle, -1)

  await app.timeline.fill('375')
  await expect(app.t).toHaveText('t = −0,500 T')
  await eventually(() => numberIn(app.result)).toBeCloseTo(0.5, 1)
  await expect(app.timeline).toHaveAttribute('aria-valuetext', 't = −0,500 T')
  await eventually(() => redLineX(app.plot)).toBeLessThan(middle - 20)
})

test('a press on the timeline goes there', async ({ app, isMobile }) => {
  await app.open()
  const { width, height } = (await app.timeline.boundingBox())!
  const position = { x: width / 2, y: height / 2 }
  if (isMobile) await app.timeline.tap({ position })
  else await app.timeline.click({ position })
  await expect(app.t).toHaveText(/^t = −?0,00\d T$/)
  await expect(app.play).toBeVisible()
})

test('steps back and forth and returns to the start', async ({ app, page }) => {
  await app.openPausedAt(0.5)
  const before = await picture(app.plot)

  await page.getByRole('button', { name: m.stepForward }).click()
  await expect(app.t).toHaveText('t = 0,040 T')
  await eventually(() => numberIn(app.result)).toBeCloseTo(0.96, 2)
  expect(await picture(app.plot, 'still')).not.toBe(before)

  await page.getByRole('button', { name: m.stepBack }).click()
  await expect(app.t).toHaveText('t = 0,000 T')
  expect(await picture(app.plot, 'still')).toBe(before)

  await page.getByRole('button', { name: m.toStart }).click()
  await expect(app.t).toHaveText('t = −2,000 T')
  await expect(app.result).toHaveText('(f∗g)(t) = 0,000 T')
})

test('the speed changes how fast t moves', async ({ app, page, isMobile }) => {
  await app.open()
  const speed = page.getByRole('combobox', { name: m.speed })
  const distanceAt = async (chosen: string) => {
    await speed.click()
    await page.getByRole(isMobile ? 'button' : 'option', { name: chosen, exact: true }).click()
    await expect(speed).toContainText(chosen)
    return distanceIn30Frames(app.t)
  }
  const slow = await distanceAt('0,25×')
  const fast = await distanceAt('4×')
  expect(slow).toBeGreaterThan(0)
  expect(fast).toBeGreaterThan(4 * slow)
})

test('stops on another page and plays on after coming back', async ({ app }) => {
  await app.open()
  await expectToMoveOn(app)
  await app.goTo(m.pageProperties)
  await app.goTo(m.pageAnimator)
  await expect(app.pause).toBeVisible()
  await expectToMoveOn(app)
})
