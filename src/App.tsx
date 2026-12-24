import { ImageDown, Info, Link2, Settings2, SlidersHorizontal } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { Logo } from '@/components/brand'
import { ExamplesMenu, FormulaBar, FormulaEditor, FormulaSummary, type ControlsProps } from '@/components/controls'
import { ConvolutionPlot, type ConvolutionPlotHandle } from '@/components/convolution-plot'
import { GuidePage } from '@/components/guide'
import { AppShell } from '@/components/ohmtools/app-shell'
import { Area, type AreaSection } from '@/components/ohmtools/area'
import { useArea } from '@/lib/ohmtools/open-state'
import { PageEditor } from '@/components/ohmtools/page-editor'
import { languageName } from '@/components/ohmtools/settings'
import { ViewControls, Views } from '@/components/ohmtools/views'
import { PropertiesPage } from '@/components/properties'
import { PwaPrompt } from '@/components/pwa-prompt'
import { AboutSettings, GeneralSettings } from '@/components/settings'
import { Tex } from '@/components/tex'
import { Transport } from '@/components/transport'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useInstallPrompt } from '@/hooks/use-install-prompt'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { formulaError, getLocale, localized, m } from '@/i18n'
import { computeConvolution, type ConvolutionResult } from '@/lib/convolution'
import { bind, compileFormula, FormulaError, type CompiledFormula } from '@/lib/formula'
import { GUTTER, LG_QUERY } from '@/lib/layout'
import { transition } from '@/lib/ohmtools/motion'
import { useMedia, useStep } from '@/lib/ohmtools/steps'
import { toast } from '@/lib/ohmtools/toast'
import { PAGES_IN_TAB_ORDER, type Page } from '@/lib/pages'
import { GLIDE_MS, Playhead } from '@/lib/playhead'
import {
  DEFAULT_SETTINGS,
  GUIDE_PRESET,
  matchPreset,
  parseNumber,
  settingsFromHash,
  settingsToHash,
  type Preset,
  type Settings,
} from '@/lib/presets'
import { cn } from '@/lib/utils'

const SWEEP_MS_AT_SPEED_1 = 12000
const TYPING_DEBOUNCE_MS = 200

type Compiled = { ok: true; c: CompiledFormula } | { ok: false; error: string }

function tryCompile(src: string): Compiled {
  try {
    return { ok: true, c: compileFormula(src) }
  } catch (e) {
    return { ok: false, error: e instanceof FormulaError ? formulaError(e.problem) : m.formulaFailed }
  }
}

type Parts = { f: CompiledFormula; g: CompiledFormula; Tp: number; a: number; b: number }

function parseRange(s: Settings) {
  const Tp = parseNumber(s.T)
  const a = parseNumber(s.a)
  const b = parseNumber(s.b)
  const TpOk = Number.isFinite(Tp) && Tp > 0
  let rangeError: string | null = null
  if (!Number.isFinite(a) || !Number.isFinite(b)) rangeError = m.rangeNotNumbers
  else if (b <= a) rangeError = m.rangeOrder
  else if (b - a > 200) rangeError = m.rangeTooWide
  return { Tp, a, b, TpOk, rangeError }
}

function validPartsOr(last: Parts, s: Settings): Parts {
  const f = tryCompile(s.f)
  const g = tryCompile(s.g)
  const r = parseRange(s)
  return {
    f: f.ok ? f.c : last.f,
    g: g.ok ? g.c : last.g,
    Tp: r.TpOk ? r.Tp : last.Tp,
    a: r.rangeError ? last.a : r.a,
    b: r.rangeError ? last.b : r.b,
  }
}

function compute(p: Parts): ConvolutionResult {
  return computeConvolution(bind(p.f, p.Tp), bind(p.g, p.Tp), p.Tp, p.a * p.Tp, p.b * p.Tp)
}

const DEFAULT_PARTS: Parts = {
  f: compileFormula(DEFAULT_SETTINGS.f),
  g: compileFormula(DEFAULT_SETTINGS.g),
  Tp: 1,
  a: -2,
  b: 2,
}

function isTypingTarget(el: EventTarget | null) {
  if (!(el instanceof HTMLElement)) return false
  return (
    el.isContentEditable ||
    el.closest(
      'input, textarea, select, button, a, [role="slider"], [role="combobox"], [role="menu"], [role="dialog"]',
    ) !== null
  )
}

