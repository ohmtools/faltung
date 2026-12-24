import { computeConvolution, type ConvolutionResult } from './convolution'
import { bind, compileFormula } from './formula'
import { easeInOut } from './ohmtools/motion'
import { ANIMATOR_LAYERS, type PlotLayers } from './plot'
import type { Preset } from './presets'
import type { Range } from './range'

export const [MIRROR, SHIFT, MULTIPLY, INTEGRATE] = [0, 1, 2, 3]
// They explain something: slower than all other movement and gentle at both ends (`easeInOut`)
export const BUILD_UP_MS = [1800, 1400, 1200, 2400]

export const FIRST_T = 0.4

export function stepLayers(step: number, builtUp: number, t: number, tickLabels = true): PlotLayers {
  const base: PlotLayers = {
    ...ANIMATOR_LAYERS,
    areaOpacity: 0,
    convUntilT: false,
    convAfterT: false,
    playhead: false,
    tickLabels,
  }
  switch (step) {
    case MIRROR:
      return { ...base, flip: builtUp, shift: 0, gBeforeMirroring: true }
    case SHIFT:
      return { ...base, shift: builtUp * t, playhead: true }
    case MULTIPLY:
      return { ...base, areaOpacity: builtUp, playhead: true }
    default:
      return { ...base, areaOpacity: 1, convUntilT: true, convAfterT: true, playhead: true }
  }
}

export const ALREADY_BUILT = 0
export const WITH_NEXT_FRAME = -1
export type BuildUp = { step: number; preset: Preset; start: number }

/** From 0 to 1, for `stepLayers` */
export function buildUpProgress({ step, start }: Pick<BuildUp, 'step' | 'start'>, now: number): number {
  if (start === ALREADY_BUILT) return 1
  if (start === WITH_NEXT_FRAME) return 0
  return easeInOut(Math.min(1, Math.max(0, (now - start) / BUILD_UP_MS[step])))
}

export function convolvePreset(p: Preset): ConvolutionResult {
  return computeConvolution(bind(compileFormula(p.f), 1), bind(compileFormula(p.g), 1), 1, p.a, p.b)
}

export function tWithin({ xmin, xmax }: Range, t: number): number {
  return t < xmin || t > xmax ? Math.min(xmax, Math.max(xmin, FIRST_T)) : t
}
