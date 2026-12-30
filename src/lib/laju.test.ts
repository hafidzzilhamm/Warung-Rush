import { describe, expect, it } from 'vitest'
import { waktunyaGambar } from './laju'

/** Jalankan layar `hz` selama dua detik, kembalikan jarak antar gambar dalam satuan kedipan layar. */
function jarak(hz: number, batas: number) {
  const hasil: number[] = []
  let lalu = 0
  let terakhir = 0
  for (let i = 1; i <= hz * 2; i++) {
    // Waktunya dibuat goyang sedikit seperti di HP sungguhan.
    const t = (i * 1000) / hz + Math.sin(i * 7) * 0.2
    if (!waktunyaGambar(t, lalu, batas)) continue
    hasil.push(i - terakhir)
    lalu = t
    terakhir = i
  }
  return hasil
}

describe('batas kecepatan gambar', () => {
  it.each([
    [60, 60, 60],
    [90, 60, 45],
    [120, 60, 60],
    [144, 60, 48],
    [165, 60, 55],
    [60, 30, 30],
    [120, 30, 30],
    [144, 30, 28.8],
    [144, 1000, 144],
  ])('layar %i Hz dengan batas %i jadi %i gambar per detik, jaraknya rata', (hz, batas, fps) => {
    const j = jarak(hz, batas)
    expect(new Set(j)).toEqual(new Set([hz / fps]))
  })
})
