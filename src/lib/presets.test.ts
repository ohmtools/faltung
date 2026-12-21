import { describe, expect, it } from 'vitest'

import { bind, compileFormula } from './formula'
import { DEFAULT_SETTINGS, GUIDE_PRESET, matchPreset, parseNumber, PRESETS } from './presets'

describe('matchPreset', () => {
  it('recognises an example whatever T is and however its numbers are written', () => {
    const p = PRESETS[1]
    expect(matchPreset({ f: p.f, g: p.g, T: '2', a: String(p.a).replace('.', ','), b: String(p.b) })).toBe(p)
    expect(matchPreset(DEFAULT_SETTINGS)).toBe(PRESETS[0])
  })

  it('gives null for functions of your own', () => {
    expect(matchPreset({ ...DEFAULT_SETTINGS, g: 'tri(t/T)' })).toBeNull()
  })
})

describe('parseNumber', () => {
  it('reads a decimal comma and a typographic minus', () => {
    expect(parseNumber(' −1,5 ')).toBe(-1.5)
  })
})

describe('GUIDE_PRESET', () => {
  it('has an asymmetric g, so that mirroring it can be seen', () => {
    const g = bind(compileFormula(GUIDE_PRESET.g), 1).withoutImpulses
    expect(g(0.5)).not.toBeCloseTo(g(-0.5), 1)
  })
})
