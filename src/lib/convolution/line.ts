import { inOrder } from "./places";
import type { Impulse, Point, Range, Signal } from "./types";

type Value = (x: number) => number;

const NEAR = 2 ** -42;
const NEARER_BY = 2 ** 15;

/**
 * How fast a function grows towards a break, seen from one side: like 1/xᵃ with the `a` that is given back.
 * 0 is a value to end at; from 1 on the area below it is without end.
 */
export function growthTowards(
  value: Value,
  x: number,
  side: 1 | -1,
  scale: number,
): number {
  const near = side * NEAR * Math.max(Math.abs(x), scale);
  const [closest, close] = [
    Math.abs(value(x + near)),
    Math.abs(value(x + near * NEARER_BY)),
  ];
  return closest > 0 ? Math.log2(closest / close) / Math.log2(NEARER_BY) : 0;
}

const isPole = (value: Value, x: number, side: 1 | -1, scale: number) =>
  growthTowards(value, x, side, scale) > 0.01;

const POINTS = 800;
const MOST_BREAKS = 2000;
/** A look at both sides of it for a pole, and two points */
const VALUES_AT_A_BREAK = 6;

/**
 * The value between `from` and `to`, upright where it jumps, for about `values` looks at it.
 * Exactly at a break it can be anything: sin(t)/t is 0 at 0.
 */
export function drawn(
  value: Value,
  breaks: number[],
  from: number,
  to: number,
  values = Infinity,
): { line: Point[]; heights: number[] } {
  const width = to - from;
  const points = Math.min(POINTS, Math.ceil(values));
  const inner = breaks.filter((x) => from < x && x < to);
  const areFew =
    inner.length < Math.min(MOST_BREAKS, values / VALUES_AT_A_BREAK);
  const ends = inOrder([from, ...(areFew ? inner : []), to]);
  const near = NEAR * Math.max(Math.abs(from), Math.abs(to));
  const poles: number[] = [];
  const line = ends.slice(1).flatMap((end, i) => {
    const start = ends[i];
    const line: Point[] = [];
    if (isPole(value, start, 1, width)) poles.push(start);
    else line.push({ x: start, y: value(start + near) });
    const first = Math.floor(((start - from) / width) * points) + 1;
    for (let j = first; from + (j / points) * width < end - near; j++) {
      const x = from + (j / points) * width;
      line.push({ x, y: value(x) });
    }
    if (isPole(value, end, -1, width)) poles.push(end);
    else line.push({ x: end, y: value(end - near) });
    return line;
  });
  return { line, heights: heightsOf(line, poles, 0.01 * width) };
}

/** What a line reaches, but for its last bit before a pole, which has no end */
const heightsOf = (line: Point[], poles: number[], near: number) =>
  line
    .filter(({ x }) => !poles.some((pole) => Math.abs(x - pole) < near))
    .map(({ y }) => y);

/** f(τ)·g(t − τ) from τ = `from` to `to`: the area that f∗g at t is */
export const lineOfProduct = (
  f: Signal,
  g: Signal,
  t: number,
  from: number,
  to: number,
) =>
  drawn(
    (x) => f.at(x) * g.at(t - x),
    [
      ...f.breaksIn(from, to),
      ...g.breaksIn(t - to, t - from).map((x) => t - x),
    ],
    from,
    to,
  ).line;

/** An axis from 0 to the smallest and the largest, with a little room */
export function rangeOf(heights: number[], impulses: Impulse[]): Range {
  let [min, max] = [0, 0];
  for (const height of [...heights, ...impulses.map(({ weight }) => weight)])
    [min, max] = [Math.min(min, height), Math.max(max, height)];
  if (min === max) return [0, 1.05];
  const room = 0.05 * (max - min);
  return [min < 0 ? min - room : 0, max + room];
}
