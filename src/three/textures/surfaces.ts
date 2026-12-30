import { clamp01, createNoise, lerp, smoothstep } from '../../lib/noise'
import { createRng } from '../../lib/rng'
import type { Shade } from './pbr'

/** Papan kayu: 4 papan per ubin, serat memanjang searah u. */
export function kayu(seed: number): Shade {
  const n = createNoise(seed)
  const PAPAN = 4
  return (u, v, s) => {
    const row = Math.floor(v * PAPAN)
    const inRow = v * PAPAN - row
    const shift = n.random(row * 17 + 3)
    const warp = n.fbm(u + shift, v, 3, 6, 3) * 0.05
    const ring = Math.sin((v + warp) * 130 + n.fbm(u + shift, v, 2, 8, 2) * 9) * 0.5 + 0.5
    const fine = n.fbm(u + shift, v, 6, 128, 3) * 0.5 + 0.5
    const wear = n.fbm(u, v, 4, 4, 4)
    const gap = smoothstep(0, 0.035, inRow) * smoothstep(1, 0.965, inRow)
    // Mata kayu, satu-dua per papan.
    const kx = (u + shift) % 1
    const kd = Math.hypot((kx - 0.5) * 3.2, (inRow - 0.35 - shift * 0.3) * 0.9)
    const knot = n.random(row * 29 + 11) > 0.45 ? smoothstep(0.16, 0.02, kd) : 0
    const tone = lerp(0.62, 1.05, n.random(row * 5 + 7)) * (0.72 + ring * 0.2 + fine * 0.28 + wear * 0.22) * (1 - knot * 0.6)
    const dark = lerp(0.22, 1, gap)
    s.r = 0.56 * tone * dark
    s.g = 0.39 * tone * dark
    s.b = 0.255 * tone * dark
    s.h = (ring * 0.18 + fine * 0.42 - knot * 0.2) * gap + gap * 0.8
    s.rough = clamp01(0.46 + fine * 0.16 - wear * 0.24 + (1 - gap) * 0.4)
    s.ao = lerp(0.45, 1, gap)
  }
}

/** Baja tahan karat yang sudah sering digosok: guratan halus dan noda air. */
export function logam(seed: number): Shade {
  const n = createNoise(seed)
  return (u, v, s) => {
    const brush = n.fbm(u, v, 4, 256, 2)
    const smudge = n.fbm(u, v, 3, 3, 4)
    const spot = smoothstep(0.17, 0.12, n.worley(u, v, 9).f1) * 0.12
    const base = 0.74 + brush * 0.12 + smudge * 0.08 - spot * 0.08
    s.r = base
    s.g = base * 0.985
    s.b = base * 0.955
    s.h = brush * 0.5 + 0.5
    s.rough = 0.34 + brush * 0.14 + smudge * 0.16 + spot * 0.2
    s.metal = 1
  }
}

/** Wajan besi hitam: kerak dan bekas gosong. */
export function besi(seed: number): Shade {
  const n = createNoise(seed)
  return (u, v, s) => {
    const crust = n.fbm(u, v, 12, 12, 4)
    const burn = n.fbm(u, v, 3, 3, 3)
    const base = 0.16 + crust * 0.07
    s.r = base + Math.max(0, burn) * 0.12
    s.g = base + Math.max(0, burn) * 0.05
    s.b = base
    s.h = crust * 0.6 + 0.5
    s.rough = 0.42 + crust * 0.22 - burn * 0.15
    s.metal = 0.75
  }
}

/** Butiran kerikil aspal, versi jarak dekat. */
export function aspal(seed: number): Shade {
  const n = createNoise(seed)
  return (u, v, s) => {
    const c = n.worley(u, v, 46)
    const stone = smoothstep(0.62, 0.1, c.f1)
    const id = c.id
    const grit = n.fbm(u, v, 48, 48, 2)
    const stain = n.fbm(u, v, 3, 3, 3)
    const crack = smoothstep(0.02, 0, Math.abs(n.fbm(u, v, 3, 3, 4) - 0.04)) * smoothstep(-0.1, 0.2, stain)
    const base = 0.17 + stone * lerp(0.03, 0.17, id) + grit * 0.05 + stain * 0.05 - crack * 0.1
    s.r = base
    s.g = base * 1.01
    s.b = base * 1.06
    s.h = stone * 0.7 + grit * 0.25 - crack * 0.8 + 0.3
    s.rough = 0.86 + grit * 0.1
    s.ao = 1 - crack * 0.5
  }
}

