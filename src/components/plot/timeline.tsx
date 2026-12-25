import { createEffect, createMemo, createSignal } from "solid-js";

import { cn } from "~/lib/utils";
import { Canvas } from "./canvas";
import { drawTimeline, resultCurveOf } from "./draw";
import { createPaper } from "./paper";
import { dragHandlers } from "./pointer";
import type { Functions } from "./types";
import { timeAt, viewOf } from "./view";

type TimelineProps = {
  functions: Functions;
  t: number;
  label: string;
  /** t as it is spoken: "t = 0,400 T" */
  valueText: string;
  /** Dragged or stepped by a key: t is wanted there at once */
  onScrub: (t: number) => void;
  /** A press, Home or End: t is wanted there, gliding */
  onGlide: (t: number) => void;
  class?: string;
};

const MARGINS = { left: 0, right: 0, top: 3, bottom: 3 };
const NOTHING = [0, 1] satisfies [number, number];

/** In hundredths of the range, five times as many with Shift */
const STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  PageUp: 5,
  PageDown: -5,
};

/** The slider of t with the curve of f∗g in it, 44px high */
export function Timeline(props: TimelineProps) {
  const [canvas, setCanvas] = createSignal<HTMLCanvasElement>();
  const paper = createPaper(canvas);
  const ground = createMemo(() => {
    const on = paper();
    if (!on) return undefined;
    const { result } = props.functions.convolution;
    const view = viewOf(on, MARGINS, props.functions, result?.shows ?? NOTHING);
    return { paper: on, view, result: resultCurveOf(view, props.functions) };
  });
  createEffect(
    () => ({ ground: ground(), t: props.t }),
    ({ ground, t }) => {
      if (ground) drawTimeline(ground.paper, ground.view, ground.result, t);
    },
  );

  const wish = (how: "onGlide" | "onScrub", x: number) => {
    const on = ground();
    if (on) props[how](timeAt(on.view, x));
  };
  const drag = dragHandlers({
    onPress: (x) => wish("onGlide", x),
    onDrag: (x) => wish("onScrub", x),
    letsFingersScroll: false,
  });
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const { from, to } = props.functions;
    const step = STEPS[event.key];
    if (event.key === "Home") props.onGlide(from);
    else if (event.key === "End") props.onGlide(to);
    else if (step) {
      const t = props.t + (step * (event.shiftKey ? 5 : 1) * (to - from)) / 100;
      props.onScrub(Math.min(to, Math.max(from, t)));
    } else return;
    event.preventDefault();
  };

  return (
    <div
      class={cn(
        "relative h-11 min-w-0 overflow-hidden rounded-md border border-input ring-ring/50 has-focus-visible:border-ring has-focus-visible:ring-3",
        props.class,
      )}
    >
      <Canvas ref={setCanvas} />
      <input
        type="range"
        min={props.functions.from}
        max={props.functions.to}
        step="any"
        value={props.t}
        aria-label={props.label}
        aria-valuetext={props.valueText}
        // Contained, or each step of its thumb would lay out the whole page
        class="absolute inset-0 size-full cursor-ew-resize touch-none opacity-0 contain-strict [-webkit-touch-callout:none]"
        // Its own way of following the pointer knows neither gliding nor, on an iPhone, a press beside the thumb.
        onMouseDown={(event) => {
          event.preventDefault();
          event.currentTarget.focus({
            focusVisible: false,
            preventScroll: true,
          });
        }}
        onKeyDown={onKeyDown}
        // How a screen reader moves it
        onInput={(event) => props.onScrub(event.currentTarget.valueAsNumber)}
        onPointerDown={drag.onPointerDown}
        onPointerMove={drag.onPointerMove}
        onPointerUp={drag.onPointerUp}
        onPointerCancel={drag.onPointerCancel}
      />
    </div>
  );
}
