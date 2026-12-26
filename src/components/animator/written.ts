import type { Language } from "~/lib/ohmtools/language";
import { writeNumber } from "~/lib/numbers";

/** A multiple of T, "0,400 T", or a plain number */
export const writeValue = (
  value: number,
  language: Language,
  { isInT = true } = {},
) => `${writeNumber(value, language, 3)}${isInT ? " T" : ""}`;

/** Of the numbers from `min` to `max` the one that needs the most room */
export const longestOf = (
  [min, max]: readonly [number, number],
  write: (value: number) => string,
) =>
  [write(min), write(max)].reduce((one, other) =>
    other.length > one.length ? other : one,
  );
