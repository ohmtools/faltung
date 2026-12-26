import { expect, expectLanguage, m, test, WITHOUT_MOTION } from "./app";

test.use(WITHOUT_MOTION);

test("works where the browser stores nothing", async ({ app, page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("", "SecurityError");
      },
    }),
  );
  await app.openAt(0.5);
  await expectLanguage(page, "de");
  await page.getByRole("button", { name: m.settings }).click();
  await page.getByRole("tab", { name: "English" }).click();
  await page.keyboard.press("Escape");
  await expect(app.t).toBeVisible();
});

test("a language chosen in one tab changes the others", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expectLanguage(page, "de");
  const other = await context.newPage();
  await other.goto("/");
  await other.getByRole("button", { name: m.settings }).click();
  await other.getByRole("tab", { name: "English" }).click();
  await expectLanguage(other, "en");
  await expectLanguage(page, "en");
});
