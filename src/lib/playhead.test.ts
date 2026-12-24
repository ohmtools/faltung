import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { easeInOut } from './ohmtools/motion'
import { Playhead } from './playhead'

describe('glideTo', () => {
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
