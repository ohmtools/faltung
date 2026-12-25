import { pictureOf, stillPictureOf } from "./pictures";
import { eventually, expect, m, numberIn, test, WITHOUT_MOTION } from "./app";

test("another formula changes the plot, the values and the title", async ({
  app,
  page,
  isMobile,
}) => {
  await app.openAt(0.5);
  const [drawn, curve] = [
    await stillPictureOf(app.plot),
    await stillPictureOf(app.timeline),
  ];
  const title = page.getByRole("heading", { name: "Rechteck ∗ Rechteck" });
  if (!isMobile) await expect(title).toBeVisible();

  await app.openEditor();
  await app.field("f").fill("tri(t/T) + rect(t/T)");
  await app.closeEditor();

  await eventually(() => numberIn(app.result)).toBeCloseTo(1.75, 1);
  await eventually(async () =>
    (await pictureOf(app.timeline)).equals(curve),
  ).toBe(false);
  await eventually(async () => (await pictureOf(app.plot)).equals(drawn)).toBe(
    false,
  );
  await expect(title).toHaveCount(0);
});

test("an example brings its functions and range and plays from the start", async ({
  app,
}) => {
  await app.openAt(0.9);
  await app.chooseExample("RC-Glied ∗ Sprung");
  await expect(app.pause).toBeVisible();
  await eventually(() => numberIn(app.t)).toBeLessThan(1);
  const t = await numberIn(app.t);
  await eventually(() => numberIn(app.t)).toBeGreaterThan(t);
  await app.expectFields({
    f: "u(t)*exp(-t/T)/T",
    g: "u(t)",
    T: "1",
    a: "-1",
    b: "5",
  });
});

test.describe("without motion", () => {
  test.use(WITHOUT_MOTION);

  test("a broken formula says what is wrong and leaves the last result", async ({
    app,
    page,
    isMobile,
  }) => {
    await app.openAt(0.4);
    const [drawn, value] = [
      await stillPictureOf(app.plot),
      await app.result.innerText(),
    ];

    await app.openEditor();
    await app.field("g").fill("3 rect(t/T) + foo");
    await expect(page.getByText("Unbekannt: foo").first()).toBeVisible();
    await expect(app.field("g")).toHaveAttribute("aria-invalid", "true");
    await expect(app.field("f")).not.toHaveAttribute("aria-invalid", "true");
    await app.closeEditor();
    if (isMobile)
      await expect(page.getByText("g: Unbekannt: foo")).toBeVisible();
    await expect(app.result).toHaveText(value);

    await app.openEditor();
    await app.field("g").fill("rect(t/T)");
    await expect(page.getByText("Unbekannt: foo")).toHaveCount(0);
    await app.closeEditor();
    await eventually(async () =>
      (await pictureOf(app.plot)).equals(drawn),
    ).toBe(true);
  });

  test("the field in which the mistake is says what it is", async ({ app }) => {
    await app.open({ f: "rect(t/T", g: "rect(t/T)" });
    await app.openEditor();
    await expect(app.field("f")).toHaveAccessibleDescription(
      /Formel fehlerhaft bei Zeichen 9\./,
    );
  });

  test("each mistake in a formula has its own message", async ({
    app,
    page,
  }) => {
    await app.open();
    await app.openEditor();
    for (const [formula, message] of [
      ["", "Bitte eine Funktion eingeben."],
      ["rect(t/T", "Formel fehlerhaft bei Zeichen 9."],
      ["foo(t)", "Unbekannte Funktion: foo"],
      ["rect", "rect braucht ein Argument, z. B. rect(t)."],
      ["rect(t, 2)", "rect erwartet 1 Argument."],
      ["pow(t)", "pow erwartet 2 Argumente."],
      ["max()", "max erwartet mindestens 1 Argument."],
      ["t!", "Operator „!“ wird nicht unterstützt."],
      ['"abc"', "Nur Zahlen sind als Konstanten erlaubt."],
      ["a = 3", "Dieser Ausdruck wird nicht unterstützt."],
    ]) {
      await app.field("f").fill(formula);
      await expect(page.getByText(message).first(), formula).toBeVisible();
    }
  });

  test("swapping exchanges f and g, not the result", async ({ app, page }) => {
    await app.openAt(0.5, { f: "rect(t/T)", g: "2 u(t)*exp(-t/T)" });
    const [drawn, value] = [
      await stillPictureOf(app.plot),
      await app.result.innerText(),
    ];

    await app.openEditor();
    await page.getByRole("button", { name: m.swap }).click();
    await expect(app.field("f")).toHaveValue("2 u(t)*exp(-t/T)");
    await expect(app.field("g")).toHaveValue("rect(t/T)");
    await app.closeEditor();

    await eventually(async () =>
      (await pictureOf(app.plot)).equals(drawn),
    ).toBe(false);
    await expect(app.result).toHaveText(value);
  });

  test("range and T say where t runs, and wrong ones are refused", async ({
    app,
    page,
  }) => {
    await app.openAt(0, { f: "rect(t)", g: "rect(t/T)" });
    await app.openEditor();
    await app.field("from").fill("-1,5");
    await expect(app.t).toHaveText("t = −1,500 T");
    await app.field("to").fill("-3");
    await expect(page.getByText(m.rangeOrder).first()).toBeVisible();
    for (const field of ["from", "to"] as const)
      await expect(app.field(field)).toHaveAttribute("aria-invalid", "true");
    await app.field("to").fill("");
    await expect(page.getByText(m.rangeNotNumbers).first()).toBeVisible();
    await app.field("to").fill("198.6");
    await expect(page.getByText(m.rangeTooWide).first()).toBeVisible();
    await app.field("to").fill("1.5");
    await expect(app.field("to")).not.toHaveAttribute("aria-invalid", "true");
    await app.field("T").fill("0");
    await expect(page.getByText(m.periodPositive).first()).toBeVisible();
    await expect(app.field("T")).toHaveAttribute("aria-invalid", "true");
    await app.field("T").fill("2");
    await expect(page.getByText(m.periodPositive)).toHaveCount(0);
    await app.closeEditor();

    await expect(app.t).toHaveText("t = −1,500 T");
    await app.timeline.press("End");
    await expect(app.t).toHaveText("t = 1,500 T");
  });

  test("t keeps its place in the range when that changes", async ({ app }) => {
    await app.openAt(0.75);
    await app.openEditor();
    await app.field("to").fill("6");
    await expect(app.t).toHaveText("t = 4,000 T");
  });

  test("what was entered is still there after reloading, but t", async ({
    app,
    page,
  }) => {
    const edited = { f: "tri(t/T)", g: "2*rect(t/T)", T: "2", a: "-3", b: "3" };
    await app.openAt(1);
    await app.openEditor();
    await app.field("f").fill(edited.f);
    await app.field("g").fill(edited.g);
    await app.field("T").fill(edited.T);
    await app.field("from").fill(edited.a);
    await app.field("to").fill(edited.b);
    await app.closeEditor();
    await expect(page).toHaveURL(/T=2&a=-3&b=3$/);

    await page.reload();
    await app.expectFields(edited);
    await expect(app.t).toHaveText("t = −0,300 T");
  });
});
