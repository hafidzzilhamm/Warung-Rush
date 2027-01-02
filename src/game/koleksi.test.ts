import { describe, expect, it } from 'vitest'
import { AKRAB, HIASAN, KENALAN, PENCAPAIAN } from '../config'
import { rapikan, SIMPANAN_BARU } from '../store/simpan'
import { CERITA } from './cerita'
import { hasilSim, HIAS_AWAL, pasangHiasan, periksaPencapaian, tambahHari, STATISTIK_KOSONG, ukur } from './koleksi'
import { rintanganPajangan } from './peta'
import { buatSim, JUMLAH_TAMPANG, langkah, type Sim } from './sim'

const DIAM = { x: 0, z: 0, aksi: false }
const LENGKAP = { pelayan: 3, kasir: 2, koki: 2, meja: 4, promosi: 3, bakso: 1, esJeruk: 1, wedangJahe: 1 }
const jalankan = (s: Sim, detik = 400) => {
  for (let i = 0; i < detik * 20 && s.fase !== 'selesai'; i++) langkah(s, 1 / 20, DIAM)
  return s
}

describe('pencapaian', () => {
  it('hadiahnya masuk sekali saja', () => {
    const s = periksaPencapaian({ ...SIMPANAN_BARU, statistik: { ...STATISTIK_KOSONG, dilayani: 60 } })
    expect(s.pencapaian).toEqual(['pertama', 'dikenal'])
    expect(s.uang).toBe(35_000)
    expect(s.hadiah).toBe(35_000)
    expect(periksaPencapaian(s)).toBe(s)
  })

  it('semua pencapaian bisa diraih', () => {
    const banyak = 1e9
    const isi = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? banyak : v])) as T
    const s = periksaPencapaian({
      ...SIMPANAN_BARU,
      statistik: { ...isi(STATISTIK_KOSONG), terjual: { nasiGoreng: banyak, mieGoreng: banyak, gorengan: banyak, esTeh: banyak, kopi: banyak, bakso: banyak, esJeruk: banyak, wedangJahe: banyak, sateAyam: banyak, ikanBakar: banyak, rotiBakar: banyak }, kejutan: { gas: banyak, listrik: banyak, kucing: banyak, pengamen: banyak } },
      album: Object.fromEntries(KENALAN.map((k) => [k.id, AKRAB])),
      upgrade: { pelayan: 1, kasir: 1, koki: 1, ruko: 1 },
      cabang: { pantai: {}, stasiun: {} },
      hias: { ...HIAS_AWAL, punya: HIASAN.filter((h) => h.harga).map((h) => h.id) },
      cerita: Object.fromEntries(CERITA.map((c) => [c.id, c.bab.length])),
      lomba: 3,
    })
    expect(s.pencapaian).toHaveLength(PENCAPAIAN.length)
  })

  it('hari tanpa pembeli kabur dan sapu bersih baru dihitung kalau memang begitu', () => {
    const hari = (kabur: number, dilayani: number, beres: boolean) =>
      tambahHari(STATISTIK_KOSONG, { suasana: 'festival', target: [{ beres: true }, { beres }], bintang: 4.96, penghasilan: 10, catatan: { dilayani, kabur, jualan: 100, kembalian: 20, tip: 5, ojek: 10 } })
    expect(hari(0, 6, true)).toMatchObject({ hariUtuh: 1, sapuBersih: 1, festivalSapu: 1, target: 2, jualan: 90, bintang: 5 })
    expect(hari(1, 6, false)).toMatchObject({ hariUtuh: 0, sapuBersih: 0, festivalSapu: 0, target: 1 })
    expect(hari(0, 3, true).hariUtuh).toBe(0)
  })
})

