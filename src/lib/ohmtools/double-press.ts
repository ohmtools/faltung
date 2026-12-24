// ohmtools/design: solid/src/lib/ohmtools/double-press.ts (copied by `ohmtools-design add`, do not edit)
const TIME = 500;
const DISTANCE = 16;

type Press = { target: EventTarget | null; x: number; y: number; time: number };

let last: Press | undefined;
let closing: Press | undefined;
let ignored = false;

const at = (event: PointerEvent): Press => ({
  target: event.target,
  x: event.clientX,
  y: event.clientY,
  time: performance.now(),
});

const isSecondOf = (first: Press, { x, y, time }: Press) =>
  time - first.time < TIME && Math.hypot(x - first.x, y - first.y) < DISTANCE;

function follow(event: Event) {
  if (event.type === "pointerdown") {
    last = at(event as PointerEvent);
    ignored = closing !== undefined && isSecondOf(closing, last);
    closing = undefined;
  }
  // A key makes a click, too, with a `detail` of 0.
  if (!ignored || (event.type === "click" && (event as MouseEvent).detail === 0)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}

/** `AppShell` starts it; the returned function ends it. */
export function watchPresses() {
  const stop = new AbortController();
  for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"])
    window.addEventListener(type, follow, { capture: true, signal: stop.signal });
  return () => stop.abort();
}

/**
 * To be called as `popup` closes: the second half of a double press on something in it does not count
 * for what lies under it. What goes away is `inert` and lets presses through.
 */
export function ignoreDoublePress(popup: Element) {
  if (last && popup.contains(last.target as Node)) closing = last;
}
