import { afterEach, describe, expect, it, vi } from 'vitest'

import { bind, compileFormula, FormulaError, SCOPE_REGULAR, setPulseHalfWidth } from './formula'

const ev = (src: string, x: number, T = 1) => compileFormula(src).evaluate(x, T, SCOPE_REGULAR)

function problem(src: string) {
  try {
    compileFormula(src)
  } catch (e) {
    if (e instanceof FormulaError) return e.problem
    throw e
  }
  return null
}

afterEach(() => vi.unstubAllGlobals())

describe('compileFormula', () => {
  it('evaluates the basic functions', () => {
    expect(ev('rect(t/T)', 0)).toBe(1)
    expect(ev('rect(t/T)', 0.5)).toBe(0.5)
    expect(ev('rect(t/T)', 0.7)).toBe(0)
    expect(ev('tri(t)', 0.25)).toBeCloseTo(0.75)
    expect(ev('sigma(t)', -0.1)).toBe(0)
    expect(ev('u(t)', 0)).toBe(1)
    expect(ev('sinc(t)', 0)).toBe(1)
  })

  it('understands implicit multiplication and powers', () => {
    expect(ev('2t', 3)).toBe(6)
    expect(ev('exp(-2t/T)', 1, 2)).toBeCloseTo(Math.exp(-1))
    expect(ev('exp(-8(t/T)^2)', 0.5)).toBeCloseTo(Math.exp(-2))
    expect(ev('sin(2pi t/T)', 0.25)).toBeCloseTo(1)
    expect(ev('3T/4', 0, 2)).toBeCloseTo(1.5)
  })

  it('turns comparisons and conditions into numbers', () => {
    expect(ev('(t>0)*(t<T)*t/T', 0.5)).toBeCloseTo(0.5)
    expect(ev('(t>0)*(t<T)*t/T', 1.5)).toBe(0)
    expect(ev('0 < t < T', 0.5)).toBe(1)
    expect(ev('0 < t < T', 2)).toBe(0)
    expect(ev('t > 0 ? t : -t', -3)).toBe(3)
    expect(ev('t > 0 and t < 1', 0.5)).toBe(1)
    expect(ev('t > 0 && t < 1', 2)).toBe(0)
  })

  it('accepts Unicode notation', () => {
    expect(ev('σ(τ)·2', 1)).toBe(2)
    expect(ev('−π', 0)).toBeCloseTo(-Math.PI)
  })

  it('gives 0 instead of NaN and Infinity', () => {
    expect(ev('1/t', 0)).toBe(0)
    expect(ev('sqrt(t)', -1)).toBe(0)
  })

  it('rejects what it does not know while compiling, not only when drawing', () => {
    expect(() => compileFormula('foo(t)')).toThrow(FormulaError)
    expect(problem('y')).toEqual({ kind: 'unknown-symbol', name: 'y' })
    expect(() => compileFormula('t +')).toThrow(FormulaError)
    expect(() => compileFormula('')).toThrow(FormulaError)
    expect(() => compileFormula('"abc"')).toThrow(FormulaError)
    expect(() => compileFormula('a = 3')).toThrow(FormulaError)
    expect(() => compileFormula('constructor')).toThrow(FormulaError)
    expect(problem('rect')).toEqual({ kind: 'needs-argument', name: 'rect' })
    expect(problem('rect(t, 2)')).toEqual({ kind: 'arity', name: 'rect', min: 1, max: 1 })
    expect(problem('t +')).toMatchObject({ kind: 'syntax' })
    expect(problem('')).toEqual({ kind: 'empty' })
  })

  it('detects Dirac impulses and leaves them out of the regular part', () => {
    expect(compileFormula('delta(t) - delta(t-T)').hasImpulses).toBe(true)
    expect(compileFormula('rect(t)').hasImpulses).toBe(false)
    const d = bind(compileFormula('delta(t)'), 1)
    expect(d.withoutImpulses(0)).toBe(0)
  })

  it('reads the pulse width at each call, even in a constant like delta(0)', () => {
    const d = bind(compileFormula('delta(0)'), 1)
    setPulseHalfWidth(0.5)
    expect(d.impulsesAsPulses(0)).toBe(2)
    setPulseHalfWidth(0.1)
    expect(d.impulsesAsPulses(0)).toBe(10)
  })

  it('never evaluates source text, which the Content-Security-Policy blocks', () => {
    const blocked = vi.fn(() => {
      throw new EvalError('blocked by the Content-Security-Policy')
    })
    vi.stubGlobal('eval', blocked)
    vi.stubGlobal('Function', blocked)
    const value = ev('0 < t < T ? sin(2pi t/T)^2 : max(t, -2)', 0.25)
    vi.unstubAllGlobals()
    expect(value).toBeCloseTo(1)
    expect(blocked).not.toHaveBeenCalled()
  })

  it('writes LaTeX', () => {
    expect(compileFormula('rect(t/T)').tex).toContain('\\operatorname{rect}')
    expect(compileFormula('delta(tau)').tex).toContain('\\delta')
  })

  it('writes t and T in italics, not upright as mathjs does for the units tonne and tesla', () => {
    expect(compileFormula('delta(t-T)').tex).not.toContain('mathrm')
  })
})
