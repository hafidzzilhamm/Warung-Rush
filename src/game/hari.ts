import { BAWAAN, HADIAH_TARGET, HARI, LOKASI, MENU, PELANGGAN, SEED, SETORAN, SUASANA, type LokasiId, type MenuId, type SuasanaId } from '../config'
import { createRng } from '../lib/rng'
import { MEJA, mejaLuar } from './peta'
import { bawaan, belumMentok, upgradeDi, type Stat, type Tingkat } from './upgrade'

/** Yang bikin tiap hari berbeda: suasana, target, dan setoran cabang. Hasilnya tetap untuk nomor hari yang sama. */

const PERTAMA: SuasanaId[] = ['biasa', 'hujan', 'tanggalTua', 'malamMinggu', 'nobar']

/** Tiap enam hari semua suasana muncul sekali dengan urutan acak, dan selalu ditutup festival. */
export function suasanaHari(hari: number): SuasanaId {
  const putaran = Math.floor((hari - 1) / 6)
  const i = (hari - 1) % 6
  if (i === 5) return 'festival'
  if (putaran === 0) return PERTAMA[i]!
  const rng = createRng(SEED + putaran * 7919)
  const sisa = [...PERTAMA]
  let hasil = sisa[0]!
  for (let k = 0; k <= i; k++) hasil = sisa.splice(rng.int(0, sisa.length - 1), 1)[0]!
  return hasil
}

/** Peluang satu menu dipesan, dibanding menu lain. */
export const bobotMenu = (m: MenuId, suasana: SuasanaId, lokasi: LokasiId) => (SUASANA[suasana].bobot[m] ?? 1) * (LOKASI[lokasi].bobot[m] ?? 1)

export const mejaDipakai = (stat: Stat, suasana: SuasanaId) => MEJA.slice(0, stat.jumlahMeja).map((_, i) => !(SUASANA[suasana].hujan && !stat.ruko && mejaLuar(i)))

/** Ojek online libur waktu hujan. */
export const adaOjek = (stat: Stat, suasana: SuasanaId) => stat.ojek > 0 && !SUASANA[suasana].hujan

export type JenisTarget = 'jual' | 'layani' | 'cepat' | 'jualan' | 'tip' | 'utuh' | 'ojek'

export interface Target {
  jenis: JenisTarget
  menu?: MenuId
  n: number
  hadiah: number
  teks: string
  /** Nilainya uang, bukan jumlah. */
  uang?: boolean
  /** Pesanan dari cerita langganan. Boleh dicicil, `sudah` itu yang terkumpul sebelum hari ini. */
  acara?: boolean
  sudah?: number
}

const bulat = (n: number, ke: number) => Math.max(ke, Math.round(n / ke) * ke)

/** Kira-kira berapa pembeli yang bisa dilayani dalam sehari. */
function perkiraan(stat: Stat, bintang: number, suasana: SuasanaId, lokasi: LokasiId) {
  const { bintang1, bintang5 } = PELANGGAN.jedaDatang
  const jeda = bintang1 + ((bintang5 - bintang1) * (bintang - 1)) / 4
  const datang = ((HARI.durasi - 12) * 1.3 * stat.ramai * SUASANA[suasana].ramai * LOKASI[lokasi].ramai) / jeda
  const kursi = mejaDipakai(stat, suasana).filter(Boolean).length * 2
  // Tanpa karyawan, satu orang cuma sanggup segini.
  const tenaga = 11 + stat.pelayan * 9 + (stat.kasir ? 6 : 0) + (stat.koki ? 6 : 0)
  return Math.min(datang, (kursi * HARI.durasi) / 36, tenaga)
}

/** Bagi hadiah sehari ke semua target menurut beratnya. Jumlahnya selalu pas. */
function bagiHadiah(target: (Target & { berat: number })[], jumlah: number): Target[] {
  let sisa = jumlah
  let bobot = target.reduce((a, t) => a + t.berat, 0)
  return target.map(({ berat, ...t }) => {
    const hadiah = bulat((sisa * berat) / bobot, 5000)
    sisa -= hadiah
    bobot -= berat
    return { ...t, hadiah }
  })
}

