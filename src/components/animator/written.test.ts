import { expect, it } from "vitest";

import { longestOf, writeValue } from "./written";

it("writes three decimals in the language, with T where it is one of its multiples", () => {
  expect(writeValue(-0.4, "de")).toBe("−0,400 T");
  expect(writeValue(-0.0001, "en")).toBe("0.000 T");
  expect(writeValue(2, "de", { isInT: false })).toBe("2,000");
});

it("knows the longest number of a range, at either end of it", () => {
  const write = (value: number) => writeValue(value, "en");
  expect(longestOf([-1, 5], write)).toBe("−1.000 T");
  expect(longestOf([-1, 100], write)).toBe("100.000 T");
});
