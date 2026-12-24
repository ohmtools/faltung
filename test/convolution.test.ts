import { describe, expect, it } from "vitest";

import { convolve, type Functions, type Impulse } from "./logic";

/** The app shows three decimals */
const HALF_THE_LAST_DIGIT = 0.0005;

const step = (t: number) => (t >= 0 ? 1 : 0);
const tri = (t: number) => Math.max(0, 1 - Math.abs(t));

type Case = {
  functions: Functions;
  /** The integral, worked out by hand, in the unit of t */
  is: (t: number) => number;
  /** In multiples of T */
  at: number[];
  off?: number;
};

const decay = (t: number) =>
  t < -0.5 ? 0 : (Math.exp(-2 * Math.max(0, t - 0.5)) - Math.exp(-2 * (t + 0.5))) / 2;

const RIGHT_ALREADY: Case[] = [
  {
    functions: { f: "gauss(t)", g: "gauss(t)" },
    is: (t) => Math.exp((-Math.PI * t * t) / 2) / Math.SQRT2,
    at: [0, 0.3, 1, 2],
  },
  {
    functions: { f: "rect(t)", g: "tri(t)" },
    is: (t) => [0.75, 0.5, 0.125, 0][t * 2],
    at: [0, 0.5, 1, 1.5],
  },
  {
    functions: { f: "sin(2pi t)*(abs(t)<2)", g: "rect(2t)", from: -3, to: 3 },
    is: (t) => Math.sin(2 * Math.PI * t) / Math.PI,
    at: [-1, -0.25, 0, 0.1, 1.25],
  },
  {
    functions: { f: "rect(t)", g: "cos(t)" },
    is: (t) => 2 * Math.sin(0.5) * Math.cos(t),
    at: [-2, 0, 1],
  },
  { functions: { f: "u(t+30)", g: "gauss(t)" }, is: () => 1, at: [-2, 0, 2] },
];

const WRONG_AT_JUMPS: Case[] = [
  ...[1, 2, 0.001, 1000].flatMap((T) =>
    [2, 5, 50].map((to) => ({
      functions: { f: "rect(t/T)", g: "rect(t/T)", T, from: -to, to },
      is: (t: number) => T * tri(t / T),
      at: [-0.5, 0, 0.123, 0.5],
    })),
  ),
  {
    functions: { f: "rect(t)", g: "u(t)*exp(-2t)", from: -1.5, to: 2.5 },
    is: decay,
    at: [-0.5, 0, 0.5, 1, 2],
  },
  {
    functions: { f: "u(t)*exp(-2t)", g: "rect(t)", from: -1.5, to: 2.5 },
    is: decay,
    at: [-0.5, 0, 0.5, 1, 2],
  },
  {
    functions: { f: "(t>0)*(t<T)*t/T", g: "rect(t/T)", from: -1.5, to: 2.5 },
    is: (t) => (Math.min(1, t + 0.5) ** 2 - Math.max(0, t - 0.5) ** 2) / 2,
    at: [0, 0.5, 1, 1.25],
  },
  {
    functions: { f: "rect(t)", g: "rect(t-1/2) - 2*rect(2t-3/2)", from: -1.5, to: 2.5 },
    is: (t) => [0.5, 0.25, 0, -0.5][[0, 0.25, 0.5, 1].indexOf(t)],
    at: [0, 0.25, 0.5, 1],
  },
  {
    functions: { f: "rect((t-0.3333)/0.777)", g: "rect((t+0.1)/0.1234)" },
    is: () => 0.1234,
    at: [0.1, 0.2333, 0.4],
  },
  {
    functions: { f: "u(t)*exp(-t/T)/T", g: "u(t)", from: -1, to: 5 },
    is: (t) => step(t) * (1 - Math.exp(-t)),
    at: [-0.5, 0, 0.5, 2, 5],
  },
];

const WRONG_BESIDE_THE_PLOT: Case[] = [
  {
    functions: { f: "u(t)*exp(-t/T)/T", g: "u(t)", from: 4, to: 5 },
    is: (t) => 1 - Math.exp(-t),
    at: [4, 4.5, 5],
  },
  { functions: { f: "u(t)*exp(-t/T)/T", g: "u(t)", from: 40, to: 50 }, is: () => 1, at: [40, 50] },
  { functions: { f: "u(t)", g: "u(t)", from: 9, to: 11 }, is: (t) => t, at: [9, 10, 11] },
  { functions: { f: "rect(t-20)", g: "rect(t+20)" }, is: tri, at: [-0.5, 0, 0.5] },
  {
    functions: { f: "rect(10t)", g: "rect(t)", from: -100, to: 100 },
    is: () => 0.1,
    at: [0, 0.25],
  },
  { functions: { f: "rect(10t - 1)", g: "rect(t)", from: -100, to: 100 }, is: () => 0.1, at: [0] },
];

