import { Matrix4, type Texture } from 'three'

/** Nomor frame bersama, supaya bayangan dan pantulan bisa digambar bergantian. */
export const bingkai = { n: 0 }

/** Uniform pantulan, dipakai bersama oleh aspal dan lantai. Diisi oleh `Pantulan`. */
export const pantul = {
  uPantul: { value: null as Texture | null },
  uPantulMatriks: { value: new Matrix4() },
  /** 0 = tanpa pantulan (grafis Rendah). */
  uPantulKuat: { value: 0 },
  uPantulLod: { value: 0 },
}
