import { Color, CylinderGeometry, PlaneGeometry } from 'three'
import { createNoise, lerp, smoothstep } from '../../lib/noise'
import { createRng } from '../../lib/rng'
import { box, curve, deform, merge, paint, paintBy, place, uv, type Part, type V3 } from './helpers'
import * as K from './kepala'
import { ball, lathe, limb, ruas, tube } from './kepala'

export type Rambut = 'pendek' | 'belahSamping' | 'kribo' | 'bob' | 'cepol' | 'kuncir' | 'hijab' | 'peci' | 'topi' | 'helm'
type Baju = 'polos' | 'garis' | 'batik' | 'raglan'

export interface Tampang {
  kulit: string
  rambut: Rambut
  warnaRambut: string
  /** Warna hijab, topi, atau ikat rambut. */
  aksen: string
  baju: Baju
  warnaBaju: string
  warnaBaju2: string
  celana: string
  kacamata: boolean
  kumis: boolean
  gemuk: number
  tinggi: number
  muka?: K.Muka
  /** Warna celemek, khusus orang warung. */
  celemek?: string
}

const GAYA_PRIA: Rambut[] = ['pendek', 'belahSamping', 'kribo', 'peci', 'topi']
const GAYA_WANITA: Rambut[] = ['bob', 'cepol', 'kuncir', 'hijab', 'hijab']

/** Seed yang sama selalu menghasilkan orang yang sama. */
export function buatTampang(seed: number): Tampang {
  const rng = createRng(seed * 7919 + 13)
  const pria = rng.chance(0.5)
  return {
    kulit: rng.pick(['#f0b98d', '#dc9a68', '#c78150', '#b36d3f', '#96562f']),
    rambut: rng.pick(pria ? GAYA_PRIA : GAYA_WANITA),
    warnaRambut: rng.pick(['#17110f', '#241712', '#35211a', '#4a2c1c']),
    aksen: rng.pick(['#f2a7b5', '#58b8a8', '#f4c542', '#8a6fd1', '#e85d4a', '#e9e2d0']),
    baju: rng.pick<Baju>(['polos', 'garis', 'batik', 'raglan']),
    warnaBaju: rng.pick(['#e8503a', '#f0a92b', '#2f9e78', '#3c78d8', '#d35a94', '#f1ead8', '#7d59c4']),
    warnaBaju2: rng.pick(['#fff5e2', '#22304f', '#ffd35c', '#1f5c50']),
    celana: rng.pick(['#33415f', '#4b3b34', '#262a35', '#6b6450']),
    kacamata: rng.chance(0.28),
    kumis: pria && rng.chance(0.35),
    gemuk: rng.range(0.9, 1.2),
    tinggi: rng.range(0.95, 1.06),
    muka: K.buatMuka(rng, pria),
  }
}

/** Semua bagian tubuh, masing-masing berpusat di sendinya supaya bisa dianimasikan. */
export interface BadanPembeli {
  kepala: Part[]
  alisKiri: Part[]
  alisKanan: Part[]
  mata: Part[]
  mulut: Part[]
  mulutBuka: Part[]
  badan: Part[]
  lenganKiri: Part[]
  lenganKanan: Part[]
  kakiKiri: Part[]
  kakiKanan: Part[]
}

/** Ukuran rangka dalam meter, dari telapak kaki. */
export const RANGKA = { pinggul: 0.44, bahu: 0.86, leher: 0.93, kepala: 1.17, bahuX: 0.185, kakiX: 0.085 }

const noise = createNoise(99)

