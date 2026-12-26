import {
  makeMediaQueryListener,
  usePrefersDark,
} from "@solid-primitives/media";
import { makeResizeObserver } from "@solid-primitives/resize-observer";
import { isServer } from "@solidjs/web";
import {
  type Accessor,
  createEffect,
  createMemo,
  createSignal,
} from "solid-js";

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
  widthOf: (text: string) => number;
};

const coloursOf = (style: CSSStyleDeclaration) =>
  Object.fromEntries(
    Object.entries(TOKENS).map(([name, token]) => [
      name,
      style.getPropertyValue(token),
    ]),
  ) as Paper["colours"];

function createDensity() {
  const [density, setDensity] = createSignal(isServer ? 1 : devicePixelRatio);
  createEffect(density, (now) =>
    makeMediaQueryListener(`(resolution: ${now}dppx)`, () =>
      setDensity(devicePixelRatio),
    ),
  );
  return density;
}

/** A canvas made to fill the box it stands in, undefined while that has no size; anew when size, density, colours or fonts change */
export function createPaper(canvas: Accessor<HTMLCanvasElement | undefined>) {
  const [size, setSize] = createSignal({ width: 0, height: 0 });
  // `createResizeObserver` keeps back what changes by less than a pixel.
  const { observe, unobserve } = makeResizeObserver(([{ contentRect }]) => {
    const { width, height } = contentRect;
    setSize({ width, height });
  });
  createEffect(
    () => canvas()?.parentElement,
    (box) => {
      if (!box) return undefined;
      observe(box);
      return () => unobserve(box);
    },
  );
  const density = createDensity();
  const isDark = usePrefersDark();
  const [fontsLoaded, setFontsLoaded] = createSignal(0);
  const paper = createMemo((): Paper | undefined => {
    isDark();
    fontsLoaded();
    const { width, height } = size();
    const element = canvas();
    const context = element?.getContext("2d");
    // Without a size it may not be in the document yet, where it has no style either.
    if (!element || !context || !width || !height) return undefined;
    const style = getComputedStyle(element);
    const font = `${style.fontSize} ${style.fontFamily}`;
    const widthOf = (text: string) => {
      context.font = font;
      return context.measureText(text).width;
    };
    const colours = coloursOf(style);
    return {
      canvas: element,
      context,
      width,
      height,
      density: density(),
      colours,
      font,
      widthOf,
    };
  });
  // A canvas neither waits for a web font nor is drawn anew with it, and WebKit does not tell when it is there.
  const font = createMemo(() => paper()?.font);
  createEffect(font, (font) => {
    // Without a text it means a space, which is in every part of the font
    if (!font || document.fonts.check(font, "0")) return;
    document.fonts.load(font, "0").then(
      () => setFontsLoaded((count) => count + 1),
      () => {},
    );
  });
  return paper;
}

/** Clears the paper, which is as large as whole pixels of the screen allow: else the browser would blur it */
export function begin({ canvas, context, width, height, density }: Paper) {
  const whole = (length: number) => Math.floor(length * density + 0.01);
  const [across, down] = [whole(width), whole(height)];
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
