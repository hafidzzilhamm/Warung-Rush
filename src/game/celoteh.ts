import { SUASANA, type MenuId, type SifatId } from '../config'
import type { Rng } from '../lib/rng'
import { ID_OJEK, infoMenu, type Kejadian, type Pelanggan, type Sim } from './sim'
import type { Titik2 } from './peta'

/** Siapa ngomong apa. Di sini cuma memilih kalimatnya, suaranya di audio dan balonnya di ui. */

export type Rasa = 'biasa' | 'senang' | 'marah'
export interface Ocehan {
  /** Nomor pembeli, ID_OJEK, atau id karyawan. */
  siapa: number | string
  teks: string
  rasa: Rasa
}

/** Dari jarak segini masih kedengaran. */
const DENGAR = 9
const MAKS_BARENGAN = 2
/** Jeda antar ocehan, dan jeda untuk orang yang sama. */
const JEDA = 1.3
const JEDA_ORANG = 9

const SAPA: Record<SifatId, string[]> = {
  biasa: ['Permisi, mau pesan!', 'Wih, wangi banget', 'Halo, masih buka kan?', 'Pesan ya, Kak!'],
  buruBuru: ['Cepetan ya, Kak!', 'Aduh, udah telat nih', 'Bisa cepat nggak?'],
  anakKos: ['Yang paling murah apa?', 'Akhir bulan nih, Kak', 'Bisa ngutang nggak?'],
  vlogger: ['Halo guys, balik lagi!', 'Jangan lupa subscribe!', 'Kita review ya, guys'],
  langganan: ['Biasa ya, Kak!', 'Kayak kemarin aja', 'Kangen masakan sini'],
}
const TUNGGU = ['Laper nih...', 'Kira-kira masih lama?', 'Wangi amat dari dapur', 'Enaknya makan apa besok?', 'Tempatnya asyik ya']
const TUNGGU_DINGIN = ['Hujannya awet ya', 'Enak nih, hujan-hujan makan', 'Untung bawa payung']
const RESAH = ['Pesananku mana, ya?', 'Kok lama banget sih', 'Halo? Aku masih di sini', 'Perutku udah bunyi nih']
const MAKAN = ['Hmm, enak banget!', 'Sambalnya nendang!', 'Nambah boleh nggak?', 'Pas banget bumbunya', 'Nyam nyam nyam']
const TERIMA = ['Asyik, datang juga!', 'Wah, makasih!', 'Yes, makan!', 'Kelihatannya enak!']
const PAMIT = ['Kenyang! Makasih ya', 'Besok ke sini lagi', 'Mantap, Kak!', 'Juara deh warungnya']
const KABUR = ['Ah, kelamaan!', 'Udah, pindah aja!', 'Kapok deh nunggunya']

const LOKASI: Record<Sim['lokasi'], string[]> = {
  tenda: ['Rame juga gang sini', 'Parkir di mana tadi, ya?'],
  pantai: ['Anginnya enak ya', 'Habis ini ke pantai yuk', 'Kakiku masih banyak pasir'],
  stasiun: ['Keretaku jam berapa, ya?', 'Mumpung keretanya telat', 'Tiketku di mana, ya?'],
}

const KARYAWAN = {
  koki: ['Osreng, osreng!', 'Api besar, rasa besar!', 'Cobain dulu ah, sedikit', 'Bumbunya jangan pelit'],
  pelayan: ['Permisi, permisi!', 'Meja mana lagi ya?', 'Semangat, semangat!', 'Kakiku kuat kok!'],
  kasir: ['Silakan, antre di sini', 'Ada uang pas, Kak?', 'Yuk, siapa berikutnya?', 'Struknya jangan hilang ya'],
}
const LISTRIK = ['Eh, kok gelap?', 'Siapa matiin lampu?', 'Waduh, mati lampu!']
const NONTON = ['Tarik, Mang!', 'Lagu favoritku nih!', 'Suaranya boleh juga']

const jarak = (a: Titik2, b: Titik2) => Math.hypot(a.x - b.x, a.z - b.z)
const kecil = (m: MenuId) => infoMenu[m].nama

export function posisiPenceloteh(s: Sim, siapa: Ocehan['siapa']): Titik2 | undefined {
  if (siapa === ID_OJEK) return s.ojek?.pos
  return (typeof siapa === 'number' ? s.pelanggan.find((p) => p.id === siapa) : s.karyawan.find((k) => k.id === siapa))?.pos
}

/** Pembeli yang paling dekat dengan tempat kejadian. */
function terdekat(s: Sim, pos: Titik2, pilih: (p: Pelanggan) => boolean) {
  let juara: Pelanggan | undefined
  for (const p of s.pelanggan) if (pilih(p) && jarak(p.pos, pos) < (juara ? jarak(juara.pos, pos) : 2.5)) juara = p
  return juara
}

