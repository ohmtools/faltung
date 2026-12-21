import { create, parseDependencies, type MathNode } from 'mathjs'

const math = create({ parseDependencies })

export type Scope = Record<string, (...args: number[]) => number>

const rect = (x: number) => {
  const a = Math.abs(x)
  return a < 0.5 ? 1 : a === 0.5 ? 0.5 : 0
}
const step = (x: number) => (x >= 0 ? 1 : 0)

const BASE_WITHOUT_IMPULSES: Scope = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  atan2: Math.atan2, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  exp: Math.exp, log: Math.log, ln: Math.log, log10: Math.log10, log2: Math.log2,
  sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, sign: Math.sign,
  floor: Math.floor, ceil: Math.ceil, round: Math.round,
  min: Math.min, max: Math.max, pow: Math.pow,
  mod: (a, b) => ((a % b) + b) % b,
  rect,
  tri: (x) => Math.max(0, 1 - Math.abs(x)),
  u: step, sigma: step, step, heaviside: step,
  sinc: (x) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)),
  gauss: (x) => Math.exp(-Math.PI * x * x),
}

const ARITY: Record<string, [min: number, max: number]> = {
  atan2: [2, 2], pow: [2, 2], mod: [2, 2], min: [1, Infinity], max: [1, Infinity],
  delta: [1, 1], dirac: [1, 1],
}
const FUNCTIONS = new Set([...Object.keys(BASE_WITHOUT_IMPULSES), 'delta', 'dirac'])

const CONSTANTS: Record<string, number> = { pi: Math.PI, PI: Math.PI, e: Math.E, E: Math.E }
const VARIABLES = new Set(['t', 'x', 'tau'])

let pulseHalfWidth = 0.01
export function setPulseHalfWidth(h: number) {
  pulseHalfWidth = h
}

const triangleOfArea1 = (x: number) => Math.max(0, 1 - Math.abs(x) / pulseHalfWidth) / pulseHalfWidth

export const SCOPE_REGULAR: Scope = { ...BASE_WITHOUT_IMPULSES, delta: () => 0, dirac: () => 0 }
export const SCOPE_PULSE: Scope = { ...BASE_WITHOUT_IMPULSES, delta: triangleOfArea1, dirac: triangleOfArea1 }

export type FormulaProblem =
  | { kind: 'empty' }
  | { kind: 'syntax'; at?: number }
  | { kind: 'invalid-call' }
  | { kind: 'constant' }
  | { kind: 'needs-argument'; name: string }
  | { kind: 'unknown-symbol'; name: string }
  | { kind: 'unknown-function'; name: string }
  | { kind: 'arity'; name: string; min: number; max: number }
  | { kind: 'operator'; op: string }
  | { kind: 'comparison' }
  | { kind: 'unsupported' }

export class FormulaError extends Error {
  readonly problem: FormulaProblem
  constructor(problem: FormulaProblem) {
    super(problem.kind)
    this.problem = problem
  }
}

type Ev = (x: number) => number
type Out = { ev: Ev; constantValue?: number }

const constant = (v: number): Out => ({ ev: () => v, constantValue: v })
const foldConstants = (ev: Ev, parts: Out[], pure = true): Out =>
  pure && parts.every((p) => p.constantValue !== undefined) ? constant(ev(0)) : { ev }

type ArithVariants = [
  general: (a: Ev, b: Ev) => Ev,
  constantRight: (a: Ev, k: number) => Ev,
  constantLeft: (k: number, b: Ev) => Ev,
]
const ARITH: Record<string, ArithVariants> = {
  add: [(a, b) => (x) => a(x) + b(x), (a, k) => (x) => a(x) + k, (k, b) => (x) => k + b(x)],
  subtract: [(a, b) => (x) => a(x) - b(x), (a, k) => (x) => a(x) - k, (k, b) => (x) => k - b(x)],
  multiply: [(a, b) => (x) => a(x) * b(x), (a, k) => (x) => a(x) * k, (k, b) => (x) => k * b(x)],
  divide: [(a, b) => (x) => a(x) / b(x), (a, k) => (x) => a(x) / k, (k, b) => (x) => k / b(x)],
}
ARITH.dotMultiply = ARITH.multiply
ARITH.dotDivide = ARITH.divide

function arith(fn: string, a: Out, b: Out): Ev {
  const [general, constantRight, constantLeft] = ARITH[fn]
  if (b.constantValue !== undefined) return constantRight(a.ev, b.constantValue)
  if (a.constantValue !== undefined) return constantLeft(a.constantValue, b.ev)
  return general(a.ev, b.ev)
}

