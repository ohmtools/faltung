import { flatten, resolveTemplate, translator } from "@solid-primitives/i18n";

import type { InputProblem } from "~/lib/fields";
import type { Problem } from "~/lib/formula";
import type { Both } from "~/lib/language";
import { createLanguage } from "~/lib/ohmtools/language";
import { de } from "~/lib/texts/de";
import { en } from "~/lib/texts/en";

export const { language, chooseLanguage } = createLanguage("faltung-locale");

const DICTIONARIES = { de: flatten(de), en: flatten(en) };

/** A text of the dictionaries */
export const text = translator(() => DICTIONARIES[language()], resolveTemplate);

/** A text that lies beside its formula, as in the guide's steps */
export const inLanguage = (text: Both): string => text[language()];

function textOfFormulaProblem(problem: Problem): string {
  switch (problem.kind) {
    case "syntax":
      return text("problem.syntax", problem);
    case "operator":
      return text("problem.operator", problem);
    case "needs-argument":
    case "unknown-symbol":
    case "unknown-function":
      return text(`problem.${problem.kind}`, problem);
    case "arity":
      if (problem.max > problem.min) return text("problem.at-least-1", problem);
      return text(
        problem.min === 1 ? "problem.exactly-1" : "problem.exactly-n",
        problem,
      );
    default:
      return text(`problem.${problem.kind}`);
  }
}

const RANGE_PROBLEMS = {
  "not-numbers": "rangeNotNumbers",
  order: "rangeOrder",
  "too-wide": "rangeTooWide",
} as const;

export function textOfProblem(problem: InputProblem): string {
  switch (problem.in) {
    case "T":
      return text("periodPositive");
    case "range":
      return text(RANGE_PROBLEMS[problem.problem]);
    default:
      return textOfFormulaProblem(problem.problem);
  }
}
