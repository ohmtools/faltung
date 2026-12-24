// ohmtools/design: solid/src/components/ohmtools/popup-popover.tsx (copied by `ohmtools-design add`, do not edit)
import type { JSX } from "@solidjs/web";
import { sourceOf } from "@ui-sdk/core";
import { createSignal, Loading, Show } from "solid-js";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "~/components/ui/popover";
import { cn } from "~/lib/utils";
import { PopupFrame, PopupPlace } from "./popup-frame";
import { createOpenState, createPopup, type OpenState, type PopupTrigger } from "./popup-root";

type Point = { x: number; y: number; width?: number; height?: number };

type PopupPopoverProps = {
  /** The name, which a phone's drawer also shows */
  title: string;
  /** The drawer does not show the title. */
  titleHidden?: boolean;
  /** Default "center" */
  align?: "start" | "center" | "end";
  /** Where there is room; default "bottom" */
  side?: "top" | "right" | "bottom" | "left";
  class?: string;
  children: JSX.Element;
} & (
  | (OpenState & { trigger: PopupTrigger; anchor?: never })
  | (Required<OpenState> & {
      /**
       * It hangs beside this instead of at a trigger, and leaves the focus where it is when a pointer
       * opened it.
       */
      anchor: Element | Point | undefined;
      trigger?: never;
    })
);

/** Settings that count at once, or something to read. What is beside it stays usable, but on phones. */
export function PopupPopover(props: PopupPopoverProps) {
  const [trigger, setTrigger] = createSignal<HTMLElement>();
  const popup = createPopup({
    place: "anchored",
    ...createOpenState(props),
    anchor: () => (props.anchor instanceof Element ? props.anchor : trigger()),
  });
  const staysOutside = () => !props.trigger && !popup.narrow() && sourceOf() !== "keyboard";
  return (
    <Popover {...popup.root} modal={popup.narrow()}>
      <Show when={props.trigger}>
        {(render) => <PopoverTrigger ref={setTrigger} render={render()} />}
      </Show>
      <PopupPlace popup={popup}>
        <PopoverContent
          {...popup.content}
          anchor={props.anchor}
          align={props.align ?? "center"}
          side={props.side ?? "bottom"}
          sideOffset={props.trigger ? 4 : 8}
          initialFocus={staysOutside() ? "none" : () => popup.firstFocus()}
        >
          <PopupFrame popup={popup} class={cn("flex flex-col gap-4 p-4 compact:w-72", props.class)}>
            <PopoverTitle class={props.titleHidden ? "sr-only" : ""}>{props.title}</PopoverTitle>
            <Loading>{props.children}</Loading>
          </PopupFrame>
        </PopoverContent>
      </PopupPlace>
    </Popover>
  );
}
