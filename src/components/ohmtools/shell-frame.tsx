// ohmtools/design: solid/src/components/ohmtools/shell-frame.tsx (copied by `ohmtools-design add`, do not edit)
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { BOTTOM_BAR } from "~/lib/ohmtools/bottom-bar";

type Place = "root" | "brand" | "views" | "viewsScroller" | "actions" | "main" | "aside";

/** What the eye sees of the shell: for `AppShell`, and for `ShellPicture` before there is one */
export function ShellFrame(props: {
  title?: string;
  brand: JSX.Element;
  views?: JSX.Element;
  actions?: JSX.Element;
  children?: JSX.Element;
  /** What lies over all that */
  over?: JSX.Element;
  /** Brand, views and actions beside each other, from compact on */
  oneRow: boolean;
  hasDivider: boolean;
  covered?: boolean;
  places?: Record<Place, (element: HTMLElement) => void>;
}) {
  return (
    <div
      ref={props.places?.root}
      class={[
        "relative isolate grid h-dvh pt-(--safe-top) text-sm [--safe-top:env(safe-area-inset-top,0px)] [grid-template:'brand_actions'_auto_'content_content'_minmax(0,1fr)_'views_views'_auto_/_minmax(0,1fr)_max-content]",
        props.oneRow
          ? "compact:[grid-template:'brand_views_actions'_auto_'content_content_content'_minmax(0,1fr)_/_max-content_minmax(0,1fr)_max-content]"
          : "compact:[grid-template:'brand_._actions'_auto_'views_views_views'_auto_'content_content_content'_minmax(0,1fr)_/_max-content_minmax(0,1fr)_max-content]",
        "supports-[-webkit-touch-callout:none]:[@media(display-mode:standalone)]:[@media(height>=600px),(orientation:portrait)]:[--safe-top:calc(env(safe-area-inset-top,0px)+2px)]",
      ]}
    >
      <header class="contents" inert={props.covered}>
        <Show when={props.title}>{(title) => <h1 class="sr-only">{title()}</h1>}</Show>
        <div
          ref={props.places?.brand}
          class="isolate flex h-14 min-w-0 items-center gap-2 pr-4 pl-[max(1rem,env(safe-area-inset-left))] [grid-area:brand] short:h-12 compact:pr-0 compact:pl-[max(1.5rem,env(safe-area-inset-left))]"
        >
          {props.brand}
        </div>
        <div
          class={[
            BOTTOM_BAR,
            "isolate flex min-w-0 items-center [grid-area:views]",
            "narrow:border-t narrow:pt-4 narrow:pr-[max(1rem,env(safe-area-inset-right))] narrow:pb-[max(1rem,env(safe-area-inset-bottom))] narrow:pl-[max(1rem,env(safe-area-inset-left))] narrow:has-[>*>:empty]:hidden",
            props.oneRow
              ? "compact:pr-4"
              : "compact:h-12 compact:pr-[max(1.5rem,env(safe-area-inset-right))] compact:pb-2 compact:pl-[max(1.5rem,env(safe-area-inset-left))]",
          ]}
        >
          <Show when={props.oneRow && props.hasDivider}>
            <div class="mx-4 hidden h-6 w-px shrink-0 bg-border compact:block" />
          </Show>
          <div
            ref={props.places?.viewsScroller}
            class="flex min-w-0 flex-1 items-center self-stretch compact:-mx-1 compact:overflow-x-auto compact:px-1 compact:[scrollbar-width:none]"
          >
            <div
              ref={props.places?.views}
              class="flex w-full flex-col gap-3 compact:w-max compact:shrink-0 compact:flex-row compact:items-center compact:gap-4"
            >
              {props.views}
            </div>
          </div>
        </div>
        <div
          ref={props.places?.actions}
          class="isolate flex items-center gap-2 pr-[max(0.5rem,env(safe-area-inset-right)-0.5rem)] [grid-area:actions] compact:pr-[max(1rem,env(safe-area-inset-right)-0.5rem)]"
        >
          {props.actions}
        </div>
      </header>
      <div class="flex min-h-0 border-t [grid-area:content]">
        <div class="flex min-w-0 flex-1 overflow-clip">
          <main
            ref={props.places?.main}
            inert={props.covered}
            class="relative isolate flex min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto"
          >
            {props.children}
          </main>
        </div>
        <div
          ref={props.places?.aside}
          data-vt="panel"
          class="flex max-w-1/2 shrink-0 empty:hidden"
        />
      </div>
      {props.over}
    </div>
  );
}
