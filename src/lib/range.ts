export type Range = { xmin: number; xmax: number }

/** Where t stands on the way from the start (0) to the end (1) */
export function shareOf({ xmin, xmax }: Range, t: number): number {
  return Math.min(1, Math.max(0, (t - xmin) / (xmax - xmin)))
}

export function atShare({ xmin, xmax }: Range, share: number): number {
  return xmin + (xmax - xmin) * share
}
