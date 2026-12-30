import { DAPUR, STASIUN } from '../game/peta'
import type { Kejadian } from '../game/sim'
import { dengarKejadian, dunia, permainanJalan, useGame } from '../store/game'
import { useSetelan } from '../store/setelan'
import { BUNYI, buatMalam, buatMusik, derau, type NamaBunyi } from './bunyi'

const KUAT = { utama: 0.9, musik: 0.34, malam: 0.8, gemuruh: 0.035, wajan: 0.055 }
/** Jeda terpendek antara dua bunyi yang sama, supaya tidak menumpuk waktu warung ramai. */
const JEDA = 0.07

interface Mesin {
  ctx: AudioContext
  utama: GainNode
  efek: GainNode
  musik: GainNode
  wajan: GainNode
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
  m = { ctx, utama, efek: gain(ctx, 1, utama), musik: gain(ctx, 0, utama), wajan: gain(ctx, 0, utama) }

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
  void buatMalam().then((b) => lingkar(ctx, b, gain(ctx, KUAT.malam, utama)))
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

/** Makin jauh dari pemain makin pelan. */
const redam = (p: { x: number; z: number }) => {
  const { pos } = dunia.sim.pemain
  return 1 / (1 + (Math.hypot(p.x - pos.x, p.z - pos.z) / 4) ** 2)
}

function dariKejadian(k: Kejadian) {
  if (useGame.getState().layar !== 'main') return
  switch (k.jenis) {
    case 'aksi':
      if (k.aksi === 'masak') bunyikan('wajan')
      if (k.aksi === 'bereskan') bunyikan('bereskan')
      return
    case 'kembalian':
      return
    case 'puncak':
    case 'tutup':
      return bunyikan(k.jenis)
    default:
      // Uang dan masakan matang tetap harus terdengar dari mana saja.
      return bunyikan(k.jenis, k.jenis === 'bayar' || k.jenis === 'matang' || k.jenis === 'kabur' ? Math.max(0.55, redam(k.pos)) : redam(k.pos))
  }
}

let jalanKaki = 0
let desisLalu = -1

/** Dipanggil tiap frame: langkah kaki dan desis wajan mengikuti keadaan warung. */
export function perbaruiSuara(dt: number) {
  if (!m) return
  const jalan = permainanJalan()
  let target = 0
  if (jalan) {
    const { sim } = dunia
    for (const t of sim.tungku) if (t.masak) target += (t.menu === 'bakso' ? 0.35 : 1) * redam({ x: STASIUN.find((s) => s.menu === t.menu)!.x, z: DAPUR.z })
    jalanKaki += sim.pemain.laju * dt
    if (jalanKaki > 0.68) {
      jalanKaki = 0
      bunyikan('langkah', 0.5)
    }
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
    useSetelan.subscribe((s, l) => {
      if (s.suara !== l.suara || s.musik !== l.musik) {
        bangunkan()
        terapkan()
      }
    }),
    useGame.subscribe((s, l) => {
      if (s.layar === 'rekap' && l.layar !== 'rekap') bunyikan('rekap')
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
