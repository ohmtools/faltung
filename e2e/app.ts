import { expect, test as base, type Locator, type Page } from '@playwright/test'

import { de as m } from '../src/messages'

export { expect, m }

type Functions = { f: string; g: string; T?: string; a?: string; b?: string }

export class App {
  readonly page: Page
  private readonly isPhone: boolean
  readonly plot: Locator
  readonly timeline: Locator
  readonly t: Locator
  readonly result: Locator
  readonly play: Locator
  readonly pause: Locator
  private readonly edit: Locator
  private readonly editor: Locator

  constructor(page: Page, isPhone: boolean) {
    this.page = page
    this.isPhone = isPhone
    this.plot = page.getByRole('img', { name: m.plotLabel })
    this.timeline = page.getByRole('slider', { name: m.time })
    // The hidden guide shows its own t
    this.t = page.getByText(/^t = \S+ T$/).filter({ visible: true })
    this.result = page.getByText(/^\(f∗g\)\(t\) = \S+( T)?$/)
    this.play = page.getByRole('button', { name: m.play })
    this.pause = page.getByRole('button', { name: m.pause })
    this.edit = page.getByRole('button', { name: m.edit })
    this.editor = page.getByRole('dialog', { name: m.functionsTitle })
  }

  async open(functions?: Functions) {
    await this.page.goto(functions ? `/#${new URLSearchParams(functions)}` : '/')
    await expect(this.plot).toBeVisible()
  }

  /** Paused `share` of the way from the start to the end */
  async openPausedAt(share: number, functions?: Functions) {
    await this.open(functions)
    await this.timeline.fill(String(share * 1000))
    await expect(this.play).toBeVisible()
    await picture(this.plot, 'still')
  }

  /** The curve of f∗g behind the timeline */
  resultCurve(): Promise<string> {
    return this.timeline.evaluate((slider) => slider.parentElement!.querySelector('svg path')!.getAttribute('d')!)
  }

  async goTo(page: string) {
    await this.page.getByRole('tab', { name: page }).click()
    await expect(this.page.getByRole('tab', { name: page })).toHaveAttribute('aria-selected', 'true')
  }

  /** On the phone the fields are in a drawer, elsewhere always on the page */
  async openEditor() {
    if (!this.isPhone) return
    await this.edit.click()
    await expect(this.editor).toBeVisible()
  }

  async closeEditor() {
    if (!this.isPhone) return
    const aboveTheDrawer = { x: 195, y: 20 }
    await this.page.touchscreen.tap(aboveTheDrawer.x, aboveTheDrawer.y)
    await expect(this.editor).toBeHidden()
  }

  field(name: 'f' | 'g' | 'T' | 'from' | 'to') {
    const label = { f: /^f\(t\)/, g: /^g\(t\)/, T: /^T$/, from: /^Von/, to: /^Bis/ }[name]
    return this.page.getByRole('textbox', { name: label })
  }

  async expectFields(expected: Required<Functions>) {
    await this.openEditor()
    await expect(this.field('f')).toHaveValue(expected.f)
    await expect(this.field('g')).toHaveValue(expected.g)
    await expect(this.field('T')).toHaveValue(expected.T)
    await expect(this.field('from')).toHaveValue(expected.a)
    await expect(this.field('to')).toHaveValue(expected.b)
    await this.closeEditor()
  }

  async chooseExample(name: string) {
    if (this.isPhone) {
      await this.openEditor()
      await this.editor.getByRole('button', { name }).click()
      await this.closeEditor()
    } else {
      await this.page.getByRole('button', { name: m.examples }).click()
      await this.page.getByRole('menuitem', { name }).click()
    }
  }
}

export const test = base.extend<{ app: App; failOnErrors: void }>({
  app: async ({ page, isMobile }, provide) => provide(new App(page, isMobile)),
  failOnErrors: [
    async ({ page }, provide) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.stack ?? error.message))
      page.on('console', (message) => {
        // WebKit does not know this part of the viewport yet
        if (message.type() === 'error' && !/interactive-widget/.test(message.text())) errors.push(message.text())
      })
      await provide()
      expect(errors, 'errors in the console').toEqual([])
    },
    { auto: true },
  ],
})

