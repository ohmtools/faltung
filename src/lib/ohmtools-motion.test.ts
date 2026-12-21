import { describe, expect, it } from 'vitest'

import { cubicBezier, ease } from './ohmtools/motion'

describe('cubicBezier', () => {
  it('starts at 0 and ends at 1', () => {
    expect(ease(0)).toBe(0)
    expect(ease(1)).toBe(1)
    expect(ease(-1)).toBe(0)
    expect(ease(2)).toBe(1)
  })

  it('never goes back, starts fast and arrives gently', () => {
    let last = 0
    for (let i = 1; i <= 100; i++) {
      const y = ease(i / 100)
      expect(y).toBeGreaterThanOrEqual(last)
      last = y
    }
    expect(ease(0.25)).toBeGreaterThan(0.5)
    expect(ease(0.9)).toBeGreaterThan(0.99)
  })

  it('is the straight line for a linear curve', () => {
    const linear = cubicBezier(1 / 3, 1 / 3, 2 / 3, 2 / 3)
    for (const x of [0.1, 0.37, 0.5, 0.92]) expect(linear(x)).toBeCloseTo(x, 6)
  })
})
