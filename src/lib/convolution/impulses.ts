import { edgesOf, valueOf, type Levels, type Tree } from "~/lib/formula";

import { breaksOf, middlesOf, placesOf, type Places } from "./places";
import type { Impulse } from "./types";

const ONE: Tree = { kind: "number", value: 1 };
const ZERO: Tree = { kind: "number", value: 0 };

type Weighed = { of: Tree; weight: Tree };

/** The impulses of a tree, each with what it is multiplied by */
function weighedIn(tree: Tree, weight: Tree): Weighed[] {
  switch (tree.kind) {
    case "impulse":
      return [{ of: tree.of, weight }];
    case "negative":
      return weighedIn(tree.of, { kind: "negative", of: weight });
    case "sum":
      return [
        ...weighedIn(tree.left, weight),
        ...weighedIn(tree.right, weight),
      ];
    case "difference":
      return [
        ...weighedIn(tree.left, weight),
        ...weighedIn(tree.right, { kind: "negative", of: weight }),
      ];
    case "product":
      return [
        ...weighedIn(tree.left, {
          kind: "product",
          left: weight,
          right: tree.right,
        }),
        ...weighedIn(tree.right, {
          kind: "product",
          left: weight,
          right: tree.left,
        }),
      ];
    case "quotient":
      return weighedIn(tree.left, {
        kind: "quotient",
        left: weight,
        right: tree.right,
      });
    case "condition": {
      const { when } = tree;
      return [
        ...weighedIn(tree.yes, {
          kind: "condition",
          when,
          yes: weight,
          no: ZERO,
        }),
        ...weighedIn(tree.no, {
          kind: "condition",
          when,
          yes: ZERO,
          no: weight,
        }),
      ];
    }
    default:
      return [];
  }
}

const HAIR = 1e-12;

function distanceToLevel(value: number, levels: Levels): number {
  if (!("from" in levels))
    return Math.min(...levels.map((level) => Math.abs(value - level)));
  const steps = (value - levels.from) / levels.every;
  return Math.abs(steps - Math.round(steps)) * levels.every;
}

/**
 * The value at a place that was computed. rect(t − 0.2) is ½ at 0.7, yet 0.7 − 0.2 is a hair less than ½:
 * of the numbers next to the place the one counts that hits the edges.
 */
function valueNear(tree: Tree, T: number): (place: number) => number {
  const value = valueOf(tree, T);
  const edges = edgesOf(tree).map(({ of, at }) => ({
    value: valueOf(of, T),
    at,
  }));
  const missed = (t: number) =>
    edges.filter((edge) => {
      const distance = distanceToLevel(edge.value(t), edge.at);
      return 0 < distance && distance < HAIR;
    }).length;
  return (place) => {
    const next = Number.EPSILON * (Math.abs(place) || T);
    const nearby = [0, 1, -1, 2, -2, 3, -3, 4, -4].map(
      (steps) => place + steps * next,
    );
    return value(
      nearby.reduce((best, t) => (missed(t) < missed(best) ? t : best)),
    );
  };
}

/** Whether δ of this means nothing: somewhere it is 0 without crossing 0 */
function restsAtZero(of: Tree, { all, between }: Places, T: number): boolean {
  const value = valueOf(of, T);
  const isNumber = valueOf(
    {
      kind: "comparison",
      sides: [{ kind: "difference", left: of, right: of }, ZERO],
      signs: ["=="],
    },
    T,
  );
  const touching = (all ?? between(-8 * T, 8 * T)).filter(
    ({ isCrossed }) => !isCrossed,
  );
  const breaks = breaksOf(of, T);
  const [from, to] = [breaks.finite[0] - 2 * T, breaks.finite.at(-1)! + 2 * T];
  const flat = middlesOf([from, ...breaks.between(from, to), to]).filter(
    (t) => value(t) === 0 && value(t + 1e-6 * T) === 0,
  );
  return [...touching.map(({ at }) => at), ...flat].some(isNumber);
}

/** Those at the same place are one, those that weigh nothing are none. */
export function mergedImpulses(impulses: Impulse[], T: number): Impulse[] {
  const places: Impulse[] = [];
  for (const { at, weight } of impulses.sort((a, b) => a.at - b.at)) {
    const last = places.at(-1);
    if (last && at - last.at <= HAIR * Math.max(Math.abs(at), T))
      last.weight += weight;
    else places.push({ at, weight });
  }
  return places.filter(({ weight }) => Math.abs(weight) > HAIR);
}

/** The impulses of a formula, or null if one of them means nothing */
export function impulsesOf(tree: Tree, T: number): Places<Impulse> | null {
  const trains = weighedIn(tree, ONE).map(({ of, weight }) => ({
    of,
    places: placesOf(of, [0], T),
    weight: valueNear(weight, T),
  }));
  if (trains.some(({ of, places }) => restsAtZero(of, places, T))) return null;
  const weigh = (find: (places: Places) => { at: number; slope: number }[]) =>
    mergedImpulses(
      trains.flatMap(({ places, weight }) =>
        find(places).map(({ at, slope }) => ({
          at,
          weight: weight(at) / Math.abs(slope),
        })),
      ),
      T,
    );
  return {
    all: trains.every(({ places }) => places.all)
      ? weigh(({ all }) => all!)
      : null,
    between: (from, to) => weigh(({ between }) => between(from, to)),
  };
}
