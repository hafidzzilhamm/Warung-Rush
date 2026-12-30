import { create } from 'zustand'
import type { MenuId, UpgradeId } from '../config'
import { lepasSemua } from '../game/masukan'
import { KURSI, MEJA, MEJA_MAKAN } from '../game/peta'
import { buatSim, kosongkanNampan, type Kejadian, type Karyawan, type Sim, type StatusPelanggan } from '../game/sim'
import { berikutnya, type Tingkat } from '../game/upgrade'
import { useSetelan } from './setelan'
import { muat, simpan, SIMPANAN_BARU, type Simpanan } from './simpan'

export interface TampilPelanggan {
  id: number
  tampang: number
  status: StatusPelanggan
  meja: number
  pesanan: { menu: MenuId; diantar: boolean }[]
}

export interface Sajian {
  kunci: string
  menu: MenuId
  pos: [number, number, number]
  skala: number
}

/** main: warung buka. rekap: hasil hari yang baru selesai. toko: belanja sebelum buka. */
export type Layar = 'main' | 'rekap' | 'toko'

interface GameState {
  layar: Layar
  /** Toko dibuka di tengah hari. Permainan berhenti sebentar. */
  tokoTerbuka: boolean
  /** Semua upgrade yang sudah dibeli, termasuk yang baru aktif besok. Yang sedang berlaku ada di `sim.stat`. */
  upgrade: Tingkat
  /** Belanja di hari ini. */
  belanja: number
  simpanan: Simpanan
  /** Browser menolak menyimpan. */
  gagalSimpan: boolean
  hari: number
  muatNampan: number
  menu: MenuId[]
  jumlahMeja: number
  karyawan: { id: string; peran: Karyawan['peran']; nampan: MenuId[] }[]
  uang: number
  bintang: number
  nampan: MenuId[]
  pelanggan: TampilPelanggan[]
  sajian: Sajian[]
  /** Id kursi yang masih ada piring kotornya. */
  kotor: number[]
  aksi: { label: string; menu?: MenuId } | null
  tujuan: string
  ikon: Partial<Record<MenuId, string>>
  setIkon(ikon: Partial<Record<MenuId, string>>): void
}

const awal = muat()
const simBaru = (s: Simpanan) => buatSim(Date.now() % 100000, s)

/** Simulasi yang sedang jalan. Berubah tiap frame, jadi dibaca langsung, bukan lewat React. */
export const dunia: { sim: Sim } = { sim: simBaru(awal) }

export const useGame = create<GameState>((set) => ({
  layar: awal.hari > 1 ? 'toko' : 'main',
  tokoTerbuka: false,
  upgrade: awal.upgrade,
  belanja: awal.belanja,
  simpanan: awal,
  gagalSimpan: false,
  hari: awal.hari,
  muatNampan: dunia.sim.stat.muatNampan,
  menu: dunia.sim.stat.menu,
  jumlahMeja: dunia.sim.stat.jumlahMeja,
  karyawan: [],
  uang: awal.uang,
  bintang: awal.bintang,
  nampan: [],
  pelanggan: [],
  sajian: [],
  kotor: [],
  aksi: null,
  tujuan: dunia.sim.tujuan.teks,
  ikon: {},
  setIkon: (ikon) => set({ ikon }),
}))

/** False di layar rekap dan toko, dan waktu setting terbuka. */
export const permainanJalan = () => {
  const { layar, tokoTerbuka } = useGame.getState()
  return layar === 'main' && !tokoTerbuka && !useSetelan.getState().terbuka
}

function catat(simpanan: Simpanan) {
  useGame.setState({ simpanan, uang: simpanan.uang, upgrade: simpanan.upgrade, belanja: simpanan.belanja, gagalSimpan: !simpan(simpanan) })
}

/** Warung tutup: hitung hasil hari ini dan buat checkpoint untuk besok. */
export function tutupHari() {
  const { sim } = dunia
  const { jualan, tip, kembalian, dilayani, kabur } = sim.catatan
  const { simpanan: lama, upgrade, belanja } = useGame.getState()
  const rekap = { hari: sim.hari, jualan, tip, kembalian, penghasilan: jualan + tip - kembalian, belanja, dilayani, kabur, bintang: sim.bintang }
  catat({ hari: sim.hari + 1, uang: sim.uang, bintang: sim.bintang, upgrade, belanja: 0, riwayat: [...lama.riwayat, rekap] })
  // Jempolnya mungkin masih menempel waktu layarnya berganti.
  lepasSemua()
  useGame.setState({ layar: 'rekap', tokoTerbuka: false })
}

