import type { Atom, Relation } from './math.ts'
import type { Verdict } from './verify.ts'
export type Entry = {
  id: string
  time: number
  text: string
  type: 'observation' | 'check'
  detail: string
}
export type Game = {
  version: 1
  region: number
  player: number
  selected: string
  objects: Atom[]
  relations: Relation[]
  journal: Entry[]
  motion: boolean
  sound: boolean
  labels: boolean
}
export const initial = (): Game => ({
  version: 1,
  region: 0,
  player: 26,
  selected: 'n13',
  objects: [],
  relations: [],
  journal: [],
  motion: true,
  sound: false,
  labels: true,
})
export const encoded = (s: Game) => new TextEncoder().encode(JSON.stringify(s)).byteLength
export function statusText(v: Verdict['status']) {
  return {
    'exact-instance': 'Tekil eşitlik doğrulandı',
    'numeric-match': 'Sayısal uyuşma',
    mismatch: 'Uyuşmazlık',
    indeterminate: 'Belirsiz sonuç',
  }[v]
}
let database: Promise<IDBDatabase> | undefined
let previous: string | undefined
let writes = Promise.resolve()
function open() {
  return (database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('prime-hidden-order', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('worlds')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  }))
}
export async function load(): Promise<Game> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const read = db.transaction('worlds').objectStore('worlds').get('atlas')
    read.onsuccess = () => {
      try {
        previous = read.result
        if (previous === undefined) return resolve(initial())
        const s = JSON.parse(previous)
        if (
          s.version !== 1 ||
          !Array.isArray(s.objects) ||
          !Array.isArray(s.relations) ||
          !Array.isArray(s.journal) ||
          !Number.isInteger(s.region) ||
          s.region < 0 ||
          s.region > 999 ||
          !Number.isInteger(s.player) ||
          s.player < 0 ||
          s.player >= 36
        )
          throw Error('Kayıt biçimi okunamadı.')
        resolve({ ...initial(), ...s })
      } catch (error) {
        reject(error)
      }
    }
    read.onerror = () => reject(read.error)
  })
}
export function save(s: Game) {
  const payload = JSON.stringify(s)
  const task = writes
    .catch(() => {})
    .then(async () => {
      const db = await open()
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('worlds', 'readwrite'),
          store = tx.objectStore('worlds')
        const read = store.get('atlas')
        let conflict = false
        read.onsuccess = () => {
          if (read.result === payload) return
          if (read.result !== previous) {
            conflict = true
            tx.abort()
            return
          }
          store.put(payload, 'atlas')
        }
        tx.oncomplete = () => {
          previous = payload
          resolve()
        }
        tx.onerror = () => reject(tx.error)
        tx.onabort = () =>
          reject(
            conflict
              ? new Error('Başka sekme kaydı güncelledi. En son kaydı açmak için sayfayı yenile.')
              : tx.error,
          )
      })
    })
  writes = task
  return task
}
