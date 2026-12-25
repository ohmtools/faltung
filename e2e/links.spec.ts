import type { Dialog } from "@playwright/test";

import {
  expect,
  linkTo,
  m,
  test,
  WITHOUT_MOTION,
  type App,
  type Functions,
} from "./app";

test.use(WITHOUT_MOTION);

const DEFAULT = { f: "rect(t/T)", g: "rect(t/T)", T: "1", a: "-2", b: "2" };
const OTHER = { f: "tri(t/T)", g: "2*rect(t/T) + 1", T: "2", a: "-3", b: "3" };

const inAddress = (app: App) =>
  Object.fromEntries(
    new URLSearchParams(new URL(app.page.url()).hash.slice(1)),
  );

const LINKS: [what: string, link: string, opens: Required<Functions>][] = [
  [
    "as it is copied",
    "#f=tri%28t%2FT%29&g=2*rect%28t%2FT%29+%2B+1&T=2&a=-3&b=3",
    OTHER,
  ],
  [
    "written by hand",
    "#f=tri(t/T)&g=2*rect(t/T)%20%2B%201&T=2&a=-3&b=3",
    OTHER,
  ],
  [
    "in another order",
    "#b=3&a=-3&T=2&g=2*rect(t/T)%20%2B%201&f=tri(t/T)",
    OTHER,
  ],
  [
    "with the functions only",
    "#f=tri(t/T)&g=tri(t/T)",
    { ...DEFAULT, f: "tri(t/T)", g: "tri(t/T)" },
  ],
  [
    "with a comma and a typographic minus",
    "#f=u(t)&g=u(t)&T=0,5&a=−1,5&b=2,5",
    { f: "u(t)", g: "u(t)", T: "0,5", a: "−1,5", b: "2,5" },
  ],
  [
    "with something unknown",
    "#f=sin(t)&g=rect(t)&theme=dark",
    { ...DEFAULT, f: "sin(t)", g: "rect(t)" },
  ],
  ["without g", "#f=tri(t/T)", DEFAULT],
  ["with nothing in it", "#", DEFAULT],
  ["of something else", "#about", DEFAULT],
  [
    "with broken encoding",
    "#f=%E0%A4%A&g=%",
    { ...DEFAULT, f: "\uFFFD%A", g: "%" },
  ],
];

for (const [what, link, opens] of LINKS)
  test(`opens a link ${what}`, async ({ app, page }) => {
    await page.goto(`/${link}`);
    await expect(app.plot).toBeVisible();
    await app.expectFields(opens);
    // Written anew, so that whoever copies the address gets the same
    expect(inAddress(app)).toEqual(opens);
  });

test("a link with a mistake shows what was written, says what is wrong and draws the rest", async ({
  app,
  page,
}) => {
  const functions = {
    f: "rect(t/T",
    g: "2*rect(t/T)",
    T: "1",
    a: "-3",
    b: "3",
  };
  await page.goto(linkTo(functions));
  await expect(page.getByText(/^f: /)).toBeVisible();
  await app.expectFields(functions);
  await expect(app.t).toHaveText(/^t = −0,3\d* T$/);
  await expect(app.result).toHaveText(/^\(f∗g\)\(t\) = 1,\d+ T$/);
});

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
