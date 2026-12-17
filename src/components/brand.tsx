import { useId } from 'react'

import { cn } from '@/lib/utils'

/**
 * Das Logo der App (`public/logo.svg`, hier gezeichnet, damit es ohne Abruf da ist): das Zeichen
 * ohne Hintergrund, auf es beschnitten. Die Tinte ist die Textfarbe mit Licht von oben auf beiden
 * Gründen (das hellere Ende ist oben), der Schatten ist auf dem hellen schwächer.
 */
export function Logo({ className }: { className?: string }) {
  const id = useId()
  return (
    <svg aria-hidden viewBox='78 84 356 356' className={cn('size-7 shrink-0', className)}>
      <defs>
        <linearGradient id={`${id}ink`} gradientUnits='userSpaceOnUse' x1='0' y1='96' x2='0' y2='416'>
          <stop offset='0' stopColor='currentColor' className='[stop-opacity:0.8] dark:[stop-opacity:1]' />
          <stop offset='1' stopColor='currentColor' className='dark:[stop-opacity:0.86]' />
        </linearGradient>
        <linearGradient id={`${id}red`} x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0' stopColor='#F04444' />
          <stop offset='1' stopColor='#C81E1E' />
        </linearGradient>
        <linearGradient id={`${id}orange`} x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0' stopColor='#FB923C' />
          <stop offset='1' stopColor='#EA580C' />
        </linearGradient>
        <linearGradient id={`${id}blue`} x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0' stopColor='#4C8DF6' />
          <stop offset='1' stopColor='#1D4ED8' />
        </linearGradient>
        <linearGradient id={`${id}violet`} x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0' stopColor='#9166F8' />
          <stop offset='1' stopColor='#6D28D9' />
        </linearGradient>
      </defs>
      <g transform='translate(0 -40)'>
        <g className='opacity-[0.14] dark:opacity-[0.32]' transform='translate(0 8)'>
          <rect x='128' y='180' width='160' height='160' rx='22' />
          <rect x='224' y='180' width='160' height='160' rx='22' />
          <path d='M112 386H400' stroke='#000000' strokeWidth='36' strokeLinecap='round' />
          <circle cx='112' cy='386' r='30' />
          <circle cx='400' cy='386' r='30' />
        </g>
        <rect x='128' y='180' width='160' height='160' rx='22' fill={`url(#${id}blue)`} />
        <rect x='224' y='180' width='160' height='160' rx='22' fill={`url(#${id}orange)`} />
        <rect x='224' y='180' width='64' height='160' rx='22' fill={`url(#${id}violet)`} />
        <path d='M112 386H400' stroke={`url(#${id}ink)`} strokeWidth='36' strokeLinecap='round' />
        <circle cx='112' cy='386' r='30' fill={`url(#${id}ink)`} />
        <circle cx='400' cy='386' r='30' fill={`url(#${id}red)`} />
      </g>
    </svg>
  )
}

/**
 * Logo, Name und Version, unter „Über“ in den Einstellungen. Die Version zeigt, welchen Stand ein
 * Browser ausliefert.
 */
export function Brand({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-heading font-semibold', className)}>
      <Logo className="size-6" />
      {name}
      <span className="font-mono text-xs font-normal text-muted-foreground">v{__APP_VERSION__}</span>
    </span>
  )
}