/** Tiga target buat satu hari. Angkanya mengikuti ukuran warungmu. */
export function buatTarget(hari: number, stat: Stat, bintang: number, suasana: SuasanaId, lokasi: LokasiId): Target[] {
  const rng = createRng(SEED + hari * 97 + 7)
  const E = perkiraan(stat, bintang, suasana, lokasi)
  const { min, maks } = HADIAH_TARGET
  const besar = Math.min(1, Math.max(0, (E - 10) / 31) * 0.55 + SUASANA[suasana].hadiah * 0.45)
  const jumlah = bulat(min + (maks - min) * besar, 5000)
  const nama = (m: MenuId) => MENU.find((x) => x.id === m)!.nama

  // Menu yang sedang laris lebih sering jadi target.
  const total = stat.menu.reduce((a, m) => a + bobotMenu(m, suasana, lokasi), 0)
  let r = rng.next() * total
  const menu = stat.menu.find((m) => (r -= bobotMenu(m, suasana, lokasi)) <= 0) ?? stat.menu[0]!
  const n = Math.max(2, Math.round(E * 1.5 * (bobotMenu(menu, suasana, lokasi) / total) * 0.7))
  type Calon = Target & { berat: number }
  const hasil: Calon[] = [{ jenis: 'jual', menu, n, hadiah: 0, berat: 1, teks: `Jual ${nama(menu)}` }]

  const layani = Math.max(3, Math.round(E * 0.72))
  const cepat = Math.max(2, Math.round(E * 0.42))
  const tip = bulat(E * 0.45 * 3500 * stat.faktorTip * SUASANA[suasana].tip * LOKASI[lokasi].tip, 5000)
  const lain: Calon[] = [
    { jenis: 'layani', n: layani, hadiah: 0, berat: 1, teks: 'Layani pembeli' },
    { jenis: 'cepat', n: cepat, hadiah: 0, berat: 1.2, teks: 'Sajikan cepat' },
    { jenis: 'jualan', n: bulat(E * 0.7 * 15_000 * stat.faktorHarga * (suasana === 'tanggalTua' ? 0.65 : 1), 10_000), hadiah: 0, berat: 1, teks: 'Jualan', uang: true },
    { jenis: 'tip', n: tip, hadiah: 0, berat: 1.1, teks: 'Kumpulkan tip', uang: true },
    { jenis: 'utuh', n: 1, hadiah: 0, berat: 1.3, teks: 'Nggak ada yang kabur' },
  ]
  // Kalau sudah langganan ojek, target ojek ikut muncul.
  if (adaOjek(stat, suasana) && rng.chance(0.6)) hasil.push({ jenis: 'ojek', n: stat.ojek > 1 ? 3 : 2, hadiah: 0, berat: 1.2, teks: 'Antar ke ojek' })
  while (hasil.length < 3) hasil.push(lain.splice(rng.int(0, lain.length - 1), 1)[0]!)
  return bagiHadiah(hasil, jumlah)
}

const nilaiUpgrade = (t: Tingkat, lokasi: LokasiId) => upgradeDi(lokasi).reduce((a, u) => (BAWAAN.includes(u.id) ? a : a + u.tingkat.slice(0, t[u.id] ?? 0).reduce((b, x) => b + x.harga, 0)), 0)

/** Cabang yang ditinggal cuma bisa jalan kalau pelayan, kasir, dan kokinya ada. */
export const bisaDitinggal = (t: Tingkat) => Boolean(t.pelayan && t.kasir && t.koki)

export const setoranCabang = (t: Tingkat, lokasi: LokasiId = 'tenda') => (bisaDitinggal(t) ? bulat(SETORAN.dasar + nilaiUpgrade(t, lokasi) * SETORAN.persen, 5000) : 0)

/** Hujan mulai gerimis, menderas, lalu reda menjelang tutup. Hasilnya 0..1. */
export function derasHujan(suasana: SuasanaId, waktu: number) {
  if (!SUASANA[suasana].hujan) return 0
  const t = waktu / HARI.durasi
  return Math.min(1, 0.45 + t * 3, Math.max(0.4, 1 - (t - 0.8) * 4))
}

/** Cabang baru baru bisa dibeli kalau semua warung yang sudah ada upgrade-nya mentok. Hasilnya yang belum. */
export function warungBelumMentok(s: { lokasi: LokasiId; upgrade: Tingkat; cabang: Partial<Record<LokasiId, Tingkat>> }) {
  const semua = { ...s.cabang, [s.lokasi]: s.upgrade }
  return (Object.keys(LOKASI) as LokasiId[]).flatMap((lokasi) => {
    const t = semua[lokasi]
    const kurang = t ? belumMentok({ ...t, ...bawaan(s.upgrade) }, lokasi) : []
    return kurang.length ? [{ lokasi, kurang }] : []
  })
}
