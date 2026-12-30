import { create } from 'zustand'
import { BAWAAN, LOKASI, UPGRADE, type KejutanId, type LokasiId, type MenuId, type SifatId, type SuasanaId, type UpgradeId } from '../config'
import { lepasSemua } from '../game/masukan'
import { KURSI, MEJA, MEJA_MAKAN } from '../game/peta'
import { setoranCabang } from '../game/hari'
import { buatSim, capaian, ID_OJEK, kosongkanNampan, type Kejadian, type Karyawan, type Pelanggan, type Sim, type StatusPelanggan } from '../game/sim'
import { berikutnya, type Tingkat } from '../game/upgrade'
import { useSetelan } from './setelan'
import { muat, simpan, SIMPANAN_BARU, type Simpanan } from './simpan'

export interface TampilPelanggan {
  id: number
  tampang: number | string
  sifat: SifatId
  nama?: string
  status: StatusPelanggan
  meja: number
  pesanan: { menu: MenuId; diantar: boolean }[]
}

export interface TampilTarget {
  teks: string
  n: number
  kini: number
  uang: boolean
  hadiah: number
  beres: boolean
}

export interface Sajian {
  kunci: string
  menu: MenuId
  pos: [number, number, number]
  skala: number
}

/** menu: layar judul, warungnya jalan sendiri di belakang. main: warung buka. rekap: hasil hari yang baru selesai. toko: belanja sebelum buka. */
export type Layar = 'menu' | 'main' | 'rekap' | 'toko'

