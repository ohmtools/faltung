// ohmtools/design: solid/src/components/ohmtools/page-editor.tsx (copied by `ohmtools-design add`, do not edit)
import type { JSX } from "@solidjs/web";
import { Pencil, X } from "@lucide/solid";
import { dialog } from "@ui-sdk/core/dialog";
import { usePrimitive } from "@ui-sdk/solid/primitive";
import {
  createEffect,
  createMemo,
  createSignal,
  Loading,
  omit,
  onSettled,
  Show,
  untrack,
  useContext,
} from "solid-js";
import { Button } from "~/components/ui/button";
import { createStep } from "~/lib/ohmtools/steps";
import { swipeAway } from "~/lib/ohmtools/swipe";
import { WordsContext } from "~/lib/ohmtools/words-context";
import { DrawerHandle, watchPlace } from "./popup-frame";
import { createPopup } from "./popup-root";

/**
 * Something to edit in a page. Where it does not fit, a summary stands in its place with a button that
 * shows it as a drawer or, from compact on, as a sheet from the right. It takes effect at once.
 */
export function PageEditor(props: {
  /** The name of the drawer and the sheet */
  title: string;
  summary: JSX.Element;
  /** Default: only on wide screens */
  fits?: boolean;
  children: JSX.Element;
}) {
  const words = useContext(WordsContext);
  const step = createStep();
  const fits = createMemo(() => props.fits ?? step() === "wide");
  let surface!: HTMLDivElement;
  let closeButton: HTMLButtonElement | undefined;
  const [isThere, setThere] = createSignal(true, { ownedWrite: true });
  // What is closed by the content coming to fit is not opened by its not fitting any more.
  const sheet = createMemo(() =>
    fits() || !isThere() ? undefined : untrack(() => createSheet(() => closeButton)),
  );
  watchPlace({
    isOpen: () => sheet()?.isOpen() ?? false,
    place: () => surface,
    onChange: setThere,
  });

  createEffect(fits, (fits) => {
    if (!fits) return;
    // UI SDK writes both past its attributes.
    surface.removeAttribute("popover");
    surface.removeAttribute("hidden");
    const focused = document.activeElement;
    if (surface.contains(focused)) focused?.scrollIntoView({ block: "nearest" });
  });
  onSettled(() =>
    swipeAway(surface, {
      may: () => sheet()?.isDrawer() ?? false,
      leave: () => sheet()?.leave() ?? false,
    }),
  );

  return (
    <>
      <Show when={sheet()}>
        {(sheet) => (
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0">{props.summary}</div>
            <Button {...sheet().trigger} variant="outline" class="narrow:h-10">
              <Pencil />
              {words().edit}
            </Button>
          </div>
        )}
      </Show>
      <div ref={surface} {...sheet()?.content} class={fits() ? "contents" : undefined}>
        <Show when={sheet()}>
          {(sheet) => (
            <>
              <DrawerHandle />
              <header class="flex shrink-0 items-center gap-2 px-4 pt-4 compact:h-14 compact:px-6 compact:pt-0">
                <h2 {...sheet().title} class="min-w-0 flex-1 truncate text-base font-semibold">
                  {props.title}
                </h2>
                <Button
                  ref={closeButton}
                  variant="ghost"
                  size="icon"
                  aria-label={words().close}
                  class="-mr-2 narrow:hidden"
                  onClick={(event) => sheet().leave(event)}
                >
                  <X />
                </Button>
              </header>
            </>
          )}
        </Show>
        <div
          data-popup-scroller={fits() ? undefined : ""}
          tabindex={fits() ? undefined : -1}
          class={
            fits()
              ? "contents"
              : "flex flex-1 flex-col gap-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] compact:px-6 compact:pt-0 compact:pb-[max(1.5rem,env(safe-area-inset-bottom))]"
          }
        >
          <Loading>{props.children}</Loading>
        </div>
      </div>
    </>
  );
}

/** The drawer or the sheet for as long as the content does not fit: attributes for elements that stay */
function createSheet(closeButton: () => HTMLElement | undefined) {
  const [isOpen, setOpen] = createSignal(false);
  const popup = createPopup({ place: "side", open: isOpen, onOpenChange: setOpen });
  const root = usePrimitive(dialog, () => ({
    open: isOpen(),
    onOpenChange: popup.root.onOpenChange,
  }));
  return {
    trigger: root.slot("trigger", undefined, {
      get "aria-expanded"() {
        return isOpen() ? "true" : "false";
      },
    }),
    leave: popup.leave,
    isOpen,
    isDrawer: () => isOpen() && popup.narrow(),
    content: root.slot(
      "content",
      () => ({
        keepMounted: true,
        initialFocus: () => popup.firstFocus({ preferred: closeButton }),
        finalFocus: popup.content.finalFocus,
      }),
      omit(popup.content, "finalFocus"),
    ),
    title: root.slot("title"),
  };
}
