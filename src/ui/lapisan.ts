import { Vector3, type Camera } from 'three'
import { HARI } from '../config'
import { ID_OJEK } from '../game/sim'
import { dunia } from '../store/game'
import { posisiPenceloteh, type Ocehan } from '../game/celoteh'
import { susunBalon, tempatOcehan, type Balon, type Kotak } from './susun'

/** Elemen HTML yang ditempel ke dunia 3D. Diperbarui langsung tiap frame tanpa render React. */
export const gelembung = new Map<number, { el: HTMLElement; lebar: number; tinggi: number }>()
/** Balon ocehan, menurut nomor urutnya. */
export const balonOcehan = new Map<number, { el: HTMLElement; siapa: Ocehan['siapa']; lebar: number; tinggi: number }>()
/** Satu garis bisa mewakili semeja. Yang ditampilkan yang paling tidak sabar. */
export const barSabar = new Set<{ ids: readonly number[]; el: HTMLElement }>()
/** Tepi bawah kartu di bagian atas layar. Balon tidak boleh masuk ke situ. */
export const batasLayar = { atas: 130 }
export const cincinAksi: { el: SVGCircleElement | null } = { el: null }

export const fpsLayar: { el: HTMLElement | null } = { el: null }
export const jamHari: { teks: HTMLElement | null; isi: HTMLElement | null } = { teks: null, isi: null }

/** Waktu simulasi jadi jam dinding, dibulatkan ke 10 menit. */
function jamDinding(waktu: number) {
  const menit = Math.floor((HARI.jamBuka + Math.min(1, waktu / HARI.durasi) * (HARI.jamTutup - HARI.jamBuka)) * 6) * 10
  return `${Math.floor(menit / 60)}.${String(menit % 60).padStart(2, '0')}`
}

export interface Melayang {
  el: HTMLElement
  x: number
  y: number
  z: number
  lahir: number
}
export const melayang = new Set<Melayang>()

const v = new Vector3()
const TINGGI_KEPALA = 1.92

function proyeksi(camera: Camera, x: number, y: number, z: number, w: number, h: number) {
  v.set(x, y, z).project(camera)
  return v.z < 1 && v.z > -1 ? { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h } : null
}

let terakhir: { camera: Camera; w: number; h: number } | null = null

/** Titik di dunia jadi titik di panggung, menurut kamera di frame terakhir. Null kalau ada di belakang kamera. */
export const titikLayar = (x: number, y: number, z: number) => terakhir && proyeksi(terakhir.camera, x, y, z, terakhir.w, terakhir.h)

/** Pembeli, atau driver ojek yang sedang menunggu. */
function cari(id: number) {
  const { ojek, pelanggan } = dunia.sim
  if (id !== ID_OJEK) return pelanggan.find((x) => x.id === id)
  return ojek ? { pos: ojek.pos, sabar: ojek.sabar, status: 'ojek' as const, jalan: false, pesanan: ojek.pesanan } : undefined
}

const warnaSabar = (s: number) => (s > 0.5 ? '#46d17a' : s > 0.25 ? '#ffb52e' : '#ff4b3a')

export function perbaruiLapisan(camera: Camera, w: number, h: number) {
  terakhir = { camera, w, h }
  const { sim } = dunia
  const { pemain } = sim
  const depan = sim.pelanggan.find((p) => p.status === 'antre')
  const daftar: Balon[] = []
  let ramai = 0
  for (const [id, g] of gelembung) {
    const p = cari(id)
    const t = p && proyeksi(camera, p.pos.x, p.status === 'ojek' ? 2.05 : p.status === 'menunggu' ? TINGGI_KEPALA - 0.05 : TINGGI_KEPALA, p.pos.z, w, h)
    const jauh = p ? Math.hypot(camera.position.x - p.pos.x, camera.position.z - p.pos.z) : 99
    // Yang masih berjalan ke antrean belum perlu dilayani.
    if (!p || !t || (p.status === 'antre' && p.jalan) || t.x < -80 || t.x > w + 80 || t.y > h || jauh > 15) continue
    if (p.status !== 'antre') ramai++
    const dekat = Math.hypot(pemain.pos.x - p.pos.x, pemain.pos.z - p.pos.z)
    const dibawa = p.status !== 'antre' && p.pesanan.some((o) => !o.diantar && pemain.nampan.includes(o.menu))
    // Kalau sudah ada kasir, yang antre tidak perlu kamu urus.
    const penting = p.status === 'antre' ? p === depan && !sim.stat.kasir : dibawa || dekat < (p.status === 'ojek' ? 3.5 : 2.2)
    // Mengecil sedikit kalau jauh, tapi tidak pernah sampai susah dibaca.
    daftar.push({ id, x: t.x, y: t.y, jauh, skala: Math.max(0.78, Math.min(1, 6.5 / jauh)), lebar: g.lebar, tinggi: g.tinggi, penting, tadiPenuh: g.el.dataset.bentuk === 'penuh' })
  }
  const terisi: Kotak[] = []
  const letak = susunBalon(daftar, batasLayar.atas, 4, w - 4, ramai <= 3, terisi)
  for (const [id, { el }] of gelembung) {
    const l = letak.get(id)
    if (!l) {
      el.style.visibility = 'hidden'
      continue
    }
    const b = daftar.find((x) => x.id === id)!
    if (el.dataset.bentuk !== l.bentuk) el.dataset.bentuk = l.bentuk
    el.style.visibility = 'visible'
    el.style.zIndex = String(100 - Math.round(b.jauh * 4))
    el.style.transform = `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px) translate(-50%, -100%) scale(${b.skala.toFixed(3)})`
  }
  for (const { el, siapa, lebar, tinggi } of balonOcehan.values()) {
    const pos = posisiPenceloteh(sim, siapa)
    const t = pos && proyeksi(camera, pos.x, TINGGI_KEPALA + (siapa === ID_OJEK ? 0.13 : 0), pos.z, w, h)
    // Yang tidak kebagian tempat tetap kedengaran, cuma balonnya tidak ditampilkan.
    const l = t && t.y < h ? tempatOcehan(t.x, t.y, lebar, tinggi, terisi, batasLayar.atas, 4, w - 4) : null
    el.style.visibility = l ? 'visible' : 'hidden'
    if (l) el.style.transform = `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px) translate(-50%, -100%)`
  }
  for (const { ids, el } of barSabar) {
    let s = 1
    for (const id of ids) s = Math.min(s, Math.max(0, cari(id)?.sabar ?? 0))
    el.style.transform = `scaleX(${s.toFixed(3)})`
    el.style.backgroundColor = warnaSabar(s)
  }
  if (cincinAksi.el) cincinAksi.el.style.strokeDashoffset = String(101 - sim.proses * 101)
  if (jamHari.teks) {
    const teks = sim.fase === 'buka' ? jamDinding(sim.waktu) : 'Tutup'
    if (jamHari.teks.textContent !== teks) jamHari.teks.textContent = teks
  }
  if (jamHari.isi) jamHari.isi.style.transform = `scaleX(${Math.min(1, sim.waktu / HARI.durasi).toFixed(3)})`
  const kini = performance.now()
  for (const m of melayang) {
    const u = (kini - m.lahir) / 1500
    const t = proyeksi(camera, m.x, m.y + u * 0.7, m.z, w, h)
    m.el.style.opacity = t ? String(Math.min(1, 2.4 * (1 - u))) : '0'
    if (t) m.el.style.transform = `translate(${t.x}px, ${Math.max(batasLayar.atas + 14, t.y)}px) translate(-50%, -50%)`
  }
}
