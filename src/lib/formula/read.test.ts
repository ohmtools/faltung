import katex from "katex";
import { describe, expect, it } from "vitest";

import { edgesOf, readFormula, texOf, valueOf, type Problem } from ".";

describe("what belongs together", () => {
  it.each([
    // A fraction of two plain numbers, wherever it stands before a factor
    ["-1/2t", "(-1/2)(t)"],
    ["(t)1/2t", "(t)(1/2)(t)"],
    ["8/4/2t", "8/((4/2)(t))"],
    ["-t^2/3t", "(-(t^2))/((3)(t))"],
    ["(1)/2t", "1/((2)(t))"],
    ["pi/2t", "pi/((2)(t))"],
    ["1/2 mod t", "(1/2) mod t"],
    // Per cent, unless something follows that can be divided by
    ["2^5%", "(2^5)%"],
    ["-5%", "(-5)%"],
    ["50%*t", "(50%)*t"],
    ["5%%", "(5%)%"],
    ["5% and t", "(5%) and t"],
    ["5% mod 3", "mod((5%), 3)"],
    ["5% t", "mod(5, t)"],
    ["5%-2t", "mod(5, (-2)(t))"],
    ["5%+3", "mod(5, 3)"],
    ["t+5%", "t+(5%)"],
    // `not` before brackets around what is true or not was always read like a function
    ["not(t>0)*t", "(not(t>0))*t"],
    ["not(t>0 and t<1) t", "(not(t>0 and t<1))(t)"],
    ["not (t-1)>0", "not((t-1)>0)"],
    ["not t>0 and t<1", "(not(t>0)) and (t<1)"],
    ["2*not t>0", "2*(not(t>0))"],
    // Other spellings
    ["t 2", "(t)(2)"],
    ["2e−3t", "0.002t"],
    ["2e-t", "(2)(e)-t"],
    ["t>0 ∧ ¬t", "t>0 and not t"],
  ])("%s is %s", (formula, inBrackets) => {
    const { tree } = readFormula(inBrackets);
    expect(tree).not.toBeNull();
    expect(readFormula(formula)).toEqual({ tree, problem: null });
  });
});

