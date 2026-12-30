import type { MenuId } from '../config'

/** Denah warung. Sumbu -z ke arah jalan, +z ke arah dapur. Dipakai logika dan 3D sekaligus. */

export interface Titik2 {
  x: number
  z: number
}

export interface Kotak {
  x0: number
  z0: number
  x1: number
  z1: number
  /** Yang lebih tinggi dari kamera ikut menghalangi kamera. */
  tinggi: number
}

const kotak = (x: number, z: number, w: number, d: number, tinggi: number): Kotak => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, tinggi })

/** Batas jalan kaki. */
export const BATAS = { x0: -13.5, x1: 13.5, z0: -10.7, z1: 5 }

export const TENDA = { x: 5.2, zJalan: -4, zDapur: 4.6, tinggi: 3.5 }

export const KASIR = { x: 3.7, z: -1.5, lebar: 1.6, dalam: 0.62, tinggi: 0.95 }
export const POSISI_KASIR: Titik2 = { x: 3.7, z: -0.75 }
export const ANTREAN: Titik2[] = [
  { x: 3.7, z: -2.3 },
  { x: 3.7, z: -3.2 },
  { x: 3.7, z: -4.1 },
  { x: 3.7, z: -5 },
]

export const DAPUR = { x: 0, z: 3.75, lebar: 9.2, dalam: 0.86, tinggi: 0.86 }
export const STASIUN: { menu: MenuId; x: number }[] = [
  { menu: 'nasiGoreng', x: -3.6 },
  { menu: 'mieGoreng', x: -1.9 },
  { menu: 'gorengan', x: -0.2 },
  { menu: 'esTeh', x: 1.5 },
  { menu: 'kopi', x: 3.2 },
]
/** Tempat berdiri di depan tiap stasiun. */
export const Z_MASAK = 2.95

export const MEJA_MAKAN = { lebar: 0.95, dalam: 0.72, tinggi: 0.72 }
/** Urutan dibukanya meja. */
export const MEJA: Titik2[] = [
  { x: 0.1, z: -0.2 },
  { x: -3.4, z: -0.2 },
  { x: 0.1, z: -2.5 },
  { x: -3.4, z: -2.5 },
]
/** Dua kursi per meja, saling berhadapan. `arah` = rotasi Y saat duduk. */
export const KURSI = [
  { dx: -0.78, arah: Math.PI / 2 },
  { dx: 0.78, arah: -Math.PI / 2 },
]

export const POS_TENDA: Titik2[] = [
  { x: -5, z: -3.9 },
  { x: -1.65, z: -3.9 },
  { x: 1.85, z: -3.9 },
  { x: 5, z: -3.9 },
  { x: -5, z: 4.45 },
  { x: 5, z: 4.45 },
]

export const GEROBAK: Titik2 = { x: 8.4, z: -9.4 }
export const TIANG_LISTRIK: Titik2[] = [-11.5, -4.2, 6.2, 14].map((x) => ({ x, z: -11.15 }))

export const Z_TEMBOK = 5.45
export const Z_RUKO_SEBERANG = -12.7
export const Z_RUKO_SEBELAH = -3.4
export const X_RUKO_SEBELAH = 8

export const RINTANGAN_TETAP: Kotak[] = [
  kotak(KASIR.x, KASIR.z, KASIR.lebar, KASIR.dalam, KASIR.tinggi),
  kotak(DAPUR.x, DAPUR.z, DAPUR.lebar, DAPUR.dalam, DAPUR.tinggi),
  // Ruko tetangga kiri dan kanan.
  { x0: X_RUKO_SEBELAH, x1: 30, z0: Z_RUKO_SEBELAH, z1: 6, tinggi: 6 },
  { x0: -30, x1: -X_RUKO_SEBELAH, z0: Z_RUKO_SEBELAH, z1: 6, tinggi: 6 },
  // Ruko dan papan neon di seberang jalan.
  { x0: -30, x1: 30, z0: -20, z1: -11.3, tinggi: 6 },
  kotak(GEROBAK.x, GEROBAK.z, 1.8, 1.1, 2),
  ...POS_TENDA.map((p) => kotak(p.x, p.z, 0.1, 0.1, 1)),
  ...TIANG_LISTRIK.map((p) => kotak(p.x, p.z, 0.26, 0.26, 1)),
]

export const rintanganMeja = (i: number) => kotak(MEJA[i]!.x, MEJA[i]!.z, MEJA_MAKAN.lebar, MEJA_MAKAN.dalam, MEJA_MAKAN.tinggi)

/** Ujung trotoar tempat pembeli muncul dan menghilang. */
export const PINTU_DUNIA: Titik2[] = [
  { x: -13, z: -5.1 },
  { x: 13, z: -5.1 },
]
