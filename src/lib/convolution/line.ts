import { inOrder } from "./places";
import type { Impulse, Point, Range, Signal } from "./types";

type Value = (x: number) => number;

const NEAR = 2 ** -42;
const NEARER_BY = 2 ** 15;

/**
 * How fast a function grows towards a break, seen from one side: like 1/xᵃ with the `a` that is given back.
 * 0 is a value to end at; from 1 on the area below it is without end.
 */
export function growthTowards(value: Value, x: number, side: 1 | -1, scale: number): number {
  const near = side * NEAR * Math.max(Math.abs(x), scale);
  const [closest, close] = [Math.abs(value(x + near)), Math.abs(value(x + near * NEARER_BY))];
  return closest > 0 ? Math.log2(closest / close) / Math.log2(NEARER_BY) : 0;
}

const isPole = (value: Value, x: number, side: 1 | -1, scale: number) =>
  growthTowards(value, x, side, scale) > 0.01;

const POINTS = 800;
const MOST_BREAKS = 2000;

/** The value between `from` and `to`, upright where it jumps. Exactly at a break it can be anything: sin(t)/t is 0 at 0. */
export function lineOf(value: Value, breaks: number[], from: number, to: number): Point[] {
  const width = to - from;
  const inner = breaks.filter((x) => from < x && x < to);
  const ends = inOrder([from, ...(inner.length < MOST_BREAKS ? inner : []), to]);
  const near = NEAR * Math.max(Math.abs(from), Math.abs(to));
  return ends.slice(1).flatMap((end, i) => {
    const start = ends[i];
    const line: Point[] = [];
    if (!isPole(value, start, 1, width)) line.push({ x: start, y: value(start + near) });
    const first = Math.floor(((start - from) / width) * POINTS) + 1;
    for (let j = first; from + (j / POINTS) * width < end - near; j++) {
      const x = from + (j / POINTS) * width;
      line.push({ x, y: value(x) });
    }
    if (!isPole(value, end, -1, width)) line.push({ x: end, y: value(end - near) });
    return line;
  });
}

/** f(τ)·g(t − τ) from τ = `from` to `to`: the area that f∗g at t is */
export const lineOfProduct = (f: Signal, g: Signal, t: number, from: number, to: number) =>
  lineOf(
    (x) => f.at(x) * g.at(t - x),
    [...f.breaksIn(from, to), ...g.breaksIn(t - to, t - from).map((x) => t - x)],
    from,
    to,
  );

/** What a line reaches, but for its last bit before a pole, which has no end */
export function heightsOf(value: Value, breaks: number[], line: Point[]): number[] {
  const [from, to] = [line[0].x, line.at(-1)!.x];
  const width = to - from;
  const poles = breaks.filter((x) => isPole(value, x, 1, width) || isPole(value, x, -1, width));
  return line
    .filter(({ x }) => !poles.some((pole) => Math.abs(x - pole) < 0.01 * width))
    .map(({ y }) => y);
}

/** An axis from 0 to the smallest and the largest, with a little room */
export function rangeOf(heights: number[], impulses: Impulse[]): Range {
  let [min, max] = [0, 0];
  for (const height of [...heights, ...impulses.map(({ weight }) => weight)])
    [min, max] = [Math.min(min, height), Math.max(max, height)];
  if (min === max) return [0, 1.05];
  const room = 0.05 * (max - min);
  return [min < 0 ? min - room : 0, max + room];
}