const BINARY: Record<string, (a: Ev, b: Ev, M: Scope) => Ev> = {
  pow: (a, b, M) => {
    const pow = M.pow
    return (x) => pow(a(x), b(x))
  },
  mod: (a, b, M) => {
    const mod = M.mod
    return (x) => mod(a(x), b(x))
  },
  and: (a, b) => (x) => +(!!a(x) && !!b(x)),
  or: (a, b) => (x) => +(!!a(x) || !!b(x)),
  xor: (a, b) => (x) => +(!a(x) !== !b(x)),
  smaller: (a, b) => (x) => +(a(x) < b(x)),
  larger: (a, b) => (x) => +(a(x) > b(x)),
  smallerEq: (a, b) => (x) => +(a(x) <= b(x)),
  largerEq: (a, b) => (x) => +(a(x) >= b(x)),
  equal: (a, b) => (x) => +(a(x) === b(x)),
  unequal: (a, b) => (x) => +(a(x) !== b(x)),
}
BINARY.dotPow = BINARY.pow

const COMPARE: Record<string, (a: number, b: number) => boolean> = {
  smaller: (a, b) => a < b,
  larger: (a, b) => a > b,
  smallerEq: (a, b) => a <= b,
  largerEq: (a, b) => a >= b,
  equal: (a, b) => a === b,
  unequal: (a, b) => a !== b,
}

const UNARY: Record<string, (a: Ev) => Ev> = {
  unaryMinus: (a) => (x) => -a(x),
  unaryPlus: (a) => a,
  not: (a) => (x) => +!a(x),
}

function fnName(node: MathNode): string {
  const fn = (node as unknown as { fn: MathNode }).fn
  if (fn && fn.type === 'SymbolNode') return (fn as unknown as { name: string }).name
  throw new FormulaError({ kind: 'invalid-call' })
}

function call(f: (...args: number[]) => number, args: Ev[]): Ev {
  if (args.length === 1) {
    const [a] = args
    return (x) => f(a(x))
  }
  if (args.length === 2) {
    const [a, b] = args
    return (x) => f(a(x), b(x))
  }
  return (x) => f(...args.map((a) => a(x)))
}

function toClosures(node: MathNode, T: number, M: Scope): Out {
  const n = node as unknown as Record<string, unknown>
  switch (node.type) {
    case 'ConstantNode': {
      const v = n.value
      if (typeof v === 'number' && Number.isFinite(v)) return constant(v)
      if (typeof v === 'boolean') return constant(v ? 1 : 0)
      throw new FormulaError({ kind: 'constant' })
    }
    case 'SymbolNode': {
      const name = n.name as string
      if (VARIABLES.has(name)) return { ev: (x) => x }
      if (name === 'T') return constant(T)
      if (Object.hasOwn(CONSTANTS, name)) return constant(CONSTANTS[name])
      if (FUNCTIONS.has(name)) throw new FormulaError({ kind: 'needs-argument', name })
      throw new FormulaError({ kind: 'unknown-symbol', name })
    }
    case 'ParenthesisNode':
      return toClosures(n.content as MathNode, T, M)
    case 'OperatorNode': {
      const fn = n.fn as string
      const args = (n.args as MathNode[]).map((a) => toClosures(a, T, M))
      if (Object.hasOwn(ARITH, fn) && args.length === 2) return foldConstants(arith(fn, args[0], args[1]), args)
      if (Object.hasOwn(BINARY, fn) && args.length === 2) return foldConstants(BINARY[fn](args[0].ev, args[1].ev, M), args)
      if (Object.hasOwn(UNARY, fn) && args.length === 1) return foldConstants(UNARY[fn](args[0].ev), args)
      throw new FormulaError({ kind: 'operator', op: n.op as string })
    }
    case 'FunctionNode': {
      const name = fnName(node)
      if (!FUNCTIONS.has(name)) throw new FormulaError({ kind: 'unknown-function', name })
      const args = (n.args as MathNode[]).map((a) => toClosures(a, T, M))
      const [lo, hi] = ARITY[name] ?? [1, 1]
      if (args.length < lo || args.length > hi) {
        throw new FormulaError({ kind: 'arity', name, min: lo, max: hi })
      }
      const ev = call(M[name], args.map((a) => a.ev))
      const pure = name !== 'delta' && name !== 'dirac'
      return foldConstants(ev, args, pure)
    }
    case 'ConditionalNode': {
      const c = toClosures(n.condition as MathNode, T, M)
      const a = toClosures(n.trueExpr as MathNode, T, M)
      const b = toClosures(n.falseExpr as MathNode, T, M)
      if (c.constantValue !== undefined) return c.constantValue ? a : b
      const [ce, ae, be] = [c.ev, a.ev, b.ev]
      return { ev: (x) => (ce(x) ? ae(x) : be(x)) }
    }
    case 'RelationalNode': {
      const params = (n.params as MathNode[]).map((p) => toClosures(p, T, M))
      const cmps = (n.conditionals as string[]).map((c) => {
        if (!Object.hasOwn(COMPARE, c)) throw new FormulaError({ kind: 'comparison' })
        return COMPARE[c]
      })
      const evs = params.map((p) => p.ev)
      const ev: Ev = (x) => {
        let left = evs[0](x)
        for (let i = 0; i < cmps.length; i++) {
          const right = evs[i + 1](x)
          if (!cmps[i](left, right)) return 0
          left = right
        }
        return 1
      }
      return foldConstants(ev, params)
    }
  }
  throw new FormulaError({ kind: 'unsupported' })
}

