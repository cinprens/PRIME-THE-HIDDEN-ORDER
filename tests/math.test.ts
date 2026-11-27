import test from 'node:test'
import assert from 'node:assert/strict'
import { prime, zeta, worldAtom, validInput } from '../src/math.ts'
import { verify, independentZeta, checkObject } from '../src/verify.ts'
import { encoded, initial } from '../src/store.ts'
import type { Atom, Complex, Operation } from '../src/math.ts'
const close = (a: Complex | null, re: number, im: number, eps = 1e-9) => {
  assert.ok(a)
  assert.ok(Math.hypot(a.re - re, a.im - im) < eps, JSON.stringify(a))
}
const point = (id: string, re: number, im = 0, kind: Atom['kind'] = 'complex'): Atom => ({
  id,
  name: id,
  re,
  im,
  kind,
  region: 0,
  tile: 0,
})
function check(a: Atom, b: Atom, c: Atom, op: Operation) {
  return verify({
    schema: 'prime.claim.v1',
    objects: [a, b, c],
    relation: { id: 'r', a: a.id, b: b.id, c: c.id, op },
  })
}
test('İlk ada tam 11 asal içerir', () =>
  assert.deepEqual(
    Array.from({ length: 36 }, (_, i) => i + 1).filter(prime),
    [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31],
  ))
test('Asallık sınırları ve karesel bileşik sayılar', () => {
  for (const n of [1, 0, -7, 2.5, 49, 121, 9409, NaN, Infinity]) assert.equal(prime(n), false)
  assert.equal(prime(35999), true)
})
test('Sayı alanları yeniden üretilebilir ve çakışmaz', () => {
  for (const n of [1, 36, 37, 5048, 36000]) {
    const x = worldAtom(n)
    assert.equal(x.region * 36 + x.tile + 1, n)
  }
})
test('Zeta ve bağımsız hesaplayıcı bilinen gerçek değerlerle uyuşur', () => {
  for (const f of [zeta, independentZeta]) {
    close(f({ re: 2, im: 0 }), Math.PI ** 2 / 6, 0)
    close(f({ re: 0, im: 0 }), -0.5, 0)
    close(f({ re: -1, im: 0 }), -1 / 12, 0)
    close(f({ re: -2, im: 0 }), 0, 0)
    close(f({ re: 0.5, im: 0 }), -1.4603545088095868, 0)
  }
})
test('Karmaşık örnek, eşlenik ve bilinen sıfır komşuluğu', () => {
  for (const f of [zeta, independentZeta]) {
    close(f({ re: 0.5, im: 14 }), 0.0222411426099936, -0.10325812326645, 1e-10)
    close(f({ re: 0.5, im: -14 }), 0.0222411426099936, 0.10325812326645, 1e-10)
    close(f({ re: 0.5, im: 14.134725141734694 }), 0, 0, 1e-10)
  }
})
test('Kutup, bölge sınırı ve eta paydası', () => {
  for (const p of [
    { re: 1, im: 0 },
    { re: 0, im: 41 },
    { re: 9, im: 1 },
    { re: NaN, im: 0 },
  ]) {
    assert.equal(zeta(p), null)
    assert.equal(independentZeta(p), null)
  }
  assert.equal(independentZeta({ re: 1, im: (2 * Math.PI) / Math.LN2 }), null)
  assert.ok(zeta({ re: 1, im: (2 * Math.PI) / Math.LN2 }))
})
test('İki farklı zeta yöntemi örnekleme bölgesinde karşılaştırılır', () => {
  for (const re of [-2, -1, 0.5, 1, 3, 8])
    for (const im of [-40, -21.5, -1, 1, 17.25, 40]) {
      const a = zeta({ re, im })!
      close(independentZeta({ re, im }), a.re, a.im, 2e-8 * Math.max(1, Math.hypot(a.re, a.im)))
    }
})
test('Ondalık ve karmaşık çarpım kesin aritmetikle kontrol edilir', () => {
  assert.equal(check(point('a', 0.1), point('b', 0.2), point('c', 0.3), 'add').status, 'exact-instance')
  assert.equal(check(point('a', 0, 1), point('b', 0, 1), point('c', -1), 'mul').status, 'exact-instance')
  assert.equal(
    check(point('a', 9999.9999), point('b', 1), point('c', 9999.9999), 'mul').status,
    'exact-instance',
  )
})
test('Yanlış tekil iddia ve tanımsız iddia kabul edilmez', () => {
  assert.equal(check(point('a', 3), point('b', 4), point('c', 8), 'add').status, 'mismatch')
  assert.equal(
    check(point('a', 1, 0, 'zeta'), point('b', 4), point('c', 8), 'add').status,
    'indeterminate',
  )
})
test('Zeta uyuşması yalnızca sayısal kayıt üretir', () => {
  assert.equal(
    check(point('a', 0, 0, 'zeta'), point('b', -0.5), point('c', 0), 'eq').status,
    'numeric-match',
  )
  assert.equal(check(point('a', 0, 0, 'zeta'), point('b', 1), point('c', 0), 'eq').status, 'mismatch')
})
test('Girdi hassasiyeti ve küçük kayıtlar', () => {
  assert.equal(validInput(0.00001), false)
  assert.equal(validInput(3.1234), true)
  assert.ok(encoded(initial()) < 250)
  const s = initial()
  for (let i = 0; i < 256; i++) s.objects.push(point('o' + i, i, -i))
  assert.ok(encoded(s) < 35 * 1024)
})

test('Son ada ve bozuk işlemler', () => {
  const n = worldAtom(36000)
  assert.equal(check(n, n, n, 'eq').status, 'exact-instance')
  assert.equal(
    check(point('a', 1), point('b', 3), point('c', 3), 'unknown' as Operation).status,
    'indeterminate',
  )
})
test('Bağımsız nesne denetimi hatalı gösterimleri ayıklar', () => {
  const a = worldAtom(21)
  assert.equal(checkObject(a, { re: 21, im: 0 }).status, 'exact-instance')
  assert.match(checkObject(a, { re: 21, im: 0 }).description, /bileşik/)
  assert.equal(checkObject(a, { re: 13, im: 0 }).status, 'mismatch')
  assert.equal(checkObject(point('p', 2, 0, 'zeta'), { re: 0, im: 0 }).status, 'mismatch')
})
