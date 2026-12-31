import { describe, expect, it } from 'vitest'
import { searahLangit } from './panggung'

describe('balik layar', () => {
  // beta dan gamma dari sensor waktu HP berdiri miring. Gamma negatif: ujung atas HP di kiri.
  const [ujungKiri, ujungKanan] = [-80, 80]

  it('browser terkunci tegak: panggung yang diputar lewat CSS dibalik kalau ujung HP-nya di kanan', () => {
    expect(searahLangit(5, ujungKiri, 0, true)).toBeGreaterThan(0.9)
    expect(searahLangit(5, ujungKanan, 0, true)).toBeLessThan(-0.9)
  })

  it('browser sudah memutar layarnya sendiri: tidak perlu dibalik', () => {
    expect(searahLangit(5, ujungKiri, 90, false)).toBeGreaterThan(0.9)
    expect(searahLangit(5, ujungKanan, 270, false)).toBeGreaterThan(0.9)
    // Terkunci di landscape yang satu, sedangkan HP-nya sudah diputar ke sisi lain.
    expect(searahLangit(5, ujungKanan, 90, false)).toBeLessThan(-0.9)
  })

  it('HP rebahan di meja tidak bikin layar berputar', () => {
    expect(Math.abs(searahLangit(2, 3, 90, false))).toBeLessThan(0.1)
  })
})
