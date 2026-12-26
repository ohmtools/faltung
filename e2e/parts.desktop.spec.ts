import { expect, m, test } from "./app";

test.use({
  expectedErrors:
    /interactive-widget|Failed to load resource|net::|dynamically/,
});

test("a page whose code did not come is there once the connection is back", async ({
  app,
  page,
}) => {
  let isDown = true;
  let refused = 0;
  await page.route(/assets\/properties-/, (route) => {
    if (!isDown) return route.continue();
    refused++;
    return route.abort();
  });
  await app.open();
  await page.getByRole("tab", { name: m.properties }).click();
  await expect.poll(() => refused).toBeGreaterThan(0);
  await app.goTo(m.animator);
  await expect(app.plot).toBeVisible();
  isDown = false;
  await app.goTo(m.properties);
  await expect(page.getByRole("heading", { name: "Kommutativ" })).toBeVisible();
});
