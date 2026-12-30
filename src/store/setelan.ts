import { create } from 'zustand'
import { GRAFIS, type TingkatGrafis } from '../config'

export const PILIHAN_GRAFIS = ['otomatis', 'rendah', 'sedang', 'tinggi'] as const
export type PilihanGrafis = (typeof PILIHAN_GRAFIS)[number]

export const PILIHAN_LAJU = ['hemat', 'normal', 'penuh'] as const
export type PilihanLaju = (typeof PILIHAN_LAJU)[number]

/** Yang diingat browser. */
export interface Setelan {
  grafis: PilihanGrafis
  /** Batas gambar per detik. Makin rendah makin adem. */
  laju: PilihanLaju
  /** Pengali geseran kamera. */
  kepekaan: number
  /** Kamera pelan-pelan berputar ke belakang karakter waktu jalan menyamping. */
  kameraIkut: boolean
  /** Joystick di kanan dan tombol aksi di kiri. */
  kidal: boolean
  tampilFps: boolean
  /** Semua suara. */
  suara: boolean
  musik: boolean
  /** Cara main sudah pernah dibaca, jadi tidak muncul sendiri lagi. */
  tahuCara: boolean
}

export const KEPEKAAN = { min: 0.4, maks: 2, langkah: 0.2 }
const KUNCI = 'warung-rush-setelan-1'
export const SETELAN_BAWAAN: Setelan = { grafis: 'otomatis', laju: 'normal', kepekaan: 1, kameraIkut: true, kidal: false, tampilFps: false, suara: true, musik: true, tahuCara: false }

export function rapikanSetelan(mentah: unknown): Setelan {
  const d = (typeof mentah === 'object' && mentah !== null ? mentah : {}) as Record<string, unknown>
  const b = SETELAN_BAWAAN
  const ya = (v: unknown, c: boolean) => (typeof v === 'boolean' ? v : c)
  return {
    grafis: PILIHAN_GRAFIS.find((p) => p === d.grafis) ?? b.grafis,
    laju: PILIHAN_LAJU.find((p) => p === d.laju) ?? b.laju,
    kepekaan: typeof d.kepekaan === 'number' && Number.isFinite(d.kepekaan) ? Math.min(KEPEKAAN.maks, Math.max(KEPEKAAN.min, d.kepekaan)) : b.kepekaan,
    kameraIkut: ya(d.kameraIkut, b.kameraIkut),
    kidal: ya(d.kidal, b.kidal),
    tampilFps: ya(d.tampilFps, b.tampilFps),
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

const layarSentuh = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches

interface SetelanState extends Setelan {
  /** Menu setting sedang dibuka. Permainan berhenti sebentar. */
  terbuka: boolean
  /** Tingkat yang dipakai mode otomatis saat ini. Turun sendiri kalau berat. */
  otomatis: TingkatGrafis
  ubah(s: Partial<Setelan>): void
}

export const useSetelan = create<SetelanState>((set, get) => ({
  ...muat(),
  terbuka: false,
  otomatis: layarSentuh ? 'sedang' : 'tinggi',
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

export const tingkatGrafis = (s: SetelanState) => (s.grafis === 'otomatis' ? s.otomatis : s.grafis)

/** Dipanggil waktu FPS rendah. Hanya berpengaruh di mode otomatis. */
export function turunkanGrafis() {
  const s = useSetelan.getState()
  if (s.grafis !== 'otomatis') return
  const urutan = Object.keys(GRAFIS.tingkat) as TingkatGrafis[]
  const i = urutan.indexOf(s.otomatis)
  if (i > 0) useSetelan.setState({ otomatis: urutan[i - 1]! })
}
