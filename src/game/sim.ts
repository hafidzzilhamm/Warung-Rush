import { BINTANG, DURASI, MEJA_AWAL, MENU, PELANGGAN, PEMAIN, type MenuId, type MenuItem } from '../config'
import { createRng, type Rng } from '../lib/rng'
import { buatPeta, cariJalan, tabrakan, type Peta } from './navigasi'
import { ANTREAN, KURSI, MEJA, PINTU_DUNIA, POSISI_KASIR, RINTANGAN_TETAP, rintanganMeja, STASIUN, Z_MASAK, type Kotak, type Titik2 } from './peta'

/** Logika permainan murni: tidak tahu apa-apa soal React, three.js, atau DOM. */

export const infoMenu = Object.fromEntries(MENU.map((m) => [m.id, m])) as Record<MenuId, MenuItem>

export type StatusPelanggan = 'antre' | 'keMeja' | 'menunggu' | 'makan' | 'pulang'

export interface Pelanggan {
  id: number
  /** Nomor tampang di kumpulan wajah. */
  tampang: number
  status: StatusPelanggan
  pos: Titik2
  arah: number
  jalur: Titik2[]
  jalan: boolean
  pesanan: { menu: MenuId; diantar: boolean }[]
  total: number
  /** 1 = santai, 0 = habis sabar. */
  sabar: number
  kursi: number
  timer: number
  suasana: 'biasa' | 'senang' | 'marah'
}

export interface Kursi {
  id: number
  meja: number
  pos: Titik2
  arah: number
  pelanggan: number | null
  kotor: boolean
}

export interface Tungku {
  menu: MenuId
  status: 'kosong' | 'masak' | 'siap'
  sisa: number
}

export type JenisAksi = 'kasir' | 'masak' | 'ambil' | 'racik' | 'antar' | 'bereskan'

export interface Aksi {
  kunci: string
  jenis: JenisAksi
  /** Indeks stasiun atau meja. */
  target: number
  label: string
  menu?: MenuId
  durasi: number
}

export type Kejadian =
  | { jenis: 'bayar' | 'tip' | 'kembalian'; jumlah: number; pos: Titik2 }
  | { jenis: 'kabur' | 'puas'; pos: Titik2 }
  | { jenis: 'matang'; menu: MenuId; pos: Titik2 }
  | { jenis: 'aksi'; aksi: JenisAksi }

export interface Masukan {
  /** Arah jalan di dunia, panjang 0..1. */
  x: number
  z: number
  /** Tombol aksi sedang ditekan. */
  aksi: boolean
}

export interface Tujuan {
  teks: string
  pos: Titik2 | null
}

export interface Sim {
  rng: Rng
  waktu: number
  peta: Peta
  rintanganPemain: Kotak[]
  jumlahMeja: number
  pemain: { pos: Titik2; arah: number; laju: number; nampan: MenuId[] }
  pelanggan: Pelanggan[]
  kursi: Kursi[]
  tungku: Tungku[]
  uang: number
  pendapatan: number
  bintang: number
  terlayani: number
  jedaDatang: number
  idBerikut: number
  aksi: Aksi | null
  proses: number
  /** Satu tekan satu aksi: tombol harus dilepas dulu sebelum aksi berikutnya. */
  harusLepas: boolean
  tujuan: Tujuan
  /** Naik tiap ada perubahan yang perlu digambar ulang oleh UI. */
  versi: number
  kejadian: Kejadian[]
}

export const JUMLAH_TAMPANG = 14

