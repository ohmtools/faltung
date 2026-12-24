import { expect, it, vi } from 'vitest'

import { loadedKatex, loadKatex } from './load-katex'

it('asks again after KaTeX could not be loaded, and only once when it could', async () => {
  const chunk = vi.fn(() => {
    if (chunk.mock.calls.length === 1) throw new Error('offline')
    return { default: 'KaTeX' }
  })
  vi.doMock('./katex', chunk)

  await expect(loadKatex()).rejects.toThrow()
  expect(loadedKatex()).toBeUndefined()

  const loading = loadKatex()
  expect(loadKatex()).toBe(loading)
  expect(await loading).toBe('KaTeX')
  expect(loadedKatex()).toBe('KaTeX')
})
