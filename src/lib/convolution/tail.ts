import {
  DISTANCES,
  irregular,
  largestBetween,
  piecesOf,
  placesToLook,
  type Curve,
  type Span,
} from "./look";
import { areaOfProduct, forEachOverlap } from "./overlap";
import { BEYOND_NUMBERS, type Piece } from "./pieces";
import type { Places } from "./places";
import type { Impulse } from "./types";

/** How an integral or a sum goes on to the right of all breaks */
export type Tail = {
  /** Beyond this nothing is left to add. */
  end: number;
  /** What f is multiplied by on the way there, and where that bends */
  fade: (t: number) => number;
  bends: number[];
};

export const cutAt = (end: number): Tail => ({ end, fade: () => 1, bends: [] });

/** Falls from 1 at `from` to 0 at `to`, so softly that what swings adds up to nothing on the way */
const softEnd = (x: number, from: number, to: number) => {
  const share = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return 1 - share + Math.sin(2 * Math.PI * share) / (2 * Math.PI);
};

/** The smallest s in 2⁻ˢ that counts as settling: that of 1/t is 0, that of sinc(t) and 1/t² is 1. */
const SETTLES = 0.1;
/** What cannot be seen in a plot is no reason to say that there is no value. */
const VISIBLE = 1e-3;

/** What is added to the right of the tail's start, in order: how far from it, and how much */
type Share = [distance: number, area: number];

function swingBetween(shares: Share[], near: number, far: number): number {
  let [sum, min, max] = [0, 0, 0];
  for (const [distance, area] of shares) {
    if (distance < near || distance > far) continue;
    sum += area;
    [min, max] = [Math.min(min, sum), Math.max(max, sum)];
  }
  return max - min;
}

/**
 * Ends what fades slowly (sinc ∗ sinc); null if it has no finite value.
 *
 * Two stretches are looked at, the second twice as long and as far away as the first. If the sum swings in it by the
 * factor 2⁻ˢ of what it did in the first, all that lies beyond is a geometric series, which `fade` adds.
 * If it swings as much as before, it never settles.
 */
function slowTail(
  sharesAt: (t: number) => Share[],
  { from, to }: Span,
  { start, reach, usual }: { start: number; reach: number; usual: number },
): Tail | null {
  const samples = irregular(from, to, 5).map(sharesAt);
  const swings = samples.map((shares) => {
    const first = swingBetween(shares, reach / 4, reach / 2);
    const second = swingBetween(shares, reach / 2, reach);
    return { second, settling: Math.log2(first / second) };
  });
  if (swings.some(({ second, settling }) => second > VISIBLE * usual && settling < SETTLES))
    return null;

  const tiny = 1e-3 * VISIBLE * usual;
  const { second, settling } = swings.reduce((a, b) => (b.second > a.second ? b : a));
  const beyond = second > tiny ? 1 / (2 ** Math.max(SETTLES, settling) - 1) : 0;
  const fadeWithin = (reach: number) => (distance: number) =>
    (1 + beyond) * softEnd(distance, reach / 2, reach) -
    beyond * softEnd(distance, reach / 4, reach / 2);
  const sumWithin = (shares: Share[], reach: number) => {
    const fade = fadeWithin(reach);
    return shares.reduce((sum, [distance, area]) => sum + fade(distance) * area, 0);
  };
  const isEnough = (shorter: number) =>
    samples.every(
      (shares) => Math.abs(sumWithin(shares, shorter) - sumWithin(shares, reach)) < tiny,
    );
  const shortest = [16, 8, 4, 2].map((part) => reach / part).find(isEnough) ?? reach;
  const fade = fadeWithin(shortest);
  return {
    end: start + shortest,
    fade: (t) => fade(t - start),
    bends: [start + shortest / 4, start + shortest / 2],
  };
}

const PRECISION = 1e-8;
const MOST_PIECES = 600;

/** How ∫ f(τ)·g(t − τ) dτ goes on; null without a finite value */
export function tailOfArea(f: Curve, g: Curve, span: Span, begin: number): Tail | null {
  const { T, from, to } = span;
  const start = Math.max(begin, f.breaks.finite.at(-1)!, to - g.breaks.finite[0]);
  const middle = (from + to) / 2;

  const areaAround = (distance: number) => {
    const [near, far] = [start + (distance * T) / 2, start + distance * T];
    const places = [
      ...placesToLook(f, near, far, T),
      ...placesToLook(g, middle - far, middle - near, T).map((x) => middle - x),
    ];
    const heights = places.map((x) => {
      const height = Math.abs(f.at(x));
      return height && height * Math.max(...[from, middle, to].map((t) => Math.abs(g.at(t - x))));
    });
    return Math.max(...heights) * distance;
  };
  const areas = DISTANCES.map(areaAround);
  if (areas.some((area) => area > BEYOND_NUMBERS)) return null;
  const last = areas.findLastIndex((area) => area > PRECISION);
  if (last < 0) return cutAt(start);

  const precision = { off: (largest: number) => 10 * PRECISION * largest, most: MOST_PIECES };
  let count = 0;
  const tooFar = DISTANCES.slice(0, last + 1).findIndex((distance) => {
    const [near, far] = [start + (distance * T) / 2, start + distance * T];
    count += piecesOf(f, [near, far], precision).pieces.length;
    count += piecesOf(g, [middle - far, middle - near], precision).pieces.length;
    return count > MOST_PIECES;
  });
  const affordable = tooFar < 0 ? last : Math.max(0, tooFar - 1);
  const reach = DISTANCES[affordable] * T;
  if (tooFar < 0 && last < DISTANCES.length - 1) return cutAt(start + reach);

  const wide = { ...precision, most: 4 * MOST_PIECES };
  const ofF = piecesOf(f, [start, start + reach], wide).pieces;
  const ofG = piecesOf(g, [from - start - reach, to - start], wide).pieces;
  const sharesAt = (t: number) => {
    const shares: Share[] = [];
    forEachOverlap(ofF, ofG, t, (p: Piece, q: Piece, a, b) =>
      shares.push([(a + b) / 2 - start, areaOfProduct(p, q, t, a, b)]),
    );
    return shares;
  };
  const usual = T * largestAround(f, span) * largestAround(g, span);
  return slowTail(sharesAt, span, { start, reach, usual });
}

/** Close to what is drawn */
const largestAround = (curve: Curve, { T, from, to }: Span) =>
  Math.max(
    largestBetween(curve, from - T, to + T, T),
    largestBetween(curve, from - to - T, to - from + T, T),
  );

const MOST_IMPULSES = 150;

/** How Σ w·f(t − p) goes on over a train of impulses without end; null without a finite value */
export function tailOfTrain(f: Curve, impulses: Places<Impulse>, span: Span): Tail | null {
  const { T, to } = span;
  const start = to - f.breaks.finite[0];
  const trains = DISTANCES.map((distance) => impulses.between(start, start + distance * T));
  const tooFar = trains.findIndex(({ length }) => length > MOST_IMPULSES);
  const last = tooFar < 0 ? trains.findLastIndex(({ length }) => length > 0) : tooFar - 1;
  const train = trains[last] ?? [];
  const sharesAt = (t: number) =>
    train.map(({ at, weight }): Share => [at - start, weight * f.at(t - at)]);
  const usual =
    largestAround(f, span) * Math.max(0, ...train.map(({ weight }) => Math.abs(weight)));
  return slowTail(sharesAt, span, { start, reach: DISTANCES[Math.max(0, last)] * T, usual });
}
