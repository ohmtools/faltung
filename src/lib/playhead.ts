import { ease } from './ohmtools/motion'

export const GLIDE_MS = 560

/** A store outside React: t changes with every frame, and the app must not render 60 times a second */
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
