import { describe, expect, it } from "vitest";

import {
  type Fields,
  type InputProblem,
  readFields,
  readNumber,
  type Right,
  START,
} from "./fields";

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
  const wrong = { f: "y", g: "", T: "-1", from: "x" };
  it.each<[patch: Partial<Fields>, problem: InputProblem | null]>([
    [{}, null],
    [{ T: "0,5", from: "-1,5", to: "2.5" }, null],
    [{ from: "-100", to: "100" }, null],
    // One at a time: that of the field furthest to the left
    [wrong, { in: "f", problem: { kind: "unknown-symbol", name: "y" } }],
    [
      { ...wrong, f: "t" },
      { in: "g", problem: { kind: "empty" } },
    ],
    [{ ...wrong, f: "t", g: "t" }, { in: "T" }],
    [{ T: "0" }, { in: "T" }],
    [{ T: "" }, { in: "T" }],
    [{ from: "" }, { in: "range", problem: "not-numbers" }],
    [{ to: "Infinity" }, { in: "range", problem: "not-numbers" }],
    [{ from: "2" }, { in: "range", problem: "order" }],
    [{ from: "3" }, { in: "range", problem: "order" }],
    [
      { from: "-100", to: "100.5" },
      { in: "range", problem: "too-wide" },
    ],
  ])("with %j in the fields: %j", (patch, problem) =>
    expect(readFields({ ...START, ...patch }).problems[0] ?? null).toEqual(
      problem,
    ),
  );
});

/** What is drawn after the fields have held all of `typed`, one after the other */
function drawnAfter(...typed: Fields[]) {
  const { formulas, T, from, to } = typed.reduce<Right | undefined>(
    (last, fields) => readFields(fields, last).right,
    undefined,
  )!;
  return { f: formulas.f.text, g: formulas.g.text, T, from, to };
}

describe("while something is wrong, the last that was right is drawn", () => {
  const before: Fields = { f: "t", g: "t^2", T: "3", from: "-4", to: "5" };
  const drawn = drawnAfter(before);

  it("takes over everything that is right", () => {
    expect(drawn).toMatchObject({ T: 3, from: -4, to: 5 });
    expect(drawn.f).not.toBe(drawnAfter(START).f);
  });

  it.each<[wrong: Partial<Fields>, what: string]>([
    [{ f: "t +" }, "f"],
    [{ g: "" }, "g"],
    [{ T: "0" }, "T"],
    [{ T: "Infinity" }, "T"],
    // One end alone would give a range that nobody has asked for
    [{ from: "-1", to: "" }, "the range"],
    [{ from: "1", to: "-1" }, "the range"],
  ])("%j keeps %s", (wrong) =>
    expect(drawnAfter(before, { ...before, ...wrong })).toEqual(drawn),
  );

  it("keeps only what is wrong", () => {
    const next = drawnAfter(before, {
      f: "t +",
      g: "rect(t/T)",
      T: "2",
      from: "1",
      to: "-1",
    });
    expect(next).toEqual({
      f: drawn.f,
      g: drawnAfter(START).g,
      T: 2,
      from: -4,
      to: 5,
    });
  });

  it("starts with rectangle ∗ rectangle when a link is wrong", () => {
    expect(drawnAfter({ f: "(", g: "(", T: "", from: "", to: "" })).toEqual(
      drawnAfter(START),
    );
  });
});
