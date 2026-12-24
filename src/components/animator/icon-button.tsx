import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";
import { Button, type ButtonProps } from "~/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";

/** A button that is only an icon. Its tooltip can name the key that does the same. */
export function IconButton(
  props: Omit<ButtonProps, "children" | "aria-label" | "size" | "style"> & {
    name: string;
    tip?: string;
    children: JSX.Element;
  },
) {
  const button = omit(props, "name", "tip", "variant", "children");
  return (
    <Tooltip>
      <TooltipTrigger
        {...button}
        aria-label={props.name}
        render={(part) => <Button {...part} variant={props.variant} size="icon" />}
      >
        {props.children}
      </TooltipTrigger>
      <TooltipContent>{props.tip ?? props.name}</TooltipContent>
    </Tooltip>
  );
}
