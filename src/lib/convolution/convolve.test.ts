import { describe, expect, it } from "vitest";

import type { Impulse } from ".";
import { convolved, type Convolved } from "./testing";

type Case = Convolved & {
  /** The integral, worked out by hand, in multiples of T like t */
  is: (t: number) => number;
};

const nameOf = ({ f, g, T = 1, from = -2, to = 2 }: Convolved) =>
  `${f} ∗ ${g}, T = ${T}, from ${from} to ${to}`;

const { PI, abs, cos, exp, floor, log, max, min, sin, sqrt } = Math;
const sinc = (t: number) => (t ? sin(PI * t) / (PI * t) : 1);
const areaUntil = (t: number) => (t ? t * log(abs(t)) - t : 0);

const areaOfAbsSinUntil = (t: number) =>
  (2 * floor(t) + 1 - cos(PI * (t - floor(t)))) / PI;

const CLOSED_FORMS: Case[] = [
  {
    f: "exp(-abs(t))",
    g: "exp(-abs(t))",
    is: (t) => (1 + abs(t)) * exp(-abs(t)),
  },
  { f: "t^2", g: "gauss(t)", is: (t) => t * t + 1 / (2 * PI) },
  { f: "exp(t)", g: "u(t)", is: exp },
  { f: "exp(t)*u(-t)", g: "u(t)", is: (t) => min(1, exp(t)) },
  { f: "1/(1+t^2)", g: "1", is: () => PI },
  { f: "1/(1+t^2)", g: "1/(1+t^2)", is: (t) => (2 * PI) / (4 + t * t) },
  {
    f: "rect(t^2-25)",
    g: "u(t)",
    from: 5.1,
    to: 9,
    is: () => 2 * (sqrt(25.5) - sqrt(24.5)),
  },
  {
    f: "tan(t)",
    g: "rect(t)",
    from: -1,
    to: 1,
    is: (t) => log(cos(t - 0.5) / cos(t + 0.5)),
  },
  { f: "floor(t)", g: "rect(t)", from: 1, to: 1.5, is: (t) => t - 0.5 },
  {
    f: "ln(abs(t))",
    g: "rect(t)",
    is: (t) => areaUntil(t + 0.5) - areaUntil(t - 0.5),
  },
  { f: "sqrt(t)*u(t)/t", g: "u(t)", is: (t) => 2 * sqrt(max(0, t)) },
  { f: "u(t)/sqrt(t)", g: "u(t)/sqrt(t)", from: 0.01, to: 2, is: () => PI },
  {
    f: "exp(-t)*sin(5t)*u(t)",
    g: "u(t)",
    from: 0,
    to: 50,
    is: (t) => (5 - exp(-t) * (sin(5 * t) + 5 * cos(5 * t))) / 26,
  },
];

const NARROW_OR_FAR_AWAY: Case[] = [
  {
    f: "1000gauss(t-0.437T)",
    g: "gauss(t+0.3T)",
    T: 1000,
    is: (t) => exp((-PI * (1000 * (t - 0.137)) ** 2) / 2) / sqrt(2),
  },
  {
    f: "rect(10t)",
    g: "sin(t)",
    from: -100,
    to: 100,
    is: (t) => 2 * sin(0.05) * sin(t),
  },
  {
    f: "rect(t)",
    g: "rect(t/8)*abs(sin(pi t))",
    from: -100,
    to: 100,
    is: (t) => {
      const [from, to] = [t - 0.5, t + 0.5].map((x) => min(4, max(-4, x)));
      return areaOfAbsSinUntil(to) - areaOfAbsSinUntil(from);
    },
  },
  {
    f: "u(t)*exp(-t)",
    g: "rect(t/8)*sign(sin(pi t))^2 + u(t)*exp(-9t)",
    from: -100,
    to: 100,
    is: (t) => {
      const until = (end: number) =>
        exp(min(0, min(4, end) - t)) - exp(min(0, -4 - t));
      return (
        (t < -4 ? 0 : until(t)) + (t < 0 ? 0 : (exp(-t) - exp(-9 * t)) / 8)
      );
    },
  },
  {
    f: "1000rect(1000(t-77))",
    g: "u(t+80)",
    is: (t) => min(1, max(0, 1000 * (t + 3) + 0.5)),
  },
  {
    f: "400t*exp(-20t)*u(t)",
    g: "u(t)",
    from: -100,
    to: 100,
    is: (t) => (t < 0 ? 0 : 1 - exp(-20 * t) * (1 + 20 * t)),
  },
];

