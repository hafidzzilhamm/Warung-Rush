import { describe, expect, it } from 'vitest'
import { BINTANG, HADIAH_TARGET, HARI, KEJUTAN, LANGGANAN, LOKASI, MENU, PELANGGAN, SUASANA, UPGRADE, type KejutanId, type LokasiId, type SuasanaId } from '../config'
import { rapikanSetelan, SETELAN_BAWAAN } from '../store/setelan'
import { rapikan, SIMPANAN_BARU } from '../store/simpan'
import { cariJalan } from './navigasi'
import { bisaDitinggal, buatTarget, setoranCabang, suasanaHari, warungBelumMentok } from './hari'
import { ANTREAN, KASIR, MEJA, mejaLuar, pintuDunia, POSISI_GAS, POSISI_KASIR, POSISI_SEKRING, RINTANGAN_RUKO, rintanganPajangan, rintanganTetap, STASIUN, Z_KOKI, Z_MASAK } from './peta'
import { buatSim, duluan, keramaian, kosongkanNampan, langkah, type Kejadian, type Sim } from './sim'
import { bawaan, berikutnya, hitungStat, syaratRuko, upgradeDi, type Tingkat } from './upgrade'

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

const jumlahUang = (log: Kejadian[]) => log.reduce((a, k) => a + (!('jumlah' in k) ? 0 : k.jenis === 'kembalian' || k.jenis === 'biaya' ? -k.jumlah : k.jumlah), 0)

