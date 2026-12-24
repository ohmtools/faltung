// ohmtools/design: solid/src/components/ohmtools/popup-frame.tsx (copied by `ohmtools-design add`, do not edit)
import type { JSX } from "@solidjs/web";
import { onSettled, Show } from "solid-js";
import { cn } from "~/lib/utils";
import type { PopupState } from "./popup-root";

/** What a phone's drawer is pulled by. `hidden`: nothing but its buttons leaves it. */
export const DrawerHandle = (props: { hidden?: boolean }) => (
  <div aria-hidden="true" class="flex h-3 shrink-0 items-end justify-center compact:hidden">
    <Show when={!props.hidden}>
      <div class="h-1.5 w-25 rounded-full bg-muted" />
    </Show>
  </div>
);

/**
 * The inside of every popup: a drawer's handle and the one part that scrolls, which carries the app's
 * classes. `list`: its entries have the focus, not it.
 */
export function PopupFrame(props: {
  popup: PopupState;
  list?: boolean;
  class?: string | undefined;
  children: JSX.Element;
}) {
  onSettled(() => props.popup.attach());
  return (
    <>
      <Show when={!props.popup.page()}>
        <DrawerHandle hidden={!props.popup.leavable()} />
      </Show>
      <div
        data-popup-scroller=""
        tabindex={props.list ? undefined : -1}
        class={cn("narrow:p-4 narrow:pb-[max(1rem,env(safe-area-inset-bottom))]", props.class)}
      >
        {props.children}
      </div>
    </>
  );
}

/** The heading of a menu's or a list's drawer, whose element has its name already */
export const DrawerTitle = (props: { hidden?: boolean | undefined; children: string }) => (
  <Show when={!props.hidden}>
    <div aria-hidden="true" class="text-base font-semibold wrap-anywhere compact:hidden">
      {props.children}
    </div>
  </Show>
);

/** The scrolling part of a menu or a list */
export const LIST = "flex flex-col gap-2 compact:gap-0 compact:p-1";
