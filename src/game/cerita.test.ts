import { describe, expect, it } from 'vitest'
import { KENALAN, LOKASI, LOMBA, UPGRADE, type LokasiId } from '../config'
import { rapikan, SIMPANAN_BARU } from '../store/simpan'
import { bacaBab, CERITA, ceritaMalam, ceritaTamat, majukanAcara, SYARAT_BAB, targetAcara } from './cerita'
import { tambahHari, STATISTIK_KOSONG } from './koleksi'
import { babakLomba, poinKamu, poinLawan, syaratLomba } from './lomba'
import { buatSim, langkah, type Kejadian, type Sim } from './sim'
import { hitungStat, upgradeDi } from './upgrade'

const semuaOrang = CERITA.map((c) => c.id)
const akrab = { ...SIMPANAN_BARU, album: Object.fromEntries(semuaOrang.map((id) => [id, 50])) }
const jalankan = (s: Sim) => {
  const log: Kejadian[] = []
  for (let i = 0; i < 8000 && s.fase !== 'selesai'; i++) {
    langkah(s, 1 / 20, { x: 0, z: 0, aksi: false })
    log.push(...s.kejadian.splice(0))
  }
  return log
}

describe('cerita langganan', () => {
  it('semua orangnya ada di album, dan pesanannya bisa dibuat di semua cabang sejak awal', () => {
    for (const c of CERITA) {
      expect(KENALAN.some((k) => k.id === c.id)).toBe(true)
      expect(c.bab).toHaveLength(SYARAT_BAB.length)
      for (const b of c.bab) if (b.pesanan) for (const l of Object.keys(LOKASI) as LokasiId[]) expect(hitungStat({}, l).menu).toContain(b.pesanan.menu)
    }
  })

  it('satu cerita semalam, cuma dari yang mampir dan sudah cukup sering datang', () => {
    expect(ceritaMalam({ ...SIMPANAN_BARU, album: { pakBudi: 1 } }, ['pakBudi'])).toEqual({ id: 'pakBudi', bab: 0 })
    expect(ceritaMalam({ ...SIMPANAN_BARU, album: { pakBudi: 1 } }, ['buSri'])).toBeNull()
    expect(ceritaMalam({ ...SIMPANAN_BARU, album: { pakBudi: 2 }, cerita: { pakBudi: 1 } }, ['pakBudi'])).toBeNull()
    expect(ceritaMalam({ ...SIMPANAN_BARU, album: { pakBudi: 3 }, cerita: { pakBudi: 1 } }, ['pakBudi'])).toEqual({ id: 'pakBudi', bab: 1 })
  })

  it('kalau semua orang mampir tiap malam, semua cerita bisa tamat tanpa macet', () => {
    let s = akrab
    for (let malam = 0; malam < 60; malam++) {
      const c = ceritaMalam(s, semuaOrang)
      if (c) s = bacaBab(s, c.id, c.bab)
      // Cuma satu pesanan yang jalan bersamaan.
      s = { ...s, acara: majukanAcara(s.acara, {}, s.acara !== null) }
    }
    expect(ceritaTamat(s)).toBe(CERITA.length)
  })

  it('membaca ulang tidak memberi pesanan lagi', () => {
    const s = bacaBab({ ...akrab, cerita: { pakBudi: 4 } }, 'pakBudi', 2)
    expect(s.acara).toBeNull()
    expect(s.cerita.pakBudi).toBe(4)
  })

  it('pesanan bisa dicicil, hadiahnya masuk sekali, dan tidak merusak sapu bersih', () => {
    const acara = { ...CERITA[0]!.bab[2]!.pesanan!, dari: 'pakBudi', sudah: 0 }
    const isi = { hari: 9, bintang: 5, upgrade: { pelayan: 2, kasir: 1, koki: 2, promosi: 2 } }
    const pertama = buatSim(4, { ...isi, acara: { ...acara, n: 500 } })
    jalankan(pertama)
    const sisa = majukanAcara({ ...acara, n: 500 }, pertama.catatan.terjual, false)!
    expect(sisa.sudah).toBe(pertama.catatan.terjual.nasiGoreng)
    expect(sisa.sudah).toBeGreaterThan(0)

    const kedua = buatSim(4, { ...isi, acara: { ...acara, sudah: acara.n - 1 } })
    const log = jalankan(kedua)
    expect(log.filter((k) => k.jenis === 'target' && k.teks === targetAcara(acara).teks)).toHaveLength(1)
    const t = (acaraBeres: boolean) => tambahHari(STATISTIK_KOSONG, { suasana: 'biasa', bintang: 4, penghasilan: 1, target: [{ beres: true }, { beres: acaraBeres, acara: true }], catatan: { dilayani: 5, kabur: 0, jualan: 1, kembalian: 0, tip: 0, ojek: 0 } })
    expect(t(false).sapuBersih).toBe(1)
  })

  it('simpanan yang diubah dari luar tetap aman', () => {
    const s = rapikan({ ...SIMPANAN_BARU, cerita: { pakBudi: 99, hantu: 3, buSri: 3 }, acara: { dari: 'buSri', sudah: 999, hadiah: 1e12, menu: 'emas' }, lomba: -4 })
    expect(s.cerita).toEqual({ pakBudi: 4, buSri: 3 })
    expect(s.acara).toEqual({ ...CERITA.find((c) => c.id === 'buSri')!.bab[2]!.pesanan, dari: 'buSri', sudah: 15 })
    expect(s.lomba).toBe(0)
    expect(rapikan({ ...SIMPANAN_BARU, acara: { dari: 'buSri', sudah: 1 } }).acara).toBeNull()
  })
})

