import type { Locator } from "@playwright/test";
import sharp from "sharp";

sharp.concurrency(1);

type Rgb = [number, number, number];

/** What the plot is drawn with in light mode: the design's colours, each with its one meaning here */
const INK = {
  ground: [255, 255, 255],
  grid: [240, 240, 240],
  f: [59, 130, 246],
  g: [234, 88, 12],
  area: [139, 92, 246],
  result: [10, 10, 10],
  rest: [163, 163, 163],
  t: [220, 38, 38],
} satisfies Record<string, Rgb>;
export type Ink = keyof typeof INK;
const INKS = Object.entries(INK) as [Ink, Rgb][];

export type Spot = { x: number; y: number };

export class Picture {
  private readonly data: Buffer;
  readonly width: number;
  readonly height: number;

  constructor(data: Buffer, width: number, height: number) {
    this.data = data;
    this.width = width;
    this.height = height;
  }

  rgb(x: number, y: number): Rgb {
    const i = 3 * (y * this.width + x);
    return [this.data[i], this.data[i + 1], this.data[i + 2]];
  }

  equals(other: Picture) {
    return this.data.equals(other.data);
  }

  /** Every spot drawn with `ink`, blended edges left out, from the left to the right */
  spots(
    ink: Ink,
    { above = Infinity, from = -Infinity, to = Infinity } = {},
  ): Spot[] {
    const found: Spot[] = [];
    for (
      let x = Math.max(0, Math.ceil(from));
      x < Math.min(this.width, to);
      x++
    )
      for (let y = 0; y < Math.min(this.height, above); y++)
        if (this.inkAt(x, y) === ink) found.push({ x, y });
    return found;
  }

  /** Something that reaches the left or right edge is cut off there */
  touchesItsSides() {
    const ground = this.rgb(0, 0);
    return [0, this.width - 1].some((x) =>
      Array.from({ length: this.height }, (_, y) => this.rgb(x, y)).some(
        (spot) => spot.some((value, i) => Math.abs(value - ground[i]) > 5),
      ),
    );
  }

  private inkAt(x: number, y: number): Ink | undefined {
    const [r, g, b] = this.rgb(x, y);
    let [nearest, least]: [Ink | undefined, number] = [undefined, 45];
    for (const [ink, rgb] of INKS) {
      const far = Math.hypot(rgb[0] - r, rgb[1] - g, rgb[2] - b);
      if (far < least) [nearest, least] = [ink, far];
    }
    return nearest;
  }
}

export async function decode(png: Buffer): Promise<Picture> {
  const { data, info } = await sharp(png)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return new Picture(data, info.width, info.height);
}

/** What someone sees in the region now */
export async function pictureOf(region: Locator): Promise<Picture> {
  return decode(await region.screenshot());
}

const STANDS_STILL_MS = 400;

/** The picture once it has stood still for a while */
export async function stillPictureOf(region: Locator): Promise<Picture> {
  let last = await pictureOf(region);
  for (let since = Date.now(); Date.now() - since < STANDS_STILL_MS;) {
    const now = await pictureOf(region);
    if (!now.equals(last)) [last, since] = [now, Date.now()];
  }
  return last;
}

/**
 * How many different pictures come after `action` until the region stands still, and the last one.
 * Counted in the page, frame by frame: on a busy machine a glide is over before two screenshots are taken.
 */
export async function movementOf(region: Locator, action: () => Promise<void>) {
  const watch = await region.evaluateHandle((element) => {
    const canvases = element.matches("canvas")
      ? [element]
      : [...element.querySelectorAll("canvas")];
    const drawn = () =>
      (canvases as HTMLCanvasElement[])
        .map((canvas) => canvas.toDataURL())
        .join();
    const seen = {
      last: drawn(),
      since: performance.now(),
      changes: 0,
      stopped: false,
    };
    const look = () => {
      const now = drawn();
      if (now !== seen.last)
        Object.assign(seen, {
          last: now,
          since: performance.now(),
          changes: seen.changes + 1,
        });
      if (!seen.stopped) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
    return seen;
  });
  await action();
  const changes = await watch.evaluate(async (seen, still) => {
    const start = performance.now();
    while (performance.now() - Math.max(start, seen.since) < still)
      await new Promise(requestAnimationFrame);
    seen.stopped = true;
    return seen.changes;
  }, STANDS_STILL_MS);
  await watch.dispose();
  return { last: await pictureOf(region), changes };
}

/** How far from the region's left edge the red line of t stands */
export function lineOfT(picture: Picture): number {
  const inColumn = new Map<number, number>();
  for (const { x } of picture.spots("t"))
    inColumn.set(x, (inColumn.get(x) ?? 0) + 1);
  const [x, height] = [...inColumn].reduce(
    (a, b) => (b[1] > a[1] ? b : a),
    [NaN, 0],
  );
  return height > picture.height / 2 ? x + 0.5 : NaN;
}
