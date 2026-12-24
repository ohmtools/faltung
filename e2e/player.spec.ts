import { lineOfT, pictureOf, stillPictureOf } from "./pictures";
import {
  distanceIn30Frames,
  eventually,
  expect,
  expectToMoveOn,
  expectToStandStill,
  m,
  numberIn,
  test,
  WITHOUT_MOTION,
  xOfT,
} from "./app";

const entry = (isPhone: boolean) => (isPhone ? "button" : "option");

test("plays by itself, stands still when paused and plays on from there", async ({ app }) => {
  await app.open();
  await expectToMoveOn(app);

  await app.pause.click();
  await expect(app.play).toBeVisible();
  await expectToStandStill(app);

  const pausedAt = await numberIn(app.t);
  await app.play.click();
  await expect(app.pause).toBeVisible();
  await expectToMoveOn(app);
  expect(await numberIn(app.t)).toBeGreaterThan(pausedAt);
});

test("begins anew after the end", async ({ app }) => {
  await app.openAt(1);
  await expect(app.t).toHaveText("t = 2,000 T");
  await app.play.click();
  await eventually(() => numberIn(app.t)).toBeLessThan(0);
  await expect(app.pause).toBeVisible();
});

test("a press on the timeline goes there and pauses", async ({ app, isMobile }) => {
  await app.open();
  const { width, height } = (await app.timeline.boundingBox())!;
  const position = { x: width / 2, y: height / 2 };
  if (isMobile) await app.timeline.tap({ position });
  else await app.timeline.click({ position });
  await expect(app.t).toHaveText(/^t = −?0,00\d T$/);
  await expect(app.play).toBeVisible();
});

test("the focused timeline answers to the keys of a slider and says t", async ({ app }) => {
  await app.open();
  await app.timeline.press("End");
  await expect(app.t).toHaveText("t = 2,000 T");
  await expect(app.timeline).toHaveAttribute("aria-valuetext", /^t = 2,000 T/);
  await expect(app.play).toBeVisible();
  await app.timeline.press("ArrowLeft");
  await eventually(() => numberIn(app.t)).toBeLessThan(2);
  expect(await numberIn(app.t)).toBeGreaterThan(1.9);
  await app.timeline.press("Home");
  await expect(app.t).toHaveText("t = −2,000 T");
});

test("the speed changes how fast t moves", async ({ app, page, isMobile }) => {
  await app.open();
  const speed = page.getByRole("combobox", { name: m.speed });
  await expect(speed).toContainText("1×");
  await speed.click();
  for (const choice of ["0,25×", "0,5×", "1×", "2×", "4×"])
    await expect(page.getByRole(entry(isMobile), { name: choice, exact: true })).toBeVisible();
  await page.keyboard.press("Escape");

  const distanceAt = async (chosen: string) => {
    await speed.click();
    await page.getByRole(entry(isMobile), { name: chosen, exact: true }).click();
    await expect(speed).toContainText(chosen);
    return distanceIn30Frames(app.t);
  };
  const slow = await distanceAt("0,25×");
  const fast = await distanceAt("4×");
  expect(slow).toBeGreaterThan(0);
  expect(fast).toBeGreaterThan(4 * slow);
});

test("at normal speed the whole range takes 12 seconds", async ({ app, page }) => {
  await app.open({ f: "rect(t/T)", g: "rect(t/T)", a: "-60", b: "60" });
  const look = async () => [await numberIn(app.t), await page.evaluate(() => performance.now())];
  const [from, began] = await look();
  await eventually(() => numberIn(app.t)).toBeGreaterThan(from + 20);
  const [to, ended] = await look();
  const seconds = ((ended - began) / 1000 / (to - from)) * 120;
  expect(seconds).toBeGreaterThan(11);
  // Slower where the browser drops frames: after a gap t goes on from where it was
  expect(seconds).toBeLessThan(18);
});

test("stops on another page and plays on after coming back", async ({ app }) => {
  await app.open();
  await expectToMoveOn(app);
  await app.goTo(m.properties);
  await app.goTo(m.animator);
  await expect(app.pause).toBeVisible();
  await expectToMoveOn(app);

  await app.pause.click();
  const t = await app.t.innerText();
  await app.goTo(m.properties);
  await app.goTo(m.animator);
  await expect(app.play).toBeVisible();
  await expect(app.t).toHaveText(t);
});

test("the numbers that run are not read out", async ({ app }) => {
  await app.open();
  for (const value of [app.t, app.result]) {
    const politeness = await value.evaluate((element) => {
      const region = element.closest(
        "[aria-live], [role=status], [role=log], [role=alert], [role=timer], output",
      );
      return region ? (region.getAttribute("aria-live") ?? region.tagName) : "off";
    });
    expect(politeness).toBe("off");
  }
});

test.describe("without motion", () => {
  test.use(WITHOUT_MOTION);

  test("the values and the red line are where t is", async ({ app }) => {
    await app.openAt(0);
    const left = await xOfT(app);
    await app.goToShare(1);
    const right = await xOfT(app);
    expect(right - left).toBeGreaterThan((await app.plot.boundingBox())!.width / 2);

    await app.goToShare(0.5);
    await expect(app.t).toHaveText("t = 0,000 T");
    await eventually(() => numberIn(app.result)).toBeCloseTo(1, 1);
    expect(Math.abs((await xOfT(app)) - (left + right) / 2)).toBeLessThan(2);

    await app.goToShare(0.35);
    await expect(app.t).toHaveText("t = −0,600 T");
    await eventually(() => numberIn(app.result)).toBeCloseTo(0.4, 1);
    await expect(app.timeline).toHaveAttribute("aria-valuetext", /^t = −0,600 T/);
    expect(Math.abs((await xOfT(app)) - (left + 0.35 * (right - left)))).toBeLessThan(2);
  });

  test("the timeline shows the curve of the result with t in it", async ({ app }) => {
    await app.openAt(0.75);
    const { width, height } = (await app.timeline.boundingBox())!;
    const picture = await pictureOf(app.timeline);
    const x = lineOfT(picture);
    expect(Math.abs(x - 0.75 * width)).toBeLessThan(3);

    const curve = [
      ...picture.spots("result", { to: x - 3 }),
      ...picture.spots("rest", { from: x + 3, to: width - 3 }),
    ];
    const top = curve.reduce((a, b) => (b.y < a.y ? b : a));
    expect(Math.abs(top.x - width / 2)).toBeLessThan(0.03 * width);
    expect(top.y).toBeLessThan(height / 3);
    expect(
      Math.min(...curve.filter((spot) => spot.x > 3 && spot.x < 0.2 * width).map(({ y }) => y)),
    ).toBeGreaterThan(height / 2);
  });

  test("steps back and forth and returns to the start", async ({ app, page }) => {
    await app.openAt(0.5);
    const before = await stillPictureOf(app.plot);

    await page.getByRole("button", { name: m.stepForward }).click();
    await expect(app.t).toHaveText("t = 0,040 T");
    await eventually(() => numberIn(app.result)).toBeCloseTo(0.96, 2);
    expect((await pictureOf(app.plot)).equals(before)).toBe(false);

    await page.getByRole("button", { name: m.stepBack }).click();
    await expect(app.t).toHaveText("t = 0,000 T");
    await eventually(async () => (await pictureOf(app.plot)).equals(before)).toBe(true);

    await page.getByRole("button", { name: m.toStart }).click();
    await expect(app.t).toHaveText("t = −2,000 T");
    await expect(app.result).toHaveText("(f∗g)(t) = 0,000 T");
  });
});
