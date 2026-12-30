import { BINTANG, DURASI, HARI, KARYAWAN, MENU, PELANGGAN, PEMAIN, type MenuId, type MenuItem } from '../config'
import { createRng, type Rng } from '../lib/rng'
import { buatPeta, cariJalan, tabrakan, type Peta } from './navigasi'
import { ANTREAN, KURSI, MEJA, PINTU_DUNIA, POS_KOKI, POS_PELAYAN, POSISI_KASIR, RINTANGAN_TETAP, rintanganMeja, STASIUN, Z_MASAK, type Kotak, type Titik2 } from './peta'

import { hitungStat, type Stat, type Tingkat } from './upgrade'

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

/** Porsi matang yang bisa ditumpuk di samping kompor. */
const MAKS_SIAP = 3
const JARAK_BADAN = 0.45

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
  masak: boolean
  sisa: number
  /** Porsi matang yang sudah dipiringkan di samping kompor. */
  siap: number
}

export type Tugas = { jenis: 'ambil'; menu: MenuId } | { jenis: 'antar'; meja: number } | { jenis: 'beres'; meja: number } | { jenis: 'masak'; menu: MenuId }

export interface Karyawan {
  id: string
  peran: 'pelayan' | 'kasir' | 'koki'
  pos: Titik2
  arah: number
  jalur: Titik2[]
  laju: number
  jalan: boolean
  nampan: MenuId[]
  tugas: Tugas | null
  /** Pesanan yang sedang diurus pelayan ini, supaya tidak dobel. */
  klaim: string[]
  proses: number
  rumah: Titik2
}

