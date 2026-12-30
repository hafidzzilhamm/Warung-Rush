import { describe, expect, it } from 'vitest'
import { BINTANG, MENU, PEMAIN } from '../config'
import { cariJalan } from './navigasi'
import { KASIR } from './peta'
import { buatSim, kosongkanNampan, langkah, type Kejadian, type Sim } from './sim'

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
    expect(s.pemain.nampan.length).toBeLessThanOrEqual(PEMAIN.muatNampan)
  }
  return log
}

describe('permainan inti', () => {
  it('bot yang ikut petunjuk bisa melayani pembeli dan untung', () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = buatSim(seed)
      const log = main(s, 300, bot)
      expect(s.terlayani).toBeGreaterThan(10)
      expect(s.uang).toBeGreaterThan(150_000)
      expect(s.bintang).toBeGreaterThan(BINTANG.awal)
      expect(log.some((k) => k.jenis === 'tip')).toBe(true)
    }
  })

  it('uang selalu cocok dengan catatan bayar, tip, dan kembalian', () => {
    const s = buatSim(9)
    const log = main(s, 240, bot)
    const total = log.reduce((a, k) => a + (k.jenis === 'bayar' || k.jenis === 'tip' ? k.jumlah : k.jenis === 'kembalian' ? -k.jumlah : 0), 0)
    expect(s.uang).toBe(total)
  })

  it('ditinggal begitu saja: pembeli kabur, bintang turun, tapi game jalan terus', () => {
    const s = buatSim(5)
    const log = main(s, 400, () => diam)
    expect(log.filter((k) => k.jenis === 'kabur').length).toBeGreaterThan(3)
    expect(s.bintang).toBe(BINTANG.min)
    expect(s.uang).toBe(0)
    expect(s.pelanggan.length).toBeGreaterThan(0)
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
    s.pemain.pos = { x: -0.2, z: 2.95 }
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
