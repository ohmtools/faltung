import type { Tree } from "./tree";

/** Each by itself, or those that lie `every` apart, one of them at `from` */
export type Levels = readonly number[] | { from: number; every: number };

/** The value may jump or bend where `of` reaches one of the levels. */
export type Edge = { of: Tree; at: Levels };

type Definition = {
  takes: [min: number, max: number];
  value: (...args: number[]) => number;
  /** Among these are all places where it jumps or bends */
  edges?: (...args: Tree[]) => Edge[];
  /** In LaTeX: its name before brackets, or what stands around the argument. An operator has none. */
  tex?: string | [before: string, after: string];
};

const at =
  (...levels: number[]) =>
  (of: Tree): Edge[] => [{ of, at: levels }];

const every =
  (distance: number, from = 0) =>
  (of: Tree): Edge[] => [{ of, at: { from, every: distance } }];

const difference = (left: Tree, right: Tree): Tree => ({
  kind: "difference",
  left,
  right,
});

const wherePairsMeet = (...args: Tree[]): Edge[] =>
  args.flatMap((left, i) =>
    args
      .slice(i + 1)
      .map((right) => ({ of: difference(left, right), at: [0] })),
  );

const truth = (is: boolean) => (is ? 1 : 0);

/** One argument */
const of = (
  value: (x: number) => number,
  tex?: Definition["tex"],
  edges?: Definition["edges"],
): Definition => ({ takes: [1, 1], value, tex, edges });

const step = (x: number) => truth(x >= 0);

const upright = (name: string) => `\\operatorname{${name}}`;

const TABLE = {
  sin: of(Math.sin, "\\sin"),
  cos: of(Math.cos, "\\cos"),
  tan: of(Math.tan, "\\tan", every(Math.PI, Math.PI / 2)),
  asin: of(Math.asin, "\\arcsin", at(-1, 1)),
  acos: of(Math.acos, "\\arccos", at(-1, 1)),
  atan: of(Math.atan, "\\arctan"),
  atan2: {
    takes: [2, 2],
    // For JavaScript −0 is not 0: the angle would be −π instead of π.
    value: (y, x) => Math.atan2(y + 0, x + 0),
    tex: upright("atan2"),
    edges: (y, x) => [y, x].flatMap(at(0)),
  },
  sinh: of(Math.sinh, "\\sinh"),
  cosh: of(Math.cosh, "\\cosh"),
  tanh: of(Math.tanh, "\\tanh"),
  exp: of(Math.exp, "\\exp"),
  ln: of(Math.log, "\\ln", at(0)),
  log10: of(Math.log10, "\\log_{10}", at(0)),
  log2: of(Math.log2, "\\log_{2}", at(0)),
  sqrt: of(Math.sqrt, ["\\sqrt{", "}"], at(0)),
  cbrt: of(Math.cbrt, ["\\sqrt[3]{", "}"], at(0)),
  abs: of(Math.abs, ["\\left|", "\\right|"], at(0)),
  sign: of(Math.sign, upright("sgn"), at(0)),
  floor: of(Math.floor, ["\\left\\lfloor ", "\\right\\rfloor "], every(1)),
  ceil: of(Math.ceil, ["\\left\\lceil ", "\\right\\rceil "], every(1)),
  round: of(
    (x) => Math.sign(x) * Math.round(Math.abs(x)),
    upright("round"),
    every(1, 0.5),
  ),
  sinc: of(
    (x) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)),
    upright("sinc"),
  ),
  gauss: of((x) => Math.exp(-Math.PI * x * x), upright("gauss")),
  rect: of(
    (x) => (Math.abs(x) === 0.5 ? 0.5 : truth(Math.abs(x) < 0.5)),
    upright("rect"),
    at(-0.5, 0.5),
  ),
  tri: of((x) => Math.max(0, 1 - Math.abs(x)), upright("tri"), at(-1, 0, 1)),
  u: of(step, "u", at(0)),
  sigma: of(step, "\\sigma", at(0)),
  min: {
    takes: [1, Infinity],
    value: Math.min,
    tex: "\\min",
    edges: wherePairsMeet,
  },
  max: {
    takes: [1, Infinity],
    value: Math.max,
    tex: "\\max",
    edges: wherePairsMeet,
  },
  mod: {
    takes: [2, 2],
    value: (a, b) => (b === 0 ? a : a - b * Math.floor(a / b)),
    edges: (left, right) => [
      { of: { kind: "quotient", left, right }, at: { from: 0, every: 1 } },
      { of: right, at: [0] },
    ],
  },
  "^": {
    takes: [2, 2],
    value: (base, exponent) => base ** exponent,
    edges(base, exponent) {
      const isPolynomial =
        exponent.kind === "number" &&
        Number.isInteger(exponent.value) &&
        exponent.value >= 0;
      const isNeverZero = base.kind === "number" && base.value !== 0;
      return isPolynomial || isNeverZero ? [] : [base, exponent].flatMap(at(0));
    },
  },
  "%": of((x) => x / 100),
  "¬": of((x) => truth(!x)),
  "∧": { takes: [2, 2], value: (a, b) => truth(!!a && !!b) },
  "⊻": { takes: [2, 2], value: (a, b) => truth(!a !== !b) },
  "∨": { takes: [2, 2], value: (a, b) => truth(!!a || !!b) },
} satisfies Record<string, Definition>;

export type FunctionName = keyof typeof TABLE;

/** What a call can be of: the functions, each under one name, and the operators that no impulse can stand in */
export const FUNCTIONS: Record<FunctionName, Definition> = TABLE;
