import { describe, expect, it } from 'vitest'

import { atShare, shareOf } from './range'

const range = { xmin: -1, xmax: 3 }

describe('shareOf', () => {
  it('goes from 0 at the start to 1 at the end and never beyond', () => {
    expect([-1, 0, 3].map((t) => shareOf(range, t))).toEqual([0, 0.25, 1])
    expect([-5, 5].map((t) => shareOf(range, t))).toEqual([0, 1])
  })
})

describe('atShare', () => {
  it('is the way back', () => {
    expect([0, 0.25, 1].map((share) => atShare(range, share))).toEqual([-1, 0, 3])
  })

  it('keeps t at the same place when the range changes', () => {
    expect(atShare({ xmin: 0, xmax: 8 }, shareOf(range, 1))).toBe(4)
  })
})
