import katex from "katex";
import { describe, expect, it, vi } from "vitest";

import { hasImpulse, readFormula, texOf, valueOf, type Tree } from ".";
import { readLatex } from "./testing/read-latex";
import { randomFormula, randomFrom, randomNonsense } from "./testing/random";

// Thousands of formulas take their time on a busy machine.
vi.setConfig({ testTimeout: 60_000 });

const times = [-3.7, -1, -0.5, 0, 0.3, 0.5, 1, 2.25, 40];

function valuesOf(tree: Tree) {
  return [1, 0.3, 1000].flatMap((T) => times.map(valueOf(tree, T)));
}

function expectToBeRight(formula: string, tree: Tree) {
  const values = valuesOf(tree);
  expect(values.every(Number.isFinite), formula).toBe(true);
  const tex = texOf(tree);
  katex.renderToString(tex, { throwOnError: true, strict: false });
  const read = valuesOf(readLatex(tex));
  for (const [i, value] of values.entries())
    expect(
      Math.abs(read[i] - value),
      `${formula} as ${tex}: ${read[i]}, not ${value}`,
    ).toBeLessThanOrEqual(1e-9 * Math.abs(value));
}

describe("a random formula", () => {
  it("is read, has a finite value everywhere and means the same in LaTeX", () => {
    const random = randomFrom(1);
    for (let i = 0; i < 4000; i++) {
      const formula = randomFormula(random);
      const { tree, problem } = readFormula(formula);
      expect(problem, formula).toBeNull();
      expectToBeRight(formula, tree!);
    }
  });

  it("with impulses in it is as good, or its impulses are out of place", () => {
    const random = randomFrom(2);
    let good = 0;
    for (let i = 0; i < 2000; i++) {
      const formula = randomFormula(random, ["delta", "δ", "dirac"]);
      const { tree, problem } = readFormula(formula);
      if (problem)
        expect(problem, formula).toEqual({ kind: "impulse-out-of-place" });
      else {
        if (hasImpulse(tree)) good++;
        expectToBeRight(formula, tree);
      }
    }
    expect(good).toBeGreaterThan(50);
  });
});

describe("nonsense", () => {
  it("is a mistake at a place that exists, or a formula like any other", () => {
    const random = randomFrom(3);
    const kinds = new Set<string>();
    for (let i = 0; i < 8000; i++) {
      const typed = randomNonsense(random);
      const { tree, problem } = readFormula(typed);
      kinds.add(problem?.kind ?? "none");
      if (tree) expectToBeRight(typed, tree);
      if (problem?.kind !== "syntax") continue;
      expect(problem.at, typed).toBeGreaterThanOrEqual(1);
      expect(problem.at, typed).toBeLessThanOrEqual(typed.length + 1);
    }
    expect(kinds.size).toBe(11);
  });
});
