import { createRAF } from "@solid-primitives/raf";
import { type Accessor, createEffect, createMemo, createSignal } from "solid-js";

import type { Range } from "~/lib/convolution";
import { DURATION_IN, ease, wantsLessMotion } from "~/lib/ohmtools/motion";

const isSame = (a?: Range, b?: Range) => a?.[0] === b?.[0] && a?.[1] === b?.[1];

/** The scale on its way to `target`; there at once at first and with less motion */
export function createGlide(target: Accessor<Range>): Accessor<Range> {
  const [shown, setShown] = createSignal<Range>();
  let now: Range | undefined;
  let glide: { from: Range; to: Range; began?: number };
  const [, start, stop] = createRAF((time) => {
    const { from, to } = glide;
    glide.began ??= time;
    const share = (time - glide.began) / DURATION_IN;
    const between = (end: 0 | 1) => from[end] + ease(share) * (to[end] - from[end]);
    now = share < 1 ? [between(0), between(1)] : to;
    setShown(now);
    if (share >= 1) stop();
  });
  createEffect(target, (to, before) => {
    if (isSame(to, before)) return;
    if (now && !wantsLessMotion()) {
      glide = { from: now, to };
      start();
    } else {
      stop();
      now = to;
      setShown(to);
    }
  });
  return createMemo(() => shown() ?? target(), { equals: isSame });
}
