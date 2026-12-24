import {
  eventually,
  expect,
  expectToMoveOn,
  expectToStandStill,
  m,
  movement,
  numberIn,
  picture,
  redLineX,
  test,
} from './app'

test('dragging on the plot moves t under the pointer', async ({ app, page }) => {
  await app.open()
  const { x, y, width, height } = (await app.plot.boundingBox())!
  for (const share of [0.3, 0.5, 0.7]) {
    await page.mouse.move(x + share * width, y + height / 2)
    if (share === 0.3) await page.mouse.down()
    await eventually(async () => Math.abs((await redLineX(app.plot)) - share * width)).toBeLessThan(2)
  }
  await page.mouse.up()
  await expect(app.play).toBeVisible()

  const released = await app.t.innerText()
  await page.mouse.move(x + 0.4 * width, y + height / 2)
  await expect(app.t).toHaveText(released)
})

test('dragging on the timeline moves t', async ({ app, page }) => {
  await app.open()
  const { x, y, width, height } = (await app.timeline.boundingBox())!
  await page.mouse.move(x + 0.25 * width, y + height / 2)
  await page.mouse.down()
  await expect(app.t).toHaveText(/^t = −(1,00|0,99)\d T$/)
  await page.mouse.move(x + 0.75 * width, y + height / 2)
  await expect(app.t).toHaveText(/^t = (1,00|0,99)\d T$/)
  await page.mouse.up()
})

test('the keyboard plays, pauses, steps and jumps to the ends', async ({ app, page }) => {
  await app.open()
  await expect(app.pause).toBeVisible()
  await page.keyboard.press('Space')
  await expect(app.play).toBeVisible()
  await page.keyboard.press('k')
  await expect(app.pause).toBeVisible()

  await page.keyboard.press('Home')
  await expect(app.t).toHaveText('t = −2,000 T')
  await expect(app.play).toBeVisible()
  const atTheStart = await picture(app.plot)
  await page.keyboard.press('ArrowRight')
  await expect(app.t).toHaveText('t = −1,960 T')
  await page.keyboard.press('Shift+ArrowRight')
  await expect(app.t).toHaveText('t = −1,760 T')
  await page.keyboard.press('ArrowLeft')
  await expect(app.t).toHaveText('t = −1,800 T')
  expect(await picture(app.plot, 'still')).not.toBe(atTheStart)
  await page.keyboard.press('End')
  await expect(app.t).toHaveText('t = 2,000 T')
})

test('typing in a field does not steer the player', async ({ app }) => {
  await app.openPausedAt(0.5)
  await app.field('f').press('End')
  await app.field('f').pressSequentially(' +0')
  await app.field('f').press('Home')
  await app.field('f').press('ArrowRight')
  await expect(app.field('f')).toHaveValue('rect(t/T) +0')
  await expect(app.t).toHaveText('t = 0,000 T')
  await expect(app.play).toBeVisible()
})

test('the guide builds up each step in motion', async ({ app, page }) => {
  await app.open()
  await app.goTo(m.pageGuide)
  const plot = page.getByRole('img', { name: m.guidePlotLabel('') })
  const finished = [await picture(plot, 'still')]
  for (const step of ['Schritt 2', 'Schritt 3', 'Schritt 4']) {
    const { last, changes } = await movement(plot, () => page.getByRole('button', { name: step }).click())
    expect(changes).toBeGreaterThan(5)
    finished.push(last)
  }
  expect(new Set(finished).size).toBe(4)
})

test('the plot can be saved as a picture', async ({ app, page }) => {
  await app.open()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: m.savePngTip }).click()
  expect((await download).suggestedFilename()).toBe('faltung.png')
})

test('a copied link opens the same functions, in an open app, too', async ({ app, page, context }) => {
  const functions = { f: 'tri(t/T)', g: '2*rect(t/T)', T: '2', a: '-3', b: '3' }
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await app.open(functions)
  await page.getByRole('button', { name: m.copyLink }).click()
  await expect(page.getByText(m.linkCopied, { exact: true })).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())

  await app.open({ f: 'sin(t)', g: 'rect(t)' })
  await page.evaluate((link) => location.assign(link), link)
  await app.expectFields(functions)
})

test('light and dark follow the device at once, in the plot, too', async ({ app, page }) => {
  await app.openPausedAt(0.5)
  const background = () => page.locator('body').evaluate((body) => getComputedStyle(body).backgroundColor)
  const [ground, drawn] = [await background(), await picture(app.plot)]

  await page.emulateMedia({ colorScheme: 'dark' })
  await eventually(background).not.toBe(ground)
  expect(await picture(app.plot, 'still')).not.toBe(drawn)

  await page.emulateMedia({ colorScheme: 'light' })
  await eventually(background).toBe(ground)
  expect(await picture(app.plot, 'still')).toBe(drawn)
})

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  test('starts paused and jumps instead of gliding, but plays on request', async ({ app }) => {
    await app.open()
    await expect(app.play).toBeVisible()
    await expectToStandStill(app)
    await app.page.getByRole('button', { name: m.toStart }).click()
    expect(await app.t.innerText()).toBe('t = −2,000 T')
    await app.play.click()
    await expectToMoveOn(app)
  })
})

test.describe('with the service worker', () => {
  test.use({ serviceWorkers: 'allow' })

  test('works offline after the first visit', async ({ app, page, context }) => {
    await app.open()
    await page.evaluate(() => navigator.serviceWorker.ready)
    // The fonts of the formulas are kept only when they are used, so all of them have to arrive
    await page.reload({ waitUntil: 'networkidle' })
    await expect(app.plot).toBeVisible()
    await context.setOffline(true)
    await page.reload()
    await app.field('f').fill('tri(t/T)')
    await app.timeline.fill('500')
    await eventually(() => numberIn(app.result)).toBeCloseTo(0.75, 1)
  })
})
