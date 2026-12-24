import type { FormulaProblem } from '@/lib/formula'
import type { InputProblem, RangeProblem } from '@/lib/input'
import type { Localized } from '@/lib/presets'
import { de, en, type Messages } from '@/messages'

export const locales = ['en', 'de'] as const
export type Locale = (typeof locales)[number]

const KEY = 'faltung-locale'

function isLocale(v: unknown): v is Locale {
  return locales.some((l) => l === v)
}

function resolveLocale(): Locale {
  try {
    const stored = localStorage.getItem(KEY)
    if (isLocale(stored)) return stored
  } catch {
    /* storage is blocked */
  }
  for (const tag of navigator.languages ?? [navigator.language]) {
    const base = tag.toLowerCase().split('-')[0]
    if (isLocale(base)) return base
  }
  return 'en'
}

const locale = resolveLocale()

export const m: Messages = locale === 'de' ? de : en

export function getLocale(): Locale {
  return locale
}

export function setLocale(next: Locale) {
  try {
    localStorage.setItem(KEY, next)
  } catch {
    return // without storage the page would reload in the old language
  }
  location.reload()
}

export function followLocaleOfOtherTabs() {
  window.addEventListener('storage', (e) => {
    const storageCleared = e.key === null
    if (!storageCleared && e.key !== KEY) return
    if (resolveLocale() !== locale) location.reload()
  })
}

export function localized(v: Localized): string {
  return v[locale]
}

export function formatNumber(v: number): string {
  return v.toLocaleString(locale)
}

const fixed3 = new Intl.NumberFormat(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })

export function formatValue(v: number): string {
  return fixed3.format(Math.abs(v) < 5e-4 ? 0 : v).replace('-', '−')
}

export function formulaError(p: FormulaProblem | null): string {
  return p ? m.formulaError(p) : m.formulaFailed
}

const RANGE_ERROR: Record<RangeProblem, string> = {
  'not-numbers': m.rangeNotNumbers,
  order: m.rangeOrder,
  'too-wide': m.rangeTooWide,
}

export function rangeError(p: RangeProblem | null): string | null {
  return p && RANGE_ERROR[p]
}

export function problemText(p: InputProblem | null): string | null {
  switch (p?.in) {
    case 'f':
    case 'g':
      return `${p.in}: ${formulaError(p.problem)}`
    case 'T':
      return m.periodPositive
    case 'range':
      return rangeError(p.problem)
    default:
      return null
  }
}
