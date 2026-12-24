export type Katex = typeof import('katex').default

let katex: Katex | undefined
let loading: Promise<Katex> | undefined

export const loadedKatex = () => katex

export function loadKatex(): Promise<Katex> {
  loading ??= import('./katex').then(
    (m) => (katex = m.default),
    (e: unknown) => {
      loading = undefined
      throw e
    },
  )
  return loading
}
