import {
  analyse,
  type Convolution,
  convolve,
  type Signal,
} from "./convolution";
import { type Problem, readFormula, type Tree } from "./formula";

/** What is typed, exactly; `from` and `to` in multiples of T */
export type Fields = {
  f: string;
  g: string;
  T: string;
  from: string;
  to: string;
};

export const START: Fields = {
  f: "rect(t/T)",
  g: "rect(t/T)",
  T: "1",
  from: "-2",
  to: "2",
};

export type InputProblem =
  | { in: "f" | "g"; problem: Problem }
  | { in: "T" }
  | { in: "range"; problem: "not-numbers" | "order" | "too-wide" };

/** With a point or a comma and any of the three minus signs; NaN if it is none */
export function readNumber(typed: string): number {
  const text = typed.trim().replace(/^[−–]/, "-").replace(",", ".");
  return text === "" ? NaN : Number(text);
}

type Reading<Value> =
  { value: Value; problem: null } | { value: null; problem: InputProblem };

function readT(text: string): Reading<number> {
  const value = readNumber(text);
  return value > 0 && value < Infinity
    ? { value, problem: null }
    : { value: null, problem: { in: "T" } };
}

const WIDEST = 200;

function readRange(fields: Fields): Reading<{ from: number; to: number }> {
  const [from, to] = [readNumber(fields.from), readNumber(fields.to)];
  const problem =
    !Number.isFinite(from) || !Number.isFinite(to)
      ? "not-numbers"
      : from >= to
        ? "order"
        : to - from > WIDEST
          ? "too-wide"
          : null;
  return problem
    ? { value: null, problem: { in: "range", problem } }
    : { value: { from, to }, problem: null };
}

type Name = "f" | "g";

export type Formula = { text: string; tree: Tree };

function readFunction(
  name: Name,
  text: string,
  T: number,
): Reading<{ formula: Formula; signal: Signal }> {
  const { tree, problem } = readFormula(text);
  if (problem) return { value: null, problem: { in: name, problem } };
  const { signal, problem: onlySeenWithT } = analyse(tree, T);
  if (onlySeenWithT)
    return { value: null, problem: { in: name, problem: onlySeenWithT } };
  return { value: { formula: { text, tree }, signal }, problem: null };
}

/** `from` and `to` in multiples of T */
export type Right = {
  formulas: Record<Name, Formula>;
  signals: Record<Name, Signal>;
  T: number;
  from: number;
  to: number;
};

/** What is right in the fields, in place of what is wrong the last that was, and each field's mistake */
export function readFields(
  fields: Fields,
  last?: Right,
): { right: Right; problems: readonly InputProblem[] } {
  const [T, range] = [readT(fields.T), readRange(fields)];
  const rightT = T.value ?? last?.T ?? readT(START.T).value!;
  const [f, g] = (["f", "g"] as const).map((name) => {
    const { value, problem } = readFunction(name, fields[name], rightT);
    // Another T can make a mistake of the last one, too.
    const right =
      value ??
      (last && readFunction(name, last.formulas[name].text, rightT).value) ??
      readFunction(name, START[name], rightT).value!;
    return { ...right, problem };
  });
  const { from, to } = range.value ?? last ?? readRange(START).value!;
  return {
    right: {
      formulas: { f: f.formula, g: g.formula },
      signals: { f: f.signal, g: g.signal },
      T: rightT,
      from,
      to,
    },
    problems: [f, g, T, range].flatMap(({ problem }) => problem ?? []),
  };
}

export const isSameDrawing = (one: Right, other: Right) =>
  one.formulas.f.text === other.formulas.f.text &&
  one.formulas.g.text === other.formulas.g.text &&
  one.T === other.T &&
  one.from === other.from &&
  one.to === other.to;

/** What is right, ready to be drawn; the range in the unit of t */
export type Drawing = {
  f: Signal;
  g: Signal;
  formulas: Record<Name, Formula>;
  T: number;
  from: number;
  to: number;
  convolution: Convolution;
};

export function drawingOf({
  signals: { f, g },
  formulas,
  T,
  ...range
}: Right): Drawing {
  const [from, to] = [range.from * T, range.to * T];
  return {
    f,
    g,
    formulas,
    T,
    from,
    to,
    convolution: convolve(f, g, { T, from, to }),
  };
}
