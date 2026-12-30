import { BATAS, type Kotak, type Titik2 } from './peta'

const SEL = 0.25
const NX = Math.round((BATAS.x1 - BATAS.x0) / SEL) + 1
const NZ = Math.round((BATAS.z1 - BATAS.z0) / SEL) + 1

export interface Peta {
  rintangan: readonly Kotak[]
  tertutup: Uint8Array
}

const kena = (r: readonly Kotak[], x: number, z: number, radius: number) => r.some((k) => x > k.x0 - radius && x < k.x1 + radius && z > k.z0 - radius && z < k.z1 + radius)

const RADIUS = 0.22

export function buatPeta(rintangan: readonly Kotak[]): Peta {
  const tertutup = new Uint8Array(NX * NZ)
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) tertutup[j * NX + i] = kena(rintangan, BATAS.x0 + i * SEL, BATAS.z0 + j * SEL, RADIUS) ? 1 : 0
  return { rintangan, tertutup }
}

const jepit = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)

/** Sel kosong terdekat dari sebuah titik. */
function selDekat(p: Peta, t: Titik2) {
  const ci = jepit(Math.round((t.x - BATAS.x0) / SEL), 0, NX - 1)
  const cj = jepit(Math.round((t.z - BATAS.z0) / SEL), 0, NZ - 1)
  for (let r = 0; r < 12; r++) {
    let best = -1
    let jarak = Infinity
    for (let j = cj - r; j <= cj + r; j++) {
      for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || j < 0 || i >= NX || j >= NZ || p.tertutup[j * NX + i]) continue
        const d = (i - ci) ** 2 + (j - cj) ** 2
        if (d < jarak) {
          jarak = d
          best = j * NX + i
        }
      }
    }
    if (best >= 0) return best
  }
  return cj * NX + ci
}

/** Garis lurus antara dua titik bebas rintangan. */
function lurus(p: Peta, a: Titik2, b: Titik2) {
  const L = Math.hypot(b.x - a.x, b.z - a.z)
  const n = Math.ceil(L / 0.1)
  for (let i = 1; i < n; i++) if (kena(p.rintangan, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, RADIUS - 0.02)) return false
  return true
}

/** A* di atas grid, lalu tikungannya diluruskan. Titik awal tidak ikut di hasilnya. */
export function cariJalan(p: Peta, dari: Titik2, ke: Titik2): Titik2[] {
  if (lurus(p, dari, ke)) return [{ ...ke }]
  const mulai = selDekat(p, dari)
  const akhir = selDekat(p, ke)
  const g = new Float32Array(NX * NZ).fill(Infinity)
  const asal = new Int32Array(NX * NZ).fill(-1)
  const beres = new Uint8Array(NX * NZ)
  const ei = akhir % NX
  const ej = Math.floor(akhir / NX)
  const h = (k: number) => Math.hypot((k % NX) - ei, Math.floor(k / NX) - ej)
  // Binary heap kecil: [prioritas, sel]
  const heap: [number, number][] = [[h(mulai), mulai]]
  const dorong = (v: [number, number]) => {
    let i = heap.push(v) - 1
    while (i > 0) {
      const o = (i - 1) >> 1
      if (heap[o]![0] <= heap[i]![0]) break
      ;[heap[o], heap[i]] = [heap[i]!, heap[o]!]
      i = o
    }
  }
  const ambil = () => {
    const top = heap[0]!
    const last = heap.pop()!
    if (heap.length) {
      heap[0] = last
      let i = 0
      for (;;) {
        const l = i * 2 + 1
        const r = l + 1
        let m = i
        if (l < heap.length && heap[l]![0] < heap[m]![0]) m = l
        if (r < heap.length && heap[r]![0] < heap[m]![0]) m = r
        if (m === i) break
        ;[heap[m], heap[i]] = [heap[i]!, heap[m]!]
        i = m
      }
    }
    return top[1]
  }
  g[mulai] = 0
  while (heap.length) {
    const k = ambil()
    if (k === akhir) break
    if (beres[k]) continue
    beres[k] = 1
    const ki = k % NX
    const kj = Math.floor(k / NX)
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const i = ki + di
        const j = kj + dj
        if ((!di && !dj) || i < 0 || j < 0 || i >= NX || j >= NZ) continue
        const n = j * NX + i
        if (p.tertutup[n] || (di && dj && (p.tertutup[kj * NX + i] || p.tertutup[j * NX + ki]))) continue
        const biaya = g[k]! + (di && dj ? Math.SQRT2 : 1)
        if (biaya < g[n]!) {
          g[n] = biaya
          asal[n] = k
          dorong([biaya + h(n), n])
        }
      }
    }
  }
  if (asal[akhir] === -1 && akhir !== mulai) return [{ ...ke }]
  const mentah: Titik2[] = [{ ...ke }]
  for (let k = akhir; k !== -1 && k !== mulai; k = asal[k]!) mentah.push({ x: BATAS.x0 + (k % NX) * SEL, z: BATAS.z0 + Math.floor(k / NX) * SEL })
  mentah.reverse()
  const hasil: Titik2[] = []
  let kini = dari
  for (let i = 0; i < mentah.length; ) {
    let j = mentah.length - 1
    while (j > i && !lurus(p, kini, mentah[j]!)) j--
    hasil.push(mentah[j]!)
    kini = mentah[j]!
    i = j + 1
  }
  return hasil
}

/** Dorong lingkaran keluar dari semua kotak, jadi karakter meluncur di sepanjang dinding. */
export function tabrakan(rintangan: readonly Kotak[], pos: Titik2, radius: number) {
  for (let ulang = 0; ulang < 2; ulang++) {
    for (const k of rintangan) {
      const dx = pos.x - jepit(pos.x, k.x0, k.x1)
      const dz = pos.z - jepit(pos.z, k.z0, k.z1)
      const d2 = dx * dx + dz * dz
      if (d2 >= radius * radius) continue
      if (d2 > 1e-9) {
        const d = Math.sqrt(d2)
        pos.x += (dx / d) * (radius - d)
        pos.z += (dz / d) * (radius - d)
      } else {
        // Pusatnya sudah di dalam kotak: keluar lewat sisi terdekat.
        const kiri = pos.x - k.x0
        const kanan = k.x1 - pos.x
        const depan = pos.z - k.z0
        const belakang = k.z1 - pos.z
        const m = Math.min(kiri, kanan, depan, belakang)
        if (m === kiri) pos.x = k.x0 - radius
        else if (m === kanan) pos.x = k.x1 + radius
        else if (m === depan) pos.z = k.z0 - radius
        else pos.z = k.z1 + radius
      }
    }
    pos.x = jepit(pos.x, BATAS.x0, BATAS.x1)
    pos.z = jepit(pos.z, BATAS.z0, BATAS.z1)
  }
}