const FADES_SLOWLY: Case[] = [
  // Both reach far: the last digit may be wrong
  {
    functions: { f: "sinc(t)", g: "sinc(t)" },
    is: (t) => (t ? Math.sin(Math.PI * t) / (Math.PI * t) : 1),
    at: [0, 0.5, 1],
    off: 0.005,
  },
];

describe("f∗g is the integral of f(τ)·g(t−τ)", () => {
  describe.each<{ name: string; cases: Case[] }>([
    {
      name: "of what is smooth, or has its jumps where the integral does not feel them",
      cases: RIGHT_ALREADY,
    },
    { name: "of what jumps", cases: WRONG_AT_JUMPS },
    {
      name: "wherever the functions are, not only where the plot shows them",
      cases: WRONG_BESIDE_THE_PLOT,
    },
    { name: "of what fades slowly", cases: FADES_SLOWLY },
  ])("$name", ({ cases }) => {
    it.each(cases)("$functions", ({ functions, is, at, off = HALF_THE_LAST_DIGIT }) => {
      const { T = 1 } = functions;
      const result = convolve(functions);
      const wrong = at
        .map((share) => ({ t: share, is: result.at(share * T) / T, shouldBe: is(share * T) / T }))
        .filter((value) => !(Math.abs(value.is - value.shouldBe) <= off));
      expect(wrong).toEqual([]);
      expect(result.isInT).toBe(true);
      expect(result.impulses).toEqual([]);
    });
  });

  it.each([
    ["rect(t)", "u(t)*exp(-2t)"],
    ["tri(t-1)", "sin(t)*rect(t/3)"],
    ["delta(t-1) + rect(t)", "tri(t)"],
  ])("is the same the other way round: %s and %s", (f, g) => {
    const [there, back] = [convolve({ f, g }), convolve({ f: g, g: f })];
    for (const t of [-1.7, -0.4, 0.1, 0.9, 1.6]) expect(there.at(t)).toBeCloseTo(back.at(t), 2);
  });
});

describe("an impulse puts the other function where it stands, exactly", () => {
  type WithImpulses = {
    functions: Functions;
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
      functions: { f: "rect(2t)", g: "delta(t) + delta(t-T) + delta(t-2T)", T: 2, from: -1, to: 3 },
      at: [
        [0, 1],
        [0.3, 0],
        [2, 1],
        [4.2, 1],
        [5, 0],
      ],
    },
    {
      functions: { f: "2delta(t-0.5)", g: "delta(t-1)" },
      at: [[1.5, 0]],
      impulses: [{ at: 1.5, weight: 2 }],
    },
    {
      functions: { f: "delta(t) + delta(t-1)", g: "delta(t) - delta(t-1)", from: -1, to: 3 },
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
    { functions: { f: "delta(t-20)", g: "delta(t+20)" }, impulses: [{ at: 0, weight: 1 }] },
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
    it.each(cases)("$functions", ({ functions, at = [], impulses = [] }) => {
      const result = convolve(functions);
      for (const [t, value] of at)
        expect(Math.abs(result.at(t) - value)).toBeLessThanOrEqual(0.004);
      // Those that cancel each other may be left in with the weight 0
      const found = sumUp(result.impulses);
      expect(found.map(({ at }) => Number(at.toFixed(6)))).toEqual(impulses.map(({ at }) => at));
      for (const [i, { weight }] of impulses.entries())
        expect(found[i].weight).toBeCloseTo(weight, 6);
      expect(result.isInT).toBe(false);
    });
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

describe("how far the axes go", () => {
  const near = (range: [number, number]) => range.map((value) => Number(value.toFixed(2)));

  it("from 0, with a little room above for the dot of t", () => {
    const { shows, showsOfResult } = convolve({ f: "rect(t)", g: "rect(t)" });
    expect(near(shows)).toEqual([0, 1.05]);
    expect(near(showsOfResult)).toEqual([0, 1.05]);
  });

  it("below 0 when something is negative, with room there, too", () => {
    const { shows, showsOfResult } = convolve({ f: "-2rect(t)", g: "rect(t)" });
    expect(near(shows)).toEqual([-2.15, 1.15]);
    expect(near(showsOfResult)).toEqual([-2.1, 0.1]);
  });

  it("counts the result in T, so that T does not change the picture", () => {
    expect(near(convolve({ f: "rect(t/T)", g: "rect(t/T)", T: 100 }).shows)).toEqual([0, 1.05]);
  });

  it("as high as the longest arrow", () => {
    expect(near(convolve({ f: "3delta(t)", g: "delta(t)" }).shows)).toEqual([0, 3.15]);
  });

  it("to 1 when everything is 0", () => {
    const { shows, showsOfResult } = convolve({ f: "0", g: "0" });
    expect(near(shows)).toEqual([0, 1.05]);
    expect(near(showsOfResult)).toEqual([0, 1.05]);
  });
});