interface GameState {
  layar: Layar
  /** Toko dibuka di tengah hari. Permainan berhenti sebentar. */
  tokoTerbuka: boolean
  /** Cara main sedang dibuka. 'mulai': dibuka otomatis sebelum hari pertama. */
  cara: 'tutup' | 'baca' | 'mulai'
  /** Semua upgrade yang sudah dibeli, termasuk yang baru aktif besok. Yang sedang berlaku ada di `sim.stat`. */
  upgrade: Tingkat
  /** Belanja di hari ini. */
  belanja: number
  simpanan: Simpanan
  /** Browser menolak menyimpan. */
  gagalSimpan: boolean
  hari: number
  lokasi: LokasiId
  suasana: SuasanaId
  ruko: boolean
  target: TampilTarget[]
  kejutan: KejutanId | null
  /** Pesanan ojek yang sedang menunggu, bentuknya disamakan dengan pembeli. */
  ojek: TampilPelanggan | null
  /** Motornya sudah kelihatan di jalan. */
  adaOjek: boolean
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
/** Warung lengkap yang dijalankan karyawan, dipakai sebagai latar layar judul. */
const simLatar = ({ hari, lokasi, upgrade }: Simpanan) =>
  buatSim(Date.now() % 100000, { hari, lokasi, bintang: 5, tenang: true, upgrade: { ...Object.fromEntries(UPGRADE.map((u) => [u.id, u.id === 'promosi' ? 2 : u.tingkat.length])), ruko: upgrade.ruko ?? 0 } })

/** Simulasi yang sedang jalan. Berubah tiap frame, jadi dibaca langsung, bukan lewat React. */
export const dunia: { sim: Sim } = { sim: simLatar(awal) }

export const useGame = create<GameState>((set) => ({
  layar: 'menu',
  tokoTerbuka: false,
  cara: 'tutup',
  upgrade: awal.upgrade,
  belanja: awal.belanja,
  simpanan: awal,
  gagalSimpan: false,
  hari: awal.hari,
  lokasi: dunia.sim.lokasi,
  suasana: dunia.sim.suasana,
  ruko: dunia.sim.stat.ruko,
  target: [],
  kejutan: null,
  ojek: null,
  adaOjek: false,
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
  const { layar, tokoTerbuka, cara } = useGame.getState()
  return layar === 'main' && !tokoTerbuka && cara === 'tutup' && !useSetelan.getState().terbuka
}

function catat(simpanan: Simpanan) {
  useGame.setState({ simpanan, uang: simpanan.uang, upgrade: simpanan.upgrade, belanja: simpanan.belanja, gagalSimpan: !simpan(simpanan) })
}

/** Warung tutup: hitung hasil hari ini dan buat checkpoint untuk besok. */
export function tutupHari() {
  const { sim } = dunia
  const { jualan, tip, kembalian, dilayani, kabur, ojek, bonus, biaya } = sim.catatan
  const { simpanan: lama, upgrade, belanja } = useGame.getState()
  const setoran = Object.values(lama.cabang).reduce((a, t) => a + setoranCabang(t), 0)
  const rekap = {
    ojek, bonus, biaya, setoran, suasana: sim.suasana, target: sim.target.map((t) => ({ teks: t.teks, beres: t.beres })),
    hari: sim.hari, jualan, tip, kembalian, penghasilan: jualan + ojek + tip + bonus + setoran - kembalian - biaya, belanja, dilayani, kabur, bintang: sim.bintang,
  }
  catat({ ...lama, hari: sim.hari + 1, uang: sim.uang + setoran, bintang: sim.bintang, upgrade, belanja: 0, riwayat: [...lama.riwayat, rekap] })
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

/** Upgrade di cabang lain, termasuk barang pribadi yang selalu dibawa. */
const upgradeCabang = (s: Simpanan, id: LokasiId): Tingkat => ({ ...s.cabang[id], ...Object.fromEntries(BAWAAN.filter((b) => s.upgrade[b]).map((b) => [b, s.upgrade[b]!])) })

/** Pindah jualan ke cabang lain sebelum buka. Kalau belum punya, dibeli dulu. */
export function pindahLokasi(id: LokasiId) {
  const { layar, simpanan: s } = useGame.getState()
  const harga = s.cabang[id] ? 0 : LOKASI[id].harga
  if (layar !== 'toko' || id === s.lokasi || s.uang < harga) return
  const cabang = { ...s.cabang, [s.lokasi]: s.upgrade }
  delete cabang[id]
  catat({ ...s, uang: s.uang - harga, belanja: s.belanja + harga, lokasi: id, upgrade: upgradeCabang(s, id), cabang })
  gantiSim(simBaru(useGame.getState().simpanan))
}

function gantiSim(sim: Sim) {
  dunia.sim = sim
  versi = -1
  sinkron()
}

/** Tombol utama di layar judul. Hari pertama langsung buka, hari berikutnya mulai dari persiapan. */
export function mulaiMain() {
  const { simpanan } = useGame.getState()
  if (simpanan.hari === 1 && !useSetelan.getState().tahuCara) return useGame.setState({ cara: 'mulai' })
  gantiSim(simBaru(simpanan))
  useGame.setState({ layar: simpanan.hari > 1 ? 'toko' : 'main', upgrade: simpanan.upgrade, belanja: simpanan.belanja, uang: simpanan.uang, tokoTerbuka: false })
}

/** Balik ke layar judul. Hari yang belum selesai tidak disimpan. */
export function keMenu() {
  lepasSemua()
  gantiSim(simLatar(useGame.getState().simpanan))
  useGame.setState({ layar: 'menu', tokoTerbuka: false })
}

export function ulangiLatar() {
  gantiSim(simLatar(useGame.getState().simpanan))
}

export function bukaCara() {
  lepasSemua()
  useGame.setState({ cara: 'baca' })
}

export function tutupCara() {
  const mulai = useGame.getState().cara === 'mulai'
  useSetelan.getState().ubah({ tahuCara: true })
  useGame.setState({ cara: 'tutup' })
  if (mulai) mulaiMain()
}

export function bukaWarung() {
  const { simpanan } = useGame.getState()
  gantiSim(simBaru(simpanan))
  // Belanja sebelumnya di tengah hari yang ditinggal ikut batal.
  useGame.setState({ layar: 'main', tokoTerbuka: false, upgrade: simpanan.upgrade, belanja: simpanan.belanja })
}

export function mulaiDariAwal() {
  catat({ ...SIMPANAN_BARU })
  bukaWarung()
}

let versi = -1

/** Tempat piring ke-`i` milik satu pembeli di mejanya. */
export function posSajian(sim: Sim, p: Pelanggan, i: number): [number, number, number] {
  const k = sim.kursi[p.kursi]!
  const m = MEJA[k.meja]!
  const n = p.pesanan.length
  return [m.x + Math.sign(KURSI[k.id % 2]!.dx) * 0.27, MEJA_MAKAN.tinggi + 0.02, m.z + (n === 1 ? 0 : (i - (n - 1) / 2) * (n > 2 ? 0.235 : 0.27))]
}

/** Salin keadaan simulasi ke store, hanya kalau memang ada yang berubah. */
export function sinkron() {
  const { sim } = dunia
  if (sim.versi === versi) return
  versi = sim.versi
  const sajian: Sajian[] = []
  for (const p of sim.pelanggan) {
    if (p.status !== 'menunggu' && p.status !== 'makan') continue
    p.pesanan.forEach((o, i) => {
      if (o.diantar) sajian.push({ kunci: `${p.id}-${i}`, menu: o.menu, skala: p.pesanan.length > 2 ? 0.78 : 1, pos: posSajian(sim, p, i) })
    })
  }
  const { ojek, kejutan } = sim
  useGame.setState({
    hari: sim.hari,
    lokasi: sim.lokasi,
    suasana: sim.suasana,
    ruko: sim.stat.ruko,
    target: sim.target.map((t) => ({ teks: t.teks, n: t.n, kini: t.beres ? t.n : Math.min(t.n, capaian(sim, t)), uang: Boolean(t.uang), hadiah: t.hadiah, beres: t.beres })),
    kejutan: kejutan?.jenis ?? null,
    ojek: ojek?.fase === 'tunggu' ? { id: ID_OJEK, tampang: 'ojek', sifat: 'biasa', status: 'menunggu', meja: -1, pesanan: ojek.pesanan.map((o) => ({ ...o })) } : null,
    adaOjek: ojek !== null,
    muatNampan: sim.stat.muatNampan,
    menu: sim.stat.menu,
    jumlahMeja: sim.stat.jumlahMeja,
    karyawan: sim.karyawan.map((k) => ({ id: k.id, peran: k.peran, nampan: [...k.nampan] })),
    uang: sim.uang,
    bintang: sim.bintang,
    nampan: [...sim.pemain.nampan],
    pelanggan: sim.pelanggan.map((p) => ({ id: p.id, tampang: p.tampang, sifat: p.sifat, nama: p.nama, status: p.status, meja: p.kursi >= 0 ? sim.kursi[p.kursi]!.meja : -1, pesanan: p.pesanan.map((o) => ({ ...o })) })),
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
