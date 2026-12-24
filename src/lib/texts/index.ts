import type { InputProblem } from "../fields";
import type { Problem } from "../formula";
import type { Both } from "../language";

/** What stands in braces is filled in, but {t}, {fg} and {conv}, which `MathText` sets as formulas; what is in backticks is code. */
export const TEXTS = {
  appTitle: { de: "Faltung", en: "Faltung" },
  footerNote: {
    de: "Rechnet vollständig im Browser, auch offline.",
    en: "Computes everything in the browser, offline too.",
  },
  credits: { de: "mathjs · KaTeX · React · shadcn/ui", en: "mathjs · KaTeX · React · shadcn/ui" },
  sourceCode: { de: "Quellcode auf GitHub", en: "Source code on GitHub" },
  pagesLabel: { de: "Seiten", en: "Pages" },
  pageAnimator: { de: "Animator", en: "Animator" },
  pageGuide: { de: "Anleitung", en: "Guide" },
  pageProperties: { de: "Eigenschaften", en: "Properties" },
  settings: { de: "Einstellungen", en: "Settings" },
  settingsGeneral: { de: "Allgemein", en: "General" },
  themeHint: { de: "Hell oder dunkel folgt dem Gerät.", en: "Light or dark follows the device." },
  back: { de: "Zurück", en: "Back" },
  close: { de: "Schließen", en: "Close" },
  notifications: { de: "Meldungen", en: "Notifications" },
  plotLabel: {
    de: "Animation der Faltung: f(τ), gespiegeltes und verschobenes g(t−τ), Produktfläche und Faltungsergebnis",
    en: "Animation of the convolution: f(τ), mirrored and shifted g(t−τ), product area and result",
  },
  copyLink: { de: "Link kopieren", en: "Copy link" },
  linkCopied: { de: "Link kopiert", en: "Link copied" },
  linkCopiedText: {
    de: "Der Link öffnet genau diese Ansicht.",
    en: "The link opens exactly this view.",
  },
  linkPrompt: { de: "Link zum Kopieren:", en: "Link to copy:" },
  savePngTip: { de: "Plot als PNG speichern", en: "Save the plot as PNG" },
  ownFunctions: { de: "Eigene Funktionen", en: "Own functions" },
  play: { de: "Abspielen", en: "Play" },
  pause: { de: "Pause", en: "Pause" },
  toStart: { de: "Zum Anfang", en: "To the start" },
  toStartTip: { de: "Zum Anfang (Pos1)", en: "To the start (Home)" },
  stepBack: { de: "Schritt zurück", en: "Step back" },
  stepBackTip: { de: "Schritt zurück (←)", en: "Step back (←)" },
  stepForward: { de: "Schritt vor", en: "Step forward" },
  stepForwardTip: { de: "Schritt vor (→)", en: "Step forward (→)" },
  time: { de: "Zeitpunkt t", en: "Time t" },
  speed: { de: "Geschwindigkeit", en: "Speed" },
  functionsTitle: { de: "Funktionen", en: "Functions" },
  edit: { de: "Bearbeiten", en: "Edit" },
  insert: { de: "Bausteine einfügen", en: "Insert building blocks" },
  swap: { de: "f und g tauschen", en: "Swap f and g" },
  range: { de: "Bereich", en: "Range" },
  rangeTo: { de: "bis", en: "to" },
  fromLabel: { de: "Von, in T", en: "From, in T" },
  toLabel: { de: "Bis, in T", en: "To, in T" },
  from: { de: "Von (× T)", en: "From (× T)" },
  to: { de: "Bis (× T)", en: "To (× T)" },
  examples: { de: "Beispiele", en: "Examples" },
  example: { de: "Beispiel: {name}", en: "Example: {name}" },
  rangeNotNumbers: {
    de: "Bitte Zahlen für den Bereich eingeben.",
    en: "Please enter numbers for the range.",
  },
  rangeOrder: { de: "„Bis“ muss größer als „Von“ sein.", en: "“To” must be greater than “From”." },
  rangeTooWide: {
    de: "Der Bereich darf höchstens 200 T breit sein.",
    en: "The range can be at most 200 T wide.",
  },
  periodPositive: { de: "T muss größer als 0 sein.", en: "T must be greater than 0." },
  formulaFailed: { de: "Formel nicht auswertbar.", en: "The formula cannot be evaluated." },
  referenceTitle: { de: "Funktionsreferenz", en: "Function reference" },
  referenceDescription: {
    de: "Variable ist `t` (auch `τ` oder `x`), der Parameter `T` darf überall vorkommen, z. B. `rect(t/T)`. Dezimalzahlen mit Punkt: `0.5`.",
    en: "The variable is `t` (also `τ` or `x`), the parameter `T` may appear anywhere, e.g. `rect(t/T)`. Decimals with a point: `0.5`.",
  },
  referenceInput: { de: "Eingabe", en: "Input" },
  referenceMeaning: { de: "Bedeutung", en: "Meaning" },
  guideTitle: { de: "So entsteht {fg}", en: "How {fg} comes about" },
  stepWord: { de: "Schritt", en: "Step" },
  stepOf: { de: "von", en: "of" },
  stepAria: { de: "Schritt {n}, {name}", en: "Step {n}, {name}" },
  next: { de: "Weiter", en: "Next" },
  previous: { de: "Zurück", en: "Back" },
  toAnimator: { de: "Zum Animator", en: "To the animator" },
  openInAnimator: {
    de: "Mit diesen Funktionen im Animator öffnen",
    en: "Open these functions in the animator",
  },
  moveT: { de: "{t} verschieben", en: "Move {t}" },
  area: { de: "Fläche", en: "Area" },
  resultSoFar: { de: "Ergebnis {conv}, bisher berechnet", en: "Result {conv}, computed so far" },
  guidePlotLabel: { de: "Plot zum Schritt {step}", en: "Plot for the step {step}" },
  resultPlotLabel: {
    de: "Bisher berechnetes Faltungsergebnis",
    en: "Convolution result computed so far",
  },
  propertiesTitle: { de: "Eigenschaften der Faltung", en: "Properties of convolution" },
  propertiesLead: {
    de: "Ohne Dirac-Impulse hat f∗g die Einheit Amplitude × Zeit; der Plot zeigt das Ergebnis deshalb in Vielfachen von T.",
    en: "Without Dirac impulses, f∗g has the unit amplitude × time; that is why the plot shows the result in multiples of T.",
  },
  showInAnimator: { de: "Im Animator zeigen", en: "Show in the animator" },
  language: { de: "Sprache", en: "Language" },
  installApp: { de: "App installieren", en: "Install the app" },
  installTitle: { de: "Als App installieren", en: "Install as an app" },
  installDescription: {
    de: "Installiert startet die App wie jede andere und funktioniert auch offline.",
    en: "Installed, the app starts like any other and works offline, too.",
  },
  iosStep1: { de: "In Safari auf „Teilen“ tippen.", en: "In Safari, tap “Share”." },
  iosStep2: { de: "„Zum Home-Bildschirm“ wählen.", en: "Choose “Add to Home Screen”." },
  about: { de: "Über", en: "About" },
  updateReady: { de: "Eine neue Version ist verfügbar.", en: "A new version is available." },
  reload: { de: "Neu laden", en: "Reload" },
  noFiniteValue: {
    de: "Das Faltungsintegral hat hier keinen endlichen Wert.",
    en: "The convolution integral has no finite value here.",
  },
} satisfies Record<string, Both>;

