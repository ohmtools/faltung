import { render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { analyse, convolve } from "~/lib/convolution";
import { readFormula } from "~/lib/formula";
import { captureArtifact } from "../../../test/capture";
import {
  type Functions,
  type Layers,
  Plot,
  ResultPlot,
  SameSides,
  savePicture,
  Timeline,
} from ".";

/** The colours of light mode, as in `e2e/pictures.ts` */
const INK = {
  grid: [240, 240, 240],
  f: [59, 130, 246],
  g: [234, 88, 12],
  area: [139, 92, 246],
  result: [10, 10, 10],
  rest: [163, 163, 163],
  t: [220, 38, 38],
};

function functionsOf(
  f: string,
  g: string,
  { T = 1, from = -2, to = 2 } = {},
): Functions {
  const [ofF, ofG] = [f, g].map(
    (text) => analyse(readFormula(text).tree!, T).signal!,
  );
  const range = { T, from: from * T, to: to * T };
  return { f: ofF, g: ofG, ...range, convolution: convolve(ofF, ofG, range) };
}

/** The pixels of the screen drawn with `ink`, blended edges left out */
function spots(canvas: HTMLCanvasElement, ink: keyof typeof INK) {
  const { width, height } = canvas;
  const { data } = canvas.getContext("2d")!.getImageData(0, 0, width, height);
  const found: { x: number; y: number }[] = [];
  for (let i = 0; i < data.length; i += 4) {
    const share = data[i + 3] / 255;
    const far = INK[ink].map(
      (value, k) => value - (share * data[i + k] + (1 - share) * 255),
    );
    if (share && Math.hypot(...far) < 12)
      found.push({ x: (i / 4) % width, y: Math.floor(i / 4 / width) });
  }
  return found;
}

/** Where upright lines of `ink` stand */
function uprights(canvas: HTMLCanvasElement, ink: "grid" | "t") {
  const inColumn = Array<number>(canvas.width).fill(0);
  for (const { x } of spots(canvas, ink)) inColumn[x]++;
  return [...inColumn.keys()].filter((x) => inColumn[x] > canvas.height / 3);
}

const span = (values: number[]) => [Math.min(...values), Math.max(...values)];
const canvases = (container: Element) => [
  ...container.querySelectorAll("canvas"),
];

/** Once size, fonts and the first drawing are there */
async function settled() {
  const frame = () => new Promise(requestAnimationFrame);
  await frame();
  await frame();
  await document.fonts.ready;
  await frame();
}

const DECAY = functionsOf("rect(t/T)", "u(t)*exp(-2t/T)", { from: -2, to: 2 });
const SHOWN = { language: "de", class: "h-60 w-100" } as const;
const nothing = () => {};
const LIVE = window.matchMedia.bind(window);

afterEach(() => void vi.unstubAllGlobals());

it("loads the font of its numbers and draws them anew with it", async () => {
  const { container } = render(() => (
    <Plot {...SHOWN} functions={DECAY} t={0} label="Plot" />
  ));
  await expect
    .poll(() => document.fonts.check('12px "Geist Mono Variable"', "0"))
    .toBe(true);
  await settled();
  const [first] = canvases(container);
  const later = render(() => (
    <Plot {...SHOWN} functions={DECAY} t={0} label="Plot" />
  ));
  await settled();
  expect(first.toDataURL() === canvases(later.container)[0].toDataURL()).toBe(
    true,
  );
});

it.each([1, 1.25, 3])(
  "is sharp with %s pixels of the screen for each of CSS",
  async (density) => {
    vi.stubGlobal("devicePixelRatio", density);
    const { container } = render(() => (
      <Plot
        {...SHOWN}
        class="h-[200.3px] w-[333.3px]"
        functions={DECAY}
        t={0}
        label="Plot"
      />
    ));
    await settled();
    const [canvas] = canvases(container);
    expect(canvas.width).toBe(Math.floor(333.3 * density));
    expect(canvas.height).toBe(Math.floor(200.3 * density));
    expect(canvas.getBoundingClientRect().width * density).toBeCloseTo(
      canvas.width,
      1,
    );

    // Above the curves are only upright lines, none of them blended
    const above = Math.round(12 * density);
    const [left, right] = span(uprights(canvas, "grid"));
    const { data } = canvas
      .getContext("2d")!
      .getImageData(left, above, right - left, 1);
    const alphas = new Set(data.filter((_, i) => i % 4 === 3));
    expect(alphas).toEqual(new Set([0, 255]));
  },
);

it("draws what t changes without running anything else again", async () => {
  const [t, setT] = createSignal(0);
  const { container } = render(() => (
    <>
      <Plot {...SHOWN} functions={DECAY} t={t()} label="Plot" />
      <Timeline
        functions={DECAY}
        t={t()}
        label="t"
        valueText=""
        onScrub={nothing}
        onGlide={nothing}
      />
    </>
  ));
  await settled();
  const linesOfT = () =>
    canvases(container).map((canvas) => uprights(canvas, "t")[0]);
  const before = linesOfT();
  const { artifact } = await captureArtifact(() => void setT(1), {
    scenario: "t moves on",
  });
  const after = linesOfT();
  for (const i of [0, 1]) expect(after[i]).toBeGreaterThan(before[i] + 50);
  expect(artifact).toHaveNoDiagnostics();
  // One effect each, and what the slider says
  expect(artifact).toStayWithinRerunBudget(3);
});

describe("the scale when the functions change", () => {
  const HIGH = functionsOf("3 rect(t/T)", "u(t)*exp(-2t/T)", {
    from: -2,
    to: 2,
  });

  /** The pictures of all frames from the change of the functions until the last one stands */
  async function picturesOfTheChange() {
    const [functions, setFunctions] = createSignal(DECAY);
    const { container } = render(() => (
      <Plot {...SHOWN} functions={functions()} t={0} label="P" />
    ));
    await settled();
    const [canvas] = canvases(container);
    const pictures = [canvas.toDataURL()];
    setFunctions(HIGH);
    flush();
    for (let since = performance.now(); performance.now() - since < 300;) {
      await new Promise(requestAnimationFrame);
      const now = canvas.toDataURL();
      if (now === pictures.at(-1)) continue;
      pictures.push(now);
      since = performance.now();
    }
    const { container: after } = render(() => (
      <Plot {...SHOWN} functions={HIGH} t={0} label="P" />
    ));
    await settled();
    return { pictures, after: canvases(after)[0].toDataURL() };
  }

  it("glides there in many steps", async () => {
    const { pictures, after } = await picturesOfTheChange();
    expect(pictures.length).toBeGreaterThan(5);
    expect(pictures.at(-1) === after).toBe(true);
  });

  it("is there at once with less motion", async () => {
    vi.stubGlobal("matchMedia", (query: string) =>
      query.includes("reduced-motion") ? { matches: true } : LIVE(query),
    );
    const { pictures, after } = await picturesOfTheChange();
    expect(pictures.length).toBe(2);
    expect(pictures[1] === after).toBe(true);
  });
});

describe("the layers of the guide", () => {
  const STEP: Layers = {
    turn: -1,
    shift: 0,
    hasOriginal: false,
    hasLineOfT: false,
    area: 0,
    hasResult: false,
  };
  const drawn = async (layers: Partial<Layers>, t = 0) => {
    const { container } = render(() => (
      <Plot
        {...SHOWN}
        functions={DECAY}
        t={t}
        label="Plot"
        layers={{ ...STEP, ...layers }}
      />
    ));
    await settled();
    return canvases(container)[0];
  };
  const middle = (canvas: HTMLCanvasElement) =>
    span(uprights(canvas, "grid")).reduce((a, b) => (a + b) / 2);
  const sideOfG = (canvas: HTMLCanvasElement) => {
    const high = spots(canvas, "g").filter(({ y }) => y < canvas.height / 2);
    return Math.sign(
      high.reduce((sum, { x }) => sum + x, 0) / high.length - middle(canvas),
    );
  };

  it("turn g over its axis, with g as it was behind it", async () => {
    expect(sideOfG(await drawn({ turn: 1 }))).toBe(1);
    const turning = await drawn({ turn: -0.5, hasOriginal: true });
    expect(sideOfG(turning)).toBe(-1);
    expect(
      spots(turning, "rest").some(({ x, y }) => x > middle(turning) && y < 120),
    ).toBe(true);
    expect(spots(turning, "t")).toHaveLength(0);
  });

  it("let the area come in, and add the result with its axis at last", async () => {
    const [without, faint, strong] = [
      await drawn({}),
      await drawn({ area: 0.5 }),
      await drawn({ area: 1 }),
    ].map((canvas) => spots(canvas, "area").length);
    expect(without).toBe(0);
    expect(faint).toBeLessThan(strong / 2);
    expect(strong).toBeGreaterThan(100);

    const [before, after] = [
      await drawn({ area: 1 }),
      await drawn({ area: 1, hasResult: true }),
    ];
    expect(spots(before, "result")).toHaveLength(0);
    expect(spots(after, "result").length).toBeGreaterThan(100);
    expect(uprights(after, "grid")).toEqual(uprights(before, "grid"));
  });
});

it("t is at the same place in plots that share their sides, however long their numbers", async () => {
  const functions = functionsOf("10000*rect(t/T)", "0.01*rect(t/T)");
  const both = () => (
    <>
      <Plot {...SHOWN} functions={functions} t={1} label="Plot" />
      <ResultPlot {...SHOWN} functions={functions} t={1} label="Ergebnis" />
    </>
  );
  const linesOf = async (container: Element) => {
    await settled();
    return canvases(container).map((canvas) => uprights(canvas, "t")[0]);
  };
  const [first, second] = await linesOf(render(both).container);
  expect(first).not.toBe(second);
  const [plot, result] = await linesOf(
    render(() => <SameSides>{both()}</SameSides>).container,
  );
  expect(plot).toBe(result);
});

it("never reaches beyond its box, although that shrinks by half a pixel only", async () => {
  const [height, setHeight] = createSignal(201);
  const { container } = render(() => (
    <div class="flex" style={{ width: "300.7px", height: `${height()}px` }}>
      <Plot {...SHOWN} class="flex-1" functions={DECAY} t={0} label="Plot" />
    </div>
  ));
  await settled();
  const [canvas] = canvases(container);
  expect(canvas.clientHeight).toBe(201);
  setHeight(200.5);
  flush();
  await settled();
  const [box, around] = [canvas, canvas.parentElement!].map((element) =>
    element.getBoundingClientRect(),
  );
  for (const side of ["width", "height"] as const) {
    expect(box[side]).toBeLessThanOrEqual(around[side]);
    expect(box[side]).toBeGreaterThan(around[side] - 1);
  }
});

it("without a label it is a small picture without numbers, hidden from screen readers", async () => {
  const { container } = render(() => (
    <Plot functions={DECAY} t={0.4} language="de" class="h-20 w-40" />
  ));
  await settled();
  const [canvas] = canvases(container);
  expect(page.getByRole("img").elements()).toHaveLength(0);
  const [left, right] = span(spots(canvas, "result").map(({ x }) => x));
  expect(left).toBeLessThan(3);
  expect(right).toBeGreaterThan(80);
});

it("f, g and their area are drawn also if the integral has no finite value", async () => {
  const functions = functionsOf("1", "1");
  expect(functions.convolution.result).toBeNull();
  const { container } = render(() => (
    <>
      <Plot {...SHOWN} functions={functions} t={1} label="Plot" />
      <Timeline
        functions={functions}
        t={1}
        label="t"
        valueText=""
        onScrub={nothing}
        onGlide={nothing}
      />
    </>
  ));
  await settled();
  const [plot, timeline] = canvases(container);
  expect(spots(plot, "area").length).toBeGreaterThan(100);
  for (const canvas of [plot, timeline]) {
    expect(spots(canvas, "result")).toHaveLength(0);
    expect(spots(canvas, "t")).not.toHaveLength(0);
  }
});

describe("the timeline", () => {
  const shown = async (functions = DECAY) => {
    const said: string[] = [];
    const [t, setT] = createSignal(0);
    const say = (how: string) => (wanted: number) => {
      said.push(`${how} ${wanted.toFixed(2)}`);
      setT(wanted);
    };
    const { container } = render(() => (
      <Timeline
        functions={functions}
        t={t()}
        label="Zeitpunkt t"
        valueText={`t = ${t().toFixed(1)} T`}
        onScrub={say("scrub")}
        onGlide={say("glide")}
        class="w-102"
      />
    ));
    await settled();
    return {
      said,
      canvas: canvases(container)[0],
      slider: page.getByRole("slider"),
    };
  };

  it("glides to a press, and takes the focus", async () => {
    const { said, slider } = await shown();
    await slider.click({ position: { x: 305, y: 20 } });
    expect(said).toEqual(["glide 1.00"]);
    await expect.element(slider).toHaveFocus();
    await expect.element(slider).toHaveAttribute("aria-valuetext", "t = 1.0 T");
  });

  it("steps by a hundredth of the range, with Shift by a twentieth, and never beyond its ends", async () => {
    const { said, slider } = await shown();
    (slider.element() as HTMLElement).focus();
    await userEvent.keyboard(
      "{ArrowRight}{Shift>}{ArrowLeft}{/Shift}{Home}{ArrowLeft}{End}",
    );
    flush();
    expect(said).toEqual([
      "scrub 0.04",
      "scrub -0.16",
      "glide -2.00",
      "scrub -2.00",
      "glide 2.00",
    ]);
  });

  it("shows the impulses of the result as arrows", async () => {
    const { canvas } = await shown(
      functionsOf("delta(t+T)", "delta(t) - 0.5*delta(t-2T)"),
    );
    const [middle, quarter] = [canvas.height / 2, canvas.width / 4];
    const at = (ink: "result" | "rest", x: number) =>
      spots(canvas, ink)
        .filter((spot) => Math.abs(spot.x - x) < 6)
        .map(({ y }) => y);
    expect(Math.min(...at("result", quarter))).toBeLessThan(middle / 2);
    expect(Math.max(...at("rest", 3 * quarter))).toBeGreaterThan(1.5 * middle);
  });
});

describe("the picture on a device with a finger", () => {
  const saved = async (share: () => Promise<void>) => {
    const downloads = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockReturnValue();
    const shares = vi.fn<(data: ShareData) => Promise<void>>(share);
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    Object.assign(navigator, { share: shares, canShare: () => true });
    render(() => <Plot {...SHOWN} functions={DECAY} t={0} label="Plot" />);
    await settled();
    await savePicture();
    for (const name of ["share", "canShare"])
      Reflect.deleteProperty(navigator, name);
    return {
      downloads: downloads.mock.calls.length,
      shared: shares.mock.calls[0][0].files![0],
    };
  };

  it("goes to the share sheet, and closing that is no mistake", async () => {
    const closed = () => Promise.reject(new DOMException("", "AbortError"));
    const { downloads, shared } = await saved(closed);
    expect(shared.name).toBe("faltung.png");
    expect(shared.type).toBe("image/png");
    expect(downloads).toBe(0);
  });

  it("is not downloaded by a second press while the share sheet is open", async () => {
    const { downloads } = await saved(() =>
      Promise.reject(new DOMException("", "InvalidStateError")),
    );
    expect(downloads).toBe(0);
  });

  it("is downloaded where sharing fails", async () => {
    const { downloads } = await saved(() =>
      Promise.reject(new DOMException("", "NotAllowedError")),
    );
    expect(downloads).toBe(1);
  });
});
