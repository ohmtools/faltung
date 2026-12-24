import { describe, expect, it } from 'vitest'

import { isIOS } from './platform'

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15'

describe('isIOS', () => {
  it('knows the iPhone, and the iPad although it says it is a Mac', () => {
    expect(isIOS({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true)
    expect(isIOS({ userAgent: MAC, maxTouchPoints: 5 })).toBe(true)
  })

  it('leaves out a Mac', () => {
    expect(isIOS({ userAgent: MAC, maxTouchPoints: 0 })).toBe(false)
  })
})
