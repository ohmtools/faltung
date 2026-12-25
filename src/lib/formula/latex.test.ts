import katex from "katex";
import { describe, expect, it } from "vitest";

import { EXAMPLES } from "../examples";
import { readFormula, texOf } from ".";

const LEFT = "\\left(";
const RIGHT = "\\right)";

it.each([
  ["2(1/2)", "2 \\cdot \\frac{1}{2}"],
  ["(t+1)2", `${LEFT}t + 1${RIGHT} 2`],
  ["2(-t)", `2 ${LEFT}-t${RIGHT}`],
  ["(t/T)^2", `${LEFT}\\frac{t}{T}${RIGHT}^{2}`],
  ["-5%", "-5\\,\\%"],
  ["2^5%", `${LEFT}2^{5}${RIGHT}\\,\\%`],
  ["1 + t mod 2", `1 + ${LEFT}t \\bmod 2${RIGHT}`],
  ["1e-7", "1\\cdot 10^{-7}"],
  ["log(t)", `\\ln${LEFT}t${RIGHT}`],
  // One brace, however many conditions
  [
    "t>0 ? 1 : t<-1 ? 2 : 3",
    "\\begin{cases}1 & t > 0 \\\\ 2 & t < -1 \\\\ 3\\end{cases}",
  ],
])("%s is written as %s", (formula, tex) =>
  expect(texOf(readFormula(formula).tree!)).toBe(tex),
);

describe("a formula as it is written by hand", () => {
  /** What someone reads, without the marks that only steer how it is set */
  const read = (formula: string) =>
    katex
      .renderToString(texOf(readFormula(formula).tree!), {
        output: "mathml",
        throwOnError: true,
        strict: false,
      })
      .replace(/<annotation.*<\/annotation>/s, "")
      .replace(/<[^>]*>|[\s\u2061-\u2064]/g, "")
      .replace(/−/g, "-")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">");

  it.each([
    ["rect(t/T)", "rect(tT)"],
    ["2t", "2t"],
    ["delta(t-T)", "δ(t-T)"],
    ["dirac(tau)", "δ(τ)"],
    ["u(t)*exp(-2t/T)", "u(t)⋅exp(-2tT)"],
    ["step(t)", "σ(t)"],
    ["sinc(x)", "sinc(t)"],
    ["2pi t", "2πt"],
    ["0<t<T", "0<t<T"],
    ["t>=0", "t≥0"],
    ["sqrt(t)", "t"],
    ["0.5t", "0.5t"],
    ["2*t", "2⋅t"],
    ["t>0 and t<1", "t>0∧t<1"],
    ["t<0 or t>1", "t<0∨t>1"],
    ["not t", "¬t"],
    ["floor(t)", "⌊t⌋"],
    ["ceil(t)", "⌈t⌉"],
    ["(t>0)*(t<T)*t/T", "(t>0)⋅(t<T)⋅tT"],
  ])("%s", (formula, expected) => expect(read(formula)).toBe(expected));

  it.each(EXAMPLES.flatMap(({ f, g }) => [f, g]))("%s can be set", (formula) =>
    expect(read(formula)).not.toBe(""),
  );

  it("names a constant as in mathematics", () => {
    expect(read("PI")).toBe("π");
    expect(read("E")).toBe("e");
  });

  it("has no word of a language in it", () =>
    expect(read("t > 0 ? t : 0")).not.toMatch(/if|otherwise|wenn|sonst/));
});