export interface Catatan {
  jualan: number
  tip: number
  kembalian: number
  dilayani: number
  kabur: number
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
  /** Makanan pindah dari dapur ke nampan, atau dari nampan ke meja. `siapa`: 'pemain' atau id karyawan. */
  | { jenis: 'ambil'; menu: MenuId; siapa: string; pos: Titik2 }
  | { jenis: 'saji'; menu: MenuId; siapa: string; pelanggan: number; item: number; pos: Titik2 }
  | { jenis: 'aksi'; aksi: JenisAksi }
  | { jenis: 'puncak' | 'tutup' }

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
  hari: number
  stat: Stat
  /** buka: pembeli datang. tutup: habiskan yang masih duduk. selesai: waktunya rekap. */
  fase: 'buka' | 'tutup' | 'selesai'
  waktu: number
  karyawan: Karyawan[]
  catatan: Catatan
  peta: Peta
  rintanganPemain: Kotak[]
  pemain: { pos: Titik2; arah: number; laju: number; nampan: MenuId[] }
  pelanggan: Pelanggan[]
  kursi: Kursi[]
  tungku: Tungku[]
  uang: number
  bintang: number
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

export interface Awal {
  hari?: number
  uang?: number
  bintang?: number
  upgrade?: Tingkat
}

export function buatSim(seed: number, awal: Awal = {}): Sim {
  const stat = hitungStat(awal.upgrade ?? {})
  const orang = (id: string, peran: Karyawan['peran'], rumah: Titik2, laju: number): Karyawan => ({ id, peran, pos: { ...rumah }, arah: peran === 'koki' ? 0 : Math.PI, jalur: [], laju, jalan: false, nampan: [], tugas: null, klaim: [], proses: 0, rumah })
  const karyawan = Array.from({ length: stat.pelayan }, (_, i) => orang(`pelayan${i + 1}`, 'pelayan', POS_PELAYAN[i]!, stat.lajuPelayan))
  if (stat.kasir) karyawan.push(orang('kasir', 'kasir', POSISI_KASIR, 0))
  if (stat.koki) karyawan.push(orang('koki', 'koki', POS_KOKI, stat.lajuKoki))
  const meja = MEJA.slice(0, stat.jumlahMeja)
  const rintangan = [...RINTANGAN_TETAP, ...meja.map((_, i) => rintanganMeja(i))]
  const kursi = meja.flatMap((m, i) => KURSI.map((k, j): Kursi => ({ id: i * 2 + j, meja: i, pos: { x: m.x + k.dx, z: m.z }, arah: k.arah, pelanggan: null, kotor: false })))
  const sim: Sim = {
    rng: createRng(seed),
    hari: awal.hari ?? 1,
    stat,
    fase: 'buka',
    waktu: 0,
    karyawan,
    catatan: { jualan: 0, tip: 0, kembalian: 0, dilayani: 0, kabur: 0 },
    peta: buatPeta(rintangan),
    rintanganPemain: [...rintangan, ...kursi.map((k) => ({ x0: k.pos.x - 0.1, x1: k.pos.x + 0.1, z0: k.pos.z - 0.1, z1: k.pos.z + 0.1, tinggi: 0.4 }))],
    pemain: { pos: { x: 2.2, z: 1.2 }, arah: Math.PI, laju: 0, nampan: [] },
    pelanggan: [],
    kursi,
    tungku: STASIUN.filter((s) => infoMenu[s.menu].cara === 'masak' && stat.menu.includes(s.menu)).map((s) => ({ menu: s.menu, masak: false, sisa: 0, siap: 0 })),
    uang: awal.uang ?? 0,
    bintang: awal.bintang ?? BINTANG.awal,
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
  const sisa = [...s.stat.menu]
  const n = s.rng.int(1, PELANGGAN.itemMaks + (MENU.some((m) => !m.awal && sisa.includes(m.id)) ? 1 : 0))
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

function pulang(s: Sim, p: Pelanggan, suasana: Pelanggan['suasana']) {
  p.status = 'pulang'
  p.suasana = suasana
  // Jeda sebentar buat lompat senang atau menghentak kaki.
  p.timer = suasana === 'marah' ? 1.1 : suasana === 'senang' ? 0.9 : 0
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
    s.catatan.kembalian += p.total
    s.kejadian.push({ jenis: 'kembalian', jumlah: p.total, pos: { ...p.pos } })
    const k = s.kursi[p.kursi]!
    k.pelanggan = null
    k.kotor = p.pesanan.some((i) => i.diantar)
  }
  s.catatan.kabur++
  ubahBintang(s, BINTANG.kabur)
  s.kejadian.push({ jenis: 'kabur', pos: { ...p.pos } })
  pulang(s, p, 'marah')
}

/** Maju di sepanjang jalur. Hasilnya true selama belum sampai. */
function ikutiJalur(p: { pos: Titik2; arah: number; jalur: Titik2[]; jalan: boolean }, laju: number, dt: number) {
  let sisa = laju * dt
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
  return p.jalur.length > 0
}

function majukanPelanggan(s: Sim, p: Pelanggan, dt: number) {
  if (p.status === 'pulang' && p.timer > 0) {
    p.timer -= dt
    return
  }
  if (ikutiJalur(p, PELANGGAN.kecepatan * (p.suasana === 'marah' ? 1.35 : 1), dt)) return

  switch (p.status) {
    case 'antre':
      p.arah = putarKe(p.arah, 0, dt * 8)
      p.sabar -= dt / (PELANGGAN.sabarAntre * s.stat.faktorSabar)
      if (p.sabar <= 0) kabur(s, p)
      break
    case 'keMeja':
      p.status = 'menunggu'
      p.sabar = 1
      p.arah = s.kursi[p.kursi]!.arah
      s.versi++
      break
    case 'menunggu':
      p.sabar -= dt / (PELANGGAN.sabarMakanan * s.stat.faktorSabar)
      if (p.sabar <= 0) kabur(s, p)
      break
    case 'makan': {
      p.timer -= dt
      if (p.timer > 0) break
      const k = s.kursi[p.kursi]!
      k.pelanggan = null
      k.kotor = true
      s.catatan.dilayani++
      if (p.sabar > PELANGGAN.batasTip) {
        const tip = Math.max(1000, Math.round((p.total * PELANGGAN.persenTip * s.stat.faktorTip * p.sabar) / 500) * 500)
        s.uang += tip
        s.catatan.tip += tip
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
  const penuh = nampan.length >= s.stat.muatNampan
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
    if (s.stat.kasir || !depan || depan.jalur.length || !kursiKosong(s)) return null
    return { kunci: `kasir${depan.id}`, jenis: 'kasir', target: depan.id, label: 'Terima pesanan', durasi: DURASI.terimaPesanan }
  })

  STASIUN.forEach((st, i) => {
    if (!s.stat.menu.includes(st.menu)) return
    coba({ x: st.x, z: Z_MASAK }, () => {
      const m = infoMenu[st.menu]
      if (m.cara === 'racik') return penuh ? null : { kunci: `racik${i}`, jenis: 'racik', target: i, label: `Ambil ${m.nama}`, menu: m.id, durasi: m.durasi }
      const t = s.tungku.find((x) => x.menu === m.id)!
      if (t.siap > 0 && !penuh) return { kunci: `ambil${i}`, jenis: 'ambil', target: i, label: `Ambil ${m.nama}`, menu: m.id, durasi: DURASI.ambilMasakan }
      if (!t.masak && t.siap < MAKS_SIAP) return { kunci: `masak${i}`, jenis: 'masak', target: i, label: `Masak ${m.nama}`, menu: m.id, durasi: DURASI.taruhWajan }
      return null
    }, PEMAIN.jangkauanStasiun)
  })

  for (let i = 0; i < s.stat.jumlahMeja; i++) {
    // Meja bisa dijangkau dari sisi mana saja, jadi jaraknya dikurangi setengah lebar meja.
    const m = MEJA[i]!
    const dx = Math.max(0, Math.abs(pos.x - m.x) - 0.45)
    const dz = Math.max(0, Math.abs(pos.z - m.z) - 0.35)
    coba({ x: pos.x + dx, z: pos.z + dz }, () => {
      if (cocok(s, i, nampan).length) return { kunci: `antar${i}`, jenis: 'antar', target: i, label: `Sajikan ke Meja ${i + 1}`, durasi: DURASI.antar }
      if (s.kursi.some((k) => k.meja === i && k.kotor)) return { kunci: `beres${i}`, jenis: 'bereskan', target: i, label: `Bereskan Meja ${i + 1}`, durasi: DURASI.bereskan }
      return null
    })
  }
  return terbaik
}

/** Pasangan isi nampan dengan pesanan yang belum datang di satu meja. */
function cocok(s: Sim, meja: number, nampan: readonly MenuId[]) {
  const sisa = [...nampan]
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

function terimaPesanan(s: Sim) {
  const p = antrean(s)[0]
  const k = kursiKosong(s)
  if (!p || !k) return
  p.status = 'keMeja'
  p.sabar = 1
  p.kursi = k.id
  k.pelanggan = p.id
  p.jalur = cariJalan(s.peta, p.pos, k.pos)
  s.uang += p.total
  s.catatan.jualan += p.total
  s.kejadian.push({ jenis: 'bayar', jumlah: p.total, pos: { x: POSISI_KASIR.x, z: POSISI_KASIR.z - 0.7 } })
}

const tungkuUntuk = (s: Sim, menu: MenuId) => s.tungku.find((t) => t.menu === menu)

function mulaiMasak(s: Sim, menu: MenuId) {
  const t = tungkuUntuk(s, menu)!
  if (t.masak || t.siap >= MAKS_SIAP) return
  t.masak = true
  t.sisa = infoMenu[menu].durasi * s.stat.faktorMasak
}

/** Taruh isi nampan yang cocok ke satu meja. Dipakai pemain dan pelayan. */
function sajikan(s: Sim, meja: number, nampan: MenuId[], siapa: string) {
  for (const c of cocok(s, meja, nampan)) {
    c.p.pesanan[c.item]!.diantar = true
    nampan.splice(nampan.indexOf(c.menu), 1)
    s.kejadian.push({ jenis: 'saji', menu: c.menu, siapa, pelanggan: c.p.id, item: c.item, pos: MEJA[meja]! })
    if (c.p.pesanan.every((o) => o.diantar)) {
      c.p.status = 'makan'
      c.p.suasana = 'senang'
      c.p.timer = DURASI.makan
      ubahBintang(s, c.p.sabar > PELANGGAN.batasTip ? BINTANG.puas : BINTANG.lama)
    }
  }
}

function bereskanMeja(s: Sim, meja: number) {
  for (const k of s.kursi) if (k.meja === meja) k.kotor = false
}

function taruhDiNampan(s: Sim, nampan: MenuId[], menu: MenuId, siapa: string) {
  nampan.push(menu)
  s.kejadian.push({ jenis: 'ambil', menu, siapa, pos: posStasiun(menu) })
}

function kerjakan(s: Sim, a: Aksi) {
  const { nampan } = s.pemain
  if (a.jenis === 'kasir') terimaPesanan(s)
  else if (a.jenis === 'masak') mulaiMasak(s, a.menu!)
  else if (a.jenis === 'racik') taruhDiNampan(s, nampan, a.menu!, 'pemain')
  else if (a.jenis === 'antar') sajikan(s, a.target, nampan, 'pemain')
  else if (a.jenis === 'bereskan') bereskanMeja(s, a.target)
  else {
    const t = tungkuUntuk(s, a.menu!)!
    // Bisa saja keduluan pelayan.
    if (t.siap > 0) {
      t.siap--
      taruhDiNampan(s, nampan, a.menu!, 'pemain')
    }
  }
  s.kejadian.push({ jenis: 'aksi', aksi: a.jenis })
  s.versi++
}

/** Pesanan yang belum diantar, belum dibawa pemain, dan belum diurus pelayan lain. Paling gelisah duluan. */
function pesananTerbuka(s: Sim, selain?: Karyawan) {
  const dibawa = [...s.pemain.nampan]
  const klaim = new Set(s.karyawan.filter((k) => k !== selain).flatMap((k) => k.klaim))
  const hasil: { kunci: string; menu: MenuId; p: Pelanggan }[] = []
  for (const p of s.pelanggan.filter((x) => x.status === 'menunggu').sort((a, b) => a.sabar - b.sabar)) {
    p.pesanan.forEach((o, i) => {
      const kunci = `${p.id}-${i}`
      if (o.diantar || klaim.has(kunci)) return
      const n = dibawa.indexOf(o.menu)
      if (n >= 0) dibawa.splice(n, 1)
      else hasil.push({ kunci, menu: o.menu, p })
    })
  }
  return hasil
}

/** Berapa porsi lagi yang perlu dimasak supaya semua pesanan tertutup. */
function perluMasak(s: Sim, t: Tungku) {
  let butuh = 0
  for (const p of s.pelanggan) if (p.status === 'menunggu' || p.status === 'keMeja') for (const o of p.pesanan) if (o.menu === t.menu && !o.diantar) butuh++
  const dibawa = [s.pemain.nampan, ...s.karyawan.map((k) => k.nampan)].flat().filter((m) => m === t.menu).length
  return butuh - dibawa - t.siap - (t.masak ? 1 : 0)
}

function pilihTugas(s: Sim, k: Karyawan) {
  const ke = (tugas: Tugas, tujuan: Titik2) => {
    k.tugas = tugas
    k.proses = 0
    if (jarak(k.pos, tujuan) > 0.05) k.jalur = cariJalan(s.peta, k.pos, tujuan)
  }
  const sampingMeja = (i: number): Titik2 => ({ x: MEJA[i]!.x, z: MEJA[i]!.z + 0.78 })

  if (k.peran === 'koki') {
    const t = s.tungku.filter((x) => !x.masak && x.siap < MAKS_SIAP && perluMasak(s, x) > 0).sort((a, b) => jarak(k.pos, posStasiun(a.menu)) - jarak(k.pos, posStasiun(b.menu)))[0]
    if (t) ke({ jenis: 'masak', menu: t.menu }, posStasiun(t.menu))
    return
  }

  // Kumpulkan dulu selama nampan masih muat, utamakan lanjutan pesanan orang yang sama.
  if (k.nampan.length < KAPASITAS_PELAYAN) {
    const siap = pesananTerbuka(s, k).filter((o) => !k.klaim.includes(o.kunci) && (infoMenu[o.menu].cara === 'racik' || tungkuUntuk(s, o.menu)!.siap > 0))
    const orang = k.klaim[0]?.split('-')[0]
    const o = orang ? siap.find((x) => String(x.p.id) === orang) : siap[0]
    if (o) {
      k.klaim.push(o.kunci)
      // Berdiri di samping, dekat piring matang, supaya tidak menumpuk dengan koki atau pelayan lain.
      const st = posStasiun(o.menu)
      ke({ jenis: 'ambil', menu: o.menu }, { x: st.x + (infoMenu[o.menu].cara === 'masak' ? 0.5 : k.id === 'pelayan1' ? -0.24 : 0.24), z: st.z })
      return
    }
  }
  if (k.nampan.length) {
    for (let i = 0; i < s.stat.jumlahMeja; i++) {
      if (!cocok(s, i, k.nampan).length) continue
      ke({ jenis: 'antar', meja: i }, sampingMeja(i))
      return
    }
    // Pembelinya keburu pergi atau sudah dilayani pemain.
    k.nampan.length = 0
    s.versi++
  }
  k.klaim.length = 0
  const kotor = s.kursi.find((x) => x.kotor && !s.karyawan.some((l) => l !== k && l.tugas?.jenis === 'beres' && l.tugas.meja === x.meja))
  if (kotor) ke({ jenis: 'beres', meja: kotor.meja }, sampingMeja(kotor.meja))
}

const KAPASITAS_PELAYAN = KARYAWAN.muat

function majukanKaryawan(s: Sim, k: Karyawan, dt: number) {
  if (k.peran === 'kasir') {
    const depan = antrean(s)[0]
    if (!depan || depan.jalur.length || !kursiKosong(s)) {
      k.proses = 0
      return
    }
    k.proses += dt / s.stat.lamaKasir
    if (k.proses >= 1) {
      k.proses = 0
      terimaPesanan(s)
      s.versi++
    }
    return
  }

  if (ikutiJalur(k, k.laju, dt)) return
  if (!k.tugas) {
    pilihTugas(s, k)
    if (!k.tugas) {
      if (jarak(k.pos, k.rumah) > 0.3) k.jalur = cariJalan(s.peta, k.pos, k.rumah)
      else k.arah = putarKe(k.arah, k.peran === 'koki' ? 0 : Math.PI, dt * 6)
    }
    return
  }

  const g = k.tugas
  const lama = g.jenis === 'antar' ? DURASI.antar * 1.6 : g.jenis === 'beres' ? DURASI.bereskan * 1.6 : g.jenis === 'masak' ? 0.6 : infoMenu[g.menu].cara === 'racik' ? infoMenu[g.menu].durasi * 1.3 : 0.4
  k.arah = putarKe(k.arah, g.jenis === 'antar' || g.jenis === 'beres' ? Math.PI : 0, dt * 10)
  k.proses += dt / lama
  if (k.proses < 1) return
  k.proses = 0
  k.tugas = null
  if (g.jenis === 'masak') mulaiMasak(s, g.menu)
  else if (g.jenis === 'beres') bereskanMeja(s, g.meja)
  else if (g.jenis === 'antar') sajikan(s, g.meja, k.nampan, k.id)
  else {
    const t = tungkuUntuk(s, g.menu)
    if (!t) taruhDiNampan(s, k.nampan, g.menu, k.id)
    else if (t.siap > 0) {
      t.siap--
      taruhDiNampan(s, k.nampan, g.menu, k.id)
    } else k.klaim.pop()
  }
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
  const { stat } = s
  const penuh = nampan.length >= stat.muatNampan
  const menunggu = s.pelanggan.some((p) => p.status === 'menunggu')
  const depan = antrean(s)[0]
  const keKasir = !stat.kasir && depan && !depan.jalur.length && kursiKosong(s)
  const kasir: Tujuan = { teks: 'Ada pembeli, terima pesanannya di kasir', pos: POSISI_KASIR }

  // Kasir didahulukan kalau yang antre mulai gelisah.
  if (keKasir && !nampan.length && (depan.sabar < 0.5 || !menunggu)) return kasir

  let ditunggu: Tujuan | null = null
  if (!penuh) {
    for (const o of pesananTerbuka(s)) {
      const m = infoMenu[o.menu]
      const pos = posStasiun(o.menu)
      const t = tungkuUntuk(s, o.menu)
      if (!t) return { teks: `Ambil ${m.nama} di dapur`, pos }
      if (t.siap > 0) return { teks: `${m.nama} matang, ambil!`, pos }
      if (!t.masak && !stat.koki) return { teks: `Masak ${m.nama} di dapur`, pos }
      ditunggu ??= { teks: `Tunggu ${m.nama} matang`, pos }
    }
  }
  for (let i = 0; i < stat.jumlahMeja; i++) if (cocok(s, i, nampan).length) return { teks: `Antar makanan ke Meja ${i + 1}`, pos: MEJA[i]! }
  if (penuh && menunggu) return { teks: 'Nampan penuh, kosongkan dulu', pos: null }
  if (keKasir) return kasir
  const kotor = s.kursi.find((k) => k.kotor && !s.karyawan.some((l) => l.tugas?.jenis === 'beres' && l.tugas.meja === k.meja))
  if (kotor) return { teks: `Bereskan Meja ${kotor.meja + 1}`, pos: MEJA[kotor.meja]! }
  if (ditunggu) return ditunggu
  if (s.fase === 'tutup') return { teks: 'Warung tutup, layani yang masih duduk', pos: null }
  return { teks: s.karyawan.length && s.pelanggan.length ? 'Karyawanmu lagi kerja, pantau saja' : 'Tunggu pembeli datang', pos: null }
}

/** Pengali keramaian: naik ke tengah hari, lalu turun lagi menjelang tutup. Tingginya dari upgrade promosi, bukan dari nomor hari. */
export function keramaian(ramai: number, waktu: number) {
  const t = Math.min(1, waktu / HARI.durasi)
  const lonceng = Math.sin(t * Math.PI) ** 1.5
  return (HARI.sepi + (HARI.puncak - HARI.sepi) * lonceng) * ramai
}

export function langkah(s: Sim, dt: number, masukan: Masukan) {
  if (s.fase === 'selesai') return
  const sebelumnya = s.waktu
  s.waktu += dt
  if (sebelumnya < HARI.durasi * 0.36 && s.waktu >= HARI.durasi * 0.36) s.kejadian.push({ jenis: 'puncak' })
  if (s.fase === 'buka' && s.waktu >= HARI.durasi) {
    s.fase = 'tutup'
    // Yang masih antre pulang baik-baik, tidak mengurangi bintang.
    for (const p of antrean(s)) pulang(s, p, 'biasa')
    s.kejadian.push({ jenis: 'tutup' })
    s.versi++
  }

  // Pemain
  const { pemain } = s
  const kuat = Math.min(1, Math.hypot(masukan.x, masukan.z))
  if (kuat > 0.08) {
    const v = s.stat.kecepatan * kuat
    const n = Math.hypot(masukan.x, masukan.z)
    pemain.pos.x += (masukan.x / n) * v * dt
    pemain.pos.z += (masukan.z / n) * v * dt
    pemain.arah = putarKe(pemain.arah, Math.atan2(masukan.x, masukan.z), dt * 11)
    pemain.laju = v
    tabrakan(s.rintanganPemain, pemain.pos, PEMAIN.badan)
  } else pemain.laju = 0
  // Karyawan yang berdiri di titik yang sama menggeser pemain pelan-pelan, jadi badannya tidak menumpuk.
  for (const k of s.karyawan) {
    const d = jarak(k.pos, pemain.pos)
    if (d >= JARAK_BADAN) continue
    const geser = Math.min(JARAK_BADAN - d, 1.6 * dt)
    pemain.pos.x += (d > 0.01 ? (pemain.pos.x - k.pos.x) / d : 1) * geser
    pemain.pos.z += (d > 0.01 ? (pemain.pos.z - k.pos.z) / d : 0) * geser
    tabrakan(s.rintanganPemain, pemain.pos, PEMAIN.badan)
  }

  // Pembeli baru
  s.jedaDatang -= dt * keramaian(s.stat.ramai, s.waktu)
  // Pintu masuk ditutup sedikit lebih awal supaya tidak ada yang datang sia-sia.
  if (s.fase === 'buka' && s.jedaDatang <= 0 && s.waktu < HARI.durasi - 12) {
    if (antrean(s).length < PELANGGAN.maksAntre) datang(s)
    const t = (s.bintang - 1) / 4
    const { bintang1, bintang5 } = PELANGGAN.jedaDatang
    s.jedaDatang = (bintang1 + (bintang5 - bintang1) * t) * s.rng.range(0.75, 1.25)
  }

  for (const p of s.pelanggan) majukanPelanggan(s, p, dt)
  for (const k of s.karyawan) majukanKaryawan(s, k, dt)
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
    if (!t.masak) continue
    t.sisa -= dt
    if (t.sisa <= 0) {
      t.masak = false
      t.siap++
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

  if (s.fase === 'tutup' && s.pelanggan.every((p) => p.status === 'pulang')) {
    s.fase = 'selesai'
    s.versi++
  }
}
