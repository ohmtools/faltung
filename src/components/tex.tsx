import { useEffect, useMemo, useState } from 'react'

import { loadedKatex, loadKatex } from '@/lib/load-katex'
import { cn } from '@/lib/utils'

type TexProps = { math: string; display?: boolean; className?: string }

export function Tex({ math, display = false, className }: TexProps) {
  const [lib, setLib] = useState(loadedKatex)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (lib) return
    let alive = true
    loadKatex().then(
      (k) => alive && setLib(k),
      () => alive && setFailed(true),
    )
    return () => {
      alive = false
    }
  }, [lib])
  const html = useMemo(
    () => lib?.renderToString(math, { displayMode: display, throwOnError: false, strict: false }),
    [lib, math, display],
  )
  // `!`: KaTeX's stylesheet lies outside Tailwind's layers and would win
  const cls = cn(
    display &&
      'relative block overflow-x-auto overflow-y-hidden [&_.katex-display]:my-2! [&_.katex-display>.katex]:text-left!',
    className,
  )
  if (html === undefined) {
    return <span className={cn(cls, failed && 'font-mono')}>{failed && math}</span>
  }
  return <span className={cls} dangerouslySetInnerHTML={{ __html: html }} />
}