export function bukaSetelan(terbuka: boolean) {
  lepasSemua()
  useSetelan.setState({ terbuka })
}

export const bukaToko = () => useGame.setState({ layar: 'toko' })

export function bukaTokoHariIni(tokoTerbuka: boolean) {
  lepasSemua()
  useGame.setState({ tokoTerbuka })
}

/**
 * Beli satu tingkat upgrade. Sebelum buka, langsung masuk checkpoint dan berlaku hari itu.
 * Di tengah hari, uangnya langsung dipotong tapi simulasi yang sedang jalan tidak diubah, jadi baru terasa besok.
 */
export function beli(id: UpgradeId) {
  const s = useGame.getState()
  const { sim } = dunia
  const uang = s.layar === 'main' ? sim.uang : s.uang
  const t = berikutnya(id, s.upgrade)
  if (s.layar === 'rekap' || !t || uang < t.harga) return
  const belanja = s.belanja + t.harga
  const upgrade = { ...s.upgrade, [id]: (s.upgrade[id] ?? 0) + 1 }
  if (s.layar === 'toko') return catat({ ...s.simpanan, uang: uang - t.harga, belanja, upgrade })
  sim.uang -= t.harga
  useGame.setState({ uang: sim.uang, belanja, upgrade })
}

export function bukaWarung() {
  dunia.sim = simBaru(useGame.getState().simpanan)
  versi = -1
  sinkron()
  useGame.setState({ layar: 'main', tokoTerbuka: false })
}

export function mulaiDariAwal() {
  catat({ ...SIMPANAN_BARU })
  bukaWarung()
}

let versi = -1

/** Salin keadaan simulasi ke store, hanya kalau memang ada yang berubah. */
export function sinkron() {
  const { sim } = dunia
  if (sim.versi === versi) return
  versi = sim.versi
  const sajian: Sajian[] = []
  for (const p of sim.pelanggan) {
    if (p.status !== 'menunggu' && p.status !== 'makan') continue
    const k = sim.kursi[p.kursi]!
    const m = MEJA[k.meja]!
    const sisi = Math.sign(KURSI[k.id % 2]!.dx)
    p.pesanan.forEach((o, i) => {
      if (o.diantar) sajian.push({ kunci: `${p.id}-${i}`, menu: o.menu, skala: p.pesanan.length > 2 ? 0.78 : 1, pos: [m.x + sisi * 0.27, MEJA_MAKAN.tinggi + 0.02, m.z + (p.pesanan.length === 1 ? 0 : (i - (p.pesanan.length - 1) / 2) * (p.pesanan.length > 2 ? 0.235 : 0.27))] })
    })
  }
  useGame.setState({
    hari: sim.hari,
    muatNampan: sim.stat.muatNampan,
    menu: sim.stat.menu,
    jumlahMeja: sim.stat.jumlahMeja,
    karyawan: sim.karyawan.map((k) => ({ id: k.id, peran: k.peran, nampan: [...k.nampan] })),
    uang: sim.uang,
    bintang: sim.bintang,
    nampan: [...sim.pemain.nampan],
    pelanggan: sim.pelanggan.map((p) => ({ id: p.id, tampang: p.tampang, status: p.status, meja: p.kursi >= 0 ? sim.kursi[p.kursi]!.meja : -1, pesanan: p.pesanan.map((o) => ({ ...o })) })),
    sajian,
    kotor: sim.kursi.filter((k) => k.kotor).map((k) => k.id),
    aksi: sim.aksi ? { label: sim.aksi.label, menu: sim.aksi.menu } : null,
    tujuan: sim.tujuan.teks,
  })
}

export function buangIsiNampan() {
  kosongkanNampan(dunia.sim)
}

type Pendengar = (k: Kejadian) => void
const pendengar = new Set<Pendengar>()

/** Dengarkan kejadian sekali lewat: bayar, tip, matang, pembeli kabur. */
export function dengarKejadian(fn: Pendengar) {
  pendengar.add(fn)
  return () => void pendengar.delete(fn)
}

export function siarkanKejadian() {
  for (const k of dunia.sim.kejadian.splice(0)) for (const fn of pendengar) fn(k)
}
