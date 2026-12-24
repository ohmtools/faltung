import { afterEach, beforeEach, vi } from "vitest";

import * as axisNumbers from "~/lib/axis";
import * as convolution from "~/lib/convolution";
import * as formula from "~/lib/formula";
import * as inserting from "~/lib/insert";

/**
 * The logic as the tests need it: this file is the only one that knows what the source calls it.
 */

export type Problem =
  | { kind: "empty" | "constant" | "unsupported" }
  /** `at`: the character, counted from 1 in what was typed */
  | { kind: "syntax"; at?: number }
  | { kind: "needs-argument" | "unknown-symbol" | "unknown-function"; name: string }
  | { kind: "arity"; name: string; min: number; max: number }
  | { kind: "operator"; op: string }
  | { kind: "impulse-out-of-place" };

const notYet = (): never => {
  throw new Error("not written yet");
};

const treeOf = (text: string) => {
  const { tree, problem } = formula.readFormula(text);
  if (problem) throw new Error(`${text}: ${problem.kind}`);
  return tree;
};

const signalOf = (text: string, T: number) => {
  const { signal, problem } = convolution.analyse(treeOf(text), T);
  if (problem) throw new Error(`${text}: ${problem.kind}`);
  return signal;
};

export const problemOf = (text: string): Problem | null => formula.readFormula(text).problem;

/** The formula's value at t, impulses left out */
export const valueOf = (text: string, t: number, T = 1): number =>
  formula.valueOf(treeOf(text), T)(t);

/** The formula as it is written by hand, in LaTeX */
export const texOf = (text: string): string => formula.texOf(treeOf(text));

export type Impulse = { at: number; weight: number };

/** The impulses in the formula between −10 and 10, from the left to the right */
export const impulsesOf = (text: string, T = 1): Impulse[] => signalOf(text, T).impulsesIn(-10, 10);

export type Functions = { f: string; g: string; T?: number; from?: number; to?: number };

export type Convolution = {
  /** f∗g at t, without the impulses of the result */
  at: (t: number) => number;
  impulses: Impulse[];
  /** Whether the result is an area over time and so counts in multiples of T */
  isInT: boolean;
  /** What the axis of the amplitudes shows, and what the axis of the result alone does */
  shows: [min: number, max: number];
  showsOfResult: [min: number, max: number];
};

/** `from` and `to` in multiples of T, t in the unit of T */
export function convolve({ f, g, T = 1, from = -2, to = 2 }: Functions): Convolution {
  const { shows, result } = convolution.convolve(signalOf(f, T), signalOf(g, T), {
    T,
    from: from * T,
    to: to * T,
  });
  if (!result) throw new Error(`${f} ∗ ${g} has no finite value`);
  const { at, impulses, isInT } = result;
  return {
    at: (t) => (isInT ? T : 1) * at(t),
    impulses,
    isInT,
    shows,
    showsOfResult: result.shows,
  };
}

/** What stands at an axis from `min` to `max` that has room for about `room` numbers */
type AxisNumbers = (min: number, max: number, room: number, language: "de" | "en") => string[];

export const amplitudes: AxisNumbers = (...axis) =>
  axisNumbers.amplitudes(...axis).map(({ text }) => text);
export const multiplesOfT: AxisNumbers = (...axis) =>
  axisNumbers.multiplesOfT(...axis).map(({ text }) => text);

/** What stands in the fields */
export type Fields = { f: string; g: string; T: string; a: string; b: string };

export const readNumber: (text: string) => number = notYet;

export type InputProblem =
  | { in: "f" | "g"; problem: Problem | null }
  | { in: "T" }
  | { in: "range"; problem: "not-numbers" | "order" | "too-wide" };

/** The one mistake that is said */
export const problemIn: (fields: Fields) => InputProblem | null = notYet;

/** What is drawn after the fields have held all of `typed`, one after the other: the last that was right */
export const drawnAfter: (typed: Fields[]) => {
  f: string;
  g: string;
  T: number;
  a: number;
  b: number;
} = notYet;

export const linkOf: (fields: Fields) => string = notYet;
export const fieldsOf: (hash: string) => Fields | null = notYet;

export type Example = {
  name: { de: string; en: string };
  f: string;
  g: string;
  a: number;
  b: number;
};

export const EXAMPLES: Example[] = [];
export const exampleIn: (fields: Fields) => Example | null = notYet;

export const insert: (
  value: string,
  block: string,
  selected: { from: number; to: number },
) => { value: string; caret: number } = inserting.insert;

export type Player = {
  t: () => number;
  isPlaying: () => boolean;
  play: () => void;
  pause: () => void;
  setSpeed: (speed: number) => void;
  setT: (t: number) => void;
  glideTo: (t: number, ms: number) => void;
  /** Whether the key means something to the player; `ms` is how long it glides */
  press: (key: string, options?: { shiftKey?: boolean; ms?: number }) => boolean;
  end: () => void;
};

export const player: (start: {
  t: number;
  isPlaying: boolean;
  from: number;
  to: number;
}) => Player = notYet;

/** Frames that come only when the test says so, at the time it says */
export function framesByHand() {
  const waiting = new Map<number, FrameRequestCallback>();
  let id = 0;
  beforeEach(() => {
    waiting.clear();
    vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => {
      waiting.set(++id, frame);
      return id;
    });
    vi.stubGlobal("cancelAnimationFrame", (cancelled: number) => waiting.delete(cancelled));
    vi.spyOn(performance, "now").mockReturnValue(1000);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  return {
    run(now: number) {
      const frames = [...waiting.values()];
      waiting.clear();
      for (const frame of frames) frame(now);
    },
    areWaited: () => waiting.size > 0,
  };
}