export function buatSim(seed: number): Sim {
  const jumlahMeja = MEJA_AWAL
  const meja = MEJA.slice(0, jumlahMeja)
  const rintangan = [...RINTANGAN_TETAP, ...meja.map((_, i) => rintanganMeja(i))]
  const kursi = meja.flatMap((m, i) => KURSI.map((k, j): Kursi => ({ id: i * 2 + j, meja: i, pos: { x: m.x + k.dx, z: m.z }, arah: k.arah, pelanggan: null, kotor: false })))
  const sim: Sim = {
    rng: createRng(seed),
    waktu: 0,
    peta: buatPeta(rintangan),
    rintanganPemain: [...rintangan, ...kursi.map((k) => ({ x0: k.pos.x - 0.1, x1: k.pos.x + 0.1, z0: k.pos.z - 0.1, z1: k.pos.z + 0.1, tinggi: 0.4 }))],
    jumlahMeja,
    pemain: { pos: { x: 2.2, z: 1.2 }, arah: Math.PI, laju: 0, nampan: [] },
    pelanggan: [],
    kursi,
    tungku: STASIUN.filter((s) => infoMenu[s.menu].cara === 'masak').map((s) => ({ menu: s.menu, status: 'kosong', sisa: 0 })),
    uang: 0,
    pendapatan: 0,
    bintang: BINTANG.awal,
    terlayani: 0,
    jedaDatang: 1.5,
    idBerikut: 1,
    aksi: null,
    proses: 0,
    harusLepas: false,
    tujuan: { teks: '', pos: null },
    versi: 0,
    kejadian: [],
  }
  sim.tujuan = cariTujuan(sim)
  return sim
}

const jarak = (a: Titik2, b: Titik2) => Math.hypot(a.x - b.x, a.z - b.z)
const antrean = (s: Sim) => s.pelanggan.filter((p) => p.status === 'antre')
const kursiKosong = (s: Sim) => s.kursi.find((k) => k.pelanggan === null && !k.kotor)
const pelangganKursi = (s: Sim, k: Kursi) => (k.pelanggan === null ? undefined : s.pelanggan.find((p) => p.id === k.pelanggan))
const posStasiun = (menu: MenuId): Titik2 => ({ x: STASIUN.find((s) => s.menu === menu)!.x, z: Z_MASAK })

function putarKe(arah: number, tuju: number, maks: number) {
  let d = (tuju - arah) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return arah + Math.max(-maks, Math.min(maks, d))
}

function datang(s: Sim) {
  const dipakai = new Set(s.pelanggan.map((p) => p.tampang))
  const bebas = Array.from({ length: JUMLAH_TAMPANG }, (_, i) => i).filter((i) => !dipakai.has(i))
  const n = s.rng.int(1, PELANGGAN.itemMaks)
  const sisa = MENU.map((m) => m.id)
  const pesanan = Array.from({ length: n }, () => ({ menu: sisa.splice(s.rng.int(0, sisa.length - 1), 1)[0]!, diantar: false }))
  const pos = { ...s.rng.pick(PINTU_DUNIA) }
  s.pelanggan.push({
    id: s.idBerikut++,
    tampang: s.rng.pick(bebas),
    status: 'antre',
    pos,
    arah: 0,
    jalur: cariJalan(s.peta, pos, ANTREAN[antrean(s).length]!),
    jalan: true,
    pesanan,
    total: pesanan.reduce((a, b) => a + infoMenu[b.menu].harga, 0),
    sabar: 1,
    kursi: -1,
    timer: 0,
    suasana: 'biasa',
  })
  s.versi++
}

function pulang(s: Sim, p: Pelanggan, suasana: 'senang' | 'marah') {
  p.status = 'pulang'
  p.suasana = suasana
  // Jeda sebentar buat lompat senang atau menghentak kaki.
  p.timer = suasana === 'marah' ? 1.1 : 0.9
  p.jalur = cariJalan(s.peta, p.pos, s.rng.pick(PINTU_DUNIA))
  p.jalan = false
  s.versi++
}

const ubahBintang = (s: Sim, d: number) => {
  s.bintang = Math.max(BINTANG.min, Math.min(BINTANG.maks, s.bintang + d))
}

function kabur(s: Sim, p: Pelanggan) {
  if (p.status === 'menunggu') {
    // Sudah bayar tapi tidak jadi makan: uangnya dikembalikan.
    s.uang -= p.total
    s.pendapatan -= p.total
    s.kejadian.push({ jenis: 'kembalian', jumlah: p.total, pos: { ...p.pos } })
    const k = s.kursi[p.kursi]!
    k.pelanggan = null
    k.kotor = p.pesanan.some((i) => i.diantar)
  }
  ubahBintang(s, BINTANG.kabur)
  s.kejadian.push({ jenis: 'kabur', pos: { ...p.pos } })
  pulang(s, p, 'marah')
}

