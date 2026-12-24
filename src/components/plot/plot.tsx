import {
  type Accessor,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
  type ParentProps,
  useContext,
} from "solid-js";

import type { Language } from "~/lib/axis";
import type { Range } from "~/lib/convolution";
import { cn } from "~/lib/utils";
import { axesOf, sidesOf, type Wanted } from "./axes";
import { Canvas } from "./canvas";
import { curvesOf, drawPlot, drawResultPlot, resultCurveOf } from "./draw";
import { createGlide } from "./glide";
import { createPaper, widthOf } from "./paper";
import { dragHandlers } from "./pointer";
import type { Functions, Layers } from "./types";
import { type Sides, timeAt, viewOf } from "./view";

const SidesContext = createContext<(own: Accessor<Sides>) => Accessor<Sides>>((own) => own);

const isSame = (a: Sides, b: Sides) => a.left === b.left && a.right === b.right;
const NO_SIDES: Sides = { left: 0, right: 0 };

/** The room at the sides of a plot that needs `own`, or more if one beside it does */
const useSides = (own: Accessor<Sides>) => useContext(SidesContext)(own);

/** Plots within it keep the same room at their sides, so that t is at the same place in all */
export function SameSides(props: ParentProps) {
  const [all, setAll] = createSignal<Accessor<Sides>[]>([], { ownedWrite: true });
  const widest = createMemo(
    () =>
      all()
        .map((sides) => sides())
        .reduce(
          (a, b) => ({ left: Math.max(a.left, b.left), right: Math.max(a.right, b.right) }),
          NO_SIDES,
        ),
    { equals: isSame },
  );
  const join = (own: Accessor<Sides>) => {
    setAll((others) => [...others, own]);
    onCleanup(() => setAll((others) => others.filter((other) => other !== own)));
    return widest;
  };
  return <SidesContext value={join}>{props.children}</SidesContext>;
}

type PictureProps = {
  functions: Functions;
  t: number;
  language: Language;
  label?: string;
  class?: string;
};

const [ABOVE, BELOW] = [8, 24];

/** The canvas of a plot, what stands on it whatever t is, and where it stands */
function createGround(
  props: PictureProps,
  scale: () => { shows: Range } & Pick<Wanted, "left" | "right">,
) {
  const [canvas, setCanvas] = createSignal<HTMLCanvasElement>();
  const paper = createPaper(canvas);
  const axes = createMemo(() => {
    const on = paper();
    if (!on) return undefined;
    return axesOf({ range: props.functions, ...scale() }, on, props.language, (text) =>
      widthOf(on, text),
    );
  });
  const own = createMemo(
    () => {
      const [on, numbers] = [paper(), axes()];
      return on && numbers && props.label
        ? sidesOf(numbers, (text) => widthOf(on, text))
        : NO_SIDES;
    },
    { equals: isSame },
  );
  const sides = useSides(own);
  const shown = createGlide(() => scale().shows);
  const ground = createMemo(() => {
    const [on, numbers] = [paper(), axes()];
    if (!on || !numbers) return undefined;
    const margins = props.label ? { top: ABOVE, bottom: BELOW } : { top: 2, bottom: 2 };
    const view = viewOf(on, { ...sides(), ...margins }, props.functions, shown());
    return { paper: on, view, axes: numbers, result: resultCurveOf(view, props.functions) };
  });
  return { ground, setCanvas };
}

type PlotProps = PictureProps & {
  /** Left out: all of them, g mirrored and moved by t */
  layers?: Layers;
  /** Dragged or tapped: t is wanted there. Left out, the plot cannot be touched */
  onScrub?: (t: number) => void;
};

const everything = (t: number): Layers => ({
  turn: -1,
  shift: t,
  hasOriginal: false,
  hasLineOfT: true,
  area: 1,
  hasResult: true,
});

/** f, g(t − τ), their area and f∗g at t. Fills its box, which needs a height. Without a label it is a preview without numbers. */
export function Plot(props: PlotProps) {
  const { ground, setCanvas } = createGround(props, () => {
    const { shows, result } = props.functions.convolution;
    return { shows, left: "amplitudes", right: result?.isInT ? "inT" : undefined };
  });
  const curves = createMemo(() => {
    const on = ground();
    return on && curvesOf(on.paper, on.view, props.functions);
  });
  createEffect(
    () => ({
      ground: ground(),
      curves: curves(),
      functions: props.functions,
      t: props.t,
      layers: props.layers ?? everything(props.t),
      isPreview: !props.label,
    }),
    ({ ground, curves, functions, t, layers, isPreview }) => {
      if (ground && curves) drawPlot({ ...ground, curves }, functions, t, layers, isPreview);
    },
  );

  const scrub = (x: number) => {
    const on = ground();
    if (on) props.onScrub?.(timeAt(on.view, x));
  };
  const drag = dragHandlers({ onPress: scrub, onDrag: scrub, letsFingersScroll: true });
  return (
    <div class={cn("relative min-h-0 min-w-0", props.class)}>
      <Canvas
        ref={setCanvas}
        label={props.label}
        data-slot="plot"
        class={
          props.onScrub && "cursor-ew-resize touch-pan-y select-none [-webkit-touch-callout:none]"
        }
        {...drag}
      />
    </div>
  );
}

/** f∗g alone on a scale of its own, as far as t has come */
export function ResultPlot(props: PictureProps) {
  const { ground, setCanvas } = createGround(props, () => {
    const { result, shows } = props.functions.convolution;
    return result
      ? { shows: result.shows, left: result.isInT ? "inT" : "amplitudes" }
      : { shows, left: "amplitudes" };
  });
  createEffect(
    () => ({ ground: ground(), t: props.t }),
    ({ ground, t }) => {
      if (ground) drawResultPlot(ground, t);
    },
  );
  return (
    <div class={cn("relative min-h-0 min-w-0", props.class)}>
      <Canvas ref={setCanvas} label={props.label} />
    </div>
  );
}