function badan(t: Tampang): Part[] {
  const g = 0.4 + t.gemuk * 0.6
  const perut = 0.165 * (0.2 + t.gemuk * 0.8)
  const P = RANGKA.pinggul
  const baju = lathe(
    [
      [0.02, P - 0.05],
      [0.155 * g, P - 0.05],
      [0.172 * g, P - 0.04],
      [0.172 * g, P],
      [perut * 1.05, P + 0.11],
      [0.17 * g, P + 0.24],
      [0.176 * g, P + 0.34],
      [0.155, P + 0.42],
      [0.1, P + 0.475],
      [0.072, P + 0.49],
      [0.06, P + 0.482],
    ],
    46,
  )
  deform(baju, (v) => {
    const y = v.y - P
    // Dada sedikit pipih, ada kerutan di pinggang.
    v.z *= 0.84
    const kerut = noise.noise3(v.x * 13, y * 22, v.z * 13) * 0.0075 * smoothstep(0.32, 0.1, y)
    const s = 1 + kerut / 0.17
    v.x *= s
    v.z *= s
  })
  const a = new Color(t.warnaBaju)
  const b = new Color(t.warnaBaju2)
  paintBy(baju, (_x, y, _z, out) => {
    const kerah = y > P + 0.468
    if (t.baju === 'garis') out.copy(Math.floor((y - P + 0.06) / 0.052) % 2 ? b : a)
    else out.copy(a)
    if (kerah && t.baju !== 'batik') out.copy(b)
  })
  const parts: Part[] = [{ geo: uv(baju, 4, 2), mat: t.baju === 'batik' ? 'batik' : 'kain' }]
  if (t.baju === 'batik') {
    // Kemeja: jalur kancing dan kerah.
    const kancing = [0.05, 0.13, 0.21, 0.29, 0.37].map((y) => paint(place(ball(0.0085, 10, 6), [0, P + y, 0.84 * 0.172 * (y > 0.35 ? 0.98 : 1.03) * (y < 0.2 ? (perut * 1.05) / 0.172 + 0.02 : g)]), '#fff3d8'))
    parts.push({ geo: merge(kancing), mat: 'kilap' })
    const kerah = [-1, 1].map((s) => paint(place(ball(1, 14, 8), [s * 0.045, P + 0.468, 0.075], [0.75, s * 0.4, s * 0.55], [0.05, 0.009, 0.03]), a.clone().multiplyScalar(0.8)))
    parts.push({ geo: merge(kerah), mat: 'kain' })
  }
  if (t.celemek) parts.push({ geo: celemek(t.celemek, g, perut), mat: 'kain' })
  return parts
}

/** Celemek: potongan silinder yang menempel di dada, plus tali dan kantong. */
function celemek(warna: string, g: number, perut: number) {
  const P = RANGKA.pinggul
  const kain = deform(new PlaneGeometry(1, 1, ruas(14, 6), ruas(12, 6)), (v) => {
    const t = v.y + 0.5
    const lebar = lerp(1.15, 0.62, smoothstep(0.5, 0.72, t))
    const a = v.x * 2 * lebar
    const y = P - 0.12 + t * 0.52
    const r = lerp(0.186 * g, Math.max(perut * 1.05, 0.172 * g), smoothstep(P - 0.08, P + 0.1, y)) + 0.012
    v.set(Math.sin(a) * r, y, Math.cos(a) * r * 0.86)
  })
  const kantong = place(box(0.13, 0.075, 0.012, 0.006), [0, P + 0.03, 0.158 * g + 0.008], [0.05, 0, 0])
  // Punggung: tali silang, ikat pinggang, dan pita. Ini sisi yang paling sering dilihat pemain.
  const gelap = new Color(warna).multiplyScalar(0.8)
  const rp = Math.max(perut * 1.05, 0.172 * g) + 0.008
  const diPunggung = (a: number, y: number, r: number): V3 => [Math.sin(a) * r, y, -Math.cos(a) * r * 0.86]
  const tali = [-1, 1].map((s) => tube([diPunggung(s * 1.25, P + 0.36, 0.182 * g), diPunggung(s * 0.55, P + 0.31, 0.186 * g), diPunggung(-s * 0.25, P + 0.19, rp + 0.006), diPunggung(-s * 0.95, P + 0.09, rp + 0.004)], 0.012, 18, 6))
  const pinggang = tube(Array.from({ length: 9 }, (_, i) => diPunggung(-1.9 + (i / 8) * 3.8, P + 0.075, rp + 0.004)), 0.014, 26, 6)
  const pita = [-1, 1].flatMap((s) => [
    place(ball(1, 12, 8), [s * 0.05, P + 0.085, -rp * 0.86 - 0.02], [0, 0, s * 0.35], [0.05, 0.028, 0.014]),
    tube([[s * 0.01, P + 0.075, -rp * 0.86 - 0.018], [s * 0.035, P + 0.01, -rp * 0.86 - 0.022], [s * 0.05, P - 0.06, -rp * 0.86 - 0.012]], 0.011, 8, 6),
  ])
  return merge([...[...tali, pinggang, ...pita].map((x) => paint(x, gelap)), paint(uv(kain, 3), warna), paint(uv(kantong, 1), new Color(warna).multiplyScalar(0.72))])
}

