import { Matrix4, type Texture } from 'three'

/** Nomor frame bersama, supaya bayangan dan pantulan bisa digambar bergantian. */
export const bingkai = { n: 0 }

/** Keadaan cuaca dan listrik saat ini. `Cuaca` yang mengubah, semua yang lain cuma membaca. */
export const cuaca = {
  /** 0 = kering, 1 = deras. */
  uHujan: { value: 0 },
  uWaktu: { value: 0 },
  /** Terang petir, sebentar saja. */
  uKilat: { value: 0 },
  /** 1 = lampu warung menyala, mendekati 0 waktu listrik mati. */
  uListrik: { value: 1 },
}

/** Uniform pantulan, dipakai bersama oleh aspal dan lantai. Diisi oleh `Pantulan`. */
export const pantul = {
  uPantul: { value: null as Texture | null },
  uPantulMatriks: { value: new Matrix4() },
  /** 0 = tanpa pantulan (grafis Rendah). */
  uPantulKuat: { value: 0 },
  uPantulLod: { value: 0 },
}
