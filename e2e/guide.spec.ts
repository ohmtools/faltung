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
});
