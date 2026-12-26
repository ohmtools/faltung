import { expect, m, test } from "./app";
import { outsideOfLandmarks } from "./look-checks";
import { movementOf } from "./pictures";

test("on another page the keys do not steer the player", async ({
  app,
  page,
}) => {
  await app.openAt(0.5);
  await app.goTo(m.properties);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  for (const key of ["Space", "ArrowRight", "End"])
    await page.keyboard.press(key);
  await app.goTo(m.animator);
  await expect(app.t).toHaveText("t = 0,000 T");
  await expect(app.play).toBeVisible();
});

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

test("the scale of the plot glides when the functions change", async ({
  app,
}) => {
  await app.openAt(0.5);
  await app.field("f").focus();
  const { changes } = await movementOf(app.plot, () =>
    app.field("f").fill("3 rect(t/T)"),
  );
  expect(changes).toBeGreaterThan(1);
});

test("everything lies in a landmark, so that a screen reader can jump to it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  for (const name of [m.guide, m.properties, m.animator]) {
    await page.getByRole("tab", { name }).click();
    expect(await outsideOfLandmarks(page)).toEqual([]);
  }
});
