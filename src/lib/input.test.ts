import { describe, expect, it } from 'vitest'

import { convAt } from './convolution'
import { convolve, DEFAULT_PARTS, firstProblem, rangeProblem, tryCompile, validPartsOr } from './input'
import { DEFAULT_SETTINGS, type Settings } from './presets'

const problemIn = (patch: Partial<Settings>) => {
  const s = { ...DEFAULT_SETTINGS, ...patch }
  return firstProblem(tryCompile(s.f), tryCompile(s.g), s)
}

describe('tryCompile', () => {
  it('gives the formula or what is wrong with it', () => {
    expect(tryCompile('2t')).toMatchObject({ ok: true, c: { tex: expect.any(String) } })
    expect(tryCompile('foo')).toEqual({ ok: false, problem: { kind: 'unknown-symbol', name: 'foo' } })
  })
})

describe('rangeProblem', () => {
  it('accepts a range up to 200 T wide, with a decimal comma, too', () => {
    expect(rangeProblem({ a: '-1,5', b: '2.5' })).toBeNull()
    expect(rangeProblem({ a: '-100', b: '100' })).toBeNull()
  })

  it('says what is wrong with another', () => {
    expect(rangeProblem({ a: '', b: '2' })).toBe('not-numbers')
    expect(rangeProblem({ a: '-2', b: 'Infinity' })).toBe('not-numbers')
    expect(rangeProblem({ a: '2', b: '2' })).toBe('order')
    expect(rangeProblem({ a: '-100', b: '100.5' })).toBe('too-wide')
  })
})

describe('validPartsOr', () => {
  const last = validPartsOr(DEFAULT_PARTS, { f: 't', g: '2t', T: '3', a: '-4', b: '5' })

  it('takes over everything that is valid', () => {
    expect(last).toMatchObject({ Tp: 3, a: -4, b: 5 })
    expect(last.f.tex).not.toBe(DEFAULT_PARTS.f.tex)
  })

  it('keeps the last valid formula, period and range, each on its own', () => {
    const next = validPartsOr(last, { f: 't +', g: 't^2', T: '0', a: '1', b: '-1' })
    expect(next.f).toBe(last.f)
    expect(next.g).not.toBe(last.g)
    expect(next).toMatchObject({ Tp: 3, a: -4, b: 5 })
  })

  it('never takes one end of a range whose other end is wrong', () => {
    expect(validPartsOr(last, { ...DEFAULT_SETTINGS, a: '-1', b: '' })).toMatchObject({ a: -4, b: 5 })
  })

  it('refuses an infinite period', () => {
    expect(validPartsOr(last, { ...DEFAULT_SETTINGS, T: 'Infinity' }).Tp).toBe(3)
  })
})

describe('convolve', () => {
  it('reads the range in multiples of T', () => {
    const result = convolve(validPartsOr(DEFAULT_PARTS, { ...DEFAULT_SETTINGS, T: '2', a: '-1', b: '3' }))
    expect(result).toMatchObject({ Tp: 2, xmin: -2, xmax: 6 })
    expect(convAt(result, 1)).toBeCloseTo(1, 1)
  })
})

describe('firstProblem', () => {
  it('is null when everything can be computed', () => {
    expect(problemIn({})).toBeNull()
  })

  it('names the first of f, g, T and range', () => {
    const wrong = { f: 'y', g: '', T: '-1', a: 'x' }
    expect(problemIn(wrong)).toEqual({ in: 'f', problem: { kind: 'unknown-symbol', name: 'y' } })
    expect(problemIn({ ...wrong, f: 't' })).toEqual({ in: 'g', problem: { kind: 'empty' } })
    expect(problemIn({ ...wrong, f: 't', g: 't' })).toEqual({ in: 'T' })
    expect(problemIn({ a: 'x' })).toEqual({ in: 'range', problem: 'not-numbers' })
  })
})
