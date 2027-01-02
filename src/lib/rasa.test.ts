import { describe, expect, it } from 'vitest'
import { buatBeruntun, buatHitungUang, gepeng, LAMA_KOIN, pegas } from './rasa'

describe('rasa', () => {
  it('pegas selalu kembali diam dan tidak pernah berlebihan', () => {
    for (const u of [-3, 0, 1, 1.0001, 50]) expect(gepeng(u, 0.4)).toEqual([1, 1])
    for (let u = 0; u <= 1; u += 0.01) expect(Math.abs(pegas(u))).toBeLessThan(0.75)
    expect(Math.abs(pegas(0.999))).toBeLessThan(0.001)
    // Mendarat itu gepeng dulu, baru memanjang.
    expect(gepeng(0.15, 0.4)[1]).toBeLessThan(0.8)
    expect(gepeng(0.5, 0.4)[1]).toBeGreaterThan(1)
  })

  it('sajian beruntun menaikkan nada sampai batasnya', () => {
    const b = buatBeruntun()
    expect([0, 1, 1, 2, 3, 4, 5, 6].map(b)).toEqual([0, 1, 2, 3, 4, 5, 5, 5])
    expect(b(20)).toBe(0)
    expect(b(21)).toBe(1)
  })

  it('angka uang naik waktu koinnya sampai, walau pembayarannya beruntun', () => {
    const h = buatHitungUang()
    h.ubah(50_000, 0)
    expect(h.pada(0)).toEqual({ tampil: 50_000, selesai: true })
    for (let i = 0; i < 20; i++) h.ubah(50_000 + (i + 1) * 1000, i * 100)
    expect(h.pada(400).tampil).toBe(50_000)
    // Pembayaran pertama sudah masuk walau yang lain terus berdatangan.
    expect(h.pada(LAMA_KOIN + 400).tampil).toBeGreaterThan(51_000)
    expect(h.pada(5000)).toEqual({ tampil: 70_000, selesai: true })
    h.ubah(65_123, 5000)
    expect(h.pada(5000)).toEqual({ tampil: 65_123, selesai: true })
  })
})
