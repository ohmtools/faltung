import { describe, expect, it } from 'vitest'

import { insertBlock } from './insert'

describe('insertBlock', () => {
  it('puts the caret between the brackets', () => {
    expect(insertBlock('2*', 'rect()', { from: 2, to: 2 })).toEqual({ value: '2*rect()', caret: 7 })
  })

  it('puts it behind a block without brackets', () => {
    expect(insertBlock('t/', 'T', { from: 2, to: 2 })).toEqual({ value: 't/T', caret: 3 })
  })

  it('replaces the selection', () => {
    expect(insertBlock('rect(foo)', 'T', { from: 5, to: 8 })).toEqual({ value: 'rect(T)', caret: 6 })
  })
})
