import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'

import { ExamplesMenu } from '@/components/controls'
import { ConvolutionPlot } from '@/components/convolution-plot'
import { fillPlaceholders } from '@/components/fill'
import { ViewControls } from '@/components/ohmtools/views'
import { Tex } from '@/components/tex'
import { Values } from '@/components/transport'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { formatValue, localized, m } from '@/i18n'
import { computeConvolution, type ConvolutionResult } from '@/lib/convolution'
import { bind, compileFormula } from '@/lib/formula'
import { GUTTER } from '@/lib/layout'
import { easeInOut, slideIn } from '@/lib/ohmtools/motion'
import { useStep } from '@/lib/ohmtools/steps'
import { Playhead } from '@/lib/playhead'
import { ANIMATOR_LAYERS, type PlotLayers } from '@/lib/plot'
import type { Localized, Preset } from '@/lib/presets'
import { cn } from '@/lib/utils'

const STEPS: { title: Localized; tex: string; short: string; text: Localized; hint: Localized }[] = [
  {
    title: { de: 'Spiegeln', en: 'Mirror' },
    tex: 'g(\\tau) \\;\\to\\; g(-\\tau)',
    short: 'g(\\tau) \\to g(-\\tau)',
    text: {
      de: 'Die zweite Funktion wird an der senkrechten Achse gespiegelt.',
      en: 'The second function is mirrored about the vertical axis.',
    },
    hint: {
      de: 'Die graue Linie zeigt g, wie es vor dem Spiegeln war.',
      en: 'The grey line is g as it was before mirroring.',
    },
  },
  {
    title: { de: 'Verschieben', en: 'Shift' },
    tex: 'g(-\\tau) \\;\\to\\; g(t-\\tau)',
    short: 'g(-\\tau) \\to g(t-\\tau)',
    text: {
      de: 'Die gespiegelte Funktion wird um t nach rechts geschoben. t ist der Zeitpunkt, für den das Ergebnis berechnet wird.',
      en: 'The mirrored function is shifted to the right by t. t is the time for which the result is computed.',
    },
    hint: {
      de: 'Zieh den Regler: g(t − τ) wandert mit t, die rote Linie zeigt, wo t liegt.',
      en: 'Drag the slider: g(t − τ) moves with t, the red line shows where t is.',
    },
  },
  {
    title: { de: 'Multiplizieren', en: 'Multiply' },
    tex: 'f(\\tau)\\cdot g(t-\\tau)',
    short: 'f(\\tau)\\cdot g(t-\\tau)',
    text: {
      de: 'Beide Funktionen werden Punkt für Punkt multipliziert. Nur wo sie sich überlappen, bleibt etwas übrig: die schraffierte Fläche.',
      en: 'Both functions are multiplied point by point. Only where they overlap is anything left: the hatched area.',
    },
    hint: {
      de: 'Zieh den Regler und beobachte, wie die Fläche wächst und schrumpft.',
      en: 'Drag the slider and watch the area grow and shrink.',
    },
  },
  {
    title: { de: 'Integrieren', en: 'Integrate' },
    tex: '(f*g)(t) = \\int_{-\\infty}^{\\infty} f(\\tau)\\,g(t-\\tau)\\,\\mathrm d\\tau',
    short: '(f*g)(t) = \\textstyle\\int \\dots\\, \\mathrm d\\tau',
    text: {
      de: 'Die Fläche (mit Vorzeichen) ist der Wert der Faltung bei t. Läuft t weiter, entsteht Punkt für Punkt die Kurve (f∗g)(t).',
      en: 'The area (with its sign) is the value of the convolution at t. As t moves on, it traces the curve (f∗g)(t) point by point.',
    },
    hint: {
      de: 'Im Animator geht es mit beliebigen Funktionen weiter.',
      en: 'The animator carries on with any functions you like.',
    },
  },
]