function majukanPelanggan(s: Sim, p: Pelanggan, dt: number) {
  if (p.status === 'pulang' && p.timer > 0) {
    p.timer -= dt
    return
  }
  let sisa = PELANGGAN.kecepatan * dt * (p.suasana === 'marah' ? 1.35 : 1)
  p.jalan = p.jalur.length > 0
  while (sisa > 0 && p.jalur.length) {
    const t = p.jalur[0]!
    const d = jarak(p.pos, t)
    if (d > 0.01) p.arah = putarKe(p.arah, Math.atan2(t.x - p.pos.x, t.z - p.pos.z), dt * 9)
    if (d <= sisa) {
      p.pos.x = t.x
      p.pos.z = t.z
      sisa -= d
      p.jalur.shift()
    } else {
      p.pos.x += ((t.x - p.pos.x) / d) * sisa
      p.pos.z += ((t.z - p.pos.z) / d) * sisa
      sisa = 0
    }
  }
  if (p.jalur.length) return

  switch (p.status) {
    case 'antre':
      p.arah = putarKe(p.arah, 0, dt * 8)
      p.sabar -= dt / PELANGGAN.sabarAntre
      if (p.sabar <= 0) kabur(s, p)
      break
    case 'keMeja':
      p.status = 'menunggu'
      p.sabar = 1
      p.arah = s.kursi[p.kursi]!.arah
      s.versi++
      break
    case 'menunggu':
      p.sabar -= dt / PELANGGAN.sabarMakanan
      if (p.sabar <= 0) kabur(s, p)
      break
    case 'makan': {
      p.timer -= dt
      if (p.timer > 0) break
      const k = s.kursi[p.kursi]!
      k.pelanggan = null
      k.kotor = true
      s.terlayani++
      if (p.sabar > PELANGGAN.batasTip) {
        const tip = Math.max(1000, Math.round((p.total * PELANGGAN.persenTip * p.sabar) / 500) * 500)
        s.uang += tip
        s.pendapatan += tip
        s.kejadian.push({ jenis: 'tip', jumlah: tip, pos: { ...p.pos } })
      }
      s.kejadian.push({ jenis: 'puas', pos: { ...p.pos } })
      pulang(s, p, 'senang')
      break
    }
    case 'pulang':
      break
  }
}

/** Semua yang bisa dilakukan dari tempat pemain berdiri, yang terdekat menang. */
function cariAksi(s: Sim): Aksi | null {
  const { pos, nampan } = s.pemain
  const penuh = nampan.length >= PEMAIN.muatNampan
  let terbaik: Aksi | null = null
  let dekat = PEMAIN.jangkauan
  const coba = (titik: Titik2, buat: () => Aksi | null, jangkau = PEMAIN.jangkauan) => {
    const d = jarak(pos, titik)
    if (d >= dekat || d >= jangkau) return
    const a = buat()
    if (!a) return
    dekat = d
    terbaik = a
  }

  coba(POSISI_KASIR, () => {
    const depan = antrean(s)[0]
    if (!depan || depan.jalur.length || !kursiKosong(s)) return null
    return { kunci: `kasir${depan.id}`, jenis: 'kasir', target: depan.id, label: 'Terima pesanan', durasi: DURASI.terimaPesanan }
  })

  STASIUN.forEach((st, i) => {
    coba({ x: st.x, z: Z_MASAK }, () => {
      const m = infoMenu[st.menu]
      if (m.cara === 'racik') return penuh ? null : { kunci: `racik${i}`, jenis: 'racik', target: i, label: `Ambil ${m.nama}`, menu: m.id, durasi: m.durasi }
      const t = s.tungku.find((x) => x.menu === m.id)!
      if (t.status === 'kosong') return { kunci: `masak${i}`, jenis: 'masak', target: i, label: `Masak ${m.nama}`, menu: m.id, durasi: DURASI.taruhWajan }
      if (t.status === 'siap' && !penuh) return { kunci: `ambil${i}`, jenis: 'ambil', target: i, label: `Ambil ${m.nama}`, menu: m.id, durasi: DURASI.ambilMasakan }
      return null
    }, PEMAIN.jangkauanStasiun)
  })

  for (let i = 0; i < s.jumlahMeja; i++) {
    // Meja bisa dijangkau dari sisi mana saja, jadi jaraknya dikurangi setengah lebar meja.
    const m = MEJA[i]!
    const dx = Math.max(0, Math.abs(pos.x - m.x) - 0.45)
    const dz = Math.max(0, Math.abs(pos.z - m.z) - 0.35)
    coba({ x: pos.x + dx, z: pos.z + dz }, () => {
      if (cocok(s, i).length) return { kunci: `antar${i}`, jenis: 'antar', target: i, label: `Sajikan ke Meja ${i + 1}`, durasi: DURASI.antar }
      if (s.kursi.some((k) => k.meja === i && k.kotor)) return { kunci: `beres${i}`, jenis: 'bereskan', target: i, label: `Bereskan Meja ${i + 1}`, durasi: DURASI.bereskan }
      return null
    })
  }
  return terbaik
}

