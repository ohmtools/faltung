import { describe, expect, it } from "vitest";

import {
  edgesOf,
  partsOf,
  readFormula,
  valueOf,
  type Edge,
  type Tree,
} from ".";
import { randomFormula, randomFrom } from "./testing/random";

type Between = { left: number; right: number };

/** Where the value still changes by much, however close one looks */
function jumpOf(
  value: (t: number) => number,
  { left, right }: Between,
): Between | null {
  while (right - left > 1e-11) {
    const middle = (left + right) / 2;
    const isLeft =
      Math.abs(value(middle) - value(left)) >
      Math.abs(value(right) - value(middle));
    if (isLeft) right = middle;
    else left = middle;
  }
  const [before, after] = [value(left), value(right)];
  const isJump =
    Math.abs(after - before) >
    1e-2 + 1e-4 * (Math.abs(before) + Math.abs(after));
  return isJump ? { left, right } : null;
}

function isReached({ of, at }: Edge, { left, right }: Between): boolean {
  const [before, after] = [left, right]
    .map(valueOf(of, 1))
    .sort((a, b) => a - b);
  const [from, to] = [before - 1e-9, after + 1e-9];
  if (!("from" in at)) return at.some((level) => from <= level && level <= to);
  return (
    Math.floor((from - at.from) / at.every) <
    Math.floor((to - at.from) / at.every)
  );
}

/** Divided by nothing but 0, or beyond what a number can hold */
function isBeyondNumbers(tree: Tree, { left, right }: Between): boolean {
  const isOrdinary = valueOf(
    {
      kind: "comparison",
      sides: [
        { kind: "call", name: "abs", args: [tree] },
        { kind: "number", value: 1e100 },
      ],
      signs: ["<"],
    },
    1,
  );
  return (
    (!isOrdinary(left) && !isOrdinary(right)) ||
    partsOf(tree).some((part) => isBeyondNumbers(part, { left, right }))
  );
}

it("a random formula jumps only at its edges", () => {
  const random = randomFrom(4);
  const elsewhere: string[] = [];
  let jumps = 0;
  for (let i = 0; i < 20000; i++) {
    const formula = randomFormula(random);
    const { tree } = readFormula(formula);
    const isSteep = /\de[\d-]/.test(formula);
    if (!tree || isSteep) continue;
    const jump = jumpOf(valueOf(tree, 1), {
      left: -4 * random.share(),
      right: 4 * random.share(),
    });
    if (!jump || isBeyondNumbers(tree, jump)) continue;
    jumps++;
    if (!edgesOf(tree).some((edge) => isReached(edge, jump)))
      elsewhere.push(`${formula} at ${jump.left}`);
  }
  expect(elsewhere).toEqual([]);
  expect(jumps).toBeGreaterThan(500);
});

describe("the places where a function bends or jumps are edges", () => {
  it.each([
    ["abs(t-1)", 1],
    ["sign(2t-1)", 0.5],
    ["tri(t)", -1],
    ["tri(t)", 0],
    ["tri(t)", 1],
    ["rect(t/2)", 1],
    ["min(1, t, 3-t)", 1],
    ["max(1, t, 3-t)", 1.5],
    ["t mod 0.5", 1.5],
    ["round(t)", 1.5],
    ["tan(t)", -Math.PI / 2],
    ["atan2(0, t)", 0],
    ["sqrt(1-t^2)", 1],
    ["t^0.5", 0],
    ["0^t", 0],
    ["1/t^2", 0],
    ["0 < t < T", 1],
    ["delta(t) + (t>2 ? 1 : 0)", 2],
  ])("%s at %d", (formula, t) => {
    const edges = edgesOf(readFormula(formula).tree!);
    expect(edges.some((edge) => isReached(edge, { left: t, right: t }))).toBe(
      true,
    );
  });

  it.each([
    "exp(-t^2)*sin(t)/T",
    "2^-t",
    "abs(T) + rect(T)*t",
    "delta(t) + gauss(t)",
  ])("%s has none", (formula) =>
    expect(edgesOf(readFormula(formula).tree!)).toEqual([]),
  );
});
