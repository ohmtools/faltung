import { expect, numberIn, OLD, test, WITHOUT_MOTION, type Functions } from './app'

test.use(WITHOUT_MOTION)

type Case = Functions & {
  t: number
  /** The exact integral, in units of T unless the result has impulses' plain numbers */
  is: number
  plain?: boolean
  brokenInOld?: string
}

const EDGES = 'its sum over fixed steps is wrong by up to one step where a function jumps'
const WINDOW = 'it integrates only near the plotted range'
const SAMPLED = 'it samples impulses as narrow triangles'

const CASES: Case[] = [
  { f: 'rect(t/T)', g: 'rect(t/T)', t: 0, is: 1, brokenInOld: EDGES },
  { f: 'rect(t/T)', g: 'rect(t/T)', a: '-5', b: '5', t: 0, is: 1, brokenInOld: EDGES },
  { f: 'rect(t/T)', g: 'rect(t/T)', a: '-50', b: '50', t: 0, is: 1, brokenInOld: EDGES },
  { f: 'rect(t/T)', g: '-2*rect(t/T)', T: '2', a: '-2.5', b: '2.5', t: 0.5, is: -1 },
  { f: 'rect(t/T)', g: 'u(t)*exp(-2t/T)', a: '-2.5', b: '2.5', t: 0.5, is: (1 - Math.exp(-2)) / 2 },
  { f: 'u(t)*exp(-t/T)/T', g: 'u(t)', a: '-1', b: '5', t: 2, is: 1 - Math.exp(-2), brokenInOld: EDGES },
  { f: 'u(t)*exp(-t/T)/T', g: 'u(t)', a: '4', b: '5', t: 4.5, is: 1 - Math.exp(-4.5), brokenInOld: WINDOW },
  { f: 'rect(t/T - 20)', g: 'rect(t/T + 20)', t: 0, is: 1, brokenInOld: WINDOW },
  { f: 'rect(10t/T)', g: 'rect(t/T)', a: '-100', b: '100', t: 0, is: 0.1, brokenInOld: EDGES },
  { f: 'gauss(t/T)', g: 'gauss(t/T)', t: 0, is: Math.SQRT1_2 },
  { f: '(t>0)*(t<T)*t/T', g: 'rect(t/T)', a: '-2.5', b: '2.5', t: 0.5, is: 0.5, brokenInOld: EDGES },
  { f: 'sin(t)', g: 'rect(t)', a: '-2.5', b: '2.5', t: 1, is: 2 * Math.sin(0.5) * Math.sin(1) },
  { f: 'delta(t) + delta(t-T)', g: 'tri(t/T)', a: '-2.5', b: '2.5', t: 1.5, is: 0.5, plain: true },
  { f: 'delta(3t/T)', g: 'tri(t/T)', t: 0, is: 1 / 3, plain: true, brokenInOld: SAMPLED },
  { f: 'u(t)', g: 'delta(t) - delta(t-T)', a: '-2.5', b: '2.5', t: 0.5, is: 1, plain: true },
]

const ONE_IN_THE_LAST_DIGIT = 0.001

for (const { t, is, plain = false, brokenInOld, ...functions } of CASES) {
  const [a, b] = [Number(functions.a ?? -2), Number(functions.b ?? 2)]
  test(`${JSON.stringify(functions)} at ${t} T`, async ({ app }) => {
    test.fail(OLD && !!brokenInOld, brokenInOld)
    await app.openAt((t - a) / (b - a), functions)
    await expect(app.result).toHaveText(plain ? /\d$/ : /\d T$/)
    expect(Math.abs((await numberIn(app.result)) - is)).toBeLessThan(ONE_IN_THE_LAST_DIGIT + 1e-9)
  })
}