describe('permainan inti', () => {
  it('bot yang ikut petunjuk bisa melayani pembeli dan untung', () => {
    let dilayani = 0
    let bintang = 0
    let uang = 0
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = buatSim(seed)
      const log = main(s, 300, bot)
      expect(s.fase).toBe('selesai')
      expect(s.catatan.dilayani).toBeGreaterThanOrEqual(3)
      dilayani += s.catatan.dilayani
      expect(s.uang).toBeGreaterThan(0)
      uang += s.uang / 5
      bintang += s.bintang / 5
      expect(log.some((k) => k.jenis === 'tip')).toBe(true)
    }
    expect(dilayani).toBeGreaterThan(30)
    expect(uang).toBeGreaterThan(100_000)
    expect(bintang).toBeGreaterThan(BINTANG.awal)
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
    expect(s.uang).toBe(50_000 + jumlahUang(log))
    const { jualan, tip, ojek, bonus, kembalian, biaya } = s.catatan
    expect(jualan + tip + ojek + bonus - kembalian - biaya).toBe(jumlahUang(log))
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
    s.pemain.pos = { x: STASIUN.find((q) => q.menu === 'gorengan')!.x, z: Z_MASAK }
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
        const s = buatSim(seed, { hari, bintang: 4, suasana: 'biasa', tenang: true, upgrade: { ...SEMUA, ...upgrade } })
        main(s, 400, () => diam)
        n += s.catatan.dilayani + s.catatan.kabur
      }
      return n
    }
    const [awal, lama] = [datang(1, { promosi: 0 }), datang(30, { promosi: 0 })]
    expect(Math.abs(awal - lama)).toBeLessThan(awal * 0.15)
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
      const s = buatSim(seed, { hari: 6, bintang: 4, suasana: 'biasa', tenang: true, upgrade: SEMUA })
      s.pemain.pos = { x: -9, z: -7 }
      const log = main(s, 400, () => diam)
      expect(s.fase).toBe('selesai')
      expect(s.catatan.dilayani).toBeGreaterThan(15)
      expect(log.filter((k) => k.jenis === 'kabur').length).toBeLessThanOrEqual(1)
      expect(s.kursi.every((k) => !k.kotor || s.fase === 'selesai')).toBe(true)
    }
  })

  it('karyawan melayani yang buru-buru dulu, lalu yang datang duluan', () => {
    const orang = (id: number, sifat: 'biasa' | 'buruBuru') => ({ id, sifat })
    expect([orang(4, 'biasa'), orang(7, 'buruBuru'), orang(2, 'biasa'), orang(5, 'buruBuru')].sort(duluan).map((o) => o.id)).toEqual([5, 7, 2, 4])

    // Tiga orang pesan kopi. Yang ketiga buru-buru, yang pertama paling sabar.
    const s = buatSim(1, { tenang: true, upgrade: { pelayan: 1, meja: 1 } })
    const duduk = (id: number, sifat: 'biasa' | 'buruBuru', kursi: number, sabar: number) => {
      const k = s.kursi[kursi]!
      k.pelanggan = id
      s.pelanggan.push({ id, sifat, tampang: 0, pos: { ...k.pos }, arah: k.arah, jalur: [], jalan: false, status: 'menunggu', pesanan: [{ menu: 'kopi', diantar: false }], total: 12_000, sabar, kursi, timer: 0, suasana: 'biasa' })
    }
    s.jedaDatang = Infinity
    duduk(101, 'biasa', 4, 1)
    duduk(102, 'biasa', 2, 0.8)
    duduk(103, 'buruBuru', 0, 1)
    const urutan: number[] = []
    for (let i = 0; i < 60 / DT && urutan.length < 3; i++) {
      for (const p of s.pelanggan) p.sabar = Math.max(p.sabar, 0.5)
      langkah(s, DT, diam)
      for (const k of s.kejadian.splice(0)) if (k.jenis === 'saji') urutan.push(k.pelanggan)
    }
    expect(urutan).toEqual([103, 101, 102])
  })

  it('kasir memanggil yang buru-buru walau antrenya di belakang', () => {
    const s = buatSim(1, { tenang: true, upgrade: { kasir: 1, meja: 4 } })
    while (s.pelanggan.filter((p) => p.status === 'antre' && !p.jalur.length).length < 3 && s.waktu < 60) {
      langkah(s, DT, diam)
      s.karyawan[0]!.proses = 0
      s.bintang = 5
    }
    const antre = s.pelanggan.filter((p) => p.status === 'antre')
    expect(antre.length).toBeGreaterThanOrEqual(3)
    antre[2]!.sifat = 'buruBuru'
    while (antre.every((p) => p.status === 'antre')) langkah(s, DT, diam)
    expect(antre[2]!.status).toBe('keMeja')
  })

  it('pelayan sendirian membantu pemain, tidak mengganggu', () => {
    const dilayani = (pelayan: number) =>
      [11, 12, 13].reduce((a, seed) => {
        const s = buatSim(seed, { bintang: 4, upgrade: { promosi: 2, pelayan } })
        main(s, 400, bot)
        return a + s.catatan.dilayani
      }, 0)
    expect(dilayani(1)).toBeGreaterThan(dilayani(0))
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
      const di = u.lokasi ?? 'tenda'
      for (const langkahnya of u.tingkat) {
        const lama = JSON.stringify(hitungStat(t, di))
        expect(berikutnya(u.id, t, di)).toEqual(langkahnya)
        t = { [u.id]: (t[u.id] ?? 0) + 1 }
        expect(JSON.stringify(hitungStat(t, di))).not.toBe(lama)
      }
      expect(berikutnya(u.id, t, di)).toBeNull()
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
    // Pilihan lama yang sudah tidak ada: "Otomatis" balik ke bawaan, dan pilihan FPS dibuang karena sekarang semua 60.
    expect(rapikanSetelan({ grafis: 'otomatis', laju: 'hemat' })).toEqual(SETELAN_BAWAAN)
    expect(rapikanSetelan({ grafis: 'rendah', laju: 'maks' })).toEqual({ ...SETELAN_BAWAAN, grafis: 'rendah' })
    expect(rapikanSetelan({ suara: false, musik: false, tahuCara: true })).toEqual({ ...SETELAN_BAWAAN, suara: false, musik: false, tahuCara: true })
    // Uang minus itu sah: sudah dibelanjakan di tengah hari, lalu ada yang minta uangnya balik.
    expect(rapikan({ uang: -9000 }).uang).toBe(-9000)
    const lama = { hari: 4, uang: 5000, bintang: 4, upgrade: { pelayan: 1 }, belanja: 0, riwayat: [{ hari: 3, jualan: 1, tip: 1, kembalian: 0, penghasilan: 2, belanja: 0, dilayani: 1, kabur: 0, bintang: 4 }] }
    expect(rapikan(lama)).toMatchObject({ lokasi: 'tenda', cabang: {}, upgrade: { pelayan: 1 }, riwayat: [{ ojek: 0, bonus: 0, setoran: 0, suasana: 'tanggalTua', target: [] }] })
    expect(rapikan({ lokasi: 'bulan', cabang: { pantai: { koki: 9 }, mars: {} } })).toMatchObject({ lokasi: 'tenda', cabang: { pantai: { koki: 3 } } })
    expect(rapikan({ lokasi: 'pantai' }).cabang).toEqual({ tenda: {} })
    expect(rapikan({ upgrade: { pelayan: 99 } }).upgrade).toEqual({ pelayan: 3 })
    expect(rapikan(JSON.parse(JSON.stringify(SIMPANAN_BARU)))).toEqual(SIMPANAN_BARU)
  })
})

