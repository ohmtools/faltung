import { describe, expect, it } from 'vitest'

import { convolve, DEFAULT_PARTS } from './input'
import {
  ANIMATOR_LAYERS,
  between,
  dragMeans,
  fmt,
  fmtMultipleOfT,
  plotMargins,
  tFromX,
  TIMELINE,
  timelinePaths,
  toCanvasColor,
} from './plot'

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

describe('tFromX', () => {
  const r = convolve(DEFAULT_PARTS)
  const margins = plotMargins(r, ANIMATOR_LAYERS)

  it('is the t drawn at x, and the nearest end beside the axes', () => {
    const width = 400 + margins.L + margins.R
    expect(tFromX(r, margins, width, margins.L + 100)).toBeCloseTo(-1)
    expect(tFromX(r, margins, width, 0)).toBe(-2)
    expect(tFromX(r, margins, width, width)).toBe(2)
  })
})

describe('between', () => {
  it('glides from one range to the other', () => {
    expect([0, 0.5, 1].map((share) => between([0, 1], [-2, 5], share))).toEqual([[0, 1], [-1, 3], [-2, 5]])
  })
})

describe('dragMeans', () => {
  it('moves t only when the finger goes sideways', () => {
    expect(dragMeans(-7, 3)).toBe('move t')
    expect(dragMeans(7, 8)).toBeUndefined()
    expect(dragMeans(8, -11)).toBe('scroll')
  })

  it('waits until the finger has gone a little', () => {
    expect(dragMeans(6, 0)).toBeUndefined()
    expect(dragMeans(0, 10)).toBeUndefined()
  })
})

describe('timelinePaths', () => {
  it('draw the triangle of rectangle ∗ rectangle over the whole width', () => {
    const { line, fill } = timelinePaths(convolve(DEFAULT_PARTS))
    const points = [...line.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)])
    expect(points[0]).toEqual([0, 40])
    expect(points.at(-1)).toEqual([TIMELINE.width, 40])
    const [xOfTop, top] = points.reduce((a, b) => (b[1] < a[1] ? b : a))
    expect(xOfTop).toBe(TIMELINE.width / 2)
    expect(top).toBeGreaterThan(0)
    expect(fill).toBe(`${line}L1000 40L0 40Z`)
  })
})