const SLOW: Case[] = [
  { f: "sinc(t)", g: "sinc(t)", is: sinc },
  { f: "sinc(t)", g: "sinc(t)", from: -100, to: 100, is: sinc },
  { f: "sinc(2t)", g: "sinc(t)", is: (t) => sinc(t) / 2 },
  { f: "sinc(t)", g: "1", is: () => 1 },
  { f: "sinc(t)^2", g: "1", is: () => 1 },
  { f: "sinc(t)", g: "cos(t)", is: cos },
  { f: "sinc(t)", g: "cos(3t)", is: (t) => cos(3 * t) },
  { f: "u(t)*sin(t)/sqrt(t)", g: "1", is: () => sqrt(PI / 2) },
  {
    f: "exp(-0.01abs(t))",
    g: "exp(-0.01abs(t))",
    is: (t) => (100 + abs(t)) * exp(-abs(t) / 100),
  },
  { f: "exp(-0.01abs(t))*cos(20t)", g: "1", is: () => 0.02 / 400.0001 },
];

describe.each([
  {
    name: "the integral over everything, worked out by hand",
    off: 0.0005,
    cases: CLOSED_FORMS,
  },
  {
    name: "what is narrow, or far from what is drawn",
    off: 0.0005,
    cases: NARROW_OR_FAR_AWAY,
  },
  { name: "what fades slowly", off: 0.005, cases: SLOW },
])("$name", ({ off, cases }) => {
  it.each(cases.map((one) => ({ name: nameOf(one), one })))(
    "$name",
    ({ one }) => {
      const { from = -2, to = 2, is } = one;
      const { at, line } = convolved(one).result!;
      const places = Array.from(
        { length: 50 },
        (_, i) => from + (to - from) * ((i * 0.618) % 1),
      );
      for (const t of places)
        expect(abs(at(t) - is(t)), `at ${t}`).toBeLessThanOrEqual(off);
      for (const { x, y } of line)
        expect(abs(y - is(x)), `at ${x}`).toBeLessThanOrEqual(off);
    },
  );
});

/** `is` need not hold anywhere but at these places. */
type AtPlaces = Case & { at: number[] };

const tri = (t: number) => max(0, 1 - abs(t));
const decay = (t: number) =>
  t < -0.5 ? 0 : (exp(-2 * max(0, t - 0.5)) - exp(-2 * (t + 0.5))) / 2;

const SMOOTH: AtPlaces[] = [
  {
    f: "gauss(t)",
    g: "gauss(t)",
    is: (t) => exp((-PI * t * t) / 2) / sqrt(2),
    at: [0, 0.3, 1, 2],
  },
  {
    f: "rect(t)",
    g: "tri(t)",
    is: (t) => [0.75, 0.5, 0.125, 0][t * 2],
    at: [0, 0.5, 1, 1.5],
  },
  {
    f: "sin(2pi t)*(abs(t)<2)",
    g: "rect(2t)",
    from: -3,
    to: 3,
    is: (t) => sin(2 * PI * t) / PI,
    at: [-1, -0.25, 0, 0.1, 1.25],
  },
  {
    f: "rect(t)",
    g: "cos(t)",
    is: (t) => 2 * sin(0.5) * cos(t),
    at: [-2, 0, 1],
  },
  { f: "u(t+30)", g: "gauss(t)", is: () => 1, at: [-2, 0, 2] },
];

