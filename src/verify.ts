import type { Atom, Complex, Relation } from './math.ts'
export type Evidence = 'exact-instance' | 'numeric-match' | 'mismatch' | 'indeterminate'
export interface Verdict {
  status: Evidence
  description: string
  residual?: number
  tolerance?: number
}
export interface ProofRequest {
  schema: 'prime.claim.v1'
  objects: Atom[]
  relation: Relation
}
export interface ProofAdapter {
  readonly backend: 'lean4'
  check(request: ProofRequest): Promise<{ status: 'proved' | 'unverified'; certificate?: string }>
}
// Verification accepts operands, never a previously displayed result. Exact decimal arithmetic uses a common scale.
const scale = 10000n
const toFixed = (x: number) => BigInt(Math.round(x * Number(scale)))
// Independent Euler transform of Dirichlet eta. The removable denominator zeros yield no numerical verdict.
export function independentZeta(s: Complex): Complex | null {
  if (s.re < -2 || s.re > 8 || Math.abs(s.im) > 40 || !Number.isFinite(s.re + s.im)) return null
  const angle = -s.im * Math.LN2,
    amp = 2 ** (1 - s.re),
    dr = 1 - amp * Math.cos(angle),
    di = -amp * Math.sin(angle),
    den = dr * dr + di * di
  if (den < 1e-14) return null
  const n = 112,
    r = new Float64Array(n),
    j = new Float64Array(n)
  for (let k = 0; k < n; k++) {
    const a = (k + 1) ** -s.re,
      p = -s.im * Math.log(k + 1)
    r[k] = a * Math.cos(p)
    j[k] = a * Math.sin(p)
  }
  let re = 0,
    im = 0,
    w = 0.5
  for (let i = 0; i < n; i++, w *= 0.5) {
    re += w * r[0]
    im += w * j[0]
    for (let k = 0; k < n - i - 1; k++) {
      r[k] -= r[k + 1]
      j[k] -= j[k + 1]
    }
  }
  return { re: (re * dr + im * di) / den, im: (im * dr - re * di) / den }
}
function validOperand(o: Atom) {
  if (o.kind !== 'complex' && o.kind !== 'zeta') return false
  const natural = /^n[1-9]\d*$/.test(o.id)
  if (
    natural &&
    (o.re !== o.region * 36 + o.tile + 1 ||
      o.id !== 'n' + o.re ||
      o.im !== 0 ||
      !Number.isSafeInteger(o.re) ||
      o.re < 1)
  )
    return false
  return [o.re, o.im].every(
    (x) =>
      Number.isFinite(x) &&
      Math.abs(x) <= (natural ? 36000 : 10000) &&
      Math.abs(x * 10000 - Math.round(x * 10000)) < 1e-7,
  )
}
export function verify(request: ProofRequest): Verdict {
  const { relation: r, objects } = request,
    get = (id: string) => objects.find((o) => o.id === id)
  const a = get(r.a),
    b = get(r.b),
    c = r.op === 'eq' ? b : get(r.c)
  const unknown: Verdict = {
    status: 'indeterminate',
    description: 'Bu girdiler için güvenilir bir karşılaştırma yapılamadı.',
  }
  if (!a || !b || !c || !['eq', 'add', 'mul'].includes(r.op) || ![a, b, c].every(validOperand))
    return unknown
  if ([a, b, c].every((o) => o.kind === 'complex')) {
    const [ar, ai, br, bi, cr, ci] = [a.re, a.im, b.re, b.im, c.re, c.im].map(toFixed)
    const ok =
      r.op === 'eq'
        ? ar === br && ai === bi
        : r.op === 'add'
          ? ar + br === cr && ai + bi === ci
          : ar * br - ai * bi === cr * scale && ar * bi + ai * br === ci * scale
    return {
      status: ok ? 'exact-instance' : 'mismatch',
      description: ok
        ? 'Bu girdiler için eşitlik kesin aritmetikle doğrulandı.'
        : 'Bu girdiler için eşitliğin iki tarafı farklı.',
    }
  }
  const val = (x: Atom) => (x.kind === 'zeta' ? independentZeta(x) : x)
  const x = val(a),
    y = val(b),
    z = val(c)
  if (!x || !y || !z) return unknown
  const lhs =
    r.op === 'eq'
      ? x
      : r.op === 'add'
        ? { re: x.re + y.re, im: x.im + y.im }
        : { re: x.re * y.re - x.im * y.im, im: x.re * y.im + x.im * y.re }
  const residual = Math.hypot(lhs.re - z.re, lhs.im - z.im),
    tolerance = 1e-8 * Math.max(1, Math.hypot(lhs.re, lhs.im), Math.hypot(z.re, z.im))
  if (!Number.isFinite(residual + tolerance)) return unknown
  const ok = residual <= tolerance
  return {
    status: ok ? 'numeric-match' : 'mismatch',
    residual,
    tolerance,
    description: ok
      ? 'Örnekler sayısal tolerans içinde uyuşuyor. Genel ispat durumu açık.'
      : 'Örnekler sayısal tolerans dışında.',
  }
}

// The object checker reconstructs a natural tile and independently sieves its range.
export function checkObject(object: Atom, displayed: Complex | null): Verdict {
  const uncertain: Verdict = {
    status: 'indeterminate',
    description: 'Bu nesne için güvenilir bir değer doğrulanamadı.',
  }
  if (!displayed || !Number.isFinite(displayed.re + displayed.im)) return uncertain
  if (object.kind === 'zeta') {
    const v = independentZeta(object)
    if (!v) return uncertain
    const residual = Math.hypot(displayed.re - v.re, displayed.im - v.im),
      tolerance = 1e-8 * Math.max(1, Math.hypot(v.re, v.im))
    return {
      status: residual <= tolerance ? 'numeric-match' : 'mismatch',
      residual,
      tolerance,
      description:
        residual <= tolerance
          ? 'İki bağımsız zeta hesabı bu örnekte tolerans içinde uyuşuyor.'
          : 'Bağımsız örnekleme sonuçları farklı.',
    }
  }
  if (
    ![object.re, object.im].every(
      (x) =>
        Number.isFinite(x) && Math.abs(x) <= 10000 && Math.abs(x * 10000 - Math.round(x * 10000)) < 1e-7,
    ) &&
    !/^n[1-9]\d*$/.test(object.id)
  )
    return uncertain
  if (displayed.re !== object.re || displayed.im !== object.im)
    return { status: 'mismatch', description: 'Gösterilen değer nesneyle uyuşmuyor.' }
  if (/^n[1-9]\d*$/.test(object.id)) {
    const n = object.region * 36 + object.tile + 1
    if (n < 1 || n > 36000 || n !== object.re || object.im !== 0 || object.id !== 'n' + n)
      return uncertain
    const composite = new Uint8Array(n + 1)
    for (let p = 2; p * p <= n; p++)
      if (!composite[p]) for (let k = p * p; k <= n; k += p) composite[k] = 1
    return {
      status: 'exact-instance',
      description:
        n +
        (n > 1 && !composite[n]
          ? ' bu sayı alanında asal olarak doğrulandı.'
          : n === 1
            ? ' birim olarak doğrulandı.'
            : ' bileşik sayı olarak doğrulandı.'),
    }
  }
  return {
    status: 'exact-instance',
    description: 'Bu karmaşık nesnenin iki koordinatı kayıtlı ondalık değerlerle tam olarak uyuşuyor.',
  }
}
