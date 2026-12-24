import type { FunctionName } from "./functions";

type Two = { left: Tree; right: Tree };

/** A formula, understood. An impulse stands only in the kinds below it, one in a product at most and never in a divisor. */
export type Tree =
  | { kind: "t"; name?: "tau" }
  | { kind: "T" }
  | { kind: "number"; value: number; name?: "pi" | "e" }
  | { kind: "comparison"; sides: Tree[]; signs: ComparisonSign[] }
  | { kind: "call"; name: FunctionName; args: Tree[] }
  /** δ of what depends on t and has no impulse in it */
  | { kind: "impulse"; of: Tree }
  | { kind: "negative"; of: Tree }
  | ({ kind: "sum" | "difference" | "quotient" } & Two)
  | ({ kind: "product"; isWithoutSign?: boolean } & Two)
  /** `when` counts as true unless it is 0, and has no impulse in it */
  | { kind: "condition"; when: Tree; yes: Tree; no: Tree };

export type ComparisonSign = "<" | ">" | "<=" | ">=" | "==" | "!=";

export type Problem =
  | { kind: "empty" | "constant" | "unsupported" | "impulse-out-of-place" }
  /** `at`: the character, counted from 1 in what was typed */
  | { kind: "syntax"; at: number }
  | { kind: "needs-argument" | "unknown-symbol" | "unknown-function"; name: string }
  | { kind: "arity"; name: string; min: number; max: number }
  | { kind: "operator"; op: string };

export function partsOf(tree: Tree): Tree[] {
  switch (tree.kind) {
    case "t":
    case "T":
    case "number":
      return [];
    case "comparison":
      return tree.sides;
    case "call":
      return tree.args;
    case "impulse":
    case "negative":
      return [tree.of];
    case "condition":
      return [tree.when, tree.yes, tree.no];
    default:
      return [tree.left, tree.right];
  }
}

export const dependsOnT = (tree: Tree): boolean =>
  tree.kind === "t" || partsOf(tree).some(dependsOnT);

export const hasImpulse = (tree: Tree): boolean =>
  tree.kind === "impulse" || partsOf(tree).some(hasImpulse);
