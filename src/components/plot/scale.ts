import {
  type Accessor,
  createEffect,
  createMemo,
  createSignal,
} from "solid-js";

import type { Range } from "~/lib/convolution";
import { DURATION_IN, wantsLessMotion } from "~/lib/ohmtools/motion";
import { createGlide } from "~/state/glide";

const isSame = (a?: Range, b?: Range) => a?.[0] === b?.[0] && a?.[1] === b?.[1];

/** What an axis shows on its way to `target`; there at once at first and with less motion */
export function createGlidingScale(target: Accessor<Range>): Accessor<Range> {
  const [shown, setShown] = createSignal<Range>();
  let now: Range | undefined;
  let way: { from: Range; to: Range };
  const glide = createGlide((progress) => {
    const { from, to } = way;
    const at = (end: 0 | 1) => from[end] + progress * (to[end] - from[end]);
    now = progress === 1 ? to : [at(0), at(1)];
    setShown(now);
  });
  createEffect(target, (to, before) => {
    if (isSame(to, before)) return;
    way = { from: now ?? to, to };
    glide.start(!now || wantsLessMotion() ? 0 : DURATION_IN);
  });
  return createMemo(() => shown() ?? target(), { equals: isSame });
}
