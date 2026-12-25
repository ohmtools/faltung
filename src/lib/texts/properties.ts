import type { Both } from "../language";

export const PROPERTIES: {
  name: Both;
  formula: string;
  text: Both;
  isFirstExample?: true;
}[] = [
  {
    name: { de: "Kommutativ", en: "Commutative" },
    formula: "f*g = g*f",
    text: {
      de: "Welche der beiden Funktionen gespiegelt und verschoben wird, ist egal.",
      en: "It does not matter which of the two functions is mirrored and shifted.",
    },
  },
  {
    name: { de: "Assoziativ", en: "Associative" },
    formula: "(f*g)*h = f*(g*h)",
    text: {
      de: "Hintereinander geschaltete Systeme lassen sich zu einem zusammenfassen.",
      en: "Systems connected in series can be combined into one.",
    },
  },
  {
    name: { de: "Distributiv", en: "Distributive" },
    formula: "f*(g+h) = f*g + f*h",
    text: {
      de: "Parallel geschaltete Systeme addieren sich.",
      en: "Systems connected in parallel add up.",
    },
  },
  {
    name: { de: "Neutrales Element", en: "Identity" },
    formula: "f*\\delta = f",
    text: {
      de: "Der Dirac-Impuls lässt jede Funktion unverändert.",
      en: "The Dirac impulse leaves every function unchanged.",
    },
  },
  {
    name: { de: "Verschiebung", en: "Shift" },
    formula: "f(t)*\\delta(t-t_0) = f(t-t_0)",
    text: {
      de: "Ein verschobener Dirac-Impuls verschiebt f um t₀.",
      en: "A shifted Dirac impulse shifts f by t₀.",
    },
  },
  {
    name: { de: "Faltungssatz", en: "Convolution theorem" },
    formula:
      "\\mathcal F\\{f*g\\} = \\mathcal F\\{f\\}\\cdot\\mathcal F\\{g\\}",
    text: {
      de: "Im Frequenzbereich wird aus der Faltung ein Produkt.",
      en: "In the frequency domain, convolution becomes a product.",
    },
  },
  {
    name: { de: "Rechteck ∗ Rechteck", en: "Rectangle ∗ rectangle" },
    formula:
      "\\operatorname{rect}\\!\\left(\\tfrac tT\\right) * \\operatorname{rect}\\!\\left(\\tfrac tT\\right) = T\\,\\operatorname{tri}\\!\\left(\\tfrac tT\\right)",
    text: {
      de: "Zwei gleich breite Rechtecke ergeben ein Dreieck.",
      en: "Two rectangles of equal width give a triangle.",
    },
    isFirstExample: true,
  },
  {
    name: { de: "Integral", en: "Integral" },
    formula: "f*\\sigma = \\int_{-\\infty}^{t} f(\\tau)\\,\\mathrm d\\tau",
    text: {
      de: "Die Faltung mit dem Sprung integriert f.",
      en: "Convolution with the step integrates f.",
    },
  },
];
