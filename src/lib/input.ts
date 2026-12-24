import { computeConvolution, type ConvolutionResult } from './convolution'
import { bind, compileFormula, FormulaError, type CompiledFormula, type FormulaProblem } from './formula'
import { DEFAULT_SETTINGS, parseNumber, type Settings } from './presets'

const WIDEST_RANGE = 200

/** `problem` is null when the formula fails for a reason that `FormulaProblem` does not know */
export type Compiled = { ok: true; c: CompiledFormula } | { ok: false; problem: FormulaProblem | null }

export function tryCompile(src: string): Compiled {
  try {
    return { ok: true, c: compileFormula(src) }
  } catch (e) {
    return { ok: false, problem: e instanceof FormulaError ? e.problem : null }
  }
}

export function isPositive(number: string): boolean {
  return parseNumber(number) > 0
}

export type RangeProblem = 'not-numbers' | 'order' | 'too-wide'

export function rangeProblem({ a, b }: Pick<Settings, 'a' | 'b'>): RangeProblem | null {
  const [from, to] = [parseNumber(a), parseNumber(b)]
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 'not-numbers'
  if (to <= from) return 'order'
  return to - from > WIDEST_RANGE ? 'too-wide' : null
}

export type Parts = { f: CompiledFormula; g: CompiledFormula; Tp: number; a: number; b: number }

export const DEFAULT_PARTS: Parts = {
  f: compileFormula(DEFAULT_SETTINGS.f),
  g: compileFormula(DEFAULT_SETTINGS.g),
  Tp: parseNumber(DEFAULT_SETTINGS.T),
  a: parseNumber(DEFAULT_SETTINGS.a),
  b: parseNumber(DEFAULT_SETTINGS.b),
}

/** What is wrong in `s` stays as it was in `last`; the range counts as one */
export function validPartsOr(last: Parts, s: Settings): Parts {
  const [f, g] = [tryCompile(s.f), tryCompile(s.g)]
  const Tp = parseNumber(s.T)
  const { a, b } = rangeProblem(s) ? last : { a: parseNumber(s.a), b: parseNumber(s.b) }
  return {
    f: f.ok ? f.c : last.f,
    g: g.ok ? g.c : last.g,
    Tp: Number.isFinite(Tp) && Tp > 0 ? Tp : last.Tp,
    a,
    b,
  }
}

export function convolve(p: Parts): ConvolutionResult {
  return computeConvolution(bind(p.f, p.Tp), bind(p.g, p.Tp), p.Tp, p.a * p.Tp, p.b * p.Tp)
}

export type InputProblem =
  | { in: 'f' | 'g'; problem: FormulaProblem | null }
  | { in: 'T' }
  | { in: 'range'; problem: RangeProblem }

/** There is room for one message: that of the field furthest to the left */
export function firstProblem(f: Compiled, g: Compiled, s: Settings): InputProblem | null {
  if (!f.ok) return { in: 'f', problem: f.problem }
  if (!g.ok) return { in: 'g', problem: g.problem }
  if (!isPositive(s.T)) return { in: 'T' }
  const problem = rangeProblem(s)
  return problem && { in: 'range', problem }
}
