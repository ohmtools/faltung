import { cn } from "~/lib/utils";
import type { Functions } from "./types";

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

/** The slider of t with the curve of f∗g in it, 44px high */
export function Timeline(props: TimelineProps) {
  return (
    <input
      type="range"
      min={props.functions.from}
      max={props.functions.to}
      step="any"
      value={props.t}
      aria-label={props.label}
      aria-valuetext={props.valueText}
      class={cn("h-11 w-full", props.class)}
      onInput={(event) => props.onScrub(event.currentTarget.valueAsNumber)}
    />
  );
}
