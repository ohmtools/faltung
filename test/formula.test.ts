import katex from 'katex'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { EXAMPLES, impulsesOf, problemOf, rule, texOf, valueOf, type Impulse, type Problem } from './logic'

afterEach(() => vi.unstubAllGlobals())

describe('the value of a formula', () => {
  it.each<[formula: string, t: number, value: number, T?: number]>([
    // Functions
    ['rect(t)', 0.49, 1],
    ['rect(t)', -0.5, 0.5],
    ['rect(t)', 0.51, 0],
    ['tri(t)', 0.25, 0.75],
    ['tri(t)', -2, 0],
    ['u(t)', 0, 1],
    ['u(t)', -0.1, 0],
    ['sigma(t)', 0, 1],
    ['step(t)', 0, 1],
    ['heaviside(t)', 0, 1],
    ['sinc(t)', 0, 1],
    ['sinc(t)', 0.5, 2 / Math.PI],
    ['sinc(t)', 1, 0],
    ['gauss(t)', 0, 1],
    ['gauss(t)', 1, Math.exp(-Math.PI)],
    ['sin(t)', 1, Math.sin(1)],
    ['cos(t)', 1, Math.cos(1)],
    ['tan(t)', 1, Math.tan(1)],
    ['asin(t)', 0.5, Math.asin(0.5)],
    ['acos(t)', 0.5, Math.acos(0.5)],
    ['atan(t)', 1, Math.PI / 4],
    ['atan2(t, 1)', 1, Math.PI / 4],
    ['sinh(t)', 1, Math.sinh(1)],
    ['cosh(t)', 1, Math.cosh(1)],
    ['tanh(t)', 1, Math.tanh(1)],
    ['exp(t)', 1, Math.E],
    ['log(t)', 2, Math.LN2],
    ['ln(t)', 2, Math.LN2],
    ['log10(t)', 100, 2],
    ['log2(t)', 8, 3],
    ['sqrt(t)', 9, 3],
    ['cbrt(t)', -8, -2],
    ['abs(t)', -3, 3],
    ['sign(t)', -3, -1],
    ['floor(t)', -0.5, -1],
    ['ceil(t)', 0.5, 1],
    ['round(t)', 0.6, 1],
    ['min(t, 2, -t)', 3, -3],
    ['max(t, 2, -t)', 1, 2],
    ['pow(t, 3)', 2, 8],
    ['mod(t, 2)', -0.5, 1.5],
    // Names and numbers
    ['x', 3, 3],
    ['tau', 3, 3],
    ['T', 0, 2, 2],
    ['pi', 0, Math.PI],
    ['PI', 0, Math.PI],
    ['e', 0, Math.E],
    ['E', 0, Math.E],
    ['.5t', 3, 1.5],
    ['1.', 0, 1],
    ['2e3', 0, 2000],
    ['5%', 0, 0.05],
    // What is multiplied without a sign, and what comes first
    ['2t', 3, 6],
    ['2 t T', 3, 12, 2],
    ['2(t+1)', 3, 8],
    ['(t+1)2', 3, 8],
    ['(t)(t)', 3, 9],
    ['t t', 3, 9],
    ['exp(-t)u(t)', 1, Math.exp(-1)],
    ['1/2t', 3, 1.5],
    ['1/2T', 0, 1, 2],
    ['3/4T', 0, 1.5, 2],
    ['3T/4', 0, 1.5, 2],
    ['t/2T', 3, 0.75, 2],
    ['exp(-2t/T)', 1, Math.exp(-1), 2],
    ['1/(2t)', 2, 0.25],
    ['1/2 t^2', 2, 2],
    ['6/2(t)', 3, 9],
    ['2t/3T', 1, 1 / 3, 2],
    ['t/2t', 2, 0.5],
    ['2/T t', 3, 1 / 3, 2],
    ['1/2*t', 3, 1.5],
    ['8/4/2', 0, 1],
    ['3-2-1', 0, 0],
    ['-t^2', 3, -9],
    ['(-t)^2', 3, 9],
    ['2^-t', 1, 0.5],
    ['2^3^2', 0, 512],
    ['sin(t)^2', 1, Math.sin(1) ** 2],
    ['t--1', 3, 4],
    ['--t', 3, 3],
    ['+t', 3, 3],
    ['t%2', 3, 1],
    ['t mod 2', 3, 1],
    ['t%-2', 3, -1],
    // Comparisons and conditions
    ['t>0', 1, 1],
    ['t>0', 0, 0],
    ['t>=0', 0, 1],
    ['t<=0', 1, 0],
    ['t==1', 1, 1],
    ['t!=1', 1, 0],
    ['(t>0)*(t<T)*t/T', 0.5, 0.5],
    ['(t>0)*(t<T)*t/T', 1.5, 0],
    ['0<t<T', 0.5, 1],
    ['0<t<T', 1, 0],
    ['t>0 and t<1', 0.5, 1],
    ['t>0 && t<1', 2, 0],
    ['t<0 or t>1', 2, 1],
    ['t<0 || t>1', 0.5, 0],
    ['t>0 xor t>1', 2, 0],
    ['1 or 0 and 0', 0, 1],
    ['not(t>0)', 1, 0],
    ['t > 0 ? t : -t', -3, 3],
    ['t > 1 ? 2 : t > 0 ? 1 : 0', 0.5, 1],
    // As it is written elsewhere
    ['σ(τ)·2', 1, 2],
    ['−π', 0, -Math.PI],
    ['3–t', 1, 2],
    ['t×2⋅3', 1, 6],
    ['t≥0', 0, 1],
    ['t≤0', 1, 0],
    ['t≠0', 1, 1],
    // What is no number counts as 0
    ['1/t', 0, 0],
    ['sqrt(t)', -1, 0],
    ['log(t)', 0, 0],
    ['0/0', 0, 0],
    // An impulse is not part of the value
    ['1 + delta(t)', 0, 1],
    ['δ(t)', 0, 0],
  ])('%s at %d is %d', (formula, t, value, T) => expect(valueOf(formula, t, T)).toBeCloseTo(value, 10))

  const NO_PRODUCT = 'a name before a bracket always counts as a function'
  rule(NO_PRODUCT).each([
    ['t(t-1)', 3, 6],
    ['T(t+1)', 3, 8],
    ['2T(t+1)', 3, 16],
    ['pi(t)', 1, Math.PI],
  ])('a variable before a bracket is a factor: %s', (formula, t, value) =>
    expect(valueOf(formula, t, 2)).toBeCloseTo(value, 10),
  )

  rule('“not” takes only what stands right after it')('“not” holds for the whole comparison after it', () => {
    expect(valueOf('not t>0', -1)).toBe(1)
    expect(valueOf('not t>0', 1)).toBe(0)
  })

  it('does without evaluating text, which the Content-Security-Policy forbids', () => {
    const forbidden = vi.fn(() => {
      throw new EvalError('forbidden by the Content-Security-Policy')
    })
    vi.stubGlobal('eval', forbidden)
    vi.stubGlobal('Function', forbidden)
    expect(valueOf('0 < t < T ? sin(2pi t/T)^2 : max(t, -2)', 0.25)).toBeCloseTo(1)
    expect(forbidden).not.toHaveBeenCalled()
  })
})

