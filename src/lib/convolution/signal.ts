import { dependsOnT, valueOf, type Tree } from "~/lib/formula";

import { lineOf } from "./line";
import type { Impulse, Signal } from "./types";

const ONE: Tree = { kind: "number", value: 1 };
const ZERO: Tree = { kind: "number", value: 0 };

/** The impulses of a tree, each with what it is multiplied by */
function weighedImpulses(tree: Tree, weight: Tree): { of: Tree; weight: Tree }[] {
  switch (tree.kind) {
    case "impulse":
      return [{ of: tree.of, weight }];
    case "negative":
      return weighedImpulses(tree.of, { kind: "negative", of: weight });
    case "sum":
      return [...weighedImpulses(tree.left, weight), ...weighedImpulses(tree.right, weight)];
    case "difference":
      return [
        ...weighedImpulses(tree.left, weight),
        ...weighedImpulses(tree.right, { kind: "negative", of: weight }),
      ];
    case "product":
      return [
        ...weighedImpulses(tree.left, { kind: "product", left: weight, right: tree.right }),
        ...weighedImpulses(tree.right, { kind: "product", left: weight, right: tree.left }),
      ];
    case "quotient":
      return weighedImpulses(tree.left, { kind: "quotient", left: weight, right: tree.right });
    case "condition": {
      const { when } = tree;
      return [
        ...weighedImpulses(tree.yes, { kind: "condition", when, yes: weight, no: ZERO }),
        ...weighedImpulses(tree.no, { kind: "condition", when, yes: ZERO, no: weight }),
      ];
    }
    default:
      return [];
  }
}

export type Analysis =
  | { signal: Signal; problem: null }
  | { signal: null; problem: { kind: "impulse-out-of-place" } };

export function analyse(tree: Tree, T: number): Analysis {
  const at = valueOf(tree, T);
  const impulses = weighedImpulses(tree, ONE).flatMap(({ of, weight }): Impulse[] => {
    const value = valueOf(of, T);
    const slope = value(1) - value(0);
    const place = -value(0) / slope;
    const weighs = valueOf(weight, T)(place) / Math.abs(slope);
    return dependsOnT(of) && weighs ? [{ at: place, weight: weighs }] : [];
  });
  return {
    signal: {
      at,
      impulsesIn: (from, to) => impulses.filter(({ at }) => from <= at && at <= to),
      breaksIn: () => [],
      line: (from, to) => lineOf(at, from, to),
    },
    problem: null,
  };
}
