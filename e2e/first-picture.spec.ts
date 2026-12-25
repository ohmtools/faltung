import { readFileSync } from "node:fs";

import type { Page } from "@playwright/test";

import { expect, test } from "./app";
import { serve } from "./server";
import { de, en } from "./texts";

const SIZES = [
  { width: 390, height: 844 },
  { width: 640, height: 900 },
  { width: 1440, height: 900 },
  { width: 740, height: 360 },
];

/** Keeps the app's code back until the returned function is called */
async function openWithoutCode(page: Page, url = "/") {
  let release!: () => void;
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*.js", async (route) => {
    await released;
    await route.continue();
  });
  await page.goto(url, { waitUntil: "commit" });
  await expect(page.getByText("Faltung", { exact: true })).toBeVisible();
  return release;
}

/** Where each icon and each word is; the letters of formulas get their font later */
async function places(page: Page) {
  // WebKit's `fonts.ready` waits for the code as well.
  await page.waitForFunction(() => document.fonts.check("14px 'Geist Variable'"));
  return page.evaluate(() => {
    const found: string[] = [];
    const note = (name: string, { x, y, width, height }: DOMRect) => {
      if (width) found.push([name, ...[x, y, width, height].map(Math.round)].join(" "));
    };
    for (const icon of document.querySelectorAll("body svg"))
      note(/lucide-[\w-]+/.exec(icon.outerHTML)?.[0] ?? "logo", icon.getBoundingClientRect());
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      if (!/\w{3}/.test(texts.currentNode.nodeValue!)) continue;
      const range = document.createRange();
      range.selectNode(texts.currentNode);
      note(texts.currentNode.nodeValue!.trim(), range.getBoundingClientRect());
    }
    return found;
  });
}

for (const [locale, m] of [
  ["de-DE", de],
  ["en-US", en],
] as const)
  for (const viewport of SIZES)
    for (const reducedMotion of ["reduce", "no-preference"] as const)
      test.describe(`${locale}, ${viewport.width}×${viewport.height}, ${reducedMotion}`, () => {
        test.use({ locale, viewport, contextOptions: { reducedMotion } });

        test("the picture before the app's code is a part of what the app shows", async ({
          page,
        }) => {
          const release = await openWithoutCode(page);
          const before = await places(page);
          const words = [
            m.animator,
            m.guide,
            m.properties,
            reducedMotion === "reduce" ? m.play : m.pause,
          ];
          for (const word of words)
            expect(before.filter((place) => place.startsWith(word))).toHaveLength(1);
          release();
          await expect(page.getByRole("tab", { name: m.guide })).toBeVisible();
          await expect(page.locator("[data-shell-picture]")).toHaveCount(0);
          expect(await places(page)).toEqual(expect.arrayContaining(before));
        });
      });

test("under the server's rules the picture has the device's language and colours", async ({
  browser,
  baseURL,
}) => {
  const [, policy] = /^Content-Security-Policy = "(.*?); upgrade-insecure-requests"$/m.exec(
    readFileSync("static-web-server.toml", "utf8"),
  )!;
  await using app = await serve(baseURL!, { headers: { "content-security-policy": policy } });
  const context = await browser.newContext({ locale: "en-US", colorScheme: "dark" });
  const page = await context.newPage();
  const release = await openWithoutCode(page, app.url);
  await expect(page.locator("html")).toHaveClass("dark");
  await expect(page.getByText(en.guide, { exact: true })).toBeVisible();
  await expect(page.getByText(de.guide, { exact: true })).toBeHidden();
  release();
  await expect(page.getByRole("tab", { name: en.guide })).toBeVisible();
  await context.close();
});
