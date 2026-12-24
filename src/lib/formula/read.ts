import { FUNCTIONS, type FunctionName } from "./functions";
import { tokensOf, type Token } from "./tokens";
import {
  hasImpulseOutOfPlace,
  partsOf,
  type ComparisonSign,
  type Problem,
  type Tree,
} from "./tree";

export type Reading = { tree: Tree; problem: null } | { tree: null; problem: Problem };

class Mistake extends Error {
  constructor(readonly problem: Problem) {
    super(problem.kind);
  }
}

const CONDITION = 1;
const COMPARISON = 5;
const PRODUCT = 7;
const PRODUCT_WITHOUT_SIGN = 8;
const PERCENT = 9;
const MINUS = 10;

/** How strongly the signs between two operands bind */
const BINDS = new Map([
  ["?", CONDITION],
  ["∨", 2],
  ["⊻", 3],
  ["∧", 4],
  ...["<", ">", "<=", ">=", "==", "!="].map((sign) => [sign, COMPARISON] as const),
  ["+", 6],
  ["-", 6],
  ["*", PRODUCT],
  ["/", PRODUCT],
  ["%", PRODUCT],
  ["mod", PRODUCT],
  ["^", 11],
]);

const PI: Tree = { kind: "number", value: Math.PI, name: "pi" };
const E: Tree = { kind: "number", value: Math.E, name: "e" };
const TAU: Tree = { kind: "t", name: "tau" };

const VALUES = new Map<string, Tree>([
  ["t", { kind: "t" }],
  ["x", { kind: "t" }],
  ["tau", TAU],
  ["τ", TAU],
  ["T", { kind: "T" }],
  ["pi", PI],
  ["PI", PI],
  ["π", PI],
  ["e", E],
  ["E", E],
]);

const OTHER_NAMES_OF_FUNCTIONS = new Map<string, FunctionName | "impulse">([
  ["log", "ln"],
  ["pow", "^"],
  ["σ", "sigma"],
  ["step", "sigma"],
  ["heaviside", "sigma"],
  ["δ", "impulse"],
  ["delta", "impulse"],
  ["dirac", "impulse"],
]);

const functionCalled = (name: string) =>
  OTHER_NAMES_OF_FUNCTIONS.get(name) ??
  (Object.hasOwn(FUNCTIONS, name) ? (name as FunctionName) : null);

const UNSUPPORTED = new Set(["=", ";", ":", "[", "{", "\n", "\r"]);
const KNOWN_ELSEWHERE = new Set(["!", "~", "&", "|", "'", "**", ".*", "./", ".^", "∗"]);

function unexpected({ text, typed, at }: Token): Mistake {
  if (UNSUPPORTED.has(text)) return new Mistake({ kind: "unsupported" });
  if (KNOWN_ELSEWHERE.has(text)) return new Mistake({ kind: "operator", op: typed });
  return new Mistake({ kind: "syntax", at });
}

/** What draws and sets a formula goes through it by recursion, and KaTeX has no room for 700 fractions in each other. */
const MOST_NESTED = 100;
const MOST_IN_A_ROW = 1000;

const isInARow = (tree: Tree, part: Tree) =>
  "left" in tree && tree.kind !== "quotient" && part === tree.left;

