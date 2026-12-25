import sharp from "sharp";

import { movementOf, stillPictureOf } from "./pictures";
import {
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

test("dragging on the plot moves t under the pointer", async ({
  app,
  page,
}) => {
  await app.open();
  const { x, y, width, height } = (await app.plot.boundingBox())!;
  for (const share of [0.3, 0.5, 0.7]) {
    await page.mouse.move(x + share * width, y + height / 2);
    if (share === 0.3) await page.mouse.down();
    await eventually(async () =>
      Math.abs((await xOfT(app)) - share * width),
    ).toBeLessThan(2);
  }
  await page.mouse.up();
  await expect(app.play).toBeVisible();

  const released = await app.t.innerText();
  await page.mouse.move(x + 0.4 * width, y + height / 2);
  await expect(app.t).toHaveText(released);
});

test("a drag that leaves the plot goes on, up to the ends of the range", async ({
  app,
  page,
}) => {
  await app.open();
  const { x, y, width, height } = (await app.plot.boundingBox())!;
  await page.mouse.move(x + 0.5 * width, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width + 10, y - 60, { steps: 3 });
  await expect(app.t).toHaveText("t = 2,000 T");
  await page.mouse.move(0, y - 60, { steps: 3 });
  await expect(app.t).toHaveText("t = −2,000 T");
  await page.mouse.up();
});

test("dragging on the timeline moves t", async ({ app, page }) => {
  await app.open();
  const { x, y, width, height } = (await app.timeline.boundingBox())!;
  await page.mouse.move(x + 0.25 * width, y + height / 2);
  await page.mouse.down();
  await expect(app.t).toHaveText(/^t = −(1,00|0,99)\d T$/);
  await page.mouse.move(x + 0.75 * width, y + height / 2);
  await expect(app.t).toHaveText(/^t = (1,00|0,99)\d T$/);
  await page.mouse.up();
});

test("the keyboard plays, pauses, steps and jumps to the ends", async ({
  app,
  page,
}) => {
  await app.open();
  await expect(app.pause).toBeVisible();
  await page.keyboard.press("Space");
  await expect(app.play).toBeVisible();
  await page.keyboard.press("k");
  await expect(app.pause).toBeVisible();

  await page.keyboard.press("Home");
  await expect(app.t).toHaveText("t = −2,000 T");
  await expect(app.play).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(app.t).toHaveText("t = −1,960 T");
  await page.keyboard.press("Shift+ArrowRight");
  await expect(app.t).toHaveText("t = −1,760 T");
  await page.keyboard.press("ArrowLeft");
  await expect(app.t).toHaveText("t = −1,800 T");
  await page.keyboard.press("End");
  await expect(app.t).toHaveText("t = 2,000 T");
});

test("the keys are the browser’s with Ctrl, Alt or Meta, and those of a control that has the focus", async ({
  app,
  page,
}) => {
  await app.openAt(0.5);
  for (const key of [
    "Control+ArrowRight",
    "Alt+ArrowUp",
    "Meta+ArrowRight",
    "ArrowUp",
    "j",
  ])
    await page.keyboard.press(key);
  await expect(app.t).toHaveText("t = 0,000 T");

  await page.getByRole("button", { name: m.stepForward }).focus();
  await page.keyboard.press("Space");
  await expect(app.t).toHaveText("t = 0,040 T");
  await expect(app.play).toBeVisible();
});

test("typing in a field does not steer the player", async ({ app }) => {
  await app.openAt(0.5);
  await app.field("f").press("End");
  await app.field("f").pressSequentially(" +0");
  await app.field("f").press("Home");
  await app.field("f").press("ArrowRight");
  await expect(app.field("f")).toHaveValue("rect(t/T) +0");
  await expect(app.t).toHaveText("t = 0,000 T");
  await expect(app.play).toBeVisible();
});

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

test("what moves t far lets it glide, so that the eye can follow", async ({
  app,
  page,
}) => {
  await app.openAt(0.5);
  const { changes } = await movementOf(app.plot, () =>
    page.keyboard.press("End"),
  );
  expect(changes).toBeGreaterThan(1);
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

test("the guide builds up each step in motion", async ({ app, page }) => {
  await app.open();
  await app.goTo(m.guide);
  const plot = page.getByRole("img", { name: m.stepPlot("") });
  const finished = [await stillPictureOf(plot)];
  for (const step of ["Schritt 2", "Schritt 3", "Schritt 4"]) {
    const { last, changes } = await movementOf(plot, () =>
      page.getByRole("button", { name: step }).click(),
    );
    expect(changes).toBeGreaterThan(1);
    for (const earlier of finished) expect(last.equals(earlier)).toBe(false);
    finished.push(last);
  }
});

test("the plot is saved as an opaque picture of what is seen", async ({
  app,
  page,
}) => {
  await app.openAt(0.4);
  const seen = await stillPictureOf(app.plot);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: m.savePicture }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("faltung.png");

  const saved = sharp(await file.path());
  expect((await saved.metadata()).format).toBe("png");
  const { data, info } = await saved
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  expect(Math.abs(info.width - seen.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(info.height - seen.height)).toBeLessThanOrEqual(1);
  expect(
    data.filter((_, i) => i % 4 === 3).every((alpha) => alpha === 255),
  ).toBe(true);
  expect([...data.subarray(0, 3)]).toEqual(seen.rgb(0, 0));
});

test("light and dark follow the device at once, in the plot, too", async ({
  app,
  page,
}) => {
  await app.openAt(0.5);
  const light = await stillPictureOf(app.plot);
  await page.emulateMedia({ colorScheme: "dark" });
  await eventually(async () =>
    (await stillPictureOf(app.plot)).rgb(0, 0),
  ).toEqual([0, 0, 0]);
  await page.emulateMedia({ colorScheme: "light" });
  await eventually(async () =>
    (await stillPictureOf(app.plot)).equals(light),
  ).toBe(true);
});

test("the menu of examples stands in the header, and an example keeps T", async ({
  app,
  page,
}) => {
  await app.open({ f: "t", g: "t", T: "2", a: "-1", b: "1" });
  await page.getByRole("button", { name: m.examples }).click();
  await expect(page.getByRole("menuitemradio")).toHaveText([
    "Rechteck ∗ Rechteck",
    "Rechteck ∗ Dreieck",
    "Rechteck ∗ Exp-Abfall",
    "Exp-Abfall ∗ Rechteck",
    "Gauß ∗ Gauß",
    "Rampe ∗ Rechteck",
    "Sinus ∗ Rechteck",
    "Rechteck ∗ Doppelrechteck",
    "Sprung ∗ Dirac-Paar",
    "RC-Glied ∗ Sprung",
    "Rechteck ∗ Dirac-Kamm",
  ]);
  const checked = page.getByRole("menuitemradio", { checked: true });
  await expect(checked).toHaveCount(0);
  await page.getByRole("menuitemradio", { name: "Rechteck ∗ Dreieck" }).click();
  await app.expectFields({
    f: "rect(t/T)",
    g: "tri(t/T)",
    T: "2",
    a: "-2.5",
    b: "2.5",
  });
  await page.getByRole("button", { name: m.examples }).click();
  await expect(checked).toHaveText("Rechteck ∗ Dreieck");
});

test("the reference of the functions opens beside the fields", async ({
  app,
  page,
}) => {
  await app.open();
  await page.getByRole("button", { name: m.reference }).click();
  const reference = page.getByRole("dialog", { name: m.reference });
  await expect(reference.getByRole("row")).toHaveCount(12);
  await expect(reference.getByRole("row", { name: /^tri\(t\)/ })).toContainText(
    "Dreieck der Breite 2",
  );
  await page.keyboard.press("Escape");
  await expect(reference).toHaveCount(0);
});

test.describe("with reduced motion", () => {
  test.use(WITHOUT_MOTION);

  test("starts paused with something to see, jumps instead of gliding, and plays on request", async ({
    app,
    page,
  }) => {
    await app.open();
    await expect(app.play).toBeVisible();
    await expect(app.t).toHaveText("t = −0,300 T");
    await expectToStandStill(app);
    const { changes } = await movementOf(app.plot, () =>
      page.getByRole("button", { name: m.toStart }).click(),
    );
    expect(changes).toBe(1);
    await expect(app.t).toHaveText("t = −2,000 T");
    await app.play.click();
    await expectToMoveOn(app);
  });

  test("the guide shows each step finished at once", async ({ app, page }) => {
    await app.open();
    await app.goTo(m.guide);
    const plot = page.getByRole("img", { name: m.stepPlot("") });
    for (const step of ["Schritt 2", "Schritt 3", "Schritt 4"]) {
      const { changes } = await movementOf(plot, () =>
        page.getByRole("button", { name: step }).click(),
      );
      expect(changes).toBe(1);
    }
    expect(await numberIn(app.t)).toBe(0.4);
  });
});
