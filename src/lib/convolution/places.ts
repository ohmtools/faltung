import {
  dependsOnT,
  edgesOf,
  partsOf,
  valueOf,
  type Levels,
  type Tree,
} from "~/lib/formula";

import { approximate, slopeOf, type Piece } from "./pieces";

/** Where something reaches a level */
type Place = {
  at: number;
  slope: number;
  /** Not when it only touches the level */
  isCrossed: boolean;
};

export type Places<Found = Place> = {
  /** All of them; null if they go on without end */
  all: Found[] | null;
  between: (from: number, to: number) => Found[];
};

/** Without those that differ from the one before by no more than `gap`, by default none */
export const inOrder = (places: number[], gap = 0) =>
  places
    .toSorted((a, b) => a - b)
    .filter((x, i, sorted) => i === 0 || x - sorted[i - 1] > gap);

type Line = { slope: number; offset: number };

/** A straight line is solved exactly, so that δ(t − ½) lies where rect(t) is ½. */
function lineIn(tree: Tree, T: number): Line | null {
  if (!dependsOnT(tree)) return { slope: 0, offset: valueOf(tree, T)(0) };
  switch (tree.kind) {
    case "t":
      return { slope: 1, offset: 0 };
    case "negative": {
      const of = lineIn(tree.of, T);
      return of && { slope: -of.slope, offset: -of.offset };
    }
    case "sum":
    case "difference": {
      const [left, right] = [lineIn(tree.left, T), lineIn(tree.right, T)];
      const sign = tree.kind === "sum" ? 1 : -1;
      return (
        left &&
        right && {
          slope: left.slope + sign * right.slope,
          offset: left.offset + sign * right.offset,
        }
      );
    }
    case "product": {
      const [left, right] = [lineIn(tree.left, T), lineIn(tree.right, T)];
      if (!left || !right || (left.slope && right.slope)) return null;
      return {
        slope: left.slope * right.offset + left.offset * right.slope,
        offset: left.offset * right.offset,
      };
    }
    case "quotient": {
      const [left, right] = [lineIn(tree.left, T), lineIn(tree.right, T)];
      if (!left || !right || right.slope) return null;
      return {
        slope: left.slope / right.offset,
        offset: left.offset / right.offset,
      };
    }
    default:
      return null;
  }
}

/** More are too many to matter one by one. */
const MOST_PLACES = 2000;

/** The levels from `min` to `max`, or null if they are too many */
function levelsBetween(
  levels: Levels,
  min: number,
  max: number,
): number[] | null {
  if (!("from" in levels))
    return levels.filter((level) => min <= level && level <= max);
  const { from, every } = levels;
  const first = Math.ceil((min - from) / every);
  const count = Math.floor((max - from) / every) - first + 1;
  if (!(count <= MOST_PLACES)) return null;
  return Array.from({ length: count }, (_, i) => from + (first + i) * every);
}

function placesOnLine({ slope, offset }: Line, levels: Levels): Places {
  const placeOf = (level: number): Place => ({
    at: (level - offset) / slope + 0,
    slope,
    isCrossed: true,
  });
  if (slope === 0) {
    const touching = levelsBetween(levels, offset, offset) ?? [];
    const all = touching.map(() => ({ at: 0, slope, isCrossed: false }));
    return { all, between: () => all };
  }
  return {
    all: "from" in levels ? null : levels.map(placeOf),
    between: (from, to) => {
      const ends = [from * slope + offset, to * slope + offset];
      return (
        levelsBetween(levels, Math.min(...ends), Math.max(...ends)) ?? []
      ).map(placeOf);
    },
  };
}

const isBetween =
  (from: number, to: number) =>
  ({ at }: Place) =>
    from <= at && at <= to;

type Sample = { x: number; y: number; piece: Piece; spread: number };

const PIECES_OF_THE_WHOLE_LINE = 400;
const PIECES_OF_A_RANGE = 600;
const A_LITTLE = 1e-6;
const PLACES_WITHOUT_END = 100;

const FURTHEST = 4 ** 22;
const POWERS = Array.from({ length: 25 }, (_, i) => 4 ** (i - 2));
/** Cuts the whole line, in multiples of T, so that nothing is too small to be seen */
const WHOLE_LINE = [...POWERS.map((power) => -power).reverse(), ...POWERS];

