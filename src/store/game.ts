import { create } from 'zustand'
import type { MenuId } from '../config'
import { KURSI, MEJA, MEJA_MAKAN } from '../game/peta'
import { buatSim, kosongkanNampan, type Kejadian, type Sim, type StatusPelanggan } from '../game/sim'

export interface TampilPelanggan {
  id: number
  tampang: number
  status: StatusPelanggan
  meja: number
  pesanan: { menu: MenuId; diantar: boolean }[]
}

export interface Sajian {
  kunci: string
  menu: MenuId
  pos: [number, number, number]
}

interface GameState {
  uang: number
  bintang: number
  terlayani: number
  nampan: MenuId[]
  pelanggan: TampilPelanggan[]
  sajian: Sajian[]
  /** Id kursi yang masih ada piring kotornya. */
  kotor: number[]
  aksi: { label: string; menu?: MenuId } | null
  tujuan: string
  ikon: Partial<Record<MenuId, string>>
  setIkon(ikon: Partial<Record<MenuId, string>>): void
}

/** Simulasi yang sedang jalan. Berubah tiap frame, jadi dibaca langsung, bukan lewat React. */
export const dunia: { sim: Sim } = { sim: buatSim(Date.now() % 100000) }

export const useGame = create<GameState>((set) => ({
  uang: 0,
  bintang: dunia.sim.bintang,
  terlayani: 0,
  nampan: [],
  pelanggan: [],
  sajian: [],
  kotor: [],
  aksi: null,
  tujuan: dunia.sim.tujuan.teks,
  ikon: {},
  setIkon: (ikon) => set({ ikon }),
}))

let versi = -1

/** Salin keadaan simulasi ke store, hanya kalau memang ada yang berubah. */
export function sinkron() {
  const { sim } = dunia
  if (sim.versi === versi) return
  versi = sim.versi
  const sajian: Sajian[] = []
  for (const p of sim.pelanggan) {
    if (p.status !== 'menunggu' && p.status !== 'makan') continue
    const k = sim.kursi[p.kursi]!
    const m = MEJA[k.meja]!
    const sisi = Math.sign(KURSI[k.id % 2]!.dx)
    p.pesanan.forEach((o, i) => {
      if (o.diantar) sajian.push({ kunci: `${p.id}-${i}`, menu: o.menu, pos: [m.x + sisi * 0.27, MEJA_MAKAN.tinggi, m.z + (p.pesanan.length === 1 ? 0 : (i - (p.pesanan.length - 1) / 2) * 0.27)] })
    })
  }
  useGame.setState({
    uang: sim.uang,
    bintang: sim.bintang,
    terlayani: sim.terlayani,
    nampan: [...sim.pemain.nampan],
    pelanggan: sim.pelanggan.map((p) => ({ id: p.id, tampang: p.tampang, status: p.status, meja: p.kursi >= 0 ? sim.kursi[p.kursi]!.meja : -1, pesanan: p.pesanan.map((o) => ({ ...o })) })),
    sajian,
    kotor: sim.kursi.filter((k) => k.kotor).map((k) => k.id),
    aksi: sim.aksi ? { label: sim.aksi.label, menu: sim.aksi.menu } : null,
    tujuan: sim.tujuan.teks,
  })
}

export function buangIsiNampan() {
  kosongkanNampan(dunia.sim)
}

type Pendengar = (k: Kejadian) => void
const pendengar = new Set<Pendengar>()

/** Dengarkan kejadian sekali lewat: bayar, tip, matang, pembeli kabur. */
export function dengarKejadian(fn: Pendengar) {
  pendengar.add(fn)
  return () => void pendengar.delete(fn)
}

export function siarkanKejadian() {
  for (const k of dunia.sim.kejadian.splice(0)) for (const fn of pendengar) fn(k)
}