const JUMPING: AtPlaces[] = [
  ...[1, 2, 0.001, 1000].flatMap((T) =>
    [2, 5, 50].map((to) => ({
      f: "rect(t/T)",
      g: "rect(t/T)",
      T,
      from: -to,
      to,
      is: tri,
      at: [-0.5, 0, 0.123, 0.5],
    })),
  ),
  {
    f: "rect(t)",
    g: "u(t)*exp(-2t)",
    from: -1.5,
    to: 2.5,
    is: decay,
    at: [-0.5, 0, 0.5, 1, 2],
  },
  {
    f: "u(t)*exp(-2t)",
    g: "rect(t)",
    from: -1.5,
    to: 2.5,
    is: decay,
    at: [-0.5, 0, 0.5, 1, 2],
  },
  {
    f: "(t>0)*(t<T)*t/T",
    g: "rect(t/T)",
    from: -1.5,
    to: 2.5,
    is: (t) => (min(1, t + 0.5) ** 2 - max(0, t - 0.5) ** 2) / 2,
    at: [0, 0.5, 1, 1.25],
  },
  {
    f: "rect(t)",
    g: "rect(t-1/2) - 2*rect(2t-3/2)",
    from: -1.5,
    to: 2.5,
    is: (t) => [0.5, 0.25, 0, -0.5][[0, 0.25, 0.5, 1].indexOf(t)],
    at: [0, 0.25, 0.5, 1],
  },
  {
    f: "rect((t-0.3333)/0.777)",
    g: "rect((t+0.1)/0.1234)",
    is: () => 0.1234,
    at: [0.1, 0.2333, 0.4],
  },
  {
    f: "u(t)*exp(-t/T)/T",
    g: "u(t)",
    from: -1,
    to: 5,
    is: (t) => (t < 0 ? 0 : 1 - exp(-t)),
    at: [-0.5, 0, 0.5, 2, 5],
  },
];

const BESIDE_THE_PLOT: AtPlaces[] = [
  {
    f: "u(t)*exp(-t/T)/T",
    g: "u(t)",
    from: 4,
    to: 5,
    is: (t) => 1 - exp(-t),
    at: [4, 4.5, 5],
  },
  {
    f: "u(t)*exp(-t/T)/T",
    g: "u(t)",
    from: 40,
    to: 50,
    is: () => 1,
    at: [40, 50],
  },
  { f: "u(t)", g: "u(t)", from: 9, to: 11, is: (t) => t, at: [9, 10, 11] },
  { f: "rect(t-20)", g: "rect(t+20)", is: tri, at: [-0.5, 0, 0.5] },
  {
    f: "rect(10t)",
    g: "rect(t)",
    from: -100,
    to: 100,
    is: () => 0.1,
    at: [0, 0.25],
  },
  {
    f: "rect(10t - 1)",
    g: "rect(t)",
    from: -100,
    to: 100,
    is: () => 0.1,
    at: [0],
  },
];

describe.each([
  {
    name: "what is smooth, or has its jumps where the integral does not feel them",
    cases: SMOOTH,
  },
  { name: "what jumps", cases: JUMPING },
  {
    name: "wherever the functions are, not only where the plot shows them",
    cases: BESIDE_THE_PLOT,
  },
])("$name", ({ cases }) => {
  it.each(cases.map((one) => ({ name: nameOf(one), one })))(
    "$name",
    ({ one }) => {
      const { at, isInT, impulses } = convolved(one).result!;
      for (const t of one.at)
        expect(abs(at(t) - one.is(t)), `at ${t}`).toBeLessThanOrEqual(0.0005);
      expect(isInT).toBe(true);
      expect(impulses).toEqual([]);
    },
  );
});

it.each([
  ["rect(t)", "u(t)*exp(-2t)"],
  ["tri(t-1)", "sin(t)*rect(t/3)"],
  ["delta(t-1) + rect(t)", "tri(t)"],
])("the result is the same the other way round: %s and %s", (f, g) => {
  const [there, back] = [convolved({ f, g }), convolved({ f: g, g: f })];
  for (const t of [-1.7, -0.4, 0.1, 0.9, 1.6])
    expect(there.result!.at(t)).toBeCloseTo(back.result!.at(t), 2);
});

