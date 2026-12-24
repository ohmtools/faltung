import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/utils";

type CanvasProps = Omit<ComponentProps<"canvas">, "class" | "aria-label"> & {
  /** Left out: screen readers pass over it, as something around it says all */
  label?: string | undefined;
  class?: string | undefined;
};

/** What a paper (`createPaper`) draws on: lies over the box around it, in the type of its numbers */
export function Canvas(props: CanvasProps) {
  const rest = omit(props, "label", "class");
  return (
    <canvas
      {...rest}
      role={props.label ? "img" : undefined}
      aria-label={props.label}
      aria-hidden={props.label ? undefined : "true"}
      class={cn("absolute top-0 left-0 font-mono text-xs", props.class)}
    />
  );
}
