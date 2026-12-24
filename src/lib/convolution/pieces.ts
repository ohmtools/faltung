/** A polynomial from `from` to `to`, as a Chebyshev series */
export type Piece = {
  from: number;
  to: number;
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
    for (let j = 1; j < degree; j++) sum += values[j] * COSINES[(j * k * stride) % (2 * DEGREE)];
    series[k] = (k === 0 || k === degree ? 1 : 2) * (sum / degree);
  }
  return series;
}

/** The series at x between −1 and 1, by Clenshaw's recurrence */
export function valueOfSeries(series: Float64Array, x: number): number {
  let [next, afterNext] = [0, 0];
  for (let k = series.length - 1; k > 0; k--) {
    const here = series[k] + 2 * x * next - afterNext;
    afterNext = next;
    next = here;
  }
  return series[0] + x * next - afterNext;
}

const placeIn = ({ from, to }: Piece, t: number) => (2 * t - from - to) / (to - from);

/** The slope of a piece at t */
export function slopeOf(piece: Piece, t: number): number {
  const x = placeIn(piece, t);
  let sum = 0;
  let [before, polynomial] = [0, 1];
  for (let k = 1; k < piece.series.length; k++) {
    sum += k * piece.series[k] * polynomial;
    [before, polynomial] = [polynomial, 2 * x * polynomial - before];
  }
  return (2 * sum) / (piece.to - piece.from);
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

/** Smaller ones are lost in the rounding of their ends */
const FINEST = 2 ** -44;
const isFinest = ({ from, to }: { from: number; to: number }) =>
  to - from <= FINEST * Math.max(Math.abs(from), Math.abs(to));

/** Just inside of an end, where a jump at the end is not felt */
const inside = (from: number, to: number) =>
  Math.max(1e-9 * (to - from), 2e-15 * Math.max(Math.abs(from), Math.abs(to)));

type Cell = {
  from: number;
  to: number;
  /** Whether the ends are breaks, close to which the function may be of a finer scale */
  fromBreak: boolean;
  toBreak: boolean;
  values: Float64Array;
  largest: number;
};

/**
 * Polynomials in place of `value`, cut at the breaks and halved until they are close enough.
 * Where that would take more than `most` of them, straight lines are left.
 */
export function approximate(
  value: (t: number) => number,
  breaks: number[],
  {
    off,
    most,
  }: {
    /** How far a piece may be off, given its largest value, its width and the largest value of all */
    off: (largest: number, width: number, largestOfAll: number) => number;
    most: number;
  },
): Piece[] {
  const sample = (cell: Cell, degree: number): Cell => {
    const { from, to } = cell;
    const [middle, half] = [(from + to) / 2, (to - from) / 2 - inside(from, to)];
    const stride = DEGREE / degree;
    const known = cell.values.length - 1;
    const values = new Float64Array(degree + 1);
    let { largest } = cell;
    for (let j = 0; j <= degree; j++) {
      values[j] =
        known > 0 && j % 2 === 0 ? cell.values[j / 2] : value(middle + half * COSINES[j * stride]);
      largest = Math.max(largest, Math.abs(values[j]));
    }
    return { ...cell, values, largest };
  };

  const cellFrom = (from: number, to: number, fromBreak: boolean, toBreak: boolean): Cell =>
    sample({ from, to, fromBreak, toBreak, values: new Float64Array(), largest: 0 }, DEGREE / 2);

  const seemsRight = (piece: Piece, cell: Cell, tolerance: number) => {
    const width = cell.to - cell.from;
    const isRightAt = (t: number) => Math.abs(valueInPiece(piece, t) - value(t)) <= 4 * tolerance;
    for (let near = width / 8; near > width * 1e-6; near /= 8)
      if (
        (cell.fromBreak && !isRightAt(cell.from + near)) ||
        (cell.toBreak && !isRightAt(cell.to - near))
      )
        return false;
    return true;
  };

  let largestOfAll = 0;
  const fitted = (cell: Cell): Piece | null => {
    const { from, to } = cell;
    const tolerance = off(cell.largest, to - from, largestOfAll);
    const series = seriesThrough(cell.values);
    const degree = series.length - 1;
    if (!(Math.abs(series[degree]) + Math.abs(series[degree - 1]) <= tolerance)) return null;
    let length = series.length;
    for (let left = tolerance / 4; length > 1; length--) {
      left -= Math.abs(series[length - 1]);
      if (left < 0) break;
    }
    const piece = { from, to, series: series.slice(0, length), isClose: true };
    return seemsRight(piece, cell, tolerance) ? piece : null;
  };

  const pieces: Piece[] = [];
  let cells = breaks.slice(1).map((to, i) => cellFrom(breaks[i], to, true, true));
  while (cells.length) {
    for (const { largest } of cells) largestOfAll = Math.max(largestOfAll, largest);
    const isFull = pieces.length + 2 * cells.length > most;
    cells = cells.flatMap((coarse) => {
      let piece = fitted(coarse);
      const cell = piece ? coarse : sample(coarse, DEGREE);
      piece ??= fitted(cell);
      if (piece) {
        pieces.push(piece);
        return [];
      }
      const { from, to } = cell;
      if (isFull || isFinest(cell)) {
        pieces.push({ from, to, series: seriesThrough(cell.values).slice(0, 2), isClose: false });
        return [];
      }
      const middle = (from + to) / 2;
      return [
        cellFrom(from, middle, cell.fromBreak, false),
        cellFrom(middle, to, false, cell.toBreak),
      ];
    });
  }
  return pieces.sort((a, b) => a.from - b.from);
}
