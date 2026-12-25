import { gzipSync } from "node:zlib";

import type { Page } from "@playwright/test";

import { expect, m, test } from "./app";

/** What the first version took, compressed; a later one may only need less */
const MOST_KB = 353;

const isKatex = (code: string) => code.includes("KaTeX parse error");
const isItsStyle = (code: string) =>
  /font-family:\s*"?KaTeX/.test(code) && !/Geist/.test(code);

test("what the plot needs is small", async ({ app, page }) => {
  const sizes: Promise<[string, number]>[] = [];
  page.on("response", (response) => {
    if (!/\.(js|css)$/.test(new URL(response.url()).pathname)) return;
    sizes.push(
      response.body().then((body) => {
        const code = body.toString();
        return [
          response.url(),
          isKatex(code) || isItsStyle(code) ? 0 : gzipSync(body).length / 1000,
        ];
      }),
    );
  });
  await app.open();
  await page.waitForLoadState("networkidle");
  const loaded = await Promise.all(sizes);
  const sum = loaded.reduce((sum, [, size]) => sum + size, 0);
  expect(sum, JSON.stringify(loaded)).toBeLessThan(MOST_KB);
});

/** Answers for the library of the formulas only what `answer` says */
const insteadOfKatex = (page: Page, answer: () => Promise<"abort" | "go on">) =>
  page.route("**/*.js", async (route) => {
    const response = await route.fetch();
    if (isKatex(await response.text()) && (await answer()) === "abort")
      await route.abort();
    else await route.fulfill({ response });
  });

test("everything but the formulas is there before the library that sets them", async ({
  app,
  page,
}) => {
  let release!: () => void;
  const released = new Promise<void>((resolve) => (release = resolve));
  await insteadOfKatex(page, async () => {
    await released;
    return "go on";
  });
  // In WebKit the page has not loaded as long as the library is held back.
  await page.goto("/", { waitUntil: "commit" });
  await expect(app.plot).toBeVisible();
  await expect(app.pause).toBeVisible();
  await app.goTo(m.properties);
  await expect(page.getByRole("heading", { name: "Kommutativ" })).toBeVisible();
  release();
  await expect(page.getByRole("math").first()).toBeVisible();
});

test.describe("without the library", () => {
  test.use({ expectedErrors: /interactive-widget|Failed to load resource/ });

  test("the formulas are there as they are written", async ({ app, page }) => {
    await insteadOfKatex(page, async () => "abort");
    await app.open();
    await app.goTo(m.properties);
    await expect(page.getByText(/f\s*\*\s*g\s*=\s*g\s*\*\s*f/)).toBeVisible();
  });
});
