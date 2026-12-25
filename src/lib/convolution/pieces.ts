/** A polynomial from `from` to `to`: a Chebyshev series in (t − middle) / half */
export type Piece = {
  from: number;
  to: number;
  middle: number;
  /** A hair less than half the width: it was sampled just inside of its ends, where a jump there is not felt. */
  half: number;
  series: Float64Array;
  /** Whether it is as close as it was asked to be */
  isClose: boolean;
};

const DEGREE = 16;
const COSINES = Float64Array.from({ length: 2 * DEGREE }, (_, i) =>
  Math.cos((Math.PI * i) / DEGREE),
);

function seriesThrough(values: Float64Array): Float64Array {
  const degree = values.length - 1;
  const stride = DEGREE / degree;
  const series = new Float64Array(degree + 1);
  for (let k = 0; k <= degree; k++) {
    let sum = (values[0] + (k % 2 ? -1 : 1) * values[degree]) / 2;
    for (let j = 1; j < degree; j++)
      sum += values[j] * COSINES[(j * k * stride) % (2 * DEGREE)];
    series[k] = (k === 0 || k === degree ? 1 : 2) * (sum / degree);
  }
  return series;
}

/** The series at x between −1 and 1, by Clenshaw's recurrence */
export function valueOfSeries(series: Float64Array, x: number): number {
  let next = 0;
  let afterNext = 0;
  for (let k = series.length - 1; k > 0; k--) {
    const here = series[k] + 2 * x * next - afterNext;
    afterNext = next;
    next = here;
  }
  return series[0] + x * next - afterNext;
}

const placeIn = ({ middle, half }: Piece, t: number) => (t - middle) / half;

/** The slope of a piece at t */
export function slopeOf(piece: Piece, t: number): number {
  const x = placeIn(piece, t);
  let sum = 0;
  let [before, polynomial] = [0, 1];
  for (let k = 1; k < piece.series.length; k++) {
    sum += k * piece.series[k] * polynomial;
    [before, polynomial] = [polynomial, 2 * x * polynomial - before];
  }
  return sum / piece.half;
}

/** The piece that t lies in: the pieces are in order and may leave gaps */
export function pieceAt(pieces: Piece[], t: number): Piece | undefined {
  let [low, high] = [0, pieces.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (pieces[middle].to < t) low = middle + 1;
    else high = middle;
  }
  return pieces[low]?.from <= t ? pieces[low] : undefined;
}

export const valueInPiece = (piece: Piece, t: number) =>
  valueOfSeries(piece.series, placeIn(piece, t));

/** Close to the largest number there is, sums are none any more. */
export const BEYOND_NUMBERS = 1e200;

const MOST_HALVINGS = 60;
/** Smaller ones are lost in the rounding of their ends. */
const isLast = ({ from, to, halvings, largest }: Cell) =>
  largest > BEYOND_NUMBERS ||
  halvings === MOST_HALVINGS ||
  to - from <= 2 ** -44 * Math.max(Math.abs(from), Math.abs(to));

type Cell = {
  from: number;
  to: number;
  middle: number;
  half: number;
  halvings: number;
  /** Whether the ends are breaks, close to which the function may be of a finer scale */
  fromBreak: boolean;
  toBreak: boolean;
  values: Float64Array;
  largest: number;
};

type Precision = {
  /** How far a piece may be off, given its largest value, its width and the largest value of all */
  off: (largest: number, width: number, largestOfAll: number) => number;
  most: number;
};

/**
 * Polynomials in place of `value`, cut at the breaks and halved until they are close enough.
 * Where that would take more than `most` of them, straight lines are left and `isDone` is false.
 */
export function approximate(
  value: (t: number) => number,
  breaks: number[],
  { off, most }: Precision,
): { pieces: Piece[]; isDone: boolean } {
  const sample = (coarse: Cell, degree: number): Cell => {
    const { middle, half } = coarse;
    const stride = DEGREE / degree;
    const known = coarse.values.length - 1;
    const values = new Float64Array(degree + 1);
    let { largest } = coarse;
    for (let j = 0; j <= degree; j++) {
      values[j] =
        known > 0 && j % 2 === 0
          ? coarse.values[j / 2]
          : value(middle + half * COSINES[j * stride]);
      largest = Math.max(largest, Math.abs(values[j]));
    }
    return { ...coarse, values, largest };
  };

  const cell = (
    given: Pick<Cell, "from" | "to" | "halvings" | "fromBreak" | "toBreak">,
  ) => {
    const { from, to } = given;
    const inside = Math.max(
      1e-9 * (to - from),
      2e-15 * Math.max(Math.abs(from), Math.abs(to)),
    );
    const [middle, half] = [(from + to) / 2, (to - from) / 2 - inside];
    return sample(
      { ...given, middle, half, values: new Float64Array(), largest: 0 },
      DEGREE / 2,
    );
  };

  const isRightNearBreaks = (
    piece: Piece,
    { fromBreak, toBreak }: Cell,
    tolerance: number,
  ) => {
    const { from, to } = piece;
    const isRightAt = (t: number) =>
      Math.abs(valueInPiece(piece, t) - value(t)) <= 4 * tolerance;
    for (let near = (to - from) / 8; near > 1e-6 * (to - from); near /= 8)
      if (
        (fromBreak && !isRightAt(from + near)) ||
        (toBreak && !isRightAt(to - near))
      )
        return false;
    return true;
  };

  let largestOfAll = 0;
  const fitted = (sampled: Cell): Piece | null => {
    const { from, to, middle, half } = sampled;
    const tolerance = off(sampled.largest, to - from, largestOfAll);
    const series = seriesThrough(sampled.values);
    const degree = series.length - 1;
    if (!(Math.abs(series[degree]) + Math.abs(series[degree - 1]) <= tolerance))
      return null;
    let length = series.length;
    for (let left = tolerance / 4; length > 1; length--) {
      left -= Math.abs(series[length - 1]);
      if (left < 0) break;
    }
    const piece = {
      from,
      to,
      middle,
      half,
      series: series.slice(0, length),
      isClose: true,
    };
    return isRightNearBreaks(piece, sampled, tolerance) ? piece : null;
  };

  const pieces: Piece[] = [];
  let isDone = true;
  let cells = breaks.slice(1).map((to, i) =>
    cell({
      from: breaks[i],
      to,
      halvings: 0,
      fromBreak: true,
      toBreak: true,
    }),
  );
  while (cells.length) {
    for (const { largest } of cells)
      largestOfAll = Math.max(largestOfAll, largest);
    const isFull = pieces.length + 2 * cells.length > most;
    cells = cells.flatMap((coarse) => {
      let piece = fitted(coarse);
      const fine = piece ? coarse : sample(coarse, DEGREE);
      piece ??= fitted(fine);
      const { from, to, middle, half, fromBreak, toBreak, values } = fine;
      if (!piece && isFull) isDone = false;
      if (!piece && (isFull || isLast(fine)))
        piece = {
          from,
          to,
          middle,
          half,
          series: seriesThrough(values).slice(0, 2),
          isClose: false,
        };
      if (piece) {
        pieces.push(piece);
        return [];
      }
      const halvings = fine.halvings + 1;
      return [
        cell({ from, to: middle, halvings, fromBreak, toBreak: false }),
        cell({ from: middle, to, halvings, fromBreak: false, toBreak }),
      ];
    });
  }
  return { pieces: pieces.sort((a, b) => a.from - b.from), isDone };
}