/**
 * Peta basah skala besar: G = roughness. Genangan nyaris licin, aspal lembap di tengah,
 * bagian yang mulai kering paling kasar.
 */
export function genangan(seed: number): Shade {
  const n = createNoise(seed)
  return (u, v, s) => {
    const d = n.fbm(u, v, 5, 5, 4) + n.fbm(u, v, 14, 14, 2) * 0.18
    const puddle = smoothstep(0.03, 0.1, d)
    const damp = smoothstep(-0.45, 0.08, d)
    s.r = s.g = s.b = 1
    s.h = 0.5
    s.rough = lerp(lerp(0.78, 0.42, damp), 0.04, puddle)
  }
}

/** Anyaman kain, dipakai baju dan terpal (beda skala ulangnya). */
export function kain(seed: number): Shade {
  const n = createNoise(seed)
  const T = 48
  return (u, v, s) => {
    const x = u * T
    const y = v * T
    const over = (Math.floor(x) + Math.floor(y)) % 2 === 0
    const fx = Math.sin((x % 1) * Math.PI)
    const fy = Math.sin((y % 1) * Math.PI)
    const thread = over ? fx * (0.55 + 0.45 * fy) : fy * (0.55 + 0.45 * fx)
    const fuzz = n.fbm(u, v, 40, 40, 2)
    const dirt = n.fbm(u, v, 3, 3, 4)
    const tone = 0.8 + thread * 0.16 + fuzz * 0.08 + dirt * 0.12
    s.r = s.g = s.b = tone
    s.h = thread * 0.8 + fuzz * 0.2
    s.rough = 0.88 - thread * 0.1 + dirt * 0.1
    s.ao = 0.75 + thread * 0.25
  }
}

/** Motif batik kawung, abu-abu supaya bisa diwarnai lewat vertex color. */
export function batik(seed: number): Shade {
  const n = createNoise(seed)
  const T = 6
  const w = kain(seed + 1)
  return (u, v, s) => {
    w(u * 2, v * 2, s)
    const x = ((u * T) % 1) - 0.5
    const y = ((v * T) % 1) - 0.5
    // Empat kelopak lonjong yang bertemu di tengah.
    const a = Math.abs(Math.abs(x) - Math.abs(y))
    const r = Math.hypot(x, y)
    const petal = smoothstep(0.1, 0.07, a - 0.09 * Math.sin(clamp01(r / 0.62) * Math.PI)) * smoothstep(0.05, 0.09, r)
    const vein = smoothstep(0.018, 0.006, a) * smoothstep(0.1, 0.16, r) * smoothstep(0.5, 0.42, r)
    const dot = smoothstep(0.055, 0.04, r) + smoothstep(0.07, 0.05, Math.min(Math.hypot(Math.abs(x) - 0.5, y), Math.hypot(x, Math.abs(y) - 0.5)))
    const ink = clamp01(petal - vein + dot)
    const tone = lerp(0.34, 1.12, ink) + n.fbm(u, v, 20, 20, 2) * 0.06
    s.r *= tone
    s.g *= tone
    s.b *= tone
  }
}

/** Glasir keramik: hampir polos, sedikit bergelombang, ada bintik halus. */
export function keramik(seed: number): Shade {
  const n = createNoise(seed)
  return (u, v, s) => {
    const wave = n.fbm(u, v, 5, 5, 3)
    const speck = smoothstep(0.1, 0.05, n.worley(u, v, 22).f1)
    const tone = 0.95 + wave * 0.04 - speck * 0.1
    s.r = tone
    s.g = tone * 0.992
    s.b = tone * 0.97
    s.h = wave * 0.6 + 0.5 - speck * 0.12
    s.rough = 0.16 + wave * 0.1 + speck * 0.2
  }
}

