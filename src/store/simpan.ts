import { BINTANG, HIASAN, KENALAN, LOKASI, PENCAPAIAN, SUASANA, UPGRADE, type LokasiId, type PencapaianId, type SlotHias, type SuasanaId } from '../config'
import { suasanaHari } from '../game/hari'
import { dariRiwayat, HIAS_AWAL, infoHiasan, pasangHiasan, punyaHiasan, STATISTIK_KOSONG, type Hias, type Statistik } from '../game/koleksi'
import type { Tingkat } from '../game/upgrade'

/** Catatan satu hari, dibuat waktu warung tutup. */
export interface Rekap {
  hari: number
  jualan: number
  tip: number
  kembalian: number
  ojek: number
  /** Hadiah target. */
  bonus: number
  /** Saweran dan ulah kucing. */
  biaya: number
  /** Hasil cabang yang ditinggal. */
  setoran: number
  /** Hadiah pencapaian yang terbuka sejak hari sebelumnya tutup. */
  hadiah: number
  pencapaian: PencapaianId[]
  suasana: SuasanaId
  target: { teks: string; beres: boolean }[]
  /** Semua yang masuk dikurangi kembalian dan biaya. */
  penghasilan: number
  /** Belanja upgrade di hari itu, sebelum buka maupun waktu warung jalan. */
  belanja: number
  dilayani: number
  kabur: number
  bintang: number
}

/** Isi checkpoint: selalu keadaan di awal hari, sebelum warung buka. */
export interface Simpanan {
  hari: number
  uang: number
  bintang: number
  /** Tempat berjualan sekarang, dan upgrade-nya. */
  lokasi: LokasiId
  upgrade: Tingkat
  /** Upgrade di cabang lain yang sudah dibeli. */
  cabang: Partial<Record<LokasiId, Tingkat>>
  belanja: number
  riwayat: Rekap[]
  statistik: Statistik
  /** Berapa kali tiap orang di album sudah dilayani. */
  album: Record<string, number>
  pencapaian: PencapaianId[]
  /** Pencapaian yang belum dilihat. */
  baru: PencapaianId[]
  /** Hadiah pencapaian yang sudah masuk `uang` tapi belum masuk buku kas. */
  hadiah: number
  hias: Hias
}

const KUNCI = 'warung-rush-1'
export const SIMPANAN_BARU: Simpanan = { hari: 1, uang: 0, bintang: BINTANG.awal, lokasi: 'tenda', upgrade: {}, cabang: {}, belanja: 0, riwayat: [], statistik: STATISTIK_KOSONG, album: {}, pencapaian: [], baru: [], hadiah: 0, hias: HIAS_AWAL }

const angka = (v: unknown, cadangan: number) => (typeof v === 'number' && Number.isFinite(v) ? v : cadangan)

