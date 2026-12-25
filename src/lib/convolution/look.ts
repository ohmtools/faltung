import { inOrder, middlesOf, type Breaks } from "./places";
import { approximate } from "./pieces";

export type Curve = { at: (t: number) => number; breaks: Breaks };

/** What is asked for: f∗g between `from` and `to`, all in the unit of t */
export type Span = { T: number; from: number; to: number };

/** How far polynomials may be off, in relation to the largest value */
export const PRECISION = 1e-7;

/** Places between two ends that keep no step which a periodic function could have */
export const irregular = (from: number, to: number, count: number) =>
  Array.from(
    { length: count },
    (_, i) => from + (to - from) * (((i + 0.5) * 0.6180339887) % 1),
  );

/** In multiples of T: over more, breaks without end are too many to look at each. */
const CLOSE_ENOUGH = 16;

/** Where to look at a function without missing what lies beside a break or between two; never at a break */
export function placesToLook(
  { breaks }: Curve,
  from: number,
  to: number,
  T: number,
): number[] {
  const nearby =
    to - from <= CLOSE_ENOUGH * T ? breaks.between(from, to) : breaks.finite;
  const inner = nearby.filter((x) => from < x && x < to);
  const ends = [from, ...inner.slice(0, 100), to];
  const beside = 1e-9 * (to - from);
  return [
    ...irregular(from, to, 9),
    ...middlesOf(ends),
    ...ends.slice(1).flatMap((x, i) => [ends[i] + beside, x - beside]),
  ];
}

export const largestBetween = (
  curve: Curve,
  from: number,
  to: number,
  T: number,
) =>
  Math.max(
    ...placesToLook(curve, from, to, T).map((t) => Math.abs(curve.at(t))),
  );

/** How far out one looks, in multiples of T */
export const DISTANCES = Array.from({ length: 50 }, (_, i) => 2 ** (i - 4));

/** Outside of these a function is 0. */
export function supportOf(curve: Curve, T: number): [from: number, to: number] {
  const { finite } = curve.breaks;
  const [first, last] = [finite[0], finite.at(-1)!];
  const isThere = (from: number, to: number) =>
    largestBetween(curve, from, to, T) > 0;
  const isThereBetween = finite.slice(1).map((x, i) => isThere(finite[i], x));
  const beyond = [0, ...DISTANCES].map((distance) => distance * T);
  const goesLeft = DISTANCES.some((d, i) =>
    isThere(first - d * T, first - beyond[i]),
  );
  const goesRight = DISTANCES.some((d, i) =>
    isThere(last + beyond[i], last + d * T),
  );
  const begin = isThereBetween.indexOf(true);
  const end = isThereBetween.lastIndexOf(true) + 1;
  return [
    goesLeft ? -Infinity : begin < 0 ? last : finite[begin],
    goesRight ? Infinity : begin < 0 ? first : finite[end],
  ];
}

export const mirrored = ({ at, breaks }: Curve): Curve => ({
  at: (t) => at(-t),
  breaks: {
    ...breaks,
    finite: breaks.finite.map((x) => -x).toReversed(),
    between: (from, to) =>
      breaks
        .between(-to, -from)
        .map((x) => -x)
        .toReversed(),
  },
});

/** The polynomials of a function, cut at its breaks and where else it bends */
export function piecesOf(
  { at, breaks }: Curve,
  [from, to]: [from: number, to: number],
  precision: Parameters<typeof approximate>[2],
  bends: number[] = [],
) {
  const inner = [...breaks.between(from, to), ...bends].filter(
    (x) => from < x && x < to,
  );
  return approximate(
    at,
    inOrder([from, ...inner, to], 1e-12 * (to - from)),
    precision,
  );
}
