import { describe, expect, it } from "vitest";

import { insert } from "./insert";

describe("a building block", () => {
  it.each([
    // [value, block, from, to] and what is there afterwards, | being the caret
    ["", "rect()", 0, 0, "rect(|)"],
    ["2*", "rect()", 2, 2, "2*rect(|)"],
    ["t/", "T", 2, 2, "t/T|"],
    ["rect(foo)", "T", 5, 8, "rect(T|)"],
    ["ab", "u()", 1, 1, "au(|)b"],
  ])("in %j: %s from %d to %d", (value, block, from, to, expected) => {
    const { value: next, caret } = insert(value, block, { from, to });
    expect(`${next.slice(0, caret)}|${next.slice(caret)}`).toBe(expected);
  });
});
