import { type Fields, readNumber } from "./fields";
import type { Both } from "./language";

/** `from` and `to` are in multiples of T. */
export type Example = {
  name: Both;
  f: string;
  g: string;
  from: number;
  to: number;
};

export const EXAMPLES: readonly Example[] = [
  {
    name: { de: "Rechteck ∗ Rechteck", en: "Rectangle ∗ rectangle" },
    f: "rect(t/T)",
    g: "rect(t/T)",
    from: -2,
    to: 2,
  },
  {
    name: { de: "Rechteck ∗ Dreieck", en: "Rectangle ∗ triangle" },
    f: "rect(t/T)",
    g: "tri(t/T)",
    from: -2.5,
    to: 2.5,
  },
  {
    name: { de: "Rechteck ∗ Exp-Abfall", en: "Rectangle ∗ exp. decay" },
    f: "rect(t/T)",
    g: "u(t)*exp(-2t/T)",
    from: -1.5,
    to: 2.5,
  },
  {
    name: { de: "Exp-Abfall ∗ Rechteck", en: "Exp. decay ∗ rectangle" },
    f: "u(t)*exp(-2t/T)",
    g: "rect(t/T-0.5)",
    from: -1.5,
    to: 3,
  },
  {
    name: { de: "Gauß ∗ Gauß", en: "Gaussian ∗ Gaussian" },
    f: "exp(-8(t/T)^2)",
    g: "exp(-8(t/T)^2)",
    from: -2,
    to: 2,
  },
  {
    name: { de: "Rampe ∗ Rechteck", en: "Ramp ∗ rectangle" },
    f: "(t>0)*(t<T)*t/T",
    g: "rect(t/T)",
    from: -1.5,
    to: 2.5,
  },
  {
    name: { de: "Sinus ∗ Rechteck", en: "Sine ∗ rectangle" },
    f: "sin(2pi t/T)*(abs(t)<2T)",
    g: "rect(2t/T)",
    from: -3,
    to: 3,
  },
  {
    name: {
      de: "Rechteck ∗ Doppelrechteck",
      en: "Rectangle ∗ double rectangle",
    },
    f: "rect(t/T)",
    g: "rect((t-T/2)/T) - 2*rect((t-3T/4)/(T/2))",
    from: -1.5,
    to: 2.5,
  },
  {
    name: { de: "Sprung ∗ Dirac-Paar", en: "Step ∗ Dirac pair" },
    f: "sigma(t)",
    g: "delta(t) - delta(t-T)",
    from: -1.5,
    to: 2.5,
  },
  {
    name: { de: "RC-Glied ∗ Sprung", en: "RC circuit ∗ step" },
    f: "u(t)*exp(-t/T)/T",
    g: "u(t)",
    from: -1,
    to: 5,
  },
  {
    name: { de: "Rechteck ∗ Dirac-Kamm", en: "Rectangle ∗ Dirac comb" },
    f: "rect(2t/T)",
    g: "delta(t) + delta(t-T) + delta(t-2T)",
    from: -1,
    to: 3,
  },
];

export const fieldsOfExample = (
  { f, g, from, to }: Example,
  T: string,
): Fields => ({
  f,
  g,
  T,
  from: String(from),
  to: String(to),
});

/** The example that the fields hold, whatever T is */
export const exampleIn = (fields: Fields): Example | null =>
  EXAMPLES.find(
    ({ f, g, from, to }) =>
      fields.f.trim() === f &&
      fields.g.trim() === g &&
      readNumber(fields.from) === from &&
      readNumber(fields.to) === to,
  ) ?? null;
