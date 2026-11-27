export type Complex = { re: number; im: number }
export type Atom = {
  id: string
  name: string
  kind: 'complex' | 'zeta'
  re: number
  im: number
  tile: number
  region: number
}
export type Operation = 'add' | 'mul' | 'eq'
export type Relation = { id: string; a: string; b: string; c: string; op: Operation }
export const add = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im })
export const mul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
})
export function prime(n: number) {
  if (!Number.isSafeInteger(n) || n < 2) return false
  for (let k = 2; k * k <= n; k++) if (n % k === 0) return false
  return true
}
function power(n: number, s: Complex): Complex {
  const amp = Math.pow(n, -s.re),
    phase = -s.im * Math.log(n)
  return { re: amp * Math.cos(phase), im: amp * Math.sin(phase) }
}
export function zetaDomain(s: Complex) {
  return (
    Number.isFinite(s.re) && Number.isFinite(s.im) && s.re >= -2 && s.re <= 8 && Math.abs(s.im) <= 40
  )
}
export function zeta(s: Complex): Complex | null {
  if (!zetaDomain(s) || (s.re === 1 && s.im === 0)) return null
  const n = 32
  let sum: Complex = { re: 0, im: 0 }
  for (let k = 1; k < n; k++) sum = add(sum, power(k, s))
  const tail = power(n, s),
    d = (s.re - 1) ** 2 + s.im ** 2
  sum = add(sum, mul(tail, { re: 0.5 + (n * (s.re - 1)) / d, im: (-n * s.im) / d }))
  const coeff = [1 / 12, -1 / 720, 1 / 30240, -1 / 1209600, 1 / 47900160, -691 / 1307674368000]
  let rising: Complex = { re: 1, im: 0 }
  for (let i = 0; i < coeff.length * 2 - 1; i++) {
    rising = mul(rising, { re: s.re + i, im: s.im })
    if (i % 2 === 0) {
      const q = coeff[i / 2] / n ** (i + 1)
      sum = add(sum, mul(tail, { re: rising.re * q, im: rising.im * q }))
    }
  }
  return sum
}
export const valueOf = (a: Atom): Complex | null =>
  a.kind === 'zeta' ? zeta(a) : { re: a.re, im: a.im }
export function worldAtom(n: number): Atom {
  return {
    id: 'n' + n,
    name: prime(n) ? 'Asal kristal' : 'Sayı taşı',
    kind: 'complex',
    re: n,
    im: 0,
    tile: (n - 1) % 36,
    region: Math.floor((n - 1) / 36),
  }
}
export function fmt(x: number, digits = 5) {
  return Number(x.toFixed(digits)).toLocaleString('tr-TR', {
    maximumFractionDigits: digits,
    useGrouping: false,
  })
}
export function complexText(s: Complex | null, digits = 5): string {
  if (!s) return 'Tanımsız'
  if (Math.abs(s.im) < 0.5 * 10 ** -digits) return fmt(s.re, digits)
  if (Math.abs(s.re) < 0.5 * 10 ** -digits) return fmt(s.im, digits) + 'i'
  return fmt(s.re, digits) + (s.im < 0 ? ' − ' : ' + ') + fmt(Math.abs(s.im), digits) + 'i'
}
export function validInput(x: number) {
  return Number.isFinite(x) && Math.abs(x) <= 10000 && Math.abs(x * 10000 - Math.round(x * 10000)) < 1e-7
}
