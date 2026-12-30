import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, TorusGeometry, Vector3 } from 'three'
import { createNoise, lerp, smoothstep } from '../../lib/noise'
import { createRng, type Rng } from '../../lib/rng'
import * as H from './helpers'
import { curve, deform, merge, paint, paintBy, place, uv, type Part, type V3 } from './helpers'
import type { Tampang } from './pembeli'

/** Jari-jari kepala dalam meter. Semua ukuran di file ini berpusat di tengah kepala. */
export const R = 0.255

/** 1 = detail penuh, di bawahnya untuk orang yang jauh dari kamera. */
let rinci = 1
export function denganRincian<T>(nilai: number, buat: () => T) {
  rinci = nilai
  try {
    return buat()
  } finally {
    rinci = 1
  }
}
export const ruas = (n: number, min = 3) => (rinci === 1 ? n : Math.max(min, Math.round(n * rinci)))
export const ball = (r: number, w = 20, h = 14) => H.ball(r, ruas(w, 5), ruas(h, 4))
export const lathe = (p: readonly (readonly [number, number])[], n = 40) => H.lathe(p, ruas(n, 10))
export const tube = (p: readonly V3[], r: number, n = 24, radial = 8) => H.tube(p, r, ruas(n, 3), ruas(radial, 3))
export const limb = (c: Parameters<typeof H.limb>[0], r: (t: number) => number, n = 14, radial = 14) => H.limb(c, r, ruas(n, 4), ruas(radial, 5))

/** Bentuk muka. Semuanya halus: orangnya tetap boneka, cuma tidak kembar. */
export interface Muka {
  /** Pengali lebar kepala. */
  lebar: number
  /** 0 = tirus, 1 = tembam. */
  pipi: number
  /** Pengali panjang dagu. */
  dagu: number
  mata: 'bulat' | 'besar' | 'sayu' | 'sipit'
  jarakMata: number
  bulu: boolean
  hidung: 'kancing' | 'lebar' | 'mancung' | 'jambu'
  mulut: 'senyum' | 'lebar' | 'kecil' | 'miring'
  alis: 'tipis' | 'tebal' | 'lurus' | 'lengkung'
  ciri: 'polos' | 'tahiLalat' | 'bintik'
  /** Model potongan untuk gaya rambut yang sama. */
  poni: 0 | 1 | 2
  kacamata: 'bulat' | 'kotak'
}

export const MUKA_BIASA: Muka = { lebar: 1, pipi: 0.5, dagu: 1, mata: 'bulat', jarakMata: 0.36, bulu: false, hidung: 'kancing', mulut: 'senyum', alis: 'tipis', ciri: 'polos', poni: 0, kacamata: 'bulat' }

export function buatMuka(rng: Rng, pria: boolean): Muka {
  return {
    lebar: rng.range(0.94, 1.05),
    pipi: rng.range(0, 1),
    dagu: rng.range(0.94, 1.12),
    mata: rng.pick(pria ? (['bulat', 'bulat', 'sayu', 'sipit'] as const) : (['bulat', 'besar', 'besar', 'sipit'] as const)),
    jarakMata: rng.range(0.33, 0.4),
    bulu: !pria,
    hidung: rng.pick(pria ? (['lebar', 'jambu', 'mancung', 'kancing'] as const) : (['kancing', 'kancing', 'mancung', 'lebar'] as const)),
    mulut: rng.pick(['senyum', 'lebar', 'kecil', 'miring'] as const),
    alis: rng.pick(pria ? (['tebal', 'lurus', 'tebal', 'lengkung'] as const) : (['tipis', 'lengkung', 'lurus'] as const)),
    ciri: rng.pick(['polos', 'polos', 'tahiLalat', 'bintik'] as const),
    poni: rng.pick([0, 1, 2] as const),
    kacamata: rng.pick(['bulat', 'kotak'] as const),
  }
}

const noise = createNoise(99)
const tmp = new Color()

/** Titik di permukaan kepala dari sudut yaw dan pitch, agak keluar sejauh `luar`. */
export const diKepala = (yaw: number, pitch: number, luar = 1): V3 => [Math.sin(yaw) * Math.cos(pitch) * R * luar, Math.sin(pitch) * R * 0.95 * luar, Math.cos(yaw) * Math.cos(pitch) * R * luar]

