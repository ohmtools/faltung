import { valueOf, type Tree } from "~/lib/formula";

import { impulsesOf } from "./impulses";
import { lineOf } from "./line";
import { breaksOf } from "./places";
import type { Signal } from "./types";

export type Analysis =
  | { signal: Signal; problem: null }
  | { signal: null; problem: { kind: "impulse-out-of-place" } };

export function analyse(tree: Tree, T: number): Analysis {
  const impulses = impulsesOf(tree, T);
  if (!impulses) return { signal: null, problem: { kind: "impulse-out-of-place" } };
  const at = valueOf(tree, T);
  const breaks = breaksOf(tree, T);
  const signal: Signal = {
    at,
    impulses,
    breaks,
    impulsesIn: impulses.between,
    breaksIn: breaks.between,
    line: (from, to) => lineOf(at, breaks.between(from, to), from, to),
  };
  return { signal, problem: null };
}
