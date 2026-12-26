import { expect, test, WITHOUT_MOTION } from "./app";

test.use(WITHOUT_MOTION);

test("the field in which the mistake is says what it is", async ({ app }) => {
  await app.open({ f: "rect(t/T", g: "rect(t/T)" });
  await app.openEditor();
  await expect(app.field("f")).toHaveAccessibleDescription(
    /Formel fehlerhaft bei Zeichen 9\./,
  );
});

test("each mistake in a formula has its own message", async ({ app, page }) => {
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

test("t keeps its place in the range when that changes", async ({ app }) => {
  await app.openAt(0.75);
  await app.openEditor();
  await app.field("to").fill("6");
  await expect(app.t).toHaveText("t = 4,000 T");
});