const [MIRROR, SHIFT, MULTIPLY, INTEGRATE] = [0, 1, 2, 3]
// They explain something: slower than all other movement and gentle at both ends (`easeInOut`)
const BUILD_UP_MS = [1800, 1400, 1200, 2400]

function stepLayers(step: number, builtUp: number, t: number, tickLabels = true): PlotLayers {
  const base: PlotLayers = {
    ...ANIMATOR_LAYERS,
    areaOpacity: 0,
    convUntilT: false,
    convAfterT: false,
    playhead: false,
    tickLabels,
  }
  switch (step) {
    case MIRROR:
      return { ...base, flip: builtUp, shift: 0, gBeforeMirroring: true }
    case SHIFT:
      return { ...base, shift: builtUp * t, playhead: true }
    case MULTIPLY:
      return { ...base, areaOpacity: builtUp, playhead: true }
    default:
      return { ...base, areaOpacity: 1, convUntilT: true, convAfterT: true, playhead: true }
  }
}

const ALREADY_BUILT = 0
const WITH_NEXT_FRAME = -1
type BuildUp = { step: number; preset: Preset; start: number }

function buildUpProgress({ step, start }: BuildUp, now: number) {
  if (start === ALREADY_BUILT) return 1
  if (start === WITH_NEXT_FRAME) return 0
  return easeInOut(Math.min(1, Math.max(0, (now - start) / BUILD_UP_MS[step])))
}

function computeGuide(p: Preset): ConvolutionResult {
  return computeConvolution(bind(compileFormula(p.f), 1), bind(compileFormula(p.g), 1), 1, p.a, p.b)
}

function StepOf({ step, className }: { step: number; className?: string }) {
  return (
    <p className={cn('text-xs text-muted-foreground', className)}>
      {m.stepWord} <span className="font-mono">{step + 1}</span> {m.stepOf}{' '}
      <span className="font-mono">{STEPS.length}</span>
    </p>
  )
}

function TSlider({ result, playhead, wide }: { result: ConvolutionResult; playhead: Playhead; wide: boolean }) {
  const t = useSyncExternalStore(playhead.subscribe, playhead.getT)
  const span = result.xmax - result.xmin
  const slider = (
    <Slider
      className={cn('min-w-0', wide && 'flex-1')}
      min={0}
      max={1000}
      step={1}
      value={[Math.round(((t - result.xmin) / span) * 1000)]}
      aria-label={m.time}
      aria-valuetext={`t = ${formatValue(t / result.Tp)} T`}
      onValueChange={(v) => {
        const x = Array.isArray(v) ? v[0] : v
        playhead.setT(result.xmin + (span * x) / 1000)
      }}
    />
  )
  if (!wide) {
    return (
      <div className="flex shrink-0 flex-col gap-3">
        <Values result={result} playhead={playhead} second="area" className="flex justify-between gap-4" />
        {slider}
      </div>
    )
  }
  return (
    <div className="flex shrink-0 items-center gap-4 border-t pt-4">
      <span className="text-sm font-medium whitespace-nowrap">{fillPlaceholders(m.moveT, { t: <i className="font-math">t</i> })}</span>
      {slider}
      <Values result={result} playhead={playhead} second="area" className="flex min-w-36 flex-col text-xs" />
    </div>
  )
}

