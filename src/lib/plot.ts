import { convAt, type ConvolutionResult } from './convolution'

export type PlotColors = {
  grid: string
  axis: string
  tick: string
  f: string
  g: string
  area: string
  areaLine: string
  conv: string
  rest: string
  red: string
  mono: string
  decimal: string
}

export function toCanvasColor(css: string, alpha?: number): string {
  const m = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/i.exec(css)
  if (!m) return css
  const L = parseFloat(m[1]) / (m[2] ? 100 : 1)
  const C = parseFloat(m[3])
  const h = (parseFloat(m[4]) * Math.PI) / 180
  const own = m[5] === undefined ? 1 : parseFloat(m[5]) / (m[6] ? 100 : 1)
  const a = C * Math.cos(h)
  const b = C * Math.sin(h)
  const l_ = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m_ = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s_ = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  const lin = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ]
  const [r, g, bl] = lin.map((x) => {
    const v = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055
    return Math.round(Math.min(1, Math.max(0, v)) * 255)
  })
  return `rgba(${r}, ${g}, ${bl}, ${alpha ?? own})`
}

export function readPlotColors(el: Element = document.documentElement): PlotColors {
  const cs = getComputedStyle(el)
  const v = (name: string) => toCanvasColor(cs.getPropertyValue(name).trim())
  const probe = document.createElement('span')
  probe.className = 'font-mono'
  document.body.append(probe)
  const mono = getComputedStyle(probe).fontFamily || 'monospace'
  probe.remove()
  const lang = document.documentElement.lang || undefined
  const decimal = new Intl.NumberFormat(lang).formatToParts(0.5).find((p) => p.type === 'decimal')?.value ?? '.'
  // f blue, g orange and their product violet, as in the logo; `Swatch` has the same for f and g
  return {
    grid: v('--grid'),
    axis: v('--ring'),
    tick: v('--hour'),
    f: v('--kind-ue-border'),
    g: v('--kind-pr-border'),
    area: v('--kind-s'),
    areaLine: v('--kind-s-border'),
    conv: v('--foreground'),
    rest: v('--ring'),
    red: v('--accent-red'),
    mono,
    decimal,
  }
}

export function niceStep(range: number, target: number): number {
  const raw = range / target
  const p = 10 ** Math.floor(Math.log10(raw))
  const n = raw / p
  return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * p
}

export function fmt(v: number, step: number, decimal = '.'): string {
  const d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9))
  return (Math.abs(v) < step / 1e6 ? 0 : v).toFixed(d).replace('-', '−').replace('.', decimal)
}

export function fmtMultipleOfT(v: number, decimal = '.'): string {
  if (Math.abs(v) < 1e-9) return '0'
  const sign = v < 0 ? '−' : ''
  const a = Math.abs(v)
  for (const d of [1, 2, 4]) {
    const n = Math.round(a * d)
    if (Math.abs(n / d - a) < 1e-6) return sign + (n === 1 ? '' : n) + 'T' + (d === 1 ? '' : '/' + d)
  }
  return sign + String(+a.toFixed(3)).replace('.', decimal) + 'T'
}

export type PlotLayers = {
  f: boolean
  g: boolean
  /** 0 draws g(τ), 1 the mirrored g(−τ) */
  flip: number
  /** Defaults to t */
  shift?: number
  gBeforeMirroring: boolean
  areaOpacity: number
  convUntilT: boolean
  convAfterT: boolean
  convOnly: boolean
  playhead: boolean
  tickLabels: boolean
  yRange?: [min: number, max: number]
}

export const ANIMATOR_LAYERS: PlotLayers = {
  f: true,
  g: true,
  flip: 1,
  gBeforeMirroring: false,
  areaOpacity: 1,
  convUntilT: true,
  convAfterT: true,
  convOnly: false,
  playhead: true,
  tickLabels: true,
}

const TICK_FONT = 12
const PLAYHEAD_DOT_RADIUS = 4
const PAD_TOP = 2 * PLAYHEAD_DOT_RADIUS

export type PlotMargins = { L: number; R: number; T: number; B: number }

function hasResultAxis(r: ConvolutionResult, layers: PlotLayers) {
  return r.convInT && (layers.convUntilT || layers.convOnly)
}

export function plotMargins(r: ConvolutionResult, layers: PlotLayers): PlotMargins {
  if (!layers.tickLabels) return { L: 1, R: 1, T: 4, B: 2 }
  return { L: 40, R: hasResultAxis(r, layers) ? 40 : 12, T: PAD_TOP, B: 24 }
}

export function yRange(r: ConvolutionResult, layers: PlotLayers): [number, number] {
  return layers.convOnly ? [r.cmin, r.cmax] : [r.ymin, r.ymax]
}

export function between(from: [number, number], to: [number, number], share: number): [number, number] {
  return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]
}

/** A finger on the plot moves t sideways and scrolls the page up and down */
export function dragMeans(dx: number, dy: number): 'move t' | 'scroll' | undefined {
  const [x, y] = [Math.abs(dx), Math.abs(dy)]
  if (x > 6 && x > y) return 'move t'
  return y > 10 ? 'scroll' : undefined
}

