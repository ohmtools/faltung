import {
  type Impulse,
  lineOfProduct,
  type Point,
  type Result,
} from "~/lib/convolution";
import type { Axes } from "./axes";
import { begin, type Paper } from "./paper";
import type { Functions, Layers } from "./types";
import type { View } from "./view";

const FULL_CIRCLE = 2 * Math.PI;
const DOT = 8;
const HEAD = 8;

type Ink = { colour: string; wide: number };

/** Where a line `wide` pixels wide begins, and how wide it is, to fill whole pixels of the screen */
function crisp({ density }: Paper, middle: number, wide: number) {
  const pixels = Math.max(1, Math.round(wide * density));
  return {
    start: Math.round(middle * density - pixels / 2) / density,
    size: pixels / density,
  };
}

function upright(
  paper: Paper,
  x: number,
  wide: number,
  top: number,
  bottom: number,
) {
  const { start, size } = crisp(paper, x, wide);
  paper.context.fillRect(start, top, size, bottom - top);
  return start + size / 2;
}

function level(
  paper: Paper,
  y: number,
  wide: number,
  left: number,
  right: number,
) {
  const { start, size } = crisp(paper, y, wide);
  paper.context.fillRect(left, start, right - left, size);
}

function dot({ context }: Paper, x: number, y: number) {
  context.beginPath();
  context.arc(x, y, DOT / 2, 0, FULL_CIRCLE);
  context.fill();
}

function pathThrough(points: Point[], x: View["x"], y: View["y"]) {
  const path = new Path2D();
  for (const point of points) path.lineTo(x(point.x), y(point.y));
  return path;
}

/** An arrow for each impulse in sight, from 0 to its weight */
function arrows(
  { context }: Paper,
  view: View,
  impulses: Impulse[],
  { colour, wide }: Ink,
) {
  const zero = view.y(0);
  const half = Math.max(HEAD / 2, 1.5 * wide);
  context.fillStyle = colour;
  for (const { at, weight } of impulses) {
    if (at < view.from || at > view.to) continue;
    const [x, tip] = [view.x(at), view.y(weight)];
    const neck =
      tip + Math.sign(zero - tip) * Math.min(HEAD, Math.abs(zero - tip));
    context.fillRect(x - wide / 2, neck, wide, zero - neck);
    context.beginPath();
    context.moveTo(x, tip);
    context.lineTo(x - half, neck);
    context.lineTo(x + half, neck);
    context.fill();
  }
}

/** A curve between `left` and `right`; one that leaves the scale does not run over the numbers below */
function curve(
  { context }: Paper,
  path: Path2D,
  { left, right, bottom }: Pick<View, "left" | "right" | "bottom">,
  { colour, wide }: Ink,
) {
  context.save();
  context.beginPath();
  context.rect(left, 0, right - left, bottom + 2);
  context.clip();
  context.strokeStyle = colour;
  context.lineWidth = wide;
  context.stroke(path);
  context.restore();
}

const TOO_FLAT_TO_SEE = 0.25;

/** What lies between the line and 0, without the parts where the line lies on 0 */
function areaUnder(points: Point[], view: View) {
  const path = new Path2D();
  const zero = view.y(0);
  const isSeen = (point: Point) =>
    Math.abs(view.y(point.y) - zero) > TOO_FLAT_TO_SEE;
  let isOpen = false;
  let before: Point | undefined;
  const close = (last: Point) => {
    path.lineTo(view.x(last.x), zero);
    path.closePath();
    isOpen = false;
  };
  for (const point of points) {
    if (before && (isSeen(before) || isSeen(point))) {
      if (!isOpen) {
        path.moveTo(view.x(before.x), zero);
        path.lineTo(view.x(before.x), view.y(before.y));
      }
      isOpen = true;
      path.lineTo(view.x(point.x), view.y(point.y));
    } else if (before && isOpen) close(before);
    before = point;
  }
  if (before && isOpen) close(before);
  return path;
}

const BETWEEN_THE_HATCHES = 6;

