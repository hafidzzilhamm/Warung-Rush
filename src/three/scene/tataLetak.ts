import type { MenuId } from '../../config'
import type { V3 } from '../geometry/helpers'
import { MEJA } from '../geometry/warung'

const Y = MEJA.tinggi

/** Titik pusat tungku kompor di atas meja. */
export const TUNGKU: V3 = [-0.62, Y, -0.36]

/** Posisi tiap makanan di meja: dua baris, muat di layar HP tegak. */
export const POSISI_MAKANAN: Record<MenuId, V3> = {
  nasiGoreng: [-0.44, Y, 0.64],
  mieGoreng: [0, Y, 0.64],
  gorengan: [0.44, Y, 0.64],
  esTeh: [-0.22, Y, 0.2],
  kopi: [0.2, Y, 0.2],
}

/** Sedikit lebih besar dari ukuran asli supaya gampang di-tap. */
export const SKALA_MAKANAN = 1.24

export const POSISI_NAMPAN: V3 = [0, Y, 1.16]
export const POSISI_STOPLES: V3[] = [
  [0.52, Y, -0.42],
  [0.84, Y, -0.34],
]

/** Tempat berdiri pembeli di balik meja. */
export const Z_PEMBELI = -1.2
