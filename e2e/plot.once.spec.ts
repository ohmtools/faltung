import { test, WITHOUT_MOTION, expect } from "./app";
import type { Ink } from "./pictures";
import { drawn, expectNear, LINE, span } from "./plot";

test.use(WITHOUT_MOTION);

const RAMP = "(t>0)*(t<T)*t/T";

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
