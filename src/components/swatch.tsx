import { cn } from '@/lib/utils'

export type Series = 'f' | 'g'

// The colours of the curves in the plot (`readPlotColors`)
const COLOR: Record<Series, string> = {
  f: 'text-kind-ue-border',
  g: 'text-kind-pr-border',
}

export function Swatch({ series, className }: { series: Series; className?: string }) {
  return (
    <svg viewBox="0 0 16 10" aria-hidden className={cn('h-2.5 w-4 shrink-0', COLOR[series], className)}>
      <line
        x1="0"
        y1="5"
        x2="16"
        y2="5"
        stroke="currentColor"
        strokeWidth={2}
      />
    </svg>
  )
}
