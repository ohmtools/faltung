import { lineOf } from "./line";
import type { Convolution, Range, Signal } from "./types";

/** From 0 to the largest and smallest, with a little room */
function rangeOf(values: number[]): Range {
  let [min, max] = [0, 0];
  for (const value of values) [min, max] = [Math.min(min, value), Math.max(max, value)];
  if (min === max) return [0, 1.05];
  const room = 0.05 * (max - min);
  return [min < 0 ? min - room : 0, max + room];
}

const SAMPLES = 1000;

/** `from` and `to` are in the unit of t, as all times are. */
export function convolve(
  f: Signal,
  g: Signal,
  { T, from, to }: { T: number; from: number; to: number },
): Convolution {
  const width = to - from;
  const [ofF, ofG] = [f, g].map((signal) => signal.impulsesIn(-Infinity, Infinity));
  const isInT = !ofF.length && !ofG.length;
  const at = (t: number) => {
    const step = (3 * width) / SAMPLES;
    let sum = 0;
    for (let i = 0; i < SAMPLES; i++) {
      const x = from - width + (i + 0.5) * step;
      sum += f.at(x) * g.at(t - x) * step;
    }
    for (const { at, weight } of ofF) sum += weight * g.at(t - at);
    for (const { at, weight } of ofG) sum += weight * f.at(t - at);
    return isInT ? sum / T : sum;
  };
  const impulses = ofF
    .flatMap((a) => ofG.map((b) => ({ at: a.at + b.at, weight: a.weight * b.weight })))
    .filter(({ at }) => from <= at && at <= to);
  const line = lineOf(at, from, to);
  const heights = [...line.map(({ y }) => y), ...impulses.map(({ weight }) => weight)];
  const drawn = [
    ...f.line(from, to).map(({ y }) => y),
    ...g.line(-width, width).map(({ y }) => y),
    ...f.impulsesIn(from, to).map(({ weight }) => weight),
    ...g.impulsesIn(-width, width).map(({ weight }) => weight),
  ];
  return {
    shows: rangeOf([...heights, ...drawn]),
    result: { at, impulses, line, isInT, shows: rangeOf(heights) },
  };
}