describe('hari yang berbeda-beda', () => {
  it('tiap enam hari semua suasana muncul sekali, dan hasilnya tetap', () => {
    for (let awal = 1; awal < 60; awal += 6) {
      const enam = Array.from({ length: 6 }, (_, i) => suasanaHari(awal + i))
      expect(new Set(enam).size).toBe(6)
      expect(enam[5]).toBe('festival')
      expect(enam).toEqual(Array.from({ length: 6 }, (_, i) => suasanaHari(awal + i)))
    }
    expect(suasanaHari(1)).toBe('biasa')
  })

  const pesanan = (suasana: SuasanaId, lokasi: 'tenda' | 'pantai' = 'tenda') => {
    const n: Record<string, number> = {}
    for (let seed = 1; seed < 9; seed++) {
      const s = buatSim(seed, { suasana, lokasi, tenang: true, bintang: 5, upgrade: SEMUA })
      const sudah = new Set<number>()
      while (s.fase === 'buka') {
        langkah(s, DT * 2, diam)
        for (const p of s.pelanggan) if (!sudah.has(p.id)) for (const o of (sudah.add(p.id), p.pesanan)) n[o.menu] = (n[o.menu] ?? 0) + 1
      }
    }
    return n as Record<'bakso' | 'esTeh' | 'esJeruk' | 'kopi', number>
  }
  it('hujan bikin bakso dan kopi laris, pantai bikin es laris', () => {
    const [cerah, hujan, pantai] = [pesanan('biasa'), pesanan('hujan'), pesanan('biasa', 'pantai')]
    expect(hujan.bakso + hujan.kopi).toBeGreaterThan((hujan.esTeh + hujan.esJeruk) * 3)
    expect(cerah.bakso + cerah.kopi).toBeLessThan((cerah.esTeh + cerah.esJeruk) * 1.5)
    expect(pantai.esTeh + pantai.esJeruk).toBeGreaterThan(cerah.esTeh + cerah.esJeruk)
  })

  it('waktu hujan meja luar kosong, kecuali sudah jadi ruko', () => {
    for (const ruko of [0, 1]) {
      const s = buatSim(3, { suasana: 'hujan', tenang: true, bintang: 5, upgrade: { ...SEMUA, ruko } })
      let luar = 0
      while (s.fase === 'buka') {
        langkah(s, DT, diam)
        luar += s.kursi.filter((k) => mejaLuar(k.meja) && k.pelanggan !== null).length
      }
      if (ruko) expect(luar).toBeGreaterThan(0)
      else expect(luar).toBe(0)
    }
  })

  it('nobar datang rombongan, dan hari 1 cuma ada pembeli biasa', () => {
    const s = buatSim(2, { suasana: 'nobar', tenang: true })
    while (!s.pelanggan.length) langkah(s, DT, diam)
    expect(s.pelanggan.length).toBeGreaterThan(1)
    expect(s.pelanggan.every((p) => p.sifat === 'biasa')).toBe(true)
  })

  it('langganan selalu pesan yang sama dan paling banyak sekali sehari', () => {
    let ketemu = 0
    for (let seed = 1; seed < 12; seed++) {
      const s = buatSim(seed, { hari: 9, suasana: 'biasa', tenang: true, bintang: 5, upgrade: SEMUA })
      const id = new Map<number, string>()
      while (s.fase === 'buka') {
        langkah(s, DT * 2, diam)
        for (const p of s.pelanggan.filter((x) => x.sifat === 'langganan')) {
          id.set(p.id, p.nama!)
          expect(p.pesanan.map((o) => o.menu)).toEqual(LANGGANAN.find((l) => l.nama === p.nama)!.pesanan)
        }
      }
      expect(new Set(id.values()).size).toBe(id.size)
      ketemu += id.size
    }
    expect(ketemu).toBeGreaterThan(5)
  })
})