function placesOnCurve(tree: Tree, levels: Levels, T: number): Places {
  const value = valueOf(tree, T);
  const inner = breaksOf(tree, T);

  function samplesAmong(breaks: number[], most: number): Sample[] | null {
    const { pieces, isDone } = approximate(value, breaks, {
      off: (largest) => 1e-10 * largest,
      most,
    });
    if (!isDone) return null;
    return pieces.flatMap((piece) => {
      const count = 2 * piece.series.length;
      const samples = Array.from({ length: count + 1 }, (_, i) => {
        const x = piece.middle + piece.half * ((2 * i) / count - 1);
        return { x, y: value(x) };
      });
      const heights = samples.map(({ y }) => y);
      const spread = Math.max(...heights) - Math.min(...heights);
      return samples.map((sample) => ({ ...sample, piece, spread }));
    });
  }

  /** Between a sample below the level and one that is not; null if it jumps over the level */
  function crossing(a: Sample, b: Sample, level: number): Place | null {
    const isBelow = a.y < level;
    let [near, far] = [a.x, b.x];
    for (;;) {
      const middle = (near + far) / 2;
      if (middle === near || middle === far) break;
      if (value(middle) < level === isBelow) near = middle;
      else far = middle;
    }
    const [offNear, offFar] = [
      Math.abs(value(near) - level),
      Math.abs(value(far) - level),
    ];
    if (offNear + offFar > 1e-6 * Math.max(a.spread, b.spread)) return null;
    const at = (offNear < offFar ? near : far) + 0;
    const { piece, spread } = at <= a.piece.to ? a : b;
    const slope = slopeOf(piece, at);
    return {
      at,
      slope,
      isCrossed: Math.abs(slope) * piece.half > 1e-6 * spread,
    };
  }

  /** Where it comes closest to the level around a sample, by the golden section */
  function closest(a: Sample, c: Sample, level: number): Sample {
    const RATIO = (Math.sqrt(5) - 1) / 2;
    const off = (x: number) => Math.abs(value(x) - level);
    let [from, to] = [a.x, c.x];
    for (let i = 0; i < 80; i++) {
      const [left, right] = [
        to - RATIO * (to - from),
        from + RATIO * (to - from),
      ];
      if (off(left) < off(right)) to = right;
      else from = left;
    }
    const x = (from + to) / 2;
    return { ...a, x, y: value(x) };
  }

  function placesAmong(samples: Sample[], level: number): Place[] {
    const isBelow = ({ y }: Sample) => y < level;
    const between = (a: Sample, b: Sample) => {
      const place = isBelow(a) === isBelow(b) ? null : crossing(a, b, level);
      return place ? [place] : [];
    };
    return samples.flatMap((b, i) => {
      if (i === 0) return [];
      const [a, c] = [samples[i - 1], samples[i + 1]];
      const [offA, offB, offC] = [a, b, c].map(
        (sample) => sample && Math.abs(sample.y - level),
      );
      const mayTouch =
        c &&
        isBelow(a) === isBelow(b) &&
        isBelow(b) === isBelow(c) &&
        offB < offA &&
        offB <= offC;
      if (!mayTouch || offB > b.spread / 4) return between(a, b);
      const nearest = closest(a, c, level);
      if (Math.abs(nearest.y - level) <= 1e-12 * b.spread)
        return [{ at: nearest.x, slope: 0, isCrossed: false }];
      return [...between(a, nearest), ...between(nearest, c)];
    });
  }

  function search(breaks: number[], most: number): Place[] | null {
    const samples = samplesAmong(breaks, most);
    if (!samples) return null;
    const [min, max] = samples.reduce(
      ([min, max], { y }) => [Math.min(min, y), Math.max(max, y)],
      [Infinity, -Infinity],
    );
    const room = (max - min) / 4;
    return (
      levelsBetween(levels, min - room, max + room)
        ?.flatMap((level) => placesAmong(samples, level))
        .sort((a, b) => a.at - b.at) ?? null
    );
  }

  const within = (places: number[], from: number, to: number) => [
    from,
    ...inOrder(places).filter((x) => from < x && x < to),
    to,
  ];
  const far = FURTHEST * T;
  const everywhere = inner.isEndless
    ? null
    : search(
        within([...WHOLE_LINE.map((x) => x * T), ...inner.finite], -far, far),
        PIECES_OF_THE_WHOLE_LINE,
      );
  const all =
    everywhere && everywhere.length <= PLACES_WITHOUT_END ? everywhere : null;
  if (all)
    return { all, between: (from, to) => all.filter(isBetween(from, to)) };

  /** A search is dear: the last one answers for all that lies within it, one without success for all around it. */
  let found = { from: 0, to: 0, places: [] as Place[] };
  let tooWide = { from: -Infinity, to: Infinity };
  return {
    all,
    between: (from, to) => {
      if (from < found.from || found.to < to) {
        if (from <= tooWide.from && tooWide.to <= to) return [];
        // A little more, so that what lies at an end is between two looks, too
        const [start, end] = [
          from - A_LITTLE * (to - from),
          to + A_LITTLE * (to - from),
        ];
        const places = search(
          within(inner.between(start, end), start, end),
          PIECES_OF_A_RANGE,
        );
        if (!places) {
          tooWide = { from, to };
          return [];
        }
        found = { from: start, to: end, places };
      }
      return found.places.filter(isBetween(from, to));
    },
  };
}

export function placesOf(tree: Tree, levels: Levels, T: number): Places {
  const line = lineIn(tree, T);
  return line ? placesOnLine(line, levels) : placesOnCurve(tree, levels, T);
}

/** Where a function may jump or bend, and where a formula is centred: a narrow pulse is found there. */
export type Breaks = {
  /** Those that do not go on without end, in order; at least one */
  finite: number[];
  isEndless: boolean;
  between: (from: number, to: number) => number[];
};

/** Where the straight lines in a formula are 0: the 3 in exp(−(t − 3)²) */
function centresOf(tree: Tree, T: number): number[] {
  if (!dependsOnT(tree)) return [];
  const line = lineIn(tree, T);
  if (line) return line.slope ? [-line.offset / line.slope + 0] : [];
  return partsOf(tree).flatMap((part) => centresOf(part, T));
}

export const middlesOf = (places: number[]) =>
  places.slice(1).map((place, i) => (places[i] + place) / 2);

export function breaksOf(tree: Tree, T: number): Breaks {
  const edges = edgesOf(tree).map(({ of, at }) => placesOf(of, at, T));
  const endless = edges.filter(({ all }) => !all);
  const finite = inOrder([
    0,
    ...centresOf(tree, T),
    ...edges.flatMap(({ all }) => all?.map(({ at }) => at) ?? []),
  ]).filter(Number.isFinite);
  return {
    finite,
    isEndless: endless.length > 0,
    between: (from, to) => {
      const known = finite.filter((at) => from <= at && at <= to);
      if (!endless.length) return known;
      const more = endless.flatMap(({ between }) =>
        between(from, to).map(({ at }) => at),
      );
      return more.length > MOST_PLACES ? known : inOrder([...known, ...more]);
    },
  };
}
