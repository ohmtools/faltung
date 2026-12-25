import { expect, m, test } from "./app";

test("a property opens in the animator", async ({ app, page }) => {
  await app.open({ f: "sin(t)", g: "rect(t)" });
  await app.goTo(m.properties);
  await expect(page.getByRole("heading", { level: 3 })).toHaveText([
    "Kommutativ",
    "Assoziativ",
    "Distributiv",
    "Neutrales Element",
    "Verschiebung",
    "Faltungssatz",
    "Rechteck ∗ Rechteck",
    "Integral",
  ]);
  await page.getByRole("button", { name: m.showInAnimator }).click();
  await expect(app.plot).toBeVisible();
  await expect(app.pause).toBeVisible();
  await app.expectFields({
    f: "rect(t/T)",
    g: "rect(t/T)",
    T: "1",
    a: "-2",
    b: "2",
  });
});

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

test("“About” says which version this is and where its source is", async ({
  app,
  page,
}) => {
  await app.open();
  await page.getByRole("button", { name: m.settings }).click();
  await page.getByRole("button", { name: m.about }).click();
  await expect(page.getByText(/^v\d+\.\d+\.\d+$/).last()).toBeVisible();
  await expect(page.getByRole("link", { name: m.sourceCode })).toHaveAttribute(
    "href",
    "https://github.com/ohmtools/faltung",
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
