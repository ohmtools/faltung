import { eventually, expect, m, test, xOfT } from "./app";

test("a tap on the plot brings t there", async ({ app }) => {
  await app.open();
  const { width, height } = (await app.plot.boundingBox())!;
  await app.plot.tap({ position: { x: 0.7 * width, y: height / 2 } });
  await expect(app.play).toBeVisible();
  await eventually(async () =>
    Math.abs((await xOfT(app)) - 0.7 * width),
  ).toBeLessThan(2);
});

test("a finger that goes sideways on the plot moves t, one that goes up does not", async ({
  app,
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "only Chromium lets a test drag with a finger",
  );
  await app.openAt(0.5);
  const { x, y, width, height } = (await app.plot.boundingBox())!;
  const [startX, startY] = [x + width / 2, y + height / 2];
  const touches = await page.context().newCDPSession(page);
  const drag = async (dx: number, dy: number) => {
    const touch = (type: "touchStart" | "touchMove", share: number) =>
      touches.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: [{ x: startX + share * dx, y: startY + share * dy }],
      });
    await touch("touchStart", 0);
    for (let i = 1; i <= 10; i++) await touch("touchMove", i / 10);
    await touches.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  };
  await drag(5, -0.3 * height);
  await expect(app.t).toHaveText("t = 0,000 T");
  await drag(0.2 * width, 5);
  await eventually(async () =>
    Math.abs((await xOfT(app)) - 0.7 * width),
  ).toBeLessThan(2);
});

test("building blocks go in at the caret of the field used last", async ({
  app,
  page,
}) => {
  await app.openAt(0.5);
  await app.openEditor();
  const blocks = page.getByRole("group", { name: m.blocks });
  await expect(blocks.getByRole("button")).toHaveText([
    "rect()",
    "tri()",
    "u()",
    "delta()",
    "exp()",
    "sin()",
    "T",
  ]);
  const caret = () =>
    app
      .field("g")
      .evaluate((field: HTMLInputElement) => [
        field.selectionStart,
        field.selectionEnd,
      ]);

  await app.field("g").fill("2*");
  await blocks.getByRole("button", { name: "tri()" }).tap();
  await expect(app.field("g")).toHaveValue("2*tri()");
  await eventually(caret).toEqual([6, 6]);
  await page.keyboard.type("t/");
  await blocks.getByRole("button", { name: "T", exact: true }).tap();
  await expect(app.field("g")).toHaveValue("2*tri(t/T)");
  await eventually(caret).toEqual([9, 9]);
  await expect(app.field("g")).toBeFocused();

  await app
    .field("g")
    .evaluate((field: HTMLInputElement) => field.setSelectionRange(0, 2));
  await blocks.getByRole("button", { name: "T", exact: true }).tap();
  await expect(app.field("g")).toHaveValue("Ttri(t/T)");
  await app.closeEditor();
  await expect(page.getByText("g = Ttri(t/T)")).toBeVisible();
});

test("the editor shows each formula as it is written by hand", async ({
  app,
  page,
}) => {
  await app.open({ f: "delta(t-T)", g: "rect(t/T)" });
  await app.openEditor();
  await expect(app.field("f")).toHaveAccessibleDescription(/δ\W*t\s*−\s*T/);
  await app.chooseExampleInEditor("Rampe ∗ Rechteck");
  await expect(app.field("f")).toHaveValue("(t>0)*(t<T)*t/T");
  await expect(
    page.getByRole("button", { name: "Rampe ∗ Rechteck" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("no formula of the examples breaks the preview", async ({ app, page }) => {
  await app.open({ f: "(t>0)*(t<T)*t/T", g: "rect(t/T)" });
  await app.openEditor();
  await expect(app.field("f")).toHaveAccessibleDescription(/t\s*>\s*0/);
  await expect(
    page.getByText(/\\[a-z]+/).filter({ visible: true }),
  ).toHaveCount(0);
});

test("“Back” leaves the settings, not the app, and keeps the functions", async ({
  app,
  page,
}) => {
  await app.open();
  await app.openEditor();
  await app.field("f").fill("tri(t/T)");
  await app.closeEditor();
  await page.getByRole("button", { name: m.settings }).click();
  await expect(page.getByRole("region", { name: m.settings })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("region", { name: m.settings })).toHaveCount(0);
  await expect(page.getByText("f = tri(t/T)")).toBeVisible();
  await expect(app.pause).toBeVisible();
});
