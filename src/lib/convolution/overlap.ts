import { valueOfSeries, type Piece } from "./pieces";

/** Nodes and weights of Gauss and Legendre between −1 and 1: n of them are exact up to the degree 2n − 1. */
const GAUSS = Array.from({ length: 18 }, (_, n) => {
  const nodes = new Float64Array(n);
  const weights = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let x = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    let slope = 1;
    for (let round = 0; round < 6; round++) {
      let [before, here] = [1, x];
      for (let k = 2; k <= n; k++)
        [before, here] = [
          here,
          ((2 * k - 1) * x * here - (k - 1) * before) / k,
        ];
      slope = (n * (x * here - before)) / (x * x - 1);
      x -= here / slope;
    }
    nodes[i] = x;
    weights[i] = 2 / ((1 - x * x) * slope * slope);
  }
  return { nodes, weights };
});

/** ∫ p(τ)·q(t − τ) dτ, exactly */
export function areaOfProduct(
  p: Piece,
  q: Piece,
  t: number,
  from: number,
  to: number,
): number {
  const { nodes, weights } = GAUSS[(p.series.length + q.series.length) >> 1];
  const middle = (from + to) / 2;
  const half = (to - from) / 2;
  const [inP, stepInP] = [(middle - p.middle) / p.half, half / p.half];
  const [inQ, stepInQ] = [(t - middle - q.middle) / q.half, -half / q.half];
  let sum = 0;
  for (let i = 0; i < nodes.length; i++)
    sum +=
      weights[i] *
      valueOfSeries(p.series, inP + stepInP * nodes[i]) *
      valueOfSeries(q.series, inQ + stepInQ * nodes[i]);
  return sum * half;
}

/** Goes through all pieces of f(τ) and g(t − τ) that lie over each other. */
export function forEachOverlap(
  f: Piece[],
  g: Piece[],
  t: number,
  visit: (p: Piece, q: Piece, from: number, to: number) => void,
) {
  let i = 0;
  let j = g.length - 1;
  while (i < f.length && j >= 0) {
    const [p, q] = [f[i], g[j]];
    const [from, to] = [Math.max(p.from, t - q.to), Math.min(p.to, t - q.from)];
    if (from < to) visit(p, q, from, to);
    if (p.to < t - q.from) i++;
    else j--;
  }
}