describe("a mistake", () => {
  it.each<[formula: string, problem: Problem]>([
    ["", { kind: "empty" }],
    ["   ", { kind: "empty" }],
    ["t+", { kind: "syntax", at: 3 }],
    ["(t", { kind: "syntax", at: 3 }],
    ["t)", { kind: "syntax", at: 2 }],
    ["*t", { kind: "syntax", at: 1 }],
    ["2 3", { kind: "syntax", at: 3 }],
    ["0,5", { kind: "syntax", at: 2 }],
    ["t>0?t", { kind: "syntax", at: 6 }],
    ["t²", { kind: "syntax", at: 2 }],
    ["rect", { kind: "needs-argument", name: "rect" }],
    ["sin t", { kind: "needs-argument", name: "sin" }],
    ["y", { kind: "unknown-symbol", name: "y" }],
    ["tT", { kind: "unknown-symbol", name: "tT" }],
    ["constructor", { kind: "unknown-symbol", name: "constructor" }],
    ["foo(t)", { kind: "unknown-function", name: "foo" }],
    ["Rect(t)", { kind: "unknown-function", name: "Rect" }],
    ["toString(t)", { kind: "unknown-function", name: "toString" }],
    ["rect()", { kind: "arity", name: "rect", min: 1, max: 1 }],
    ["rect(t, 2)", { kind: "arity", name: "rect", min: 1, max: 1 }],
    ["mod(t)", { kind: "arity", name: "mod", min: 2, max: 2 }],
    ["max()", { kind: "arity", name: "max", min: 1, max: Infinity }],
    ["t!", { kind: "operator", op: "!" }],
    ["t.^2", { kind: "operator", op: ".^" }],
    ["t**2", { kind: "operator", op: "**" }],
    ["|t|", { kind: "operator", op: "|" }],
    ["t'", { kind: "operator", op: "'" }],
    ["'t'", { kind: "constant" }],
    ["5%^2", { kind: "syntax", at: 3 }],
    ["2 not t", { kind: "syntax", at: 3 }],
    ["and t", { kind: "syntax", at: 1 }],
    ["mod", { kind: "needs-argument", name: "mod" }],
    ["step(t, 1)", { kind: "arity", name: "step", min: 1, max: 1 }],
    ["f(t) = t", { kind: "unsupported" }],
    ["y == 3", { kind: "unknown-symbol", name: "y" }],
  ])("%j gives %j", (formula, problem) =>
    expect(readFormula(formula).problem).toEqual(problem),
  );

  it.each([
    '"a"',
    "1e400",
    "Infinity",
    "null",
    "[1]",
    "a = 3",
    "t; 2",
    "t\n2",
    "t.x",
    "t[1]",
    "1:3",
    "√t",
  ])("%j is one", (formula) =>
    expect(readFormula(formula).problem).not.toBeNull(),
  );

  it.each<[string, number]>([
    ["τ+", 3],
    ["δ(t", 4],
    ["t≥)", 3],
  ])("counts the characters as they were typed: %s", (formula, at) =>
    expect(readFormula(formula).problem).toEqual({ kind: "syntax", at }),
  );

  it("is the first one from the left", () => {
    expect(readFormula("delta(t)^2 + y + )").problem).toEqual({
      kind: "impulse-out-of-place",
    });
    expect(readFormula("y + delta(t)^2 + )").problem).toEqual({
      kind: "unknown-symbol",
      name: "y",
    });
    expect(readFormula(") + delta(t)^2 + y").problem).toEqual({
      kind: "syntax",
      at: 1,
    });
  });

  it.each([
    "delta(t)^2",
    "delta(t)*delta(t)",
    "exp(delta(t))",
    "delta(t) > 0",
    "1/delta(t)",
    "delta(0)",
    "delta(delta(t))",
    "delta(T)",
    "2 mod delta(t)",
    "delta(t)%",
    "delta(t) ? 1 : 0",
    "0 < delta(t) < 1",
    "(1 + delta(t))*(t > 0 ? delta(t) : 1)",
  ])("is an impulse out of place: %s", (formula) =>
    expect(readFormula(formula).problem).toEqual({
      kind: "impulse-out-of-place",
    }),
  );

  it.each([
    "-(1 + 2delta(t))/3",
    "t > 0 ? delta(t-1) : t*delta(t+1)",
    "(delta(t) + 1)*t",
  ])("is none in %s", (formula) =>
    expect(readFormula(formula).problem).toBeNull(),
  );
});

describe("a formula without end", () => {
  const LEVELS = [
    ["(", "t", ")"],
    ["-", "t", ""],
    ["not ", "t", ""],
    ["2^", "t", ""],
    ["1/(", "t", ")"],
    ["", "t", "/t"],
    ["t?", "1", ":0"],
    ["t?1:", "0", ""],
    ["sqrt(", "t", ")"],
  ];

  it.each([...LEVELS, ["", "t", "+t"], ["", "t", " t"]])(
    "is not supported: %s…%s…%s",
    (before, middle, after) =>
      expect(
        readFormula(before.repeat(1e4) + middle + after.repeat(1e4)).problem,
      ).toEqual({
        kind: "unsupported",
      }),
  );

  it.each<[string, string, string, number]>([
    ...LEVELS.map(
      ([before, middle, after]) =>
        [before, middle, after, 99] as [string, string, string, number],
    ),
    ["", "t", "+t", 900],
    ["", "t", " t", 900],
  ])("works right up to that: %s…%s…%s", (before, middle, after, times) => {
    const { tree } = readFormula(
      before.repeat(times) + middle + after.repeat(times),
    );
    expect(valueOf(tree!, 1)(1)).toBeTypeOf("number");
    expect(edgesOf(tree!)).toBeInstanceOf(Array);
    expect(katex.renderToString(texOf(tree!), { throwOnError: true })).not.toBe(
      "",
    );
  });
});

describe("the value", () => {
  it.each([
    // What a factor of 0 cuts away is gone, even where it is no number
    ["1 + (t>0)*sqrt(t)", -1, 1],
    ["1 + u(t)/sqrt(t)", -1, 1],
    ["1 + sqrt(t)*delta(t-1)", -1, 1],
    ["t>0 ? sqrt(t) : 1", -1, 1],
    ["round(t)", -2.5, -3],
    ["mod(t, 0)", 3, 3],
    ["atan2(-t, -1)", 0, Math.PI],
  ])("of %s at %d is %d", (formula, t, value) =>
    expect(valueOf(readFormula(formula).tree!, 1)(t)).toBeCloseTo(value, 10),
  );
});
