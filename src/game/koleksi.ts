import { AKRAB, HIASAN, KENALAN, LOKASI, MENU, PENCAPAIAN, type Hiasan, type KejutanId, type MenuId, type PencapaianId, type SlotHias, type SuasanaId, type Ukuran } from '../config'
import type { Rekap, Simpanan } from '../store/simpan'
import { ceritaTamat } from './cerita'
import type { Catatan, Sim } from './sim'

/** Yang dikumpulkan dari hari ke hari: statistik, pencapaian, album pelanggan, dan hiasan. */

export interface Statistik {
  dilayani: number
  jualan: number
  tip: number
  cepat: number
  ojek: number
  vlogger: number
  target: number
  /** Hari yang ketiga targetnya beres. */
  sapuBersih: number
  hariUtuh: number
  hariTerbaik: number
  bintang: number
  hujan: number
  festival: number
  festivalSapu: number
  terjual: Partial<Record<MenuId, number>>
  kejutan: Partial<Record<KejutanId, number>>
}

export const STATISTIK_KOSONG: Statistik = { dilayani: 0, jualan: 0, tip: 0, cepat: 0, ojek: 0, vlogger: 0, target: 0, sapuBersih: 0, hariUtuh: 0, hariTerbaik: 0, bintang: 0, hujan: 0, festival: 0, festivalSapu: 0, terjual: {}, kejutan: {} }

export interface Hias {
  punya: string[]
  pakai: Record<SlotHias, string>
  pajangan: string[]
}

export const HIAS_AWAL: Hias = { punya: [], pakai: { atap: 'atap-klasik', lampu: 'lampu-pasar', kursi: 'kursi-campur', lantai: 'lantai-krem', baju: 'baju-biasa' }, pajangan: [] }

function jumlahkan<T extends Partial<Record<string, number>>>(a: T, b: T): T {
  const h: Record<string, number | undefined> = { ...a }
  for (const [k, n] of Object.entries(b)) h[k] = (h[k] ?? 0) + (n ?? 0)
  return h as T
}

interface HasilHari {
  suasana: SuasanaId
  target: { beres: boolean; acara?: boolean }[]
  bintang: number
  /** Uang yang masuk dari kerja hari itu, tanpa setoran cabang dan hadiah pencapaian. */
  penghasilan: number
  catatan: Pick<Catatan, 'dilayani' | 'kabur' | 'jualan' | 'kembalian' | 'tip' | 'ojek'> & Partial<Catatan>
}

/** Statistik lama ditambah satu hari. */
export function tambahHari(st: Statistik, h: HasilHari): Statistik {
  const c = h.catatan
  const beres = h.target.filter((t) => t.beres).length
  // Pesanan dari cerita boleh dicicil, jadi tidak menghalangi sapu bersih.
  const harian = h.target.filter((t) => !t.acara)
  const sapu = harian.length > 0 && harian.every((t) => t.beres) ? 1 : 0
  return {
    dilayani: st.dilayani + c.dilayani,
    jualan: st.jualan + c.jualan + c.ojek - c.kembalian,
    tip: st.tip + c.tip,
    cepat: st.cepat + (c.cepat ?? 0),
    ojek: st.ojek + (c.ojekBeres ?? 0),
    vlogger: st.vlogger + (c.reviewBagus ?? 0),
    target: st.target + beres,
    sapuBersih: st.sapuBersih + sapu,
    hariUtuh: st.hariUtuh + (c.kabur === 0 && c.dilayani >= 5 ? 1 : 0),
    hariTerbaik: Math.max(st.hariTerbaik, h.penghasilan),
    // 4.95 ke atas sudah ditulis 5.0 di layar.
    bintang: Math.max(st.bintang, Math.round(h.bintang * 10) / 10),
    hujan: st.hujan + (h.suasana === 'hujan' ? 1 : 0),
    festival: st.festival + (h.suasana === 'festival' ? 1 : 0),
    festivalSapu: st.festivalSapu + (h.suasana === 'festival' ? sapu : 0),
    terjual: jumlahkan(st.terjual, c.terjual ?? {}),
    kejutan: jumlahkan(st.kejutan, c.kejutan ?? {}),
  }
}

/** Untuk simpanan dari sebelum ada statistik: dihitung dari buku kasnya. */
export const dariRiwayat = (riwayat: Rekap[]) =>
  riwayat.reduce((st, r) => tambahHari(st, { suasana: r.suasana, target: r.target, bintang: r.bintang, penghasilan: r.penghasilan - r.setoran, catatan: r }), STATISTIK_KOSONG)

