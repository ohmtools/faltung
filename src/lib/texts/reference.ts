import type { Both } from "../language";

export const REFERENCE: { input: string; formula?: string; text: Both }[] = [
  {
    input: "rect(t)",
    formula:
      "\\begin{cases}1 & |t|<\\tfrac12\\\\ \\tfrac12 & |t|=\\tfrac12\\\\ 0 & |t|>\\tfrac12\\end{cases}",
    text: { de: "Rechteck der Breite 1", en: "Rectangle of width 1" },
  },
  {
    input: "tri(t)",
    formula: "\\max(0,\\,1-|t|)",
    text: { de: "Dreieck der Breite 2", en: "Triangle of width 2" },
  },
  {
    input: "sigma(t), u(t), step(t)",
    formula: "\\sigma(t)=\\begin{cases}1 & t\\ge0\\\\0 & t<0\\end{cases}",
    text: { de: "Sprungfunktion", en: "Unit step" },
  },
  {
    input: "delta(t), dirac(t)",
    formula: "\\delta(t)",
    text: {
      de: "Dirac-Impuls, als Pfeil gezeichnet; seine Länge ist das Gewicht",
      en: "Dirac impulse, drawn as an arrow; its length is the weight",
    },
  },
  {
    input: "sinc(t)",
    formula: "\\frac{\\sin(\\pi t)}{\\pi t}",
    text: { de: "Normierte sinc-Funktion", en: "Normalized sinc function" },
  },
  {
    input: "gauss(t)",
    formula: "e^{-\\pi t^2}",
    text: { de: "Gauß-Impuls der Fläche 1", en: "Gaussian pulse of area 1" },
  },
  {
    input: "sin cos tan exp log sqrt abs sign",
    text: {
      de: "Übliche Funktionen, dazu asin, acos, atan, sinh, cosh, tanh, ln, floor, ceil, round, min, max, mod",
      en: "The usual functions, plus asin, acos, atan, sinh, cosh, tanh, ln, floor, ceil, round, min, max, mod",
    },
  },
  {
    input: "pi, e",
    formula: "\\pi,\\ e",
    text: { de: "Konstanten", en: "Constants" },
  },
  {
    input: "t^2, 2t, 2(t+1)",
    formula: "t^2,\\ 2t,\\ 2(t+1)",
    text: {
      de: "Potenz mit ^, implizite Multiplikation",
      en: "Powers with ^, implicit multiplication",
    },
  },
  {
    input: "(t>0)*(t<T)*t",
    text: {
      de: "Vergleiche liefern 1 oder 0 und schneiden Funktionen zu; auch 0<t<T und and/or/not",
      en: "Comparisons give 1 or 0 and cut functions to a range; also 0<t<T and and/or/not",
    },
  },
  { input: "t > 0 ? t : 0", text: { de: "Bedingung", en: "Condition" } },
];