/** Bentuk muka diterapkan ke semua yang ada di kepala, jadi rambut, telinga, dan kacamatanya selalu pas. */
export function bentukKepala(geo: BufferGeometry, m: Muka) {
  const p = geo.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const bawah = smoothstep(0.02, -0.16, y) * smoothstep(-0.3, -0.16, y)
    p.setX(i, p.getX(i) * m.lebar * (1 + bawah * (m.pipi - 0.5) * 0.17))
    if (y < 0) p.setY(i, y * lerp(1, m.dagu, smoothstep(0, -0.2, y)))
  }
  return geo
}

function wajah(t: Tampang, m: Muka) {
  const kulit = new Color(t.kulit)
  const pipi = new Color(t.kulit).lerp(tmp.set('#ff5a4a'), 0.4)
  const kepala = deform(ball(R, 32, 24), (v) => {
    const tembam = smoothstep(0.02, -0.12, v.y) * smoothstep(-0.26, -0.05, v.y)
    v.x *= 1 + tembam * 0.05
    v.y *= 0.95
    v.z *= 0.97
  })
  const [px, py, pz] = diKepala(0.62, -0.26)
  paintBy(kepala, (x, y, z, out) => {
    const d = Math.hypot(Math.abs(x) - px, y - py, z - pz)
    out.copy(kulit).lerp(pipi, smoothstep(0.085, 0.01, d))
  })
  const potong = [kepala]
  for (const s of [-1, 1]) {
    potong.push(paint(place(ball(0.052, 14, 12), [s * R * 0.985, -0.02, -0.005], [0, s * 0.3, 0], [0.42, 1, 0.75]), t.kulit))
    potong.push(paint(place(ball(0.03, 10, 8), [s * R * 1.035, -0.02, 0.014], [0, s * 0.5, 0], [0.4, 1, 0.7]), pipi))
  }
  const warnaHidung = kulit.clone().lerp(pipi, 0.45)
  const [ukuran, skala, pitch] = ({ kancing: [0.027, [1, 0.86, 0.8], -0.13], lebar: [0.031, [1.32, 0.78, 0.7], -0.15], mancung: [0.026, [0.82, 1.12, 1.15], -0.12], jambu: [0.034, [1.08, 0.98, 0.9], -0.16] } as const)[m.hidung]
  potong.push(paint(place(ball(ukuran, 14, 10), diKepala(0, pitch, 1.02), [0, 0, 0], skala), warnaHidung))
  potong.push(paint(place(new CylinderGeometry(0.062, 0.075, 0.12, ruas(18, 8)), [0, -0.255, -0.01]), kulit.clone().multiplyScalar(0.82)))
  // Titik kecil diratakan ke kulit. Dari jauh tidak kelihatan, jadi cuma ada di versi detail.
  const titik = (yaw: number, p: number, r: number, warna: Color | string) => potong.push(paint(place(ball(r, 8, 5), diKepala(yaw, p, 0.985), [-p, yaw, 0], [1, 1, 0.35]), warna))
  if (rinci === 1 && m.ciri === 'tahiLalat') titik(0.36, -0.44, 0.0085, '#3a1d14')
  if (rinci === 1 && m.ciri === 'bintik') for (const s of [-1, 1]) for (const [a, b] of [[0.42, -0.2], [0.53, -0.14], [0.63, -0.22]] as const) titik(s * a, b, 0.0062, kulit.clone().multiplyScalar(0.62))
  return merge(potong)
}

/** Garis rambut dari titik-titik (sudut dari depan, tinggi), disambung halus. Tingginya -1..1. */
const garis = (titik: readonly (readonly [number, number])[]) => (az: number) => {
  const a = Math.abs(az)
  for (let i = 1; i < titik.length; i++) {
    const [a1, y1] = titik[i]!
    const [a0, y0] = titik[i - 1]!
    if (a <= a1) return lerp(y0, y1, smoothstep(a0, a1, a))
  }
  return titik.at(-1)![1]
}

interface Batok {
  garis: (az: number) => number
  tebal: number
  warna: Color
  /** Jumlah dan dalamnya alur rambut. */
  alur?: number
  dalam?: number
  /** Alurnya berputar sejauh ini dari ubun-ubun sampai ujung. */
  puntir?: number
  bentuk?: (v: Vector3, turun: number, az: number) => void
}

/**
 * Batok rambut: tiap kolom turun dari ubun-ubun tepat sampai garis rambut, lalu ujungnya membulat ke kulit.
 * Karena baris terakhirnya mengikuti garis itu, tepinya selalu halus.
 */
