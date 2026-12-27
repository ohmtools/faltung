// ohmtools/design: solid/src/components/ohmtools/page-editor.tsx (copied by `ohmtools-design add`, do not edit)
import type { JSX } from "@solidjs/web";
import { Pencil, X } from "@lucide/solid";
import {
  createEffect,
  createMemo,
  createSignal,
  Loading,
  onSettled,
  Show,
  untrack,
  useContext,
} from "solid-js";
import { Button } from "~/components/ui/button";
import { controlsIn } from "~/lib/ohmtools/controls";
import { focusQuietly, takesFocusBack } from "~/lib/ohmtools/last-used";
import { late } from "~/lib/ohmtools/late";
import { createUnprinted } from "~/lib/ohmtools/printing";
import { createStep } from "~/lib/ohmtools/steps";
import { swipeAway } from "~/lib/ohmtools/swipe";
import { WordsContext } from "~/lib/ohmtools/words-context";
import { DrawerHandle, watchPlace } from "./popup-frame";
import { createTrigger } from "./popup-trigger";
import { createEditor } from "./shell-context";

const parts = late(() => import("./page-editor-sheet"));

function focusInSight(one: HTMLElement) {
  focusQuietly(one);
  one.scrollIntoView({ block: "nearest" });
}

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
  const kept = createUnprinted(() => props.fits ?? step() === "wide");
  const fits = createMemo(() => kept().value);
  let summary: HTMLDivElement | undefined;
  let surface!: HTMLDivElement;
  let closeButton: HTMLButtonElement | undefined;
  const [isThere, setThere] = createSignal(true, { ownedWrite: true });
  // What is closed by the content coming to fit is not opened by its not fitting any more.
  const closed = createMemo(() =>
    fits() || !isThere()
      ? undefined
      : untrack(() => createTrigger({}, "dialog")),
  );
  const sheet = createMemo(() => {
    const [state, createSheet] = [closed()?.late, parts()?.createSheet];
    return (
      state &&
      createSheet &&
      untrack(() => createSheet(state, () => closeButton))
    );
  });
  const isBuilt = createMemo<boolean>(
    (before) => before || fits() || sheet() !== undefined,
  );
  const isOpen = createMemo(() => sheet()?.isOpen() ?? false);
  createEditor(isOpen);
  watchPlace({
    isOpen,
    place: () => surface,
    onChange: setThere,
  });

  // Read before the change reaches the document: what has the focus may go with it.
  const focusedHere = () => {
    const focused = document.activeElement;
    return surface?.contains(focused) ? focused : undefined;
  };
  createEffect(
    () => ({ fits: fits(), focused: focusedHere() }),
    (now) => {
      const { fits, focused } = now;
      if (!fits) {
        const edit = summary?.querySelector<HTMLElement>(":scope > button");
        if (focused && edit) focusInSight(edit);
        return;
      }
      // UI SDK writes both past its attributes.
      surface.removeAttribute("popover");
      surface.removeAttribute("hidden");
      if (!focused) return;
      if (focused.isConnected) focused.scrollIntoView({ block: "nearest" });
      else {
        const first = controlsIn(surface).find(takesFocusBack);
        if (first) focusInSight(first);
      }
    },
  );
  onSettled(() =>
    swipeAway(surface, {
      may: () => sheet()?.isDrawer() ?? false,
      leave: () => sheet()?.leave() ?? false,
    }),
  );

  return (
    <>
      <Show when={closed()}>
        {(closed) => (
          <div ref={summary} class="flex items-center justify-between gap-3">
            <div class="min-w-0">{props.summary}</div>
            <Button
              {...closed().trigger}
              variant="outline"
              class="narrow:h-10 pointer-coarse:h-10"
            >
              <Pencil />
              {words().edit}
            </Button>
          </div>
        )}
      </Show>
      <div
        ref={surface}
        hidden={!isBuilt()}
        {...sheet()?.content}
        class={fits() ? "contents" : undefined}
      >
        <Show when={sheet()}>
          {(sheet) => (
            <>
              <DrawerHandle />
              <header class="flex shrink-0 items-center gap-2 px-4 pt-4 compact:h-14 compact:px-6 compact:pt-0">
                <h2
                  {...sheet().title}
                  class="min-w-0 flex-1 truncate text-base font-semibold"
                >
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
              : "flex flex-1 flex-col gap-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] compact:-mt-2 compact:px-6 compact:pt-2 compact:pb-[max(1.5rem,env(safe-area-inset-bottom))]"
          }
        >
          <Show when={isBuilt()}>
            <Loading>{props.children}</Loading>
          </Show>
        </div>
      </div>
    </>
  );
}
