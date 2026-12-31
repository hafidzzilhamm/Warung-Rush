import { create } from 'zustand'
import type { GRAFIS, TingkatGrafis } from '../config'

export const PILIHAN_GRAFIS: readonly TingkatGrafis[] = ['rendah', 'sedang', 'tinggi']

export type PilihanLaju = keyof typeof GRAFIS.laju
export const PILIHAN_LAJU: readonly PilihanLaju[] = ['normal', 'maks']

export const layarSentuh = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches

/** Yang diingat browser. */
export interface Setelan {
  grafis: TingkatGrafis
  /** Batas gambar per detik. */
  laju: PilihanLaju
  /** Pengali geseran kamera. */
  kepekaan: number
  /** Kamera pelan-pelan berputar ke belakang karakter waktu jalan menyamping. */
  kameraIkut: boolean
  /** Joystick di kanan dan tombol aksi di kiri. */
  kidal: boolean
  tampilFps: boolean
  /** Layar dibalik 180 derajat, buat yang memegang HP dari sisi satunya. */
  balik: boolean
  /** Semua suara. */
  suara: boolean
  musik: boolean
  /** Cara main sudah pernah dibaca, jadi tidak muncul sendiri lagi. */
  tahuCara: boolean
}

export const KEPEKAAN = { min: 0.4, maks: 2, langkah: 0.2 }
const KUNCI = 'warung-rush-setelan-1'
export const SETELAN_BAWAAN: Setelan = { grafis: layarSentuh ? 'sedang' : 'tinggi', laju: 'normal', kepekaan: 1, kameraIkut: true, kidal: false, tampilFps: false, balik: false, suara: true, musik: true, tahuCara: false }

export function rapikanSetelan(mentah: unknown): Setelan {
  const d = (typeof mentah === 'object' && mentah !== null ? mentah : {}) as Record<string, unknown>
  const b = SETELAN_BAWAAN
  const ya = (v: unknown, c: boolean) => (typeof v === 'boolean' ? v : c)
  return {
    grafis: PILIHAN_GRAFIS.find((p) => p === d.grafis) ?? b.grafis,
    // 'penuh' itu nama lamanya.
    laju: PILIHAN_LAJU.find((p) => p === d.laju) ?? (d.laju === 'penuh' ? 'maks' : b.laju),
    kepekaan: typeof d.kepekaan === 'number' && Number.isFinite(d.kepekaan) ? Math.min(KEPEKAAN.maks, Math.max(KEPEKAAN.min, d.kepekaan)) : b.kepekaan,
    kameraIkut: ya(d.kameraIkut, b.kameraIkut),
    kidal: ya(d.kidal, b.kidal),
    tampilFps: ya(d.tampilFps, b.tampilFps),
    balik: ya(d.balik, b.balik),
    suara: ya(d.suara, b.suara),
    musik: ya(d.musik, b.musik),
    tahuCara: ya(d.tahuCara, b.tahuCara),
  }
}

function muat() {
  try {
    return rapikanSetelan(JSON.parse(localStorage.getItem(KUNCI) ?? 'null'))
  } catch {
    return SETELAN_BAWAAN
  }
}

interface SetelanState extends Setelan {
  /** Menu setting sedang dibuka. Permainan berhenti sebentar. */
  terbuka: boolean
  ubah(s: Partial<Setelan>): void
}

export const useSetelan = create<SetelanState>((set, get) => ({
  ...muat(),
  terbuka: false,
  ubah: (s) => {
    set(s)
    const kini = get()
    const simpan = Object.fromEntries(Object.keys(SETELAN_BAWAAN).map((k) => [k, kini[k as keyof Setelan]]))
    try {
      localStorage.setItem(KUNCI, JSON.stringify(simpan))
    } catch {
      // Tetap berlaku sampai halaman ditutup.
    }
  },
}))