/** Playwright's own `expect.poll` soon waits a second between two looks */
export function eventually<T>(read: () => Promise<T>) {
  return expect.poll(read, { intervals: [50] })
}

export async function numberIn(text: Locator): Promise<number> {
  const number = /= (\S+)/.exec(await text.innerText())?.[1] ?? ''
  return Number(number.replace('−', '-').replace(',', '.'))
}

/** How far t gets within 30 frames; that it starts again at the end does not count */
export function distanceIn30Frames(t: Locator): Promise<number> {
  return t.evaluate(async (element) => {
    const read = () => Number(/= (\S+)/.exec(element.textContent)![1].replace('−', '-').replace(',', '.'))
    let distance = 0
    let last = read()
    for (let i = 0; i < 30; i++) {
      await new Promise(requestAnimationFrame)
      const now = read()
      distance += Math.max(0, now - last)
      last = now
    }
    return distance
  })
}

async function watchPixels(element: Element, { change, stillFrames }: { change: boolean; stillFrames: number }) {
  const canvas = element as HTMLCanvasElement
  const checksum = () => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
    return new Uint32Array(data.buffer).reduce((sum, pixel) => (Math.imul(sum, 31) + pixel) | 0, 0)
  }
  let last = checksum()
  let changes = 0
  for (let same = 0; same < stillFrames || (change && changes === 0); ) {
    await new Promise(requestAnimationFrame)
    const now = checksum()
    if (now === last) same++
    else [same, changes] = [0, changes + 1]
    last = now
  }
  return { last, changes }
}

/** A checksum of the drawn pixels; `still` waits until they have been the same for a while */
export async function picture(plot: Locator, when: 'now' | 'still' = 'now'): Promise<number> {
  const stillFrames = when === 'still' ? 10 : 0
  return (await plot.evaluate(watchPixels, { change: false, stillFrames })).last
}

/** How often the picture changes after `action` until it stands still, and what it is then */
export async function movement(plot: Locator, action: () => Promise<void>) {
  const canvas = (await plot.elementHandle())!
  // Movements start so gently that the red line needs up to 20 frames for its first pixel
  const stillFrames = 30
  const [watched] = await Promise.all([
    canvas.evaluate(watchPixels, { change: true, stillFrames }),
    action(),
  ])
  return watched
}

/** How far from the plot's left edge its red line stands */
export function redLineX(plot: Locator): Promise<number> {
  return plot.evaluate((element) => {
    const canvas = element as HTMLCanvasElement
    const { data, width, height } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
    const redInColumn = Array.from({ length: width }, () => 0)
    for (let i = 0; i < width * height; i++) {
      const [r, g, b] = data.subarray(4 * i, 4 * i + 3)
      const isRedNotOrange = r > 180 && g < 90 && Math.abs(g - b) < 20
      if (isRedNotOrange) redInColumn[i % width]++
    }
    const most = Math.max(...redInColumn)
    return most < height / 2 ? NaN : (redInColumn.indexOf(most) * canvas.clientWidth) / width
  })
}

export async function expectToStandStill(app: App) {
  const [t, drawn] = [await app.t.innerText(), await picture(app.plot)]
  await app.page.evaluate(async () => {
    for (let i = 0; i < 20; i++) await new Promise(requestAnimationFrame)
  })
  expect(await app.t.innerText()).toBe(t)
  expect(await picture(app.plot)).toBe(drawn)
}

export async function expectToMoveOn(app: App) {
  for (let i = 0; i < 3; i++) {
    const [t, drawn] = [await numberIn(app.t), await picture(app.plot)]
    await eventually(() => numberIn(app.t)).toBeGreaterThan(t)
    await eventually(() => picture(app.plot)).not.toBe(drawn)
  }
}
