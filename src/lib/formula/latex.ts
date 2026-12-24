import { FUNCTIONS } from "./functions";
import type { ComparisonSign, Tree } from "./tree";

type Call = Extract<Tree, { kind: "call" }>;

/** `binds`: what may stand beside it without brackets */
type Written = { tex: string; binds: number };

const CONDITION = 0;
const XOR = 1;
const OR = 2;
const AND = 3;
const COMPARISON = 4;
const MOD = 5;
const SUM = 6;
const PRODUCT = 7;
const PRODUCT_WITHOUT_SIGN = 8;
const PREFIX = 9;
const POWER = 10;
const WHOLE = 11;

const SIGNS: Record<ComparisonSign, string> = {
  "<": "<",
  ">": ">",
  "<=": "\\le",
  ">=": "\\ge",
  "==": "=",
  "!=": "\\ne",
};

const inBrackets = (tex: string) => `\\left(${tex}\\right)`;

const within = ({ tex, binds }: Written, least: number) => (binds < least ? inBrackets(tex) : tex);

/** Two signs in a row are hard to read: 2·(−t) */
const afterSign = (written: Written, least: number) =>
  written.tex.startsWith("-") ? inBrackets(written.tex) : within(written, least);

const inARow = (left: Tree, sign: string, right: Tree, binds: number): Written => ({
  tex: `${within(write(left), binds)} ${sign} ${afterSign(write(right), binds + 1)}`,
  binds,
});

/** Two numbers beside each other would be another number, or a mixed one: 2·½ */
function besideEachOther(left: Tree, right: Tree): Written {
  const [before, after] = [
    within(write(left), PRODUCT_WITHOUT_SIGN),
    afterSign(write(right), PREFIX),
  ];
  const needsSign = /^(\\frac{)*\d/.test(after) && !before.endsWith("\\right)");
  return { tex: `${before} ${needsSign ? "\\cdot " : ""}${after}`, binds: PRODUCT_WITHOUT_SIGN };
}

function number(value: number): Written {
  const [digits, exponent] = String(value).split("e");
  if (!exponent) return { tex: digits, binds: WHOLE };
  return { tex: `${digits}\\cdot 10^{${Number(exponent)}}`, binds: PREFIX };
}

/** The first row that holds counts, so what is left for the last one needs no words */
function cases(tree: Tree): string[] {
  if (tree.kind !== "condition") return [write(tree).tex];
  return [`${write(tree.yes).tex} & ${write(tree.when).tex}`, ...cases(tree.no)];
}

function call({ name, args }: Call): Written {
  const written = args.map(write);
  const [first, second] = written;
  switch (name) {
    case "^":
      return { tex: `${within(first, WHOLE)}^{${second.tex}}`, binds: POWER };
    case "%":
      return { tex: `${within(first, WHOLE)}\\,\\%`, binds: POWER };
    case "¬":
      return { tex: `\\lnot ${afterSign(first, PREFIX)}`, binds: PREFIX };
    case "mod":
      return {
        tex: `${within(first, PRODUCT_WITHOUT_SIGN)} \\bmod ${afterSign(second, PRODUCT_WITHOUT_SIGN)}`,
        binds: MOD,
      };
    case "∧":
      return inARow(args[0], "\\land", args[1], AND);
    case "∨":
      return inARow(args[0], "\\lor", args[1], OR);
    case "⊻":
      return {
        tex: `${within(first, COMPARISON)} \\oplus ${within(second, COMPARISON)}`,
        binds: XOR,
      };
  }
  const { tex = name } = FUNCTIONS[name];
  const list = written.map((arg) => arg.tex).join(", ");
  return {
    tex: typeof tex === "string" ? `${tex}${inBrackets(list)}` : tex.join(list),
    binds: WHOLE,
  };
}

function write(tree: Tree): Written {
  switch (tree.kind) {
    case "t":
      return { tex: tree.name ? "\\tau" : "t", binds: WHOLE };
    case "T":
      return { tex: "T", binds: WHOLE };
    case "number":
      return tree.name
        ? { tex: tree.name === "pi" ? "\\pi" : "e", binds: WHOLE }
        : number(tree.value);
    case "impulse":
      return { tex: `\\delta${inBrackets(write(tree.of).tex)}`, binds: WHOLE };
    case "negative":
      return {
        tex: `-${afterSign(write(tree.of), PRODUCT_WITHOUT_SIGN)}`,
        binds: PRODUCT_WITHOUT_SIGN,
      };
    case "sum":
      return inARow(tree.left, "+", tree.right, SUM);
    case "difference":
      return inARow(tree.left, "-", tree.right, SUM);
    case "product":
      return tree.isWithoutSign
        ? besideEachOther(tree.left, tree.right)
        : inARow(tree.left, "\\cdot", tree.right, PRODUCT);
    case "quotient":
      return {
        tex: `\\frac{${write(tree.left).tex}}{${write(tree.right).tex}}`,
        binds: POWER,
      };
    case "comparison":
      return {
        tex: tree.sides
          .map((side, i) => `${i ? `${SIGNS[tree.signs[i - 1]]} ` : ""}${within(write(side), MOD)}`)
          .join(" "),
        binds: COMPARISON,
      };
    case "condition":
      return {
        tex: `\\begin{cases}${cases(tree).join(" \\\\ ")}\\end{cases}`,
        binds: CONDITION,
      };
    case "call":
      return call(tree);
  }
}

export const texOf = (tree: Tree): string => write(tree).tex;
