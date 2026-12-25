import { describe, expect, it } from "vitest";

import { approximate, pieceAt, slopeOf, valueInPiece } from "./pieces";

const precision = {
  off: (_: number, __: number, largestOfAll: number) => 1e-9 * largestOfAll,
  most: 200,
};

describe("polynomials in place of a function", () => {
  it.each<[string, (t: number) => number, number[]]>([
    ["cos", Math.cos, [-20, 20]],
    ["exp", Math.exp, [-20, 20]],
    [
      "a bell, far narrower than the range",
      (t) => Math.exp(-((100 * t) ** 2)),
      [-3, 0, 3],
    ],
    ["a root", (t) => Math.sqrt(Math.abs(t)), [-1, 0, 1]],
    ["a jump at a break", Math.sign, [-1, 0, 1]],
  ])("are as close as asked: %s", (_, value, breaks) => {
    const { pieces, isDone } = approximate(value, breaks, precision);
    expect(isDone).toBe(true);
    const [from, to] = [breaks[0], breaks.at(-1)!];
    const largest = Math.max(...breaks.map((x) => Math.abs(value(x))), 1);
    for (let i = 0; i < 1000; i++) {
      const t = from + (to - from) * ((i * 0.618034) % 1);
      const off = Math.abs(valueInPiece(pieceAt(pieces, t)!, t) - value(t));
      expect(off, `at ${t}`).toBeLessThan(1e-6 * largest);
    }
  });

  it("know their slope", () => {
    const { pieces } = approximate(Math.sin, [0, 3], precision);
    for (const t of [0, 0.5, 1.7, 3])
      expect(slopeOf(pieceAt(pieces, t)!, t)).toBeCloseTo(Math.cos(t));
  });

  it("give up what would take too many of them, and say so", () => {
    const { pieces, isDone } = approximate(
      (t) => Math.sin(1e6 * t),
      [0, 1],
      precision,
    );
    expect(isDone).toBe(false);
    expect(pieces.length).toBeLessThanOrEqual(precision.most);
    expect(pieces.some(({ isClose }) => !isClose)).toBe(true);
  });
});
