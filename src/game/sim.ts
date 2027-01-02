import { BINTANG, DURASI, HARI, KEJUTAN, KENALAN, LANGGANAN, LOKASI, MENU, OJEK, PELANGGAN, PEMAIN, SIFAT, SUASANA, type KejutanId, type LokasiId, type MenuId, type MenuItem, type SifatId, type SuasanaId } from '../config'
import { createRng, type Rng } from '../lib/rng'
import { buatPeta, cariJalan, tabrakan, type Peta } from './navigasi'
import { adaOjek, bobotMenu, buatTarget, mejaDipakai, suasanaHari, type Target } from './hari'
import { ANTREAN, batasPemain, GAS, KASIR, KURSI, MEJA, MEJA_MAKAN, PARKIR_OJEK, pintuDunia, POS_KOKI, POS_PELAYAN, POSISI_GAS, POSISI_KASIR, POSISI_KUCING, POSISI_OJEK, POSISI_PENGAMEN, POSISI_SEKRING, RINTANGAN_RUKO, rintanganMeja, rintanganTetap, SEKRING, STASIUN, X_UJUNG_TOKO, Z_KOKI, Z_MASAK, DAPUR, type Kotak, type Titik2 } from './peta'
import { targetAcara, type Pesanan } from './cerita'
import { poinKamu, poinLawan, type Lomba } from './lomba'
import { hitungStat, type Stat, type Tingkat } from './upgrade'

/** Logika permainan murni: tidak tahu apa-apa soal React, three.js, atau DOM. */

export const infoMenu = Object.fromEntries(MENU.map((m) => [m.id, m])) as Record<MenuId, MenuItem>

export type StatusPelanggan = 'antre' | 'keMeja' | 'menunggu' | 'makan' | 'pulang'

export interface Pelanggan {
  id: number
  /** Nomor di kumpulan wajah, atau nama untuk yang tampangnya khusus. */
  tampang: number | string
  sifat: SifatId
  /** Nama panggilan langganan. */
  nama?: string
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
  /** Kebasahan waktu hujan, jadi tidak didudukkan. */
  tutup: boolean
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
  /** Sudah mulai membagikan isi nampan, jadi tidak balik ke dapur sebelum kosong. */
  mengantar: boolean
  proses: number
  /** Pembeli yang sedang dilayani kasir. */
  melayani?: number
  rumah: Titik2
}

export interface Catatan {
  jualan: number
  tip: number
  kembalian: number
  dilayani: number
  kabur: number
  /** Uang dari ojek online dan berapa pesanannya. */
  ojek: number
  ojekBeres: number
  /** Hadiah target. */
  bonus: number
  /** Saweran pengamen dan gorengan yang dicuri kucing. */
  biaya: number
  /** Pembeli yang pesanannya lengkap sebelum kesabarannya turun jauh. */
  cepat: number
  terjual: Partial<Record<MenuId, number>>
  /** Kejadian dadakan yang dibereskan pemain. */
  kejutan: Partial<Record<KejutanId, number>>
  reviewBagus: number
  /** Siapa saja yang dilayani dan berapa kali, menurut id di album. */
  tamu: Record<string, number>
}

/** Kejadian dadakan. Cuma pemain yang bisa membereskan. */
export interface Kejutan {
  jenis: KejutanId
  pos: Titik2
  arah: number
  jalur: Titik2[]
  jalan: boolean
  fase: 'datang' | 'aktif' | 'pergi'
  sisa: number
  /** Pengamennya sudah disawer. */
  senang: boolean
}

export interface Ojek {
  pos: Titik2
  fase: 'datang' | 'tunggu' | 'pergi'
  pesanan: { menu: MenuId; diantar: boolean }[]
  total: number
  sabar: number
  senang: boolean
}

/** Dipakai di tempat yang butuh nomor pembeli. */
export const ID_OJEK = -1

export type JenisAksi = 'kasir' | 'masak' | 'ambil' | 'racik' | 'antar' | 'bereskan' | 'ojek' | KejutanId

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
  | { jenis: 'bayar' | 'tip' | 'kembalian' | 'ojek' | 'biaya'; jumlah: number; pos: Titik2 }
  | { jenis: 'kabur'; pos: Titik2 }
  /** `tamu`: id di album. */
  | { jenis: 'puas'; tamu: string; pos: Titik2 }
  | { jenis: 'pencapaian'; judul: string }
  | { jenis: 'matang'; menu: MenuId; pos: Titik2 }
  /** Makanan pindah dari dapur ke nampan, atau dari nampan ke meja. `siapa`: 'pemain' atau id karyawan. */
  | { jenis: 'ambil'; menu: MenuId; siapa: string; pos: Titik2 }
  | { jenis: 'saji'; menu: MenuId; siapa: string; pelanggan: number; item: number; pos: Titik2 }
  | { jenis: 'aksi'; aksi: JenisAksi }
  | { jenis: 'puncak' | 'tutup' | 'kereta' | 'ojekDatang' | 'ojekBatal' }
  | { jenis: 'kejutan'; kejutan: KejutanId; beres: boolean }
  | { jenis: 'ulasan'; bagus: boolean; pos: Titik2 }
  | { jenis: 'target'; teks: string; jumlah: number }
  /** Susul-susulan poin dengan lawan. */
  | { jenis: 'lomba'; unggul: boolean; lawan: string }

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
  /** Tempat panahnya melayang, kalau beda dari tempat berdirinya. */
  atas?: { x: number; y: number; z: number }
}

export interface Sim {
  rng: Rng
  hari: number
  stat: Stat
  suasana: SuasanaId
  lokasi: LokasiId
  target: (Target & { beres: boolean })[]
  /** Terisi kalau hari ini hari lomba. `kini`: poin lawan sekarang. */
  lomba: (Lomba & { kini: number; unggul: boolean | null }) | null
  kejutan: Kejutan | null
  jadwalKejutan: { waktu: number; jenis: KejutanId }[]
  ojek: Ojek | null
  jedaOjek: number
  /** Yang sudah mampir hari ini, supaya langganan dan vlogger tidak datang dua kali. */
  sudahMampir: Set<string>
  /** buka: pembeli datang. tutup: habiskan yang masih duduk dan bersihkan mejanya. selesai: waktunya rekap. */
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
  lokasi?: LokasiId
  /** Kosong berarti mengikuti nomor harinya. */
  suasana?: SuasanaId
  /** Tanpa kejadian dadakan, ojek, dan target. Dipakai latar menu. */
  tenang?: boolean
  /** Hari ini ikut lomba babak ini. */
  babak?: Lomba
  /** Pesanan dari cerita langganan, ikut jadi target. */
  acara?: Pesanan | null
  /** Pajangan di lantai yang tidak bisa ditembus. */
  pajangan?: Kotak[]
}

