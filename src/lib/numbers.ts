import type { Language } from "~/lib/ohmtools/language";

const FORMATS = new Map<string, Intl.NumberFormat>();

/** With the decimal sign of the language and −, never −0. Without `decimals` as many as it needs */
export function writeNumber(
  value: number,
  language: Language,
  decimals?: number,
): string {
  const key = `${language} ${decimals}`;
  let format = FORMATS.get(key);
  if (!format) {
    format = new Intl.NumberFormat(language, {
      useGrouping: false,
      signDisplay: "negative",
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    FORMATS.set(key, format);
  }
  return format.format(value).replace("-", "−");
}
