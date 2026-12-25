import { describe, expect, it } from "vitest";

import { randomFrom, type Random } from "~/lib/formula/testing/random";

import { convolved } from "./testing";

type Known = {
  text: string;
  /** With t in multiples of T */
  at: (t: number) => number;
  breaks: number[];
};

const FURTHEST = 40;

/** One of the shapes that are typed, somewhere, wide or narrow */
function randomShape({ share, below }: Random): Known {
  const between = (min: number, max: number) =>
    Number((min + share() * (max - min)).toFixed(2));
  const [height, middle, width] = [
    between(-3, 3),
    between(-4, 4),
    between(0.1, 3),
  ];
  const [from, to] = [middle, middle + width];
  const inside = `(t/T-(${middle}))`;
  const shapes: Known[] = [
    {
      text: `rect(${inside}/${width})`,
      at: (t) => (Math.abs(t - middle) < width / 2 ? 1 : 0),
      breaks: [middle - width / 2, middle + width / 2],
    },
    {
      text: `tri(${inside}/${width})`,
      at: (t) => Math.max(0, 1 - Math.abs(t - middle) / width),
      breaks: [middle - width, middle, middle + width],
    },
    {
      text: `gauss(${inside}/${width})`,
      at: (t) => Math.exp(-Math.PI * ((t - middle) / width) ** 2),
      breaks: [middle],
    },
    {
      text: `u${inside}*exp(-2${inside}/${width})`,
      at: (t) => (t < middle ? 0 : Math.exp((-2 * (t - middle)) / width)),
      breaks: [middle],
    },
    {
      text: `(${from}<t/T)*(t/T<${to})*((t/T)^2-t/T)`,
      at: (t) => (from < t && t < to ? t * t - t : 0),
      breaks: [from, to],
    },
    {
      text: `rect(t/T/8)*abs(sin(5t/T))`,
      at: (t) => (Math.abs(t) < 4 ? Math.abs(Math.sin(5 * t)) : 0),
      breaks: Array.from(
        { length: 13 },
        (_, i) => ((i - 6) * Math.PI) / 5,
      ).concat(-4, 4),
    },
    {
      text: `max(0, ${width}-${inside}^2)`,
      at: (t) => Math.max(0, width - (t - middle) ** 2),
      breaks: [middle - Math.sqrt(width), middle + Math.sqrt(width)],
    },
  ];
  const { text, at, breaks } = shapes[below(shapes.length)];
  return { text: `(${height})*${text}`, at: (t) => height * at(t), breaks };
}

function randomFunction(random: Random): Known {
  const shapes = Array.from({ length: 1 + random.below(3) }, () =>
    randomShape(random),
  );
  return {
    text: shapes.map(({ text }) => text).join(" + "),
    at: (t) => shapes.reduce((sum, { at }) => sum + at(t), 0),
    breaks: shapes.flatMap(({ breaks }) => breaks),
  };
}

/** Slow and sure: narrow strips between all the breaks, three looks at each, by Gauss */
function slowly(f: Known, g: Known, t: number): number {
  const ends = [
    ...Array.from({ length: 40 * FURTHEST + 1 }, (_, i) => i / 20 - FURTHEST),
    ...f.breaks,
    ...g.breaks.map((x) => t - x),
  ].toSorted((a, b) => a - b);
  let area = 0;
  for (let i = 1; i < ends.length; i++) {
    const [middle, half] = [
      (ends[i - 1] + ends[i]) / 2,
      (ends[i] - ends[i - 1]) / 2,
    ];
    for (const [x, weight] of [
      [-Math.sqrt(0.6), 5 / 9],
      [0, 8 / 9],
      [Math.sqrt(0.6), 5 / 9],
    ])
      area +=
        half * weight * f.at(middle + half * x) * g.at(t - middle - half * x);
  }
  return area;
}

describe("random functions, against a slow and sure integration", () => {
  it.each(Array.from({ length: 60 }, (_, seed) => seed))("%i", (seed) => {
    const random = randomFrom(seed);
    const [f, g] = [randomFunction(random), randomFunction(random)];
    const T = random.oneOf([1, 1, 0.001, 1000, 0.37]);
    const [from, to] = random.oneOf([
      [-2, 2],
      [-8, 8],
      [3, 3.5],
      [-100, 100],
    ]);
    const { at, line } = convolved({
      f: f.text,
      g: g.text,
      T,
      from,
      to,
    }).result!;
    const name = `${f.text} ∗ ${g.text}, T = ${T}, from ${from} to ${to}`;
    for (let i = 0; i < 20; i++) {
      const t = from + (to - from) * random.share();
      expect(
        Math.abs(at(t) - slowly(f, g, t)),
        `${name}, at ${t}`,
      ).toBeLessThan(0.0005);
    }
    for (let i = 0; i < 20; i++) {
      const { x, y } = random.oneOf(line);
      expect(
        Math.abs(y - slowly(f, g, x)),
        `${name}, drawn at ${x}`,
      ).toBeLessThan(0.0005);
    }
  });
});
