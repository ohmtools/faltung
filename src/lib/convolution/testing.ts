import { readFormula } from "~/lib/formula";

import { analyse, convolve } from ".";

export function signalOf(text: string, T = 1) {
  const { tree, problem } = readFormula(text);
  if (problem) throw new Error(`${text}: ${problem.kind}`);
  return analyse(tree, T).signal;
}

export type Convolved = {
  f: string;
  g: string;
  T?: number;
  from?: number;
  to?: number;
};

/** f∗g with t in multiples of T; its values are, too, if `isInT` */
export function convolved({ f, g, T = 1, from = -2, to = 2 }: Convolved) {
  const { result, shows } = convolve(signalOf(f, T)!, signalOf(g, T)!, {
    T,
    from: from * T,
    to: to * T,
  });
  return {
    shows,
    result: result && {
      ...result,
      at: (t: number) => result.at(t * T),
      line: result.line.map(({ x, y }) => ({ x: x / T, y })),
    },
  };
}
