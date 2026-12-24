import { createEventListener } from "@solid-primitives/event-listener";
import { makeMediaQueryListener, usePrefersDark } from "@solid-primitives/media";
import { createResizeObserver } from "@solid-primitives/resize-observer";
import { isServer } from "@solidjs/web";
import { type Accessor, createEffect, createMemo, createSignal } from "solid-js";

const TOKENS = {
  grid: "--grid",
  axis: "--ring",
  number: "--hour",
  area: "--kind-s",
  hatching: "--kind-s-border",
  f: "--kind-ue-border",
  g: "--kind-pr-border",
  result: "--foreground",
  rest: "--ring",
  underResult: "--muted",
  t: "--accent-red",
};

/** What is drawn on, measured in CSS pixels */
export type Paper = {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** Pixels of the screen for each CSS pixel */
  density: number;
  colours: Record<keyof typeof TOKENS, string>;
  font: string;
};

function lookOf(canvas: HTMLCanvasElement): Pick<Paper, "colours" | "font"> {
  const style = getComputedStyle(canvas);
  const colours = Object.entries(TOKENS).map(([name, token]) => [
    name,
    style.getPropertyValue(token).trim(),
  ]);
  return {
    colours: Object.fromEntries(colours) as Paper["colours"],
    font: `${style.fontSize} ${style.fontFamily}`,
  };
}

function createDensity() {
  const [density, setDensity] = createSignal(isServer ? 1 : devicePixelRatio);
  createEffect(density, (now) =>
    makeMediaQueryListener(`(resolution: ${now}dppx)`, () => setDensity(devicePixelRatio)),
  );
  return density;
}

/** A canvas made to fill the box it stands in, undefined while that has no size; anew when size, density, colours or fonts change */
export function createPaper(canvas: Accessor<HTMLCanvasElement | undefined>) {
  const [size, setSize] = createSignal({ width: 0, height: 0 });
  createResizeObserver(
    () => canvas()?.parentElement,
    ({ width, height }) => setSize({ width, height }),
  );
  const density = createDensity();
  const isDark = usePrefersDark();
  // A canvas does not wait for a web font: what was drawn before it came stays in another one.
  const [fonts, setFonts] = createSignal(0);
  createEventListener(
    () => document.fonts,
    "loadingdone",
    () => setFonts((count) => count + 1),
  );
  const paper = createMemo((): Paper | undefined => {
    isDark();
    fonts();
    const { width, height } = size();
    const element = canvas();
    const context = element?.getContext("2d");
    // Without a size it may not be in the document yet, where it has no style either.
    if (!element || !context || !width || !height) return undefined;
    return { canvas: element, context, width, height, density: density(), ...lookOf(element) };
  });
  createEffect(
    () => paper()?.font,
    // Not every browser loads a font because a canvas uses it. Without it another one is drawn.
    (font) => void (font && document.fonts.load(font).catch(() => {})),
  );
  return paper;
}

/** Clears the paper, which is as large as whole pixels of the screen allow: else the browser would blur it */
export function begin({ canvas, context, width, height, density }: Paper) {
  const [across, down] = [Math.round(width * density), Math.round(height * density)];
  if (canvas.width !== across || canvas.height !== down) {
    canvas.width = across;
    canvas.height = down;
  }
  canvas.style.width = `${across / density}px`;
  canvas.style.height = `${down / density}px`;
  context.setTransform(density, 0, 0, density, 0, 0);
  context.clearRect(0, 0, width + 1, height + 1);
  context.lineJoin = "round";
}

export function widthOf({ context, font }: Paper, text: string) {
  context.font = font;
  return context.measureText(text).width;
}
