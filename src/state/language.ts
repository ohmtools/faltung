import { createRoot, createSignal } from "solid-js";
import { createLocalStorage } from "@ui-sdk/core";

import { type Both, type Language, languageOf } from "~/lib/language";
import { fillIn, type TextName, TEXTS, type Values } from "~/lib/texts";

const storage = createLocalStorage("faltung-locale");
const [chosen, setChosen] = createRoot(() => createSignal(storage.get()));
storage.subscribe(setChosen);

export const language = (): Language => languageOf(chosen(), navigator.languages);

/** Holds in every open tab, and until reloading where nothing can be stored */
export function chooseLanguage(language: Language) {
  if (!storage.set(language)) setChosen(language);
}

export const inLanguage = (text: Both): string => text[language()];

export const text = (name: TextName, values: Values = {}): string =>
  fillIn(inLanguage(TEXTS[name]), values);
