import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { languageOf } from "~/lib/language";

const script = readFileSync("src/before-paint.js", "utf8");

/** The page after the script, on a device of which only this is known */
function pageOn(device: { stored?: string | Error; languages: string[]; isDark?: boolean }) {
  const classes = new Set<string>();
  const root = {
    lang: "",
    classList: { toggle: (name: string, on: boolean) => on && classes.add(name) },
  };
  const localStorage = {
    getItem: () => {
      if (device.stored instanceof Error) throw device.stored;
      return device.stored ?? null;
    },
  };
  new Function("document", "matchMedia", "localStorage", "navigator", script)(
    { documentElement: root },
    () => ({ matches: device.isDark ?? false }),
    localStorage,
    { languages: device.languages },
  );
  return { language: root.lang, classes: [...classes] };
}

test.each([
  [undefined, ["de-AT", "en"]],
  [undefined, ["fr-FR", "DE"]],
  [undefined, ["fr"]],
  [undefined, []],
  ["en", ["de-DE"]],
  ["de", ["en-US"]],
  ["fr", ["de-DE"]],
  ["en-US", ["de-DE"]],
  ["", ["de"]],
])("with %j stored, a device in %j gets the language of the app", (stored, languages) => {
  expect(pageOn({ stored, languages }).language).toBe(languageOf(stored ?? null, languages));
});

test("without a storage the languages of the device count", () => {
  expect(pageOn({ stored: new Error("denied"), languages: ["de"] }).language).toBe("de");
});

test("a dark device gets the dark colours", () => {
  expect(pageOn({ languages: [], isDark: true }).classes).toEqual(["dark"]);
  expect(pageOn({ languages: [], isDark: false }).classes).toEqual([]);
});

test("the server lets exactly this script run", () => {
  const hash = createHash("sha256").update(script).digest("base64");
  expect(readFileSync("static-web-server.toml", "utf8")).toContain(
    `script-src 'self' 'sha256-${hash}'`,
  );
});
