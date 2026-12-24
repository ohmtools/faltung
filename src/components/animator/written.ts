import type { Result } from "~/lib/convolution";
import type { Language } from "~/lib/language";
import { writeNumber } from "~/lib/numbers";

/** t as a multiple of T: "0,400 T" */
export const writeTime = (t: number, T: number, language: Language) =>
  `${writeNumber(t / T, language, 3)} T`;

/** f∗g at t: "0,600 T", without T if an impulse takes part */
export const writeResult = (result: Result | null, t: number, language: Language) =>
  result ? `${writeNumber(result.at(t), language, 3)}${result.isInT ? " T" : ""}` : "–";

/** How many characters the numbers of a range need at most, so that nothing beside them moves as they run */
export const longest = ([min, max]: readonly [number, number], language: Language) =>
  Math.max(...[min, max].map((value) => writeNumber(value, language, 3).length)) + " T".length;
