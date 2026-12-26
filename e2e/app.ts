import {
  expect,
  test as base,
  type Locator,
  type Page,
} from "@playwright/test";

import { lineOfT, pictureOf } from "./pictures";
import { de as m, en } from "./texts";

export { expect, m };

export type Functions = {
  f: string;
  g: string;
  T?: string;
  a?: string;
  b?: string;
};

export const linkTo = (functions: Functions) =>
  `/#${new URLSearchParams(functions)}`;

export const shown = (value: number) =>
  value.toFixed(3).replace("-", "−").replace(".", ",");

export class App {
  readonly page: Page;
  private readonly isPhone: boolean;
  readonly plot: Locator;
  readonly timeline: Locator;
  readonly t: Locator;
  readonly result: Locator;
  readonly play: Locator;
  readonly pause: Locator;
  private readonly editor: Locator;
  private start = "";

  constructor(page: Page, isPhone: boolean) {
    this.page = page;
    this.isPhone = isPhone;
    this.plot = page.getByRole("img", { name: m.plot });
    this.timeline = page.getByRole("slider", { name: m.time });
    // Another page of the app may have a t of its own, out of sight
    this.t = page.getByText(/^t = \S+ T$/).filter({ visible: true });
    this.result = page.getByText(/^\(f∗g\)\(t\) = \S+( T)?$/);
    this.play = page.getByRole("button", { name: m.play, exact: true });
    this.pause = page.getByRole("button", { name: m.pause, exact: true });
    this.editor = page.getByRole("dialog", { name: m.functions });
  }

  async open(functions?: Functions) {
    this.start = `t = ${shown(Number(functions?.a ?? -2))} T`;
    await this.page.goto(functions ? linkTo(functions) : "/");
    await expect(this.plot).toBeVisible();
  }

  async openAt(share: number, functions?: Functions) {
    await this.open(functions);
    await this.goToShare(share);
  }

  /** Paused, `share` of the way from the start to the end; the keys go in steps of a twentieth */
  async goToShare(share: number) {
    await this.page.evaluate(() =>
      (document.activeElement as HTMLElement | null)?.blur(),
    );
    await this.page.keyboard.press("Home");
    await expect(this.t).toHaveText(this.start);
    for (let i = 0; i < Math.round(20 * share); i++)
      await this.page.keyboard.press("Shift+ArrowRight");
  }

  async goTo(page: string) {
    const tab = this.page.getByRole("tab", { name: page });
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true");
  }

  /** Without the hidden text in which UI SDK says the same to screen readers for some seconds */
  toast(text: string) {
    return this.page
      .locator("body > :not([data-ui-sdk-announcer])")
      .getByText(text, { exact: true });
  }

  /** On a phone the fields are in a drawer, on a wide screen always on the page */
  async openEditor() {
    if (!this.isPhone) return;
    await this.page.getByRole("button", { name: m.edit }).click();
    await expect(this.editor).toBeVisible();
  }

  async closeEditor() {
    if (!this.isPhone) return;
    const aboveTheDrawer = { x: 195, y: 20 };
    await this.page.touchscreen.tap(aboveTheDrawer.x, aboveTheDrawer.y);
    await expect(this.editor).toBeHidden();
  }

  field(name: "f" | "g" | "T" | "from" | "to") {
    const label = {
      f: /^f\(t\)/,
      g: /^g\(t\)/,
      T: /^T$/,
      from: m.from,
      to: m.to,
    }[name];
    return this.page.getByRole("textbox", { name: label });
  }

  async expectFields(expected: Required<Functions>) {
    await this.openEditor();
    await expect(this.field("f")).toHaveValue(expected.f);
    await expect(this.field("g")).toHaveValue(expected.g);
    await expect(this.field("T")).toHaveValue(expected.T);
    await expect(this.field("from")).toHaveValue(expected.a);
    await expect(this.field("to")).toHaveValue(expected.b);
    await this.closeEditor();
  }

