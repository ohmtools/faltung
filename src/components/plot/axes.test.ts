import { describe, expect, it } from "vitest";

import { axesOf, sidesOf } from "./axes";

/** Geist Mono at 12px */
const widthOf = (text: string) => 7.2 * text.length;

const axes = (
  from: number,
  to: number,
  high: number,
  { width = 360, height = 200, T = 1 } = {},
) =>
  axesOf(
    {
      range: { from: from * T, to: to * T, T },
      shows: [0, high],
      left: "amplitudes",
      right: "inT",
    },
    { width, height, widthOf },
    "de",
  );

describe("the numbers at the axes", () => {
  it("stand in the unit of t below, whatever T is", () => {
    const { across } = axes(-2, 2, 1.05, { T: 0.5 });
    expect(across.map(({ at }) => at)).toEqual([-1, -0.5, 0, 0.5, 1]);
    expect(across.map(({ text }) => text)).toEqual([
      "−2T",
      "−T",
      "0",
      "T",
      "2T",
    ]);
  });

  it("are more the larger the plot is", () => {
    const [small, large] = [
      axes(-2, 2, 1.05),
      axes(-2, 2, 1.05, { width: 1200, height: 600 }),
    ];
    expect(large.across.length).toBeGreaterThan(small.across.length);
    expect(large.left.length).toBeGreaterThan(small.left.length);
  });

  it.each([
    [-2, 2],
    [-100, 100],
    [0.00001, 0.00002],
    [1e6, 1e6 + 1],
    [-1e-9, 1e-9],
  ])("do not run into each other from %s T to %s T", (from, to) => {
    const { across } = axes(from, to, 1.05, { width: 300 });
    expect(across.length).toBeGreaterThan(0);
    for (const [i, { at, text }] of across.slice(1).entries()) {
      const distance = ((at - across[i].at) / (to - from)) * 200;
      expect(distance).toBeGreaterThan(
        (widthOf(text) + widthOf(across[i].text)) / 2,
      );
    }
  });

  it("get as much room beside the plot as the longest needs", () => {
    const sides = (high: number) =>
      sidesOf(axes(-2, 2, high), { width: 360, height: 200, widthOf });
    expect(sides(10_500).left).toBeGreaterThan(widthOf("10000"));
    expect(sides(10_500).right).toBeGreaterThan(widthOf("10000T"));
    expect(sides(1.05).left).toBeLessThan(sides(10_500).left);
  });
});
