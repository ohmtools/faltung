import { mergedImpulses } from "./impulses";
import { impulsesFor, integralOf } from "./integral";
import { heightsOf, lineOf, rangeOf } from "./line";
import type { Span } from "./look";
import { approximate, pieceAt, valueInPiece } from "./pieces";
import { inOrder } from "./places";
import type { Convolution, Impulse, Result, Signal } from "./types";

/** Rounds of the innermost loop: about 20 ms */
const MOST_WORK = 1e7;
/** What it takes to find a piece: its samples, those of a coarser one, a look around */
const VALUES_OF_A_PIECE = 30;

/** ∫ f(τ)·g(t − τ) dτ in polynomials, which are read faster than it is computed; null without a finite value */
function areaOf(f: Signal, g: Signal, span: Span) {
  const { T, from, to } = span;
  const integral = integralOf(f, g, span);
  if (!integral) return null;
  const affordable = MOST_WORK / (VALUES_OF_A_PIECE * integral.cost);
  const most = Math.min(1000, Math.max(10, Math.floor(affordable)));
  const breaks = inOrder([from, ...(integral.breaks ?? []), to], 1e-12 * (to - from));
  const isAffordable = integral.breaks && breaks.length < most / 2;
  const count = Math.ceil(most / 2);
  const even = Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);
  const { pieces } = approximate(integral.at, isAffordable ? breaks : even, {
    off: (largest, _, largestOfAll) =>
      Math.max(Math.min(1e-5 * T, 1e-4 * largestOfAll), 1e-8 * largest),
    most,
  });
  const coarse = (t: number) => {
    const piece = pieceAt(pieces, t);
    return piece ? valueInPiece(piece, t) : 0;
  };
  const at = (t: number) => (pieceAt(pieces, t)?.isClose ? coarse(t) : integral.at(t));
  return { at, coarse, breaks: isAffordable ? breaks : [] };
}

/** Where impulses of f meet those of g */
function meetings(f: Signal, g: Signal, { from, to, T }: Span): Impulse[] | null {
  const [few, many] = f.impulses.all ? [f, g] : [g, f];
  if (!few.impulses.all) return null;
  const all = few.impulses.all.flatMap((one) =>
    many
      .impulsesIn(from - one.at, to - one.at)
      .map(({ at, weight }) => ({ at: one.at + at, weight: one.weight * weight })),
  );
  return mergedImpulses(all, T);
}

function resultOf(
  f: Signal,
  g: Signal,
  span: Span,
): (Omit<Result, "shows"> & { heights: number[] }) | null {
  const { T, from, to } = span;
  const area = areaOf(f, g, span);
  const [ofF, ofG] = [impulsesFor(g, f.impulses, span), impulsesFor(f, g.impulses, span)];
  const impulses = meetings(f, g, span);
  if (!area || !ofF || !ofG || !impulses) return null;

  const isInT = !ofF.length && !ofG.length;
  const shifted = (t: number) => {
    let sum = 0;
    for (const { at, weight } of ofF) sum += weight * g.at(t - at);
    for (const { at, weight } of ofG) sum += weight * f.at(t - at);
    return sum;
  };
  const at = (t: number) => (isInT ? area.at(t) / T : area.at(t) + shifted(t));
  const coarse = (t: number) => (isInT ? area.coarse(t) / T : area.coarse(t) + shifted(t));
  const breaks = inOrder([
    ...area.breaks,
    ...ofF.flatMap(({ at }) => g.breaksIn(from - at, to - at).map((x) => x + at)),
    ...ofG.flatMap(({ at }) => f.breaksIn(from - at, to - at).map((x) => x + at)),
  ]);
  const line = lineOf(coarse, breaks, from, to);
  return { at, impulses, line, isInT, heights: heightsOf(coarse, breaks, line) };
}

/** Everything in the unit of t; T is what the result is measured in. */
export function convolve(f: Signal, g: Signal, span: Span): Convolution {
  const { from, to } = span;
  const width = to - from;
  const heightsIn = (signal: Signal, from: number, to: number) =>
    heightsOf(signal.at, signal.breaksIn(from, to), signal.line(from, to));
  const heights = [...heightsIn(f, from, to), ...heightsIn(g, -width, width)];
  const impulses = [...f.impulsesIn(from, to), ...g.impulsesIn(-width, width)];
  const found = resultOf(f, g, span);
  if (!found) return { shows: rangeOf(heights, impulses), result: null };
  const { heights: ofResult, ...result } = found;
  return {
    shows: rangeOf([...heights, ...ofResult], [...impulses, ...result.impulses]),
    result: { ...result, shows: rangeOf(ofResult, result.impulses) },
  };
}
