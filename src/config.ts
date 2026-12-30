/** Semua angka yang gampang diutak-atik kumpul di sini. */

export type MenuId = 'nasiGoreng' | 'mieGoreng' | 'esTeh' | 'kopi' | 'gorengan'

export interface MenuItem {
  id: MenuId
  nama: string
  /** Harga jual dalam rupiah. */
  harga: number
}

export const MENU: MenuItem[] = [
  { id: 'nasiGoreng', nama: 'Nasi Goreng', harga: 15000 },
  { id: 'mieGoreng', nama: 'Mie Goreng', harga: 13000 },
  { id: 'gorengan', nama: 'Gorengan', harga: 5000 },
  { id: 'esTeh', nama: 'Es Teh', harga: 4000 },
  { id: 'kopi', nama: 'Kopi', harga: 6000 },
]

/** Seed utama. Ganti angkanya, isi warung dan wajah pembeli ikut berubah. */
export const SEED = 2407

/**
 * Posisi kamera tetap. Rasio layar di antara `tegak` dan `lebar` diinterpolasi,
 * jadi HP, tablet, dan laptop sama-sama dapat komposisi yang pas.
 */
export const KAMERA = {
  tegak: { aspek: 0.46, fov: 62, posisi: [0, 2.12, 2.95], target: [0, 1.29, 0] },
  lebar: { aspek: 1.78, fov: 47, posisi: [0, 2.2, 3.35], target: [0, 1.2, 0] },
} as const

export const GRAFIS = {
  pixelRatioMaks: 1.5,
  ukuranTekstur: 512,
  shadowMap: 1024,
  /** Resolusi environment map yang dipotret dari scene. */
  envMap: 256,
  exposure: 1.05,
} as const
