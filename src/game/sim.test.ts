import { describe, expect, it } from 'vitest'
import { BINTANG, HARI, MENU, PELANGGAN, UPGRADE } from '../config'
import { rapikanSetelan, SETELAN_BAWAAN } from '../store/setelan'
import { rapikan, SIMPANAN_BARU } from '../store/simpan'
import { cariJalan } from './navigasi'
import { KASIR } from './peta'
import { buatSim, keramaian, kosongkanNampan, langkah, type Kejadian, type Sim } from './sim'
import { berikutnya, hitungStat, type Tingkat } from './upgrade'

const DT = 1 / 30
const diam = { x: 0, z: 0, aksi: false }

/** Bot yang nurut petunjuk di layar: jalan ke tujuan, tekan tombol kalau aksinya pas. */
function bot(s: Sim) {
  if (s.tujuan.teks.includes('kosongkan')) kosongkanNampan(s)
  const t = s.tujuan.pos
  const { pos } = s.pemain
  if (!t) return diam
  const jalur = cariJalan(s.peta, pos, t)
  const n = jalur[0]!
  const d = Math.hypot(n.x - pos.x, n.z - pos.z)
  const sampai = Math.hypot(t.x - pos.x, t.z - pos.z) < (t.z > 2 ? 0.4 : 0.95)
  return sampai ? { x: 0, z: 0, aksi: !s.harusLepas } : { x: (n.x - pos.x) / d, z: (n.z - pos.z) / d, aksi: false }
}

function main(s: Sim, detik: number, pilih: (s: Sim) => typeof diam) {
  const log: Kejadian[] = []
  for (let i = 0; i < detik / DT; i++) {
    langkah(s, DT, pilih(s))
    log.push(...s.kejadian.splice(0))
    expect(Number.isFinite(s.pemain.pos.x + s.pemain.pos.z + s.uang)).toBe(true)
    expect(s.pemain.nampan.length).toBeLessThanOrEqual(s.stat.muatNampan)
    if (s.fase === 'selesai') break
  }
  return log
}

describe('permainan inti', () => {
  it('bot yang ikut petunjuk bisa melayani pembeli dan untung', () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = buatSim(seed)
      const log = main(s, 300, bot)
      expect(s.fase).toBe('selesai')
      expect(s.catatan.dilayani).toBeGreaterThanOrEqual(5)
      expect(s.uang).toBeGreaterThan(70_000)
      expect(s.bintang).toBeGreaterThan(BINTANG.awal)
      expect(log.some((k) => k.jenis === 'tip')).toBe(true)
    }
  })

  it('tiap makanan yang sampai di meja pernah diambil dari dapur, untuk animasi dan suaranya', () => {
    const s = buatSim(3, { upgrade: { pelayan: 2, koki: 1, promosi: 2 } })
    const log = main(s, 300, bot)
    const hitung = (jenis: 'ambil' | 'saji', siapa?: string) => log.filter((k) => k.jenis === jenis && (!siapa || k.siapa === siapa)).length
    expect(hitung('saji')).toBeGreaterThan(5)
    expect(hitung('ambil')).toBeGreaterThanOrEqual(hitung('saji'))
    expect(hitung('saji', 'pemain')).toBeGreaterThan(0)
    expect(hitung('saji', 'pelayan1')).toBeGreaterThan(0)
  })

  it('uang selalu cocok dengan catatan bayar, tip, dan kembalian', () => {
    const s = buatSim(9, { uang: 50_000 })
    const log = main(s, 300, bot)
    const total = log.reduce((a, k) => a + (k.jenis === 'bayar' || k.jenis === 'tip' ? k.jumlah : k.jenis === 'kembalian' ? -k.jumlah : 0), 0)
    expect(s.uang).toBe(50_000 + total)
    expect(s.catatan.jualan + s.catatan.tip - s.catatan.kembalian).toBe(total)
  })

  it('ditinggal begitu saja: pembeli kabur, bintang turun, tapi game jalan terus', () => {
    const s = buatSim(5)
    const log = main(s, 400, () => diam)
    expect(log.filter((k) => k.jenis === 'kabur').length).toBeGreaterThan(1)
    expect(s.bintang).toBeLessThan(BINTANG.awal)
    expect(s.uang).toBe(0)
    expect(s.fase).toBe('selesai')
  })

  it('pesanan yang tidak diantar bikin uang kembali dan kursinya kosong lagi', () => {
    const s = buatSim(6)
    // Cuma mau jaga kasir.
    const log = main(s, 200, (x) => (x.tujuan.teks.includes('kasir') || !x.pelanggan.some((p) => p.status === 'menunggu') ? bot(x) : diam))
    expect(log.some((k) => k.jenis === 'kembalian')).toBe(true)
    for (const k of s.kursi) if (k.pelanggan !== null) expect(s.pelanggan.some((p) => p.id === k.pelanggan)).toBe(true)
  })

  it('pemain tidak bisa menembus meja kasir', () => {
    const s = buatSim(7)
    s.pemain.pos = { x: KASIR.x, z: KASIR.z + 1.2 }
    main(s, 2, () => ({ x: 0, z: -1, aksi: false }))
    expect(s.pemain.pos.z).toBeGreaterThan(KASIR.z + KASIR.dalam / 2)
  })

  it('menahan tombol tidak mengambil barang berkali-kali', () => {
    const s = buatSim(10)
    s.pemain.pos = { x: 0, z: 2.95 }
    main(s, 3, () => ({ x: 0, z: 0, aksi: true }))
    expect(s.pemain.nampan).toEqual(['gorengan'])
  })

  it('nampan bisa dikosongkan', () => {
    const s = buatSim(8)
    s.pemain.nampan = [MENU[0]!.id, MENU[1]!.id]
    kosongkanNampan(s)
    expect(s.pemain.nampan).toEqual([])
  })
})

