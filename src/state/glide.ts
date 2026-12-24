import { createRAF } from "@solid-primitives/raf";

import { ease as easeOfTheDesign } from "~/lib/ohmtools/motion";

export type Glide = {
  /** Calls `move` with the progress from 0 to 1 for each frame of `ms`, and at once with 1 if that is 0 */
  start: (ms: number, ease?: (x: number) => number) => void;
  stop: () => void;
};

export function createGlide(move: (progress: number) => void): Glide {
  let current = { began: 0, ms: 0, ease: easeOfTheDesign };
  const [, start, stop] = createRAF((now) => {
    const { began, ms, ease } = current;
    // The first frame's time can be earlier than the call.
    const passed = Math.max(0, now - began) / ms;
    if (passed >= 1) stop();
    move(passed >= 1 ? 1 : ease(passed));
  });
  return {
    start: (ms, ease = easeOfTheDesign) => {
      if (ms <= 0) {
        stop();
        return move(1);
      }
      current = { began: performance.now(), ms, ease };
      start();
    },
    stop,
  };
}