function batok({ garis, tebal, warna, alur = 11, dalam = 0.016, puntir = 0.5, bentuk }: Batok) {
  const N = ruas(72, 26)
  const M = ruas(13, 6)
  const baris = M + 3
  const W = N + 1
  const pos = new Float32Array(W * (baris + 1) * 3)
  const col = new Float32Array(W * (baris + 1) * 3)
  const v = new Vector3()
  const c = new Color()
  for (let j = 0; j <= N; j++) {
    // Sambungannya di belakang kepala.
    const az = (j / N) * Math.PI * 2 - Math.PI
    const bawah = Math.asin(Math.max(-0.97, Math.min(0.97, garis(az))))
    for (let i = 0; i <= baris; i++) {
      const k = i * W + j
      const turun = Math.min(1, i / M)
      const ujung = i - M
      const el = ujung <= 0 ? lerp(Math.PI / 2, bawah, turun) : bawah - [0.03, 0.055, 0.06][ujung - 1]!
      const lekuk = Math.abs(Math.sin((az * alur) / 2 + turun * puntir + 0.4))
      const penuh = tebal + (Math.sqrt(lekuk) - 0.75) * dalam * smoothstep(0.05, 0.45, turun)
      const r = R * (ujung <= 0 ? penuh : lerp(penuh, 0.95, [0.3, 0.78, 1][ujung - 1]!))
      v.set(Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r * 0.97, Math.cos(az) * Math.cos(el) * r)
      bentuk?.(v, turun, az)
      pos.set([v.x, v.y, v.z], k * 3)
      // Pita kilau di bagian atas, alurnya sedikit lebih gelap.
      const kilau = Math.exp(-(((el - 0.85) / 0.2) ** 2)) * (0.6 + noise.noise3(az * 3, 0, 5) * 0.5)
      c.copy(warna).multiplyScalar(0.72 + lekuk * 0.42 + kilau * 0.75 - smoothstep(0, 3, ujung) * 0.35)
      col.set([c.r, c.g, c.b], k * 3)
    }
  }
  const idx: number[] = []
  for (let i = 0; i < baris; i++)
    for (let j = 0; j < N; j++) {
      const a = i * W + j
      if (i > 0) idx.push(a, a + W, a + 1)
      idx.push(a + 1, a + W, a + W + 1)
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('color', new BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const n = g.getAttribute('normal')
  for (let i = 0; i <= baris; i++) {
    // Normal di sambungan disamakan supaya tidak kelihatan garisnya.
    const a = i * W
    const b = a + N
    v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize()
    n.setXYZ(a, v.x, v.y, v.z)
    n.setXYZ(b, v.x, v.y, v.z)
  }
  for (let j = 0; j <= N; j++) n.setXYZ(j, 0, 1, 0)
  return g
}

/** Satu helai tebal yang meruncing di ujung, menempel di kepala dari satu titik ke titik lain. */
function helai(dari: readonly [number, number], ke: readonly [number, number], lebar: number, warna: Color, angkat = 0.05, luar = 1.1) {
  const di = (u: number, l: number) => diKepala(lerp(dari[0], ke[0], u), lerp(dari[1], ke[1], u), l)
  const g = limb(curve(di(0, luar - 0.03), di(0.35, luar + angkat), di(0.7, luar + angkat * 0.7), di(1, luar - 0.035)), (u) => lebar * Math.sin(Math.PI * (0.14 + u * 0.86)) ** 0.75 + 0.0015, 10, 9)
  return paintBy(g, (_x, y, _z, out) => out.copy(warna).multiplyScalar(1 + smoothstep(0.08, 0.26, y) * 0.75))
}

/** Helai yang jalurnya ditentukan dari arah, bukan sudut. Dipakai di puncak kepala, tempat semua sudut bertemu. */
function sisiran(dari: V3, ke: V3, lebar: number, warna: Color, angkat: number) {
  const a = new Vector3(...dari).normalize()
  const b = new Vector3(...ke).normalize()
  const di = (u: number, l: number): V3 => {
    const v = a.clone().lerp(b, u).normalize().multiplyScalar(R * l)
    return [v.x, v.y * 0.97, v.z]
  }
  const g = limb(curve(di(0, 1.05), di(0.3, 1.08 + angkat), di(0.7, 1.09 + angkat * 0.8), di(1, 1.03)), (u) => lebar * Math.sin(Math.PI * (0.12 + u * 0.84)) ** 0.7 + 0.002, 14, 10)
  return paintBy(g, (_x, y, _z, out) => out.copy(warna).multiplyScalar(0.95 + smoothstep(0.08, 0.27, y) * 0.75))
}

const GARIS = {
  /** Jambang tipis di depan telinga, melingkar di atasnya, turun ke tengkuk. */
  pendek: garis([[0, 0.5], [0.55, 0.46], [0.95, 0.28], [1.18, -0.02], [1.32, -0.05], [1.5, 0.2], [1.75, 0.16], [2.1, -0.28], [Math.PI, -0.45]]),
  kribo: garis([[0, 0.42], [0.7, 0.36], [1.1, 0.1], [1.35, -0.02], [1.55, 0.18], [1.8, 0.08], [2.2, -0.32], [Math.PI, -0.42]]),
  sanggul: garis([[0, 0.55], [0.6, 0.48], [1, 0.28], [1.3, 0.08], [1.55, 0.2], [1.85, 0.02], [2.3, -0.4], [Math.PI, -0.52]]),
}

function rambut(t: Tampang, m: Muka): Part[] {
  const w = new Color(t.warnaRambut)
  const parts: Part[] = []
  const g: BufferGeometry[] = []
  // Warna yang sangat gelap dinaikkan sedikit, kalau tidak bentuk helainya hilang.
  const terang = w.clone().lerp(tmp.set('#8a6a58'), 0.08)

  switch (t.rambut) {
    case 'pendek': {
      g.push(batok({ garis: GARIS.pendek, tebal: 1.09, warna: terang }))
      if (m.poni === 1) for (let i = 0; i < 6; i++) g.push(helai([-0.72 + i * 0.24, 1.02], [-0.42 + i * 0.25, 0.46 + (i % 2) * 0.05], 0.036, terang, 0.05))
      // Poni jabrik: helainya mekar ke dua sisi.
      else if (m.poni === 0) for (const i of [-3, -2, -1, 0, 1, 2, 3]) g.push(helai([i * 0.14, 0.98], [i * 0.23 + (i % 2 ? 0.05 : -0.04), 0.4 + Math.abs(i) * 0.025 + (i % 2 ? 0.07 : 0)], 0.035, terang, 0.07))
      else for (let i = 0; i < 6; i++) g.push(sisiran([(i - 2.5) * 0.22, 0.52, 0.85], [(i - 2.5) * 0.19 + 0.12, 1, 0.12 + (i % 2) * 0.12], 0.043, terang, 0.09))
      break
    }
    case 'belahSamping': {
      // Belahannya di kiri, sisanya disisir ke kanan.
      g.push(batok({ garis: (az) => GARIS.pendek(az) + 0.07 * Math.exp(-(((az + 0.55) / 0.25) ** 2)), tebal: 1.09, warna: terang }))
      const s = m.poni === 1 ? -1 : 1
      for (let i = 0; i < 6; i++) {
        const z = 0.78 - i * 0.24
        g.push(sisiran([s * -0.5, 0.95, z * 0.95], [s * 0.98, 0.42 + i * 0.03, z], 0.052 - i * 0.002, terang, 0.08 - i * 0.012))
      }
      for (let i = 0; i < 4; i++) g.push(sisiran([s * -0.46, 0.95, 0.6 - i * 0.28], [s * -0.98, 0.35, 0.5 - i * 0.28], 0.036, terang, 0.02))
      break
    }
    case 'kribo': {
      const rng = createRng(5)
      g.push(batok({ garis: GARIS.kribo, tebal: 1.14, dalam: 0, warna: w }))
      const n = 64
      for (let i = 0; i < n; i++) {
        const y = 1 - (i / (n - 1)) * 1.3
        const a = i * 2.39996
        const az = Math.atan2(Math.sin(a), Math.cos(a))
        if (y < GARIS.kribo(az) + 0.12) continue
        const h = Math.sqrt(Math.max(0, 1 - y * y))
        const rr = R * 1.17
        g.push(paint(place(ball(rng.range(0.058, 0.072), 10, 7), [Math.sin(az) * h * rr, y * rr, Math.cos(az) * h * rr]), w.clone().multiplyScalar(rng.range(0.95, 1.6))))
      }
      // Satu baris tepat di garis rambut, supaya dahinya tidak polos.
      for (let i = 0; i < 13; i++) {
        const az = (i - 6) * 0.2
        const y = GARIS.kribo(az) + 0.08
        const h = Math.sqrt(1 - y * y) * R * 1.1
        g.push(paint(place(ball(rng.range(0.036, 0.046), 9, 6), [Math.sin(az) * h, y * R * 1.08, Math.cos(az) * h]), w.clone().multiplyScalar(rng.range(0.95, 1.5))))
      }
      break
    }
    case 'bob':
    case 'kuncir': {
      const panjang = t.rambut === 'bob'
      // 0 = poni rata, 1 = belah tengah, 2 = poni samping.
      const samping: [number, number][] = panjang ? [[1, -0.7], [1.5, -0.8], [Math.PI, -0.82]] : [[1.1, 0.02], [1.3, -0.12], [1.55, 0.16], [1.85, 0.04], [2.3, -0.4], [Math.PI, -0.5]]
      const depan: [number, number][] = m.poni === 1 ? [[0, 0.62], [0.35, 0.5], [0.66, 0.26]] : m.poni === 2 ? [[0, 0.44], [0.62, 0.34]] : [[0, 0.41], [0.64, 0.33]]
      const dasar = garis([...depan, ...samping])
      g.push(
        batok({
          garis: (az) => dasar(az) + (Math.abs(az) < 0.66 && m.poni === 0 ? Math.abs(Math.sin(az * 7)) * -0.035 : 0),
          tebal: panjang ? 1.12 : 1.09,
          alur: panjang ? 14 : 11,
          puntir: 0.2,
          warna: terang,
          bentuk: panjang
            ? (v) => {
                // Mengembang di pipi, lalu ujungnya melengkung masuk.
                const b = smoothstep(0.05, -0.12, v.y)
                const masuk = smoothstep(-0.15, -0.24, v.y)
                const k = 1 + b * 0.1 - masuk * 0.1
                v.x *= k
                v.z = v.z > 0 ? v.z * (1 + b * 0.05) : v.z * k
                v.y -= b * 0.03
              }
            : undefined,
        }),
      )
      if (m.poni === 2) for (let i = 0; i < 4; i++) g.push(helai([-0.42 + i * 0.05, 0.9 + i * 0.1], [0.74 - i * 0.26, 0.24 + i * 0.05], 0.044, terang, 0.06))
      if (m.poni === 1) for (const s of [-1, 1]) g.push(helai([s * 0.03, 0.95], [s * 0.76, 0.18], 0.04, terang, 0.05))
      if (!panjang)
        for (const s of [-1, 1]) {
          const ekor = limb(curve([s * 0.23, 0.05, -0.06], [s * 0.33, 0.06, -0.06], [s * 0.375, -0.08, -0.03], [s * 0.33, -0.23, 0.01]), (u) => 0.022 + Math.sin(Math.min(1, u * 1.05) * Math.PI) ** 0.8 * 0.056, 16, 14)
          g.push(paintBy(ekor, (_x, y, _z, out) => out.copy(terang).multiplyScalar(0.9 + smoothstep(-0.2, 0.04, y) * 0.55)))
          parts.push({ geo: paint(place(ball(0.036, 12, 10), [s * 0.265, 0.045, -0.06]), t.aksen), mat: 'plastik' })
        }
      break
    }
    case 'cepol': {
      // Ditarik ke belakang, alurnya mengarah ke sanggul.
      g.push(batok({ garis: GARIS.sanggul, tebal: 1.075, alur: 16, puntir: 0, warna: terang }))
      const s = m.poni === 1 ? -1 : 1
      if (m.poni !== 2) for (let i = 0; i < 3; i++) g.push(helai([s * -0.4, 0.75 + i * 0.16], [s * (0.92 - i * 0.12), 0.36 + i * 0.16], 0.044, terang, 0.05))
      const c = deform(ball(0.1, 26, 18), (v) => v.multiplyScalar(1 + Math.abs(Math.sin(Math.atan2(v.x, v.z) * 2.5 + v.y * 22)) * 0.06))
      g.push(paintBy(place(c, [0, 0.29, -0.06], [-0.3, 0, 0], [1, 0.88, 1]), (_x, y, _z, out) => out.copy(terang).multiplyScalar(0.95 + smoothstep(0.24, 0.36, y) * 0.7)))
      parts.push({ geo: paint(place(new TorusGeometry(0.066, 0.017, ruas(8, 5), ruas(26, 12)), [0, 0.238, -0.045], [Math.PI / 2 - 0.3, 0, 0]), t.aksen), mat: 'kain' })
      break
    }
    case 'hijab':
      return hijab(t, m)
    case 'peci': {
      g.push(batok({ garis: GARIS.pendek, tebal: 1.06, warna: terang }))
      const peci = lathe([[0.232, 0.085], [0.243, 0.09], [0.236, 0.2], [0.226, 0.258], [0.212, 0.268], [0.1, 0.264], [0, 0.262]], 44)
      deform(peci, (v) => {
        v.z *= 1.07
        v.y += v.z * 0.12 * smoothstep(0.1, 0.2, v.y)
      })
      parts.push({ geo: paint(uv(place(peci, [0, 0, 0], [-0.08, 0, 0]), 4, 1), t.celemek ? t.aksen : '#1d1c24'), mat: 'kain' })
      break
    }
    case 'helm': {
      const cangkang = deform(ball(0.315, 40, 26), (v) => {
        v.y = Math.max(v.y, -0.1) + 0.045
      })
      // Mukanya terbuka, kacanya terangkat di atas dahi.
      const helm = paintBy(cangkang, (_x, y, z, out) => out.set(y > 0.15 && y < 0.185 ? '#fff6df' : t.aksen).multiplyScalar(z > 0.2 && y < 0.1 ? 0.6 : 1))
      const p = helm.getAttribute('position')
      for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.12 && p.getY(i) < 0.12) p.setZ(i, 0.12)
      helm.computeVertexNormals()
      const kaca = place(new CylinderGeometry(0.325, 0.325, 0.1, ruas(30, 10), 1, true, -0.85, 1.7), [0, 0.2, 0.01], [-0.32, 0, 0])
      return [{ geo: merge([helm, paint(kaca, '#1d2836')]), mat: 'plastik' }]
    }
    case 'topi': {
      g.push(batok({ garis: GARIS.pendek, tebal: 1.06, warna: terang }))
      const mahkota = lathe([[0.262, 0.075], [0.272, 0.08], [0.268, 0.16], [0.215, 0.245], [0.11, 0.285], [0, 0.292]], 48)
      const lidah = deform(ball(1, 34, 12), (v) => {
        v.set(v.x * 0.215, v.y * 0.011 - v.x * v.x * 0.045 + 0.085, 0.21 + v.z * 0.2)
      })
      const kancing = place(ball(0.016, 10, 8), [0, 0.292, 0])
      const topi = [paintBy(mahkota, (x, _y, z, out) => out.set(z > 0.02 && Math.abs(x) < 0.14 ? t.warnaBaju2 : t.aksen)), paint(lidah, t.aksen), paint(kancing, t.aksen)]
      parts.push({ geo: place(merge(topi.map((x) => uv(x, 4, 1))), [0, 0, 0], [-0.1, 0, 0]), mat: 'kain' })
      break
    }
  }
  parts.push({ geo: merge(g), mat: 'rambut' })
  return parts
}

function hijab(t: Tampang, m: Muka): Part[] {
  const aksen = new Color(t.aksen)
  const lipat = (x: number, y: number, z: number, out: Color) => out.copy(aksen).multiplyScalar(0.86 + noise.noise3(x * 14, y * 9, z * 14) * 0.16)
  // Bukaan muka berbentuk oval. `a` = 0 di atas dahi, berputar mengelilingi muka.
  const [LX, LY] = m.poni === 1 ? [0.68, 0.77] : [0.73, 0.8]
  const bukaan = (a: number) => {
    const x = Math.sin(a)
    const y = Math.cos(a)
    // Jarak dari tengah oval, dihitung sampai tepinya.
    const A = (x / LX) ** 2 + (y / LY) ** 2
    const B = (0.04 * y) / LY ** 2
    return (-B + Math.sqrt(B * B + A * (1 - (0.04 / LY) ** 2))) / A
  }
  // Batok yang ubun-ubunnya di belakang kepala, jadi garis rambutnya melingkari muka.
  const kerudung = batok({ garis: (a) => -Math.sqrt(1 - bukaan(a) ** 2), tebal: 1.125, alur: 9, dalam: 0.02, puntir: 0.8, warna: aksen })
  // Ubun-ubun batok ada di +y, diputar ke belakang (-z).
  place(kerudung, [0, 0, 0], [-Math.PI / 2, 0, 0])
  const p = kerudung.getAttribute('position')
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setZ(i, p.getZ(i) + p.getY(i) * 0.12)
  kerudung.setAttribute('uv', new BufferAttribute(new Float32Array(p.count * 2), 2))
  const u = kerudung.getAttribute('uv')
  for (let i = 0; i < p.count; i++) u.setXY(i, Math.atan2(p.getX(i), p.getZ(i)) * 1.2, p.getY(i) * 5)
  // Lis tipis di sekeliling muka supaya tepinya tegas.
  const lis = tube(
    Array.from({ length: 29 }, (_, i): V3 => {
      const a = (i / 28) * Math.PI * 2
      const b = bukaan(a)
      const y = Math.cos(a) * b * R * 1.07
      return [Math.sin(a) * b * R * 1.07, y, Math.sqrt(1 - b * b) * R * 1.07 + (y < 0 ? y * 0.12 : 0)]
    }),
    0.0105,
    56,
    7,
  )
  const tudung = lathe([[0.3, -0.45], [0.292, -0.44], [0.27, -0.36], [0.225, -0.28], [0.19, -0.2], [0.2, -0.12]], 72)
  deform(tudung, (v) => {
    const a = Math.atan2(v.x, v.z)
    const bawah = smoothstep(-0.2, -0.45, v.y)
    const lipatan = 1 + Math.sin(a * 11 + v.y * 8) * 0.035 * bawah
    v.x *= lipatan
    v.z *= lipatan * 0.86
    v.y -= Math.max(0, Math.cos(a)) * 0.05 * bawah
  })
  const pin = paint(place(ball(0.013, 10, 8), [0.03, -0.262, 0.195]), '#ffe9a8')
  return [
    { geo: merge([paintBy(kerudung, lipat), paint(lis, aksen.clone().multiplyScalar(0.72)), uv(paintBy(tudung, lipat), 3, 1)]), mat: 'kain' },
    { geo: pin, mat: 'kilap' },
  ]
}

function kacamata(t: Tampang, m: Muka): Part[] {
  const g: BufferGeometry[] = []
  const warna = '#26190f'
  const r = 0.0056
  for (const s of [-1, 1]) {
    const lensa =
      m.kacamata === 'bulat'
        ? new TorusGeometry(0.057, r, ruas(8, 4), ruas(34, 14))
        : tube(Array.from({ length: 24 }, (_, i): V3 => { const a = (i / 24) * Math.PI * 2; const k = 1 / (Math.abs(Math.cos(a)) ** 4 + Math.abs(Math.sin(a)) ** 4) ** 0.25; return [Math.cos(a) * k * 0.055, Math.sin(a) * k * 0.043, 0] }).concat([[0.055, 0, 0]]), r, 44, 7)
    g.push(paint(place(lensa, diKepala(s * m.jarakMata, 0.02, 1.1), [0, s * 0.3, 0]), warna))
    // Gagangnya menempel di pelipis lalu hilang di balik telinga. Di balik hijab tidak kelihatan.
    if (t.rambut !== 'hijab') g.push(paint(tube([diKepala(s * (m.jarakMata + 0.24), 0.05, 1.09), diKepala(s * 1, 0.05, 1.045), diKepala(s * 1.45, 0.05, 1.03)], r, 10, 6), warna))
  }
  g.push(paint(tube([diKepala(-m.jarakMata + 0.23, 0.05, 1.12), diKepala(0, 0.07, 1.13), diKepala(m.jarakMata - 0.23, 0.05, 1.12)], r, 8, 6), warna))
  return [{ geo: merge(g), mat: 'kilap' }]
}

function kumis(t: Tampang): Part {
  const k = [-1, 1].map((s) => {
    const pts = [0, 0.5, 1].map((u) => diKepala(s * (0.03 + u * 0.26), -0.285 - u * u * 0.05, 1.015)) as [V3, V3, V3]
    return paint(limb(curve(...pts), (u) => 0.0155 * Math.sqrt(1 - u * 0.97), 10, 9), t.warnaRambut)
  })
  return { geo: merge(k), mat: 'rambut' }
}

export const kepala = (t: Tampang, m: Muka): Part[] => {
  const parts: Part[] = [{ geo: wajah(t, m), mat: 'kulit' }, ...rambut(t, m), ...(t.kacamata ? kacamata(t, m) : []), ...(t.kumis ? [kumis(t)] : [])]
  for (const p of parts) bentukKepala(p.geo, m)
  return parts
}

export function mata(t: Tampang, m: Muka): Part[] {
  const g: BufferGeometry[] = []
  const kelopak: BufferGeometry[] = []
  const [lx, ly] = { bulat: [0.029, 0.041], besar: [0.033, 0.047], sayu: [0.03, 0.041], sipit: [0.032, 0.031] }[m.mata] as [number, number]
  for (const s of [-1, 1]) {
    const yaw = s * m.jarakMata
    g.push(paint(place(ball(1, 16, 12), diKepala(yaw, 0.02, 0.985), [0, yaw, 0], [lx, ly, 0.017]), '#140c0a'))
    // Iris cokelat di separuh bawah, lalu dua titik kilau.
    g.push(paint(place(ball(1, 12, 8), diKepala(yaw, 0.02 - ly * 1.1, 1.022), [0, yaw, 0], [lx * 0.66, ly * 0.51, 0.009]), '#5a2c14'))
    g.push(paint(place(ball(ly * 0.24, 7, 5), diKepala(yaw - 0.035, 0.02 + ly * 1.45, 1.05)), '#ffffff'))
    g.push(paint(place(ball(ly * 0.125, 6, 4), diKepala(yaw + 0.045, 0.02 - ly * 1.7, 1.055)), '#ffffff'))
    if (m.mata === 'sayu')
      kelopak.push(paint(place(deform(ball(1, 16, 10), (v) => { v.y = Math.max(v.y, 0.12) }), diKepala(yaw, 0.02, 0.99), [0.1, yaw, s * -0.16], [lx * 1.16, ly * 1.12, 0.021]), new Color(t.kulit).multiplyScalar(0.86)))
    if (m.bulu)
      for (const [a, b] of [[0.1, 0.17], [0.135, 0.105]] as const) g.push(paint(tube([diKepala(yaw + s * (a - 0.03), b - 0.035, 1.02), diKepala(yaw + s * a, b, 1.045), diKepala(yaw + s * (a + 0.055), b + 0.04, 1.05)], 0.0034, 6, 5), '#140c0a'))
  }
  const parts: Part[] = [{ geo: merge(g), mat: 'kilap' }]
  if (kelopak.length) parts.push({ geo: merge(kelopak), mat: 'kulit' })
  for (const p of parts) bentukKepala(p.geo, m)
  return parts
}

export function alis(t: Tampang, m: Muka): Part[] {
  const [tebal, lengkung] = { tipis: [0.0062, 0.008], tebal: [0.0115, 0.009], lurus: [0.0085, 0.001], lengkung: [0.007, 0.012] }[m.alis] as [number, number]
  const g = limb(curve([-0.036, -lengkung * 0.6, 0], [0, lengkung * 0.7, 0.006], [0.036, -lengkung * 0.6, 0]), (u) => tebal * (0.35 + 0.65 * Math.sin(u * Math.PI)), 10, 8)
  return [{ geo: paint(g, t.rambut === 'kuncir' && t.warnaRambut.startsWith('#ff') ? '#7a2a55' : t.warnaRambut), mat: 'rambut' }]
}

/** Tengah mulut di kepala. Mulutnya punya tulang sendiri supaya bisa cemberut atau tertawa. */
export const POSISI_MULUT: V3 = (() => {
  const [, y, z] = diKepala(0, -0.42)
  return [0, y, z * 1.005]
})()

/** Kedalaman kulit di sekitar mulut, dihitung dari tengah mulut. */
const cekung = (x: number, y: number) => Math.sqrt(Math.max(0, R * R - x * x - ((y + POSISI_MULUT[1]) / 0.95) ** 2)) * 0.97 - POSISI_MULUT[2]

export function mulut(m: Muka): Part[] {
  const [w, naik, miring] = { senyum: [0.047, 0.019, 0], lebar: [0.062, 0.026, 0], kecil: [0.03, 0.011, 0], miring: [0.048, 0.015, 0.011] }[m.mulut] as [number, number, number]
  const titik = [-1, -0.5, 0, 0.5, 1].map((k): V3 => {
    const x = k * w
    const y = k * k * naik + k * miring
    return [x, y, cekung(x, y) + 0.004]
  })
  const g = [tube(titik, 0.0056, 18, 8), ...(m.mulut === 'lebar' ? [titik[0]!, titik[4]!].map((p) => place(ball(0.0075, 8, 6), p)) : [])]
  return [{ geo: merge(g.map((x) => paint(x, '#7a1f1c'))), mat: 'kulit' }]
}

/** Mulut terbuka waktu tertawa atau makan: rongga, gigi atas, dan lidah. */
export function mulutBuka(m: Muka): Part[] {
  const w = m.mulut === 'lebar' ? 0.052 : m.mulut === 'kecil' ? 0.034 : 0.044
  // Bentuk D rebah: atasnya datar, bawahnya bulat, dan menempel di lengkung kepala.
  const lempeng = (lebar: number, atas: number, bawah: number, maju: number, warna: string) =>
    paint(
      deform(ball(1, 18, 12), (v) => {
        const x = v.x * lebar
        const y = v.y > 0 ? v.y * atas : v.y * bawah
        v.set(x, y, cekung(x, y) + v.z * 0.006 + maju)
      }),
      warna,
    )
  const lidah = place(lempeng(w * 0.6, 0.008, 0.012, 0.0045, '#e0605e'), [0, -0.024, 0])
  return [{ geo: merge([lempeng(w, 0.009, 0.04, 0, '#5a1214'), place(lempeng(w * 0.72, 0.004, 0.009, 0.0035, '#fff8ea'), [0, 0.001, 0]), lidah]), mat: 'kulit' }]
}