describe('a mistake in a formula', () => {
  it.each<[formula: string, problem: Problem]>([
    ['', { kind: 'empty' }],
    ['   ', { kind: 'empty' }],
    ['t+', { kind: 'syntax', at: 3 }],
    ['(t', { kind: 'syntax', at: 3 }],
    ['t)', { kind: 'syntax', at: 2 }],
    ['*t', { kind: 'syntax', at: 1 }],
    ['2 3', { kind: 'syntax', at: 3 }],
    ['0,5', { kind: 'syntax', at: 2 }],
    ['t>0?t', { kind: 'syntax', at: 6 }],
    ['t²', { kind: 'syntax', at: 2 }],
    ['rect', { kind: 'needs-argument', name: 'rect' }],
    ['sin t', { kind: 'needs-argument', name: 'sin' }],
    ['y', { kind: 'unknown-symbol', name: 'y' }],
    ['tT', { kind: 'unknown-symbol', name: 'tT' }],
    ['constructor', { kind: 'unknown-symbol', name: 'constructor' }],
    ['foo(t)', { kind: 'unknown-function', name: 'foo' }],
    ['Rect(t)', { kind: 'unknown-function', name: 'Rect' }],
    ['toString(t)', { kind: 'unknown-function', name: 'toString' }],
    ['rect()', { kind: 'arity', name: 'rect', min: 1, max: 1 }],
    ['rect(t, 2)', { kind: 'arity', name: 'rect', min: 1, max: 1 }],
    ['mod(t)', { kind: 'arity', name: 'mod', min: 2, max: 2 }],
    ['max()', { kind: 'arity', name: 'max', min: 1, max: Infinity }],
    ['t!', { kind: 'operator', op: '!' }],
  ])('%j gives %j', (formula, problem) => expect(problemOf(formula)).toEqual(problem))

  it.each(['"a"', '1e400', 'Infinity', 'null', '[1]', 'a = 3', 'f(t) = t', 't; 2', 't\n2', 't.x', 't[1]', '1:3', '√t'])(
    '%j is one',
    (formula) => expect(problemOf(formula)).not.toBeNull(),
  )

  rule('the place is counted after π, τ, δ and σ have become words').each<[string, number]>([
    ['τ+', 3],
    ['δ(t', 4],
    ['t≥)', 3],
  ])('counts the characters as they were typed: %s', (formula, at) =>
    expect(problemOf(formula)).toEqual({ kind: 'syntax', at }),
  )
})

