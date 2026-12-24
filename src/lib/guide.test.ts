import { describe, expect, it } from 'vitest'

import {
  ALREADY_BUILT,
  BUILD_UP_MS,
  buildUpProgress,
  convolvePreset,
  INTEGRATE,
  MIRROR,
  MULTIPLY,
  SHIFT,
  stepLayers,
  tWithin,
  WITH_NEXT_FRAME,
} from './guide'
import { PRESETS } from './presets'

describe('stepLayers', () => {
  it('each step begins with the picture the one before has ended with, but for its own marks', () => {
    expect(stepLayers(SHIFT, 0, 0.4)).toMatchObject({ flip: 1, shift: 0, areaOpacity: 0 })
    expect(stepLayers(SHIFT, 1, 0.4).shift).toBe(0.4)
    expect(stepLayers(MULTIPLY, 0, 0.4)).toMatchObject({ flip: 1, areaOpacity: 0, convUntilT: false })
    expect(stepLayers(MULTIPLY, 0, 0.4).shift).toBeUndefined()
  })

  it('mirrors g beside what it was before', () => {
    expect(stepLayers(MIRROR, 0.3, 0.4)).toMatchObject({ flip: 0.3, shift: 0, gBeforeMirroring: true, playhead: false })
  })

  it('shows the result only in the last step', () => {
    const shown = [MIRROR, SHIFT, MULTIPLY, INTEGRATE].map((step) => stepLayers(step, 1, 0.4).convUntilT)
    expect(shown).toEqual([false, false, false, true])
  })
})

describe('buildUpProgress', () => {
  it('goes from 0 to 1 in the time of the step', () => {
    const at = (share: number) => buildUpProgress({ step: SHIFT, start: 500 }, 500 + share * BUILD_UP_MS[SHIFT])
    expect([-1, 0, 0.5, 1, 2].map(at)).toEqual([0, 0, 0.5, 1, 1])
  })

  it('has not begun before its first frame and is at its end without movement', () => {
    expect(buildUpProgress({ step: MIRROR, start: WITH_NEXT_FRAME }, 9999)).toBe(0)
    expect(buildUpProgress({ step: MIRROR, start: ALREADY_BUILT }, 0)).toBe(1)
  })
})

describe('tWithin', () => {
  it('leaves a t that the example shows and brings back another', () => {
    const { xmin, xmax } = convolvePreset(PRESETS[9])
    expect([xmin, xmax]).toEqual([-1, 5])
    expect(tWithin({ xmin, xmax }, 5)).toBe(5)
    expect(tWithin({ xmin, xmax }, -1.2)).toBe(0.4)
    expect(tWithin({ xmin: 1, xmax: 2 }, 0)).toBe(1)
  })
})
