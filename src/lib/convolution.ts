import { setPulseHalfWidth, type BoundFn } from './formula'

export type Impulse = { p: number; w: number }

export type ConvolutionResult = {
  f: BoundFn
  g: BoundFn
  Tp: number
  xmin: number
  xmax: number
  intervals: number
  h: number
  conv: Float64Array
  fImp: Impulse[]
  gImp: Impulse[]
  convImp: Impulse[]
  /** Without impulses f∗g has the unit amplitude·time, so its axis counts in multiples of T. */
  convInT: boolean
  cScale: number
  ymin: number
  ymax: number
  cmin: number
  cmax: number
}

export function findImpulses(fn: BoundFn, start: number, h: number, count: number): Impulse[] {
  setPulseHalfWidth(4 * h)
  const out: Impulse[] = []
  let sum = 0
  let moment = 0
  let insidePulse = false
  const endPulse = () => {
    const area = sum * h
    const centroid = moment / sum
    if (insidePulse && Math.abs(area) > 1e-9) out.push({ p: centroid, w: area })
    sum = 0
    moment = 0
    insidePulse = false
  }
  for (let m = 0; m < count; m++) {
    const x = start + m * h
    const d = fn.impulsesAsPulses(x) - fn.withoutImpulses(x)
    if (Math.abs(d) > 1e-9) {
      sum += d
      moment += d * x
      insidePulse = true
    } else endPulse()
  }
  endPulse()
  return out
}

export function computeConvolution(
  f: BoundFn,
  g: BoundFn,
  Tp: number,
  xmin: number,
  xmax: number,
  intervals = 1000,
): ConvolutionResult {
  const span = xmax - xmin
  const h = span / intervals
  const margin = 2 * span
  const a = xmin - margin
  const N = Math.round((span + 2 * margin) / h) + 1
  const F = new Float64Array(N)
  for (let i = 0; i < N; i++) F[i] = f.withoutImpulses(a + i * h)
  // G[k + N−1−i] = g(t_k − τ_i)
  const c = xmin - a - (N - 1) * h
  const G = new Float64Array(intervals + N)
  for (let m = 0; m < intervals + N; m++) G[m] = g.withoutImpulses(c + m * h)
  const fImp = f.hasImpulses ? findImpulses(f, a, h, N) : []
  const gImp = g.hasImpulses ? findImpulses(g, c, h, intervals + N) : []

  const conv = new Float64Array(intervals + 1)
  for (let i = 0; i < N; i++) {
    const fi = F[i]
    if (fi === 0) continue
    const base = N - 1 - i
    for (let k = 0; k <= intervals; k++) conv[k] += fi * G[k + base]
  }
  for (let k = 0; k <= intervals; k++) conv[k] *= h
  for (const d of gImp) for (let k = 0; k <= intervals; k++) conv[k] += d.w * f.withoutImpulses(xmin + k * h - d.p)
  for (const d of fImp) for (let k = 0; k <= intervals; k++) conv[k] += d.w * g.withoutImpulses(xmin + k * h - d.p)
  const convImp: Impulse[] = []
  for (const p of fImp) for (const q of gImp) convImp.push({ p: p.p + q.p, w: p.w * q.w })

  const convInT = !fImp.length && !gImp.length
  const cScale = convInT ? Tp : 1

  let lo = 0
  let hi = 0
  const ext = (v: number) => {
    lo = Math.min(lo, v)
    hi = Math.max(hi, v)
  }
  let fLo = 0
  let fHi = 0
  let gLo = 0
  let gHi = 0
  const i0 = Math.round((xmin - a) / h)
  const i1 = Math.round((xmax - a) / h)
  for (let i = i0; i <= i1; i++) {
    fLo = Math.min(fLo, F[i])
    fHi = Math.max(fHi, F[i])
  }
  for (let m = 0; m < intervals + N; m++) {
    const u = c + m * h
    if (u >= -span && u <= span) {
      gLo = Math.min(gLo, G[m])
      gHi = Math.max(gHi, G[m])
    }
  }
  ext(fLo)
  ext(fHi)
  ext(gLo)
  ext(gHi)
  let cLo = 0
  let cHi = 0
  for (let k = 0; k <= intervals; k++) {
    const v = conv[k] / cScale
    cLo = Math.min(cLo, v)
    cHi = Math.max(cHi, v)
  }
  for (const d of convImp) {
    if (d.p < xmin || d.p > xmax) continue
    cLo = Math.min(cLo, d.w / cScale)
    cHi = Math.max(cHi, d.w / cScale)
  }
  ext(cLo)
  ext(cHi)
  for (const d of fImp) {
    if (d.p >= xmin && d.p <= xmax) ext(d.w)
    ext(d.w * gLo)
    ext(d.w * gHi)
  }
  for (const d of gImp) {
    ext(d.w)
    ext(d.w * fLo)
    ext(d.w * fHi)
  }
  if (hi - lo < 1e-9) hi = lo + 1
  if (cHi - cLo < 1e-9) cHi = cLo + 1
  const pad = (hi - lo) * 0.05
  const cPad = (cHi - cLo) * 0.05

  return {
    f, g, Tp, xmin, xmax, intervals, h, conv, fImp, gImp, convImp, convInT, cScale,
    ymax: hi + pad,
    ymin: lo < 0 ? lo - pad : 0,
    cmax: cHi + cPad,
    cmin: cLo < 0 ? cLo - cPad : 0,
  }
}

export function convAt(r: ConvolutionResult, t: number): number {
  const p = (t - r.xmin) / r.h
  const k = Math.max(0, Math.min(r.intervals - 1, Math.floor(p)))
  const fr = Math.max(0, Math.min(1, p - k))
  return r.conv[k] * (1 - fr) + r.conv[k + 1] * fr
}
