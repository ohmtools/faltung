import { mergedImpulses } from "./impulses";
import { impulsesFor, integralOf } from "./integral";
import { drawn, rangeOf } from "./line";
import type { Span } from "./look";
import { approximate, pieceAt, valueInPiece } from "./pieces";
import { inOrder } from "./places";
import type { Convolution, Impulse, Signal } from "./types";

/** Rounds of the innermost loop, each about a nanosecond, that the line may take, and as many the polynomials */
const MOST_WORK = 2e7;
/** What a formula takes for one value */
const COST_OF_A_VALUE = 60;
/** Finding more of them takes longer than computing the points of the line. */
const MOST_PIECES = 30;
/** What finding a piece takes: its samples and those of a coarser one */
const VALUES_OF_A_PIECE = 40;

/** ∫ f(τ)·g(t − τ) dτ, where that is few enough in polynomials, which are read faster than it is computed */
function areaOf(f: Signal, g: Signal, span: Span) {
  const { T, from, to } = span;
  const integral = integralOf(f, g, span);
  if (!integral) return null;
  const breaks = inOrder(integral.breaks ?? [], 1e-12 * (to - from));
  const most = Math.min(
    MOST_PIECES,
    MOST_WORK / (VALUES_OF_A_PIECE * integral.cost),
  );
  // Without all of the breaks a wide piece could miss what lies between them.
  const canBeRead = integral.breaks && breaks.length < most;
  const { pieces, isDone } = canBeRead
    ? approximate(integral.at, [from, ...breaks, to], {
        off: (largest, _, largestOfAll) =>
          Math.max(Math.min(1e-5 * T, 1e-4 * largestOfAll), 1e-8 * largest),
        most,
      })
    : { pieces: [], isDone: false };
  const at = (t: number) => {
    const piece = pieceAt(pieces, t);
    return piece?.isClose ? valueInPiece(piece, t) : integral.at(t);
  };
  return { at, breaks, cost: isDone ? 0 : integral.cost };
}

/** Where impulses of f meet those of g */
function meetings(
  f: Signal,
  g: Signal,
  { from, to, T }: Span,
): Impulse[] | null {
  const [few, many] = f.impulses.all ? [f, g] : [g, f];
  if (!few.impulses.all) return null;
  const all = few.impulses.all.flatMap((one) =>
    many.impulsesIn(from - one.at, to - one.at).map(({ at, weight }) => ({
      at: one.at + at,
      weight: one.weight * weight,
    })),
  );
  return mergedImpulses(all, T);
}

function resultOf(f: Signal, g: Signal, span: Span) {
  const { T, from, to } = span;
  const area = areaOf(f, g, span);
  const [ofF, ofG] = [
    impulsesFor(g, f.impulses, span),
    impulsesFor(f, g.impulses, span),
  ];
  const impulses = meetings(f, g, span);
  if (!area || !ofF || !ofG || !impulses) return null;

  const isInT = !ofF.length && !ofG.length;
  const at = (t: number) => {
    if (isInT) return area.at(t) / T;
    let sum = area.at(t);
    for (const { at, weight } of ofF) sum += weight * g.at(t - at);
    for (const { at, weight } of ofG) sum += weight * f.at(t - at);
    return sum;
  };
  const breaks = inOrder([
    ...area.breaks,
    ...ofF.flatMap(({ at }) =>
      g.breaksIn(from - at, to - at).map((x) => x + at),
    ),
    ...ofG.flatMap(({ at }) =>
      f.breaksIn(from - at, to - at).map((x) => x + at),
    ),
  ]);
  const values =
    MOST_WORK / (area.cost + COST_OF_A_VALUE * (1 + ofF.length + ofG.length));
  return { at, impulses, isInT, ...drawn(at, breaks, from, to, values) };
}

/** Everything in the unit of t; T is what the result is measured in. */
export function convolve(f: Signal, g: Signal, span: Span): Convolution {
  const { from, to } = span;
  const width = to - from;
  const found = resultOf(f, g, span);
  const heightsIn = ({ at, breaksIn }: Signal, from: number, to: number) =>
    drawn(at, breaksIn(from, to), from, to).heights;
  const heights = [...heightsIn(f, from, to), ...heightsIn(g, -width, width)];
  const impulses = [...f.impulsesIn(from, to), ...g.impulsesIn(-width, width)];
  if (!found) return { shows: rangeOf(heights, impulses), result: null };
  const { heights: ofResult, ...result } = found;
  return {
    shows: rangeOf(
      [...heights, ...ofResult],
      [...impulses, ...result.impulses],
    ),
    result: { ...result, shows: rangeOf(ofResult, result.impulses) },
  };
}
