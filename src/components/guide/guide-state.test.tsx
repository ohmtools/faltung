import { createRoot, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EXAMPLES } from "~/lib/examples";
import * as motion from "~/lib/ohmtools/motion";
import { framesByHand } from "../../../test/frames";
import { createGuide } from "./guide-state";
import { DURATIONS } from "./scene";

const frames = framesByHand();
const NOW = 1000;

let dispose = () => {};
afterEach(() => dispose());

const start = () =>
  createRoot((end) => {
    dispose = end;
    return createGuide();
  });

const now = (act: () => void) => {
  act();
  flush();
};
const pass = (ms: number) => now(() => frames.run(NOW + ms));

const gauss = EXAMPLES[4];

it("builds up a step in its time and then stands still", () => {
  const guide = start();
  now(() => guide.goTo(1));
  expect(guide.scene().shift).toBe(0);
  pass(DURATIONS[1] / 2);
  expect(guide.scene().shift).toBeCloseTo(0.2);
  pass(DURATIONS[1]);
  expect(guide.scene().shift).toBe(0.4);
  expect(frames.areWaited()).toBe(false);
});

it("starts a new step at once while one builds up", () => {
  const guide = start();
  now(() => guide.goTo(2));
  pass(300);
  now(() => guide.goTo(3));
  expect(guide.scene()).toMatchObject({ t: -1.5, area: 1, hasResult: true });
});

it("lets t be moved while a step builds up, and finishes it", () => {
  const guide = start();
  now(() => guide.goTo(3));
  pass(600);
  now(() => guide.setT(1.2));
  pass(700);
  expect(guide.scene().t).toBe(1.2);
  expect(guide.t()).toBe(1.2);
});

describe("another example, and opening the page again,", () => {
  it.each(["show", "open"] as const)(
    "builds up the step again but for the last: %s",
    (what) => {
      const guide = start();
      const act = () => (what === "show" ? guide.show(gauss) : guide.open());
      now(act);
      expect(guide.scene().turn).toBe(1);
      pass(5000);
      now(() => guide.goTo(3));
      pass(5000);
      now(act);
      expect(guide.scene().t).toBe(0.4);
    },
  );
});

it("keeps t for another example as long as that shows it", () => {
  const guide = start();
  now(() => guide.setT(1.9));
  now(() => guide.show(gauss));
  expect(guide.t()).toBe(1.9);
  now(() => guide.setT(2.3));
  now(() => guide.show(EXAMPLES[0]));
  expect(guide.t()).toBe(0.4);
});

it("shows every step finished with less motion", () => {
  vi.spyOn(window, "matchMedia").mockReturnValue({
    matches: true,
  } as MediaQueryList);
  expect(motion.wantsLessMotion()).toBe(true);
  const guide = start();
  now(() => guide.goTo(3));
  expect(guide.scene().t).toBe(0.4);
  expect(frames.areWaited()).toBe(false);
});
