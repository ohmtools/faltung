import { pictureOf, stillPictureOf } from "./pictures";
import { eventually, expect, m, numberIn, test, WITHOUT_MOTION } from "./app";

test.describe("without motion", () => {
  test.use(WITHOUT_MOTION);

  test("leads through its steps, forwards and back", async ({ app, page }) => {
    await app.open();
    await app.goTo(m.guide);
    const expectStep = async (step: number) => {
      await expect(page.getByText(m.step(step + 1))).toBeVisible();
      await expect(
        page.getByRole("img", { name: m.stepPlot(m.stepNames[step]) }),
      ).toBeVisible();
    };
    const plot = page.getByRole("img", { name: m.stepPlot("") });
    await expectStep(0);
    await expect(page.getByRole("button", { name: m.previous })).toBeDisabled();
    const mirrored = await stillPictureOf(plot);

    for (const step of [1, 2, 3]) {
      await page.getByRole("button", { name: m.next }).click();
      await expectStep(step);
    }
    await expect(
      page.getByRole("button", { name: m.toAnimator }),
    ).toBeVisible();
    await expect(app.t).toHaveText("t = 0,400 T");

    for (const step of [2, 1, 0]) {
      await page.getByRole("button", { name: m.previous }).click();
      await expectStep(step);
    }
    await eventually(async () => (await pictureOf(plot)).equals(mirrored)).toBe(
      true,
    );
  });

  test("each step adds one thing to the picture", async ({ app, page }) => {
    await app.open();
    await app.goTo(m.guide);
    const plot = page.getByRole("img", { name: m.stepPlot("") });
    const seen = [];
    for (const step of [0, 1, 2, 3]) {
      if (step) await page.getByRole("button", { name: m.next }).click();
      await expect(page.getByText(m.step(step + 1))).toBeVisible();
      const picture = await stillPictureOf(plot);
      const has = (ink: Parameters<typeof picture.spots>[0]) =>
        picture.spots(ink).length > 40;
      seen.push({
        f: has("f"),
        g: has("g"),
        t: has("t"),
        area: has("area"),
        result: has("result"),
      });
    }
    expect(seen).toEqual([
      { f: true, g: true, t: false, area: false, result: false },
      { f: true, g: true, t: true, area: false, result: false },
      { f: true, g: true, t: true, area: true, result: false },
      { f: true, g: true, t: true, area: true, result: true },
    ]);
  });

  test("its slider moves t, the area and the plot, and t stays from step to step", async ({
    app,
    page,
  }) => {
    await app.open();
    await app.goTo(m.guide);
    await page.getByRole("button", { name: m.next }).click();
    const plot = page.getByRole("img", { name: m.stepPlot(m.stepNames[1]) });
    const area = page.getByText(/^Fläche = \S+ T$/);
    expect(
      Math.abs((await numberIn(area)) - (1 - Math.exp(-1.8)) / 2),
    ).toBeLessThan(0.004);
    const drawn = await stillPictureOf(plot);

    const slider = page.getByRole("slider", { name: m.time });
    await slider.press("Home");
    await expect(app.t).toHaveText("t = −1,500 T");
    await expect(slider).toHaveAttribute("aria-valuetext", /^t = −1,500 T/);
    await expect(area).toHaveText("Fläche = 0,000 T");
    await eventually(async () => (await pictureOf(plot)).equals(drawn)).toBe(
      false,
    );
    await slider.press("End");
    await expect(app.t).toHaveText("t = 2,500 T");
    expect(await numberIn(area)).toBeLessThan(0.02);
    await page.getByRole("button", { name: m.next }).click();
    await expect(app.t).toHaveText("t = 2,500 T");
  });

  test("its example is its own: the animator and the address keep their functions", async ({
    app,
    page,
  }) => {
    await app.open({ f: "tri(t/T)", g: "rect(t/T)", T: "1", a: "-3", b: "3" });
    const address = page.url();
    await app.goTo(m.guide);
    await page.getByRole("slider", { name: m.time }).press("End");
    await page
      .getByRole("button", { name: m.example("Rechteck ∗ Exp-Abfall") })
      .click();
    await page.getByRole("menuitemradio", { name: "Gauß ∗ Gauß" }).click();
    await expect(
      page.getByRole("button", { name: m.example("Gauß ∗ Gauß") }),
    ).toBeVisible();
    // 2.5 T lies outside of this example's range
    await expect(app.t).toHaveText("t = 0,400 T");
    expect(page.url()).toBe(address);
    await app.goTo(m.animator);
    await app.expectFields({
      f: "tri(t/T)",
      g: "rect(t/T)",
      T: "1",
      a: "-3",
      b: "3",
    });
  });
});

test("another example goes through the steps and on into the animator", async ({
  app,
  page,
}) => {
  await app.open();
  await app.goTo(m.guide);
  const plot = page.getByRole("img", { name: m.stepPlot(m.stepNames[0]) });
  const drawn = await stillPictureOf(plot);

  await page
    .getByRole("button", { name: m.example("Rechteck ∗ Exp-Abfall") })
    .click();
  await page
    .getByRole("menuitemradio", { name: "Exp-Abfall ∗ Rechteck" })
    .click();
  await expect(
    page.getByRole("button", { name: m.example("Exp-Abfall ∗ Rechteck") }),
  ).toBeVisible();
  await eventually(async () => (await pictureOf(plot)).equals(drawn)).toBe(
    false,
  );

  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: m.next }).click();
  await page.getByRole("button", { name: m.toAnimator }).click();
  await expect(app.plot).toBeVisible();
  await expect(app.pause).toBeVisible();
  await app.expectFields({
    f: "u(t)*exp(-2t/T)",
    g: "rect(t/T-0.5)",
    T: "1",
    a: "-1.5",
    b: "3",
  });
});

test("the last step runs from the start of the range up to t", async ({
  app,
  page,
}) => {
  await app.open();
  await app.goTo(m.guide);
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: m.next }).click();
  await eventually(() => numberIn(app.t)).toBeLessThan(-1);
  await expect(app.t).toHaveText("t = 0,400 T");
});
