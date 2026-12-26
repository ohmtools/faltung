import { expect, test, WITHOUT_MOTION } from "./app";
import { stillPictureOf, type Ink } from "./pictures";
import { drawn, expectNear, LINE, span } from "./plot";

test.use(WITHOUT_MOTION);

test("the hatched area is the product: only where both are, and as high", async ({
  app,
}) => {
  const functions = { f: "rect(t/T)", g: "0.5 rect(t/T)" };
  const { pictures, x, y } = await drawn(app, functions, [0.5, 1.5], "f");
  const area = pictures[0].spots("area");
  const [from, to] = span(area, "x");
  expectNear(from, x(0));
  expectNear(to, x(0.5));
  const [top, bottom] = span(area, "y");
  expectNear(top, y(0.5));
  expectNear(bottom, y(0));
  expect(pictures[1].spots("area")).toHaveLength(0);
});

test("the result is strong as far as t has come, faint after it, and a dot marks its value", async ({
  app,
}) => {
  const functions = { f: "rect(t/T)", g: "rect(t/T)" };
  const { pictures, x, y } = await drawn(app, functions, [0.5], "f");
  const at = (ink: Ink, time: number, wide = LINE) =>
    pictures[0]
      .spots(ink, { from: x(time) - wide, to: x(time) + wide })
      .filter((spot) => Math.abs(spot.y - y(1 - Math.abs(time))) < 3 * LINE);
  expect(at("result", -0.75)).not.toHaveLength(0);
  expect(at("rest", 0.75)).not.toHaveLength(0);
  expect(at("result", 0.75)).toHaveLength(0);

  const [left, right] = span(at("result", 0.5, 3 * LINE), "x");
  expect(right).toBeGreaterThan(x(0.5) + 2);
  expect(left).toBeLessThan(x(0.5) - 2);
  const besideTheLine = at("result", 0.5, 3 * LINE).filter(
    (spot) => spot.x > x(0.5) + 1,
  );
  const [top, bottom] = span(besideTheLine, "y");
  expectNear((top + bottom) / 2, y(0.5));
});

for (const f of ["rect(t/T)", "10000*rect(t/T)"])
  test(`the numbers at the axes are not cut off with ${f}`, async ({ app }) => {
    await app.openAt(0.5, { f, g: "rect(t/T)" });
    expect((await stillPictureOf(app.plot)).touchesItsSides()).toBe(false);
  });
