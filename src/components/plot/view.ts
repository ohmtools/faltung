import type { Range } from "~/lib/convolution";

export type Sides = { left: number; right: number };

/** Where times and values stand on the paper */
export type View = Sides & {
  top: number;
  bottom: number;
  from: number;
  to: number;
  x: (t: number) => number;
  y: (value: number) => number;
};

export function viewOf(
  { width, height }: { width: number; height: number },
  margins: Sides & { top: number; bottom: number },
  { from, to }: { from: number; to: number },
  [low, high]: Range,
): View {
  const [left, right] = [margins.left, width - margins.right];
  const [top, bottom] = [margins.top, height - margins.bottom];
  return {
    left,
    right,
    top,
    bottom,
    from,
    to,
    x: (t) => left + ((t - from) / (to - from)) * (right - left),
    y: (value) => bottom - ((value - low) / (high - low)) * (bottom - top),
  };
}

/** The time at x, kept within the range */
export function timeAt({ left, right, from, to }: View, x: number) {
  const share = Math.min(1, Math.max(0, (x - left) / (right - left)));
  return from + share * (to - from);
}