const objek = (v: unknown) => (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>

function rapikanTingkat(v: unknown) {
  const u = objek(v)
  const hasil: Tingkat = {}
  for (const { id, tingkat } of UPGRADE) {
    const l = Math.floor(Math.min(tingkat.length, Math.max(0, angka(u[id], 0))))
    if (l) hasil[id] = l
  }
  return hasil
}

const daftarPencapaian = (v: unknown) => PENCAPAIAN.map((p) => p.id).filter((id) => Array.isArray(v) && v.includes(id))

/** Angka per kunci, yang aneh dibuang. */
const hitungan = (v: unknown) => Object.fromEntries(Object.entries(objek(v)).filter(([, n]) => typeof n === 'number' && Number.isFinite(n) && n > 0)) as Record<string, number>

function rapikanStatistik(v: unknown): Statistik {
  const d = objek(v)
  const hasil = { ...STATISTIK_KOSONG, terjual: hitungan(d.terjual), kejutan: hitungan(d.kejutan) }
  for (const k of Object.keys(STATISTIK_KOSONG) as (keyof Statistik)[]) if (k !== 'terjual' && k !== 'kejutan') hasil[k] = angka(d[k], 0)
  return hasil
}

function rapikanHias(v: unknown, pencapaian: PencapaianId[]): Hias {
  const d = objek(v)
  const punya = HIASAN.filter((h) => h.harga > 0 && Array.isArray(d.punya) && d.punya.includes(h.id)).map((h) => h.id)
  let hias: Hias = { ...HIAS_AWAL, punya }
  const pakai = objek(d.pakai)
  const terpasang = [...(Object.keys(HIAS_AWAL.pakai) as SlotHias[]).map((s) => pakai[s]), ...new Set(Array.isArray(d.pajangan) ? d.pajangan : [])]
  for (const id of terpasang) {
    const h = typeof id === 'string' ? infoHiasan(id) : undefined
    if (h && punyaHiasan(h, { hias, pencapaian })) hias = pasangHiasan(hias, h)
  }
  return hias
}

/** Rapikan data dari luar supaya simpanan rusak atau versi lama tidak bikin game macet. */
export function rapikan(mentah: unknown): Simpanan {
  if (typeof mentah !== 'object' || mentah === null) return { ...SIMPANAN_BARU }
  const d = mentah as Record<string, unknown>
  const semuaLokasi = Object.keys(LOKASI) as LokasiId[]
  const lokasi = semuaLokasi.find((l) => l === d.lokasi) ?? 'tenda'
  const c = objek(d.cabang)
  const cabang: Simpanan['cabang'] = {}
  // Tenda selalu punya kita, walau sedang berjualan di tempat lain.
  for (const l of semuaLokasi) if (l !== lokasi && (c[l] || l === 'tenda')) cabang[l] = rapikanTingkat(c[l])
  const kunci = ['hari', 'jualan', 'tip', 'kembalian', 'penghasilan', 'belanja', 'dilayani', 'kabur', 'bintang'] as const
  const riwayat = (Array.isArray(d.riwayat) ? d.riwayat : []).filter((r): r is Rekap => typeof r === 'object' && r !== null && kunci.every((k) => Number.isFinite((r as Rekap)[k]))).map((r) => ({
    ...r,
    // Catatan dari sebelum ada ojek, target, dan cabang.
    ojek: angka(r.ojek, 0),
    bonus: angka(r.bonus, 0),
    biaya: angka(r.biaya, 0),
    setoran: angka(r.setoran, 0),
    hadiah: angka(r.hadiah, 0),
    pencapaian: daftarPencapaian(r.pencapaian),
    suasana: r.suasana in SUASANA ? r.suasana : suasanaHari(r.hari),
    target: Array.isArray(r.target) ? r.target.filter((t) => typeof t?.teks === 'string').map((t) => ({ teks: t.teks, beres: Boolean(t.beres) })) : [],
  }))
  const pencapaian = daftarPencapaian(d.pencapaian)
  const album = hitungan(d.album)
  return {
    hari: Math.max(1, Math.floor(angka(d.hari, 1))),
    // Bisa minus: uangnya sudah dibelanjakan, lalu ada pembeli kabur yang minta uangnya balik.
    uang: Math.round(angka(d.uang, 0)),
    bintang: Math.min(BINTANG.maks, Math.max(BINTANG.min, angka(d.bintang, BINTANG.awal))),
    lokasi,
    upgrade: rapikanTingkat(d.upgrade),
    cabang,
    belanja: Math.max(0, angka(d.belanja, 0)),
    riwayat,
    statistik: d.statistik ? rapikanStatistik(d.statistik) : dariRiwayat(riwayat),
    album: Object.fromEntries(KENALAN.filter((k) => album[k.id]).map((k) => [k.id, album[k.id]!])),
    pencapaian,
    baru: daftarPencapaian(d.baru),
    hadiah: Math.max(0, angka(d.hadiah, 0)),
    hias: rapikanHias(d.hias, pencapaian),
  }
}

export function muat(): Simpanan {
  try {
    return rapikan(JSON.parse(localStorage.getItem(KUNCI) ?? 'null'))
  } catch {
    return { ...SIMPANAN_BARU }
  }
}

/** Hasilnya false kalau browser menolak menyimpan, misalnya di mode penyamaran. */
export function simpan(s: Simpanan) {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}
