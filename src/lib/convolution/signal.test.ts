import { describe, expect, it } from "vitest";

import type { Impulse } from ".";
import { signalOf } from "./testing";

const impulsesOf = (text: string, T = 1) =>
  signalOf(text, T)?.impulsesIn(-3 * T, 3 * T);

describe("impulses", () => {
  const expectImpulses = (text: string, expected: Impulse[], T?: number) => {
    const found = impulsesOf(text, T)!;
    expect(found).toHaveLength(expected.length);
    for (const [i, { at, weight }] of expected.entries()) {
      expect(found[i].at).toBeCloseTo(at, 9);
      expect(found[i].weight).toBeCloseTo(weight, 6);
    }
  };

  it.each<[string, Impulse[], T?: number]>([
    ["delta(exp(t)-1)", [{ at: 0, weight: 1 }]],
    ["delta(ln(t))", [{ at: 1, weight: 1 }]],
    ["delta(sqrt(t)-1)", [{ at: 1, weight: 2 }]],
    [
      "delta(t^2-1e-6)",
      [-1, 1].map((side) => ({ at: side * 1e-3, weight: 500 })),
    ],
    [
      "t>0 ? delta(t-1) : 2delta(t+1)",
      [-1, 1].map((at) => ({ at, weight: at < 0 ? 2 : 1 })),
    ],
    ["t>0 ? 0 : delta(t-1)", []],
    // a function that jumps where the impulse stands, though neither place can be written down exactly
    ["rect(t-0.2)*delta(t-0.7)", [{ at: 0.7, weight: 0.5 }]],
    ["u(3t-T)*delta(t-T/3)", [{ at: 0.7 / 3, weight: 1 }], 0.7],
    ["cos(pi t)*delta(t-0.5)", []],
    ["delta(t-t+1)", []],
  ])("%s", expectImpulses);

  const one = (at: number, weight: number): Impulse[] => [{ at, weight }];

  describe.each<{ name: string; cases: [string, Impulse[], number?][] }>([
    {
      name: "lie where the argument is 0 and weigh what stands before them",
      cases: [
        ["rect(t)", []],
        ["delta(t)", one(0, 1)],
        ["dirac(t)", one(0, 1)],
        ["δ(t)", one(0, 1)],
        ["-delta(t)/2", one(0, -0.5)],
        ["2delta(t-0.5)", one(0.5, 2)],
        ["delta(t) - delta(t-T)", [...one(0, 1), ...one(3, -1)], 3],
        ["3*(rect(t) + delta(t+1))", one(-1, 3)],
        ["rect(t) + delta(t-1)*2 + delta(t-2)", [...one(1, 2), ...one(2, 1)]],
        ["delta(t) - delta(t)", []],
      ],
    },
    {
      name: "weigh 1/|k| when time is stretched by k: δ(kt) = δ(t)/|k|",
      cases: [
        ["delta(2t)", one(0, 1 / 2)],
        ["delta(-t)", one(0, 1)],
        ["delta(2t-1)", one(0.5, 1 / 2)],
        ["delta(t/3)", one(0, 3)],
        ["delta(t/T)", one(0, 2), 2],
      ],
    },
    {
      name: "weigh it for every k",
      cases: [
        ["delta(3t)", one(0, 1 / 3)],
        ["delta(10t)", one(0, 1 / 10)],
        ["delta(100t)", one(0, 1 / 100)],
      ],
    },
    {
      name: "take the value that what they are multiplied by has at their place",
      cases: [
        ["t*delta(t-2)", one(2, 2)],
        ["cos(pi t)*delta(t-1)", one(1, -1)],
        ["t*delta(t)", []],
        ["exp(-t)*delta(t-1)", one(1, Math.exp(-1))],
        ["u(t)*delta(t)", one(0, 1)],
        ["rect(t)*delta(t-0.5)", one(0.5, 0.5)],
      ],
    },
    {
      name: "are kept apart however close they are",
      cases: [
        ["delta(t) + delta(t-0.01)", [...one(0, 1), ...one(0.01, 1)]],
        ["delta(t) - delta(t-0.01)", [...one(0, 1), ...one(0.01, -1)]],
      ],
    },
    {
      name: "stand at every zero of the argument",
      cases: [
        ["delta(t^2 - 1)", [...one(-1, 1 / 2), ...one(1, 1 / 2)]],
        [
          "delta(sin(pi t))*rect(t/3)",
          [-1, 0, 1].flatMap((at) => one(at, 1 / Math.PI)),
        ],
      ],
    },
  ])("$name", ({ cases }) => {
    it.each(cases)("%s", expectImpulses);
  });

  it.each([
    "delta(t^2)",
    "delta(t^3)",
    "delta(abs(t))",
    "delta(1+cos(pi t))",
    "delta(rect(t)-1)",
    "delta(floor(t))",
    "delta(0t)",
  ])("%s means nothing: it rests at 0", (text) =>
    expect(signalOf(text)).toBeNull(),
  );
});

describe("breaks", () => {
  it.each<[string, number[]]>([
    [
      "rect(t^2-1)",
      [-Math.sqrt(1.5), -Math.sqrt(0.5), 0, Math.sqrt(0.5), Math.sqrt(1.5)],
    ],
    ["abs(sin(pi t))", [-3, -2, -1, 0, 1, 2, 3]],
    ["rect(1000(t-2))", [0, 1.9995, 2, 2.0005]],
    ["max(t, 1)", [0, 1]],
    ["exp(-(t-2)^2)", [0, 2]],
  ])("of %s", (text, expected) => {
    const found = signalOf(text)!.breaksIn(-3, 3);
    expect(found).toHaveLength(expected.length);
    for (const [i, at] of expected.entries())
      expect(found[i]).toBeCloseTo(at, 9);
  });
});
