import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { easeInOut } from './ohmtools/motion'
import { keepMoving, Playhead, steer } from './playhead'

let scheduled: Map<number, FrameRequestCallback>

beforeEach(() => {
  scheduled = new Map()
  let id = 0
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => {
    scheduled.set(++id, frame)
    return id
  })
  vi.stubGlobal('cancelAnimationFrame', (cancelled: number) => scheduled.delete(cancelled))
})
afterEach(() => vi.unstubAllGlobals())

function runFrame(now: number) {
  const frames = [...scheduled.values()]
  scheduled.clear()
  for (const frame of frames) frame(now)
}

describe('glideTo', () => {
  it('pauses and arrives exactly at its target', () => {
    const playhead = new Playhead(0, true)
    playhead.glideTo(2, 100)
    expect(playhead.playing).toBe(false)
    runFrame(performance.now() + 1000)
    expect(playhead.t).toBe(2)
    expect(scheduled.size).toBe(0)
  })

  it('starts where it is although the first frame can be older than the call', () => {
    const playhead = new Playhead(0)
    playhead.glideTo(2, 100, easeInOut)
    runFrame(performance.now() - 10)
    expect(playhead.t).toBe(0)
  })

  it('jumps at once when it takes 0 ms, as with reduced motion', () => {
    const playhead = new Playhead(0)
    playhead.glideTo(2, 0)
    expect(playhead.t).toBe(2)
  })

  it('stops as soon as t is set, so that dragging does not fight the glide', () => {
    const playhead = new Playhead(0)
    playhead.glideTo(2, 100)
    playhead.setT(-1)
    runFrame(performance.now() + 1000)
    expect(playhead.t).toBe(-1)
  })
})

describe('keepMoving', () => {
  const range = { xmin: 0, xmax: 12 }

  it('sweeps the range in 12 s, faster with a higher speed', () => {
    const playhead = new Playhead(0, true)
    keepMoving(playhead, () => range)
    runFrame(1000)
    expect(playhead.t).toBe(0)
    runFrame(1050)
    expect(playhead.t).toBeCloseTo(0.05)
    playhead.setSpeed(4)
    runFrame(1100)
    expect(playhead.t).toBeCloseTo(0.25)
    expect(scheduled.size).toBe(1)
  })

  it('starts again after the end', () => {
    const playhead = new Playhead(11.99, true)
    keepMoving(playhead, () => range)
    runFrame(1000)
    runFrame(1050)
    expect(playhead.t).toBe(0)
  })

  it('goes on from where it was after a break', () => {
    const playhead = new Playhead(0, true)
    keepMoving(playhead, () => range)
    runFrame(1000)
    runFrame(60_000)
    expect(playhead.t).toBeCloseTo(0.064)
    playhead.setPlaying(false)
    runFrame(60_050)
    expect(scheduled.size).toBe(0)
    playhead.setPlaying(true)
    runFrame(90_000)
    runFrame(90_010)
    expect(playhead.t).toBeCloseTo(0.074)
  })

  it('stands still while paused and once it has ended', () => {
    const playhead = new Playhead(1)
    const end = keepMoving(playhead, () => range)
    expect(scheduled.size).toBe(0)
    playhead.setPlaying(true)
    expect(scheduled.size).toBe(1)
    end()
    playhead.setSpeed(2)
    expect(scheduled.size).toBe(0)
    expect(playhead.t).toBe(1)
  })
})

describe('steer', () => {
  const range = { xmin: 0, xmax: 10 }
  const press = (playhead: Playhead, key: string, shiftKey = false) => steer(playhead, { key, shiftKey }, range, 0)

  it('plays and pauses with the space bar and k', () => {
    const playhead = new Playhead()
    expect(press(playhead, ' ')).toBe(true)
    expect(playhead.playing).toBe(true)
    expect(press(playhead, 'k')).toBe(true)
    expect(playhead.playing).toBe(false)
  })

  it('steps with the arrows, further with shift, and never out of the range', () => {
    const playhead = new Playhead(5, true)
    press(playhead, 'ArrowRight')
    expect(playhead.playing).toBe(false)
    expect(playhead.t).toBeCloseTo(5.1)
    press(playhead, 'ArrowLeft', true)
    expect(playhead.t).toBeCloseTo(4.6)
    playhead.setT(9.95)
    press(playhead, 'ArrowRight')
    expect(playhead.t).toBe(10)
  })

  it('goes to the ends with Home and End', () => {
    const playhead = new Playhead(5)
    press(playhead, 'End')
    expect(playhead.t).toBe(10)
    press(playhead, 'Home')
    expect(playhead.t).toBe(0)
  })

  it('leaves other keys to the page', () => {
    const playhead = new Playhead(5)
    expect(press(playhead, 'ArrowUp')).toBe(false)
    expect(playhead.t).toBe(5)
  })
})