/** Statistik dan album kalau hari yang sedang jalan ditutup sekarang. */
export function hasilSim(s: Pick<Simpanan, 'statistik' | 'album'>, sim: Sim) {
  const c = sim.catatan
  const selesai = sim.fase === 'selesai'
  const statistik = tambahHari(s.statistik, {
    suasana: sim.suasana,
    target: sim.target,
    bintang: sim.bintang,
    penghasilan: c.jualan + c.ojek + c.tip + c.bonus - c.kembalian - c.biaya,
    catatan: c,
  })
  // Yang baru sah setelah warung tutup.
  const { hariUtuh, hariTerbaik, bintang, hujan, festival } = selesai ? statistik : s.statistik
  return { statistik: { ...statistik, hariUtuh, hariTerbaik, bintang, hujan, festival }, album: jumlahkan(s.album, c.tamu) }
}

type Keadaan = Pick<Simpanan, 'statistik' | 'album' | 'upgrade' | 'cabang' | 'hias' | 'cerita' | 'lomba'>

/** Sudah sampai mana satu ukuran pencapaian. */
export function ukur(u: Ukuran, k: Keadaan): number {
  const { statistik: st } = k
  const jual = (m: MenuId) => st.terjual[m] ?? 0
  const kejutan = (j: KejutanId) => st.kejutan[j] ?? 0
  const semua = [k.upgrade, ...Object.values(k.cabang)]
  switch (u) {
    case 'minumanEs':
      return jual('esTeh') + jual('esJeruk')
    case 'menuLengkap':
      return MENU.filter((m) => jual(m.id) >= 10).length
    case 'menuKhas':
      return MENU.filter((m) => m.lokasi && jual(m.id) >= 25).length
    case 'kucing':
      return kejutan('kucing')
    case 'perbaikan':
      return kejutan('gas') + kejutan('listrik')
    case 'sawer':
      return kejutan('pengamen')
    case 'karyawan':
      return Math.max(...semua.map((t) => [t.pelayan, t.kasir, t.koki].filter(Boolean).length))
    case 'ruko':
      return semua.filter((t) => t.ruko).length
    case 'cabang':
      return Math.min(semua.length, Object.keys(LOKASI).length)
    case 'akrab':
      return KENALAN.filter((o) => (k.album[o.id] ?? 0) >= AKRAB).length
    case 'album':
      return KENALAN.filter((o) => k.album[o.id]).length
    case 'cerita':
      return ceritaTamat(k)
    case 'lomba':
      return k.lomba
    case 'hiasan':
      return k.hias.punya.length
    case 'dilayani': case 'cepat': case 'hariUtuh': case 'bintang': case 'vlogger': case 'jualan': case 'tip': case 'hariTerbaik': case 'ojek': case 'hujan': case 'festival': case 'festivalSapu': case 'sapuBersih': case 'target':
      return st[u]
    default:
      return jual(u)
  }
}

export const tercapai = (k: Keadaan, sudah: readonly PencapaianId[]) => PENCAPAIAN.filter((p) => !sudah.includes(p.id) && ukur(p.ukur, k) >= p.n)

/** Buka semua pencapaian yang syaratnya sudah terpenuhi dan masukkan hadiahnya. */
export function periksaPencapaian(s: Simpanan): Simpanan {
  const baru = tercapai(s, s.pencapaian)
  if (!baru.length) return s
  const hadiah = baru.reduce((a, p) => a + p.hadiah, 0)
  const id = baru.map((p) => p.id)
  return { ...s, uang: s.uang + hadiah, hadiah: s.hadiah + hadiah, pencapaian: [...s.pencapaian, ...id], baru: [...s.baru, ...id] }
}

export const infoHiasan = (id: string) => HIASAN.find((h) => h.id === id)

/** Sudah boleh dipakai: bawaan, sudah dibeli, atau hadiah pencapaian yang sudah terbuka. */
export const punyaHiasan = (h: Hiasan, s: Pick<Simpanan, 'hias' | 'pencapaian'>) => (h.dari ? s.pencapaian.includes(h.dari) : h.harga === 0 || s.hias.punya.includes(h.id))

/** Pasang satu hiasan. Pajangan bisa banyak sekaligus dan bisa dilepas, yang lain satu per jenis. */
export function pasangHiasan(hias: Hias, h: Hiasan): Hias {
  if (h.slot !== 'pajangan') return { ...hias, pakai: { ...hias.pakai, [h.slot]: h.id } }
  return { ...hias, pajangan: hias.pajangan.includes(h.id) ? hias.pajangan.filter((x) => x !== h.id) : [...hias.pajangan, h.id] }
}