function lengan(t: Tampang, s: 1 | -1): Part[] {
  // Siku ditekuk santai, telapak agak ke depan.
  const jalur = curve([0, 0, 0], [s * 0.052, -0.09, 0.0], [s * 0.074, -0.19, 0.022], [s * 0.056, -0.29, 0.07])
  const kulit = limb(jalur, (u) => lerp(0.044, 0.034, u), 14, 12)
  const telapak = place(ball(0.047, 16, 12), [s * 0.054, -0.315, 0.085], [0.5, 0, s * 0.15], [0.86, 1.12, 0.78])
  const jempol = place(ball(0.018, 10, 8), [s * 0.022, -0.305, 0.112], [0.4, 0, s * -0.6], [0.8, 1.5, 0.8])
  const lenganBaju = limb(curve([-s * 0.055, 0.012, 0], [s * 0.012, -0.012, 0], [s * 0.05, -0.075, 0.002], [s * 0.066, -0.15, 0.008]), (u) => 0.062 * Math.sqrt(1 - Math.max(0, 1 - u / 0.42) ** 2), 16, 18)
  const warna = t.baju === 'raglan' ? t.warnaBaju2 : t.warnaBaju
  const b = new Color(t.warnaBaju2)
  paintBy(lenganBaju, (_x, y, _z, out) => {
    out.set(warna)
    if (t.baju === 'garis' && Math.floor((y + 0.4) / 0.05) % 2) out.copy(b)
  })
  return [
    { geo: merge([kulit, telapak, jempol].map((g) => paint(g, t.kulit))), mat: 'kulit' },
    { geo: uv(lenganBaju, 2, 1), mat: t.baju === 'batik' ? 'batik' : 'kain' },
  ]
}

function kaki(t: Tampang, s: 1 | -1): Part[] {
  const celana = paint(uv(limb(curve([0, 0.02, 0], [s * 0.006, -0.18, 0.004], [s * 0.008, -0.375, 0]), (u) => lerp(0.082, 0.062, u), 10, 16), 2, 1), t.celana)
  const kulit = [place(ball(0.05, 14, 10), [s * 0.01, -0.408, 0.035], [0, 0, 0], [0.9, 0.55, 1.6]), place(new CylinderGeometry(0.036, 0.036, 0.07, ruas(12, 6)), [s * 0.008, -0.385, 0])]
  // Sandal jepit.
  const sol = paint(place(ball(1, 22, 10), [s * 0.01, -0.43, 0.035], [0, 0, 0], [0.054, 0.012, 0.096]), '#f2f2f2')
  const tali = [-1, 1].map((k) => paint(tube([[s * 0.01, -0.4, 0.098], [s * 0.01 + k * 0.03, -0.388, 0.06], [s * 0.01 + k * 0.047, -0.42, 0.01]], 0.0075, 10, 6), '#2766c9'))
  return [
    { geo: celana, mat: 'kain' },
    { geo: merge(kulit.map((g) => paint(g, t.kulit))), mat: 'kulit' },
    { geo: merge([sol, ...tali]), mat: 'plastik' },
  ]
}

export function rakitBadan(t: Tampang): BadanPembeli {
  const m = t.muka ?? K.MUKA_BIASA
  return {
    kepala: K.kepala(t, m),
    alisKiri: K.alis(t, m),
    alisKanan: K.alis(t, m),
    mata: K.mata(t, m),
    mulut: K.mulut(m),
    mulutBuka: K.mulutBuka(m),
    badan: badan(t),
    lenganKiri: lengan(t, -1),
    lenganKanan: lengan(t, 1),
    kakiKiri: kaki(t, -1),
    kakiKanan: kaki(t, 1),
  }
}

/** Posisi alis di kepala. */
export const POSISI_ALIS = K.diKepala(0.37, 0.3, 1.02)