/** Pasangan isi nampan dengan pesanan yang belum datang di satu meja. */
function cocok(s: Sim, meja: number) {
  const sisa = [...s.pemain.nampan]
  const hasil: { p: Pelanggan; item: number; menu: MenuId }[] = []
  for (const k of s.kursi) {
    if (k.meja !== meja) continue
    const p = pelangganKursi(s, k)
    if (p?.status !== 'menunggu') continue
    p.pesanan.forEach((o, item) => {
      const n = o.diantar ? -1 : sisa.indexOf(o.menu)
      if (n < 0) return
      sisa.splice(n, 1)
      hasil.push({ p, item, menu: o.menu })
    })
  }
  return hasil
}

function kerjakan(s: Sim, a: Aksi) {
  const { nampan } = s.pemain
  switch (a.jenis) {
    case 'kasir': {
      const p = antrean(s)[0]
      const k = kursiKosong(s)
      if (!p || !k) return
      p.status = 'keMeja'
      p.sabar = 1
      p.kursi = k.id
      k.pelanggan = p.id
      p.jalur = cariJalan(s.peta, p.pos, k.pos)
      s.uang += p.total
      s.pendapatan += p.total
      s.kejadian.push({ jenis: 'bayar', jumlah: p.total, pos: { x: POSISI_KASIR.x, z: POSISI_KASIR.z - 0.7 } })
      break
    }
    case 'masak': {
      const t = s.tungku.find((x) => x.menu === a.menu)!
      t.status = 'masak'
      t.sisa = infoMenu[t.menu].durasi
      break
    }
    case 'ambil':
      s.tungku.find((x) => x.menu === a.menu)!.status = 'kosong'
      nampan.push(a.menu!)
      break
    case 'racik':
      nampan.push(a.menu!)
      break
    case 'antar':
      for (const c of cocok(s, a.target)) {
        c.p.pesanan[c.item]!.diantar = true
        nampan.splice(nampan.indexOf(c.menu), 1)
        if (c.p.pesanan.every((o) => o.diantar)) {
          c.p.status = 'makan'
          c.p.suasana = 'senang'
          c.p.timer = DURASI.makan
          ubahBintang(s, c.p.sabar > PELANGGAN.batasTip ? BINTANG.puas : BINTANG.lama)
        }
      }
      break
    case 'bereskan':
      for (const k of s.kursi) if (k.meja === a.target) k.kotor = false
      break
  }
  s.kejadian.push({ jenis: 'aksi', aksi: a.jenis })
  s.versi++
}

export function kosongkanNampan(s: Sim) {
  if (!s.pemain.nampan.length) return
  s.pemain.nampan.length = 0
  s.versi++
}

