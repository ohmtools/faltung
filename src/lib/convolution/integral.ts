import { growthTowards } from "./line";
import { areaOfProduct, forEachOverlap } from "./overlap";
import { approximate, BEYOND_NUMBERS, type Piece } from "./pieces";
import { inOrder, middlesOf, type Breaks, type Places } from "./places";
import type { Impulse } from "./types";

type Curve = { at: (t: number) => number; breaks: Breaks };

type Span = { T: number; from: number; to: number };

/** Places between two ends that keep no step a periodic function could have */
const irregular = (from: number, to: number, count: number) =>
  Array.from({ length: count }, (_, i) => from + (to - from) * (((i + 0.5) * 0.6180339887) % 1));

/** Where to look at a function between two ends without missing what lies between two breaks */
const placesToLook = ({ breaks }: Curve, from: number, to: number) => [
  ...irregular(from, to, 9),
  ...middlesOf([from, ...breaks.between(from, to).slice(0, 100), to]),
];

const largestBetween = (curve: Curve, from: number, to: number) =>
  Math.max(...placesToLook(curve, from, to).map((t) => Math.abs(curve.at(t))));

/** Close to what is drawn */
const largestAround = (curve: Curve, { T, from, to }: Span) =>
  Math.max(
    largestBetween(curve, from - T, to + T),
    largestBetween(curve, from - to - T, to - from + T),
  );

/** How far out one looks, in multiples of T */
const DISTANCES = Array.from({ length: 50 }, (_, i) => 2 ** (i - 4));

/** Outside of these a function is 0. */
function supportOf(curve: Curve, T: number): [number, number] {
  const { finite } = curve.breaks;
  const isZero = (from: number, to: number) => largestBetween(curve, from, to) === 0;
  const isZeroBeyond = (side: 1 | -1) => {
    const end = side === 1 ? finite.at(-1)! : finite[0];
    return DISTANCES.every((distance) => {
      const [near, far] = [end + (side * distance * T) / 2, end + side * distance * T];
      return isZero(Math.min(near, far), Math.max(near, far));
    });
  };
  const [first, last] = [
    finite.findIndex((x, i) => i > 0 && !isZero(finite[i - 1], x)),
    finite.findLastIndex((x, i) => i > 0 && !isZero(finite[i - 1], x)),
  ];
  const [fadesLeft, fadesRight] = [!isZeroBeyond(-1), !isZeroBeyond(1)];
  if (first < 0) {
    if (fadesLeft) return [-Infinity, fadesRight ? Infinity : finite[0]];
    return fadesRight ? [finite.at(-1)!, Infinity] : [0, 0];
  }
  return [fadesLeft ? -Infinity : finite[first - 1], fadesRight ? Infinity : finite[last]];
}

const mirrored = ({ at, breaks }: Curve): Curve => ({
  at: (t) => at(-t),
  breaks: {
    ...breaks,
    finite: breaks.finite.map((x) => -x).reverse(),
    between: (from, to) =>
      breaks
        .between(-to, -from)
        .map((x) => -x)
        .reverse(),
  },
});

type Tail = {
  /** Beyond this nothing is left to add. */
  end: number;
  /** What f is multiplied by on the way there, and where that bends */
  fade: (t: number) => number;
  bends: number[];
};

const NO_TAIL: Tail = { end: Infinity, fade: () => 1, bends: [] };

/** Falls from 1 at `from` to 0 at `to`, so softly that nothing is left of what swings */
const softEnd = (t: number, from: number, to: number) => {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return 1 - x + Math.sin(2 * Math.PI * x) / (2 * Math.PI);
};

/** What is added one after the other to the right of `start`, for one t */
type Sums = (t: number, visit: (place: number, share: number) => void) => void;

/**
 * Ends an integral that fades slowly (sinc ∗ sinc) at `reach` beyond `start`; null if it has no finite value.
 *
 * Two stretches are looked at, the second twice as long and as far as the first. If the integral swings in it by
 * the factor 2⁻ˢ of what it did in the first, all beyond is a geometric series, which `fade` adds.
 * If it swings as much as before, it never settles.
 */
