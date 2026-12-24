import { de, en } from '../src/messages'
import { expect, test } from './app'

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

for (const size of SIZES) {
  for (const { locale, colorScheme, m } of LANGUAGES) {
    const { width, height } = size.viewport
    test.describe(`${width} × ${height}, ${locale}, ${colorScheme}`, () => {
      test.use({ ...size, locale, colorScheme })

      test('every page opens and none scrolls', async ({ page }) => {
        const expectNoScrolling = async () => {
          const { width, height } = await page.evaluate(() => {
            const { scrollWidth, scrollHeight } = document.documentElement
            return { width: scrollWidth, height: scrollHeight }
          })
          expect({ width, height }).toEqual(size.viewport)
        }
        await page.goto('/')
        await expect(page.getByRole('img', { name: m.plotLabel })).toBeInViewport({ ratio: 1 })
        await expect(page.getByRole('slider', { name: m.time })).toBeInViewport({ ratio: 1 })
        await expectNoScrolling()

        await page.getByRole('tab', { name: m.pageGuide }).click()
        await expect(page.getByRole('button', { name: m.next })).toBeInViewport({ ratio: 1 })
        await expectNoScrolling()

        await page.getByRole('tab', { name: m.pageProperties }).click()
        await expect(page.getByRole('heading', { name: m.propertiesTitle })).toBeInViewport({ ratio: 1 })
        await expectNoScrolling()

        await page.getByRole('button', { name: m.settings }).click()
        await expect(page.getByRole('button', { name: m.about })).toBeInViewport({ ratio: 1 })
        await expectNoScrolling()
      })
    })
  }
}