/** Lines at 45° across the whole plot; through the middles of the screen's pixels, so that they are sharp */
function hatchingOf({ density }: Paper, { left, right, bottom }: View) {
  const path = new Path2D();
  const step = Math.round(BETWEEN_THE_HATCHES * Math.SQRT2 * density) / density;
  const first = Math.ceil(left / step) * step;
  for (let x = first; x < right + bottom; x += step) {
    path.moveTo(x, 0);
    path.lineTo(x - bottom, bottom);
  }
  return path;
}

/** What stays the same while t runs */
export type Curves = {
  f: { path: Path2D; impulses: Impulse[] };
  /** With τ = 0 at x = 0 */
  g: { path: Path2D; impulses: Impulse[] };
  hatching: Path2D;
};

export function curvesOf(
  paper: Paper,
  view: View,
  { f, g, from, to }: Functions,
): Curves {
  const { x, y } = view;
  // As it is and mirrored, and wherever t takes it
  const [first, last] = [
    Math.min(from - to, from, -to),
    Math.max(to - from, to, -from),
  ];
  return {
    f: {
      path: pathThrough(f.line(from, to), x, y),
      impulses: f.impulsesIn(from, to),
    },
    g: {
      path: pathThrough(g.line(first, last), (t) => x(t) - x(0), y),
      impulses: g.impulsesIn(first, last),
    },
    hatching: hatchingOf(paper, view),
  };
}

/** f∗g as it is drawn for every t, null without a finite value */
export type ResultCurve = { path: Path2D; area: Path2D; result: Result };

export const resultCurveOf = (
  view: View,
  { convolution: { result } }: Functions,
) =>
  result && {
    path: pathThrough(result.line, view.x, view.y),
    area: areaUnder(result.line, view),
    result,
  };

function drawAxes(
  paper: Paper,
  view: View,
  { across, left, right }: Axes,
  isNumbered: boolean,
) {
  const { context, colours, font } = paper;
  const { top, bottom, from, to } = view;
  const isInSight = (value: number) =>
    view.y(value) >= top - 0.5 && view.y(value) <= bottom + 0.5;
  const levels = left.filter(({ at }) => isInSight(at));

  context.fillStyle = colours.grid;
  for (const { at } of across) upright(paper, view.x(at), 1, top, bottom);
  for (const { at } of levels)
    level(paper, view.y(at), 1, view.left, view.right);
  context.fillStyle = colours.axis;
  if (from <= 0 && to >= 0) upright(paper, view.x(0), 1, top, bottom);
  level(paper, view.y(0), 1, view.left, view.right);

  if (!isNumbered) return;
  context.font = font;
  context.fillStyle = colours.number;
  context.textBaseline = "middle";
  context.textAlign = "center";
  for (const { at, text } of across)
    context.fillText(text, view.x(at), bottom + 15);
  context.textAlign = "right";
  for (const { at, text } of levels)
    context.fillText(text, view.left - 8, view.y(at));
  context.textAlign = "left";
  for (const { at, text } of right)
    if (isInSight(at)) context.fillText(text, view.right + 8, view.y(at));
}

function drawLineOfT(paper: Paper, view: View, t: number, hasDot: boolean) {
  paper.context.fillStyle = paper.colours.t;
  const x = upright(paper, view.x(t), 1.5, hasDot ? DOT / 2 : 0, view.bottom);
  if (hasDot) dot(paper, x, DOT / 2);
}

function drawValue(paper: Paper, view: View, t: number, value: number) {
  paper.context.fillStyle = paper.colours.result;
  dot(paper, view.x(t), view.y(value));
}

const [STRONG, FAINT] = [2.25, 1.5];