function unicodeToMathjs(src: string): string {
  return src
    .replace(/τ/g, 'tau')
    .replace(/δ/g, 'delta')
    .replace(/σ/g, 'sigma')
    .replace(/π/g, 'pi')
    .replace(/[·×⋅]/g, '*')
    .replace(/[−–]/g, '-')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≠/g, '!=')
    .replace(/&&/g, ' and ')
    .replace(/\|\|/g, ' or ')
}

const TEX_FN: Record<string, string> = {
  rect: '\\operatorname{rect}', tri: '\\operatorname{tri}', sinc: '\\operatorname{sinc}',
  gauss: '\\operatorname{gauss}', sigma: '\\sigma', u: 'u', step: '\\sigma', heaviside: '\\sigma',
  delta: '\\delta', dirac: '\\delta', ln: '\\ln', sign: '\\operatorname{sgn}',
}

function texHandler(node: MathNode, options: object): string | undefined {
  const n = node as unknown as Record<string, unknown>
  if (node.type === 'SymbolNode') {
    if (n.name === 'tau') return '\\tau'
    if (n.name === 'x' || n.name === 't') return 't'
    if (n.name === 'T') return 'T'
  }
  if (node.type === 'FunctionNode') {
    const fn = n.fn as { name?: string }
    const name = fn?.name
    if (name && name in TEX_FN) {
      const args = (n.args as MathNode[]).map((a) => a.toTex(options)).join(',')
      return `${TEX_FN[name]}\\!\\left(${args}\\right)`
    }
  }
  return undefined
}

export type CompiledFormula = {
  at: (T: number, M: Scope) => (x: number) => number
  evaluate: (x: number, T: number, M: Scope) => number
  hasImpulses: boolean
  tex: string
}

export function compileFormula(src: string): CompiledFormula {
  const s = unicodeToMathjs(String(src)).trim()
  if (!s) throw new FormulaError({ kind: 'empty' })
  let node: MathNode
  try {
    node = math.parse(s)
  } catch (e) {
    const msg = e instanceof Error ? e.message : ''
    const m = /\(char (\d+)\)/.exec(msg)
    throw new FormulaError(m ? { kind: 'syntax', at: Number(m[1]) } : { kind: 'syntax' })
  }
  const parsed = node
  const at = (T: number, M: Scope) => {
    const raw = toClosures(parsed, T, M).ev
    return (x: number) => {
      const v = raw(x)
      return Number.isFinite(v) ? v : 0
    }
  }
  at(1, SCOPE_REGULAR)
  const evaluate = (x: number, T: number, M: Scope) => at(T, M)(x)
  let tex = ''
  try {
    tex = node.toTex({ handler: texHandler, implicit: 'hide', parenthesis: 'keep' })
  } catch {
    tex = ''
  }
  let hasImpulses = false
  node.traverse((c) => {
    if (c.type === 'FunctionNode') {
      const name = (c as unknown as { fn: { name?: string } }).fn?.name
      if (name === 'delta' || name === 'dirac') hasImpulses = true
    }
  })
  return { at, evaluate, hasImpulses, tex }
}

export type BoundFn = {
  withoutImpulses: (x: number) => number
  impulsesAsPulses: (x: number) => number
  hasImpulses: boolean
}

export function bind(c: CompiledFormula, T: number): BoundFn {
  return {
    withoutImpulses: c.at(T, SCOPE_REGULAR),
    impulsesAsPulses: c.at(T, SCOPE_PULSE),
    hasImpulses: c.hasImpulses,
  }
}
