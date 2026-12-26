import type { Dialog } from "@playwright/test";

import { expect, linkTo, m, test, WITHOUT_MOTION } from "./app";
import { DEFAULT, inAddress, OTHER } from "./links";

test.use(WITHOUT_MOTION);

test("the address follows the functions without an entry in the history", async ({
  app,
  page,
}) => {
  await app.open();
  const entries = await page.evaluate(() => history.length);
  await app.field("f").fill(OTHER.f);
  await expect.poll(() => inAddress(app)).toEqual({ ...DEFAULT, f: OTHER.f });
  await app.field("g").fill(OTHER.g);
  await app.field("T").fill(OTHER.T);
  await app.field("from").fill(OTHER.a);
  await app.field("to").fill(OTHER.b);
  await expect.poll(() => inAddress(app)).toEqual(OTHER);
  await app.chooseExample("Rechteck ∗ Exp-Abfall");
  await expect.poll(() => inAddress(app).g).toBe("u(t)*exp(-2t/T)");
  expect(await page.evaluate(() => history.length)).toBe(entries);
});

test("a link pasted into the address of the open app changes its functions", async ({
  app,
  page,
}) => {
  await app.openAt(0.25);
  await page.evaluate((link) => location.assign(link), linkTo(OTHER));
  await app.expectFields(OTHER);
  await expect(app.t).toHaveText("t = −1,500 T");
});

test("the copied link opens what is in the fields", async ({
  app,
  page,
  context,
  browserName,
}) => {
  // WebKit does not know the permission: there a click is enough
  if (browserName === "chromium")
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await app.open(OTHER);
  await page.getByRole("button", { name: m.copyLink }).click();
  await expect(app.toast(m.linkCopied)).toBeVisible();
  await app.field("f").fill("");
  await app.field("f").press("ControlOrMeta+v");
  const link = await app.field("f").inputValue();

  await page.goto("about:blank");
  await page.goto(link);
  await app.expectFields(OTHER);
});

test("without access to the clipboard the link is shown for copying by hand", async ({
  app,
  page,
}) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () =>
      Promise.reject(new DOMException("", "NotAllowedError"));
  });
  await app.open(OTHER);
  const asked: Dialog[] = [];
  page.once("dialog", async (dialog) => {
    asked.push(dialog);
    await dialog.dismiss();
  });
  await page.getByRole("button", { name: m.copyLink }).click();
  await expect
    .poll(() => asked.map((dialog) => dialog.type()))
    .toEqual(["prompt"]);
  expect(new URL(asked[0].defaultValue()).hash).toBe(new URL(page.url()).hash);
});
