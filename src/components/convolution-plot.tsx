import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react'

import { useReducedMotion } from '@/hooks/use-reduced-motion'
import type { ConvolutionResult } from '@/lib/convolution'
import { ease } from '@/lib/ohmtools/motion'
import type { Playhead } from '@/lib/playhead'
import {
  ANIMATOR_LAYERS,
  drawPlot,
  plotMargins,
  readPlotColors,
  tFromX,
  toCanvasColor,
  yRange,
  type PlotColors,
  type PlotLayers,
} from '@/lib/plot'
import { cn } from '@/lib/utils'

type Props = {
  result: ConvolutionResult
  playhead: Playhead
  layers?: PlotLayers
  scrub?: boolean
  label: string
  className?: string
}

export type ConvolutionPlotHandle = { toBlob: () => Promise<Blob | null> }

const Y_RANGE_GLIDE_MS = 560

export const ConvolutionPlot = forwardRef<ConvolutionPlotHandle, Props>(function ConvolutionPlot(
  { result, playhead, layers = ANIMATOR_LAYERS, scrub = false, label, className },
  ref,
) {
  const reduce = useReducedMotion()
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const size = useRef({ W: 0, H: 0, dpr: 0 })
  const colors = useRef<PlotColors | null>(null)
  const resultRef = useRef(result)
  const layersRef = useRef(layers)
  const shownYRange = useRef<[number, number]>(yRange(result, layers))
  const drawRef = useRef<() => void>(() => {})

  useLayoutEffect(() => {
    drawRef.current = () => {
      const cv = canvasRef.current
      const ctx = cv?.getContext('2d')
      if (!cv || !ctx) return
      colors.current ??= readPlotColors()
      const { W, H, dpr } = size.current
      const l = { ...layersRef.current, yRange: shownYRange.current }
      drawPlot(ctx, resultRef.current, playhead.t, W, H, dpr, colors.current, l)
    }
  }, [playhead])

  useEffect(() => {
    const box = boxRef.current
    const cv = canvasRef.current
    if (!box || !cv) return
    const resize = () => {
      const W = box.clientWidth
      const H = box.clientHeight
      const dpr = window.devicePixelRatio || 1
      if (W === size.current.W && H === size.current.H && dpr === size.current.dpr) return
      size.current = { W, H, dpr }
      cv.width = Math.round(W * dpr)
      cv.height = Math.round(H * dpr)
      drawRef.current()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(box)
    resize()
    return () => ro.disconnect()
  }, [])

  useEffect(() => playhead.subscribe(() => drawRef.current()), [playhead])
  useLayoutEffect(() => {
    layersRef.current = layers
    if (resultRef.current === result) shownYRange.current = yRange(result, layers)
    drawRef.current()
  }, [layers, result])

  useLayoutEffect(() => {
    if (resultRef.current === result) return
    resultRef.current = result
    const from = shownYRange.current
    const to = yRange(result, layersRef.current)
    if (reduce) {
      shownYRange.current = to
      drawRef.current()
      return
    }
    let raf = 0
    const start = performance.now()
    const frame = (now: number) => {
      const k = ease(Math.min(1, (now - start) / Y_RANGE_GLIDE_MS))
      shownYRange.current = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]
      drawRef.current()
      if (k < 1) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      shownYRange.current = to
    }
  }, [result, reduce])

  useEffect(() => {
    let alive = true
    const redrawWithFreshStyles = () => {
      if (!alive) return
      colors.current = null
      drawRef.current()
    }
    const themeObserver = new MutationObserver(redrawWithFreshStyles)
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    void document.fonts.ready.then(redrawWithFreshStyles)
    document.fonts.addEventListener('loadingdone', redrawWithFreshStyles)
    return () => {
      alive = false
      themeObserver.disconnect()
      document.fonts.removeEventListener('loadingdone', redrawWithFreshStyles)
    }
  }, [])

  useEffect(() => {
    const cv = canvasRef.current
    if (!cv || !scrub) return
    let active = false
    let scrubbing = false
    let x0 = 0
    let y0 = 0
    const setFromX = (clientX: number) => {
      const rect = cv.getBoundingClientRect()
      const margins = plotMargins(resultRef.current, layersRef.current)
      playhead.setT(tFromX(resultRef.current, margins, size.current.W, clientX - rect.left))
    }
    const startScrub = (ev: PointerEvent) => {
      scrubbing = true
      playhead.setPlaying(false)
      setFromX(ev.clientX)
    }
    const down = (ev: PointerEvent) => {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return
      active = true
      scrubbing = false
      x0 = ev.clientX
      y0 = ev.clientY
      if (ev.pointerType !== 'touch') {
        cv.setPointerCapture(ev.pointerId)
        startScrub(ev)
      }
    }
    const move = (ev: PointerEvent) => {
      if (!active) return
      if (scrubbing) {
        setFromX(ev.clientX)
        return
      }
      const dx = Math.abs(ev.clientX - x0)
      const dy = Math.abs(ev.clientY - y0)
      const swipesSideways = dx > 6 && dx > dy
      const scrollsPage = !swipesSideways && dy > 10
      if (swipesSideways) {
        try {
          cv.setPointerCapture(ev.pointerId)
        } catch {
          /* the pointer is already gone */
        }
        startScrub(ev)
      } else if (scrollsPage) active = false
    }
    const up = (ev: PointerEvent) => {
      const tapped = active && !scrubbing && ev.type === 'pointerup'
      if (tapped) startScrub(ev)
      active = false
      scrubbing = false
    }
    cv.addEventListener('pointerdown', down)
    cv.addEventListener('pointermove', move)
    cv.addEventListener('pointerup', up)
    cv.addEventListener('pointercancel', up)
    return () => {
      cv.removeEventListener('pointerdown', down)
      cv.removeEventListener('pointermove', move)
      cv.removeEventListener('pointerup', up)
      cv.removeEventListener('pointercancel', up)
    }
  }, [playhead, scrub])

  useImperativeHandle(ref, () => ({
    toBlob: () =>
      new Promise((resolve) => {
        const cv = canvasRef.current
        if (!cv) return resolve(null)
        const opaque = document.createElement('canvas')
        opaque.width = cv.width
        opaque.height = cv.height
        const ctx = opaque.getContext('2d')
        if (!ctx) return resolve(null)
        ctx.fillStyle = toCanvasColor(
          getComputedStyle(document.documentElement).getPropertyValue('--background').trim(),
        )
        ctx.fillRect(0, 0, opaque.width, opaque.height)
        ctx.drawImage(cv, 0, 0)
        opaque.toBlob(resolve, 'image/png')
      }),
  }))

  return (
    <div ref={boxRef} className={cn('relative w-full', className)}>
      <canvas
        ref={canvasRef}
        className={cn(
          'absolute inset-0 block size-full select-none [-webkit-touch-callout:none]',
          scrub && 'cursor-ew-resize touch-pan-y',
        )}
        role={label ? 'img' : undefined}
        aria-label={label || undefined}
        aria-hidden={label ? undefined : true}
      />
    </div>
  )
})
