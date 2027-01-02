import { DAPUR, STASIUN } from '../game/peta'
import type { Kejadian } from '../game/sim'
import { posisiPenceloteh, type OcehanTampil } from '../game/celoteh'
import { ID_OJEK } from '../game/sim'
import { dengarCeloteh } from '../store/celoteh'
import { dengarKejadian, dunia, permainanJalan, useGame } from '../store/game'
import { useSetelan } from '../store/setelan'
import { buatBeruntun, LAMA_TERBANG } from '../lib/rasa'
import { SUASANA, type KejutanId } from '../config'
import { derasHujan } from '../game/hari'
import { BUNYI, buatHujan, buatMalam, buatMusik, derau, nadaSaji, ucap, type NamaBunyi } from './bunyi'

const KUAT = { utama: 0.9, musik: 0.34, malam: 0.8, gemuruh: 0.035, wajan: 0.055, hujan: 0.62, celoteh: 0.65 }
/** Jeda terpendek antara dua bunyi yang sama, supaya tidak menumpuk waktu warung ramai. */
const JEDA = 0.07

interface Mesin {
  ctx: AudioContext
  utama: GainNode
  efek: GainNode
  musik: GainNode
  wajan: GainNode
  malam: GainNode
  hujan: GainNode
}

let m: Mesin | null = null
const terakhir = new Map<NamaBunyi, number>()

function lingkar(ctx: AudioContext, buffer: AudioBuffer, out: AudioNode) {
  const s = ctx.createBufferSource()
  s.buffer = buffer
  s.loop = true
  s.connect(out)
  s.start()
}

const gain = (ctx: AudioContext, v: number, out: AudioNode) => {
  const g = ctx.createGain()
  g.gain.value = v
  g.connect(out)
  return g
}

/** Browser baru mengizinkan suara setelah pemain menyentuh layar atau menekan tombol. */
function bangunkan() {
  if (!useSetelan.getState().suara || document.hidden) return
  if (m) {
    if (m.ctx.state !== 'running') void m.ctx.resume().catch(() => {})
    return
  }
  if (typeof AudioContext === 'undefined') return
  const ctx = new AudioContext({ latencyHint: 'interactive' })
  // Pembatas di ujung, jadi banyak bunyi bersamaan tidak pecah.
  const batas = ctx.createDynamicsCompressor()
  batas.threshold.value = -10
  batas.ratio.value = 8
  batas.connect(ctx.destination)
  const utama = gain(ctx, KUAT.utama, batas)
  m = { ctx, utama, efek: gain(ctx, 1, utama), musik: gain(ctx, 0, utama), wajan: gain(ctx, 0, utama), malam: gain(ctx, KUAT.malam, utama), hujan: gain(ctx, 0, utama) }

  // Desis wajan dan gemuruh kota memakai derau yang sama dengan saringan berbeda.
  const saring = (jenis: BiquadFilterType, f: number, out: AudioNode) => {
    const b = ctx.createBiquadFilter()
    b.type = jenis
    b.frequency.value = f
    b.Q.value = 0.5
    b.connect(out)
    lingkar(ctx, derau(ctx), b)
  }
  saring('bandpass', 5200, m.wajan)
  saring('lowpass', 240, gain(ctx, KUAT.gemuruh, utama))
  void buatMalam().then((b) => lingkar(ctx, b, m!.malam))
  void buatHujan().then((b) => lingkar(ctx, b, m!.hujan))
  void buatMusik().then((b) => {
    lingkar(ctx, b, m!.musik)
    terapkan()
  })
  void ctx.resume().catch(() => {})
}

function terapkan() {
  const { suara, musik } = useSetelan.getState()
  if (!m) return
  m.musik.gain.setTargetAtTime(musik ? KUAT.musik : 0, m.ctx.currentTime, 0.4)
  if (!suara || document.hidden) void m.ctx.suspend().catch(() => {})
  else void m.ctx.resume().catch(() => {})
}

