import type { Convolution, Signal } from "~/lib/convolution";

/** What is drawn; `from` and `to` in the unit of t */
export type Functions = {
  f: Signal;
  g: Signal;
  T: number;
  from: number;
  to: number;
  convolution: Convolution;
};

/** What the guide shows of a step; the animator shows everything */
export type Layers = {
  /** g's curve has its point τ at shift + turn · τ: turn 1 is g as it is, −1 its mirror image */
  turn: number;
  shift: number;
  /** g as it was before mirroring */
  hasOriginal: boolean;
  hasLineOfT: boolean;
  /** How strong the area is, from 0 to 1 */
  area: number;
  hasResult: boolean;
};