describe('lomba', () => {
  const penuh = (l: LokasiId) => Object.fromEntries(upgradeDi(l).map((u) => [u.id, u.tingkat.length]))

  it('baru terbuka kalau ketiga warung penuh', () => {
    expect(syaratLomba(SIMPANAN_BARU)).toEqual({ penuh: 0, semua: 3, boleh: false })
    expect(syaratLomba({ lokasi: 'pantai', upgrade: penuh('pantai'), cabang: { tenda: penuh('tenda') } })).toEqual({ penuh: 2, semua: 3, boleh: false })
    expect(syaratLomba({ lokasi: 'stasiun', upgrade: penuh('stasiun'), cabang: { tenda: penuh('tenda'), pantai: penuh('pantai') } }).boleh).toBe(true)
  })

  it('tiga babak di tiga tempat, lalu penantangnya makin berat sampai batasnya', () => {
    expect([0, 1, 2].map((n) => babakLomba(n, 'tenda').lokasi)).toEqual(['tenda', 'pantai', 'stasiun'])
    expect([0, 1, 2, 3].map((n) => babakLomba(n, 'tenda').final)).toEqual([false, false, true, false])
    const poin = [3, 4, 5, 6, 30, 31].map((n) => babakLomba(n, 'tenda').poin)
    expect([...poin].sort((a, b) => a - b)).toEqual(poin)
    expect(poin[5]).toBe(poin[4])
    expect(poin[5]).toBeLessThanOrEqual(LOMBA.lawan.tenda * LOMBA.bertahan.maks + 5)
  })

  it('poin lawan tidak pernah turun dan berakhir pas di angkanya', () => {
    let lalu = 0
    for (let t = 0; t <= 400; t++) {
      const p = poinLawan(500, t)
      expect(p).toBeGreaterThanOrEqual(lalu)
      lalu = p
    }
    expect(lalu).toBe(500)
  })

  it('di hari lomba tidak ada target, poin dihitung, dan kalah menang ketahuan waktu tutup', () => {
    const s = buatSim(7, { hari: 30, bintang: 5, upgrade: Object.fromEntries(UPGRADE.map((u) => [u.id, u.tingkat.length])), babak: babakLomba(0, 'tenda') })
    jalankan(s)
    expect(s.suasana).toBe('lomba')
    expect(s.target).toEqual([])
    expect(s.fase).toBe('selesai')
    expect(s.lomba!.kini).toBe(s.lomba!.poin)
    expect(poinKamu(s.catatan)).toBeGreaterThan(300)
  })
})