function buatJadwal(rng: Rng, hari: number, stat: Stat) {
  if (hari < KEJUTAN.mulai) return []
  const jenis: KejutanId[] = ['kucing', 'listrik', 'pengamen', 'gas']
  // Yang pertama kali muncul selalu kucing, lalu acak.
  const pilih = () => jenis.splice(hari === KEJUTAN.mulai ? 0 : rng.int(0, jenis.length - 1), 1)[0]!
  const dua = hari >= KEJUTAN.dobel || stat.pelayan + Number(stat.kasir) + Number(stat.koki) >= 3
  return dua
    ? [{ waktu: HARI.durasi * rng.range(0.18, 0.32), jenis: pilih() }, { waktu: HARI.durasi * rng.range(0.55, 0.72), jenis: pilih() }]
    : [{ waktu: HARI.durasi * rng.range(0.3, 0.55), jenis: pilih() }]
}

export function buatSim(seed: number, awal: Awal = {}): Sim {
  const lokasi = awal.lokasi ?? 'tenda'
  const stat = hitungStat(awal.upgrade ?? {}, lokasi)
  const hari = awal.hari ?? 1
  const suasana = awal.suasana ?? (awal.babak ? 'lomba' : suasanaHari(hari))
  const bintang = awal.bintang ?? BINTANG.awal
  const dipakai = mejaDipakai(stat, suasana)
  const orang = (id: string, peran: Karyawan['peran'], rumah: Titik2, laju: number): Karyawan => ({ id, peran, pos: { ...rumah }, arah: Math.PI, jalur: [], laju, jalan: false, nampan: [], tugas: null, klaim: [], mengantar: false, proses: 0, rumah })
  const karyawan = Array.from({ length: stat.pelayan }, (_, i) => orang(`pelayan${i + 1}`, 'pelayan', POS_PELAYAN[i]!, stat.lajuPelayan))
  if (stat.kasir) karyawan.push(orang('kasir', 'kasir', POSISI_KASIR, 0))
  if (stat.koki) karyawan.push(orang('koki', 'koki', POS_KOKI, stat.lajuKoki))
  const meja = MEJA.slice(0, stat.jumlahMeja)
  const rintangan = [...rintanganTetap(lokasi), ...(stat.ruko ? RINTANGAN_RUKO : []), ...(awal.pajangan ?? []), ...meja.map((_, i) => rintanganMeja(i))]
  const kursi = meja.flatMap((m, i) => KURSI.map((k, j): Kursi => ({ id: i * 2 + j, meja: i, pos: { x: m.x + k.dx, z: m.z }, arah: k.arah, pelanggan: null, kotor: false, tutup: !dipakai[i] })))
  const sim: Sim = {
    rng: createRng(seed),
    hari,
    stat,
    suasana,
    lokasi,
    // Di hari lomba tidak ada target, yang dikejar cuma poin.
    target: awal.tenang || awal.babak ? [] : [...buatTarget(hari, stat, bintang, suasana, lokasi), ...(awal.acara ? [targetAcara(awal.acara)] : [])].map((t) => ({ ...t, beres: false })),
    lomba: awal.babak ? { ...awal.babak, kini: 0, unggul: null } : null,
    kejutan: null,
    jadwalKejutan: awal.tenang ? [] : buatJadwal(createRng(seed + 31), hari, stat),
    ojek: null,
    jedaOjek: awal.tenang || !adaOjek(stat, suasana) ? Infinity : 22,
    sudahMampir: new Set(),
    fase: 'buka',
    waktu: 0,
    karyawan,
    catatan: { jualan: 0, tip: 0, kembalian: 0, dilayani: 0, kabur: 0, ojek: 0, ojekBeres: 0, bonus: 0, biaya: 0, cepat: 0, terjual: {}, kejutan: {}, reviewBagus: 0, tamu: {} },
    peta: buatPeta(rintangan),
    rintanganPemain: [...rintangan, ...batasPemain(lokasi), ...kursi.map((k) => ({ x0: k.pos.x - 0.1, x1: k.pos.x + 0.1, z0: k.pos.z - 0.1, z1: k.pos.z + 0.1, tinggi: 0.4 }))],
    pemain: { pos: { x: 2.2, z: 1.2 }, arah: Math.PI, laju: 0, nampan: [] },
    pelanggan: [],
    kursi,
    tungku: STASIUN.filter((s) => infoMenu[s.menu].cara === 'masak' && stat.menu.includes(s.menu)).map((s) => ({ menu: s.menu, masak: false, sisa: 0, siap: 0 })),
    uang: awal.uang ?? 0,
    bintang,
    jedaDatang: 0.3,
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

/** Urutan melayani: yang buru-buru dulu, lalu yang datang duluan. Nomor pembeli selalu naik, jadi sekalian urutan datangnya. */
export const duluan = (a: Pick<Pelanggan, 'id' | 'sifat'>, b: Pick<Pelanggan, 'id' | 'sifat'>) => Number(b.sifat === 'buruBuru') - Number(a.sifat === 'buruBuru') || a.id - b.id
const kursiKosong = (s: Sim) => s.kursi.find((k) => k.pelanggan === null && !k.kotor && !k.tutup)
const posStasiun = (menu: MenuId, z = Z_MASAK): Titik2 => ({ x: STASIUN.find((s) => s.menu === menu)!.x, z })

function putarKe(arah: number, tuju: number, maks: number) {
  let d = (tuju - arah) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return arah + Math.max(-maks, Math.min(maks, d))
}

/** Harga jual di warung ini, dibulatkan ke 500. */
export const hargaMenu = (s: Sim, m: MenuId) => Math.round((infoMenu[m].harga * s.stat.faktorHarga) / 500) * 500

/** Ambil satu menu secara acak dari `sisa`, mengikuti yang sedang laris. */
function pilihMenu(s: Sim, sisa: MenuId[]) {
  let r = s.rng.next() * sisa.reduce((a, m) => a + bobotMenu(m, s.suasana, s.lokasi), 0)
  const i = sisa.findIndex((m) => (r -= bobotMenu(m, s.suasana, s.lokasi)) <= 0)
  return sisa.splice(i < 0 ? sisa.length - 1 : i, 1)[0]!
}

function pilihSifat(s: Sim): { sifat: SifatId; langganan?: (typeof LANGGANAN)[number] } {
  if (s.hari < 2) return { sifat: 'biasa' }
  let r = s.rng.next()
  const sifat = (Object.keys(SIFAT) as SifatId[]).find((id) => (r -= SIFAT[id].peluang) < 0) ?? 'biasa'
  if (sifat === 'vlogger' && s.sudahMampir.has('vlogger')) return { sifat: 'biasa' }
  if (sifat !== 'langganan') return { sifat }
  const langganan = LANGGANAN.find((l) => !s.sudahMampir.has(l.id))
  return langganan ? { sifat, langganan } : { sifat: 'biasa' }
}

function datang(s: Sim, pintu: Titik2, mundur = 0) {
  const { sifat, langganan } = pilihSifat(s)
  if (langganan) s.sudahMampir.add(langganan.id)
  if (sifat === 'vlogger') s.sudahMampir.add('vlogger')

  const dipakai = new Set(s.pelanggan.map((p) => p.tampang))
  const wajah = Array.from({ length: JUMLAH_TAMPANG }, (_, i) => i)
  const belum = wajah.filter((i) => !dipakai.has(i))
  // Waktu warungnya penuh sekali, wajahnya terpaksa kembar.
  const bebas = belum.length ? belum : wajah
  const khusus = langganan?.id ?? (sifat === 'biasa' ? undefined : sifat)

  // Tampang khusus yang masih ada di warung tidak dipakai dua kali.
  const tampang = khusus && !dipakai.has(khusus) ? khusus : s.rng.pick(bebas)
  const sisa = [...s.stat.menu]
  const tambahan = MENU.some((m) => !m.awal && sisa.includes(m.id)) ? 1 : 0
  let menu: MenuId[]
  if (langganan) menu = langganan.pesanan
  else if (sifat === 'anakKos') menu = [s.rng.chance(0.75) ? 'esTeh' : 'gorengan']
  else {
    const n = s.rng.int(1, Math.min(PELANGGAN.itemMaks + tambahan, SUASANA[s.suasana].itemMaks ?? 9))
    const favorit = KENALAN.find((k) => k.id === String(tampang))?.favorit
    // Kadang pesan kesukaannya dulu, kecuali cuacanya lagi nggak cocok.
    const suka = favorit && sisa.includes(favorit) && bobotMenu(favorit, s.suasana, s.lokasi) >= 1 && s.rng.chance(PELANGGAN.peluangFavorit)
    if (suka) sisa.splice(sisa.indexOf(favorit), 1)
    menu = [...(suka ? [favorit] : []), ...Array.from({ length: suka ? n - 1 : n }, () => pilihMenu(s, sisa))]
  }

  // Yang serombongan berderet di dalam gang.
  const pos = { x: pintu.x - Math.sign(pintu.x) * (mundur % 2) * 0.35, z: pintu.z + mundur * 0.6 }
  s.pelanggan.push({
    id: s.idBerikut++,
    tampang,
    sifat,
    nama: langganan?.nama,
    status: 'antre',
    pos,
    arah: 0,
    jalur: cariJalan(s.peta, pos, ANTREAN[antrean(s).length]!),
    jalan: true,
    pesanan: menu.map((m) => ({ menu: m, diantar: false })),
    total: menu.reduce((a, m) => a + hargaMenu(s, m), 0),
    sabar: 1,
    kursi: -1,
    timer: 0,
    suasana: 'biasa',
  })
  s.versi++
}

/** Berapa detik kesabaran penuh seorang pembeli, dengan semua pengaruhnya. */
const lamaSabar = (s: Sim, p: Pelanggan, dasar: number) =>
  (dasar * s.stat.faktorSabar * SUASANA[s.suasana].sabar * LOKASI[s.lokasi].sabar * SIFAT[p.sifat].sabar) /
  // Gelap-gelapan atau diganggu pengamen bikin lebih cepat kesal.
  (s.kejutan?.fase !== 'aktif' ? 1 : s.kejutan.jenis === 'listrik' ? 1.7 : s.kejutan.jenis === 'pengamen' && !s.kejutan.senang ? 1.25 : 1)

function pulang(s: Sim, p: Pelanggan, suasana: Pelanggan['suasana']) {
  p.status = 'pulang'
  p.suasana = suasana
  // Jeda sebentar buat lompat senang atau menghentak kaki.
  p.timer = suasana === 'marah' ? 1.1 : suasana === 'senang' ? 0.9 : 0
  p.jalur = cariJalan(s.peta, p.pos, s.rng.pick(pintuDunia(s.lokasi)))
  p.jalan = false
  s.versi++
}

const catatTamu = (s: Sim, id: string) => (s.catatan.tamu[id] = (s.catatan.tamu[id] ?? 0) + 1)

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
  ubahBintang(s, BINTANG.kabur * Math.min(2, SIFAT[p.sifat].bintang))
  if (p.sifat === 'vlogger') s.kejadian.push({ jenis: 'ulasan', bagus: false, pos: { ...p.pos } })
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
  // Di ujung jalan langkahnya lebih cepat, supaya warungnya tidak lama kosong.
  if (ikutiJalur(p, PELANGGAN.kecepatan * SIFAT[p.sifat].laju * (p.suasana === 'marah' || Math.abs(p.pos.x) > X_UJUNG_TOKO ? 1.4 : 1), dt)) return

  switch (p.status) {
    case 'antre':
      p.arah = putarKe(p.arah, 0, dt * 8)
      p.sabar -= dt / lamaSabar(s, p, PELANGGAN.sabarAntre)
      if (p.sabar <= 0) kabur(s, p)
      break
    case 'keMeja':
      p.status = 'menunggu'
      p.sabar = 1
      p.arah = s.kursi[p.kursi]!.arah
      s.versi++
      break
    case 'menunggu':
      p.sabar -= dt / lamaSabar(s, p, PELANGGAN.sabarMakanan)
      if (p.sabar <= 0) kabur(s, p)
      break
    case 'makan': {
      p.timer -= dt
      if (p.timer > 0) break
      const k = s.kursi[p.kursi]!
      k.pelanggan = null
      k.kotor = true
      s.catatan.dilayani++
      const royal = s.stat.faktorTip * SIFAT[p.sifat].tip * SUASANA[s.suasana].tip * LOKASI[s.lokasi].tip
      if (p.sabar > PELANGGAN.batasTip && royal > 0) {
        const tip = Math.max(1000, Math.round((p.total * PELANGGAN.persenTip * royal * p.sabar) / 500) * 500)
        s.uang += tip
        s.catatan.tip += tip
        s.kejadian.push({ jenis: 'tip', jumlah: tip, pos: { ...p.pos } })
      }
      catatTamu(s, String(p.tampang))
      s.kejadian.push({ jenis: 'puas', tamu: String(p.tampang), pos: { ...p.pos } })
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
  /** `utama`: menang dari stasiun atau meja yang sama dekatnya. */
  const coba = (titik: Titik2, buat: () => Aksi | null, jangkau = PEMAIN.jangkauan, utama = false) => {
    const d = jarak(pos, titik) * (utama ? 0.4 : 1)
    if (d >= dekat || d >= jangkau) return
    const a = buat()
    if (!a) return
    dekat = d
    terbaik = a
  }

  const kj = s.kejutan
  if (kj && kj.fase !== 'pergi') {
    const daftar: Record<KejutanId, { pos: Titik2; label: string; durasi: number }> = {
      gas: { pos: POSISI_GAS, label: 'Ganti tabung gas', durasi: 1.5 },
      listrik: { pos: POSISI_SEKRING, label: 'Nyalakan listrik', durasi: 1.1 },
      kucing: { pos: kj.pos, label: 'Usir kucing', durasi: 0.25 },
      pengamen: { pos: kj.pos, label: `Sawer Rp${KEJUTAN.saweran / 1000}.000`, durasi: 0.5 },
    }
    const d = daftar[kj.jenis]
    coba(d.pos, () => (kj.jenis === 'pengamen' && (kj.senang || kj.fase !== 'aktif') ? null : { kunci: kj.jenis, jenis: kj.jenis, target: 0, label: d.label, durasi: d.durasi }), PEMAIN.jangkauan, true)
  }

  coba(POSISI_OJEK, () => (s.ojek?.fase === 'tunggu' && cocokOjek(s).length ? { kunci: 'ojek', jenis: 'ojek', target: 0, label: 'Bungkus buat ojek', durasi: 0.7 } : null))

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
      if (!t.masak && t.siap < MAKS_SIAP && !gasHabis(s)) return { kunci: `masak${i}`, jenis: 'masak', target: i, label: `Masak ${m.nama}`, menu: m.id, durasi: DURASI.taruhWajan }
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

/** Pesanan yang sedang diurus pelayan lain. */
const klaimLain = (s: Sim, k?: Karyawan) => new Set(s.karyawan.flatMap((l) => (l === k ? [] : l.klaim)))

/** Pasangan isi nampan dengan pesanan yang belum datang di satu meja. Kalau `pelayan` diisi, pesanan yang diurus pelayan lain dilewati. */
function cocok(s: Sim, meja: number, nampan: readonly MenuId[], pelayan?: Karyawan) {
  const sisa = [...nampan]
  const bukan = pelayan && klaimLain(s, pelayan)
  const hasil: { p: Pelanggan; item: number; menu: MenuId }[] = []
  for (const p of s.pelanggan.filter((x) => x.status === 'menunggu' && s.kursi[x.kursi]!.meja === meja).sort(duluan)) {
    p.pesanan.forEach((o, item) => {
      const n = o.diantar || bukan?.has(`${p.id}-${item}`) ? -1 : sisa.indexOf(o.menu)
      if (n < 0) return
      sisa.splice(n, 1)
      hasil.push({ p, item, menu: o.menu })
    })
  }
  return hasil
}

/** Isi nampan pemain yang cocok dengan pesanan ojek. */
function cocokOjek(s: Sim) {
  const sisa = [...s.pemain.nampan]
  return (s.ojek?.pesanan ?? []).flatMap((o, item) => {
    const n = o.diantar ? -1 : sisa.indexOf(o.menu)
    if (n < 0) return []
    sisa.splice(n, 1)
    return [{ item, menu: o.menu }]
  })
}

const gasHabis = (s: Sim) => s.kejutan?.jenis === 'gas' && s.kejutan.fase === 'aktif'

function terimaPesanan(s: Sim, p = antrean(s)[0]) {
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
  if (t.masak || t.siap >= MAKS_SIAP || gasHabis(s)) return
  t.masak = true
  t.sisa = infoMenu[menu].durasi * s.stat.faktorMasak
}

/** Taruh isi nampan yang cocok ke satu meja. Dipakai pemain dan pelayan. */
function sajikan(s: Sim, meja: number, nampan: MenuId[], pelayan?: Karyawan) {
  const siapa = pelayan?.id ?? 'pemain'
  for (const c of cocok(s, meja, nampan, pelayan)) {
    c.p.pesanan[c.item]!.diantar = true
    s.catatan.terjual[c.menu] = (s.catatan.terjual[c.menu] ?? 0) + 1
    nampan.splice(nampan.indexOf(c.menu), 1)
    s.kejadian.push({ jenis: 'saji', menu: c.menu, siapa, pelanggan: c.p.id, item: c.item, pos: MEJA[meja]! })
    if (c.p.pesanan.every((o) => o.diantar)) {
      c.p.status = 'makan'
      c.p.suasana = 'senang'
      c.p.timer = DURASI.makan
      const puas = c.p.sabar > PELANGGAN.batasTip
      ubahBintang(s, (puas ? BINTANG.puas : BINTANG.lama) * SIFAT[c.p.sifat].bintang)
      if (c.p.sabar > 0.7) s.catatan.cepat++
      if (c.p.sifat === 'vlogger' && puas) s.catatan.reviewBagus++
      if (c.p.sifat === 'vlogger') s.kejadian.push({ jenis: 'ulasan', bagus: puas, pos: { ...c.p.pos } })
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

function serahkanOjek(s: Sim) {
  const o = s.ojek
  if (o?.fase !== 'tunggu') return
  for (const c of cocokOjek(s)) {
    o.pesanan[c.item]!.diantar = true
    s.pemain.nampan.splice(s.pemain.nampan.indexOf(c.menu), 1)
    s.catatan.terjual[c.menu] = (s.catatan.terjual[c.menu] ?? 0) + 1
    s.kejadian.push({ jenis: 'saji', menu: c.menu, siapa: 'pemain', pelanggan: ID_OJEK, item: c.item, pos: { ...o.pos } })
  }
  if (!o.pesanan.every((x) => x.diantar)) return
  o.fase = 'pergi'
  o.senang = true
  s.uang += o.total
  s.catatan.ojek += o.total
  s.catatan.ojekBeres++
  catatTamu(s, 'ojek')
  ubahBintang(s, BINTANG.puas)
  s.kejadian.push({ jenis: 'ojek', jumlah: o.total, pos: { ...POSISI_OJEK } })
}

function usirKejutan(k: Kejutan, s: Sim, laju?: Titik2) {
  k.fase = 'pergi'
  k.jalur = cariJalan(s.peta, k.pos, laju ?? pintuDunia(s.lokasi)[k.pos.x < 0 ? 0 : 1]!)
}

const keluarUang = (s: Sim, jumlah: number, pos: Titik2) => {
  s.uang -= jumlah
  s.catatan.biaya += jumlah
  s.kejadian.push({ jenis: 'biaya', jumlah, pos: { ...pos } })
}

function bereskanKejutan(s: Sim) {
  const k = s.kejutan
  if (!k || k.fase === 'pergi') return
  s.kejadian.push({ jenis: 'kejutan', kejutan: k.jenis, beres: true })
  s.catatan.kejutan[k.jenis] = (s.catatan.kejutan[k.jenis] ?? 0) + 1
  if (k.jenis === 'kucing' || k.jenis === 'pengamen') catatTamu(s, k.jenis)
  if (k.jenis === 'gas' || k.jenis === 'listrik') s.kejutan = null
  else if (k.jenis === 'kucing') {
    usirKejutan(k, s)
    ubahBintang(s, BINTANG.lama)
  } else {
    keluarUang(s, KEJUTAN.saweran, k.pos)
    k.senang = true
    k.sisa = 9
    for (const p of s.pelanggan) if (p.status === 'antre' || p.status === 'menunggu') p.sabar = Math.min(1, p.sabar + KEJUTAN.hiburan)
  }
}

/** Jalankan jadwal kejadian dadakan dan yang sedang berlangsung. */
function majukanKejutan(s: Sim, dt: number) {
  const j = s.jadwalKejutan[0]
  if (j && !s.kejutan && s.fase === 'buka' && s.waktu >= j.waktu) {
    s.jadwalKejutan.shift()
    const pintu = s.rng.pick(pintuDunia(s.lokasi))
    const tujuan = j.jenis === 'kucing' ? POSISI_KUCING : j.jenis === 'pengamen' ? POSISI_PENGAMEN : null
    const pos = tujuan ? { ...pintu } : j.jenis === 'gas' ? { ...GAS } : { ...SEKRING }
    s.kejutan = { jenis: j.jenis, pos, arah: 0, jalur: tujuan ? cariJalan(s.peta, pos, tujuan) : [], jalan: false, fase: tujuan ? 'datang' : 'aktif', sisa: KEJUTAN[j.jenis], senang: false }
    s.kejadian.push({ jenis: 'kejutan', kejutan: j.jenis, beres: false })
    s.versi++
  }
  const k = s.kejutan
  if (!k) return
  if (ikutiJalur(k, k.jenis === 'kucing' ? (k.fase === 'pergi' ? 4.6 : 2.3) : 1.5, dt)) return
  if (k.fase === 'pergi') {
    s.kejutan = null
    s.versi++
    return
  }
  if (k.fase === 'datang') {
    k.fase = 'aktif'
    s.versi++
  }
  // Kucing menghadap dapur, pengamen menghadap pembeli.
  k.arah = putarKe(k.arah, 0, dt * 8)
  k.sisa -= dt
  if (k.sisa > 0) return
  s.versi++
  if (k.jenis === 'gas' || k.jenis === 'listrik') {
    s.kejutan = null
    return
  }
  if (k.jenis === 'kucing') {
    k.senang = true
    keluarUang(s, KEJUTAN.rugiKucing, k.pos)
  }
  usirKejutan(k, s)
}

/** Ojeknya keluar dari gang yang sama dengan pembeli. Di pantai dan stasiun jalannya lurus, jadi datang dari jauh. */
const pintuOjek = (s: Sim): Titik2 => (s.lokasi === 'tenda' ? pintuDunia(s.lokasi)[1]! : { x: 34, z: PARKIR_OJEK.z })

function majukanOjek(s: Sim, dt: number) {
  const o = s.ojek
  if (!o) {
    s.jedaOjek -= dt
    if (s.jedaOjek > 0 || s.fase !== 'buka' || s.waktu > HARI.durasi - 30) return
    const sisa = [...s.stat.menu]
    const pesanan = Array.from({ length: s.rng.int(1, s.stat.ojek > 1 ? 3 : 2) }, () => ({ menu: pilihMenu(s, sisa), diantar: false }))
    const total = Math.round(pesanan.reduce((a, x) => a + hargaMenu(s, x.menu) * OJEK.harga, 0) / 500) * 500
    s.ojek = { pos: pintuOjek(s), fase: 'datang', pesanan, total, sabar: 1, senang: false }
    s.kejadian.push({ jenis: 'ojekDatang' })
    s.versi++
    return
  }
  if (o.fase === 'tunggu') {
    o.sabar -= dt / (OJEK.sabar * s.stat.faktorSabar)
    if (o.sabar > 0) return
    o.fase = 'pergi'
    ubahBintang(s, OJEK.bintangBatal)
    s.kejadian.push({ jenis: 'ojekBatal' })
    s.versi++
    return
  }
  if (o.fase === 'datang' && o.pos.z > PARKIR_OJEK.z) {
    // Keluar dulu dari belokan gang.
    o.pos.z = Math.max(PARKIR_OJEK.z, o.pos.z - 3.5 * dt)
    return
  }
  const pintu = pintuOjek(s)
  if (o.pos.x <= -pintu.x) {
    // Belok masuk gang seberang, lalu hilang di baliknya.
    if (o.pos.z < pintu.z) o.pos.z += 4 * dt
    if (o.pos.z < pintu.z) return
    s.ojek = null
    s.jedaOjek = s.rng.range(...OJEK.jeda[Math.max(1, s.stat.ojek) - 1]!)
    s.versi++
    return
  }
  // Mengerem pelan-pelan waktu mau sampai.
  const jauh = o.pos.x - PARKIR_OJEK.x
  o.pos.x -= (o.fase === 'datang' ? Math.max(0.5, Math.min(7, jauh * 1.6)) : Math.min(8, 1 - jauh * 2)) * dt
  if (o.fase === 'datang' && o.pos.x <= PARKIR_OJEK.x) {
    o.pos.x = PARKIR_OJEK.x
    o.fase = 'tunggu'
    s.versi++
  }
}

/** Sudah sejauh mana satu target. */
export function capaian(s: Sim, t: Target) {
  const c = s.catatan
  switch (t.jenis) {
    case 'jual':
      return (c.terjual[t.menu!] ?? 0) + (t.sudah ?? 0)
    case 'layani':
      return c.dilayani
    case 'cepat':
      return c.cepat
    case 'jualan':
      return c.jualan + c.ojek - c.kembalian
    case 'tip':
      return c.tip
    case 'ojek':
      return c.ojekBeres
    case 'utuh':
      // Baru ketahuan setelah tutup.
      return s.fase === 'selesai' && !c.kabur && c.dilayani > 2 ? 1 : 0
  }
}

function periksaTarget(s: Sim) {
  for (const t of s.target) {
    if (t.beres || capaian(s, t) < t.n) continue
    t.beres = true
    s.uang += t.hadiah
    s.catatan.bonus += t.hadiah
    s.kejadian.push({ jenis: 'target', teks: t.teks, jumlah: t.hadiah })
    s.versi++
  }
}

/** Poin lawan naik sendiri. Susul-menyusul dikabarkan kalau bedanya sudah kelihatan. */
function majukanLomba(s: Sim) {
  const l = s.lomba
  if (!l) return
  const kini = poinLawan(l.poin, s.waktu)
  if (kini !== l.kini) {
    l.kini = kini
    s.versi++
  }
  const beda = poinKamu(s.catatan) - kini
  if (Math.abs(beda) < 15 || beda > 0 === l.unggul) return
  // Yang pertama tidak usah dikabarkan, belum ada yang disusul.
  if (l.unggul !== null) s.kejadian.push({ jenis: 'lomba', unggul: beda > 0, lawan: l.lawan })
  l.unggul = beda > 0
}

function kerjakan(s: Sim, a: Aksi) {
  const { nampan } = s.pemain
  if (a.jenis === 'kasir') terimaPesanan(s)
  else if (a.jenis === 'masak') mulaiMasak(s, a.menu!)
  else if (a.jenis === 'racik') taruhDiNampan(s, nampan, a.menu!, 'pemain')
  else if (a.jenis === 'antar') sajikan(s, a.target, nampan)
  else if (a.jenis === 'bereskan') bereskanMeja(s, a.target)
  else if (a.jenis === 'ojek') serahkanOjek(s)
  else if (a.jenis !== 'ambil') bereskanKejutan(s)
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

/** Pesanan yang belum diantar, belum dibawa pemain, dan belum diurus pelayan lain. Buat karyawan urut kedatangan, buat petunjuk pemain urut yang paling gelisah. */
function pesananTerbuka(s: Sim, selain?: Karyawan) {
  const dibawa = [...s.pemain.nampan]
  const klaim = klaimLain(s, selain)
  const hasil: { kunci: string; menu: MenuId; p: Pelanggan }[] = []
  for (const p of s.pelanggan.filter((x) => x.status === 'menunggu').sort(selain ? duluan : (a, b) => a.sabar - b.sabar)) {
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

/** Pesanan ojek yang belum dibawa pemain. Pelayan tidak mengurus ini. */
function pesananOjek(s: Sim) {
  if (s.ojek?.fase !== 'tunggu') return []
  const cocoknya = new Set(cocokOjek(s).map((c) => c.item))
  return s.ojek.pesanan.filter((o, i) => !o.diantar && !cocoknya.has(i))
}

/** Masakan yang belum ada porsinya, urut dari yang harus dimasak duluan. Ojek paling akhir karena sabarnya paling panjang. */
function perluDimasak(s: Sim) {
  const ada = [s.pemain.nampan, ...s.karyawan.map((k) => k.nampan)].flat()
  for (const t of s.tungku) for (let i = t.siap + (t.masak ? 1 : 0); i > 0; i--) ada.push(t.menu)
  const butuh = s.pelanggan.filter((p) => p.status === 'menunggu' || p.status === 'keMeja').sort(duluan).flatMap((p) => p.pesanan)
  if (s.ojek?.fase === 'tunggu') butuh.push(...s.ojek.pesanan)
  return butuh.flatMap((o) => {
    if (o.diantar || infoMenu[o.menu].cara !== 'masak') return []
    const n = ada.indexOf(o.menu)
    if (n < 0) return [o.menu]
    ada.splice(n, 1)
    return []
  })
}

/** Pesanan di balik satu kunci klaim, selama masih ditunggu. */
function pesananKe(s: Sim, kunci: string) {
  const [id, item] = kunci.split('-').map(Number)
  const p = s.pelanggan.find((x) => x.id === id)
  const o = p?.pesanan[item!]
  return p?.status === 'menunggu' && o && !o.diantar ? { p, o } : null
}

function pilihTugas(s: Sim, k: Karyawan) {
  const ke = (tugas: Tugas, tujuan: Titik2) => {
    k.tugas = tugas
    k.proses = 0
    if (jarak(k.pos, tujuan) > 0.05) k.jalur = cariJalan(s.peta, k.pos, tujuan)
  }
  const sampingMeja = (i: number): Titik2 => ({ x: MEJA[i]!.x, z: MEJA[i]!.z + 0.78 })

  if (k.peran === 'koki') {
    if (gasHabis(s)) return
    const kosong = s.tungku.filter((t) => !t.masak && t.siap < MAKS_SIAP)
    const menu =
      perluDimasak(s).find((m) => kosong.some((t) => t.menu === m)) ??
      // Tidak ada pesanan yang kurang: isi stok, dari yang paling sedikit.
      (s.fase === 'buka' ? kosong.filter((t) => t.siap < s.stat.stokKoki).sort((a, b) => a.siap - b.siap)[0]?.menu : undefined)
    if (menu) ke({ jenis: 'masak', menu }, posStasiun(menu, Z_KOKI))
    return
  }

  // Yang sudah sampai atau orangnya sudah pergi tidak perlu diingat lagi.
  k.klaim = k.klaim.filter((kunci) => pesananKe(s, kunci))
  const buka = pesananTerbuka(s, k).filter((o) => !k.klaim.includes(o.kunci))
  // Porsi yang pesanannya keburu diantar pemain dialihkan ke orang lain yang pesan menu sama, jadi tidak ada yang dobel.
  const lebih = [...k.nampan]
  for (const kunci of k.klaim) {
    const n = lebih.indexOf(pesananKe(s, kunci)!.o.menu)
    if (n >= 0) lebih.splice(n, 1)
  }
  for (const menu of lebih) {
    const n = buka.findIndex((o) => o.menu === menu)
    if (n >= 0) k.klaim.push(buka.splice(n, 1)[0]!.kunci)
  }

  // Kumpulkan dulu selama nampannya masih muat, urut dari yang didahulukan.
  const penerima = k.klaim.map((kunci) => pesananKe(s, kunci)!.p)
  // Yang buru-buru atau mulai gelisah langsung diantar begitu pesanannya sendiri terkumpul.
  const segera = penerima.find((p) => p.sifat === 'buruBuru' || p.sabar < 0.45)
  if (!k.mengantar && k.nampan.length < s.stat.muatNampan) {
    const diincar = s.karyawan.flatMap((l) => (l !== k && l.tugas?.jenis === 'ambil' ? [l.tugas.menu] : []))
    const ada = (menu: MenuId) => infoMenu[menu].cara === 'racik' || tungkuUntuk(s, menu)!.siap > diincar.filter((m) => m === menu).length
    const o = buka.find((x) => (!segera || x.p === segera) && ada(x.menu))
    if (o) {
      k.klaim.push(o.kunci)
      // Berdiri di samping, dekat piring matang, supaya tidak menumpuk dengan koki atau pelayan lain.
      const st = posStasiun(o.menu)
      ke({ jenis: 'ambil', menu: o.menu }, { x: st.x + (infoMenu[o.menu].cara === 'masak' ? 0.5 : k.id === 'pelayan1' ? -0.24 : 0.24), z: st.z })
      return
    }
  }
  if (k.nampan.length) {
    const dituju = [...new Set(s.kursi.map((x) => x.meja))].flatMap((meja) => cocok(s, meja, k.nampan, k)).sort((a, b) => duluan(a.p, b.p))[0]
    if (dituju) {
      const { meja } = s.kursi[dituju.p.kursi]!
      k.mengantar = true
      ke({ jenis: 'antar', meja }, sampingMeja(meja))
      return
    }
    // Pembelinya keburu pergi atau sudah dilayani pemain.
    k.nampan.length = 0
    s.versi++
  }
  k.mengantar = false
  k.klaim.length = 0
  const kotor = s.kursi.find((x) => x.kotor && !s.karyawan.some((l) => l !== k && l.tugas?.jenis === 'beres' && l.tugas.meja === x.meja))
  if (kotor) ke({ jenis: 'beres', meja: kotor.meja }, sampingMeja(kotor.meja))
}

function majukanKaryawan(s: Sim, k: Karyawan, dt: number) {
  if (k.peran === 'kasir') {
    const antre = antrean(s)
    // Yang sedang dilayani diselesaikan dulu. Setelah itu yang buru-buru dipanggil maju, walau bukan paling depan.
    const depan = antre.find((p) => k.proses > 0 && p.id === k.melayani) ?? antre.find((p) => p.sifat === 'buruBuru' && !p.jalur.length) ?? antre[0]
    k.melayani = depan?.id
    if (!depan || depan.jalur.length || !kursiKosong(s)) {
      k.proses = 0
      return
    }
    k.proses += dt / s.stat.lamaKasir
    if (k.proses >= 1) {
      k.proses = 0
      terimaPesanan(s, depan)
      s.versi++
    }
    return
  }

  if (ikutiJalur(k, k.laju, dt)) return
  if (!k.tugas) {
    pilihTugas(s, k)
    if (!k.tugas) {
      if (jarak(k.pos, k.rumah) > 0.3) k.jalur = cariJalan(s.peta, k.pos, k.rumah)
      else k.arah = putarKe(k.arah, Math.PI, dt * 6)
    }
    return
  }

  const g = k.tugas
  const lama = g.jenis === 'antar' ? DURASI.antar * 1.6 : g.jenis === 'beres' ? DURASI.bereskan * 1.6 : g.jenis === 'masak' ? 0.6 : infoMenu[g.menu].cara === 'racik' ? infoMenu[g.menu].durasi * 1.3 : 0.4
  // Cuma waktu mengambil makanan badannya menghadap dapur. Koki di balik konter menghadap pembeli.
  k.arah = putarKe(k.arah, g.jenis === 'ambil' ? 0 : Math.PI, dt * 10)
  k.proses += dt / lama
  if (k.proses < 1) return
  k.proses = 0
  k.tugas = null
  if (g.jenis === 'masak') mulaiMasak(s, g.menu)
  else if (g.jenis === 'beres') bereskanMeja(s, g.meja)
  else if (g.jenis === 'antar') sajikan(s, g.meja, k.nampan, k)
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
  const kasir: Tujuan = { teks: 'Ada pembeli, terima pesanannya di kasir', pos: POSISI_KASIR, atas: { x: KASIR.x, y: 1.6, z: KASIR.z } }
  const diDapur = (teks: string, menu: MenuId): Tujuan => {
    const pos = posStasiun(menu)
    return { teks, pos, atas: { x: pos.x, y: 1.75, z: DAPUR.z } }
  }
  const diMeja = (teks: string, i: number): Tujuan => ({ teks, pos: MEJA[i]!, atas: { ...MEJA[i]!, y: MEJA_MAKAN.tinggi + 0.45 } })

  const kj = s.kejutan
  if (kj && kj.fase !== 'pergi' && kj.jenis !== 'pengamen') {
    if (kj.jenis === 'gas') return { teks: 'Gas habis! Ganti tabungnya', pos: POSISI_GAS, atas: { x: GAS.x, y: 1.1, z: GAS.z } }
    if (kj.jenis === 'listrik') return { teks: 'Listrik mati! Nyalakan lagi', pos: POSISI_SEKRING, atas: { x: SEKRING.x, y: 1.95, z: SEKRING.z } }
    return { teks: 'Ada kucing nyolong! Usir!', pos: kj.pos, atas: { x: kj.pos.x, y: 0.75, z: kj.pos.z } }
  }

  // Kasir didahulukan kalau yang antre mulai gelisah.
  if (keKasir && !nampan.length && (depan.sabar < 0.5 || !menunggu)) return kasir

  let ditunggu: Tujuan | null = null
  if (!penuh) {
    // Meja sudah ada pelayannya, sedangkan ojek cuma bisa diurus pemain.
    for (const o of stat.pelayan ? [...pesananOjek(s), ...pesananTerbuka(s)] : [...pesananTerbuka(s), ...pesananOjek(s)]) {
      const m = infoMenu[o.menu]
      const t = tungkuUntuk(s, o.menu)
      if (!t) return diDapur(`Ambil ${m.nama} di dapur`, o.menu)
      if (t.siap > 0) return diDapur(`${m.nama} matang, ambil!`, o.menu)
      if (!t.masak && !stat.koki) return diDapur(`Masak ${m.nama} di dapur`, o.menu)
      ditunggu ??= diDapur(`Tunggu ${m.nama} matang`, o.menu)
    }
  }
  for (let i = 0; i < stat.jumlahMeja; i++) if (cocok(s, i, nampan).length) return diMeja(`Antar makanan ke Meja ${i + 1}`, i)
  if (s.ojek?.fase === 'tunggu' && cocokOjek(s).length) return { teks: 'Bungkus pesanan ojek di depan', pos: POSISI_OJEK, atas: { x: PARKIR_OJEK.x, y: 2.3, z: PARKIR_OJEK.z } }
  if (penuh && menunggu) return { teks: 'Nampan penuh, kosongkan dulu', pos: null }
  if (keKasir) return kasir
  if (kj?.jenis === 'pengamen' && kj.fase === 'aktif' && !kj.senang) return { teks: 'Sawer pengamennya biar pembeli betah', pos: kj.pos, atas: { x: kj.pos.x, y: 2.3, z: kj.pos.z } }
  const kotor = s.kursi.find((k) => k.kotor && !s.karyawan.some((l) => l.tugas?.jenis === 'beres' && l.tugas.meja === k.meja))
  if (kotor) return diMeja(`Bereskan Meja ${kotor.meja + 1}`, kotor.meja)
  if (ditunggu) return ditunggu
  if (s.fase === 'tutup') return { teks: s.pelanggan.some((p) => p.status !== 'pulang') ? 'Warung tutup, layani yang masih duduk' : 'Warung tutup, tinggal beres-beres meja', pos: null }
  return { teks: s.karyawan.length && s.pelanggan.length ? 'Karyawanmu lagi kerja, pantau saja' : 'Tunggu pembeli datang', pos: null }
}

/** Pengali keramaian: naik ke tengah hari, lalu turun lagi menjelang tutup. Tingginya dari upgrade promosi, bukan dari nomor hari. */
export function keramaian(ramai: number, waktu: number) {
  const t = Math.min(1, waktu / HARI.durasi)
  const lonceng = Math.sin(t * Math.PI) ** 1.5
  return (HARI.sepi + (HARI.puncak - HARI.sepi) * lonceng) * ramai
}

const RINTANGAN_MOTOR: Kotak = { x0: PARKIR_OJEK.x - 0.95, x1: PARKIR_OJEK.x + 0.95, z0: PARKIR_OJEK.z - 0.3, z1: PARKIR_OJEK.z + 0.3, tinggi: 1.6 }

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
    if (s.ojek?.fase === 'tunggu') tabrakan([RINTANGAN_MOTOR], pemain.pos, PEMAIN.badan)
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
  const suasana = SUASANA[s.suasana]
  const lokasi = LOKASI[s.lokasi]
  let ramai = keramaian(s.stat.ramai * suasana.ramai * lokasi.ramai, s.waktu)
  if (lokasi.kereta) {
    // Sepi di antara dua kereta, lalu sekaligus ramai waktu penumpangnya turun.
    const turun = lokasi.kereta.some((t) => s.waktu >= t + 5 && s.waktu < t + 15)
    ramai *= turun ? 2.7 : 0.4
    if (lokasi.kereta.some((t) => sebelumnya < t && s.waktu >= t)) s.kejadian.push({ jenis: 'kereta' })
  }
  s.jedaDatang -= dt * ramai
  // Pintu masuk ditutup sedikit lebih awal supaya tidak ada yang datang sia-sia.
  if (s.fase === 'buka' && s.jedaDatang <= 0 && s.waktu < HARI.durasi - 12) {
    // Rombongan masuk dari pintu yang sama, tapi jarak ke rombongan berikutnya jadi lebih lama.
    const jumlah = suasana.rombongan ? s.rng.int(...suasana.rombongan) : 1
    const pintu = s.rng.pick(pintuDunia(s.lokasi))
    for (let i = 0; i < jumlah; i++) if (antrean(s).length < PELANGGAN.maksAntre) datang(s, pintu, i)
    const t = (s.bintang - 1) / 4
    const { bintang1, bintang5 } = PELANGGAN.jedaDatang
    s.jedaDatang = (bintang1 + (bintang5 - bintang1) * t) * s.rng.range(0.75, 1.25) * jumlah
  }

  for (const p of s.pelanggan) majukanPelanggan(s, p, dt)
  for (const k of s.karyawan) majukanKaryawan(s, k, dt)
  majukanKejutan(s, dt)
  majukanOjek(s, dt)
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
    if (!t.masak || gasHabis(s)) continue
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

  // Harinya baru selesai kalau semua meja sudah bersih.
  if (s.fase === 'tutup' && s.pelanggan.every((p) => p.status === 'pulang') && s.ojek?.fase !== 'tunggu' && !s.kursi.some((k) => k.kotor)) {
    s.fase = 'selesai'
    s.versi++
  }
  periksaTarget(s)
  majukanLomba(s)
}