export function GuidePage({
  preset,
  onPreset,
  active,
  onOpenInAnimator,
}: {
  preset: Preset
  onPreset: (p: Preset) => void
  active: boolean
  onOpenInAnimator: (p: Preset) => void
}) {
  const screen = useStep()
  const wide = screen === 'wide'
  const reduce = useReducedMotion()
  const result = useMemo(() => computeGuide(preset), [preset])
  const [playhead] = useState(() => new Playhead(0.4))
  const [step, setStep] = useState(0)
  const [buildUp, setBuildUp] = useState<BuildUp>({ step, preset, start: ALREADY_BUILT })
  const [now, setNow] = useState(0)
  const dir = useRef<-1 | 1>(1)
  const textRef = useRef<HTMLDivElement>(null)
  const t = useSyncExternalStore(playhead.subscribe, playhead.getT)

  const [wasActive, setWasActive] = useState(active)
  if (buildUp.preset !== preset || active !== wasActive) {
    setWasActive(active)
    setBuildUp({ step, preset, start: reduce || !active || step === INTEGRATE ? ALREADY_BUILT : WITH_NEXT_FRAME })
  }

  useEffect(() => {
    if (t < result.xmin || t > result.xmax) playhead.setT(Math.min(result.xmax, Math.max(result.xmin, 0.4)))
  }, [result, playhead, t])

  useEffect(() => {
    if (buildUp.start === ALREADY_BUILT) return
    let raf = 0
    const frame = (ts: number) => {
      if (buildUp.start === WITH_NEXT_FRAME) return setBuildUp({ ...buildUp, start: ts })
      setNow(ts)
      if (ts - buildUp.start < BUILD_UP_MS[buildUp.step]) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [buildUp])
  const builtUp = buildUpProgress(buildUp, now)

  // The regions around the text are `overflow-x-hidden`: it comes from the side, past their edge
  useLayoutEffect(() => {
    if (textRef.current) slideIn(textRef.current, dir.current)
  }, [step])

  const goTo = (next: number) => {
    if (next === step || next < 0 || next >= STEPS.length) return
    dir.current = next > step ? 1 : -1
    setStep(next)
    setBuildUp({ step: next, preset, start: reduce || next === INTEGRATE ? ALREADY_BUILT : performance.now() })
    if (next === INTEGRATE && !reduce) {
      const target = playhead.t
      playhead.setT(result.xmin)
      playhead.glideTo(target, BUILD_UP_MS[INTEGRATE], easeInOut)
    }
  }
  const layers = useMemo(() => stepLayers(step, builtUp, t), [step, builtUp, t])
  const thumbs = useMemo(() => STEPS.map((_, i) => stepLayers(i, 1, t, false)), [t])
  const s = STEPS[step]
  const last = step === STEPS.length - 1

  // A hidden slider measures no width: remount it when the page is shown
  const sliderKey = String(active)
  const nav = (
    <div className="flex gap-2">
      <Button variant="outline" className="h-10 flex-1 compact:h-9" disabled={step === 0} onClick={() => goTo(step - 1)}>
        <ChevronLeft data-icon="inline-start" />
        {m.previous}
      </Button>
      <Button className="h-10 flex-1 compact:h-9" onClick={() => (last ? onOpenInAnimator(preset) : goTo(step + 1))}>
        {last ? m.toAnimator : m.next}
        <ChevronRight data-icon="inline-end" />
      </Button>
    </div>
  )
  const plot = (
    <ConvolutionPlot
      result={result}
      playhead={playhead}
      layers={layers}
      label={m.guidePlotLabel(localized(s.title))}
      className="min-h-44 flex-1 short:min-h-28"
    />
  )

  if (!wide) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className={cn('relative flex min-h-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto pt-4 pb-3', GUTTER)}>
          {screen === 'narrow' && (
            <ExamplesMenu
              value={preset}
              onPreset={onPreset}
              label={m.example(localized(preset.name))}
              className="shrink-0 self-start"
            />
          )}
          <div className="flex shrink-0 flex-col gap-1.5">
            <div className="grid grid-cols-4 gap-1" aria-hidden>
              {STEPS.map((x, i) => (
                <span
                  key={x.tex}
                  className={cn(
                    'h-1 rounded-full bg-muted transition-colors duration-560 ease-[cubic-bezier(0.2,0,0,1)]',
                    i <= step && 'bg-foreground',
                  )}
                />
              ))}
            </div>
            <StepOf step={step} />
          </div>
          <div ref={textRef} className="flex shrink-0 flex-col gap-1">
            <h2 className="font-heading text-base font-semibold">{localized(s.title)}</h2>
            <Tex math={s.tex} className="relative overflow-x-auto overflow-y-hidden" />
            <div className="mt-1 flex flex-col gap-1.5 text-muted-foreground">
              <p>{localized(s.text)}</p>
              <p>{localized(s.hint)}</p>
            </div>
          </div>
          {plot}
          <TSlider key={sliderKey} result={result} playhead={playhead} wide={false} />
        </div>
        {screen === 'narrow' ? (
          active && <ViewControls narrow={<div className="-order-1">{nav}</div>} />
        ) : (
          <div className={cn('shrink-0 border-t py-3 short:py-2', GUTTER)}>{nav}</div>
        )}
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1">
      <aside className="flex w-90 shrink-0 flex-col border-r">
        <div className="px-6 pt-6 pb-2">
          <StepOf step={step} />
          <h2 className="font-heading text-base font-semibold">
            {fillPlaceholders(m.guideTitle, { fg: <Tex math="f*g" /> })}
          </h2>
        </div>
        <ol className="relative min-h-0 flex-1 divide-y overflow-x-hidden overflow-y-auto px-6">
          {STEPS.map((x, i) => {
            const current = i === step
            return (
              <li key={x.tex} aria-current={current ? 'step' : undefined}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  className="flex w-full gap-3 py-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span
                    className={cn(
                      'flex size-6 shrink-0 items-center justify-center rounded-sm font-mono text-xs font-semibold transition-colors duration-560 ease-[cubic-bezier(0.2,0,0,1)]',
                      current
                        ? 'bg-primary text-primary-foreground'
                        : i < step
                          ? 'border border-ring'
                          : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="flex min-w-0 flex-col gap-1.5">
                    <span className={cn('font-medium', i > step && 'text-muted-foreground')}>{localized(x.title)}</span>
                    {current ? (
                      <span ref={textRef} className="flex flex-col gap-1.5">
                        <Tex math={x.tex} className="relative overflow-x-auto overflow-y-hidden" />
                        <span className="text-muted-foreground">{localized(x.text)}</span>
                        <span className="text-muted-foreground">{localized(x.hint)}</span>
                      </span>
                    ) : (
                      <Tex math={x.short} className="text-muted-foreground" />
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        <div className="flex flex-col gap-2 border-t px-6 py-4">
          {nav}
          <Button variant="ghost" className="self-center text-muted-foreground" onClick={() => onOpenInAnimator(preset)}>
            {m.openInAnimator}
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-4 p-6 short:gap-3 short:py-4">
        {/* `wide` holds at any height: on a low screen the previews go and the result gets flatter */}
        <div className="grid shrink-0 grid-cols-4 gap-3 short:hidden">
          {STEPS.map((x, i) => (
            <button
              key={x.tex}
              type="button"
              aria-label={m.stepAria(i + 1, localized(x.title))}
              aria-current={i === step ? 'step' : undefined}
              onClick={() => goTo(i)}
              className={cn(
                'flex flex-col gap-1.5 rounded-lg border p-2 text-left text-xs transition-[border-color,translate] duration-400 ease-[cubic-bezier(0.2,0,0,1)] outline-none hover:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px',
                i === step && 'border-foreground font-medium hover:border-foreground',
              )}
            >
              <ConvolutionPlot result={result} playhead={playhead} layers={thumbs[i]} label="" className="h-16" />
              <span>
                <span className="font-mono">{i + 1}</span> {localized(x.title)}
              </span>
            </button>
          ))}
        </div>
        {plot}
        <div className="flex shrink-0 flex-col gap-1.5">
          <p className="text-xs text-muted-foreground">
            {fillPlaceholders(m.resultSoFar, { conv: <Tex math="(f*g)(t)" /> })}
          </p>
          <ConvolutionPlot
            result={result}
            playhead={playhead}
            layers={{ ...ANIMATOR_LAYERS, convOnly: true, playhead: false }}
            label={m.resultPlotLabel}
            className="h-36 short:h-24"
          />
        </div>
        <TSlider key={sliderKey} result={result} playhead={playhead} wide />
      </div>
    </div>
  )
}