/** Komentar untuk satu kejadian. Tidak semua kejadian dikomentari, biar tidak cerewet. */
export function tanggapan(k: Kejadian, s: Sim, r: Rng): Ocehan | null {
  const karyawan = (peran: string) => s.karyawan.find((x) => x.peran === peran)
  const orang = (p: { id: number | string } | undefined, daftar: string[], rasa: Rasa, peluang = 1): Ocehan | null => (p && r.chance(peluang) ? { siapa: p.id, teks: r.pick(daftar), rasa } : null)
  switch (k.jenis) {
    case 'bayar':
      return orang(karyawan('kasir'), ['Makasih, ditunggu ya!', 'Siap, segera dibuat!', 'Oke, silakan duduk'], 'senang', 0.45)
    case 'matang':
      return orang(karyawan('koki'), [`${kecil(k.menu)} siap!`, `Angkat ${kecil(k.menu)}nya!`, 'Matang, matang!'], 'senang', 0.35)
    case 'saji':
      if (k.siapa !== 'pemain' && r.chance(0.35)) return orang(s.karyawan.find((x) => x.id === k.siapa), ['Silakan dinikmati!', `Ini ${kecil(k.menu)}nya`, 'Awas, panas ya'], 'senang')
      return k.pelanggan === ID_OJEK ? orang({ id: ID_OJEK }, ['Sip, makasih!', 'Oke, meluncur!'], 'senang') : orang(s.pelanggan.find((p) => p.id === k.pelanggan), TERIMA, 'senang', 0.6)
    case 'puas':
      return orang(terdekat(s, k.pos, (p) => p.status !== 'antre'), PAMIT, 'senang', 0.6)
    case 'kabur':
      return orang(terdekat(s, k.pos, (p) => p.suasana === 'marah'), KABUR, 'marah')
    case 'ojekDatang':
      return s.ojek ? { siapa: ID_OJEK, teks: r.pick(['Ojek! Pesanan online ya', 'Permisi, ambil pesanan']), rasa: 'biasa' } : null
    case 'ojekBatal':
      return { siapa: ID_OJEK, teks: 'Kelamaan, saya tinggal!', rasa: 'marah' }
    case 'kejutan': {
      if (k.kejutan === 'gas') return orang(karyawan('koki'), k.beres ? ['Nah, nyala lagi!'] : ['Waduh, gasnya habis!'], k.beres ? 'senang' : 'marah')
      const penonton = terdekat(s, s.pemain.pos, (p) => p.status === 'menunggu' || p.status === 'makan') ?? s.pelanggan.find((p) => p.status === 'menunggu' || p.status === 'makan')
      if (k.kejutan === 'listrik') return orang(penonton, k.beres ? ['Nah, terang lagi!', 'Horee, nyala!'] : LISTRIK, k.beres ? 'senang' : 'biasa')
      if (k.kejutan === 'kucing') return k.beres ? null : orang(penonton, ['Eh, ada kucing!', 'Ih, lucunya si Oren'], 'senang')
      return k.beres ? null : orang(penonton, NONTON, 'senang')
    }
    default:
      return null
  }
}

/** Obrolan iseng waktu tidak ada kejadian apa-apa. */
export function basaBasi(s: Sim, r: Rng, boleh: (siapa: Ocehan['siapa'], pos: Titik2) => boolean): Ocehan | null {
  const calon: Ocehan[] = []
  for (const p of s.pelanggan) {
    if (p.jalan || !boleh(p.id, p.pos)) continue
    if (p.status === 'antre') calon.push({ siapa: p.id, teks: r.pick(SAPA[p.sifat]), rasa: 'biasa' })
    else if (p.status === 'menunggu') calon.push(p.sabar < 0.4 ? { siapa: p.id, teks: r.pick(RESAH), rasa: 'marah' } : { siapa: p.id, teks: r.pick([...TUNGGU, ...LOKASI[s.lokasi], ...(SUASANA[s.suasana].hujan ? TUNGGU_DINGIN : [])]), rasa: 'biasa' })
    else if (p.status === 'makan') calon.push({ siapa: p.id, teks: r.pick(MAKAN), rasa: 'senang' })
  }
  for (const k of s.karyawan) if (boleh(k.id, k.pos)) calon.push({ siapa: k.id, teks: r.pick(KARYAWAN[k.peran]), rasa: 'biasa' })
  return calon.length ? r.pick(calon) : null
}

/** Balon tetap tampil cukup lama untuk dibaca. */
export const lamaBaca = (teks: string) => 1.5 + teks.length * 0.05

export interface OcehanTampil extends Ocehan {
  nomor: number
  sisa: number
}

/** Mengatur giliran bicara: paling banyak dua orang bersamaan, dan orang yang sama tidak nyerocos terus. */
export function buatPenceloteh(r: Rng) {
  let daftar: OcehanTampil[] = []
  const terakhir = new Map<Ocehan['siapa'], number>()
  let waktu = 0
  let bolehLagi = 0
  let iseng = 3
  let nomor = 0
  const terdengar = (s: Sim, siapa: Ocehan['siapa']) => {
    const pos = posisiPenceloteh(s, siapa)
    return pos !== undefined && jarak(pos, s.pemain.pos) < DENGAR
  }
  const ucap = (o: Ocehan | null, s: Sim): OcehanTampil | null => {
    if (!o || waktu < bolehLagi || daftar.length >= MAKS_BARENGAN || waktu - (terakhir.get(o.siapa) ?? -99) < (o.rasa === 'marah' ? 4 : JEDA_ORANG) || !terdengar(s, o.siapa)) return null
    const baru = { ...o, nomor: nomor++, sisa: lamaBaca(o.teks) }
    daftar = [...daftar, baru]
    terakhir.set(o.siapa, waktu)
    bolehLagi = waktu + JEDA
    return baru
  }
  return {
    get daftar() {
      return daftar
    },
    dengar: (k: Kejadian, s: Sim) => ucap(tanggapan(k, s, r), s),
    maju(dt: number, s: Sim) {
      waktu += dt
      for (const o of daftar) o.sisa -= dt
      if (daftar.some((o) => o.sisa <= 0 || !posisiPenceloteh(s, o.siapa))) daftar = daftar.filter((o) => o.sisa > 0 && posisiPenceloteh(s, o.siapa))
      if ((iseng -= dt) > 0) return null
      iseng = r.range(4, 8)
      return ucap(basaBasi(s, r, (siapa, pos) => jarak(pos, s.pemain.pos) < 6.5 && waktu - (terakhir.get(siapa) ?? -99) > JEDA_ORANG * 2), s)
    },
    diam() {
      daftar = []
      terakhir.clear()
      iseng = 3
    },
  }
}
