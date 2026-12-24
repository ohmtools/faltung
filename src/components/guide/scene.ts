/** How long each step takes to build up, in ms */
export const DURATIONS = [1800, 1400, 1200, 2400];
export const LAST_STEP = DURATIONS.length - 1;

/** What the plot shows of a step */
export type Scene = {
  /** The time shown now, on its way to the one that was chosen */
  t: number;
  /** Where g's curve stands: its point τ at shift + turn · τ */
  turn: number;
  shift: number;
  /** g as it was before mirroring */
  hasOriginal: boolean;
  hasLineOfT: boolean;
  /** How strong the area is, from 0 to 1 */
  area: number;
  hasResult: boolean;
};

/** A step once `share` of it is built up, from 0 to 1. `t` is the chosen time, `from` where the range starts. */
export function sceneOf(step: number, share: number, t: number, from: number): Scene {
  const mirror = step === 0;
  const shift = step === 1;
  const multiply = step === 2;
  const integrate = step === LAST_STEP;
  const now = shift ? t * share : integrate ? from * (1 - share) + t * share : t;
  return {
    t: now,
    turn: mirror ? Math.cos(Math.PI * share) : -1,
    shift: mirror ? 0 : now,
    hasOriginal: mirror,
    hasLineOfT: !mirror,
    area: multiply ? share : integrate ? 1 : 0,
    hasResult: integrate,
  };
}