describe("an impulse puts the other function where it stands, exactly", () => {
  type WithImpulses = {
    functions: Convolved;
    at?: [t: number, value: number][];
    impulses?: Impulse[];
  };
  const RIGHT: WithImpulses[] = [
    {
      functions: { f: "u(t)", g: "delta(t) - delta(t-T)", from: -1.5, to: 2.5 },
      at: [
        [-0.01, 0],
        [0.01, 1],
        [0.99, 1],
        [1.01, 0],
      ],
    },
    {
      functions: {
        f: "rect(2t)",
        g: "delta(t) + delta(t-T) + delta(t-2T)",
        T: 2,
        from: -1,
        to: 3,
      },
      at: [
        [0, 1],
        [0.15, 0],
        [1, 1],
        [2.1, 1],
        [2.5, 0],
      ],
    },
    {
      functions: { f: "2delta(t-0.5)", g: "delta(t-1)" },
      at: [[1.5, 0]],
      impulses: [{ at: 1.5, weight: 2 }],
    },
    {
      functions: {
        f: "delta(t) + delta(t-1)",
        g: "delta(t) - delta(t-1)",
        from: -1,
        to: 3,
      },
      impulses: [
        { at: 0, weight: 1 },
        { at: 2, weight: -1 },
      ],
    },
    {
      functions: { f: "rect(t) + delta(t-1)", g: "tri(t)" },
      at: [
        [1, 1 + 0.125],
        [1.8, 0.2],
      ],
    },
  ];
  const FAR: WithImpulses[] = [
    {
      functions: { f: "u(t)", g: "delta(t+30)" },
      at: [
        [-2, 1],
        [0, 1],
      ],
    },
    {
      functions: { f: "delta(t-20)", g: "delta(t+20)" },
      impulses: [{ at: 0, weight: 1 }],
    },
    {
      functions: { f: "delta(3t)", g: "tri(t)" },
      at: [
        [0, 1 / 3],
        [0.5, 1 / 6],
      ],
    },
  ];

  describe.each([
    { name: "near the plot", cases: RIGHT },
    { name: "wherever it is and whatever it weighs", cases: FAR },
  ])("$name", ({ cases }) => {
    it.each(cases.map((one) => ({ name: nameOf(one.functions), ...one })))(
      "$name",
      ({ functions, at = [], impulses = [] }) => {
        const result = convolved(functions).result!;
        for (const [t, value] of at)
          expect(Math.abs(result.at(t) - value)).toBeLessThanOrEqual(0.004);
        // Those that cancel each other may be left in with the weight 0
        const found = sumUp(result.impulses);
        expect(found.map(({ at }) => Number(at.toFixed(6)))).toEqual(
          impulses.map(({ at }) => at),
        );
        for (const [i, { weight }] of impulses.entries())
          expect(found[i].weight).toBeCloseTo(weight, 6);
        expect(result.isInT).toBe(false);
      },
    );
  });

  function sumUp(impulses: Impulse[]): Impulse[] {
    const weights = new Map<string, number>();
    for (const { at, weight } of impulses)
      weights.set(at.toFixed(6), (weights.get(at.toFixed(6)) ?? 0) + weight);
    return [...weights]
      .map(([at, weight]) => ({ at: Number(at), weight }))
      .filter(({ weight }) => Math.abs(weight) > 1e-9)
      .sort((a, b) => a.at - b.at);
  }
});

const casesOf = (
  all: [f: string, g: string, others?: Omit<Convolved, "f" | "g">][],
) =>
  all.map(([f, g, others]) => ({
    name: nameOf({ f, g, ...others }),
    one: { f, g, ...others },
  }));

