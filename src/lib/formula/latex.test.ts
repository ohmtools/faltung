import { expect, it } from "vitest";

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
  ["t>0 ? 1 : t<-1 ? 2 : 3", "\\begin{cases}1 & t > 0 \\\\ 2 & t < -1 \\\\ 3\\end{cases}"],
])("%s is written as %s", (formula, tex) => expect(texOf(readFormula(formula).tree!)).toBe(tex));
