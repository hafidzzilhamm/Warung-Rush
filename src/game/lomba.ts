import { HARI, LOKASI, LOMBA, type LokasiId } from '../config'
import { warungBelumMentok } from './hari'
import type { Catatan } from './sim'
import type { Tingkat } from './upgrade'

export interface Lomba {
  nama: string
  lokasi: LokasiId
  lawan: string
  ejekan: string
  hadiah: number
  /** Poin akhir lawannya. */
  poin: number
  /** Menang yang ini berarti juara kota. */
  final: boolean
}

/** Babak berikutnya setelah menang sekian kali. Sesudah juara, tinggal mempertahankan gelar di tempat kamu jualan. */
export function babakLomba(menang: number, lokasi: LokasiId): Lomba {
  const b = LOMBA.babak[menang]
  if (b) return { ...b, poin: LOMBA.lawan[b.lokasi], final: menang === LOMBA.babak.length - 1 }
  const { lawan, ejekan, awal, tambah, maks, hadiah } = LOMBA.bertahan
  const ke = menang - LOMBA.babak.length
  return { nama: `Pertahankan gelar ke-${ke + 1}`, lokasi, lawan: lawan[ke % lawan.length]!, ejekan, hadiah, poin: Math.round((LOMBA.lawan[lokasi] * Math.min(maks, awal + ke * tambah)) / 5) * 5, final: false }
}

export const poinKamu = (c: Pick<Catatan, 'dilayani' | 'cepat' | 'ojekBeres' | 'kabur'>) =>
  Math.max(0, c.dilayani * LOMBA.poin.dilayani + c.cepat * LOMBA.poin.cepat + c.ojekBeres * LOMBA.poin.ojek + c.kabur * LOMBA.poin.kabur)

/** Poin lawan di detik tertentu. Iramanya dibuat mirip warungmu: baru jalan setelah piring pertama habis, dan beres sebentar sesudah tutup. */
export function poinLawan(akhir: number, waktu: number) {
  const t = Math.min(1, Math.max(0, (waktu - 18) / (HARI.durasi - 4)))
  return Math.round((akhir * (t + (Math.sin(t * Math.PI * 2 - Math.PI / 2) + 1) * 0.04 * (1 - t))) / 5) * 5
}

/** Warung yang sudah penuh, dan apakah sudah boleh ikut. */
export function syaratLomba(s: { lokasi: LokasiId; upgrade: Tingkat; cabang: Partial<Record<LokasiId, Tingkat>> }) {
  const semua = Object.keys(LOKASI).length
  const punya = Object.keys({ ...s.cabang, [s.lokasi]: 1 }).length
  const penuh = punya - warungBelumMentok(s).length
  return { penuh, semua, boleh: penuh === semua }
}