describe('the impulses of a formula', () => {
  const expectImpulses = (formula: string, expected: Impulse[], T?: number) => {
    const found = impulsesOf(formula, T)
    expect(found).toHaveLength(expected.length)
    for (const [i, { at, weight }] of expected.entries()) {
      expect(found[i].at).toBeCloseTo(at, 6)
      expect(found[i].weight).toBeCloseTo(weight, 6)
    }
  }
  const one = (at: number, weight: number): Impulse[] => [{ at, weight }]
  const SAMPLED = 'they are narrow triangles, added up at the steps of a grid'

  describe.each<{ name: string; brokenInOld?: string; cases: [string, Impulse[], number?][] }>([
    {
      name: 'lie where the argument is 0 and weigh what stands before them',
      cases: [
        ['rect(t)', []],
        ['delta(t)', one(0, 1)],
        ['dirac(t)', one(0, 1)],
        ['δ(t)', one(0, 1)],
        ['-delta(t)/2', one(0, -0.5)],
        ['2delta(t-0.5)', one(0.5, 2)],
        ['delta(t) - delta(t-T)', [...one(0, 1), ...one(3, -1)], 3],
        ['3*(rect(t) + delta(t+1))', one(-1, 3)],
        ['rect(t) + delta(t-1)*2 + delta(t-2)', [...one(1, 2), ...one(2, 1)]],
        ['delta(t) - delta(t)', []],
      ],
    },
    {
      name: 'weigh 1/|k| when time is stretched by k: δ(kt) = δ(t)/|k|',
      cases: [
        ['delta(2t)', one(0, 1 / 2)],
        ['delta(-t)', one(0, 1)],
        ['delta(2t-1)', one(0.5, 1 / 2)],
        ['delta(t/3)', one(0, 3)],
        ['delta(t/T)', one(0, 2), 2],
      ],
    },
    {
      name: 'weigh it for every k',
      brokenInOld: SAMPLED,
      cases: [
        ['delta(3t)', one(0, 1 / 3)],
        ['delta(10t)', one(0, 1 / 10)],
        ['delta(100t)', one(0, 1 / 100)],
      ],
    },
    {
      name: 'take the value that what they are multiplied by has at their place',
      brokenInOld: SAMPLED,
      cases: [
        ['t*delta(t-2)', one(2, 2)],
        ['cos(pi t)*delta(t-1)', one(1, -1)],
        ['t*delta(t)', []],
        ['exp(-t)*delta(t-1)', one(1, Math.exp(-1))],
        ['u(t)*delta(t)', one(0, 1)],
        ['rect(t)*delta(t-0.5)', one(0.5, 0.5)],
      ],
    },
    {
      name: 'are kept apart however close they are',
      brokenInOld: SAMPLED,
      cases: [
        ['delta(t) + delta(t-0.01)', [...one(0, 1), ...one(0.01, 1)]],
        ['delta(t) - delta(t-0.01)', [...one(0, 1), ...one(0.01, -1)]],
      ],
    },
    {
      name: 'stand at every zero of the argument',
      brokenInOld: SAMPLED,
      cases: [
        ['delta(t^2 - 1)', [...one(-1, 1 / 2), ...one(1, 1 / 2)]],
        ['delta(sin(pi t))*rect(t/3)', [-1, 0, 1].flatMap((at) => one(at, 1 / Math.PI))],
      ],
    },
  ])('$name', ({ brokenInOld, cases }) => {
    rule(brokenInOld).each(cases)('%s', (formula, expected, T) => expectImpulses(formula, expected, T))
  })

  rule('it draws something for these').each([
    'delta(t)^2',
    'delta(t)*delta(t)',
    'exp(delta(t))',
    'delta(t) > 0',
    '1/delta(t)',
    'delta(0)',
    'delta(delta(t))',
  ])('%s means nothing and is a mistake', (formula) => expect(problemOf(formula)).not.toBeNull())
})

