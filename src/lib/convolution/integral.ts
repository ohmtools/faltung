import { growthTowards } from "./line";
import {
  largestBetween,
  mirrored,
  irregular,
  piecesOf,
  PRECISION,
  supportOf,
  type Curve,
  type Span,
} from "./look";
import { areaOfProduct, forEachOverlap } from "./overlap";
import { BEYOND_NUMBERS, type Piece } from "./pieces";
import type { Places } from "./places";
import { cutAt, tailOfArea, tailOfTrain, type Tail } from "./tail";
import type { Impulse } from "./types";

export type Integral = {
  /** ∫ f(τ)·g(t − τ) dτ */
  at: (t: number) => number;
  /** What one value costs, in rounds of the innermost loop */
  cost: number;
  /** Between `from` and `to`, where the breaks of f and g meet; null if they are too many */
  breaks: number[] | null;
};

const NOTHING: Integral = { at: () => 0, cost: 0, breaks: [] };

const MOST_PIECES = 1000;
const MOST_MEETINGS = 20000;
/** The area below 1/tᵃ has no end from a = 1 on; what comes close to that is not told apart. */
const ENDLESS = 0.95;

/**
 * The τ that count between two ends, with how they end on both sides; null without a finite value.
 * Only an end that is infinite asks for its tail: the left one as the right one of the mirror image.
 */
function endsOf(
  [begin, end]: [begin: number, end: number],
  span: Span,
  tails: {
    right: (span: Span) => Tail | null;
    leftMirrored: (span: Span) => Tail | null;
  },
) {
  const mirroredSpan = { ...span, from: -span.to, to: -span.from };
  const right = end === Infinity ? tails.right(span) : cutAt(end);
  const left =
    begin === -Infinity ? tails.leftMirrored(mirroredSpan) : cutAt(-begin);
  return (
    right &&
    left && {
      begin: -left.end,
      end: right.end,
      fade: (t: number) => right.fade(t) * left.fade(-t),
      bends: [...left.bends.map((x) => -x), ...right.bends],
    }
  );
}

/** null without a finite value */
export function integralOf(f: Curve, g: Curve, span: Span): Integral | null {
  const { T, from, to } = span;
  const [ofF, ofG] = [supportOf(f, T), supportOf(g, T)];
  const [first, last] = [
    Math.max(ofF[0], from - ofG[1]),
    Math.min(ofF[1], to - ofG[0]),
  ];
  if (!(first < last)) return NOTHING;

  const ends = endsOf([first, last], span, {
    right: (span) => tailOfArea(f, g, span, first),
    leftMirrored: (span) => tailOfArea(mirrored(f), mirrored(g), span, -last),
  });
  if (!ends) return null;
  const { begin, end, fade, bends } = ends;

  const breaksOfF = f.breaks.between(begin, end);
  const breaksOfG = g.breaks.between(from - end, to - begin);
  const hasEndlessPole = (curve: Curve, breaks: number[], other: Curve) =>
    breaks.some(
      (x) =>
        ([1, -1] as const).some(
          (side) => growthTowards(curve.at, x, side, T) > ENDLESS,
        ) && largestBetween(other, from - x, to - x, T) > 0,
    );
  if (hasEndlessPole(f, breaksOfF, g) || hasEndlessPole(g, breaksOfG, f))
    return null;

  const piecesThatCount = (
    curve: Curve,
    [a, b]: [number, number],
    largestOfOther: number,
  ) =>
    piecesOf(
      curve,
      [a, b],
      {
        off: (largest, width, largestOfAll) =>
          PRECISION *
          Math.max(
            largest,
            Math.min(largestOfAll, T / (largestOfOther * width)),
          ),
        most: MOST_PIECES,
      },
      bends,
    ).pieces.filter(({ series }) => series.length > 1 || series[0] !== 0);
  const faded = { ...f, at: (t: number) => f.at(t) * fade(t) };
  const beside = [from - end, to - begin] as [number, number];
  const piecesOfF = piecesThatCount(
    faded,
    [begin, end],
    largestBetween(g, ...beside, T),
  );
  const piecesOfG = piecesThatCount(
    g,
    beside,
    largestBetween(f, begin, end, T),
  );
  const isHuge = ({ series }: Piece) =>
    !(Math.abs(series[0]) < Math.sqrt(BEYOND_NUMBERS));
  if (piecesOfF.some(isHuge) || piecesOfG.some(isHuge)) return null;

  const costAt = (t: number) => {
    let cost = 0;
    forEachOverlap(piecesOfF, piecesOfG, t, (p, q) => {
      cost += 100 + (p.series.length + q.series.length) ** 2 / 2;
    });
    return cost;
  };
  return {
    at: (t) => {
      let area = 0;
      forEachOverlap(piecesOfF, piecesOfG, t, (p, q, a, b) => {
        area += areaOfProduct(p, q, t, a, b);
      });
      return area;
    },
    cost: Math.max(...irregular(from, to, 5).map(costAt)),
    breaks:
      breaksOfF.length * breaksOfG.length > MOST_MEETINGS
        ? null
        : breaksOfF
            .flatMap((x) => breaksOfG.map((y) => x + y))
            .filter((x) => from < x && x < to),
  };
}

const mirroredTrain = ({ between }: Places<Impulse>): Places<Impulse> => ({
  all: null,
  between: (from, to) =>
    between(-to, -from)
      .map(({ at, weight }) => ({ at: -at, weight }))
      .toReversed(),
});

/** The impulses that count for Σ w·f(t − p) between `from` and `to`; null if it has no finite value */
export function impulsesFor(
  f: Curve,
  impulses: Places<Impulse>,
  span: Span,
): Impulse[] | null {
  if (impulses.all) return impulses.all;
  const [first, last] = supportOf(f, span.T);
  if (!(first < last)) return [];
  const ends = endsOf([span.from - last, span.to - first], span, {
    right: (span) => tailOfTrain(f, impulses, span),
    leftMirrored: (span) =>
      tailOfTrain(mirrored(f), mirroredTrain(impulses), span),
  });
  return (
    ends &&
    impulses
      .between(ends.begin, ends.end)
      .map(({ at, weight }) => ({ at, weight: weight * ends.fade(at) }))
  );
}
