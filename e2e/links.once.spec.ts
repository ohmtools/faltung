import { expect, linkTo, test, WITHOUT_MOTION, type Functions } from "./app";
import { DEFAULT, inAddress, OTHER } from "./links";

test.use(WITHOUT_MOTION);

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
