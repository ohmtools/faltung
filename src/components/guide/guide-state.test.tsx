import { createRoot, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EXAMPLES } from "~/lib/examples";
import * as motion from "~/lib/ohmtools/motion";
import { framesByHand } from "../../../test/logic";
import { createGuide } from "./guide-state";
import { DURATIONS } from "./scene";

const frames = framesByHand();
const NOW = 1000;

let dispose = () => {};
afterEach(() => dispose());

function start() {
  const guide = createRoot((end) => {
    dispose = end;
    return createGuide();
  });
  const after =
    <Values extends unknown[]>(act: (...values: Values) => void) =>
    (...values: Values) => {
      act(...values);
      flush();
    };
  return {
    guide,
    goTo: after(guide.goTo),
    setT: after(guide.setT),
    show: after(guide.show),
    open: after(guide.open),
    pass: after((ms: number) => frames.run(NOW + ms)),
  };
}

const gauss = EXAMPLES[4];

it("builds up a step in its time and then stands still", () => {
  const { guide, goTo, pass } = start();
  goTo(1);
  expect(guide.scene().shift).toBe(0);
  pass(DURATIONS[1] / 2);
  expect(guide.scene().shift).toBeCloseTo(0.2);
  pass(DURATIONS[1]);
  expect(guide.scene().shift).toBe(0.4);
  expect(frames.areWaited()).toBe(false);
});

it("starts a new step at once while one builds up", () => {
  const { guide, goTo, pass } = start();
  goTo(2);
  pass(300);
  goTo(3);
  expect(guide.scene()).toMatchObject({ t: -1.5, area: 1, hasResult: true });
});

it("lets t be moved while a step builds up, and finishes it", () => {
  const { guide, goTo, setT, pass } = start();
  goTo(3);
  pass(600);
  setT(1.2);
  pass(700);
  expect(guide.scene().t).toBe(1.2);
  expect(guide.t()).toBe(1.2);
});

describe("another example, and opening the page again,", () => {
  it.each(["show", "open"] as const)("builds up the step again but for the last: %s", (what) => {
    const { guide, goTo, show, open, pass } = start();
    const act = what === "show" ? () => show(gauss) : open;
    act();
    expect(guide.scene().turn).toBe(1);
    pass(5000);
    goTo(3);
    pass(5000);
    act();
    expect(guide.scene().t).toBe(0.4);
  });
});

it("keeps t for another example as long as that shows it", () => {
  const { guide, setT, show } = start();
  setT(1.9);
  show(gauss);
  expect(guide.t()).toBe(1.9);
  setT(2.3);
  show(EXAMPLES[0]);
  expect(guide.t()).toBe(0.4);
});

it("shows every step finished with less motion", () => {
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  expect(motion.wantsLessMotion()).toBe(true);
  const { guide, goTo } = start();
  goTo(3);
  expect(guide.scene().t).toBe(0.4);
  expect(frames.areWaited()).toBe(false);
});
