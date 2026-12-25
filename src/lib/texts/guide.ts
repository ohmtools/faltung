import type { Both } from "../language";

export const GUIDE_STEPS: {
  title: Both;
  formula: string;
  shortFormula: string;
  text: Both;
  hint: Both;
}[] = [
  {
    title: { de: "Spiegeln", en: "Mirror" },
    formula: "g(\\tau) \\;\\to\\; g(-\\tau)",
    shortFormula: "g(\\tau) \\to g(-\\tau)",
    text: {
      de: "Die zweite Funktion wird an der senkrechten Achse gespiegelt.",
      en: "The second function is mirrored about the vertical axis.",
    },
    hint: {
      de: "Die graue Linie zeigt g, wie es vor dem Spiegeln war.",
      en: "The grey line is g as it was before mirroring.",
    },
  },
  {
    title: { de: "Verschieben", en: "Shift" },
    formula: "g(-\\tau) \\;\\to\\; g(t-\\tau)",
    shortFormula: "g(-\\tau) \\to g(t-\\tau)",
    text: {
      de: "Die gespiegelte Funktion wird um t nach rechts geschoben. t ist der Zeitpunkt, für den das Ergebnis berechnet wird.",
      en: "The mirrored function is shifted to the right by t. t is the time for which the result is computed.",
    },
    hint: {
      de: "Zieh den Regler: g(t − τ) wandert mit t, die rote Linie zeigt, wo t liegt.",
      en: "Drag the slider: g(t − τ) moves with t, the red line shows where t is.",
    },
  },
  {
    title: { de: "Multiplizieren", en: "Multiply" },
    formula: "f(\\tau)\\cdot g(t-\\tau)",
    shortFormula: "f(\\tau)\\cdot g(t-\\tau)",
    text: {
      de: "Beide Funktionen werden Punkt für Punkt multipliziert. Nur wo sie sich überlappen, bleibt etwas übrig: die schraffierte Fläche.",
      en: "Both functions are multiplied point by point. Only where they overlap is anything left: the hatched area.",
    },
    hint: {
      de: "Zieh den Regler und beobachte, wie die Fläche wächst und schrumpft.",
      en: "Drag the slider and watch the area grow and shrink.",
    },
  },
  {
    title: { de: "Integrieren", en: "Integrate" },
    formula:
      "(f*g)(t) = \\int_{-\\infty}^{\\infty} f(\\tau)\\,g(t-\\tau)\\,\\mathrm d\\tau",
    shortFormula: "(f*g)(t) = \\textstyle\\int \\dots\\, \\mathrm d\\tau",
    text: {
      de: "Die Fläche (mit Vorzeichen) ist der Wert der Faltung bei t. Läuft t weiter, entsteht Punkt für Punkt die Kurve (f∗g)(t).",
      en: "The area (with its sign) is the value of the convolution at t. As t moves on, it traces the curve (f∗g)(t) point by point.",
    },
    hint: {
      de: "Im Animator geht es mit beliebigen Funktionen weiter.",
      en: "The animator carries on with any functions you like.",
    },
  },
];
