import type { Language } from "~/lib/ohmtools/language";

export type AxisNumber = { at: number; text: string };

/** 1, 2 or 5 times a power of ten, whichever comes closest to `distance` */
function roundStep(distance: number): { step: number; decimals: number } {
  const power = Math.floor(Math.log10(distance));
  const leading = distance / 10 ** power;
  const [digit, tens] =
    leading < Math.SQRT2
      ? [1, power]
      : leading < Math.sqrt(10)
        ? [2, power]
        : leading < Math.sqrt(50)
          ? [5, power]
          : [1, power + 1];
  return { step: Number(`${digit}e${tens}`), decimals: Math.max(0, -tens) };
}

const MOST_DIGITS = 7;

function writer(
  language: Language,
  decimals: number,
  largest: number,
  isPadded: boolean,
) {
  const isLong = largest >= 10 ** MOST_DIGITS || decimals > MOST_DIGITS;
  const { format } = new Intl.NumberFormat(language, {
    useGrouping: false,
    signDisplay: "negative",
    ...(isLong
      ? { notation: "scientific", maximumSignificantDigits: 12 }
      : {
          maximumFractionDigits: decimals,
          minimumFractionDigits: isPadded ? decimals : 0,
        }),
  });
  return (value: number) =>
    isLong && value === 0
      ? "0"
      : format(value).replaceAll("-", "−").replace("E", "e");
}

/** Multiples of a round step from `min` to `max`, about `room` of them */
function numbers(
  { min, max, room }: { min: number; max: number; room: number },
  textsFor: (step: number, decimals: number) => (value: number) => string,
): AxisNumber[] {
  const { step, decimals } = roundStep((max - min) / room);
  const text = textsFor(step, decimals);
  const HAIR = 1e-9;
  const first = Math.ceil(min / step - HAIR);
  const count = Math.floor(max / step + HAIR) - first + 1;
  return Array.from({ length: count }, (_, i) => {
    const at = Number(((first + i) * step).toPrecision(12)) + 0;
    return { at, text: text(at) };
  });
}

export const amplitudes = (
  min: number,
  max: number,
  room: number,
  language: Language,
) =>
  numbers({ min, max, room }, (_, decimals) =>
    writer(language, decimals, Math.max(-min, max), true),
  );

/** `min` and `max` in multiples of T */
export const multiplesOfT = (
  min: number,
  max: number,
  room: number,
  language: Language,
) =>
  numbers({ min, max, room }, (step, decimals) => {
    const write = writer(language, decimals, Math.max(-min, max), false);
    const inT = (value: number) => {
      if (value === 0) return "0";
      return Math.abs(value) === 1
        ? `${value < 0 ? "−" : ""}T`
        : `${write(value)}T`;
    };
    const isHalf = (value: number) => step === 0.5 && !Number.isInteger(value);
    return (value) => (isHalf(value) ? `${inT(2 * value)}/2` : inT(value));
  });
