import type { Point, Signal } from "./types";

const POINTS = 600;

export function lineOf(value: (x: number) => number, from: number, to: number): Point[] {
  return Array.from({ length: POINTS + 1 }, (_, i) => {
    const x = from + ((to - from) * i) / POINTS;
    return { x, y: value(x) };
  });
}

/** f(τ)·g(t − τ) from τ = `from` to `to`: the area that f∗g at t is */
export const lineOfProduct = (f: Signal, g: Signal, t: number, from: number, to: number) =>
  lineOf((x) => f.at(x) * g.at(t - x), from, to);
