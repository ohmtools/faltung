import { type AxisNumber, amplitudes, multiplesOfT } from "~/lib/axis";
import type { Range } from "~/lib/convolution";
import type { Language } from "~/lib/ohmtools/language";
import type { Paper } from "./paper";
import type { Sides } from "./sides";

/** The numbers at the axes, with a line of the grid for each of `across` and `left` */
export type Axes = {
  /** Below, in the unit of t */
  across: AxisNumber[];
  left: AxisNumber[];
  /** At the same heights as those on the left */
  right: AxisNumber[];
};

const NUMBERS = { amplitudes, inT: multiplesOfT };

export type Wanted = {
  range: { from: number; to: number; T: number };
  shows: Range;
  left: keyof typeof NUMBERS;
  right?: keyof typeof NUMBERS;
};

const [ACROSS, UP] = [110, 64];
const GAP = 8;

type Measured = Pick<Paper, "width" | "height" | "widthOf">;

const widest = (numbers: AxisNumber[], { widthOf }: Measured) =>
  Math.max(0, ...numbers.map(({ text }) => widthOf(text)));

export function axesOf(
  { range: { from, to, T }, shows: [low, high], left, right }: Wanted,
  paper: Measured,
  language: Language,
): Axes {
  let room = Math.max(4, Math.round(paper.width / ACROSS));
  let across = multiplesOfT(from / T, to / T, room, language);
  // Long numbers would run into each other
  while (
    room > 1 &&
    across.length * (widest(across, paper) + GAP) > paper.width
  )
    across = multiplesOfT(from / T, to / T, --room, language);

  const up = Math.min(6, Math.max(2, Math.round(paper.height / UP)));
  return {
    across: across.map(({ at, text }) => ({ at: at * T, text })),
    left: NUMBERS[left](low, high, up, language),
    right: right ? NUMBERS[right](low, high, up, language) : [],
  };
}

const RADIUS_OF_THE_DOTS = 4;

/** The room beside the plot in which no number is cut off, nor a dot at the ends of the range */
export function sidesOf({ across, left, right }: Axes, paper: Measured): Sides {
  const beside = (numbers: AxisNumber[], atTheCorner: AxisNumber | undefined) =>
    1 +
    Math.ceil(
      Math.max(
        numbers.length && widest(numbers, paper) + GAP,
        atTheCorner ? paper.widthOf(atTheCorner.text) / 2 : 0,
        RADIUS_OF_THE_DOTS,
      ),
    );
  return {
    left: beside(left, across.at(0)),
    right: beside(right, across.at(-1)),
  };
}
