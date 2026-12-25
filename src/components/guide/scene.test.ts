import { describe, expect, it } from "vitest";

import { LAST_STEP, sceneOf } from "./scene";

const T = 0.4;
const FROM = -1.5;
const at = (step: number, share: number) => sceneOf(step, share, T, FROM);

it("mirrors g by turning it over the vertical axis, in its place", () => {
  expect(at(0, 0)).toMatchObject({
    turn: 1,
    shift: 0,
    hasOriginal: true,
    hasLineOfT: false,
  });
  expect(at(0, 0.5).turn).toBeCloseTo(0);
  expect(at(0, 1)).toMatchObject({
    turn: -1,
    shift: 0,
    hasOriginal: true,
    hasLineOfT: false,
  });
});

it("shifts the mirrored g from 0 to t, and the line of t with it", () => {
  expect(at(1, 0)).toMatchObject({
    t: 0,
    turn: -1,
    shift: 0,
    hasOriginal: false,
  });
  expect(at(1, 0.5)).toMatchObject({
    t: T / 2,
    shift: T / 2,
    hasLineOfT: true,
    area: 0,
  });
  expect(at(1, 1)).toMatchObject({ t: T, shift: T });
});

it("fades the area in where g stands", () => {
  expect([0, 0.3, 1].map((share) => at(2, share).area)).toEqual([0, 0.3, 1]);
  expect(at(2, 0)).toMatchObject({ t: T, shift: T, hasResult: false });
});

it("draws the result while t runs from the start of the range to its place", () => {
  expect(at(3, 0)).toMatchObject({
    t: FROM,
    shift: FROM,
    area: 1,
    hasResult: true,
  });
  expect(at(3, 0.5).t).toBeCloseTo((FROM + T) / 2);
  expect(at(3, 1).t).toBe(T);
});

describe("each step begins where the one before ended", () => {
  it.each([1, 2])("step %d", (step) => {
    const { turn, shift, area } = at(step - 1, 1);
    expect(at(step, 0)).toMatchObject({ turn, shift, area });
  });
});

it("shows the chosen t in every finished step", () => {
  for (let step = 0; step <= LAST_STEP; step++) expect(at(step, 1).t).toBe(T);
});