describe('a formula as it is written by hand', () => {
  /** What someone reads, without the marks that only steer how it is set */
  const read = (formula: string) =>
    katex
      .renderToString(texOf(formula), { output: 'mathml', throwOnError: true, strict: false })
      .replace(/<annotation.*<\/annotation>/s, '')
      .replace(/<[^>]*>|[\s\u2061-\u2064]/g, '')
      .replace(/−/g, '-')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')

  it.each([
    ['rect(t/T)', 'rect(tT)'],
    ['2t', '2t'],
    ['delta(t-T)', 'δ(t-T)'],
    ['dirac(tau)', 'δ(τ)'],
    ['u(t)*exp(-2t/T)', 'u(t)⋅exp(-2tT)'],
    ['step(t)', 'σ(t)'],
    ['sinc(x)', 'sinc(t)'],
    ['2pi t', '2πt'],
    ['0<t<T', '0<t<T'],
    ['t>=0', 't≥0'],
    ['sqrt(t)', 't'],
    ['0.5t', '0.5t'],
  ])('%s', (formula, expected) => expect(read(formula)).toBe(expected))

  const GLUED = 'commands run into the letter after them, as in \\cdott'
  rule(GLUED).each([
    ['2*t', '2⋅t'],
    ['t>0 and t<1', 't>0∧t<1'],
    ['t<0 or t>1', 't<0∨t>1'],
    ['not t', '¬t'],
    ['floor(t)', '⌊t⌋'],
    ['ceil(t)', '⌈t⌉'],
  ])('%s', (formula, expected) => expect(read(formula)).toBe(expected))

  it.each(EXAMPLES.flatMap(({ f, g }) => [f, g]).filter((formula) => !formula.includes('*t/')))('%s can be set', (formula) =>
    expect(read(formula)).not.toBe(''),
  )
  rule(GLUED)('the ramp of the examples can be set', () => expect(read('(t>0)*(t<T)*t/T')).toBe('(t>0)⋅(t<T)⋅tT'))

  rule('PI and E are written as two letters and an E')('names a constant as in mathematics', () => {
    expect(read('PI')).toBe('π')
    expect(read('E')).toBe('e')
  })

  rule('“if” and “otherwise” are English everywhere')('has no word of a language in it', () =>
    expect(read('t > 0 ? t : 0')).not.toMatch(/if|otherwise|wenn|sonst/),
  )
})
