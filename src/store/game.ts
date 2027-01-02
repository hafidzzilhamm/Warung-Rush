import { create } from 'zustand'
import { LOKASI, LOMBA, UPGRADE, type Hiasan, type KejutanId, type LokasiId, type MenuId, type SifatId, type SuasanaId, type UpgradeId } from '../config'
import { lepasSemua } from '../game/masukan'
import { KURSI, MEJA, MEJA_MAKAN, rintanganPajangan } from '../game/peta'
import { setoranCabang, warungBelumMentok } from '../game/hari'
import { buatSim, capaian, ID_OJEK, kosongkanNampan, type Kejadian, type Karyawan, type Pelanggan, type Sim, type StatusPelanggan } from '../game/sim'
import { hasilSim, infoHiasan, pasangHiasan, periksaPencapaian, punyaHiasan, tercapai } from '../game/koleksi'
import { bacaBab, ceritaMalam, majukanAcara } from '../game/cerita'
import { babakLomba, poinKamu, type Lomba, syaratLomba } from '../game/lomba'
import { bawaan, berikutnya, syaratRuko, type Tingkat } from '../game/upgrade'
import { useSetelan } from './setelan'
import { muat, simpan, SIMPANAN_BARU, type Rekap, type Simpanan } from './simpan'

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
  acara: boolean
  menu?: MenuId
}

export interface Sajian {
  kunci: string
  menu: MenuId
  pos: [number, number, number]
  skala: number
}

/** Layar koleksi yang dibuka dari menu utama atau dari persiapan. */
export type Buku = 'pencapaian' | 'album' | 'hias'

/**
 * menu: layar judul, warungnya jalan sendiri di belakang. main: warung buka. rekap: hasil hari yang baru selesai.
 * tamat: baru jadi juara kota. cerita: obrolan langganan. toko: belanja sebelum buka.
 */
export type Layar = 'menu' | 'main' | 'rekap' | 'tamat' | 'cerita' | 'toko'

export interface BacaCerita {
  id: string
  bab: number
  /** Dibaca lagi dari album, jadi baliknya ke situ. */
  ulang: boolean
}

