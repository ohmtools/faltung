import {
  expect,
  test,
  WITHOUT_MOTION,
  xOfT,
  type App,
  type Functions,
} from "./app";
import { stillPictureOf, type Ink, type Picture, type Spot } from "./pictures";

test.use(WITHOUT_MOTION);

const RANGE = { a: "-2.5", b: "2.5" };
const LINE = 4;
const RAMP = "(t>0)*(t<T)*t/T";

/**
 * The plot at each of the times, and where a time and a value are in it.
 * The scale comes from what `ruler` draws: something that goes from 0 to 1.
 */
async function drawn(
  app: App,
  functions: Functions,
  times: number[],
  ruler: Ink,
) {
  await app.openAt(0, { ...functions, ...RANGE });
  const left = await xOfT(app);
  await app.page.keyboard.press("End");
  const right = await xOfT(app);
  const pictures: Picture[] = [];
  for (const t of times) {
    await app.goToShare((t + 2.5) / 5);
    pictures.push(await stillPictureOf(app.plot));
  }
  const rows = pictures[0].spots(ruler).map(({ y }) => y);
  const [one, zero] = [Math.min(...rows), Math.max(...rows)];
  return {
    pictures,
    x: (time: number) => left + ((time + 2.5) / 5) * (right - left),
    y: (value: number) => zero + value * (one - zero),
  };
}

const expectNear = (value: number, expected: number) =>
  expect(
    Math.abs(value - expected),
    `${value} instead of ${expected}`,
  ).toBeLessThanOrEqual(LINE);

const span = (spots: Spot[], axis: "x" | "y") => {
  const values = spots.map((spot) => spot[axis]);
  return [Math.min(...values), Math.max(...values)];
};

test("f stands still, g is mirrored and moves with t", async ({ app }) => {
  const times = [0, 1];
  const { pictures, x, y } = await drawn(
    app,
    { f: "rect(t/T)", g: RAMP },
    times,
    "f",
  );
  for (const [i, t] of times.entries()) {
    const top = { above: y(1) + LINE };
    const [from, to] = span(pictures[i].spots("f", top), "x");
    expectNear(from, x(-0.5));
    expectNear(to, x(0.5));

    // The ramp jumps at T: mirrored, that is its left end
    const [peak] = span(pictures[i].spots("g", { above: y(0.95) }), "x");
    expectNear(peak, x(t - 1));
    const [, end] = span(pictures[i].spots("g", { above: y(0.05) }), "x");
    expect(end).toBeLessThan(x(t));
    expect(end).toBeGreaterThan(x(t - 0.15));
  }
});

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

test("a Dirac impulse is an arrow as long as its weight, down when that is negative", async ({
  app,
}) => {
  const functions = {
    f: "delta(t) + 0.5*delta(t-T) - 0.5*delta(t+T)",
    g: "rect(t/T)",
  };
  const { pictures, x, y } = await drawn(app, functions, [-2.5], "g");
  const arrow = (time: number) =>
    span(
      pictures[0].spots("f", {
        from: x(time) - 2 * LINE,
        to: x(time) + 2 * LINE,
      }),
      "y",
    );
  expectNear(arrow(0)[0], y(1));
  expectNear(arrow(1)[0], y(0.5));
  expectNear(arrow(-1)[1], y(-0.5));
});

test("impulses convolved give impulses, faint until t reaches them", async ({
  app,
}) => {
  const functions = { f: "delta(t)", g: "delta(t) + 0.5*delta(t-T)" };
  const { pictures, x, y } = await drawn(app, functions, [0.5], "g");
  const arrow = (ink: Ink, time: number) =>
    span(
      pictures[0].spots(ink, {
        above: y(0) - LINE,
        from: x(time) - 2 * LINE,
        to: x(time) + 2 * LINE,
      }),
      "y",
    );
  expectNear(arrow("result", 0)[0], y(1));
  expectNear(arrow("rest", 1)[0], y(0.5));
});

for (const f of ["rect(t/T)", "10000*rect(t/T)"])
  test(`the numbers at the axes are not cut off with ${f}`, async ({ app }) => {
    await app.openAt(0.5, { f, g: "rect(t/T)" });
    expect((await stillPictureOf(app.plot)).touchesItsSides()).toBe(false);
  });
