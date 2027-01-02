import { rapikan, type Simpanan } from './simpan'

/** Simpanan jadi teks yang bisa disalin ke mana saja, lalu dipulihkan di HP atau alamat lain. */

const AWALAN = 'WR1'
/** Batas wajar, supaya teks salah tempel tidak bikin browsernya macet. */
const MAKS_KODE = 400_000
const MAKS_ISI = 4_000_000

async function lewat(data: Uint8Array<ArrayBuffer>, t: CompressionStream | DecompressionStream) {
  const baca = new Blob([data]).stream().pipeThrough(t).getReader()
  const bagian: Uint8Array<ArrayBuffer>[] = []
  let n = 0
  for (;;) {
    const { done, value } = await baca.read()
    if (done) break
    n += value.length
    if (n > MAKS_ISI) {
      await baca.cancel()
      throw new Error('kebesaran')
    }
    bagian.push(value as Uint8Array<ArrayBuffer>)
  }
  return new Uint8Array(await new Blob(bagian).arrayBuffer())
}

function keTeks(b: Uint8Array) {
  let s = ''
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192))
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

const dariTeks = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))

/** FNV-1a, cukup buat ketahuan kalau kodenya terpotong atau salah salin. */
function sidik(s: string) {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(36)
}

export async function jadiKode(s: Simpanan) {
  const isi = keTeks(await lewat(new TextEncoder().encode(JSON.stringify(s)) as Uint8Array<ArrayBuffer>, new CompressionStream('deflate')))
  return `${AWALAN}.${sidik(isi)}.${isi}`
}

/** Null kalau kodenya salah, terpotong, atau bukan dari game ini. Spasi dan baris baru dari aplikasi chat diabaikan. */
export async function bacaKode(teks: string): Promise<Simpanan | null> {
  if (teks.length > MAKS_KODE) return null
  const [awalan, tanda, isi, lebih] = teks.replace(/\s+/g, '').split('.')
  if (awalan !== AWALAN || !isi || lebih !== undefined || sidik(isi) !== tanda) return null
  try {
    const d: unknown = JSON.parse(new TextDecoder().decode(await lewat(dariTeks(isi) as Uint8Array<ArrayBuffer>, new DecompressionStream('deflate'))))
    return typeof d === 'object' && d !== null && 'hari' in d ? rapikan(d) : null
  } catch {
    return null
  }
}
