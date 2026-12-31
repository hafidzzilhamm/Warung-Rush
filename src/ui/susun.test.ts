import { describe, expect, it } from 'vitest'
import { susunBalon, tempatOcehan, type Balon, type Kotak } from './susun'

const balon = (id: number, x: number, y: number, lain: Partial<Balon> = {}): Balon => ({ id, x, y, jauh: id, skala: 1, lebar: 100, tinggi: 76, penting: false, tadiPenuh: false, ...lain })
const susun = (b: Balon[], penuh = true) => susunBalon(b, 130, 0, 844, penuh)

describe('susunan balon', () => {
  it('yang tidak bertabrakan tampil penuh semua', () => {
    const h = susun([balon(1, 200, 300), balon(2, 400, 300)])
    expect([...h.values()].map((l) => l.bentuk)).toEqual(['penuh', 'penuh'])
  })

  it('yang lebih jauh mengalah waktu berdempetan', () => {
    const h = susun([balon(2, 230, 300), balon(1, 200, 330)])
    expect(h.get(1)!.bentuk).toBe('penuh')
    expect(h.get(2)?.bentuk).not.toBe('penuh')
  })

  it('yang penting menang dari yang dekat', () => {
    const h = susun([balon(1, 200, 300), balon(9, 230, 310, { penting: true })])
    expect(h.get(9)!.bentuk).toBe('penuh')
  })

  it('warung penuh: tidak ada satu pun yang saling menutupi atau masuk ke bagian atas', () => {
    const banyak = Array.from({ length: 16 }, (_, i) => balon(i + 1, 60 + ((i * 137) % 720), 150 + ((i * 61) % 200), { penting: i % 5 === 0 }))
    const h = susun(banyak, false)
    const kotak = [...h].map(([, l]) => (l.bentuk === 'penuh' ? { w: 100, h: 76, ...l } : { w: 50, h: 20, ...l }))
    for (const a of kotak) {
      expect(a.y - a.h).toBeGreaterThanOrEqual(130)
      for (const b of kotak) if (a !== b) expect(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || a.y <= b.y - b.h || b.y <= a.y - a.h).toBe(true)
    }
  })

  it('yang ketutup bagian atas disembunyikan, kecuali penting', () => {
    expect(susun([balon(1, 200, 60)]).size).toBe(0)
    expect(susun([balon(1, 200, 60, { penting: true })]).size).toBe(1)
  })
})

describe('balon ocehan', () => {
  it('naik melewati balon pesanan yang menghalangi, dan tidak masuk ke kartu atas', () => {
    const terisi: Kotak[] = []
    const b = susunBalon([balon(1, 400, 330)], 130, 0, 844, true, terisi).get(1)!
    const o = tempatOcehan(400, 330, 160, 34, terisi, 130, 0, 844)!
    expect(o.y).toBeLessThan(b.y - 76)
    expect(o.y - 34).toBeGreaterThanOrEqual(130)
    // Kalau atasnya sudah penuh, pindah ke samping.
    const samping = tempatOcehan(400, 330, 160, 34, [{ x0: 350, x1: 450, y0: 140, y1: 340 }], 130, 0, 844)!
    expect(Math.abs(samping.x - 400)).toBeGreaterThan(100)
  })

  it('digeser masuk kalau orangnya di pinggir layar', () => {
    expect(tempatOcehan(20, 330, 160, 34, [], 130, 0, 844)!.x).toBe(80)
    expect(tempatOcehan(-30, 330, 160, 34, [], 130, 0, 844)).toBeNull()
    // Kepala yang ketutup kartu atas tidak usah dibuatkan balon.
    expect(tempatOcehan(400, 90, 160, 34, [], 130, 0, 844)).toBeNull()
  })
})
