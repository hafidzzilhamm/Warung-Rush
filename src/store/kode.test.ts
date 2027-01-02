import { describe, expect, it } from 'vitest'
import { bacaKode, jadiKode } from './kode'
import { rapikan, SIMPANAN_BARU, type Rekap } from './simpan'

const rekap = (hari: number): Rekap => ({ ojek: 0, bonus: 90_000, biaya: 0, setoran: 0, hadiah: 0, pencapaian: [], suasana: 'biasa', target: [{ teks: 'Layani 20 pembeli', beres: true }], hari, jualan: 400_000 + hari * 977, tip: 31_000, kembalian: 0, penghasilan: 521_000, belanja: 100_000, dilayani: 30 + (hari % 9), kabur: 1, bintang: 4.6 })
const lama = rapikan({
  ...SIMPANAN_BARU, hari: 101, uang: 7_654_321, bintang: 4.7, lokasi: 'stasiun', upgrade: { meja: 3, pelayan: 2 }, cabang: { tenda: { meja: 4 }, pantai: {} },
  riwayat: Array.from({ length: 100 }, (_, i) => rekap(i + 1)), album: { pakBudi: 12 }, cerita: { pakBudi: 3 }, acara: { dari: 'pakBudi', sudah: 5 }, lomba: 2,
})

describe('kode simpanan', () => {
  it('seratus hari progres pulih persis sama, dan kodenya masih muat di satu pesan chat', async () => {
    const kode = await jadiKode(lama)
    expect(await bacaKode(kode)).toEqual(lama)
    expect(kode).toMatch(/^WR1\.[\w-]+\.[\w-]+$/)
    expect(kode.length).toBeLessThan(20_000)
  })

  it('spasi dan baris baru dari aplikasi chat tidak merusak', async () => {
    const kode = await jadiKode(lama)
    expect(await bacaKode(`  ${kode.replace(/(.{60})/g, '$1\n')} \n`)).toEqual(lama)
  })

  it('kode yang terpotong, salah, atau bukan kode ditolak', async () => {
    const kode = await jadiKode(lama)
    const ganti = kode.slice(0, -5) + (kode.at(-5) === 'A' ? 'B' : 'A') + kode.slice(-4)
    for (const k of ['', 'halo', 'WR1', 'WR1..', 'WR1.x.y', kode.slice(0, -1), kode.slice(4), `${kode}.x`, ganti, 'a'.repeat(500_000)]) expect(await bacaKode(k)).toBeNull()
  })
})