const SEMUA = Object.fromEntries(UPGRADE.map((u) => [u.id, u.tingkat.length])) as Tingkat

describe('hari', () => {
  it('paling ramai di tengah hari, dan promosi yang bikin makin ramai, bukan nomor harinya', () => {
    const [pagi, tengah, akhir] = [0, 0.5, 1].map((t) => keramaian(1, t * HARI.durasi)) as [number, number, number]
    expect(tengah).toBeGreaterThan(pagi * 2)
    expect(tengah).toBeGreaterThan(akhir * 2)
    const datang = (hari: number, upgrade: Tingkat) => {
      let n = 0
      for (const seed of [1, 2, 3]) {
        const s = buatSim(seed, { hari, bintang: 4, upgrade: { ...SEMUA, ...upgrade } })
        main(s, 400, () => diam)
        n += s.catatan.dilayani + s.catatan.kabur
      }
      return n
    }
    expect(datang(30, { promosi: 0 })).toBe(datang(1, { promosi: 0 }))
    expect(datang(1, { promosi: 5 })).toBeGreaterThan(datang(1, { promosi: 0 }) * 1.7)
  })

  it('setelah tutup tidak ada pembeli baru, dan hari selalu bisa selesai', () => {
    for (const hari of [1, 8, 30]) {
      const s = buatSim(hari, { hari, bintang: 5, upgrade: { promosi: 5 } })
      const log = main(s, HARI.durasi + PELANGGAN.sabarMakanan + 40, () => diam)
      expect(log.filter((k) => k.jenis === 'tutup')).toHaveLength(1)
      expect(s.fase).toBe('selesai')
    }
  })
})

describe('karyawan', () => {
  it('warung dengan semua karyawan jalan sendiri tanpa pemain', () => {
    for (const seed of [1, 2, 3]) {
      const s = buatSim(seed, { hari: 6, bintang: 4, upgrade: SEMUA })
      s.pemain.pos = { x: -9, z: -7 }
      const log = main(s, 400, () => diam)
      expect(s.fase).toBe('selesai')
      expect(s.catatan.dilayani).toBeGreaterThan(15)
      expect(log.filter((k) => k.jenis === 'kabur').length).toBeLessThanOrEqual(1)
      expect(s.kursi.every((k) => !k.kotor || s.fase === 'selesai')).toBe(true)
    }
  })

  it('pelayan sendirian membantu pemain, tidak mengganggu', () => {
    const tanpa = buatSim(11, { bintang: 4, upgrade: { promosi: 2 } })
    const dengan = buatSim(11, { bintang: 4, upgrade: { promosi: 2, pelayan: 1 } })
    main(tanpa, 400, bot)
    main(dengan, 400, bot)
    expect(dengan.catatan.dilayani).toBeGreaterThan(tanpa.catatan.dilayani)
  })

  it('menu yang belum dibeli tidak pernah dipesan', () => {
    const s = buatSim(12, { hari: 9, bintang: 5, upgrade: { promosi: 5 } })
    for (let i = 0; i < 100 / DT; i++) {
      langkah(s, DT, diam)
      for (const p of s.pelanggan) for (const o of p.pesanan) expect(['bakso', 'esJeruk']).not.toContain(o.menu)
    }
  })
})

describe('upgrade dan simpanan', () => {
  it('tiap upgrade benar-benar mengubah kemampuan warung', () => {
    for (const u of UPGRADE) {
      let t: Tingkat = {}
      for (const langkahnya of u.tingkat) {
        const lama = JSON.stringify(hitungStat(t))
        expect(berikutnya(u.id, t)).toBe(langkahnya)
        t = { [u.id]: (t[u.id] ?? 0) + 1 }
        expect(JSON.stringify(hitungStat(t))).not.toBe(lama)
      }
      expect(berikutnya(u.id, t)).toBeNull()
    }
  })

  it('simpanan rusak atau aneh tetap bisa dipakai', () => {
    for (const x of [null, 5, 'a', {}, { hari: 'x', uang: 'banyak', upgrade: { pelayan: 99, ngawur: 3 }, riwayat: [null, {}] }]) {
      const s = rapikan(x)
      expect(s.hari).toBe(1)
      expect(s.uang).toBe(0)
      expect(s.riwayat).toEqual([])
      expect(() => buatSim(1, s)).not.toThrow()
    }
    expect(rapikanSetelan({ grafis: 'ultra', kepekaan: 99, kidal: 'ya', suara: 0 })).toEqual({ ...SETELAN_BAWAAN, kepekaan: 2 })
    expect(rapikanSetelan({ suara: false, musik: false, tahuCara: true })).toEqual({ ...SETELAN_BAWAAN, suara: false, musik: false, tahuCara: true })
    // Uang minus itu sah: sudah dibelanjakan di tengah hari, lalu ada yang minta uangnya balik.
    expect(rapikan({ uang: -9000 }).uang).toBe(-9000)
    expect(rapikan({ upgrade: { pelayan: 99 } }).upgrade).toEqual({ pelayan: 3 })
    expect(rapikan(JSON.parse(JSON.stringify(SIMPANAN_BARU)))).toEqual(SIMPANAN_BARU)
  })
})
