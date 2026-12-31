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

export interface Kotak {
  x0: number
  x1: number
  y0: number
  y1: number
}

const tabrak = (a: Kotak, b: Kotak) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0

/**
 * Yang penting dan yang dekat dapat tempat duluan. Yang tidak muat diringkas jadi garis kesabaran saja,
 * dan kalau itu pun tidak muat, disembunyikan. Pesanannya tetap ada di kartu atas. Tempat yang sudah kepakai dicatat di `terisi`.
 */
export function susunBalon(daftar: readonly Balon[], atas: number, kiri: number, kanan: number, semuaPenuh: boolean, terisi: Kotak[] = []) {
  const hasil = new Map<number, Letak>()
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

/**
 * Cari tempat kosong buat balon ocehan di atas (x, y). Urutannya: di atas kepala, naik melewati balon yang menghalangi,
 * lalu di samping kiri atau kanannya. Kalau tidak ada yang cukup dekat, hasilnya null.
 */
export function tempatOcehan(x: number, y: number, w: number, h: number, terisi: Kotak[], atas: number, kiri: number, kanan: number) {
  if (x < kiri || x > kanan) return null
  const masuk = (t: number) => Math.min(kanan - w / 2, Math.max(kiri + w / 2, t))
  const dasar = Math.max(y, atas + h)
  if (dasar - y > GESER_MAKS) return null
  const kotak = (cx: number, bawah: number): Kotak => ({ x0: cx - w / 2 - 2, x1: cx + w / 2 + 2, y0: bawah - h - 2, y1: bawah + 2 })
  const calon: [number, number][] = [[masuk(x), dasar]]
  for (let i = 0; i < calon.length && i < 8; i++) {
    const [cx, bawah] = calon[i]!
    const k = kotak(cx, bawah)
    const halang = terisi.find((t) => tabrak(t, k))
    if (!halang) {
      terisi.push(k)
      return { x: cx, y: bawah }
    }
    const naik = halang.y0 - 3
    if (naik - h >= atas) calon.push([cx, naik])
    for (const s of [halang.x0 - w / 2 - 3, halang.x1 + w / 2 + 3]) if (Math.abs(s - x) < w * 0.75 + 20 && masuk(s) === s) calon.push([s, bawah])
  }
  return null
}