function read(tokens: Token[]): Tree {
  const depths = new Map<Tree, number>();
  let next = 0;
  let nested = 0;

  function made(tree: Tree): Tree {
    const depth = Math.max(
      0,
      ...partsOf(tree).map(
        (part) => depths.get(part)! + (isInARow(tree, part) ? MOST_NESTED / MOST_IN_A_ROW : 1),
      ),
    );
    if (depth > MOST_NESTED) throw new Mistake({ kind: "unsupported" });
    if (hasImpulseOutOfPlace(tree)) throw new Mistake({ kind: "impulse-out-of-place" });
    depths.set(tree, depth);
    return tree;
  }

  const ahead = () => tokens[next];
  const isAhead = (sign: string) => ahead().text === sign;

  function skip(sign: string) {
    if (!isAhead(sign)) throw unexpected(ahead());
    next++;
  }

  const startsFactor = ({ kind, text }: Token) =>
    text === "(" || (kind === "name" && !BINDS.has(text));

  const startsOperand = (token: Token) =>
    startsFactor(token) || token.kind === "number" || ["+", "-", "¬"].includes(token.text);

  function bindingAhead(): number | undefined {
    const [before, token, after] = tokens.slice(next - 1, next + 2);
    if (token.text === "%" && !startsOperand(after)) return PERCENT;
    const isNumberAfterOther = token.kind === "number" && before.kind !== "number";
    if (startsFactor(token) || isNumberAfterOther) return PRODUCT_WITHOUT_SIGN;
    return BINDS.get(token.text);
  }

  function expression(least: number): Tree {
    // A level is up to three expressions in each other: the whole, a factor, and what stands after a sign.
    if (++nested > 3 * MOST_NESTED) throw new Mistake({ kind: "unsupported" });
    const tree =
      least > PRODUCT_WITHOUT_SIGN
        ? continued(operand(), least)
        : continued(factor(), least, PRODUCT_WITHOUT_SIGN);
    nested--;
    return tree;
  }

  function continued(left: Tree, least: number, most = Infinity): Tree {
    for (;;) {
      const binds = bindingAhead();
      if (binds === undefined || binds < least || binds > most) return left;
      left = made(joined(left, binds));
      most = binds;
    }
  }

  function joined(left: Tree, binds: number): Tree {
    if (binds === PRODUCT_WITHOUT_SIGN)
      return { kind: "product", left, right: factor(), isWithoutSign: true };
    if (binds === COMPARISON) return comparison(left);
    const { text } = tokens[next++];
    switch (text) {
      case "?": {
        const yes = expression(CONDITION);
        skip(":");
        return { kind: "condition", when: left, yes, no: expression(CONDITION) };
      }
      case "+":
        return { kind: "sum", left, right: expression(binds + 1) };
      case "-":
        return { kind: "difference", left, right: expression(binds + 1) };
      case "*":
        return { kind: "product", left, right: expression(binds + 1) };
      case "/":
        return { kind: "quotient", left, right: expression(binds + 1) };
      case "^":
        return { kind: "call", name: "^", args: [left, expression(MINUS)] };
      case "%":
        if (binds === PERCENT) return { kind: "call", name: "%", args: [left] };
        return { kind: "call", name: "mod", args: [left, expression(binds + 1)] };
      default:
        return { kind: "call", name: text as FunctionName, args: [left, expression(binds + 1)] };
    }
  }

  function comparison(first: Tree): Tree {
    const sides = [first];
    const signs: ComparisonSign[] = [];
    while (BINDS.get(ahead().text) === COMPARISON) {
      signs.push(tokens[next++].text as ComparisonSign);
      sides.push(expression(COMPARISON + 1));
    }
    return { kind: "comparison", sides, signs };
  }

  /** One operand of a product without a sign. Two plain numbers in it are a fraction of their own: 1/2t is ½·t. */
  function factor(): Tree {
    const left = expression(PERCENT);
    const [before, sign, number, after] = tokens.slice(next - 1, next + 3);
    const isFraction =
      (left.kind === "number" || (left.kind === "negative" && left.of.kind === "number")) &&
      before.kind === "number" &&
      sign.text === "/" &&
      number.kind === "number" &&
      startsFactor(after);
    if (!isFraction) return left;
    next++;
    return made({ kind: "quotient", left, right: operand() });
  }

  function operand(): Tree {
    const token = tokens[next++];
    if (token.kind === "number") {
      const value = Number(token.text);
      if (!Number.isFinite(value)) throw new Mistake({ kind: "constant" });
      return made({ kind: "number", value });
    }
    if (token.kind === "name") return named(token.text);
    switch (token.text) {
      case "(": {
        const tree = expression(CONDITION);
        skip(")");
        return tree;
      }
      case "+":
        return expression(MINUS);
      case "-":
        return made({ kind: "negative", of: expression(MINUS) });
      case "¬":
        return made({ kind: "call", name: "¬", args: [negated()] });
      case '"':
      case "'":
        throw new Mistake({ kind: "constant" });
      default:
        throw unexpected(token);
    }
  }

  /** `not(t>0)*t` was always read as a call; without brackets around what is true or not, `not` holds for the whole comparison. */
  function negated(): Tree {
    if (!isAhead("(")) return expression(COMPARISON);
    const inBrackets = operand();
    const isTruth =
      inBrackets.kind === "comparison" ||
      (inBrackets.kind === "call" && ["¬", "∧", "⊻", "∨"].includes(inBrackets.name));
    return isTruth ? inBrackets : continued(inBrackets, COMPARISON);
  }

  function named(name: string): Tree {
    const value = VALUES.get(name);
    if (value) return made(value);
    const isCalled = isAhead("(");
    const called = functionCalled(name);
    if (called && !isCalled) throw new Mistake({ kind: "needs-argument", name });
    if (called) return made(call(name, called));
    const isAssigned = tokens.some(({ text }) => text === "=");
    if (isAssigned) throw new Mistake({ kind: "unsupported" });
    throw new Mistake({ kind: isCalled ? "unknown-function" : "unknown-symbol", name });
  }

  function call(typed: string, name: FunctionName | "impulse"): Tree {
    skip("(");
    const args: Tree[] = [];
    if (!isAhead(")")) args.push(expression(CONDITION));
    while (isAhead(",")) {
      next++;
      args.push(expression(CONDITION));
    }
    skip(")");
    const [min, max] = name === "impulse" ? [1, 1] : FUNCTIONS[name].takes;
    if (args.length < min || args.length > max)
      throw new Mistake({ kind: "arity", name: typed, min, max });
    return name === "impulse" ? { kind: "impulse", of: args[0] } : { kind: "call", name, args };
  }

  const tree = expression(CONDITION);
  if (ahead().kind !== "end") throw unexpected(ahead());
  return tree;
}

export function readFormula(formula: string): Reading {
  if (!formula.trim()) return { tree: null, problem: { kind: "empty" } };
  try {
    return { tree: read(tokensOf(formula)), problem: null };
  } catch (mistake) {
    if (mistake instanceof Mistake) return { tree: null, problem: mistake.problem };
    throw mistake;
  }
}
