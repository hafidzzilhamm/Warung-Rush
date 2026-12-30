import { BINTANG, LOKASI, SUASANA, UPGRADE, type LokasiId, type SuasanaId } from '../config'
import { suasanaHari } from '../game/hari'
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
}

const KUNCI = 'warung-rush-1'
export const SIMPANAN_BARU: Simpanan = { hari: 1, uang: 0, bintang: BINTANG.awal, lokasi: 'tenda', upgrade: {}, cabang: {}, belanja: 0, riwayat: [] }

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
    suasana: r.suasana in SUASANA ? r.suasana : suasanaHari(r.hari),
    target: Array.isArray(r.target) ? r.target.filter((t) => typeof t?.teks === 'string').map((t) => ({ teks: t.teks, beres: Boolean(t.beres) })) : [],
  }))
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
