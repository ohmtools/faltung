import { describe, expect, it } from 'vitest'

import { fmt, fmtMultipleOfT, toCanvasColor } from './plot'

const rgba = (s: string) => s.match(/[\d.]+/g)!.map(Number)

describe('toCanvasColor', () => {
  it('converts oklch to sRGB, because not every canvas understands oklch', () => {
    expect(toCanvasColor('oklch(1 0 0)')).toBe('rgba(255, 255, 255, 1)')
    expect(rgba(toCanvasColor('oklch(0.145 0 0)'))).toEqual([10, 10, 10, 1])
    const tailwindRed600 = 'oklch(0.577 0.245 27.325)'
    const [r, g, b] = rgba(toCanvasColor(tailwindRed600))
    expect(Math.abs(r - 0xe7) + Math.abs(g - 0x00) + Math.abs(b - 0x0b)).toBeLessThanOrEqual(3)
    const tailwindBlue600 = 'oklch(0.546 0.245 262.881)'
    const [r2, g2, b2] = rgba(toCanvasColor(tailwindBlue600))
    expect(Math.abs(r2 - 0x15) + Math.abs(g2 - 0x5d) + Math.abs(b2 - 0xfc)).toBeLessThanOrEqual(3)
  })

  it('keeps transparency', () => {
    expect(rgba(toCanvasColor('oklch(1 0 0 / 10%)'))[3]).toBeCloseTo(0.1)
    expect(rgba(toCanvasColor('oklch(0.828 0.189 84.429 / 0.5)'))[3]).toBeCloseTo(0.5)
  })

  it('replaces the opacity on request', () => {
    expect(rgba(toCanvasColor('oklch(0.808 0.114 19.571)', 0.45))[3]).toBeCloseTo(0.45)
    expect(rgba(toCanvasColor('oklch(1 0 0 / 10%)', 1))[3]).toBe(1)
  })

  it('leaves other colours unchanged', () => {
    expect(toCanvasColor('#ff0000')).toBe('#ff0000')
    expect(toCanvasColor('rgb(1, 2, 3)')).toBe('rgb(1, 2, 3)')
  })
})

describe('numbers on the axes', () => {
  it('use the decimal separator of the language and a real minus sign', () => {
    expect(fmt(0.8, 0.2)).toBe('0.8')
    expect(fmt(0.8, 0.2, ',')).toBe('0,8')
    expect(fmt(-0.25, 0.05, ',')).toBe('−0,25')
    expect(fmt(2, 1, ',')).toBe('2')
  })

  it('write multiples of T as a fraction, else with the decimal separator', () => {
    expect(fmtMultipleOfT(0)).toBe('0')
    expect(fmtMultipleOfT(1, ',')).toBe('T')
    expect(fmtMultipleOfT(-1.5, ',')).toBe('−3T/2')
    expect(fmtMultipleOfT(0.2, ',')).toBe('0,2T')
    expect(fmtMultipleOfT(0.2)).toBe('0.2T')
  })
})