describe("whether the integral has a finite value", () => {
  it.each(
    casesOf([
      ["1", "1"],
      ["1", "1", { T: 1000, from: -100, to: 100 }],
      ["u(t)", "u(-t)"],
      ["t", "u(t)"],
      ["t^2", "t^2"],
      ["sign(t)", "1"],
      ["exp(t)", "1"],
      ["exp(-t)", "u(t)"],
      ["1/(1+exp(-t))", "u(-t)"],
      ["cosh(t)", "gauss(t/100)"],
      ["floor(t)", "u(t)"],
      // the area below 1/t grows for ever, though ever more slowly
      ["1/(1+abs(t))", "u(t)"],
      ["sinc(t)", "cos(pi t)"],
      // what swings for ever does not settle
      ["sin(t)", "u(t)"],
      ["sin(t)", "cos(t)"],
      ["0.001sin(t)", "u(t)"],
      ["sin(1000t)", "u(t)"],
      ["sin(t/1000)", "u(t)"],
      ["sin(t)", "u(t)", { T: 1000 }],
      ["sin(t)", "u(t)", { T: 0.001 }],
      // a pole of 1/t or more, also where the area left of it could be set against the area right of it
      ["1/t", "rect(t)"],
      ["1/t", "1/t"],
      ["1/t^2", "rect(t)"],
      ["tan(t)", "rect(t)"],
      ["1/sin(t)", "rect(t)"],
      ["1/(t^2-2)", "gauss(t)"],
      // impulses without end
      ["delta(sin(pi t))", "u(t)"],
      ["delta(sin(pi t))", "1"],
      ["delta(sin(pi t))", "delta(sin(pi t))"],
    ]),
  )("not: $name", ({ one }) => {
    const { result, shows } = convolved(one);
    expect(result).toBeNull();
    expect(shows.every(Number.isFinite)).toBe(true);
  });

  it.each(
    casesOf([
      ["u(t)", "u(t)"],
      ["u(t)*exp(-t)", "u(t)"],
      ["u(t)*exp(-t)", "1"],
      ["1/(1+exp(-t))", "u(t)"],
      ["1/(1+t^2)", "u(t)"],
      ["sinc(t)", "u(t)"],
      ["sinc(t)", "sign(t)"],
      ["sinc(t)", "sign(sin(t))"],
      ["sin(t^2)", "u(t)"],
      ["1/t", "rect(t-3)"],
      ["tan(t)", "rect(t)", { from: -1, to: 1 }],
      ["1/sqrt(abs(t))", "rect(t)"],
      ["1/sqrt(abs(t))", "exp(-t)*u(t)"],
      ["delta(sin(pi t))", "gauss(t)"],
      ["delta(sin(pi t))", "sinc(t)"],
      ["delta(sin(pi t))", "exp(-t)*u(t)"],
    ]),
  )("yes: $name", ({ one }) => {
    expect(convolved(one).result).not.toBeNull();
  });
});

/** Each of these has the time of one test. */
describe("nonsense stays harmless", () => {
  const wide = { from: -100, to: 100 };
  it.each(
    casesOf([
      ["tan(t)", "tan(t)"],
      ["tan(1000t)", "rect(t)"],
      ["floor(1000t)", "floor(1000t)"],
      ["floor(1000t)*rect(t/3)", "floor(1000t)*rect(t/3)"],
      ["floor(1000t)", "rect(t)", wide],
      ["sin(1000t)", "rect(t)", wide],
      ["sin(1000t)", "gauss(t)", wide],
      ["sin(1/t)", "rect(t)"],
      ["sin(exp(t))", "rect(t)", { from: -20, to: 20 }],
      ["exp(exp(t))", "rect(t)"],
      ["exp(exp(t))", "gauss(t)"],
      ["t^t", "rect(t)"],
      ["sin(t)^t", "cos(t)^t"],
      ["sqrt(t)", "sqrt(-t)"],
      ["mod(t, 0.001)", "rect(t)", wide],
      ["rect(sin(1000t))", "rect(t)"],
      ["sinc(t)", "sinc(t)", { T: 1000 }],
      ["sinc(100t)", "sinc(100t)", wide],
      ["abs(sin(20t))", "abs(cos(20t))*rect(t/100)", wide],
      ["delta(sin(1000t))", "rect(t)", wide],
      ["delta(sin(t))", "rect(t)", { T: 1000 }],
      ["1e300*t", "1e300*t"],
      ["1e-300", "1e-300"],
      ["0", "1"],
    ]),
  )("$name", ({ one }) => {
    const { shows, result } = convolved(one);
    expect(shows.every(Number.isFinite)).toBe(true);
    const { from = -2, to = 2 } = one;
    const values = [from, 0, 0.3, to].map((t) => result?.at(t) ?? 0);
    const drawn = result?.line.flatMap(({ x, y }) => [x, y]) ?? [];
    expect(
      [...values, ...drawn, ...(result?.shows ?? [])].every(Number.isFinite),
    ).toBe(true);
  });
});