export const TIMELINE = { width: 1000, height: 44 }

/** The curve of f∗g behind the timeline, and the area between it and 0 */
export function timelinePaths(r: ConvolutionResult): { line: string; fill: string } {
  const points = 200
  const y = (v: number) => 40 - ((v - r.cmin) / (r.cmax - r.cmin)) * 34
  let line = ''
  for (let i = 0; i <= points; i++) {
    const k = Math.round((i / points) * r.intervals)
    line += `${i ? 'L' : 'M'}${((i / points) * TIMELINE.width).toFixed(1)} ${y(r.conv[k] / r.cScale).toFixed(2)}`
  }
  const y0 = y(0)
  return { line, fill: `${line}L${TIMELINE.width} ${y0}L0 ${y0}Z` }
}

export function tFromX(r: ConvolutionResult, margins: PlotMargins, width: number, x: number): number {
  const pw = width - margins.L - margins.R
  return Math.min(r.xmax, Math.max(r.xmin, r.xmin + ((x - margins.L) / pw) * (r.xmax - r.xmin)))
}

export function drawPlot(
  ctx: CanvasRenderingContext2D,
  r: ConvolutionResult,
  t: number,
  W: number,
  H: number,
  dpr: number,
  C: PlotColors,
  layers: PlotLayers = ANIMATOR_LAYERS,
) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, W, H)
  const { L, R, T, B } = plotMargins(r, layers)
  const pw = W - L - R
  const ph = H - T - B
  if (pw <= 10 || ph <= 10) return
  const { xmin, xmax, f, g, Tp } = r
  const [ymin, ymax] = layers.yRange ?? yRange(r, layers)
  const X = (x: number) => L + ((x - xmin) / (xmax - xmin)) * pw
  const Y = (y: number) => T + ((ymax - y) / (ymax - ymin)) * ph
  const shift = layers.shift ?? t
  const s = 1 - 2 * layers.flip
  const gAt = (tau: number) => g.withoutImpulses(shift + s * tau)

  ctx.lineWidth = 1
  ctx.font = `${TICK_FONT}px ${C.mono}`
  const xs = niceStep((xmax - xmin) / Tp, Math.max(4, Math.floor(pw / 110)))
  const ys = niceStep(ymax - ymin, Math.min(6, Math.max(2, Math.floor(ph / 64))))
  ctx.strokeStyle = C.grid
  ctx.fillStyle = C.tick
  ctx.textBaseline = 'top'
  const x0v = Math.ceil(xmin / Tp / xs - 1e-9) * xs
  for (let v = x0v; v <= xmax / Tp + 1e-9; v += xs) {
    const px = Math.round(X(v * Tp)) + 0.5
    ctx.beginPath()
    ctx.moveTo(px, T)
    ctx.lineTo(px, T + ph)
    ctx.stroke()
    if (!layers.tickLabels) continue
    const label = fmtMultipleOfT(v, C.decimal)
    const w = ctx.measureText(label).width
    ctx.textAlign = 'left'
    ctx.fillText(label, Math.min(W - w, Math.max(0, px - w / 2)), T + ph + 6)
  }
  ctx.textBaseline = 'middle'
  for (let v = Math.ceil(ymin / ys - 1e-9) * ys; v <= ymax + 1e-9; v += ys) {
    const py = Math.round(Y(v)) + 0.5
    ctx.beginPath()
    ctx.moveTo(L, py)
    ctx.lineTo(L + pw, py)
    ctx.stroke()
    if (!layers.tickLabels) continue
    const yl = Math.min(T + ph - TICK_FONT / 2, Math.max(TICK_FONT / 2, py))
    if (!layers.convOnly || !r.convInT) {
      ctx.textAlign = 'right'
      ctx.fillText(fmt(v, ys, C.decimal), L - 8, yl)
    }
    if (hasResultAxis(r, layers)) {
      ctx.textAlign = 'left'
      ctx.fillText(fmtMultipleOfT(v, C.decimal), L + pw + 8, yl)
    }
  }
  ctx.strokeStyle = C.axis
  ctx.beginPath()
  const y0 = Math.round(Y(0)) + 0.5
  ctx.moveTo(L, y0)
  ctx.lineTo(L + pw, y0)
  if (xmin <= 0 && xmax >= 0) {
    const x0 = Math.round(X(0)) + 0.5
    ctx.moveTo(x0, T)
    ctx.lineTo(x0, T + ph)
  }
  ctx.stroke()

  ctx.save()
  ctx.beginPath()
  ctx.rect(L, 0, pw, T + ph + 1)
  ctx.clip()

  const steps = Math.max(200, Math.round(pw * 2))
  const tauAt = (j: number) => xmin + ((xmax - xmin) * j) / steps

  const impulseArrow = (x: number, weight: number, color: string, lw: number) => {
    if (Math.abs(weight) < 1e-9 || x < xmin - 1e-9 || x > xmax + 1e-9) return
    const px = X(x)
    const p0 = Y(0)
    const p1 = Y(weight)
    const dir = weight > 0 ? 1 : -1
    const hs = 8
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.lineWidth = lw
    ctx.beginPath()
    ctx.moveTo(px, p0)
    ctx.lineTo(px, p1 + dir * hs * 0.8)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(px, p1)
    ctx.lineTo(px - hs * 0.6, p1 + dir * hs)
    ctx.lineTo(px + hs * 0.6, p1 + dir * hs)
    ctx.closePath()
    ctx.fill()
  }

  // All lines are solid: dashed ones that move confuse
  const curve = (fn: (x: number) => number, color: string, w: number) => {
    ctx.strokeStyle = color
    ctx.lineWidth = w
    ctx.lineJoin = 'round'
    ctx.beginPath()
    for (let j = 0; j <= steps; j++) {
      const tau = tauAt(j)
      const px = X(tau)
      const py = Y(fn(tau))
      if (j) ctx.lineTo(px, py)
      else ctx.moveTo(px, py)
    }
    ctx.stroke()
  }

  const fg = !layers.convOnly

  if (fg && layers.areaOpacity > 0) {
    ctx.globalAlpha = layers.areaOpacity
    const path = new Path2D()
    path.moveTo(X(xmin), Y(0))
    for (let j = 0; j <= steps; j++) {
      const tau = tauAt(j)
      path.lineTo(X(tau), Y(f.withoutImpulses(tau) * gAt(tau)))
    }
    path.lineTo(X(xmax), Y(0))
    path.closePath()
    ctx.fillStyle = C.area
    ctx.fill(path)
    ctx.save()
    ctx.clip(path)
    ctx.strokeStyle = C.areaLine
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let d = -ph; d < pw + ph; d += 6) {
      ctx.moveTo(L + d, T + ph)
      ctx.lineTo(L + d + ph, T)
    }
    ctx.stroke()
    ctx.restore()
    ctx.strokeStyle = C.areaLine
    ctx.lineWidth = 1
    ctx.stroke(path)
    for (const d of r.gImp) impulseArrow(shift - d.p, d.w * f.withoutImpulses(shift - d.p), C.areaLine, 4)
    for (const d of r.fImp) impulseArrow(d.p, d.w * gAt(d.p), C.areaLine, 4)
    ctx.globalAlpha = 1
  }

  if (fg && layers.gBeforeMirroring) {
    curve(g.withoutImpulses, C.rest, 1.5)
    for (const d of r.gImp) impulseArrow(d.p, d.w, C.rest, 1.5)
  }
  if (fg && layers.f) {
    curve(f.withoutImpulses, C.f, 2)
    for (const d of r.fImp) impulseArrow(d.p, d.w, C.f, 2)
  }
  if (fg && layers.g) {
    curve(gAt, C.g, 2)
    // δ(s·τ) = δ(τ)/|s|
    if (Math.abs(s) > 1e-3) for (const d of r.gImp) impulseArrow((d.p - shift) / s, d.w / Math.abs(s), C.g, 2)
  }

  const cy = (k: number) => Y(r.conv[k] / r.cScale)
  const cNow = convAt(r, t) / r.cScale
  const kEnd = Math.min(r.intervals, Math.floor((t - xmin) / r.h))
  if (layers.convAfterT && kEnd < r.intervals) {
    ctx.strokeStyle = C.rest
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(X(t), Y(cNow))
    for (let k = Math.max(0, kEnd + 1); k <= r.intervals; k++) ctx.lineTo(X(xmin + k * r.h), cy(k))
    ctx.stroke()
    for (const d of r.convImp) if (d.p > t) impulseArrow(d.p, d.w / r.cScale, C.rest, 1.5)
  }
  if (layers.convUntilT) {
    ctx.strokeStyle = C.conv
    ctx.lineWidth = 2.25
    ctx.lineJoin = 'round'
    ctx.beginPath()
    for (let k = 0; k <= kEnd; k++) {
      if (k) ctx.lineTo(X(xmin + k * r.h), cy(k))
      else ctx.moveTo(X(xmin), cy(0))
    }
    ctx.lineTo(X(t), Y(cNow))
    ctx.stroke()
    for (const d of r.convImp) if (d.p <= t) impulseArrow(d.p, d.w / r.cScale, C.conv, 2)
  }
  ctx.restore()

  if (layers.playhead) {
    const px = Math.round(X(t)) + 0.5
    ctx.strokeStyle = C.red
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(px, T)
    ctx.lineTo(px, T + ph)
    ctx.stroke()
    ctx.fillStyle = C.red
    ctx.beginPath()
    ctx.arc(px, T, PLAYHEAD_DOT_RADIUS, 0, Math.PI * 2)
    ctx.fill()
  }
  if (layers.convUntilT) {
    ctx.fillStyle = C.conv
    ctx.beginPath()
    ctx.arc(X(t), Y(cNow), 4, 0, Math.PI * 2)
    ctx.fill()
  }
}
