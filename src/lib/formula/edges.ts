import { FUNCTIONS, type Edge } from "./functions";
import { dependsOnT, partsOf, type Tree } from "./tree";

function ownEdges(tree: Tree): Edge[] {
  switch (tree.kind) {
    case "call":
      return FUNCTIONS[tree.name].edges?.(...tree.args) ?? [];
    case "quotient":
      return [{ of: tree.right, at: [0] }];
    case "comparison":
      return tree.sides.slice(1).map((right, i) => ({
        of: { kind: "difference", left: tree.sides[i], right },
        at: [0],
      }));
    default:
      return [];
  }
}

/** Where the value jumps or bends, one of these reaches one of its levels. An impulse is none. */
export const edgesOf = (tree: Tree): Edge[] => [
  ...ownEdges(tree).filter(({ of }) => dependsOnT(of)),
  ...partsOf(tree).flatMap(edgesOf),
];