function firstProblem({ settings, fError, gError, rangeError }: ControlsProps): string | null {
  if (fError) return `f: ${fError}`
  if (gError) return `g: ${gError}`
  if (!(parseNumber(settings.T) > 0)) return m.periodPositive
  return rangeError
}

function HeaderButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="size-10 compact:size-9"
            onClick={onClick}
            aria-label={label}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

const PAGE_LABEL: Record<Page, () => string> = {
  animator: () => m.pageAnimator,
  guide: () => m.pageGuide,
  properties: () => m.pageProperties,
}

export default function App() {
  const installPrompt = useInstallPrompt()
  const reduce = useReducedMotion()
  const step = useStep()
  const lg = useMedia(LG_QUERY)
  const plotRef = useRef<ConvolutionPlotHandle>(null)

  const [boot] = useState(() => {
    const initial = settingsFromHash(window.location.hash) ?? DEFAULT_SETTINGS
    const parts = validPartsOr(DEFAULT_PARTS, initial)
    const result = compute(parts)
    const t = reduce ? Math.max(result.xmin, -0.3 * result.Tp) : result.xmin
    return { initial, parts, result, playhead: new Playhead(t, !reduce) }
  })
  const { initial, playhead } = boot
  const [settings, setSettings] = useState<Settings>(initial)
  const [applied, setApplied] = useState<Settings>(initial)

  const lastParts = useRef<Parts>(boot.parts)
  const [result, setResult] = useState<ConvolutionResult>(boot.result)
  const resultRef = useRef(result)
  const restartWithNextResult = useRef(false)

  useEffect(() => {
    const id = window.setTimeout(() => setApplied(settings), TYPING_DEBOUNCE_MS)
    return () => window.clearTimeout(id)
  }, [settings])

  const fState = useMemo(() => tryCompile(applied.f), [applied.f])
  const gState = useMemo(() => tryCompile(applied.g), [applied.g])
  const rangeState = useMemo(() => parseRange(applied), [applied])
  const activePreset = useMemo(() => matchPreset(applied), [applied])

  const computedFor = useRef<Settings>(initial)
  useEffect(() => {
    if (computedFor.current === applied) return
    computedFor.current = applied
    const p = validPartsOr(lastParts.current, applied)
    lastParts.current = p
    setResult(compute(p))
  }, [applied])

  useEffect(() => {
    const prev = resultRef.current
    resultRef.current = result
    if (restartWithNextResult.current) {
      restartWithNextResult.current = false
      playhead.setT(result.xmin)
      if (!reduce) playhead.setPlaying(true)
      return
    }
    if (prev === result) return
    const relativeT = (playhead.t - prev.xmin) / (prev.xmax - prev.xmin)
    playhead.setT(result.xmin + Math.min(1, Math.max(0, relativeT)) * (result.xmax - result.xmin))
  }, [result, playhead, reduce])

  useEffect(() => {
    let raf = 0
    let last = 0
    const frame = (ts: number) => {
      if (!playhead.playing) {
        raf = 0
        last = 0
        return
      }
      const r = resultRef.current
      if (last) {
        const dt = Math.min(64, ts - last)
        let t = playhead.t + ((r.xmax - r.xmin) * dt * playhead.speed) / SWEEP_MS_AT_SPEED_1
        if (t > r.xmax) t = r.xmin
        playhead.setT(t)
      }
      last = ts
      raf = requestAnimationFrame(frame)
    }
    const kick = () => {
      if (playhead.playing && !raf) {
        last = 0
        raf = requestAnimationFrame(frame)
      }
    }
    const unsub = playhead.subscribe(kick)
    kick()
    return () => {
      unsub()
      cancelAnimationFrame(raf)
    }
  }, [playhead])

  useEffect(() => {
    const hash = settingsToHash(applied)
    // Never `pushState`: the only entries in the history are the design's, for "Back" out of a page
    if (window.location.hash !== hash) window.history.replaceState(null, '', hash)
  }, [applied])

  useEffect(() => {
    const onHash = () => {
      const s = settingsFromHash(window.location.hash)
      if (s) {
        setSettings(s)
        setApplied(s)
      }
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const [page, setPage] = useState<Page>('animator')
  const settingsArea = useArea()
  const settingsCoverPage = settingsArea.open && step !== 'wide'
  const [guidePreset, setGuidePreset] = useState<Preset>(GUIDE_PRESET)

  const goPage = useCallback(
    (next: Page) => {
      if (next === page) return
      const isFurtherRight = PAGES_IN_TAB_ORDER.indexOf(next) > PAGES_IN_TAB_ORDER.indexOf(page)
      // `Views` brings the movement only when its own tabs are pressed
      transition(isFurtherRight ? 'view-next' : 'view-previous', () => setPage(next))
    },
    [page],
  )

  const resumeOnReturn = useRef(false)
  useEffect(() => {
    const visible = page === 'animator' && !settingsCoverPage
    if (!visible && playhead.playing) {
      resumeOnReturn.current = true
      playhead.setPlaying(false)
    } else if (visible && resumeOnReturn.current) {
      resumeOnReturn.current = false
      playhead.setPlaying(true)
    }
  }, [page, settingsCoverPage, playhead])

  const keysActive = useRef(true)
  useEffect(() => {
    keysActive.current = page === 'animator' && !settingsCoverPage
  }, [page, settingsCoverPage])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!keysActive.current || e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) return
      const r = resultRef.current
      switch (e.key) {
        case ' ':
        case 'k':
          playhead.setPlaying(!playhead.playing)
          break
        case 'ArrowLeft':
          playhead.step(e.shiftKey ? -0.05 : -0.01, r.xmin, r.xmax)
          break
        case 'ArrowRight':
          playhead.step(e.shiftKey ? 0.05 : 0.01, r.xmin, r.xmax)
          break
        case 'Home':
          playhead.glideTo(r.xmin, reduce ? 0 : GLIDE_MS)
          break
        case 'End':
          playhead.glideTo(r.xmax, reduce ? 0 : GLIDE_MS)
          break
        default:
          return
      }
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playhead, reduce])

  const change = useCallback((patch: Partial<Settings>) => {
    setSettings((s) => ({ ...s, ...patch }))
  }, [])

  const applyNow = useCallback((s: Settings) => {
    setSettings(s)
    setApplied(s)
  }, [])

  const swap = useCallback(() => {
    applyNow({ ...settings, f: settings.g, g: settings.f })
  }, [settings, applyNow])

  const preset = useCallback(
    (p: Preset) => {
      restartWithNextResult.current = true
      resumeOnReturn.current = false
      applyNow({ ...settings, f: p.f, g: p.g, a: String(p.a), b: String(p.b) })
    },
    [settings, applyNow],
  )

  const openInAnimator = useCallback(
    (p: Preset) => {
      preset({ ...p })
      goPage('animator')
    },
    [preset, goPage],
  )

  const share = useCallback(async () => {
    const url = window.location.origin + window.location.pathname + settingsToHash(settings)
    try {
      await navigator.clipboard.writeText(url)
      toast.success(m.linkCopied, { description: m.linkCopiedText })
    } catch {
      window.prompt(m.linkPrompt, url)
    }
  }, [settings])

  const savePng = useCallback(async () => {
    const blob = await plotRef.current?.toBlob()
    if (!blob) return
    const file = new File([blob], 'faltung.png', { type: 'image/png' })
    const touch = window.matchMedia('(pointer: coarse)').matches
    if (touch && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: m.appTitle })
        return
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return
      }
    }
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'faltung.png'
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, [])

  const controls: ControlsProps = {
    settings,
    onChange: change,
    onSwap: swap,
    fError: fState.ok ? null : fState.error,
    gError: gState.ok ? null : gState.error,
    fTex: fState.ok ? fState.c.tex : null,
    gTex: gState.ok ? gState.c.tex : null,
    rangeError: rangeState.rangeError,
  }
  const problem = firstProblem({ ...controls, settings: applied })

  const sections = useMemo<AreaSection[]>(
    () => [
      {
        key: 'general',
        icon: Settings2,
        label: m.settingsGeneral,
        value: languageName(getLocale()),
        content: <GeneralSettings prompt={installPrompt} />,
      },
      {
        key: 'about',
        icon: Info,
        label: m.about,
        value: <span className="font-mono text-xs">v{__APP_VERSION__}</span>,
        content: <AboutSettings />,
      },
    ],
    [installPrompt],
  )
  const views = useMemo(() => PAGES_IN_TAB_ORDER.map((value) => ({ value, label: PAGE_LABEL[value]() })), [])

  const actions = (
    <>
      {page === 'animator' && (
        <>
          {lg && <ExamplesMenu onPreset={preset} />}
          <div className="flex items-center gap-2">
            <HeaderButton label={m.copyLink} onClick={share}>
              <Link2 />
            </HeaderButton>
            <HeaderButton label={m.savePngTip} onClick={savePng}>
              <ImageDown />
            </HeaderButton>
          </div>
        </>
      )}
      {page === 'guide' && step !== 'narrow' && (
        <ExamplesMenu value={guidePreset} onPreset={setGuidePreset} label={m.example(localized(guidePreset.name))} />
      )}
      <HeaderButton label={m.settings} onClick={() => settingsArea.toggle()}>
        <SlidersHorizontal />
      </HeaderButton>
    </>
  )

  return (
    <TooltipProvider>
      <AppShell
        title={m.appTitle}
        brand={
          <>
            <Logo />
            <span className="font-heading text-base font-semibold">{m.appTitle}</span>
          </>
        }
        actions={actions}
        toasterLabel={m.notifications}
      >
        <Views value={page} onValueChange={setPage} items={views} label={m.pagesLabel} />

        <div className={cn('flex min-h-0 flex-1 flex-col', page !== 'animator' && 'hidden')}>
          <div className={cn('shrink-0 border-b py-2.5 lg:py-4', GUTTER)}>
            <PageEditor
              fits={lg}
              title={m.functionsTitle}
              editLabel={m.edit}
              closeLabel={m.close}
              summary={<FormulaSummary settings={settings} />}
            >
              {lg ? (
                <FormulaBar {...controls} />
              ) : (
                <FormulaEditor {...controls} onPreset={preset} activePreset={activePreset} />
              )}
            </PageEditor>
          </div>
          <div className={cn('flex min-h-0 flex-1 flex-col gap-3 pt-4 pb-3 compact:pt-5', GUTTER)}>
            <TitleOrProblem
              problem={problem}
              preset={activePreset}
              fTex={controls.fTex}
              gTex={controls.gTex}
              showTitle={step !== 'narrow'}
            />
            <ConvolutionPlot
              ref={plotRef}
              result={result}
              playhead={playhead}
              scrub
              label={m.plotLabel}
              className="min-h-40 flex-1"
            />
          </div>
          {step === 'narrow' ? (
            page === 'animator' && (
              <ViewControls narrow={<Transport result={result} playhead={playhead} className="-order-1" />} />
            )
          ) : (
            <Transport result={result} playhead={playhead} className={cn('shrink-0 border-t py-3', GUTTER)} />
          )}
        </div>

        <div className={cn('flex min-h-0 flex-1 flex-col', page !== 'guide' && 'hidden')}>
          <GuidePage
            preset={guidePreset}
            onPreset={setGuidePreset}
            active={page === 'guide' && !settingsCoverPage}
            onOpenInAnimator={openInAnimator}
          />
        </div>

        <div className={cn('flex min-h-0 flex-1 flex-col', page !== 'properties' && 'hidden')}>
          <PropertiesPage onShow={openInAnimator} />
        </div>

        <Area
          state={settingsArea}
          title={m.settings}
          sections={sections}
          closeLabel={m.close}
          backLabel={m.back}
        />
      </AppShell>
      <PwaPrompt />
    </TooltipProvider>
  )
}

function TitleOrProblem({ problem, preset, fTex, gTex, showTitle }: {
  problem: string | null
  preset: Preset | null
  fTex: string | null
  gTex: string | null
  showTitle: boolean
}) {
  if (problem) {
    return (
      <p className="shrink-0 text-sm text-destructive" aria-live="polite">
        {problem}
      </p>
    )
  }
  if (!showTitle) return null
  return (
    <div className="flex shrink-0 items-baseline justify-between gap-4 short:hidden">
      <h2 className="relative min-w-0 overflow-x-auto overflow-y-hidden font-heading text-base font-semibold whitespace-nowrap">
        {preset ? (
          localized(preset.name)
        ) : fTex && gTex ? (
          <Tex math={`f(t) = ${fTex},\\quad g(t) = ${gTex}`} />
        ) : (
          m.ownFunctions
        )}
      </h2>
      <Tex
        math="(f*g)(t) = \int_{-\infty}^{\infty} f(\tau)\,g(t-\tau)\,\mathrm d\tau"
        className="hidden shrink-0 whitespace-nowrap lg:inline"
      />
    </div>
  )
}
