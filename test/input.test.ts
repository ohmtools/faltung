import { describe, expect, it } from "vitest";

import {
  drawnAfter,
  EXAMPLES,
  exampleIn,
  fieldsOf,
  insert,
  linkOf,
  problemIn,
  problemOf,
  readNumber,
  valueOf,
  type Fields,
  type InputProblem,
} from "./logic";

const START: Fields = { f: "rect(t/T)", g: "rect(t/T)", T: "1", a: "-2", b: "2" };

describe("a number in a field", () => {
  it.each([
    ["2", 2],
    ["-2.5", -2.5],
    ["0,5", 0.5],
    ["−1,5", -1.5],
    ["–3", -3],
    [" 4 ", 4],
    ["1e2", 100],
  ])("%j is %d", (typed, value) => expect(readNumber(typed)).toBe(value));

  it.each(["", " ", "x", "1/2", "1,000.5", "2T", "-"])("%j is none", (typed) =>
    expect(readNumber(typed)).toBeNaN(),
  );
});

describe("the mistake that is said", () => {
  const wrong = { f: "y", g: "", T: "-1", a: "x" };
  it.each<[patch: Partial<Fields>, problem: InputProblem | null]>([
    [{}, null],
    [{ T: "0,5", a: "-1,5", b: "2.5" }, null],
    [{ a: "-100", b: "100" }, null],
    // One at a time: that of the field furthest to the left
    [wrong, { in: "f", problem: { kind: "unknown-symbol", name: "y" } }],
    [
      { ...wrong, f: "t" },
      { in: "g", problem: { kind: "empty" } },
    ],
    [{ ...wrong, f: "t", g: "t" }, { in: "T" }],
    [{ T: "0" }, { in: "T" }],
    [{ T: "" }, { in: "T" }],
    [{ a: "" }, { in: "range", problem: "not-numbers" }],
    [{ b: "Infinity" }, { in: "range", problem: "not-numbers" }],
    [{ a: "2" }, { in: "range", problem: "order" }],
    [{ a: "3" }, { in: "range", problem: "order" }],
    [
      { a: "-100", b: "100.5" },
      { in: "range", problem: "too-wide" },
    ],
  ])("with %j in the fields: %j", (patch, problem) =>
    expect(problemIn({ ...START, ...patch })).toEqual(problem),
  );
});

describe("while something is wrong, the last that was right is drawn", () => {
  const before: Fields = { f: "t", g: "t^2", T: "3", a: "-4", b: "5" };
  const drawn = drawnAfter([before]);

  it("takes over everything that is right", () => {
    expect(drawn).toMatchObject({ T: 3, a: -4, b: 5 });
    expect(drawn.f).not.toBe(drawnAfter([START]).f);
  });

  it.each<[wrong: Partial<Fields>, what: string]>([
    [{ f: "t +" }, "f"],
    [{ g: "" }, "g"],
    [{ T: "0" }, "T"],
    [{ T: "Infinity" }, "T"],
    // One end alone would give a range that nobody has asked for
    [{ a: "-1", b: "" }, "the range"],
    [{ a: "1", b: "-1" }, "the range"],
  ])("%j keeps %s", (wrong) =>
    expect(drawnAfter([before, { ...before, ...wrong }])).toEqual(drawn),
  );

  it("keeps only what is wrong", () => {
    const next = drawnAfter([before, { f: "t +", g: "rect(t/T)", T: "2", a: "1", b: "-1" }]);
    expect(next).toEqual({ f: drawn.f, g: drawnAfter([START]).g, T: 2, a: -4, b: 5 });
  });

  it("starts with rectangle ∗ rectangle when a link is wrong", () => {
    expect(drawnAfter([{ f: "(", g: "(", T: "", a: "", b: "" }])).toEqual(drawnAfter([START]));
  });
});

describe("a link", () => {
  it("brings back what was typed, whatever is in it", () => {
    const typed = { f: "t>0 && t<T ? 50% : δ(t)", g: "a+b=c#&f=1", T: "0,5", a: " −2", b: "" };
    expect(fieldsOf(linkOf(typed))).toEqual(typed);
  });

  it.each([
    ["#f=t&g=2t", { ...START, f: "t", g: "2t" }],
    ["#f=t+%2B+1&g=2t&T=2", { ...START, f: "t + 1", g: "2t", T: "2" }],
    ["", null],
    ["#", null],
    ["#f=t", null],
    ["#g=t&T=1", null],
  ])("%j holds %j", (hash, fields) => expect(fieldsOf(hash)).toEqual(fields));
});

describe("the examples", () => {
  it.each(EXAMPLES)("$name.en can be drawn and shows something", ({ f, g, a, b }) => {
    expect([problemOf(f), problemOf(g)]).toEqual([null, null]);
    expect(problemIn({ f, g, T: "1", a: String(a), b: String(b) })).toBeNull();
  });

  it("are recognised whatever T is and however their numbers are written", () => {
    for (const example of EXAMPLES) {
      const { f, g, a, b } = example;
      expect(
        exampleIn({ f: ` ${f} `, g, T: "2", a: String(a).replace(".", ","), b: String(b) }),
      ).toBe(example);
      expect(exampleIn({ f, g, T: "2", a: String(a), b: String(b + 1) })).toBeNull();
    }
    expect(exampleIn({ ...START, g: "tri(t/T)" })).toBeNull();
  });

  it("has a g in the guide’s that looks different once it is mirrored", () => {
    const { g } = EXAMPLES.find(({ name }) => name.de === "Rechteck ∗ Exp-Abfall")!;
    expect(valueOf(g, 0.5)).not.toBeCloseTo(valueOf(g, -0.5), 1);
  });
});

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
