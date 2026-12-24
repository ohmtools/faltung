// ohmtools/design: solid/src/lib/ohmtools/last-used.ts (copied by `ohmtools-design add`, do not edit)
import { canHaveFocus, controlAt, opensKeyboard } from "./controls";

const REMEMBERED = 8;

let used: readonly HTMLElement[] = [];
let touched = false;

function use({ target }: Event) {
  const control = controlAt(target);
  if (control) used = [control, ...used.filter((one) => one !== control)].slice(0, REMEMBERED);
}

/** `AppShell` starts it; the returned function ends it. */
export function rememberUse() {
  const stop = new AbortController();
  const how = { capture: true, signal: stop.signal };
  document.addEventListener("focusin", use, how);
  // Safari does not focus a button that is pressed.
  document.addEventListener("click", use, how);
  document.addEventListener(
    "pointerdown",
    (event) => {
      touched = event.pointerType !== "mouse";
      // Menus open on it. A finger may only begin to scroll, and they wait for its click.
      if (event.pointerType !== "touch") use(event);
    },
    how,
  );
  document.addEventListener("keydown", (event) => (touched &&= event.key !== "Tab"), how);
  return () => {
    stop.abort();
    used = [];
  };
}

/** The controls focused or pressed last, newest first */
export const lastUsed = () => used;

/** Can it be focused now, and without opening a phone's keyboard? */
export const takesFocus = (one: HTMLElement) => canHaveFocus(one) && !opensKeyboard(one);

/** Focuses without scrolling and, after a touch, without a ring: after typing browsers would show one. */
export function focusQuietly(element: HTMLElement) {
  element.focus(touched ? { preventScroll: true, focusVisible: false } : { preventScroll: true });
}

/** Has nothing the focus that could keep it? An element that became `inert` still has it for a moment. */
export function focusIsLost() {
  const now = document.activeElement;
  return !now || now === document.body || now.closest("[inert]") !== null;
}

/** The buttons shown as pressed: in a header those of the open panels */
export const pressedButtons = () => [
  ...document.querySelectorAll<HTMLElement>("[aria-pressed='true']"),
];