describe('album', () => {
  it('nama di album pas dengan semua wajah pembeli', () => {
    for (let i = 0; i < JUMLAH_TAMPANG; i++) expect(KENALAN.some((k) => k.id === String(i))).toBe(true)
  })

  it('yang dilayani tercatat, dan jumlahnya sama dengan catatan hari itu', () => {
    const s = jalankan(buatSim(3, { hari: 8, bintang: 5, upgrade: LENGKAP }))
    const { album, statistik } = hasilSim(SIMPANAN_BARU, s)
    expect(s.catatan.dilayani).toBeGreaterThan(8)
    const orang = Object.entries(album).filter(([id]) => !['ojek', 'kucing', 'pengamen'].includes(id))
    expect(orang.reduce((a, [, n]) => a + n, 0)).toBe(s.catatan.dilayani)
    expect(orang.every(([id]) => KENALAN.some((k) => k.id === id))).toBe(true)
    expect(statistik.dilayani).toBe(s.catatan.dilayani)
  })

  it('orang di album lebih sering pesan kesukaannya', () => {
    let suka = 0
    let semua = 0
    for (let seed = 0; seed < 12; seed++) {
      const s = buatSim(seed, { hari: 1, bintang: 5, upgrade: LENGKAP })
      const lihat = new Set<number>()
      for (let i = 0; i < 3000; i++) {
        langkah(s, 1 / 20, DIAM)
        for (const p of s.pelanggan) {
          if (lihat.has(p.id)) continue
          lihat.add(p.id)
          semua++
          if (p.pesanan.some((o) => o.menu === KENALAN.find((k) => k.id === String(p.tampang))!.favorit)) suka++
        }
      }
    }
    // Tanpa kesukaan, satu dari delapan menu cuma muncul di sekitar 25% pesanan.
    expect(suka / semua).toBeGreaterThan(0.4)
  })
})

describe('hiasan', () => {
  it('satu per jenis, sedangkan pajangan bisa banyak dan bisa dilepas', () => {
    const h = (id: string) => HIASAN.find((x) => x.id === id)!
    let hias = pasangHiasan(HIAS_AWAL, h('atap-daun'))
    expect(hias.pakai.atap).toBe('atap-daun')
    hias = pasangHiasan(pasangHiasan(hias, h('tanaman')), h('maneki'))
    expect(hias.pajangan).toEqual(['tanaman', 'maneki'])
    expect(pasangHiasan(hias, h('tanaman')).pajangan).toEqual(['maneki'])
  })

  it('pajangan di lantai tidak bikin pembeli atau pelayan nyangkut', () => {
    const pajangan = rintanganPajangan(['tanaman', 'akuarium'])
    for (const seed of [1, 2, 3]) {
      const s = jalankan(buatSim(seed, { hari: 5, bintang: 5, upgrade: LENGKAP, pajangan }))
      expect(s.fase).toBe('selesai')
      expect(s.catatan.dilayani).toBeGreaterThan(8)
      expect(s.catatan.kabur).toBeLessThan(s.catatan.dilayani / 2)
    }
  })
})

describe('simpanan', () => {
  const lama = { hari: 3, uang: 100_000, bintang: 4, upgrade: {}, belanja: 0, riwayat: [{ hari: 1, jualan: 90_000, tip: 5000, kembalian: 0, penghasilan: 95_000, belanja: 0, dilayani: 8, kabur: 0, bintang: 3.4 }] }

  it('simpanan lama dapat statistik dari buku kasnya', () => {
    const s = rapikan(lama)
    expect(s.statistik).toMatchObject({ dilayani: 8, jualan: 90_000, tip: 5000, hariUtuh: 1, hariTerbaik: 95_000 })
    expect(s.album).toEqual({})
    expect(s.hias).toEqual(HIAS_AWAL)
  })

  it('bolak-balik lewat JSON tidak berubah', () => {
    const s = periksaPencapaian({ ...rapikan(lama), album: { '3': 2, buSri: 6 }, hias: { punya: ['atap-daun', 'maneki'], pakai: { ...HIAS_AWAL.pakai, atap: 'atap-daun' }, pajangan: ['maneki'] } })
    expect(rapikan(JSON.parse(JSON.stringify(s)))).toEqual(s)
  })

  it('hiasan yang belum dibeli tidak bisa dipasang lewat simpanan', () => {
    const s = rapikan({ ...lama, hias: { punya: ['ngawur'], pakai: { atap: 'atap-emas', lampu: 'baju-batik', kursi: 7 }, pajangan: ['piala', 'akuarium'] }, album: { '1': 'x', '2': -4, asing: 3 } })
    expect(s.hias).toEqual(HIAS_AWAL)
    expect(s.album).toEqual({})
  })

  it('tiap ukuran punya angka', () => {
    for (const p of PENCAPAIAN) expect(Number.isFinite(ukur(p.ukur, rapikan(lama)))).toBe(true)
  })
})
