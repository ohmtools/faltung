import { describe, expect, it } from "vitest";

import { lineOfProduct, type Point } from ".";
import { convolved, signalOf } from "./testing";

const at = (line: Point[], x: number) =>
  line.filter((point) => Math.abs(point.x - x) < 1e-9).map(({ y }) => y);

describe("a line", () => {
  it("is upright where the function jumps, however narrow it is", () => {
    const line = signalOf("rect(1000(t-0.123))")!.line(-100, 100);
    expect(at(line, 0.1225)).toEqual([0, 1]);
    expect(at(line, 0.1235)).toEqual([1, 0]);
  });

  it("goes from the left to the right end and never back", () => {
    const line = signalOf("sign(sin(t))/(t-1)")!.line(-7, 13);
    expect([line[0].x, line.at(-1)!.x]).toEqual([-7, 13]);
    expect(line.every(({ x }, i) => i === 0 || line[i - 1].x <= x)).toBe(true);
  });

  it("passes through a place without a value", () => {
    expect(at(signalOf("sin(t)/t")!.line(-1, 1), 0)).toEqual([
      expect.closeTo(1),
      expect.closeTo(1),
    ]);
  });

  it("ends beside a pole, not at it", () => {
    const line = signalOf("1/t")!.line(-1, 1);
    expect(at(line, 0)).toEqual([]);
  });

  it("of f(τ)·g(t − τ) jumps where either of them does", () => {
    const line = lineOfProduct(
      signalOf("rect(t)")!,
      signalOf("t*u(t)")!,
      0.25,
      -2,
      2,
    );
    expect(at(line, -0.5)).toEqual([0, expect.closeTo(0.75)]);
    expect(at(line, 0.25)).toEqual([expect.closeTo(0), 0]);
  });
});

describe("the axis of the amplitudes", () => {
  const near = (range: readonly number[]) =>
    range.map((value) => Number(value.toFixed(2)));

  it("goes from 0, with a little room above for the dot of t", () => {
    const { shows, result } = convolved({ f: "rect(t)", g: "rect(t)" });
    expect(near(shows)).toEqual([0, 1.05]);
    expect(near(result!.shows)).toEqual([0, 1.05]);
  });

  it("goes below 0 when something is negative, with room there, too", () => {
    const { shows, result } = convolved({ f: "-2rect(t)", g: "rect(t)" });
    expect(near(shows)).toEqual([-2.15, 1.15]);
    expect(near(result!.shows)).toEqual([-2.1, 0.1]);
  });

  it("counts the result in T, so that T does not change the picture", () => {
    expect(
      near(convolved({ f: "rect(t/T)", g: "rect(t/T)", T: 100 }).shows),
    ).toEqual([0, 1.05]);
  });

  it("goes as high as the longest arrow", () => {
    expect(near(convolved({ f: "3delta(t)", g: "delta(t)" }).shows)).toEqual([
      0, 3.15,
    ]);
  });

  it("goes to 1 when everything is 0", () => {
    const { shows, result } = convolved({ f: "0", g: "0" });
    expect(near(shows)).toEqual([0, 1.05]);
    expect(near(result!.shows)).toEqual([0, 1.05]);
  });

  it("leaves out the last bit before a pole", () => {
    const { shows } = convolved({ f: "1/t", g: "rect(t-3)" });
    expect(shows[1]).toBeLessThan(30);
    expect(shows[1]).toBeGreaterThan(5);
  });

  it("shows f and g where the integral has no finite value", () => {
    const { shows, result } = convolved({ f: "2sign(t)", g: "1" });
    expect(result).toBeNull();
    expect(shows).toEqual([-2.2, 2.2].map((end) => expect.closeTo(end)));
  });
});
