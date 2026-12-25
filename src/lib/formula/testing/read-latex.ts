import type { FunctionName } from "../functions";
import type { ComparisonSign, Tree } from "../tree";

const FUNCTIONS = new Map<string, FunctionName>([
  ["\\sin", "sin"],
  ["\\cos", "cos"],
  ["\\tan", "tan"],
  ["\\arcsin", "asin"],
  ["\\arccos", "acos"],
  ["\\arctan", "atan"],
  ["\\sinh", "sinh"],
  ["\\cosh", "cosh"],
  ["\\tanh", "tanh"],
  ["\\exp", "exp"],
  ["\\ln", "ln"],
  ["\\log_{10}", "log10"],
  ["\\log_{2}", "log2"],
  ["\\min", "min"],
  ["\\max", "max"],
  ["\\operatorname{atan2}", "atan2"],
  ["\\operatorname{sgn}", "sign"],
  ["\\operatorname{round}", "round"],
  ["\\operatorname{sinc}", "sinc"],
  ["\\operatorname{gauss}", "gauss"],
  ["\\operatorname{rect}", "rect"],
  ["\\operatorname{tri}", "tri"],
  ["\\sigma", "sigma"],
  ["u", "u"],
]);

const AROUND = new Map<string, [after: string, FunctionName]>([
  ["\\sqrt{", ["}", "sqrt"]],
  ["\\sqrt[3]{", ["}", "cbrt"]],
  ["\\left|", ["\\right|", "abs"]],
  ["\\left\\lfloor", ["\\right\\rfloor", "floor"]],
  ["\\left\\lceil", ["\\right\\rceil", "ceil"]],
]);

const VALUES = new Map<string, Tree>([
  ["t", { kind: "t" }],
  ["\\tau", { kind: "t" }],
  ["T", { kind: "T" }],
  ["\\pi", { kind: "number", value: Math.PI }],
  ["e", { kind: "number", value: Math.E }],
]);

const COMPARISONS = new Map<string, ComparisonSign>([
  ["<", "<"],
  [">", ">"],
  ["\\le", "<="],
  ["\\ge", ">="],
  ["=", "=="],
  ["\\ne", "!="],
]);

/** 2·10³ is one number to a reader, so it is one mark. */
const MARK =
  /\d+(?:\.\d+)?(?:\\cdot 10\^{-?\d+})?|\\operatorname{\w+}|\\log_{\d+}|\\sqrt(?:\[3\])?{|\\(?:begin|end){cases}|\\(?:left|right)(?:\\[lr](?:floor|ceil)|[()|])|\\frac{|\^{|\\[a-z]+|\\\\|\\[,%]|\S/g;

/** Reads LaTeX by the rules of mathematics alone, and refuses what somebody could read in two ways. */
export function readLatex(latex: string): Tree {
  const marks = latex.match(MARK) ?? [];
  let next = 0;

  const refuse = (why: string): never => {
    throw new Error(
      `${why} before “${marks.slice(next).join(" ")}” in ${latex}`,
    );
  };
  const isAhead = (...any: string[]) => any.includes(marks[next]);
  const isNumber = (mark = "") => /^\d/.test(mark);
  function found(mark: string): boolean {
    if (!isAhead(mark)) return false;
    next++;
    return true;
  }
  const skip = (mark: string) => found(mark) || refuse(`no ${mark}`);
  function until(end: string): Tree {
    const tree = all();
    skip(end);
    return tree;
  }
  const call = (name: FunctionName, ...args: Tree[]): Tree => ({
    kind: "call",
    name,
    args,
  });

  function all(): Tree {
    const first = comparison();
    if (found("\\oplus")) return call("⊻", first, comparison());
    let either = conjunction(first);
    while (found("\\lor"))
      either = call("∨", either, conjunction(comparison()));
    return either;
  }

  function conjunction(first: Tree): Tree {
    let both = first;
    while (found("\\land")) both = call("∧", both, comparison());
    return both;
  }

  function comparison(): Tree {
    const sides = [sum()];
    const signs: ComparisonSign[] = [];
    while (COMPARISONS.has(marks[next])) {
      signs.push(COMPARISONS.get(marks[next++])!);
      sides.push(sum());
    }
    return signs.length ? { kind: "comparison", sides, signs } : sides[0];
  }

  function sum(): Tree {
    let tree: Tree;
    if (found("-")) tree = { kind: "negative", of: product() };
    else {
      const first = factors();
      if (found("\\bmod")) return call("mod", first, factors());
      tree = product(first);
    }
    while (isAhead("+", "-")) {
      const kind = marks[next++] === "+" ? "sum" : "difference";
      tree = { kind, left: tree, right: product() };
    }
    return tree;
  }

  function product(first = factors()): Tree {
    let tree = first;
    while (found("\\cdot"))
      tree = { kind: "product", left: tree, right: factors() };
    return tree;
  }

  function factors(): Tree {
    let tree = factor();
    while (startsFactor()) {
      if (isNumber(marks[next]) && marks[next - 1] !== "\\right)")
        refuse("one number or two");
      if (
        isNumber(marks[next - 1]) &&
        isAhead("\\frac{") &&
        isNumber(marks[next + 1])
      )
        refuse("a mixed number");
      tree = { kind: "product", left: tree, right: factor() };
    }
    return tree;
  }

  const startsFactor = () =>
    isNumber(marks[next]) ||
    [VALUES, FUNCTIONS, AROUND].some((names) => names.has(marks[next])) ||
    isAhead("\\left(", "\\frac{", "\\delta", "\\lnot");

  function factor(): Tree {
    if (found("\\lnot")) return call("¬", factor());
    const base = whole();
    const tree = found("^{") ? call("^", base, until("}")) : base;
    if (!found("\\,")) return tree;
    if (tree !== base) refuse("per cent of what");
    skip("\\%");
    return call("%", tree);
  }

  function whole(): Tree {
    const mark = marks[next++] ?? refuse("something is missing");
    if (isNumber(mark))
      return {
        kind: "number",
        value: Number(mark.replace(/\\cdot 10\^{(.*)}/, "e$1")),
      };
    const value = VALUES.get(mark);
    if (value) return value;
    const [after, name] = AROUND.get(mark) ?? [];
    if (after && name) return call(name, until(after));
    if (mark === "\\left(") return until("\\right)");
    if (mark === "\\begin{cases}") return cases();
    if (mark === "\\frac{") {
      const left = until("}");
      skip("{");
      return { kind: "quotient", left, right: until("}") };
    }
    skip("\\left(");
    if (mark === "\\delta") return { kind: "impulse", of: until("\\right)") };
    const args = [all()];
    while (found(",")) args.push(all());
    skip("\\right)");
    return call(FUNCTIONS.get(mark) ?? refuse(`${mark} is unknown`), ...args);
  }

  function cases(): Tree {
    const yes = all();
    if (found("\\end{cases}")) return yes;
    skip("&");
    const when = until("\\\\");
    return { kind: "condition", when, yes, no: cases() };
  }

  const tree = all();
  return next < marks.length ? refuse("nothing should follow") : tree;
}
