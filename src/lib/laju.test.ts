import { describe, expect, it } from 'vitest'
import { jadwalGambar } from './laju'

/** Jalankan layar `hz` selama sepuluh detik, kembalikan jarak antar gambar dalam satuan kedipan layar. */
function jarak(hz: number, batas: number) {
  const hasil: number[] = []
  let jadwal = 0
  let terakhir = 0
  for (let i = 1; i <= hz * 10; i++) {
    // Waktunya dibuat goyang sedikit seperti di HP sungguhan.
    const j = jadwalGambar((i * 1000) / hz + Math.sin(i * 7) * 0.2, jadwal, batas)
    if (j === null) continue
    jadwal = j
    hasil.push(i - terakhir)
    terakhir = i
  }
  return hasil
}

describe('batas FPS', () => {
  it.each([
    [60, 60, 60],
    [60, 90, 60],
    [59.94, 60, 59.94],
    [60.3, 60, 60.3],
    [90, 60, 60],
    [90, 90, 90],
    [120, 60, 60],
    [120, 90, 90],
    [144, 60, 60],
    [144, 90, 90],
    [165, 90, 90],
  ])('layar %s Hz dengan batas %i jadi %s FPS', (hz, batas, fps) => {
    const j = jarak(hz, batas).slice(1)
    expect(Math.abs(j.length / 10 - fps)).toBeLessThan(1.5)
    // Jaraknya paling beda satu kedipan, jadi tidak pernah tersendat.
    expect(Math.max(...j) - Math.min(...j)).toBeLessThanOrEqual(1)
  })

  it('perangkat yang keberatan tidak menumpuk utang gambar', () => {
    expect(jadwalGambar(5000, 100, 60)).toBe(5000)
  })
})
