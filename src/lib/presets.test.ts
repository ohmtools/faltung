import { describe, expect, it } from 'vitest'

import { bind, compileFormula } from './formula'
import {
  DEFAULT_SETTINGS,
  GUIDE_PRESET,
  matchPreset,
  parseNumber,
  PRESETS,
  settingsFromHash,
  settingsToHash,
  withPreset,
} from './presets'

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

describe('withPreset', () => {
  it('takes over the functions and the range, not T', () => {
    const s = withPreset({ ...DEFAULT_SETTINGS, T: '2' }, PRESETS[3])
    expect(matchPreset(s)).toBe(PRESETS[3])
    expect(s.T).toBe('2')
  })
})

describe('the settings in the address', () => {
  it('come back as they were typed, whatever characters they contain', () => {
    const typed = { f: 't>0 && t<T ? 50% : δ(t)', g: 'a+b=c#&f=1', T: '0,5', a: ' −2', b: '' }
    expect(settingsFromHash(settingsToHash(typed))).toEqual(typed)
  })

  it('may leave out T and the range', () => {
    expect(settingsFromHash('#f=t&g=2t')).toEqual({ ...DEFAULT_SETTINGS, f: 't', g: '2t' })
  })

  it('are none without both functions', () => {
    for (const hash of ['', '#', '#f=t', '#g=t&T=1']) expect(settingsFromHash(hash)).toBeNull()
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