function slowTail(
  sums: Sums,
  { from, to }: Span,
  { start, reach, large }: { start: number; reach: number; large: number },
): Tail | null {
  const [near, middle, end] = [4, 2, 1].map((part) => start + reach / part);
  const swings = irregular(from, to, 5).map((t) => {
    const stretches = [
      { sum: 0, min: 0, max: 0 },
      { sum: 0, min: 0, max: 0 },
    ];
    sums(t, (place, share) => {
      if (place < near || place > end) return;
      const stretch = stretches[place < middle ? 0 : 1];
      stretch.sum += share;
      stretch.min = Math.min(stretch.min, stretch.sum);
      stretch.max = Math.max(stretch.max, stretch.sum);
    });
    const [first, second] = stretches.map(({ min, max }) => max - min);
    return { second, settles: second > 0 ? Math.log2(first / second) : Infinity };
  });
  if (swings.some(({ second, settles }) => second > large && settles < SETTLES)) return null;
  const { settles } = swings.reduce((a, b) => (b.second > a.second ? b : a));
  const beyond = 1 / (2 ** Math.max(SETTLES, settles) - 1);
  return {
    end,
    fade: (t) => (1 + beyond) * softEnd(t, middle, end) - beyond * softEnd(t, near, middle),
    bends: [near, middle],
  };
}

const PRECISION = 1e-9;
/** The smallest s in 2⁻ˢ that counts as settling: 1/t never does, sinc(t) and 1/t² do. */
const SETTLES = 0.1;
const NOTICEABLE = 1e-3;
const PIECES_OF_A_TAIL = 600;
const PIECES_OF_A_SLOW_TAIL = 160;

const piecesOf = (
  { at, breaks }: Curve,
  [from, to]: [from: number, to: number],
  { off, most }: { off: (largest: number, width: number) => number; most: number },
  bends: number[] = [],
) =>
  approximate(
    at,
    inOrder([
      from,
      ...[...breaks.between(from, to), ...bends].filter((x) => from < x && x < to),
      to,
    ]),
    { off, most },
  );

/** How ∫ f(τ)·g(t − τ) dτ goes on to the right of all breaks; null without a finite value */
function tailOf(f: Curve, g: Curve, span: Span, begin: number): Tail | null {
  const { T, from, to } = span;
  const start = Math.max(begin, f.breaks.finite.at(-1)!, to - g.breaks.finite[0]);
  const middle = (from + to) / 2;

  const areaAround = (distance: number) => {
    const [near, far] = [start + (distance * T) / 2, start + distance * T];
    const places = [
      ...placesToLook(f, near, far),
      ...placesToLook(g, middle - far, middle - near).map((x) => middle - x),
    ];
    const heights = places.map((x) => {
      const height = Math.abs(f.at(x));
      return height && height * Math.max(...[from, middle, to].map((t) => Math.abs(g.at(t - x))));
    });
    return Math.max(...heights) * distance;
  };
  const areas = DISTANCES.map(areaAround);
  if (areas.some((area) => area > BEYOND_NUMBERS)) return null;
  const last = areas.findLastIndex((area) => area > 10 * PRECISION);
  if (last < 0) return { end: start, fade: () => 1, bends: [] };
  const isFast = last < DISTANCES.length - 1;

  const most = isFast ? PIECES_OF_A_TAIL : PIECES_OF_A_SLOW_TAIL;
  const precision = { off: (largest: number) => PRECISION * largest, most };
  let count = 0;
  const reachable = DISTANCES.slice(0, last + 1).findIndex((distance) => {
    const [near, far] = [start + (distance * T) / 2, start + distance * T];
    const ofF = piecesOf(f, [near, far], precision);
    const ofG = piecesOf(g, [middle - far, middle - near], precision);
    count += ofF.pieces.length + ofG.pieces.length;
    return count > most;
  });
  if (isFast && reachable < 0)
    return { end: start + DISTANCES[last] * T, fade: () => 1, bends: [] };

  const reach = T * (DISTANCES.at(reachable < 0 ? -1 : Math.max(0, reachable - 1)) ?? 1);
  const wide = { ...precision, most: 4 * MOST_PIECES };
  const ofF = piecesOf(f, [start, start + reach], wide).pieces;
  const ofG = piecesOf(g, [from - start - reach, to - start], wide).pieces;
  const large = NOTICEABLE * T * largestAround(f, span) * largestAround(g, span);
  return slowTail(
    (t, visit) =>
      forEachOverlap(ofF, ofG, t, (p, q, a, b) => visit((a + b) / 2, areaOfProduct(p, q, t, a, b))),
    span,
    { start, reach, large },
  );
}

const MOST_PIECES = 3000;

export type Integral = {
  /** ∫ f(τ)·g(t − τ) dτ */
  at: (t: number) => number;
  /** What one value costs, in rounds of the innermost loop */
  cost: number;
  /** Between `from` and `to`, where the breaks of f and g meet */
  breaks: number[];
};

const NOTHING: Integral = { at: () => 0, cost: 0, breaks: [] };

