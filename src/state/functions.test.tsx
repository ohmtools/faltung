import { createRoot, flush } from "solid-js";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { EXAMPLES } from "~/lib/examples";
import { createFunctions, type Functions } from "./functions";

beforeEach(() => {
  vi.useFakeTimers();
  history.replaceState(null, "", "#");
});
let dispose = () => {};
afterEach(() => {
  dispose();
  vi.useRealTimers();
});

function start() {
  const functions = createRoot((end) => {
    dispose = end;
    return createFunctions();
  });
  flush();
  return functions;
}

const now = (act: () => void) => {
  act();
  flush();
};
const type = (functions: Functions, ...typed: string[]) =>
  now(() => typed.forEach((text) => functions.setField("f", text)));
const wait = (ms: number) => now(() => vi.advanceTimersByTime(ms));
const drawnF = (functions: Functions) => functions.drawn().formulas.f.text;

it("counts what is typed after a pause, in the link, too", () => {
  const functions = start();
  type(functions, "tri(");
  wait(150);
  type(functions, "tri(t/T)");
  wait(150);
  expect(functions.fields().f).toBe("tri(t/T)");
  expect(functions.problems()).toEqual([]);
  expect(drawnF(functions)).toBe("rect(t/T)");
  wait(50);
  expect(drawnF(functions)).toBe("tri(t/T)");
  expect(location.hash).toContain("f=tri%28t%2FT%29");
});

it("forgets what was typed just before an example, a link or a swap", () => {
  const functions = start();
  type(functions, "exp(");
  now(() => functions.setExample(EXAMPLES[4]));
  wait(1000);
  expect(functions.fields().f).toBe(EXAMPLES[4].f);
  expect(functions.example()).toBe(EXAMPLES[4]);

  type(functions, "exp(");
  now(() => {
    history.replaceState(null, "", "#f=u(t)&g=tri(t/T)&T=2&a=-1&b=5");
    dispatchEvent(new HashChangeEvent("hashchange"));
  });
  wait(1000);
  expect(functions.fields()).toEqual({
    f: "u(t)",
    g: "tri(t/T)",
    T: "2",
    from: "-1",
    to: "5",
  });
  expect(functions.drawn()).toMatchObject({ T: 2, from: -2, to: 10 });
});

it("swaps what is typed, although it does not count yet", () => {
  const functions = start();
  type(functions, "tri(t/T)");
  now(functions.swap);
  expect(functions.fields()).toMatchObject({ f: "rect(t/T)", g: "tri(t/T)" });
  expect(functions.drawn().formulas.g.text).toBe("tri(t/T)");
});

it("computes nothing anew while what counts draws the same", () => {
  const functions = start();
  const before = functions.drawn();
  now(() => functions.setField("T", "1,0"));
  type(functions, "rect(");
  wait(1000);
  expect(functions.problems()).toMatchObject([{ in: "f" }]);
  expect(functions.drawn()).toBe(before);
});