describe('target, kejadian dadakan, dan ojek', () => {
  it('target selalu tiga, bisa dikerjakan, dan hadiahnya masuk ke uang', () => {
    let beres = 0
    let semua = 0
    for (let hari = 1; hari <= 12; hari++) {
      const s = buatSim(hari, { hari, uang: 0, bintang: 3.5 })
      expect(s.target).toHaveLength(3)
      expect(new Set(s.target.map((t) => t.jenis)).size).toBe(3)
      const log = main(s, 400, bot)
      expect(s.catatan.bonus).toBe(s.target.filter((t) => t.beres).reduce((a, t) => a + t.hadiah, 0))
      expect(s.uang).toBe(jumlahUang(log))
      beres += s.target.filter((t) => t.beres).length
      semua += 3
    }
    // Tidak mustahil, tapi juga tidak otomatis dapat.
    expect(beres / semua).toBeGreaterThan(0.35)
    expect(beres / semua).toBeLessThan(0.95)
  })

  it('hadiah ketiga target selalu Rp90-160 ribu sehari, paling besar waktu festival', () => {
    const jumlah = (hari: number, t: Tingkat, bintang: number, suasana: SuasanaId, lokasi: LokasiId) => {
      const target = buatTarget(hari, hitungStat(t, lokasi), bintang, suasana, lokasi)
      for (const x of target) expect(x.hadiah).toBeGreaterThanOrEqual(20_000)
      return target.reduce((a, x) => a + x.hadiah, 0)
    }
    for (let hari = 1; hari <= 60; hari++)
      for (const t of [{}, { pelayan: 1, promosi: 2, ojek: 1 }, SEMUA])
        for (const suasana of Object.keys(SUASANA) as SuasanaId[])
          for (const lokasi of Object.keys(LOKASI) as LokasiId[]) {
            const n = jumlah(hari, t, 1 + (hari % 5), suasana, lokasi)
            expect(n).toBeGreaterThanOrEqual(HADIAH_TARGET.min)
            expect(n).toBeLessThanOrEqual(HADIAH_TARGET.maks)
          }
    expect(jumlah(1, {}, 3, 'biasa', 'tenda')).toBe(HADIAH_TARGET.min)
    expect(jumlah(6, SEMUA, 5, 'festival', 'tenda')).toBe(HADIAH_TARGET.maks)
  })

  it('waktu hujan tidak ada ojek dan tidak ada target ojek', () => {
    for (let hari = 1; hari <= 40; hari++) expect(buatTarget(hari, hitungStat(SEMUA), 5, 'hujan', 'tenda').some((t) => t.jenis === 'ojek')).toBe(false)
    const s = buatSim(3, { suasana: 'hujan', hari: 9, bintang: 5, upgrade: SEMUA })
    const log = main(s, 400, () => diam)
    expect(log.some((k) => k.jenis === 'ojekDatang')).toBe(false)
  })

  const kejutan = (jenis: KejutanId, seed = 4) => {
    const s = buatSim(seed, { hari: 3, uang: 50_000, suasana: 'biasa' })
    s.jadwalKejutan = [{ waktu: 20, jenis }]
    return s
  }
  it('pemain bisa membereskan semua jenis kejadian dengan mengikuti petunjuk', () => {
    for (const jenis of ['gas', 'listrik', 'kucing', 'pengamen'] as const) {
      const s = kejutan(jenis)
      const log = main(s, 400, bot)
      expect(log.some((k) => k.jenis === 'kejutan' && k.kejutan === jenis && k.beres), jenis).toBe(true)
      expect(s.fase).toBe('selesai')
    }
  })

  it('kalau dibiarkan: gas mati sementara, kucing nyolong, lalu semuanya normal lagi', () => {
    const gas = kejutan('gas')
    main(gas, 21, () => diam)
    gas.tungku[0]!.masak = true
    gas.tungku[0]!.sisa = 1
    main(gas, 5, () => diam)
    expect(gas.tungku[0]!.siap).toBe(0)
    main(gas, KEJUTAN.gas, () => diam)
    expect(gas.tungku[0]!.siap).toBe(1)
    expect(gas.kejutan).toBeNull()
    const kucing = kejutan('kucing')
    main(kucing, 70, () => diam)
    expect(kucing.catatan.biaya).toBe(KEJUTAN.rugiKucing)
    expect(kucing.kejutan).toBeNull()
  })

  it('ojek online dilayani pemain, dan batal kalau kelamaan', () => {
    let beres = 0
    for (let seed = 1; seed < 9; seed++) {
      const s = buatSim(seed, { hari: 2, suasana: 'biasa', upgrade: { ojek: 2, pelayan: 1, kasir: 1, koki: 1 } })
      s.jadwalKejutan = []
      main(s, 400, bot)
      beres += s.catatan.ojekBeres
    }
    expect(beres).toBeGreaterThanOrEqual(5)
    const s = buatSim(1, { hari: 2, suasana: 'biasa', upgrade: { ojek: 1 } })
    const log = main(s, 400, () => diam)
    expect(log.some((k) => k.jenis === 'ojekBatal')).toBe(true)
    expect(s.catatan.ojek).toBe(0)
  })
})