/** null without a finite value */
export function integralOf(f: Curve, g: Curve, span: Span): Integral | null {
  const { T, from, to } = span;
  const [ofF, ofG] = [supportOf(f, T), supportOf(g, T)];
  let [begin, end] = [Math.max(ofF[0], from - ofG[1]), Math.min(ofF[1], to - ofG[0])];
  if (!(begin < end)) return NOTHING;

  const isInfinite = (x: number) => Math.abs(x) === Infinity;
  const right = isInfinite(end) ? tailOf(f, g, span, begin) : NO_TAIL;
  const left = isInfinite(begin)
    ? tailOf(mirrored(f), mirrored(g), { T, from: -to, to: -from }, -end)
    : NO_TAIL;
  if (!right || !left) return null;
  [begin, end] = [Math.max(begin, -left.end), Math.min(end, right.end)];

  const breaksOfF = f.breaks.between(begin, end);
  const breaksOfG = g.breaks.between(from - end, to - begin);
  const hasEndlessPole = (curve: Curve, breaks: number[], other: Curve) =>
    breaks.some(
      (x) =>
        Math.max(growthTowards(curve.at, x, 1, T), growthTowards(curve.at, x, -1, T)) >
          1 - SETTLES && largestBetween(other, from - x, to - x) > 0,
    );
  if (hasEndlessPole(f, breaksOfF, g) || hasEndlessPole(g, breaksOfG, f)) return null;

  const precisionBeside = (other: Curve, a: number, b: number) => {
    const largest = largestBetween(other, a, b) || 1;
    return {
      off: (own: number, width: number) => PRECISION * Math.max(own, T / (largest * width)),
      most: MOST_PIECES,
    };
  };
  const faded: Curve = { ...f, at: (t) => f.at(t) * right.fade(t) * left.fade(-t) };
  const piecesOfF = piecesOf(faded, [begin, end], precisionBeside(g, from - end, to - begin), [
    ...right.bends,
    ...left.bends.map((x) => -x),
  ]).pieces;
  const piecesOfG = piecesOf(g, [from - end, to - begin], precisionBeside(f, begin, end)).pieces;
  const isHuge = ({ series }: Piece) => !(Math.abs(series[0]) < Math.sqrt(BEYOND_NUMBERS));
  if (piecesOfF.some(isHuge) || piecesOfG.some(isHuge)) return null;

  const isThere = ({ series }: Piece) => series.length > 1 || series[0] !== 0;
  const [thereOfF, thereOfG] = [piecesOfF.filter(isThere), piecesOfG.filter(isThere)];
  const costAt = (t: number) => {
    let cost = 0;
    forEachOverlap(
      thereOfF,
      thereOfG,
      t,
      (p, q) => (cost += (p.series.length + q.series.length + 4) ** 2 / 2),
    );
    return cost;
  };
  return {
    at: (t) => {
      let area = 0;
      forEachOverlap(thereOfF, thereOfG, t, (p, q, a, b) => (area += areaOfProduct(p, q, t, a, b)));
      return area;
    },
    cost: Math.max(...irregular(from, to, 5).map(costAt)),
    breaks: breaksOfF.flatMap((x) => breaksOfG.map((y) => x + y)).filter((x) => from < x && x < to),
  };
}

const MOST_IMPULSES = 150;

/** The impulses that `curve` sees between `from` and `to`; null if their sum has no finite value */
export function impulsesFor(curve: Curve, impulses: Places<Impulse>, span: Span): Impulse[] | null {
  if (impulses.all) return impulses.all;
  const { T, from, to } = span;
  const [first, last] = supportOf(curve, T);
  const end = to - first;
  const begin = from - last;
  const right = trainOf(curve, impulses, span, end);
  const left = trainOf(
    mirrored(curve),
    {
      all: null,
      between: (a, b) =>
        impulses
          .between(-b, -a)
          .map(({ at, weight }) => ({ at: -at, weight }))
          .reverse(),
    },
    { T, from: -to, to: -from },
    -begin,
  );
  if (!right || !left) return null;
  return impulses
    .between(-left.end, right.end)
    .map(({ at, weight }) => ({ at, weight: weight * right.fade(at) * left.fade(-at) }));
}

function trainOf(curve: Curve, impulses: Places<Impulse>, span: Span, end: number): Tail | null {
  if (end < Infinity) return { end, fade: () => 1, bends: [] };
  const { T, to } = span;
  const start = to - curve.breaks.finite[0];
  const reach =
    T *
    (DISTANCES.findLast(
      (distance) => impulses.between(start, start + distance * T).length <= MOST_IMPULSES,
    ) ?? 1);
  const train = impulses.between(start, start + reach);
  const large =
    NOTICEABLE *
    largestAround(curve, span) *
    Math.max(...train.map(({ weight }) => Math.abs(weight)));
  return slowTail(
    (t, visit) => train.forEach(({ at, weight }) => visit(at, weight * curve.at(t - at))),
    span,
    { start, reach, large },
  );
}
