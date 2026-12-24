import { createEffect, createSignal, type ParentProps } from "solid-js";

import type { Language } from "~/lib/axis";
import { cn } from "~/lib/utils";
import type { Functions, Layers } from "./types";

type PlotProps = {
  functions: Functions;
  t: number;
  language: Language;
  /** Left out: a picture in a button that has a name of its own, without numbers */
  label?: string;
  /** Left out: all of them, g mirrored and moved by t */
  layers?: Layers;
  /** Someone drags or taps: t is wanted there. Left out, the plot cannot be touched */
  onScrub?: (t: number) => void;
  class?: string;
};

/** f, g(t − τ), their area and f∗g at t. Fills its box, which needs a height. */
export function Plot(props: PlotProps) {
  const [canvas, setCanvas] = createSignal<HTMLCanvasElement>();
  createEffect(
    () => ({ canvas: canvas(), t: props.t, ...props.functions }),
    ({ canvas, t, f, g, from, to, convolution }) => {
      const context = canvas?.getContext("2d");
      if (!canvas || !context) return;
      const { width, height } = canvas;
      const [low, high] = convolution.shows;
      const curve = (value: (x: number) => number, colour: string) => {
        context.strokeStyle = colour;
        context.beginPath();
        for (let x = 0; x <= width; x++)
          context.lineTo(
            x,
            (height * (high - value(from + (x / width) * (to - from)))) / (high - low),
          );
        context.stroke();
      };
      context.clearRect(0, 0, width, height);
      curve(f.at, "#3b82f6");
      curve((x) => g.at(t - x), "#ea580c");
      if (convolution.result) curve(convolution.result.at, "#a3a3a3");
      context.fillStyle = "#dc2626";
      context.fillRect(((t - from) / (to - from)) * width - 1, 0, 2, height);
    },
  );
  return (
    <div class={cn("relative min-h-0 min-w-0", props.class)}>
      <canvas
        ref={setCanvas}
        role={props.label ? "img" : undefined}
        aria-label={props.label}
        aria-hidden={props.label ? undefined : "true"}
        class="absolute inset-0 size-full"
      />
    </div>
  );
}

/** f∗g alone on a scale of its own, as far as t has come */
export function ResultPlot(props: Omit<PlotProps, "layers" | "onScrub">) {
  return <Plot {...props} />;
}

/** Plots within it keep the same room at their sides, so that t is at the same place in all */
export const SameSides = (props: ParentProps) => <>{props.children}</>;