  async chooseExampleInEditor(name: string) {
    await this.editor.getByRole("button", { name }).click();
  }

  async chooseExample(name: string) {
    if (this.isPhone) {
      await this.openEditor();
      await this.chooseExampleInEditor(name);
      await this.closeEditor();
    } else {
      await this.page.getByRole("button", { name: m.examples }).click();
      await this.page.getByRole("menuitemradio", { name }).click();
    }
  }
}

/** What the browsers warn of themselves, not Solid or UI SDK */
const OF_BROWSERS =
  /^(\[JavaScript Warning: |Error with Permissions-Policy header: |Service Worker registration blocked by Playwright|The resource \S+ was preloaded using link preload)/;

export const test = base.extend<{
  app: App;
  expectedErrors: RegExp;
  failOnErrors: void;
}>({
  app: async ({ page, hasTouch }, provide) => provide(new App(page, hasTouch)),
  // WebKit does not know this part of the viewport yet
  expectedErrors: [/interactive-widget/, { option: true }],
  failOnErrors: [
    async ({ page, expectedErrors }, provide) => {
      const errors: string[] = [];
      page.on("pageerror", (error) =>
        errors.push(error.stack || String(error)),
      );
      page.on("console", (message) => {
        if (
          ["error", "warning"].includes(message.type()) &&
          !OF_BROWSERS.test(message.text()) &&
          !expectedErrors.test(message.text())
        )
          errors.push(message.text());
      });
      await provide();
      expect(errors, "errors and warnings in the console").toEqual([]);
    },
    { auto: true },
  ],
});

/** For tests of what is there, not of how it comes: t jumps, and the app starts paused */
export const WITHOUT_MOTION = {
  contextOptions: { reducedMotion: "reduce" },
} as const;

/** Playwright's own `expect.poll` soon waits a second between two looks */
export function eventually<T>(read: () => Promise<T>) {
  return expect.poll(read, { intervals: [50] });
}

export const expectLanguage = async (page: Page, language: "de" | "en") => {
  await expect(page.locator("html")).toHaveAttribute("lang", language);
  await expect(
    page.getByRole("slider", { name: (language === "de" ? m : en).time }),
  ).toBeVisible();
};

const parse = (text: string) =>
  Number(/= (\S+)/.exec(text)![1].replace("−", "-").replace(",", "."));

export const numberIn = async (text: Locator) => parse(await text.innerText());

export const xOfT = async (app: App) => lineOfT(await pictureOf(app.plot));

/** How far t gets within 30 frames; that it starts again at the end does not count */
export async function distanceIn30Frames(t: Locator): Promise<number> {
  const texts = await t.evaluate(async (element) => {
    const seen = [element.textContent!];
    for (let i = 0; i < 30; i++) {
      await new Promise(requestAnimationFrame);
      seen.push(element.textContent!);
    }
    return seen;
  });
  return texts
    .map(parse)
    .reduce(
      (sum, now, i, all) => sum + (i ? Math.max(0, now - all[i - 1]) : 0),
      0,
    );
}

export async function expectToStandStill(app: App) {
  const [t, drawn] = [await app.t.innerText(), await pictureOf(app.plot)];
  await app.page.evaluate(async () => {
    for (let i = 0; i < 20; i++) await new Promise(requestAnimationFrame);
  });
  expect(await app.t.innerText()).toBe(t);
  expect((await pictureOf(app.plot)).equals(drawn)).toBe(true);
}

export async function expectToMoveOn(app: App) {
  for (let i = 0; i < 3; i++) {
    const [t, drawn] = [await numberIn(app.t), await pictureOf(app.plot)];
    await eventually(() => numberIn(app.t)).toBeGreaterThan(t);
    await eventually(async () =>
      (await pictureOf(app.plot)).equals(drawn),
    ).toBe(false);
  }
}