export function bunyikan(nama: NamaBunyi, kuat = 1) {
  if (!m || m.ctx.state !== 'running' || kuat < 0.03) return
  const t = m.ctx.currentTime
  if (t - (terakhir.get(nama) ?? -1) < JEDA) return
  terakhir.set(nama, t)
  const g = gain(m.ctx, kuat, m.efek)
  BUNYI[nama](m.ctx, g, t + 0.005)
  setTimeout(() => g.disconnect(), 2500)
}

/** Piring berbunyi waktu mendarat, bukan waktu dilepas. Beberapa piring sekaligus dibunyikan berurutan. */
const beruntun = buatBeruntun()
let sajiLalu = 0
function bunyiSaji(pemain: boolean, kuat: number) {
  if (!m || m.ctx.state !== 'running' || kuat < 0.03) return
  const t = Math.max(m.ctx.currentTime + LAMA_TERBANG, sajiLalu + JEDA)
  // Antrean yang menumpuk tidak ada gunanya dibunyikan belakangan.
  if (t > m.ctx.currentTime + LAMA_TERBANG + JEDA * 6) return
  sajiLalu = t
  const g = gain(m.ctx, kuat, m.efek)
  BUNYI.saji(m.ctx, g, t)
  if (pemain) nadaSaji(m.ctx, g, t, beruntun(t))
  setTimeout(() => g.disconnect(), 2500)
}

/** Makin jauh dari pemain makin pelan. */
const redam = (p: { x: number; z: number }) => {
  const { pos } = dunia.sim.pemain
  return 1 / (1 + (Math.hypot(p.x - pos.x, p.z - pos.z) / 4) ** 2)
}

/** Nada suara karyawan. Pembeli dapat nadanya dari wajahnya, jadi orang yang sama suaranya selalu sama. */
const NADA_KARYAWAN: Record<string, number> = { koki: 138, kasir: 285, pelayan1: 330, pelayan2: 178 }
const NADA_KHUSUS: Record<string, number> = { pakBudi: 128, buSri: 262, buruBuru: 172, anakKos: 205, vlogger: 350, [ID_OJEK]: 158 }

function nadaSuara(siapa: OcehanTampil['siapa']) {
  if (typeof siapa === 'string') return NADA_KARYAWAN[siapa] ?? 220
  const tampang = siapa === ID_OJEK ? ID_OJEK : (dunia.sim.pelanggan.find((p) => p.id === siapa)?.tampang ?? 0)
  return NADA_KHUSUS[tampang] ?? 150 + (((Number(tampang) || 0) * 67) % 13) * 17
}

function dariCeloteh(o: OcehanTampil) {
  const pos = posisiPenceloteh(dunia.sim, o.siapa)
  if (!m || m.ctx.state !== 'running' || !pos) return
  const g = gain(m.ctx, KUAT.celoteh * redam(pos), m.efek)
  const lama = ucap(m.ctx, g, m.ctx.currentTime + 0.02, o.teks, nadaSuara(o.siapa), o.rasa)
  setTimeout(() => g.disconnect(), lama * 1000 + 300)
}

function dariKejadian(k: Kejadian) {
  if (useGame.getState().layar !== 'main') return
  switch (k.jenis) {
    case 'aksi':
      if (k.aksi === 'masak') bunyikan('wajan')
      if (k.aksi === 'bereskan') bunyikan('bereskan')
      return
    case 'kembalian':
    case 'biaya':
    case 'ulasan':
    case 'ojekBatal':
      return
    case 'saji':
      return bunyiSaji(k.siapa === 'pemain', redam(k.pos))
    case 'lomba':
      return bunyikan(k.unggul ? 'puas' : 'kabur', 1.6)
    case 'puncak':
    case 'tutup':
    case 'kereta':
    case 'target':
      return bunyikan(k.jenis)
    case 'pencapaian':
      return bunyikan('target')
    case 'ojek':
      return bunyikan('bayar')
    case 'ojekDatang':
      return bunyikan('klakson')
    case 'kejutan':
      return bunyikan(BUNYI_KEJUTAN[k.kejutan][k.beres ? 1 : 0])
    default:
      // Uang dan masakan matang tetap harus terdengar dari mana saja.
      return bunyikan(k.jenis, k.jenis === 'bayar' || k.jenis === 'matang' || k.jenis === 'kabur' ? Math.max(0.55, redam(k.pos)) : redam(k.pos))
  }
}