/** Enamel blirik: putih dengan cipratan hijau, khas cangkir jadul. */
export function blirik(seed: number): Shade {
  const n = createNoise(seed)
  return (u, v, s) => {
    const a = n.worley(u, v, 12)
    const blob = smoothstep(0.42, 0.34, a.f1 + n.fbm(u, v, 24, 24, 2) * 0.35) * (a.id > 0.25 ? 1 : 0)
    const b = n.worley(u + 0.37, v + 0.21, 30)
    const mist = smoothstep(0.3, 0.22, b.f1) * (b.id > 0.5 ? 0.8 : 0)
    const ink = clamp01(blob + mist)
    s.r = lerp(0.93, 0.1, ink)
    s.g = lerp(0.94, 0.42, ink)
    s.b = lerp(0.89, 0.27, ink)
    s.h = 0.5 + ink * 0.1
    s.rough = 0.18 + ink * 0.06
  }
}

/** Tembok ruko: plester kasar dengan lelehan bekas hujan. */
export function plester(seed: number): Shade {
  const n = createNoise(seed)
  return (u, v, s) => {
    const rough = n.fbm(u, v, 24, 24, 3)
    const streak = n.fbm(u, v, 24, 2, 3)
    const patch = n.fbm(u, v, 4, 4, 3)
    const tone = 0.8 + rough * 0.14 + streak * 0.07 + patch * 0.2
    s.r = tone
    s.g = tone * 0.99
    s.b = tone * 0.96
    s.h = rough * 0.7 + 0.5
    s.rough = 0.82 + rough * 0.1 - Math.max(0, streak) * 0.15
  }
}

/** Tegel warung jadul: 4 x 4 ubin selang-seling, nat gelap, warna tiap ubin sedikit beda. */
export function tegel(seed: number): Shade {
  const n = createNoise(seed)
  const rng = createRng(seed)
  const beda = Array.from({ length: 16 }, () => rng.range(-0.045, 0.045))
  return (u, v, s) => {
    const x = u * 4
    const y = v * 4
    const i = Math.floor(x)
    const j = Math.floor(y)
    const tepi = Math.min(x - i, 1 - (x - i), y - j, 1 - (y - j))
    const ubin = smoothstep(0.008, 0.022, tepi)
    const noda = n.fbm(u, v, 5, 5, 4)
    const butir = n.fbm(u, v, 60, 60, 2)
    const terang = (i + j) % 2 === 0
    const t = 0.92 + beda[j * 4 + i]! + noda * 0.14 + butir * 0.05
    s.r = (terang ? 0.8 : 0.66) * t * lerp(0.5, 1, ubin)
    s.g = (terang ? 0.72 : 0.5) * t * lerp(0.5, 1, ubin)
    s.b = (terang ? 0.6 : 0.4) * t * lerp(0.5, 1, ubin)
    s.h = ubin * 0.5 + butir * 0.03
    s.rough = lerp(0.95, 0.5 + noda * 0.25, ubin)
    s.ao = lerp(0.7, 1, ubin)
  }
}

/** Kulit gorengan: gelembung renyah. Warna utamanya dari vertex color. */
export function renyah(seed: number): Shade {
  const n = createNoise(seed)
  return (u, v, s) => {
    const bubble = smoothstep(0.7, 0.05, n.worley(u, v, 14).f1)
    const small = smoothstep(0.7, 0.05, n.worley(u + 0.5, v + 0.3, 34).f1)
    const burn = n.fbm(u, v, 6, 6, 3)
    const tone = 0.78 + bubble * 0.2 + small * 0.1 + burn * 0.25
    s.r = tone
    s.g = tone * lerp(0.86, 1, bubble)
    s.b = tone * lerp(0.72, 1, bubble)
    s.h = bubble * 0.7 + small * 0.35
    s.rough = 0.42 + small * 0.12 - burn * 0.2
  }
}
