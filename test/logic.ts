import { afterEach, beforeEach, it, vi } from 'vitest'

import { computeConvolution, convAt, findImpulses } from '@/lib/convolution'
import { bind, compileFormula, FormulaError, SCOPE_REGULAR } from '@/lib/formula'
import { firstProblem, tryCompile, validPartsOr, DEFAULT_PARTS } from '@/lib/input'
import { insertBlock } from '@/lib/insert'
import { keepMoving, Playhead, steer } from '@/lib/playhead'
import { fmt, fmtMultipleOfT, niceStep } from '@/lib/plot'
import { matchPreset, parseNumber, PRESETS, settingsFromHash, settingsToHash } from '@/lib/presets'

/**
 * The logic as the tests need it. This file is the only one that knows what the source calls it:
 * another version writes the bodies anew and leaves the types and the tests as they are.
 */

const OLD = true
/** Marks a rule that the version in React breaks; another version has to keep all of them */
export const rule = (brokenInOld?: string) => (OLD && brokenInOld ? it.fails : it)

export type Problem =
  | { kind: 'empty' | 'invalid-call' | 'constant' | 'comparison' | 'unsupported' }
  /** `at`: the character, counted from 1 in what was typed */
  | { kind: 'syntax'; at?: number }
  | { kind: 'needs-argument' | 'unknown-symbol' | 'unknown-function'; name: string }
  | { kind: 'arity'; name: string; min: number; max: number }
  | { kind: 'operator'; op: string }

export function problemOf(formula: string): Problem | null {
  try {
    compileFormula(formula)
    return null
  } catch (error) {
    if (error instanceof FormulaError) return error.problem as Problem
    throw error
  }
}

/** The formula's value at t, impulses left out */
export const valueOf = (formula: string, t: number, T = 1) => compileFormula(formula).evaluate(t, T, SCOPE_REGULAR)

/** The formula as it is written by hand, in LaTeX */
export const texOf = (formula: string) => compileFormula(formula).tex

export type Impulse = { at: number; weight: number }

const toImpulses = (found: { p: number; w: number }[]): Impulse[] => found.map(({ p, w }) => ({ at: p, weight: w }))

/** The impulses in the formula between −10 and 10, from the left to the right */
export function impulsesOf(formula: string, T = 1): Impulse[] {
  const h = 0.004
  return toImpulses(findImpulses(bind(compileFormula(formula), T), -10, h, 20 / h + 1))
}

export type Functions = { f: string; g: string; T?: number; from?: number; to?: number }

export type Convolution = {
  /** f∗g at t, without the impulses of the result */
  at: (t: number) => number
  impulses: Impulse[]
  /** Whether the result is an area over time and so counts in multiples of T */
  isInT: boolean
  /** What the axis of the amplitudes shows, and what the axis of the result alone does */
  shows: [min: number, max: number]
  showsOfResult: [min: number, max: number]
}

/** `from` and `to` in multiples of T, t in the unit of T */
export function convolve({ f, g, T = 1, from = -2, to = 2 }: Functions): Convolution {
  const [first, second] = [f, g].map((formula) => bind(compileFormula(formula), T))
  const result = computeConvolution(first, second, T, from * T, to * T)
  return {
    at: (t) => convAt(result, t),
    impulses: toImpulses(result.convImp),
    isInT: result.convInT,
    shows: [result.ymin, result.ymax],
    showsOfResult: [result.cmin, result.cmax],
  }
}

/** What stands at an axis from `min` to `max` that has room for about `room` numbers */
type AxisNumbers = (min: number, max: number, room: number, language: 'de' | 'en') => string[]

const numbersAt =
  (write: (value: number, step: number, decimal: string) => string): AxisNumbers =>
  (min, max, room, language) => {
    const step = niceStep(max - min, room)
    const numbers: string[] = []
    for (let value = Math.ceil(min / step - 1e-9) * step; value <= max + 1e-9; value += step)
      numbers.push(write(value, step, language === 'de' ? ',' : '.'))
    return numbers
  }

export const amplitudes = numbersAt(fmt)
export const multiplesOfT = numbersAt((value, _, decimal) => fmtMultipleOfT(value, decimal))

/** What stands in the fields */
export type Fields = { f: string; g: string; T: string; a: string; b: string }

export const readNumber = parseNumber

export type InputProblem =
  | { in: 'f' | 'g'; problem: Problem | null }
  | { in: 'T' }
  | { in: 'range'; problem: 'not-numbers' | 'order' | 'too-wide' }

/** The one mistake that is said */
export const problemIn = (fields: Fields) =>
  firstProblem(tryCompile(fields.f), tryCompile(fields.g), fields) as InputProblem | null

/** What is drawn after the fields have held all of `typed`, one after the other: the last that was right */
export function drawnAfter(typed: Fields[]) {
  const { f, g, Tp, a, b } = typed.reduce(validPartsOr, DEFAULT_PARTS)
  return { f: f.tex, g: g.tex, T: Tp, a, b }
}

export const linkOf: (fields: Fields) => string = settingsToHash
export const fieldsOf: (hash: string) => Fields | null = settingsFromHash

export type Example = { name: { de: string; en: string }; f: string; g: string; a: number; b: number }

export const EXAMPLES: Example[] = PRESETS
export const exampleIn: (fields: Fields) => Example | null = matchPreset

export const insert = insertBlock

export type Player = {
  t: () => number
  isPlaying: () => boolean
  play: () => void
  pause: () => void
  setSpeed: (speed: number) => void
  setT: (t: number) => void
  glideTo: (t: number, ms: number) => void
  /** Whether the key means something to the player; `ms` is how long it glides */
  press: (key: string, options?: { shiftKey?: boolean; ms?: number }) => boolean
  end: () => void
}

export function player({ t, isPlaying, from, to }: { t: number; isPlaying: boolean; from: number; to: number }): Player {
  const range = { xmin: from, xmax: to }
  const playhead = new Playhead(t, isPlaying)
  const end = keepMoving(playhead, () => range)
  return {
    t: () => playhead.t,
    isPlaying: () => playhead.playing,
    play: () => playhead.setPlaying(true),
    pause: () => playhead.setPlaying(false),
    setSpeed: (speed) => playhead.setSpeed(speed),
    setT: (t) => playhead.setT(t),
    glideTo: (t, ms) => playhead.glideTo(t, ms),
    press: (key, { shiftKey = false, ms = 0 } = {}) => steer(playhead, { key, shiftKey }, range, ms),
    end,
  }
}

/** Frames that come only when the test says so, at the time it says */
export function framesByHand() {
  const waiting = new Map<number, FrameRequestCallback>()
  let id = 0
  beforeEach(() => {
    waiting.clear()
    vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => {
      waiting.set(++id, frame)
      return id
    })
    vi.stubGlobal('cancelAnimationFrame', (cancelled: number) => waiting.delete(cancelled))
    vi.spyOn(performance, 'now').mockReturnValue(1000)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
  return {
    run(now: number) {
      const frames = [...waiting.values()]
      waiting.clear()
      for (const frame of frames) frame(now)
    },
    areWaited: () => waiting.size > 0,
  }
}
