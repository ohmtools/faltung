import { describe, expect, it } from "vitest";

import type { Impulse } from ".";
import { signalOf } from "./testing";

const impulsesOf = (text: string, T = 1) => signalOf(text, T)?.impulsesIn(-3 * T, 3 * T);

describe("impulses", () => {
  it.each<[string, Impulse[], T?: number]>([
    ["delta(exp(t)-1)", [{ at: 0, weight: 1 }]],
    ["delta(ln(t))", [{ at: 1, weight: 1 }]],
    ["delta(sqrt(t)-1)", [{ at: 1, weight: 2 }]],
    ["delta(t^2-1e-6)", [-1, 1].map((side) => ({ at: side * 1e-3, weight: 500 }))],
    ["t>0 ? delta(t-1) : 2delta(t+1)", [-1, 1].map((at) => ({ at, weight: at < 0 ? 2 : 1 }))],
    ["t>0 ? 0 : delta(t-1)", []],
    // a function that jumps where the impulse stands, though neither place can be written down exactly
    ["rect(t-0.2)*delta(t-0.7)", [{ at: 0.7, weight: 0.5 }]],
    ["u(3t-T)*delta(t-T/3)", [{ at: 0.7 / 3, weight: 1 }], 0.7],
    ["cos(pi t)*delta(t-0.5)", []],
    ["delta(t-t+1)", []],
  ])("%s", (text, expected, T) => {
    const found = impulsesOf(text, T)!;
    expect(found).toHaveLength(expected.length);
    for (const [i, { at, weight }] of expected.entries()) {
      expect(found[i].at).toBeCloseTo(at, 9);
      expect(found[i].weight).toBeCloseTo(weight, 6);
    }
  });

  it.each([
    "delta(t^2)",
    "delta(t^3)",
    "delta(abs(t))",
    "delta(1+cos(pi t))",
    "delta(rect(t)-1)",
    "delta(floor(t))",
    "delta(0t)",
  ])("%s means nothing: it rests at 0", (text) => expect(signalOf(text)).toBeNull());
});

describe("breaks", () => {
  it.each<[string, number[]]>([
    ["rect(t^2-1)", [-Math.sqrt(1.5), -Math.sqrt(0.5), 0, Math.sqrt(0.5), Math.sqrt(1.5)]],
    ["abs(sin(pi t))", [-3, -2, -1, 0, 1, 2, 3]],
    ["rect(1000(t-2))", [0, 1.9995, 2, 2.0005]],
    ["max(t, 1)", [0, 1]],
    ["exp(-(t-2)^2)", [0, 2]],
  ])("of %s", (text, expected) => {
    const found = signalOf(text)!.breaksIn(-3, 3);
    expect(found).toHaveLength(expected.length);
    for (const [i, at] of expected.entries()) expect(found[i]).toBeCloseTo(at, 9);
  });
});
