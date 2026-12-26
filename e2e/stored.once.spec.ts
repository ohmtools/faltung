import type { Page } from "@playwright/test";

import { expect, expectLanguage, test, WITHOUT_MOTION } from "./app";

test.use(WITHOUT_MOTION);

const store = (page: Page, entries: Record<string, string>) =>
  page.addInitScript((entries) => {
    if (sessionStorage.getItem("stored")) return;
    sessionStorage.setItem("stored", "1");
    for (const [key, value] of Object.entries(entries))
      localStorage.setItem(key, value);
  }, entries);

test("a chosen language of an earlier version stays", async ({ page }) => {
  await store(page, { "faltung-locale": "en" });
  await page.goto("/");
  await expectLanguage(page, "en");
});

for (const junk of ["fr", "", '"en"', "{}"])
  test(`the stored language ${JSON.stringify(junk)} counts as none`, async ({
    page,
  }) => {
    await store(page, { "faltung-locale": junk });
    await page.goto("/");
    await expectLanguage(page, "de");
  });

test.describe("on a dark device", () => {
  test.use({ colorScheme: "dark" });

  test("the theme once chosen in an earlier version no longer counts", async ({
    page,
  }) => {
    await store(page, { "faltung-theme": "light" });
    await page.goto("/");
    const ground = await page
      .locator("body")
      .evaluate((body) => getComputedStyle(body).backgroundColor);
    expect(
      Math.max(
        ...ground
          .match(/[\d.]+/g)!
          .slice(0, 3)
          .map(Number),
      ),
    ).toBeLessThan(60);
  });
});

for (const [locale, language] of [
  ["en-US", "en"],
  ["de-AT", "de"],
  ["fr-FR", "en"],
] as const)
  test.describe(`on a device in ${locale}`, () => {
    test.use({ locale });
    test(`speaks ${language}`, async ({ page }) => {
      await page.goto("/");
      await expectLanguage(page, language);
    });
  });

test("takes the first of the device’s languages that it speaks", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "languages", {
      value: ["fr-FR", "de-CH", "en-GB"],
    }),
  );
  await page.goto("/");
  await expectLanguage(page, "de");
});
