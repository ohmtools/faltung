import { describe, expect, it } from "vitest";

import type { Language } from "~/lib/ohmtools/language";
import { amplitudes, type AxisNumber, multiplesOfT } from "./axis";

const textsOf = (numbers: AxisNumber[]) => numbers.map(({ text }) => text);

describe("the numbers at the axis of the amplitudes", () => {
  it.each<
    [
      min: number,
      max: number,
      room: number,
      language: Language,
      numbers: string,
    ]
  >([
    [0, 1.05, 6, "de", "0,0 0,2 0,4 0,6 0,8 1,0"],
    [0, 1.05, 6, "en", "0.0 0.2 0.4 0.6 0.8 1.0"],
    [0, 1.05, 2, "de", "0,0 0,5 1,0"],
    [-0.55, 1.05, 6, "de", "−0,4 −0,2 0,0 0,2 0,4 0,6 0,8 1,0"],
    [-2.1, 0.1, 6, "de", "−2,0 −1,5 −1,0 −0,5 0,0"],
    [0, 10.5, 6, "de", "0 2 4 6 8 10"],
    [0, 0.0105, 6, "de", "0,000 0,002 0,004 0,006 0,008 0,010"],
    [0, 42, 4, "de", "0 10 20 30 40"],
  ])(
    "from %d to %d with room for %d, %s: %5$s",
    (min, max, room, language, numbers) =>
      expect(textsOf(amplitudes(min, max, room, language)).join(" ")).toBe(
        numbers,
      ),
  );
});

describe("the numbers at an axis in T", () => {
  it.each<
    [
      min: number,
      max: number,
      room: number,
      language: Language,
      numbers: string,
    ]
  >([
    [-2, 2, 8, "de", "−2T −3T/2 −T −T/2 0 T/2 T 3T/2 2T"],
    [-1.5, 2.5, 8, "en", "−3T/2 −T −T/2 0 T/2 T 3T/2 2T 5T/2"],
    [-1, 5, 8, "de", "−T 0 T 2T 3T 4T 5T"],
    [0, 1.05, 4, "de", "0 0,2T 0,4T 0,6T 0,8T T"],
    [0, 1.05, 2, "de", "0 T/2 T"],
    [-50, 50, 10, "de", "−50T −40T −30T −20T −10T 0 10T 20T 30T 40T 50T"],
  ])(
    "from %d to %d with room for %d, %s: %5$s",
    (min, max, room, language, numbers) =>
      expect(textsOf(multiplesOfT(min, max, room, language)).join(" ")).toBe(
        numbers,
      ),
  );

  it.each<[min: number, max: number, room: number, numbers: string]>([
    [4, 5, 10, "4T 4,1T 4,2T 4,3T 4,4T 4,5T 4,6T 4,7T 4,8T 4,9T 5T"],
    [0, 0.525, 5, "0 0,1T 0,2T 0,3T 0,4T 0,5T"],
  ])(
    "writes all of them the same way: from %d to %d with room for %d",
    (min, max, room, numbers) =>
      expect(textsOf(multiplesOfT(min, max, room, "de")).join(" ")).toBe(
        numbers,
      ),
  );

  it("gives each a text of its own, however small they are", () => {
    const numbers = textsOf(multiplesOfT(0, 0.00105, 6, "de"));
    expect(new Set(numbers).size).toBe(numbers.length);
  });
});

describe("the steps between them", () => {
  const ranges = [1e-6, 0.03, 0.7, 1, 1.05, 3, 4, 7.3, 21, 190, 1e5];

  it.each(ranges)(
    "are 1, 2 or 5 times a power of ten, over a range of %d",
    (width) => {
      const numbers = amplitudes(-width / 3, (2 * width) / 3, 6, "en").map(
        ({ text }) => Number(text.replace("−", "-")),
      );
      const step = numbers[1] - numbers[0];
      const leading = step / 10 ** Math.floor(Math.log10(step) + 1e-6);
      expect([1, 2, 5].some((digit) => Math.abs(leading - digit) < 1e-6)).toBe(
        true,
      );
      expect(numbers).toContain(0);
      expect(numbers.length).toBeGreaterThanOrEqual(4);
      expect(numbers.length).toBeLessThanOrEqual(10);
    },
  );
});

it("numbers that would be too long are written with an e", () => {
  const textsUntil = (max: number) => textsOf(amplitudes(0, max, 5, "de"));
  expect(textsUntil(5e8)).toEqual(["0", "1e8", "2e8", "3e8", "4e8", "5e8"]);
  expect(textsUntil(5e-9)).toEqual([
    "0",
    "1e−9",
    "2e−9",
    "3e−9",
    "4e−9",
    "5e−9",
  ]);
});

it("no two numbers read the same, however far from 0 they are", () => {
  const texts = textsOf(multiplesOfT(1e8, 1e8 + 4, 5, "en"));
  expect(new Set(texts).size).toBe(5);
});
