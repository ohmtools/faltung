import { FUNCTIONS } from "./functions";
import type { ComparisonSign, Tree } from "./tree";

type Value = (t: number) => number;

const HOLDS: Record<ComparisonSign, (left: number, right: number) => boolean> =
  {
    "<": (left, right) => left < right,
    ">": (left, right) => left > right,
    "<=": (left, right) => left <= right,
    ">=": (left, right) => left >= right,
    "==": (left, right) => left === right,
    "!=": (left, right) => left !== right,
  };

function compile(tree: Tree, T: number): Value {
  const of = (part: Tree) => compile(part, T);
  switch (tree.kind) {
    case "t":
      return (t) => t;
    case "T":
      return () => T;
    case "number":
      return () => tree.value;
    case "impulse":
      return () => 0;
    case "negative": {
      const value = of(tree.of);
      return (t) => -value(t);
    }
    case "sum": {
      const [left, right] = [of(tree.left), of(tree.right)];
      return (t) => left(t) + right(t);
    }
    case "difference": {
      const [left, right] = [of(tree.left), of(tree.right)];
      return (t) => left(t) - right(t);
    }
    case "product": {
      const [left, right] = [of(tree.left), of(tree.right)];
      return (t) => {
        const a = left(t);
        if (a === 0) return 0;
        const b = right(t);
        return b === 0 ? 0 : a * b;
      };
    }
    case "quotient": {
      const [left, right] = [of(tree.left), of(tree.right)];
      return (t) => {
        const a = left(t);
        return a === 0 ? 0 : a / right(t);
      };
    }
    case "condition": {
      const [when, yes, no] = [of(tree.when), of(tree.yes), of(tree.no)];
      return (t) => (when(t) ? yes(t) : no(t));
    }
    case "comparison": {
      const sides = tree.sides.map(of);
      const holds = tree.signs.map((sign) => HOLDS[sign]);
      return (t) => {
        let left = sides[0](t);
        for (let i = 0; i < holds.length; i++) {
          const right = sides[i + 1](t);
          if (!holds[i](left, right)) return 0;
          left = right;
        }
        return 1;
      };
    }
    case "call": {
      const { value } = FUNCTIONS[tree.name];
      const [a, b, ...more] = tree.args.map(of);
      if (!b) return (t) => value(a(t));
      if (!more.length) return (t) => value(a(t), b(t));
      return (t) => value(a(t), b(t), ...more.map((arg) => arg(t)));
    }
  }
}

/** The value at t, without the impulses. What a factor of 0 cuts away is gone, even where it is no number; what is no finite number in the end is 0. */
export function valueOf(tree: Tree, T: number): Value {
  const value = compile(tree, T);
  return (t) => {
    const at = value(t);
    return Number.isFinite(at) ? at : 0;
  };
}