/** Petunjuk langkah berikutnya, dipakai teks di layar dan panah di dunia. */
export function cariTujuan(s: Sim): Tujuan {
  const { nampan } = s.pemain
  const menunggu = s.pelanggan.filter((p) => p.status === 'menunggu').sort((a, b) => a.sabar - b.sabar)
  const depan = antrean(s)[0]
  const keKasir = depan && !depan.jalur.length && kursiKosong(s)

  // Kasir didahulukan kalau yang antre mulai gelisah.
  if (keKasir && !nampan.length && (depan.sabar < 0.5 || !menunggu.length)) return { teks: 'Ada pembeli, terima pesanannya di kasir', pos: POSISI_KASIR }

  const punya = [...nampan]
  let ditunggu: Tujuan | null = null
  for (const p of menunggu) {
    for (const o of p.pesanan) {
      if (o.diantar) continue
      const n = punya.indexOf(o.menu)
      if (n >= 0) {
        punya.splice(n, 1)
        continue
      }
      if (nampan.length >= PEMAIN.muatNampan) continue
      const m = infoMenu[o.menu]
      const pos = posStasiun(o.menu)
      const t = s.tungku.find((x) => x.menu === o.menu)
      if (!t) return { teks: `Ambil ${m.nama} di dapur`, pos }
      if (t.status === 'siap') return { teks: `${m.nama} matang, ambil!`, pos }
      if (t.status === 'kosong') return { teks: `Masak ${m.nama} di dapur`, pos }
      ditunggu ??= { teks: `Tunggu ${m.nama} matang`, pos }
    }
  }
  for (let i = 0; i < s.jumlahMeja; i++) if (cocok(s, i).length) return { teks: `Antar makanan ke Meja ${i + 1}`, pos: MEJA[i]! }
  if (nampan.length >= PEMAIN.muatNampan && menunggu.length) return { teks: 'Nampan penuh, kosongkan dulu', pos: null }
  if (keKasir) return { teks: 'Ada pembeli, terima pesanannya di kasir', pos: POSISI_KASIR }
  const kotor = s.kursi.find((k) => k.kotor)
  if (kotor) return { teks: `Bereskan Meja ${kotor.meja + 1}`, pos: MEJA[kotor.meja]! }
  return ditunggu ?? { teks: 'Tunggu pembeli datang', pos: null }
}

export function langkah(s: Sim, dt: number, masukan: Masukan) {
  s.waktu += dt

  // Pemain
  const { pemain } = s
  const kuat = Math.min(1, Math.hypot(masukan.x, masukan.z))
  if (kuat > 0.08) {
    const v = PEMAIN.kecepatan * kuat
    const n = Math.hypot(masukan.x, masukan.z)
    pemain.pos.x += (masukan.x / n) * v * dt
    pemain.pos.z += (masukan.z / n) * v * dt
    pemain.arah = putarKe(pemain.arah, Math.atan2(masukan.x, masukan.z), dt * 11)
    pemain.laju = v
    tabrakan(s.rintanganPemain, pemain.pos, PEMAIN.badan)
  } else pemain.laju = 0

  // Pembeli baru
  s.jedaDatang -= dt
  if (s.jedaDatang <= 0) {
    if (antrean(s).length < PELANGGAN.maksAntre) datang(s)
    const t = (s.bintang - 1) / 4
    const { bintang1, bintang5 } = PELANGGAN.jedaDatang
    s.jedaDatang = (bintang1 + (bintang5 - bintang1) * t) * s.rng.range(0.75, 1.25)
  }

  for (const p of s.pelanggan) majukanPelanggan(s, p, dt)
  const sebelum = s.pelanggan.length
  s.pelanggan = s.pelanggan.filter((p) => p.status !== 'pulang' || p.timer > 0 || p.jalur.length > 0)
  if (s.pelanggan.length !== sebelum) s.versi++

  // Antrean maju kalau ada yang keluar dari barisan.
  antrean(s).forEach((p, i) => {
    const t = ANTREAN[i]!
    const akhir = p.jalur[p.jalur.length - 1] ?? p.pos
    if (jarak(akhir, t) > 0.05) p.jalur = cariJalan(s.peta, p.pos, t)
  })

  for (const t of s.tungku) {
    if (t.status !== 'masak') continue
    t.sisa -= dt
    if (t.sisa <= 0) {
      t.status = 'siap'
      s.kejadian.push({ jenis: 'matang', menu: t.menu, pos: posStasiun(t.menu) })
      s.versi++
    }
  }

  // Aksi: sekali tekan jalan sampai selesai. Geser menjauh berarti batal.
  if (!masukan.aksi) s.harusLepas = false
  const a = cariAksi(s)
  if (a?.kunci !== s.aksi?.kunci) {
    s.aksi = a
    s.proses = 0
    s.versi++
  }
  if (s.aksi && ((masukan.aksi && !s.harusLepas) || s.proses > 0)) {
    s.proses += dt / s.aksi.durasi
    if (s.proses >= 1) {
      const selesai = s.aksi
      s.proses = 0
      s.harusLepas = masukan.aksi
      s.aksi = null
      kerjakan(s, selesai)
      s.aksi = cariAksi(s)
    }
  }

  const tujuan = cariTujuan(s)
  if (tujuan.teks !== s.tujuan.teks) s.versi++
  s.tujuan = tujuan
}
