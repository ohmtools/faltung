import { describe, expect, it } from 'vitest'

import { computeConvolution, convAt, findImpulses } from './convolution'
import { bind, compileFormula } from './formula'

const fn = (src: string, T = 1) => bind(compileFormula(src), T)

describe('computeConvolution', () => {
  it('gives T·tri(t/T) for rectangle ∗ rectangle', () => {
    for (const T of [1, 2]) {
      const r = computeConvolution(fn('rect(t/T)', T), fn('rect(t/T)', T), T, -2 * T, 2 * T)
      expect(r.convInT).toBe(true)
      expect(convAt(r, 0)).toBeCloseTo(T, 2)
      expect(convAt(r, 0.5 * T)).toBeCloseTo(0.5 * T, 2)
      expect(convAt(r, 1.5 * T)).toBeCloseTo(0, 6)
    }
  })

  it('gives gauss(t/√2)/√2 for Gaussian ∗ Gaussian', () => {
    const r = computeConvolution(fn('gauss(t)'), fn('gauss(t)'), 1, -3, 3)
    expect(convAt(r, 0)).toBeCloseTo(1 / Math.SQRT2, 3)
    expect(convAt(r, 1)).toBeCloseTo(Math.exp(-Math.PI / 2) / Math.SQRT2, 3)
  })

  it('gives an exact rectangle on [0, T) for step ∗ Dirac pair', () => {
    const r = computeConvolution(fn('sigma(t)'), fn('delta(t) - delta(t-T)'), 1, -1.5, 2.5)
    expect(r.convInT).toBe(false)
    expect(r.gImp).toHaveLength(2)
    expect(r.gImp[0].p).toBeCloseTo(0, 6)
    expect(r.gImp[0].w).toBeCloseTo(1, 6)
    expect(r.gImp[1].p).toBeCloseTo(1, 6)
    expect(r.gImp[1].w).toBeCloseTo(-1, 6)
    expect(convAt(r, -0.5)).toBeCloseTo(0, 6)
    expect(convAt(r, 0.5)).toBeCloseTo(1, 6)
    expect(convAt(r, 1.5)).toBeCloseTo(0, 6)
  })

  it('gives an impulse at the sum of the positions for Dirac ∗ Dirac', () => {
    const r = computeConvolution(fn('2delta(t-0.5)'), fn('delta(t-1)'), 1, -1, 3)
    expect(r.convImp).toHaveLength(1)
    expect(r.convImp[0].p).toBeCloseTo(1.5, 6)
    expect(r.convImp[0].w).toBeCloseTo(2, 6)
  })

  it('integrates beyond the plotted range, where the functions may still overlap', () => {
    const r = computeConvolution(fn('rect(t-3)'), fn('rect(t+3)'), 1, -1, 1)
    expect(convAt(r, 0)).toBeCloseTo(1, 2)
  })

  it('keeps the y range tight: 0 at the bottom, a little room at the top for the playhead dot', () => {
    const r = computeConvolution(fn('rect(t)'), fn('rect(t)'), 1, -2, 2)
    expect(r.ymin).toBe(0)
    expect(r.ymax).toBeGreaterThan(1)
    expect(r.ymax).toBeLessThan(1.1)
    expect(r.cmin).toBe(0)
    expect(r.cmax).toBeGreaterThan(1)
    expect(r.cmax).toBeLessThan(1.1)
  })

  it('extends the y range below 0 when something is negative', () => {
    const r = computeConvolution(fn('sin(2pi t)*(abs(t)<2)'), fn('rect(2t)'), 1, -3, 3)
    expect(r.ymin).toBeLessThan(-1)
    expect(r.cmin).toBeLessThan(0)
  })
})

describe('findImpulses', () => {
  it('samples pulses wide enough to weigh compressed impulses like delta(2t) correctly', () => {
    for (const k of [1, 2, 4]) {
      const [impulse] = findImpulses(fn(`delta(${k}t-${k}/3)`), -2, 0.01, 401)
      expect(impulse.p).toBeCloseTo(1 / 3, 6)
      expect(impulse.w).toBeCloseTo(1 / k, 6)
    }
  })
})