interface GameState {
  layar: Layar
  /** Toko dibuka di tengah hari. Permainan berhenti sebentar. */
  tokoTerbuka: boolean
  /** Cara main sedang dibuka. 'mulai': dibuka otomatis sebelum hari pertama. */
  cara: 'tutup' | 'baca' | 'mulai'
  buku: Buku | null
  cerita: BacaCerita | null
  /** Siapa saja yang mampir di hari yang baru tutup. */
  hadir: string[]
  /** Papan poin di hari lomba. */
  lomba: { nama: string; lawan: string; poin: number; poinLawan: number; /** Poin akhir lawannya. */ target: number } | null
  /** Jenis hiasan yang sedang dilihat, dan hiasan yang dicoba sebelum dibeli. */
  slotHias: Hiasan['slot']
  coba: string | null
  /** Hiasan yang terakhir dipilih, buat arah kameranya. */
  sorot: string | null
  /** Foto wajah untuk album, dibuat waktu albumnya pertama dibuka. */
  potret: Record<string, string>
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

// Simpanan lama langsung dapat pencapaian yang syaratnya sudah lewat.
const awal = periksaPencapaian(muat())
const simBaru = (s: Simpanan, babak?: Lomba) => buatSim(Date.now() % 100000, { ...s, babak, pajangan: rintanganPajangan(s.hias.pajangan, Boolean(s.upgrade.ruko)) })
/** Warung lengkap yang dijalankan karyawan, dipakai sebagai latar layar judul. */
const simLatar = ({ hari, lokasi, upgrade }: Simpanan) =>
  buatSim(Date.now() % 100000, { hari, lokasi, bintang: 5, tenang: true, upgrade: { ...Object.fromEntries(UPGRADE.map((u) => [u.id, u.id === 'promosi' ? 2 : u.tingkat.length])), ruko: upgrade.ruko ?? 0 } })

/** Simulasi yang sedang jalan. Berubah tiap frame, jadi dibaca langsung, bukan lewat React. */
export const dunia: { sim: Sim } = { sim: simLatar(awal) }

export const useGame = create<GameState>((set) => ({
  layar: 'menu',
  tokoTerbuka: false,
  cara: 'tutup',
  buku: null,
  cerita: null,
  hadir: [],
  lomba: null,
  slotHias: 'atap',
  coba: null,
  sorot: null,
  potret: {},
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

function catat(mentah: Simpanan) {
  const simpanan = periksaPencapaian(mentah)
  useGame.setState({ simpanan, uang: simpanan.uang, upgrade: simpanan.upgrade, belanja: simpanan.belanja, gagalSimpan: !simpan(simpanan) })
}

/** Warung tutup: hitung hasil hari ini dan buat checkpoint untuk besok. */
export function tutupHari() {
  const { sim } = dunia
  const { jualan, tip, kembalian, dilayani, kabur, ojek, bonus, biaya } = sim.catatan
  const { simpanan: lama, upgrade, belanja } = useGame.getState()
  const setoran = Object.entries(lama.cabang).reduce((a, [l, t]) => a + setoranCabang(t, l as LokasiId), 0)
  const poin = poinKamu(sim.catatan)
  // Seri tetap menang: kamu tuan rumahnya.
  const menang = sim.lomba !== null && poin >= sim.lomba.poin
  const lomba = sim.lomba ? { nama: sim.lomba.nama, lawan: sim.lomba.lawan, poin, poinLawan: sim.lomba.poin, menang, hadiah: menang ? sim.lomba.hadiah : 0 } : undefined
  const penghasilan = jualan + ojek + tip + bonus + setoran + (lomba?.hadiah ?? 0) - kembalian - biaya
  const uang = sim.uang + setoran + (lomba?.hadiah ?? 0)
  const acara = majukanAcara(lama.acara, sim.catatan.terjual, sim.target.some((t) => t.acara && t.beres))
  // Hadiah pencapaian sejak kemarin ikut masuk buku kas hari ini.
  const cek = periksaPencapaian({ ...lama, ...hasilSim(lama, sim), uang, upgrade, acara, lomba: lama.lomba + Number(menang) })
  const rekap: Rekap = {
    ojek, bonus, biaya, setoran, hadiah: cek.hadiah, pencapaian: cek.pencapaian.filter((p) => !lama.pencapaian.includes(p)), suasana: sim.suasana, target: sim.target.filter((t) => !t.acara || t.beres).map((t) => ({ teks: t.teks, beres: t.beres })),
    lomba, hari: sim.hari, jualan, tip, kembalian, penghasilan: penghasilan + cek.hadiah, belanja, dilayani, kabur, bintang: sim.bintang,
  }
  catat({ ...cek, hadiah: 0, hari: sim.hari + 1, bintang: sim.bintang, belanja: 0, riwayat: [...lama.riwayat, rekap] })
  // Jempolnya mungkin masih menempel waktu layarnya berganti.
  lepasSemua()
  useGame.setState({ layar: 'rekap', tokoTerbuka: false, hadir: Object.keys(sim.catatan.tamu) })
}

export function bukaSetelan(terbuka: boolean) {
  lepasSemua()
  useSetelan.setState({ terbuka })
}

/** Sesudah rekap: layar juara kalau baru menang final, lalu obrolan kalau ada yang mau cerita, baru persiapan besok. */
export function lanjutMalam() {
  const { layar, simpanan: s, hadir } = useGame.getState()
  if (layar === 'rekap' && s.lomba === LOMBA.babak.length && s.riwayat.at(-1)?.lomba?.menang) return useGame.setState({ layar: 'tamat' })
  const c = ceritaMalam(s, hadir)
  useGame.setState(c ? { layar: 'cerita', cerita: { ...c, ulang: false }, hadir: [] } : { layar: 'toko', cerita: null, hadir: [] })
}

/** Obrolannya selesai dibaca. */
export function selesaiCerita() {
  const { cerita, simpanan } = useGame.getState()
  useGame.setState({ cerita: null })
  if (!cerita || cerita.ulang) return
  catat(bacaBab(simpanan, cerita.id, cerita.bab))
  lanjutMalam()
}

export const bacaLagi = (id: string, bab: number) => useGame.setState({ cerita: { id, bab, ulang: true } })

/** Lihat lagi layar juaranya dari persiapan. */
export const bukaTamat = () => useGame.setState({ layar: 'tamat', hadir: [] })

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
  const t = berikutnya(id, s.upgrade, s.simpanan.lokasi)
  if (s.layar === 'rekap' || !t || uang < t.harga || (id === 'ruko' && syaratRuko(s.upgrade, s.simpanan.lokasi).length)) return
  const belanja = s.belanja + t.harga
  const upgrade = { ...s.upgrade, [id]: (s.upgrade[id] ?? 0) + 1 }
  if (s.layar === 'toko') return catat({ ...s.simpanan, uang: uang - t.harga, belanja, upgrade })
  sim.uang -= t.harga
  useGame.setState({ uang: sim.uang, belanja, upgrade })
}

/** Upgrade di cabang lain, termasuk resep yang selalu dibawa. */
const upgradeCabang = (s: Simpanan, id: LokasiId): Tingkat => ({ ...s.cabang[id], ...bawaan(s.upgrade) })

/** Pindah jualan ke cabang lain sebelum buka. Kalau belum punya, dibeli dulu, asal semua warung yang ada sudah mentok. */
export function pindahLokasi(id: LokasiId) {
  const { layar, simpanan: s } = useGame.getState()
  const harga = s.cabang[id] ? 0 : LOKASI[id].harga
  if (layar !== 'toko' || id === s.lokasi || s.uang < harga || (!s.cabang[id] && warungBelumMentok(s).length)) return
  const cabang = { ...s.cabang, [s.lokasi]: s.upgrade }
  delete cabang[id]
  catat({ ...s, uang: s.uang - harga, belanja: s.belanja + harga, lokasi: id, upgrade: upgradeCabang(s, id), cabang })
  gantiSim(simBaru(useGame.getState().simpanan))
}

function gantiSim(sim: Sim) {
  dunia.sim = sim
  versi = -1
  sudahKabar = new Set()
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

export function bukaWarung(babak?: Lomba) {
  const { simpanan } = useGame.getState()
  gantiSim(simBaru(simpanan, babak))
  // Belanja sebelumnya di tengah hari yang ditinggal ikut batal.
  useGame.setState({ layar: 'main', tokoTerbuka: false, upgrade: simpanan.upgrade, belanja: simpanan.belanja })
}

/** Buka warung di tempat lombanya, dengan poin lawan berjalan. */
export function ikutLomba() {
  const { layar, simpanan } = useGame.getState()
  if (layar !== 'toko' || !syaratLomba(simpanan).boleh) return
  const babak = babakLomba(simpanan.lomba, simpanan.lokasi)
  pindahLokasi(babak.lokasi)
  bukaWarung(babak)
}

/** Ganti semua progres dengan isi kode simpanan, lalu balik ke layar judul. */
export function pulihkan(s: Simpanan) {
  catat(s)
  keMenu()
}

export function mulaiDariAwal() {
  catat({ ...SIMPANAN_BARU })
  bukaWarung()
}

export function bukaBuku(buku: Buku | null) {
  const { simpanan, buku: lalu } = useGame.getState()
  useGame.setState({ buku, coba: null, sorot: null })
  // Keluar dari daftar pencapaian berarti yang baru sudah dilihat.
  if (lalu === 'pencapaian' && simpanan.baru.length) catat({ ...simpanan, baru: [] })
}

/** Beli hiasan kalau belum punya, lalu langsung dipasang. Yang sudah terpasang di pajangan dilepas. */
export function hias(id: string) {
  const { layar, simpanan: s } = useGame.getState()
  const h = infoHiasan(id)
  if (!h || (layar !== 'menu' && layar !== 'toko')) return
  const punya = punyaHiasan(h, s)
  if (!punya && (h.dari || s.uang < h.harga)) return
  const harga = punya ? 0 : h.harga
  catat({ ...s, uang: s.uang - harga, belanja: s.belanja + harga, hias: pasangHiasan(punya ? s.hias : { ...s.hias, punya: [...s.hias.punya, id] }, h) })
  useGame.setState({ coba: null })
}

/** Pencapaian yang syaratnya baru saja terpenuhi di tengah hari. Hadiahnya cair waktu warung tutup. */
let sudahKabar = new Set<string>()
function kabarkanPencapaian(sim: Sim) {
  const { simpanan, layar } = useGame.getState()
  if (layar !== 'main') return
  for (const p of tercapai({ ...simpanan, ...hasilSim(simpanan, sim) }, simpanan.pencapaian)) {
    if (sudahKabar.has(p.id)) continue
    sudahKabar.add(p.id)
    sim.kejadian.push({ jenis: 'pencapaian', judul: p.judul })
  }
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
  kabarkanPencapaian(sim)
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
    target: sim.target.map((t) => ({ teks: t.teks, n: t.n, kini: t.beres ? t.n : Math.min(t.n, capaian(sim, t)), uang: Boolean(t.uang), hadiah: t.hadiah, beres: t.beres, acara: Boolean(t.acara), menu: t.menu })),
    lomba: sim.lomba && { nama: sim.lomba.nama, lawan: sim.lomba.lawan, poin: poinKamu(sim.catatan), poinLawan: sim.lomba.kini, target: sim.lomba.poin },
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
