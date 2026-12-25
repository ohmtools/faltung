// ohmtools/design: solid/src/components/ohmtools/shell-picture.tsx (copied by `ohmtools-design add`, do not edit)
import type { JSX } from "@solidjs/web";
import { ShellFrame } from "./shell-frame";
import { type View, ViewTabs } from "./views";

/**
 * What an app shows first whatever is open in it, for the `<body>` of `Document.tsx`: Solid draws it into
 * `index.html`, where it stands until `AppShell` does. No part of it may need the browser.
 */
export function ShellPicture(props: {
  brand: JSX.Element;
  actions?: JSX.Element;
  /** The first one is picked. */
  views: [View, ...View[]];
  /** What the first view has in `ViewControls` */
  controls?: JSX.Element;
  children?: JSX.Element;
}) {
  return (
    <div data-shell-picture="" aria-hidden="true" inert class="fixed inset-0">
      <ShellFrame
        brand={props.brand}
        actions={props.actions}
        oneRow
        hasDivider
        views={
          <>
            <ViewTabs label="" views={props.views} value={props.views[0].value} />
            {props.controls}
          </>
        }
      >
        {props.children}
      </ShellFrame>
    </div>
  );
}

/** A text of the picture: the style sheet shows the one in the language of `<html lang>`. */
export const PictureText = (props: { de: string; en: string }) => (
  <>
    <span class="truncate in-[html:not([lang=de])]:hidden">{props.de}</span>
    <span class="truncate in-[html[lang=de]]:hidden">{props.en}</span>
  </>
);