describe('cabang', () => {
  it('stasiun: pembeli menumpuk setelah kereta berhenti', () => {
    let habisKereta = 0
    let sela = 0
    for (let seed = 1; seed < 15; seed++) {
      const s = buatSim(seed, { lokasi: 'stasiun', suasana: 'biasa', tenang: true, bintang: 5, upgrade: { ...SEMUA, promosi: 1 } })
      let id = 1
      while (s.fase === 'buka') {
        langkah(s, DT, diam)
        // Jendela sepuluh detik setelah kereta, dibanding sepuluh detik lain di putaran yang sama.
        for (; id < s.idBerikut; id++) {
          const t = (s.waktu + 25) % 35
          if (t >= 5 && t < 15) habisKereta++
          else if (t >= 20 && t < 30) sela++
        }
      }
    }
    expect(habisKereta).toBeGreaterThan(sela * 1.8)
  })

  it('di ruko semua kursi tetap bisa didatangi walau pajangannya lengkap', () => {
    const s = buatSim(1, { upgrade: SEMUA, pajangan: rintanganPajangan(['tanaman', 'akuarium'], true) })
    expect(s.kursi.length).toBe(MEJA.length * 2)
    for (const pintu of pintuDunia('tenda'))
      for (const tujuan of [...s.kursi.map((k) => k.pos), ...ANTREAN, POSISI_KASIR, POSISI_GAS, POSISI_SEKRING]) {
        const jalur = cariJalan(s.peta, pintu, tujuan)
        const akhir = jalur.at(-1)!
        expect(Math.hypot(akhir.x - tujuan.x, akhir.z - tujuan.z)).toBeLessThan(0.05)
        // Titik tengah tiap langkahnya tidak menembus etalase atau kulkas.
        let dari = pintu
        for (const ke of jalur) {
          for (let k = 0; k <= 20; k++) {
            const [x, z] = [dari.x + ((ke.x - dari.x) * k) / 20, dari.z + ((ke.z - dari.z) * k) / 20]
            expect(RINTANGAN_RUKO.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1)).toBe(false)
          }
          dari = ke
        }
      }
  })

  it('di semua lokasi pembeli bisa datang, makan, dan pulang tanpa menembus bangunan', () => {
    for (const lokasi of ['tenda', 'pantai', 'stasiun'] as const) {
      const s = buatSim(3, { lokasi, hari: 9, upgrade: SEMUA, bintang: 5 })
      s.jadwalKejutan = []
      const tetap = rintanganTetap(lokasi).filter((k) => k.tinggi > 3)
      let pulang = 0
      let ojek = 0
      for (let i = 0; i < 90 / DT; i++) {
        langkah(s, DT, diam)
        for (const p of s.pelanggan) {
          expect(tetap.some((k) => p.pos.x > k.x0 && p.pos.x < k.x1 && p.pos.z > k.z0 && p.pos.z < k.z1)).toBe(false)
          if (p.status === 'pulang' && p.jalur.length === 1) pulang++
        }
        if (s.ojek?.fase === 'tunggu') ojek++
      }
      expect(s.catatan.dilayani).toBeGreaterThan(5)
      expect(pulang).toBeGreaterThan(0)
      expect(ojek).toBeGreaterThan(0)
    }
  })

  it('pelayan membawa sebanyak nampan pemain dan tidak pernah mengurus pesanan yang sama', () => {
    for (const nampan of [0, 1, 2]) {
      let terbanyak = 0
      for (let seed = 1; seed <= 6; seed++) {
        const s = buatSim(seed, { hari: 9, tenang: true, bintang: 5, upgrade: { ...SEMUA, nampan } })
        for (let i = 0; i < 100 / DT; i++) {
          langkah(s, DT, diam)
          const [a, b] = s.karyawan.filter((k) => k.peran === 'pelayan')
          terbanyak = Math.max(terbanyak, a!.nampan.length, b!.nampan.length)
          expect(a!.klaim.filter((k) => b!.klaim.includes(k))).toEqual([])
          expect(new Set(a!.klaim).size).toBe(a!.klaim.length)
          // Tidak rebutan porsi matang yang sama.
          const [x, y] = [a!.tugas, b!.tugas]
          if (x?.jenis === 'ambil' && y?.jenis === 'ambil' && x.menu === y.menu) {
            const t = s.tungku.find((q) => q.menu === x.menu)
            if (t) expect(t.siap).toBeGreaterThanOrEqual(2)
          }
        }
      }
      expect(terbanyak).toBe(3 + nampan)
    }
  })

  it('hari baru selesai setelah semua meja dibereskan', () => {
    const s = buatSim(1, { tenang: true })
    s.waktu = HARI.durasi
    s.kursi[0]!.kotor = true
    for (let i = 0; i < 20 / DT; i++) langkah(s, DT, diam)
    expect(s.fase).toBe('tutup')
    expect(s.tujuan.teks).toContain('Bereskan Meja 1')
    s.kursi[0]!.kotor = false
    langkah(s, DT, diam)
    expect(s.fase).toBe('selesai')
  })

  it('ruko dan cabang baru cuma terbuka kalau yang lain sudah mentok', () => {
    const tanpaRuko = { ...SEMUA }
    delete tanpaRuko.ruko
    expect(syaratRuko({}).length).toBe(upgradeDi('tenda').length - 1)
    expect(syaratRuko({ ...tanpaRuko, promosi: 4 }).map((u) => u.id)).toEqual(['promosi'])
    expect(syaratRuko(tanpaRuko)).toEqual([])
    const s = { lokasi: 'tenda' as const, cabang: {} }
    expect(warungBelumMentok({ ...s, upgrade: tanpaRuko })[0]!.kurang.map((u) => u.id)).toEqual(['ruko'])
    expect(warungBelumMentok({ ...s, upgrade: SEMUA })).toEqual([])
    // Warung lain yang sudah dibeli juga harus mentok, tapi resep cukup dibeli sekali.
    expect(warungBelumMentok({ ...s, upgrade: SEMUA, cabang: { pantai: {} } }).map((x) => x.lokasi)).toEqual(['pantai'])
    const { bakso, esJeruk, wedangJahe, ...sisanya } = SEMUA
    expect([bakso, esJeruk, wedangJahe].every(Boolean)).toBe(true)
    expect(warungBelumMentok({ ...s, upgrade: SEMUA, cabang: { pantai: sisanya } })).toEqual([])
  })

  it('harga cabang dan ruko sesuai tempatnya, dan tiap cabang punya satu menu khas', () => {
    expect([LOKASI.pantai.harga, LOKASI.stasiun.harga]).toEqual([5_000_000, 6_000_000])
    const ruko = (l: LokasiId) => berikutnya('ruko', {}, l)!.harga
    expect([ruko('tenda'), ruko('pantai'), ruko('stasiun')]).toEqual([2_000_000, 2_500_000, 3_000_000])
    const khas = (l: LokasiId) => hitungStat(SEMUA, l).menu.filter((m) => MENU.find((x) => x.id === m)!.lokasi)
    expect([khas('tenda'), khas('pantai'), khas('stasiun')]).toEqual([['sateAyam'], ['ikanBakar'], ['rotiBakar']])
    // Menu khas tempat lain tidak ada di tokonya.
    expect(upgradeDi('pantai').some((u) => u.id === 'sateAyam')).toBe(false)
    expect(berikutnya('sateAyam', {}, 'pantai')).toBeNull()
  })

  it('nampan besar dan sandal baru mulai lagi dari nol di cabang lain, resep ikut', () => {
    expect(bawaan(SEMUA)).toEqual({ bakso: 1, esJeruk: 1, wedangJahe: 1 })
  })

  it('koki masak di balik konter menghadap pembeli, juga di dapur ruko yang tertutup', () => {
    for (const ruko of [0, 1]) {
      const s = buatSim(4, { hari: 9, tenang: true, bintang: 5, upgrade: { ...SEMUA, ruko } })
      const koki = s.karyawan.find((k) => k.peran === 'koki')!
      let masak = 0
      for (let i = 0; i < 120 / DT; i++) {
        langkah(s, DT, diam)
        expect(koki.pos.z).toBeCloseTo(Z_KOKI, 1)
        if (!koki.tugas || koki.jalur.length || koki.proses < 0.7) continue
        masak++
        expect(Math.cos(koki.arah)).toBeLessThan(-0.9)
      }
      expect(masak).toBeGreaterThan(20)
      expect(s.catatan.dilayani).toBeGreaterThan(10)
    }
  })

  it('koki tingkat 3 selalu menyiapkan 2 porsi tiap masakan', () => {
    const siap = (koki: number) => {
      const s = buatSim(4, { tenang: true, upgrade: { ...SEMUA, koki } })
      s.jedaDatang = Infinity
      main(s, 60, () => diam)
      return s.tungku.map((t) => t.siap)
    }
    expect(siap(2)).toEqual([0, 0, 0, 0])
    expect(siap(3)).toEqual([2, 2, 2, 2])
    // Diambil satu, langsung diisi lagi.
    const s = buatSim(4, { tenang: true, upgrade: SEMUA })
    s.jedaDatang = Infinity
    main(s, 60, () => diam)
    s.tungku[1]!.siap = 1
    main(s, 12, () => diam)
    expect(s.tungku.map((t) => t.siap)).toEqual([2, 2, 2, 2])
  })

  it('di ruko dapurnya tertutup, tapi semua makanan bisa diambil dari loket', () => {
    const s = buatSim(1, { upgrade: SEMUA })
    // Dari loket ke tempat koki tidak ada jalan.
    s.pemain.pos = { x: 6.4, z: 2.9 }
    main(s, 3, () => ({ x: 0, z: 1, aksi: false }))
    expect(s.pemain.pos.z).toBeLessThan(3.5)
    for (const { menu, x } of STASIUN.filter((q) => s.stat.menu.includes(q.menu))) {
      const jalur = cariJalan(s.peta, POSISI_KASIR, { x, z: Z_MASAK })
      expect(Math.hypot(jalur.at(-1)!.x - x, jalur.at(-1)!.z - Z_MASAK), menu).toBeLessThan(0.05)
      s.pemain.pos = { x, z: Z_MASAK }
      const t = s.tungku.find((q) => q.menu === menu)
      if (t) t.siap = 1
      s.kejutan = null
      langkah(s, DT, diam)
      expect(s.aksi?.menu, menu).toBe(menu)
    }
  })

  it('cabang yang ditinggal cuma setor kalau karyawannya lengkap', () => {
    expect(setoranCabang({ pelayan: 1, kasir: 1 })).toBe(0)
    expect(bisaDitinggal({ pelayan: 1, kasir: 1, koki: 1 })).toBe(true)
    const kecil = setoranCabang({ pelayan: 1, kasir: 1, koki: 1 })
    expect(kecil).toBeGreaterThan(40_000)
    expect(setoranCabang(SEMUA)).toBeGreaterThan(kecil * 3)
  })
})
