import { expect, it } from "vitest";

import { amplitudes, multiplesOfT } from "./axis";

it("numbers that would be too long are written with an e", () => {
  const textsUntil = (max: number) => amplitudes(0, max, 5, "de").map(({ text }) => text);
  expect(textsUntil(5e8)).toEqual(["0", "1e8", "2e8", "3e8", "4e8", "5e8"]);
  expect(textsUntil(5e-9)).toEqual(["0", "1e−9", "2e−9", "3e−9", "4e−9", "5e−9"]);
});

it("no two numbers read the same, however far from 0 they are", () => {
  const texts = multiplesOfT(1e8, 1e8 + 4, 5, "en").map(({ text }) => text);
  expect(new Set(texts).size).toBe(5);
});
