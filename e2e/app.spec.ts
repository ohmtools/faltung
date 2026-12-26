import { expect, m, test } from "./app";

test("the language changes, stays and leaves the functions", async ({
  app,
  page,
  isMobile,
}) => {
  await app.open({ f: "tri(t/T)", g: "rect(t/T)", T: "1", a: "-3", b: "3" });
  await page.getByRole("button", { name: m.settings }).click();
  if (isMobile) await page.getByRole("button", { name: m.general }).click();
  await page.getByRole("tab", { name: "English" }).click();

  for (const again of [false, true]) {
    if (again) await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(app.t).toHaveText(/^t = −?\d\.\d{3} T$/);
    expect(
      await page.evaluate(() => localStorage.getItem("faltung-locale")),
    ).toBe("en");
  }
  expect(new URLSearchParams(new URL(page.url()).hash.slice(1)).get("f")).toBe(
    "tri(t/T)",
  );
});

test("settings that cover the animator pause it, and it plays on after them", async ({
  app,
  page,
  isMobile,
}) => {
  await app.open();
  await expect(app.pause).toBeVisible();
  await page.getByRole("button", { name: m.settings }).click();
  const settings = page
    .getByRole("region", { name: m.settings })
    .or(page.getByRole("dialog", { name: m.settings }));
  await expect(settings).toBeVisible();
  if (!isMobile) {
    // The dialog of a wide screen leaves the plot in sight
    const t = await app.t.innerText();
    await expect(app.t).not.toHaveText(t);
  }
  await page.keyboard.press("Escape");
  await expect(settings).toHaveCount(0);
  await expect(app.pause).toBeVisible();
  const t = await app.t.innerText();
  await expect(app.t).not.toHaveText(t);
});