export type TextName = keyof typeof TEXTS;

export type Values = Record<string, string | number>;

export const fillIn = (text: string, values: Values) =>
  Object.entries(values).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, () => String(value)),
    text,
  );

const inBoth = ({ de, en }: Both, values: Values): Both => ({
  de: fillIn(de, values),
  en: fillIn(en, values),
});

function textOfFormulaProblem(problem: Problem): Both {
  switch (problem.kind) {
    case "empty":
      return { de: "Bitte eine Funktion eingeben.", en: "Please enter a function." };
    case "syntax":
      return inBoth(
        {
          de: "Formel fehlerhaft bei Zeichen {at}.",
          en: "Error in the formula at character {at}.",
        },
        problem,
      );
    case "constant":
      return {
        de: "Nur Zahlen sind als Konstanten erlaubt.",
        en: "Only numbers are allowed as constants.",
      };
    case "needs-argument":
      return inBoth(
        {
          de: "{name} braucht ein Argument, z. B. {name}(t).",
          en: "{name} needs an argument, e.g. {name}(t).",
        },
        problem,
      );
    case "unknown-symbol":
      return inBoth({ de: "Unbekannt: {name}", en: "Unknown: {name}" }, problem);
    case "unknown-function":
      return inBoth({ de: "Unbekannte Funktion: {name}", en: "Unknown function: {name}" }, problem);
    case "arity":
      if (problem.max > problem.min)
        return inBoth(
          {
            de: "{name} erwartet mindestens 1 Argument.",
            en: "{name} takes at least 1 argument.",
          },
          problem,
        );
      if (problem.min === 1)
        return inBoth(
          { de: "{name} erwartet 1 Argument.", en: "{name} takes 1 argument." },
          problem,
        );
      return inBoth(
        { de: "{name} erwartet {min} Argumente.", en: "{name} takes {min} arguments." },
        problem,
      );
    case "operator":
      return inBoth(
        {
          de: "Operator „{op}“ wird nicht unterstützt.",
          en: "Operator “{op}” is not supported.",
        },
        problem,
      );
    case "unsupported":
      return {
        de: "Dieser Ausdruck wird nicht unterstützt.",
        en: "This expression is not supported.",
      };
    case "impulse-out-of-place":
      return {
        de: "δ darf nur addiert oder mit einer gewöhnlichen Funktion multipliziert werden.",
        en: "δ can only be added or multiplied by an ordinary function.",
      };
  }
}

const RANGE_PROBLEMS = {
  "not-numbers": TEXTS.rangeNotNumbers,
  order: TEXTS.rangeOrder,
  "too-wide": TEXTS.rangeTooWide,
} satisfies Record<string, Both>;

export function textOfProblem(problem: InputProblem): Both {
  switch (problem.in) {
    case "T":
      return TEXTS.periodPositive;
    case "range":
      return RANGE_PROBLEMS[problem.problem];
    default:
      return textOfFormulaProblem(problem.problem);
  }
}
