/** Atur balon di atas kepala supaya tidak saling menumpuk. Tidak tahu apa-apa soal DOM, jadi gampang dites. */

export interface Balon {
  id: number
  /** Ujung bawah balon di layar. */
  x: number
  y: number
  jauh: number
  skala: number
  /** Ukuran balon penuh. */
  lebar: number
  tinggi: number
  /** Isinya perlu dibaca sekarang: orangnya dekat, atau pesanannya sedang dibawa. */
  penting: boolean
  /** Terakhir kali tampil penuh. Sedikit diutamakan supaya tidak kedap-kedip. */
  tadiPenuh: boolean
}

export type Bentuk = 'penuh' | 'ringkas'
export interface Letak {
  x: number
  y: number
  bentuk: Bentuk
}

export const RINGKAS = { lebar: 50, tinggi: 20 }
/** Balon yang harus digeser lebih jauh dari ini supaya tidak ketutup bagian atas layar mending disembunyikan. */
const GESER_MAKS = 46

interface Kotak {
  x0: number
  x1: number
  y0: number
  y1: number
}

const tabrak = (a: Kotak, b: Kotak) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0

/**
 * Yang penting dan yang dekat dapat tempat duluan. Yang tidak muat diringkas jadi garis kesabaran saja,
 * dan kalau itu pun tidak muat, disembunyikan. Pesanannya tetap ada di kartu atas.
 */
export function susunBalon(daftar: readonly Balon[], atas: number, kiri: number, kanan: number, semuaPenuh: boolean) {
  const hasil = new Map<number, Letak>()
  const terisi: Kotak[] = []
  const nilai = (b: Balon) => b.jauh - (b.penting ? 100 : 0) - (b.tadiPenuh ? 0.6 : 0)
  const coba = (b: Balon, bentuk: Bentuk) => {
    const w = (bentuk === 'penuh' ? b.lebar : RINGKAS.lebar) * b.skala
    const h = (bentuk === 'penuh' ? b.tinggi : RINGKAS.tinggi) * b.skala
    const y = Math.max(b.y, atas + h)
    // Yang dekat pinggir digeser masuk, asal orangnya sendiri masih di layar.
    const x = b.x > kiri && b.x < kanan ? Math.min(kanan - w / 2, Math.max(kiri + w / 2, b.x)) : b.x
    if (y - b.y > GESER_MAKS && !b.penting) return false
    const k = { x0: x - w / 2 - 2, x1: x + w / 2 + 2, y0: y - h - 2, y1: y + 2 }
    if (terisi.some((t) => tabrak(t, k))) return false
    terisi.push(k)
    hasil.set(b.id, { x, y, bentuk })
    return true
  }
  for (const b of [...daftar].sort((p, q) => nilai(p) - nilai(q))) {
    if ((b.penting || semuaPenuh) && coba(b, 'penuh')) continue
    coba(b, 'ringkas')
  }
  return hasil
}
