// ohmtools/design: solid/src/components/ohmtools/app-shell.tsx (copied by `ohmtools-design add`, do not edit)
import { createMediaQuery } from "@solid-primitives/media";
import { createResizeObserver } from "@solid-primitives/resize-observer";
import { Dynamic, type JSX } from "@solidjs/web";
import { createMemo, createSignal, For, onSettled } from "solid-js";
import { watchPresses } from "~/lib/ohmtools/double-press";
import { fitsOneRow } from "~/lib/ohmtools/header-row";
import { keepFieldsAboveKeyboard } from "~/lib/ohmtools/keyboard";
import { followFocus } from "~/lib/ohmtools/last-used";
import { late } from "~/lib/ohmtools/late";
import { createColumns } from "~/lib/ohmtools/panel-width";
import { QUERIES } from "~/lib/ohmtools/steps";
import { centeredToast, toast } from "~/lib/ohmtools/toasts";
import { type Locale, WORDS } from "~/lib/ohmtools/words";
import { WordsContext } from "~/lib/ohmtools/words-context";
import { createCovers, ShellContext } from "./shell-context";
import { ShellFrame } from "./shell-frame";

const parts = late(() => import("~/components/ui/toast"));

const TOASTERS = [
  { toaster: toast, side: "bottom", align: "end" },
  { toaster: centeredToast.top, side: "top", align: "center" },
  { toaster: centeredToast.bottom, side: "bottom", align: "center" },
] as const;

/** The frame of an app: header, views, content, panels, exactly one window high. */
export function AppShell(props: {
  /** The app's language, for what the design says itself: "Close", "Back", the calendar's days */
  locale: Locale;
  /** The app's name, the page's only `<h1>`, for screen readers */
  title: string;
  /** Logo and name at the left of the header. On phones they give way to the buttons (`truncate`). */
  brand: JSX.Element;
  /** Buttons at the right of the header, the settings last */
  actions?: JSX.Element;
  children: JSX.Element;
}) {
  const [root, setRoot] = createSignal<HTMLElement>();
  const [brand, setBrand] = createSignal<HTMLElement>();
  const [views, setViews] = createSignal<HTMLElement>();
  const [viewsScroller, setViewsScroller] = createSignal<HTMLElement>();
  const [actions, setActions] = createSignal<HTMLElement>();
  const [main, setMain] = createSignal<HTMLElement>();
  const [aside, setAside] = createSignal<HTMLElement>();
  const [covers, setCovers] = createSignal<HTMLElement>();
  const { top, createCover } = createCovers();
  const { createColumn } = createColumns();
  const covered = () => top() !== undefined;

  const [widths, setWidths] = createSignal({ header: 0, brand: 0, views: 0, actions: 0 });
  const width = (element: HTMLElement | undefined) => element?.offsetWidth ?? 0;
  createResizeObserver(
    () => [root(), brand(), views(), actions()],
    () =>
      setWidths({
        header: width(root()),
        brand: width(brand()),
        views: width(views()),
        actions: width(actions()),
      }),
  );
  const short = createMediaQuery(QUERIES.short);
  const oneRow = createMemo(() => fitsOneRow({ ...widths(), short: short() }));

  followFocus();
  onSettled(() => {
    document.querySelector("[data-shell-picture]")?.remove();
    const stop = [keepFieldsAboveKeyboard(), watchPresses()];
    return () => stop.forEach((one) => one());
  });

  return (
    <WordsContext value={() => WORDS[props.locale]}>
      <ShellContext
        value={{ views, viewsScroller, main, aside, covers, top, createCover, createColumn }}
      >
        <ShellFrame
          title={props.title}
          brand={props.brand}
          actions={props.actions}
          oneRow={oneRow()}
          hasDivider={widths().views > 0}
          covered={covered()}
          places={{
            root: setRoot,
            brand: setBrand,
            views: setViews,
            viewsScroller: setViewsScroller,
            actions: setActions,
            main: setMain,
            aside: setAside,
          }}
          over={
            <>
              <div ref={setCovers} class="contents" />
              {/* iOS blurs the top of an installed app unless a fixed box over 10px high has one colour
                there. It finds the box by a hit test. */}
              <div
                aria-hidden="true"
                class="fixed inset-x-0 top-0 hidden h-[calc(env(safe-area-inset-top)+12px)] bg-background supports-[-webkit-touch-callout:none]:[@media(display-mode:standalone)]:[@media(height>=600px),(orientation:portrait)]:block"
                style={{ "z-index": covered() && top()?.as !== "page" ? 0 : 2 ** 31 - 1 }}
              />
            </>
          }
        >
          {props.children}
        </ShellFrame>
        <For each={TOASTERS}>{(place) => <Dynamic component={parts()?.Toaster} {...place} />}</For>
      </ShellContext>
    </WordsContext>
  );
}