/** f∗g up to t strong, after it faint or not at all */
function drawResult(
  paper: Paper,
  view: View,
  { path, result }: ResultCurve,
  t: number,
  { strong = STRONG, hasRest = true } = {},
) {
  const { colours } = paper;
  const now = view.x(t);
  const isReached = ({ at }: Impulse) => view.x(at) < now + 0.01;
  if (hasRest) {
    const rest = { colour: colours.rest, wide: FAINT };
    curve(paper, path, { ...view, left: now }, rest);
    const later = result.impulses.filter((impulse) => !isReached(impulse));
    arrows(paper, view, later, rest);
  }
  const ink = { colour: colours.result, wide: strong };
  curve(paper, path, { ...view, right: now }, ink);
  arrows(paper, view, result.impulses.filter(isReached), ink);
}

/** f(τ)·g(t − τ): its area, and an arrow for each impulse times the other function */
function drawProduct(
  paper: Paper,
  view: View,
  curves: Curves,
  { f, g }: Functions,
  t: number,
) {
  const { context, colours } = paper;
  const area = areaUnder(lineOfProduct(f, g, t, view.from, view.to), view);
  context.fillStyle = colours.area;
  context.fill(area);
  context.strokeStyle = colours.hatching;
  context.lineWidth = 1;
  context.save();
  context.clip(area);
  context.stroke(curves.hatching);
  context.restore();
  context.stroke(area);
  const products = [
    ...curves.f.impulses.map(({ at, weight }) => ({
      at,
      weight: weight * g.at(t - at),
    })),
    ...curves.g.impulses.map(({ at, weight }) => ({
      at: t - at,
      weight: weight * f.at(t - at),
    })),
  ];
  arrows(paper, view, products, { colour: colours.hatching, wide: 4 });
}

/** What is worked out before t is known */
export type Ground = {
  paper: Paper;
  view: View;
  axes: Axes;
  result: ResultCurve | null;
};

export function drawPlot(
  { paper, view, axes, result, curves }: Ground & { curves: Curves },
  functions: Functions,
  t: number,
  { turn, shift, hasOriginal, hasLineOfT, area, hasResult }: Layers,
  isPreview: boolean,
) {
  const { context, colours } = paper;
  begin(paper);
  drawAxes(paper, view, hasResult ? axes : { ...axes, right: [] }, !isPreview);
  if (area) {
    context.globalAlpha = area;
    drawProduct(paper, view, curves, functions, t);
    context.globalAlpha = 1;
  }

  const placed = (turn: number, shift: number) => {
    const path = new Path2D();
    path.addPath(curves.g.path, { a: turn, d: 1, e: view.x(shift) });
    return path;
  };
  if (hasOriginal)
    curve(paper, placed(1, 0), view, { colour: colours.rest, wide: FAINT });
  const [inkOfF, inkOfG] = [colours.f, colours.g].map((colour) => ({
    colour,
    wide: 2,
  }));
  curve(paper, curves.f.path, view, inkOfF);
  arrows(paper, view, curves.f.impulses, inkOfF);
  curve(paper, placed(turn, shift), view, inkOfG);
  const moved = curves.g.impulses.map(({ at, weight }) => ({
    at: shift + turn * at,
    weight,
  }));
  arrows(paper, view, moved, inkOfG);

  if (hasResult && result) drawResult(paper, view, result, t);
  if (hasLineOfT) drawLineOfT(paper, view, t, !isPreview);
  if (hasResult && result && !isPreview)
    drawValue(paper, view, t, result.result.at(t));
}

/** f∗g alone, as far as t has come */
export function drawResultPlot(
  { paper, view, axes, result }: Ground,
  t: number,
) {
  begin(paper);
  drawAxes(paper, view, axes, true);
  if (result) drawResult(paper, view, result, t, { hasRest: false });
  drawLineOfT(paper, view, t, true);
  if (result) drawValue(paper, view, t, result.result.at(t));
}

export function drawTimeline(
  paper: Paper,
  view: View,
  result: ResultCurve | null,
  t: number,
) {
  const { context, colours } = paper;
  begin(paper);
  if (result) {
    context.fillStyle = colours.underResult;
    context.fill(result.area);
    drawResult(paper, view, result, t, { strong: FAINT });
  }
  context.fillStyle = colours.t;
  upright(paper, view.x(t), 2, 0, paper.height);
}
