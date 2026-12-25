import { createRoot, flush } from "solid-js";
import { afterEach, describe, expect, it } from "vitest";

import { framesByHand } from "../../test/frames";
import { createPlayer } from "./player";

const frames = framesByHand();

let dispose = () => {};
afterEach(() => dispose());

type Start = { t: number; isPlaying: boolean; from: number; to: number };

function player({ t, isPlaying, ...range }: Start) {
  const one = createRoot((end) => {
    dispose = end;
    return createPlayer({
      range: () => range,
      start: { t, in: range, isPlaying },
      isInSight: () => true,
    });
  });
  flush();
  return one;
}

const now = <Result,>(act: () => Result) => {
  const result = act();
  flush();
  return result;
};
const runFrames = (at: number) => now(() => frames.run(at));

describe("while it plays", () => {
  const start = (t: number) => player({ t, isPlaying: true, from: 0, to: 12 });

  it("t goes through the whole range in 12 s, faster with a higher speed", () => {
    const one = start(0);
    runFrames(1000);
    expect(one.t()).toBe(0);
    runFrames(1050);
    expect(one.t()).toBeCloseTo(0.05);
    now(() => one.setSpeed(4));
    runFrames(1100);
    expect(one.t()).toBeCloseTo(0.25);
  });

  it("t starts again after the end", () => {
    const one = start(11.99);
    runFrames(1000);
    runFrames(1050);
    expect(one.t()).toBe(0);
  });

  it("t goes on from where it was after a break, as in a hidden tab", () => {
    const one = start(0);
    runFrames(1000);
    runFrames(60_000);
    expect(one.t()).toBeLessThanOrEqual(0.064001);
    const { t } = one;
    const before = t();
    now(one.pause);
    runFrames(60_050);
    now(one.play);
    runFrames(90_000);
    expect(t()).toBe(before);
    runFrames(90_010);
    expect(t()).toBeCloseTo(before + 0.01);
  });

  it("it asks for frames only while there is something to move", () => {
    const one = player({ t: 1, isPlaying: false, from: 0, to: 12 });
    expect(frames.areWaited()).toBe(false);
    now(one.play);
    expect(frames.areWaited()).toBe(true);
    now(one.pause);
    runFrames(1000);
    expect(frames.areWaited()).toBe(false);
    now(one.play);
    dispose();
    runFrames(1050);
    runFrames(1100);
    expect(frames.areWaited()).toBe(false);
    expect(one.t()).toBe(1);
  });
});

describe("gliding", () => {
  const start = () => player({ t: 0, isPlaying: true, from: -5, to: 5 });

  it("pauses and arrives exactly", () => {
    const one = start();
    now(() => one.glideTo(2.1, 100));
    expect(one.isPlaying()).toBe(false);
    runFrames(1040);
    expect(one.t()).toBeGreaterThan(0);
    expect(one.t()).toBeLessThan(2.1);
    runFrames(2000);
    expect(one.t()).toBe(2.1);
    expect(frames.areWaited()).toBe(false);
  });

  it("starts where t is although the first frame can be older than the call", () => {
    const one = start();
    now(() => one.glideTo(2, 100));
    runFrames(990);
    expect(one.t()).toBe(0);
  });

  it("jumps at once when it takes no time, as with reduced motion", () => {
    const one = start();
    now(() => one.glideTo(2, 0));
    expect(one.t()).toBe(2);
  });

  it("stops as soon as t is set, so that a drag does not fight it", () => {
    const one = start();
    now(() => one.glideTo(2, 100));
    now(() => one.setT(-1));
    runFrames(2000);
    expect(one.t()).toBe(-1);
  });
});

describe("the keys", () => {
  const start = (t: number, isPlaying = false) =>
    player({ t, isPlaying, from: 0, to: 10 });

  it.each([" ", "k"])("%j plays and pauses", (key) => {
    const one = start(5);
    expect(now(() => one.press(key))).toBe(true);
    expect(one.isPlaying()).toBe(true);
    now(() => one.press(key));
    expect(one.isPlaying()).toBe(false);
  });

  it.each<[key: string, shiftKey: boolean, from: number, to: number]>([
    ["ArrowRight", false, 5, 5.1],
    ["ArrowLeft", false, 5, 4.9],
    ["ArrowRight", true, 5, 5.5],
    ["ArrowLeft", true, 5, 4.5],
    ["ArrowRight", false, 9.95, 10],
    ["ArrowLeft", true, 0.3, 0],
    ["Home", false, 5, 0],
    ["End", false, 5, 10],
  ])(
    "%s, shift: %s, goes from %d to %d and pauses",
    (key, shiftKey, from, to) => {
      const one = start(from, true);
      expect(now(() => one.press(key, { shiftKey, ms: 0 }))).toBe(true);
      expect(one.t()).toBeCloseTo(to, 10);
      expect(one.isPlaying()).toBe(false);
    },
  );

  it.each(["ArrowUp", "ArrowDown", "Tab", "a", "Enter", "Escape"])(
    "%s is left to the page",
    (key) => {
      const one = start(5);
      expect(now(() => one.press(key))).toBe(false);
      expect(one.t()).toBe(5);
    },
  );
});
