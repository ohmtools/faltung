import { eventually, expect, numberIn, test } from "./app";

test("begins anew after the end", async ({ app }) => {
  await app.openAt(1);
  await expect(app.t).toHaveText("t = 2,000 T");
  await app.play.click();
  await eventually(() => numberIn(app.t)).toBeLessThan(0);
  await expect(app.pause).toBeVisible();
});

test("at normal speed the whole range takes 12 seconds", async ({
  app,
  page,
}) => {
  await page.clock.install({ time: 0 });
  await app.open({ f: "rect(t/T)", g: "rect(t/T)", a: "-60", b: "60" });
  // The page's own clock: a browser that drops frames would play slower
  await page.clock.pauseAt(60_000);
  const from = await numberIn(app.t);
  await page.clock.runFor(3000);
  const moved = (await numberIn(app.t)) - from;
  expect((3 * 120) / ((moved + 120) % 120)).toBeCloseTo(12, 1);
});

test("the numbers that run are not read out", async ({ app }) => {
  await app.open();
  for (const value of [app.t, app.result]) {
    const politeness = await value.evaluate((element) => {
      const region = element.closest(
        "[aria-live], [role=status], [role=log], [role=alert], [role=timer], output",
      );
      return region
        ? (region.getAttribute("aria-live") ?? region.tagName)
        : "off";
    });
    expect(politeness).toBe("off");
  }
});
