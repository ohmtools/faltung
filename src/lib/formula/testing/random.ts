/** The same numbers in each run: mulberry32 */
export function randomFrom(seed: number) {
  let state = seed;
  const share = () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
  const below = (end: number) => Math.floor(share() * end);
  const oneOf = <T>(all: readonly T[]) => all[below(all.length)];
  return { share, below, oneOf };
}

export type Random = ReturnType<typeof randomFrom>;

const VALUES = ["t", "t", "t", "x", "tau", "τ", "T", "T", "pi", "π", "e", "E"];
const NUMBERS = ["0", "1", "2", "3", "10", "0.5", ".5", "2.", "0.25", "2e3", "1e-7", "3e21"];
const SIGNS = [
  ..."+-*/%^+-*/^−–·×⋅<>≤≥≠",
  ...["<=", ">=", "==", "!=", "&&", "||", " and ", " or ", " xor ", " mod "],
];
const FUNCTIONS = [
  ...["sin", "cos", "tan", "asin", "acos", "atan", "sinh", "cosh", "tanh", "exp", "log", "ln"],
  ...["log10", "log2", "sqrt", "cbrt", "abs", "sign", "floor", "ceil", "round", "sinc", "gauss"],
  ...["rect", "tri", "u", "sigma", "σ", "step", "heaviside"],
];

/** Without a mistake in it, but for the places of impulses, if there are any */
export function randomFormula({ below, oneOf }: Random, names = FUNCTIONS): string {
  function formula(depth: number): string {
    if (depth === 0) return below(3) ? oneOf(VALUES) : oneOf(NUMBERS);
    const part = () => formula(below(depth));
    const whole = () => `${below(2) ? "" : oneOf(names)}(${part()})`;
    const besideEachOther = (left: string, right: string) =>
      left + (/[\p{L}\d]$/u.test(left) && /^\p{L}/u.test(right) ? " " : "") + right;
    switch (below(13)) {
      case 0:
        return `-${part()}`;
      case 1:
        return `+${part()}`;
      case 2:
        return `not ${part()}`;
      case 3:
        return `not(${part()})${oneOf(["", "*2", " t", ">0"])}`;
      case 4:
        return `${part()}%`;
      case 5:
        return `${part()} ? ${part()} : ${part()}`;
      case 6:
        return `${oneOf(["min", "max"])}(${Array.from({ length: 1 + below(4) }, part).join(",")})`;
      case 7:
        return `${oneOf(["atan2", "pow", "mod"])}(${part()}, ${part()})`;
      case 8:
        return besideEachOther(`${below(9)}/${1 + below(9)}`, oneOf(["t", "T", whole()]));
      case 9:
        return besideEachOther(part(), whole());
      case 10:
        return whole();
      default: {
        const [left, sign, right] = [part(), oneOf(SIGNS), part()];
        const isPowerOfPerCent = left.endsWith("%") && sign === "^";
        const isPerCentAndOperator = sign === "%" && right.startsWith("mod(");
        return isPowerOfPerCent || isPerCentAndOperator
          ? `(${left})${sign}(${right})`
          : left + sign + right;
      }
    }
  }
  return formula(1 + below(5));
}

const FRAGMENTS = [
  ...VALUES,
  ...NUMBERS,
  ...SIGNS,
  ...FUNCTIONS,
  ..."()()()?:,;=!~&|'\"[]{}\\#$@_`²³√∗∞é 😀\n\t\0\u00a0\u200b\ud800",
  ...[
    "not",
    "and",
    "mod",
    "min",
    "delta",
    "δ",
    "constructor",
    "__proto__",
    "1e999",
    "1.2.3",
    "2 3",
  ],
];

/** What someone's cat types, or a formula that lost, doubled or got something */
export function randomNonsense(random: Random): string {
  const { below, oneOf } = random;
  if (below(2)) return Array.from({ length: 1 + below(12) }, () => oneOf(FRAGMENTS)).join("");
  const formula = randomFormula(random);
  const [from, to] = [below(formula.length + 1), below(formula.length + 1)];
  return formula.slice(0, from) + oneOf(["", oneOf(FRAGMENTS)]) + formula.slice(to);
}
