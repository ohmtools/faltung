import type { Breaks, Places } from "./places";

/** An upright jump is two points at one x. */
export type Point = { x: number; y: number };

export type Impulse = { at: number; weight: number };

export type Range = [min: number, max: number];

/** A formula for one T, ready to be drawn and convolved. All times are in the unit of t, not in multiples of T. */
export type Signal = {
  /** The value at t, impulses left out */
  at: (t: number) => number;
  /** From the left to the right */
  impulsesIn: (from: number, to: number) => Impulse[];
  /** From the left to the right; among these is every place where it jumps or bends */
  breaksIn: (from: number, to: number) => number[];
  /** What `at` gives, to be drawn. For g(t − τ) between a and b take g's from a − b to b − a once and move its mirror image with t. */
  line: (from: number, to: number) => Point[];
  /** What `convolve` needs to know beyond the range that is drawn */
  impulses: Places<Impulse>;
  breaks: Breaks;
};

/** f∗g. Its values are in multiples of T if `isInT`, else plain numbers. */
export type Result = {
  /** f∗g at t, impulses left out */
  at: (t: number) => number;
  impulses: Impulse[];
  line: Point[];
  /** Whether it is an area over time: it is, unless an impulse takes part */
  isInT: boolean;
  /** What an axis of its own shows */
  shows: Range;
};

export type Convolution = {
  /** What the axis of the amplitudes shows: f, g and f∗g */
  shows: Range;
  /** null: the integral has no finite value */
  result: Result | null;
};
