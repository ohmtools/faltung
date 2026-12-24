import type { Problem, Tree } from "./tree";

export type Reading = { tree: Tree; problem: null } | { tree: null; problem: Problem };

export const readFormula = (_text: string): Reading => {
  throw new Error("not written yet");
};
