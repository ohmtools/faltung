import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";
import { Button, type ButtonProps } from "~/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";

/** A button that is only an icon. Its tooltip can name the key that does the same. */
export function IconButton(
  props: Omit<ButtonProps, "children" | "aria-label" | "size"> & {
    name: string;
    tip?: string;
    children: JSX.Element;
  },
) {
  const button = omit(props, "name", "tip", "children");
  return (
    <Tooltip>
      <TooltipTrigger
        render={(trigger) => (
          <Button {...button} {...trigger} size="icon" aria-label={props.name}>
            {props.children}
          </Button>
        )}
      />
      <TooltipContent>{props.tip ?? props.name}</TooltipContent>
    </Tooltip>
  );
}
