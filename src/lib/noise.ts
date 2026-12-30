import { createRng } from './rng'

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const mod = (n: number, m: number) => ((n % m) + m) % m

export type Noise = ReturnType<typeof createNoise>

/** Noise ber-seed. Varian 2D-nya periodik, jadi teksturnya menyambung mulus (tileable). */
export function createNoise(seed: number) {
  const rng = createRng(seed)
  const perm = new Uint8Array(512)
  for (let i = 0; i < 256; i++) perm[i] = i
  for (let i = 255; i > 0; i--) {
    const j = rng.int(0, i)
    const t = perm[i]!
    perm[i] = perm[j]!
    perm[j] = t
  }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i]!
  const gx = new Float32Array(256)
  const gy = new Float32Array(256)
  const rnd = new Float32Array(256)
  for (let i = 0; i < 256; i++) {
    const a = rng.next() * Math.PI * 2
    gx[i] = Math.cos(a)
    gy[i] = Math.sin(a)
    rnd[i] = rng.next()
  }
  const hash2 = (x: number, y: number) => perm[(perm[x & 255]! + (y & 255)) & 511]!

  /** Gradient noise, kira-kira -1..1, berulang tiap (px, py). */
  const grad = (x: number, y: number, px: number, py: number) => {
    const fx = Math.floor(x)
    const fy = Math.floor(y)
    const x0 = mod(fx, px)
    const y0 = mod(fy, py)
    const x1 = (x0 + 1) % px
    const y1 = (y0 + 1) % py
    const dx = x - fx
    const dy = y - fy
    const a = hash2(x0, y0)
    const b = hash2(x1, y0)
    const c = hash2(x0, y1)
    const d = hash2(x1, y1)
    const u = fade(dx)
    const v = fade(dy)
    const n0 = lerp(gx[a]! * dx + gy[a]! * dy, gx[b]! * (dx - 1) + gy[b]! * dy, u)
    const n1 = lerp(gx[c]! * dx + gy[c]! * (dy - 1), gx[d]! * (dx - 1) + gy[d]! * (dy - 1), u)
    return lerp(n0, n1, v) * 1.5
  }

  /** Fractal noise untuk u,v 0..1. fu dan fv harus bilangan bulat supaya menyambung. */
  const fbm = (u: number, v: number, fu: number, fv: number, octaves: number) => {
    let sum = 0
    let amp = 0.5
    for (let o = 0; o < octaves; o++) {
      sum += grad(u * fu, v * fv, fu, fv) * amp
      fu *= 2
      fv *= 2
      amp *= 0.5
    }
    return sum
  }

  /** Jarak ke butir terdekat (F1), jarak kedua (F2), dan id acak butirnya. */
  const cell = { f1: 0, f2: 0, id: 0 }
  const worley = (u: number, v: number, n: number) => {
    const x = u * n
    const y = v * n
    const cx = Math.floor(x)
    const cy = Math.floor(y)
    let f1 = 9
    let f2 = 9
    let id = 0
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const h = hash2(mod(cx + i, n), mod(cy + j, n))
        const dx = cx + i + rnd[h]! - x
        const dy = cy + j + rnd[(h * 7 + 31) & 255]! - y
        const d = dx * dx + dy * dy
        if (d < f1) {
          f2 = f1
          f1 = d
          id = rnd[(h * 13 + 5) & 255]!
        } else if (d < f2) f2 = d
      }
    }
    cell.f1 = Math.sqrt(f1)
    cell.f2 = Math.sqrt(f2)
    cell.id = id
    return cell
  }

  /** Value noise 3D -1..1, dipakai untuk menggeser vertex. */
  const noise3 = (x: number, y: number, z: number) => {
    const ix = Math.floor(x)
    const iy = Math.floor(y)
    const iz = Math.floor(z)
    const u = fade(x - ix)
    const v = fade(y - iy)
    const w = fade(z - iz)
    const at = (i: number, j: number, k: number) => rnd[perm[(hash2(ix + i, iy + j) + ((iz + k) & 255)) & 511]!]!
    return (
      lerp(
        lerp(lerp(at(0, 0, 0), at(1, 0, 0), u), lerp(at(0, 1, 0), at(1, 1, 0), u), v),
        lerp(lerp(at(0, 0, 1), at(1, 0, 1), u), lerp(at(0, 1, 1), at(1, 1, 1), u), v),
        w,
      ) *
        2 -
      1
    )
  }

  return { grad, fbm, worley, noise3, random: (i: number) => rnd[i & 255]! }
}
