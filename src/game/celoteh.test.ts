import { describe, expect, it } from 'vitest'
import { createRng } from '../lib/rng'
import { buatPenceloteh, posisiPenceloteh, type OcehanTampil } from './celoteh'
import { buatSim, langkah } from './sim'

/** Satu malam ramai yang dijalankan karyawan, dengan pemain berdiri di tengah warung. */
function semalam(detik: number) {
  const s = buatSim(5, { hari: 6, bintang: 5, suasana: 'biasa', upgrade: { promosi: 3, pelayan: 2, kasir: 1, koki: 3, meja: 3 } })
  Object.assign(s.pemain.pos, { x: -1.6, z: 1 })
  const c = buatPenceloteh(createRng(3))
  const catatan: { o: OcehanTampil; waktu: number; jauh: number }[] = []
  let barengan = 0
  for (let i = 0; i < detik * 30; i++) {
    langkah(s, 1 / 30, { x: 0, z: 0, aksi: false })
    const baru = [...s.kejadian.splice(0).map((k) => c.dengar(k, s)), c.maju(1 / 30, s)]
    for (const o of baru) {
      if (!o) continue
      const pos = posisiPenceloteh(s, o.siapa)!
      catatan.push({ o, waktu: i / 30, jauh: Math.hypot(pos.x - s.pemain.pos.x, pos.z - s.pemain.pos.z) })
    }
    barengan = Math.max(barengan, c.daftar.length)
  }
  return { catatan, barengan, s, c }
}

describe('celoteh', () => {
  it('pembeli dan karyawan sama-sama bicara, tapi tidak cerewet', () => {
    const { catatan, barengan } = semalam(150)
    const semenit = catatan.length / 2.5
    expect(semenit).toBeGreaterThan(8)
    expect(semenit).toBeLessThan(35)
    expect(barengan).toBeLessThanOrEqual(2)
    expect(catatan.some(({ o }) => typeof o.siapa === 'number')).toBe(true)
    expect(catatan.some(({ o }) => typeof o.siapa === 'string')).toBe(true)
    // Yang jauh tidak kedengaran, dan teksnya muat di balon.
    for (const { o, jauh } of catatan) {
      expect(jauh).toBeLessThan(9)
      expect(o.teks.length).toBeLessThanOrEqual(30)
    }
  })

  it('orang yang sama tidak bicara terus-terusan', () => {
    const lalu = new Map<unknown, number>()
    for (const { o, waktu } of semalam(120).catatan) {
      expect(waktu - (lalu.get(o.siapa) ?? -99)).toBeGreaterThanOrEqual(3.9)
      lalu.set(o.siapa, waktu)
    }
  })

  it('balonnya hilang sendiri, dan langsung hilang waktu disuruh diam', () => {
    const { s, c } = semalam(60)
    let n = 0
    while (!c.daftar.length && n++ < 900) c.maju(1 / 30, s)
    expect(c.daftar.length).toBeGreaterThan(0)
    c.diam()
    expect(c.daftar).toHaveLength(0)
  })
})
