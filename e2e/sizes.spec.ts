import type { Page } from '@playwright/test'

import { expect, linkTo, OLD, test, WITHOUT_MOTION } from './app'
import { misplaced, offStyle, outsideOfLandmarks, settled, violations } from './look-checks'
import { pictureOf } from './pictures'
import { de, en } from './texts'

const TOUCH = { isMobile: true, hasTouch: true }
const SIZES = [
  { viewport: { width: 360, height: 740 }, ...TOUCH },
  { viewport: { width: 400, height: 860 }, ...TOUCH },
  { viewport: { width: 844, height: 390 }, ...TOUCH },
  { viewport: { width: 834, height: 1194 }, ...TOUCH },
  { viewport: { width: 1440, height: 900 } },
]
const LANGUAGES = [
  { locale: 'de-DE', colorScheme: 'light', m: de },
  { locale: 'en-GB', colorScheme: 'dark', m: en },
] as const

/** One look at what is there now; soft, so that a run says everything that is wrong */
async function look(page: Page, { covered = false } = {}) {
  await settled(page)
  expect.soft(await misplaced(page, { covered })).toEqual([])
  expect.soft(await offStyle(page)).toEqual([])
  expect.soft(await violations(page)).toEqual([])
}

for (const size of SIZES)
  for (const { locale, colorScheme, m } of LANGUAGES) {
    const { width, height } = size.viewport
    const isWide = width >= 1024
    test.describe(`${width} × ${height}, ${locale}, ${colorScheme}`, () => {
      test.use({ ...size, ...WITHOUT_MOTION, locale, colorScheme })

      test('the animator', async ({ page }) => {
        await page.goto('/')
        const plot = page.getByRole('img', { name: m.plot })
        await expect(plot).toBeInViewport({ ratio: 1 })
        await expect(page.getByRole('slider', { name: m.time })).toBeInViewport({ ratio: 1 })
        await look(page)
        expect((await pictureOf(plot)).touchesItsSides()).toBe(false)
      })

      test('the functions, with a mistake in them', async ({ page }) => {
        test.fail(OLD && isWide, 'the keyboard cannot scroll the reference, and its heading skips a level')
        await page.goto(linkTo({ f: 'rect(t/T', g: '(t>0)*(t<T)*t/T' }))
        if (!isWide) await page.getByRole('button', { name: m.edit }).click()
        await expect(page.getByRole('textbox', { name: /^g\(t\)/ })).toBeInViewport({ ratio: 1 })
        await look(page, { covered: !isWide })
        await page.getByRole('button', { name: m.reference }).click()
        await expect(page.getByText('t > 0 ? t : 0')).toBeVisible()
        await look(page, { covered: true })
      })

      test('the guide', async ({ page }) => {
        test.fail(OLD && width > 800, 'the last number at the axis of t is cut off')
        await page.goto('/')
        await page.getByRole('tab', { name: m.guide }).click()
        for (const [i, name] of m.stepNames.entries()) {
          if (i) await page.getByRole('button', { name: m.next }).click()
          const plot = page.getByRole('img', { name: m.stepPlot(name) })
          await expect(plot).toBeInViewport({ ratio: 1 })
          await look(page)
          expect((await pictureOf(plot)).touchesItsSides()).toBe(false)
        }
      })

      test('the properties', async ({ page }) => {
        await page.goto('/')
        await page.getByRole('tab', { name: m.properties }).click()
        await expect(page.getByRole('heading', { name: m.propertiesTitle })).toBeInViewport({ ratio: 1 })
        await expect(page.getByRole('math').first()).toBeVisible()
        await look(page)
      })

      test('the settings', async ({ page }) => {
        await page.goto('/')
        await page.getByRole('button', { name: m.settings }).click()
        await expect(page.getByRole('button', { name: m.about })).toBeInViewport({ ratio: 1 })
        await look(page, { covered: true })
        await page.getByRole('button', { name: m.about }).click()
        await expect(page.getByRole('link', { name: m.sourceCode })).toBeInViewport({ ratio: 1 })
        await look(page, { covered: true })
      })

      test('what opens over the page: the examples, the speeds and a message', async ({ page }) => {
        await page.goto('/')
        await page.getByRole('tab', { name: m.guide }).click()
        await page.getByRole('button', { name: m.example('') }).click()
        await expect(page.getByRole('dialog').or(page.getByRole('menu')).or(page.getByRole('listbox'))).toBeVisible()
        await look(page, { covered: true })
        await page.keyboard.press('Escape')

        await page.getByRole('tab', { name: m.animator }).click()
        await page.getByRole('combobox', { name: m.speed }).or(page.getByRole('button', { name: m.speed })).click()
        await expect(page.getByText(/^0[.,]25/)).toBeVisible()
        await look(page, { covered: true })
        await page.keyboard.press('Escape')

        await page.evaluate(() => (navigator.clipboard.writeText = async () => {}))
        await page.getByRole('button', { name: m.copyLink }).click()
        await expect(page.getByText(m.linkCopied, { exact: true })).toBeVisible()
        await look(page, { covered: true })
      })
    })
  }

test('everything lies in a landmark, so that a screen reader can jump to it', async ({ page }) => {
  test.fail(OLD, 'the heading and the bar at the bottom of a phone lie outside')
  await page.setViewportSize(SIZES[0].viewport)
  await page.goto('/')
  for (const name of [de.guide, de.properties, de.animator]) {
    await page.getByRole('tab', { name }).click()
    expect(await outsideOfLandmarks(page)).toEqual([])
  }
})