/** [waktu muncul, waktu dibereskan] */
const BUNYI_KEJUTAN: Record<KejutanId, [NamaBunyi, NamaBunyi]> = { gas: ['gas', 'nyala'], listrik: ['padam', 'nyala'], kucing: ['meong', 'meong'], pengamen: ['genjreng', 'tip'] }

let jalanKaki = 0
let petikan = 0
let hujanLalu = -1
let desisLalu = -1

/** Dipanggil tiap frame: langkah kaki dan desis wajan mengikuti keadaan warung. */
export function perbaruiSuara(dt: number) {
  if (!m) return
  const jalan = permainanJalan()
  let target = 0
  if (jalan) {
    const { sim } = dunia
    for (const t of sim.tungku) if (t.masak && sim.kejutan?.jenis !== 'gas') target += (t.menu === 'bakso' ? 0.35 : 1) * redam({ x: STASIUN.find((s) => s.menu === t.menu)!.x, z: DAPUR.z })
    jalanKaki += sim.pemain.laju * dt
    if (jalanKaki > 0.68) {
      jalanKaki = 0
      bunyikan('langkah', 0.5)
    }
    const k = sim.kejutan
    if (k?.jenis === 'pengamen' && k.fase === 'aktif' && (petikan += dt) > 0.86) {
      petikan = 0
      bunyikan('genjreng', redam(k.pos))
    }
  }
  // Hujan tetap terdengar pelan di balik menu, dan jangkriknya diam.
  const { sim } = dunia
  const hujan = SUASANA[sim.suasana].hujan ? derasHujan(sim.suasana, sim.waktu) * (jalan ? 1 : 0.45) : 0
  if (Math.abs(hujan - hujanLalu) > 0.02 || (hujan === 0 && hujanLalu > 0)) {
    hujanLalu = hujan
    m.hujan.gain.setTargetAtTime(hujan * KUAT.hujan, m.ctx.currentTime, 0.6)
    m.malam.gain.setTargetAtTime(KUAT.malam * (1 - Math.min(1, hujan * 1.5)), m.ctx.currentTime, 0.6)
  }
  target = Math.min(1.5, target) * KUAT.wajan
  if (Math.abs(target - desisLalu) < 0.0015) return
  desisLalu = target
  m.wajan.gain.setTargetAtTime(target, m.ctx.currentTime, 0.12)
}

/** Sambungkan suara ke permainan. Dipasang sekali di App. */
export function pasangSuara() {
  const klik = (e: MouseEvent) => {
    if (e.target instanceof Element && e.target.closest('button:not([data-aksi])')) bunyikan('klik')
  }
  addEventListener('pointerdown', bangunkan, true)
  addEventListener('pointerup', bangunkan, true)
  addEventListener('keydown', bangunkan, true)
  addEventListener('click', klik)
  document.addEventListener('visibilitychange', terapkan)
  const lepas = [
    dengarKejadian(dariKejadian),
    dengarCeloteh(dariCeloteh),
    useSetelan.subscribe((s, l) => {
      if (s.suara !== l.suara || s.musik !== l.musik) {
        bangunkan()
        terapkan()
      }
    }),
    useGame.subscribe((s, l) => {
      if ((s.layar === 'rekap' && l.layar !== 'rekap') || (s.layar === 'tamat' && l.layar !== 'tamat')) bunyikan('rekap')
      if (s.belanja > l.belanja && s.layar === l.layar) bunyikan('beli')
    }),
  ]
  return () => {
    removeEventListener('pointerdown', bangunkan, true)
    removeEventListener('pointerup', bangunkan, true)
    removeEventListener('keydown', bangunkan, true)
    removeEventListener('click', klik)
    document.removeEventListener('visibilitychange', terapkan)
    for (const f of lepas) f()
  }
}
