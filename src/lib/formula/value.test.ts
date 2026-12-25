import { afterEach, describe, expect, it, vi } from "vitest";

import { readFormula, valueOf } from ".";

const valueAt = (formula: string, t: number, T = 1) =>
  valueOf(readFormula(formula).tree!, T)(t);

afterEach(() => vi.unstubAllGlobals());

describe("the value of a formula", () => {
  it.each<[formula: string, t: number, value: number, T?: number]>([
    // Functions
    ["rect(t)", 0.49, 1],
    ["rect(t)", -0.5, 0.5],
    ["rect(t)", 0.51, 0],
    ["tri(t)", 0.25, 0.75],
    ["tri(t)", -2, 0],
    ["u(t)", 0, 1],
    ["u(t)", -0.1, 0],
    ["sigma(t)", 0, 1],
    ["step(t)", 0, 1],
    ["heaviside(t)", 0, 1],
    ["sinc(t)", 0, 1],
    ["sinc(t)", 0.5, 2 / Math.PI],
    ["sinc(t)", 1, 0],
    ["gauss(t)", 0, 1],
    ["gauss(t)", 1, Math.exp(-Math.PI)],
    ["sin(t)", 1, Math.sin(1)],
    ["cos(t)", 1, Math.cos(1)],
    ["tan(t)", 1, Math.tan(1)],
    ["asin(t)", 0.5, Math.asin(0.5)],
    ["acos(t)", 0.5, Math.acos(0.5)],
    ["atan(t)", 1, Math.PI / 4],
    ["atan2(t, 1)", 1, Math.PI / 4],
    ["sinh(t)", 1, Math.sinh(1)],
    ["cosh(t)", 1, Math.cosh(1)],
    ["tanh(t)", 1, Math.tanh(1)],
    ["exp(t)", 1, Math.E],
    ["log(t)", 2, Math.LN2],
    ["ln(t)", 2, Math.LN2],
    ["log10(t)", 100, 2],
    ["log2(t)", 8, 3],
    ["sqrt(t)", 9, 3],
    ["cbrt(t)", -8, -2],
    ["abs(t)", -3, 3],
    ["sign(t)", -3, -1],
    ["floor(t)", -0.5, -1],
    ["ceil(t)", 0.5, 1],
    ["round(t)", 0.6, 1],
    ["min(t, 2, -t)", 3, -3],
    ["max(t, 2, -t)", 1, 2],
    ["pow(t, 3)", 2, 8],
    ["mod(t, 2)", -0.5, 1.5],
    // Names and numbers
    ["x", 3, 3],
    ["tau", 3, 3],
    ["T", 0, 2, 2],
    ["pi", 0, Math.PI],
    ["PI", 0, Math.PI],
    ["e", 0, Math.E],
    ["E", 0, Math.E],
    [".5t", 3, 1.5],
    ["1.", 0, 1],
    ["2e3", 0, 2000],
    ["5%", 0, 0.05],
    // What is multiplied without a sign, and what comes first
    ["2t", 3, 6],
    ["2 t T", 3, 12, 2],
    ["2(t+1)", 3, 8],
    ["(t+1)2", 3, 8],
    ["(t)(t)", 3, 9],
    ["t t", 3, 9],
    ["exp(-t)u(t)", 1, Math.exp(-1)],
    ["1/2t", 3, 1.5],
    ["1/2T", 0, 1, 2],
    ["3/4T", 0, 1.5, 2],
    ["3T/4", 0, 1.5, 2],
    ["t/2T", 3, 0.75, 2],
    ["exp(-2t/T)", 1, Math.exp(-1), 2],
    ["1/(2t)", 2, 0.25],
    ["1/2 t^2", 2, 2],
    ["6/2(t)", 3, 9],
    ["2t/3T", 1, 1 / 3, 2],
    ["t/2t", 2, 0.5],
    ["2/T t", 3, 1 / 3, 2],
    ["1/2*t", 3, 1.5],
    ["8/4/2", 0, 1],
    ["3-2-1", 0, 0],
    ["-t^2", 3, -9],
    ["(-t)^2", 3, 9],
    ["2^-t", 1, 0.5],
    ["2^3^2", 0, 512],
    ["sin(t)^2", 1, Math.sin(1) ** 2],
    ["t--1", 3, 4],
    ["--t", 3, 3],
    ["+t", 3, 3],
    ["t%2", 3, 1],
    ["t mod 2", 3, 1],
    ["t%-2", 3, -1],
    // Comparisons and conditions
    ["t>0", 1, 1],
    ["t>0", 0, 0],
    ["t>=0", 0, 1],
    ["t<=0", 1, 0],
    ["t==1", 1, 1],
    ["t!=1", 1, 0],
    ["(t>0)*(t<T)*t/T", 0.5, 0.5],
    ["(t>0)*(t<T)*t/T", 1.5, 0],
    ["0<t<T", 0.5, 1],
    ["0<t<T", 1, 0],
    ["t>0 and t<1", 0.5, 1],
    ["t>0 && t<1", 2, 0],
    ["t<0 or t>1", 2, 1],
    ["t<0 || t>1", 0.5, 0],
    ["t>0 xor t>1", 2, 0],
    ["1 or 0 and 0", 0, 1],
    ["not(t>0)", 1, 0],
    ["t > 0 ? t : -t", -3, 3],
    ["t > 1 ? 2 : t > 0 ? 1 : 0", 0.5, 1],
    // As it is written elsewhere
    ["σ(τ)·2", 1, 2],
    ["−π", 0, -Math.PI],
    ["3–t", 1, 2],
    ["t×2⋅3", 1, 6],
    ["t≥0", 0, 1],
    ["t≤0", 1, 0],
    ["t≠0", 1, 1],
    // What is no number counts as 0
    ["1/t", 0, 0],
    ["sqrt(t)", -1, 0],
    ["log(t)", 0, 0],
    ["0/0", 0, 0],
    // An impulse is not part of the value
    ["1 + delta(t)", 0, 1],
    ["δ(t)", 0, 0],
  ])("%s at %d is %d", (formula, t, value, T) =>
    expect(valueAt(formula, t, T)).toBeCloseTo(value, 10),
  );

  it.each([
    ["t(t-1)", 3, 6],
    ["T(t+1)", 3, 8],
    ["2T(t+1)", 3, 16],
    ["pi(t)", 1, Math.PI],
  ])("a variable before a bracket is a factor: %s", (formula, t, value) =>
    expect(valueAt(formula, t, 2)).toBeCloseTo(value, 10),
  );

  it("“not” holds for the whole comparison after it", () => {
    expect(valueAt("not t>0", -1)).toBe(1);
    expect(valueAt("not t>0", 1)).toBe(0);
  });

  it("does without evaluating text, which the Content-Security-Policy forbids", () => {
    const forbidden = vi.fn(() => {
      throw new EvalError("forbidden by the Content-Security-Policy");
    });
    vi.stubGlobal("eval", forbidden);
    vi.stubGlobal("Function", forbidden);
    expect(
      valueAt("0 < t < T ? sin(2pi t/T)^2 : max(t, -2)", 0.25),
    ).toBeCloseTo(1);
    expect(forbidden).not.toHaveBeenCalled();
  });
});
