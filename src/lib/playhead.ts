import { ease } from './ohmtools/motion'
import type { Range } from './range'

export const GLIDE_MS = 560
const SWEEP_MS_AT_SPEED_1 = 12000
/** After a break, as in a hidden tab, t goes on from where it was */
const LONGEST_FRAME_MS = 64

/**
 * A store outside React: t changes with every frame, and the app must not render 60 times a second.
 * Rendering reads it only through `useSyncExternalStore`: the React Compiler may cache another read.
 */
export class Playhead {
  t: number
  playing: boolean
  speed = 1
  private listeners = new Set<() => void>()

  constructor(t = 0, playing = false) {
    this.t = t
    this.playing = playing
  }

  subscribe = (l: () => void) => {
    this.listeners.add(l)
    return () => {
      this.listeners.delete(l)
    }
  }

  private emit() {
    for (const l of this.listeners) l()
  }

  private glideFrame = 0

  setT(t: number) {
    cancelAnimationFrame(this.glideFrame)
    this.put(t)
  }

  private put(t: number) {
    if (t === this.t) return
    this.t = t
    this.emit()
  }

  glideTo(t: number, ms: number, curve: (x: number) => number = ease) {
    this.setPlaying(false)
    cancelAnimationFrame(this.glideFrame)
    if (ms <= 0) return this.put(t)
    const from = this.t
    const start = performance.now()
    const frame = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - start) / ms))
      this.put(from + (t - from) * curve(k))
      if (k < 1) this.glideFrame = requestAnimationFrame(frame)
    }
    this.glideFrame = requestAnimationFrame(frame)
  }

  setPlaying(p: boolean) {
    if (p === this.playing) return
    this.playing = p
    this.emit()
  }

  setSpeed(s: number) {
    this.speed = s
    this.emit()
  }

  step(fractionOfRange: number, min: number, max: number) {
    this.setPlaying(false)
    this.setT(Math.min(max, Math.max(min, this.t + fractionOfRange * (max - min))))
  }

  getT = () => this.t
  getPlaying = () => this.playing
  getSpeed = () => this.speed
}

/** Moves t while the playhead plays, from the end back to the start; returns what ends that */
export function keepMoving(playhead: Playhead, range: () => Range): () => void {
  let scheduled = 0
  let last = 0
  const frame = (now: number) => {
    if (!playhead.playing) {
      scheduled = 0
      return
    }
    if (last) {
      const { xmin, xmax } = range()
      const ms = Math.min(LONGEST_FRAME_MS, now - last)
      const t = playhead.t + ((xmax - xmin) * ms * playhead.speed) / SWEEP_MS_AT_SPEED_1
      playhead.setT(t > xmax ? xmin : t)
    }
    last = now
    scheduled = requestAnimationFrame(frame)
  }
  const start = () => {
    if (!playhead.playing || scheduled) return
    last = 0
    scheduled = requestAnimationFrame(frame)
  }
  const unsubscribe = playhead.subscribe(start)
  start()
  return () => {
    unsubscribe()
    cancelAnimationFrame(scheduled)
  }
}

const STEP = 0.01
const STEP_WITH_SHIFT = 0.05

/** Whether the key means something to the playhead */
export function steer(
  playhead: Playhead,
  { key, shiftKey }: Pick<KeyboardEvent, 'key' | 'shiftKey'>,
  { xmin, xmax }: Range,
  glideMs: number,
): boolean {
  const step = shiftKey ? STEP_WITH_SHIFT : STEP
  switch (key) {
    case ' ':
    case 'k':
      playhead.setPlaying(!playhead.playing)
      return true
    case 'ArrowLeft':
      playhead.step(-step, xmin, xmax)
      return true
    case 'ArrowRight':
      playhead.step(step, xmin, xmax)
      return true
    case 'Home':
      playhead.glideTo(xmin, glideMs)
      return true
    case 'End':
      playhead.glideTo(xmax, glideMs)
      return true
    default:
      return false
  }
}
