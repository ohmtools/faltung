import type { Tree } from "./tree";

/** All of `at`, or those that lie `every` apart, one of them at `from` */
export type Levels = readonly number[] | { from: number; every: number };

/** The value may jump or bend where `of` reaches one of the levels. */
export type Edge = { of: Tree; at: Levels };

type Definition = {
  takes: [min: number, max: number];
  value: (...args: number[]) => number;
  /** Among these are all places where it jumps or bends */
  edges?: (...args: Tree[]) => Edge[];
};

const at =
  (...levels: number[]) =>
  (of: Tree): Edge[] => [{ of, at: levels }];

const every =
  (distance: number, from = 0) =>
  (of: Tree): Edge[] => [{ of, at: { from, every: distance } }];

const difference = (left: Tree, right: Tree): Tree => ({ kind: "difference", left, right });

const wherePairsMeet = (...args: Tree[]): Edge[] =>
  args.flatMap((left, i) =>
    args.slice(i + 1).map((right) => ({ of: difference(left, right), at: [0] })),
  );

const truth = (is: boolean) => (is ? 1 : 0);

const smooth = (value: (x: number) => number): Definition => ({ takes: [1, 1], value });

const step: Definition = { takes: [1, 1], value: (x) => truth(x >= 0), edges: at(0) };

const TABLE = {
  sin: smooth(Math.sin),
  cos: smooth(Math.cos),
  tan: { takes: [1, 1], value: Math.tan, edges: every(Math.PI, Math.PI / 2) },
  asin: { takes: [1, 1], value: Math.asin, edges: at(-1, 1) },
  acos: { takes: [1, 1], value: Math.acos, edges: at(-1, 1) },
  atan: smooth(Math.atan),
  atan2: { takes: [2, 2], value: Math.atan2, edges: at(0) },
  sinh: smooth(Math.sinh),
  cosh: smooth(Math.cosh),
  tanh: smooth(Math.tanh),
  exp: smooth(Math.exp),
  ln: { takes: [1, 1], value: Math.log, edges: at(0) },
  log10: { takes: [1, 1], value: Math.log10, edges: at(0) },
  log2: { takes: [1, 1], value: Math.log2, edges: at(0) },
  sqrt: { takes: [1, 1], value: Math.sqrt, edges: at(0) },
  cbrt: { takes: [1, 1], value: Math.cbrt, edges: at(0) },
  abs: { takes: [1, 1], value: Math.abs, edges: at(0) },
  sign: { takes: [1, 1], value: Math.sign, edges: at(0) },
  floor: { takes: [1, 1], value: Math.floor, edges: every(1) },
  ceil: { takes: [1, 1], value: Math.ceil, edges: every(1) },
  round: {
    takes: [1, 1],
    value: (x) => Math.sign(x) * Math.round(Math.abs(x)),
    edges: every(1, 0.5),
  },
  sinc: smooth((x) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x))),
  gauss: smooth((x) => Math.exp(-Math.PI * x * x)),
  rect: {
    takes: [1, 1],
    value: (x) => (Math.abs(x) === 0.5 ? 0.5 : truth(Math.abs(x) < 0.5)),
    edges: at(-0.5, 0.5),
  },
  tri: { takes: [1, 1], value: (x) => Math.max(0, 1 - Math.abs(x)), edges: at(-1, 0, 1) },
  u: step,
  sigma: step,
  min: { takes: [1, Infinity], value: Math.min, edges: wherePairsMeet },
  max: { takes: [1, Infinity], value: Math.max, edges: wherePairsMeet },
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
    edges: (base, exponent) =>
      exponent.kind === "number" && Number.isInteger(exponent.value) && exponent.value >= 0
        ? []
        : [{ of: base, at: [0] }],
  },
  "%": smooth((x) => x / 100),
  not: smooth((x) => truth(!x)),
  and: { takes: [2, 2], value: (a, b) => truth(!!a && !!b) },
  xor: { takes: [2, 2], value: (a, b) => truth(!a !== !b) },
  or: { takes: [2, 2], value: (a, b) => truth(!!a || !!b) },
} satisfies Record<string, Definition>;

export type FunctionName = keyof typeof TABLE;

/** What a call can be of: the functions, each under one name, and the operators that no impulse can stand in */
export const FUNCTIONS: Record<FunctionName, Definition> = TABLE;
