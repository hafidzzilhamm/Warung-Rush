import { Color, CylinderGeometry, PlaneGeometry, TorusGeometry, Vector3 } from 'three'
import { createNoise, lerp, smoothstep } from '../../lib/noise'
import { createRng } from '../../lib/rng'
import { ball, box, curve, deform, lathe, limb, merge, paint, paintBy, place, tube, uv, type Part, type V3 } from './helpers'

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
  }
}

/** Semua bagian tubuh, masing-masing berpusat di sendinya supaya bisa dianimasikan. */
export interface BadanPembeli {
  kepala: Part[]
  alisKiri: Part[]
  alisKanan: Part[]
  mata: Part[]
  mulut: Part[]
  badan: Part[]
  lenganKiri: Part[]
  lenganKanan: Part[]
  kakiKiri: Part[]
  kakiKanan: Part[]
}

/** Ukuran rangka dalam meter, dari telapak kaki. */
export const RANGKA = { pinggul: 0.44, bahu: 0.86, leher: 0.93, kepala: 1.17, bahuX: 0.185, kakiX: 0.085 }
const R = 0.255

const noise = createNoise(99)
const tmp = new Color()

/** Titik di permukaan kepala dari sudut yaw dan pitch, agak keluar sejauh `luar`. */
const diKepala = (yaw: number, pitch: number, luar = 1): V3 => [Math.sin(yaw) * Math.cos(pitch) * R * luar, Math.sin(pitch) * R * 0.95 * luar, Math.cos(yaw) * Math.cos(pitch) * R * luar]

function wajah(t: Tampang) {
  const kulit = new Color(t.kulit)
  const pipi = new Color(t.kulit).lerp(tmp.set('#ff5a4a'), 0.42)
  const kepala = deform(ball(R, 30, 22), (v) => {
    const pipiTembam = smoothstep(0.02, -0.12, v.y) * smoothstep(-0.26, -0.05, v.y)
    v.x *= 1 + pipiTembam * 0.07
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
  potong.push(paint(place(ball(0.029, 14, 10), diKepala(0, -0.13, 1.02), [0, 0, 0], [1.05, 0.82, 0.8]), kulit.clone().lerp(pipi, 0.45)))
  potong.push(paint(place(new CylinderGeometry(0.062, 0.075, 0.12, 18), [0, -0.255, -0.01]), kulit.clone().multiplyScalar(0.82)))
  return merge(potong)
}

/**
 * Rambut dari bola yang vertexnya didorong keluar di atas garis rambut
 * dan disembunyikan ke dalam kepala di bawahnya.
 */
function helm(garis: (depan: number, sisi: number, azim: number) => number, tebal: number, helai: number, warna: Color, bentuk?: (v: Vector3, a: number) => void) {
  const g = ball(1, 42, 26)
  deform(g, (v) => {
    const h = Math.hypot(v.x, v.z) || 1e-6
    const depan = v.z / h
    const azim = Math.atan2(v.x, v.z)
    const a = smoothstep(-0.035, 0.035, v.y - garis(depan, Math.abs(v.x) / h, azim))
    const serat = Math.sin(azim * 26 + noise.noise3(v.x * 3, v.y * 3, v.z * 3) * 4) * helai * smoothstep(1, 0.7, v.y)
    v.multiplyScalar(R * lerp(0.86, tebal + serat, a))
    v.y *= 0.97
    bentuk?.(v, a)
  })
  return paintBy(g, (x, y, z, out) => {
    const kilau = noise.noise3(x * 40, y * 6, z * 40) * 0.5 + 0.5
    out.copy(warna).multiplyScalar(0.75 + kilau * 0.75 + smoothstep(0.1, R, y) * 0.35)
  })
}

function rambut(t: Tampang): Part[] {
  const w = new Color(t.warnaRambut)
  const parts: Part[] = []
  const pendek = (tebal = 1.1) => helm((d, s) => (d > 0 ? lerp(-0.02, 0.5, d) : lerp(-0.02, -0.5, -d)) - (s > 0.93 && d > -0.2 ? 0.1 : 0), tebal, 0.012, w)

  switch (t.rambut) {
    case 'pendek': {
      // Poni jabrik kecil di depan.
      const poni = []
      for (let i = 0; i < 9; i++) {
        const yaw = (i - 4) * 0.17
        const g = place(ball(1, 10, 8), diKepala(yaw, 0.6 + (i % 2) * 0.08, 1.06), [-0.7, yaw, (i - 4) * 0.12], [0.034, 0.06, 0.026])
        poni.push(paint(g, w.clone().multiplyScalar(1.2 + (i % 3) * 0.12)))
      }
      parts.push({ geo: merge([pendek(), ...poni]), mat: 'rambut' })
      break
    }
    case 'belahSamping': {
      const g = helm((d, s, az) => (d > 0 ? lerp(0, 0.52 - az * 0.22, d) : lerp(0, -0.5, -d)) - (s > 0.93 ? 0.08 : 0), 1.1, 0.01, w, (v, a) => {
        // Jambul disisir ke satu sisi.
        if (v.z > 0) v.y += a * smoothstep(-0.05, 0.2, v.y) * (0.035 + v.x * 0.16)
      })
      parts.push({ geo: g, mat: 'rambut' })
      break
    }
    case 'kribo': {
      const rng = createRng(5)
      const g = [helm((d, s) => (d > 0 ? lerp(-0.05, 0.44, d) : lerp(-0.05, -0.42, -d)) - (s > 0.93 ? 0.06 : 0), 1.16, 0, w)]
      for (let i = 0; i < 90; i++) {
        const y = 1 - (i / 89) * 1.32
        const a = i * 2.39996
        const h = Math.sqrt(Math.max(0, 1 - y * y))
        const x = Math.cos(a) * h
        const z = Math.sin(a) * h
        const batas = z > 0 ? lerp(0.02, 0.5, z / (h || 1)) : -0.35
        if (y < batas) continue
        const rr = R * 1.2
        g.push(paint(place(ball(rng.range(0.046, 0.062), 7, 5), [x * rr, y * rr, z * rr]), w.clone().multiplyScalar(rng.range(0.9, 1.7))))
      }
      parts.push({ geo: merge(g), mat: 'rambut' })
      break
    }
    case 'bob':
    case 'cepol':
    case 'kuncir': {
      const panjang = t.rambut === 'bob'
      const g = [
        helm(
          (d, _s, az) => {
            const poni = 0.3 + Math.sin(az * 15) * 0.025
            const samping = panjang ? -0.72 : -0.12
            return d > 0.62 ? lerp(samping, poni, smoothstep(0.62, 0.76, d)) : d > 0 ? samping : lerp(samping, panjang ? -0.85 : -0.5, -d)
          },
          panjang ? 1.13 : 1.1,
          0.012,
          w,
          panjang
            ? (v, a) => {
                const bawah = smoothstep(0.02, -0.2, v.y) * a
                v.x *= 1 + bawah * 0.1
                v.y -= bawah * 0.05
              }
            : undefined,
        ),
      ]
      if (t.rambut === 'cepol') {
        const c = deform(ball(0.105, 26, 18), (v) => v.multiplyScalar(1 + Math.sin(Math.atan2(v.x, v.z) * 7 + v.y * 40) * 0.04))
        g.push(paint(place(c, [0, 0.29, -0.06], [-0.3, 0, 0]), w.clone().multiplyScalar(1.35)))
        parts.push({ geo: paint(place(new TorusGeometry(0.066, 0.017, 8, 26), [0, 0.232, -0.045], [Math.PI / 2 - 0.3, 0, 0]), t.aksen), mat: 'kain' })
      }
      if (t.rambut === 'kuncir') {
        for (const s of [-1, 1]) {
          const ekor = limb(curve([s * 0.23, 0.02, -0.06], [s * 0.34, 0, -0.06], [s * 0.37, -0.13, -0.03], [s * 0.34, -0.25, 0]), (u) => 0.03 + Math.sin(Math.min(1, u * 1.08) * Math.PI) * 0.042, 16, 14)
          g.push(paint(ekor, w.clone().multiplyScalar(1.35)))
          parts.push({ geo: paint(place(ball(0.036, 12, 10), [s * 0.265, 0.018, -0.06]), t.aksen), mat: 'plastik' })
        }
      }
      parts.push({ geo: merge(g), mat: 'rambut' })
      break
    }
    case 'hijab': {
      const aksen = new Color(t.aksen)
      const lipat = (x: number, y: number, z: number, out: Color) => out.copy(aksen).multiplyScalar(0.86 + noise.noise3(x * 14, y * 9, z * 14) * 0.16)
      const kerudung = deform(ball(1, 48, 34), (v) => {
        // Bukaan wajah berbentuk oval.
        const ov = Math.hypot(v.x / 0.72, (v.y + 0.04) / 0.8)
        const a = v.z > 0 ? smoothstep(0.93, 1.03, ov) : 1
        const lipatan = Math.sin(Math.atan2(v.x, v.y) * 9 + v.z * 5) * 0.012 * a
        v.multiplyScalar(R * lerp(0.84, 1.125 + lipatan, a))
        if (v.y < 0) v.z += a * v.y * 0.12
      })
      const N = 72
      const tudung = lathe(
        [
          [0.3, -0.45],
          [0.292, -0.44],
          [0.27, -0.36],
          [0.225, -0.28],
          [0.19, -0.2],
          [0.2, -0.12],
        ],
        N,
      )
      deform(tudung, (v) => {
        const a = Math.atan2(v.x, v.z)
        const bawah = smoothstep(-0.2, -0.45, v.y)
        const lipatan = 1 + Math.sin(a * 11 + v.y * 8) * 0.035 * bawah
        v.x *= lipatan
        v.z *= lipatan * 0.86
        v.y -= Math.max(0, Math.cos(a)) * 0.05 * bawah
      })
      const pin = paint(place(ball(0.013, 10, 8), [0.03, -0.262, 0.195]), '#ffe9a8')
      parts.push({ geo: merge([uv(paintBy(kerudung, lipat), 3, 2), uv(paintBy(tudung, lipat), 3, 1)]), mat: 'kain' }, { geo: pin, mat: 'kilap' })
      break
    }
    case 'peci': {
      parts.push({ geo: pendek(1.07), mat: 'rambut' })
      const peci = lathe([[0.232, 0.085], [0.243, 0.09], [0.236, 0.2], [0.226, 0.258], [0.212, 0.268], [0.1, 0.264], [0, 0.262]], 44)
      deform(peci, (v) => {
        v.z *= 1.07
        v.y += v.z * 0.12 * smoothstep(0.1, 0.2, v.y)
      })
      parts.push({ geo: paint(uv(place(peci, [0, 0, 0], [-0.08, 0, 0]), 4, 1), t.celemek ? t.aksen : '#1d1c24'), mat: 'kain' })
      break
    }
    case 'helm': {
      const batok = deform(ball(0.315, 40, 26), (v) => {
        v.y = Math.max(v.y, -0.1) + 0.045
      })
      // Mukanya terbuka, kacanya terangkat di atas dahi.
      const helm = paintBy(batok, (_x, y, z, out) => out.set(y > 0.15 && y < 0.185 ? '#fff6df' : t.aksen).multiplyScalar(z > 0.2 && y < 0.1 ? 0.6 : 1))
      const p = helm.getAttribute('position')
      for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.12 && p.getY(i) < 0.12) p.setZ(i, 0.12)
      helm.computeVertexNormals()
      const kaca = place(new CylinderGeometry(0.325, 0.325, 0.1, 30, 1, true, -0.85, 1.7), [0, 0.2, 0.01], [-0.32, 0, 0])
      parts.push({ geo: merge([helm, paint(kaca, '#1d2836')]), mat: 'plastik' })
      break
    }
    case 'topi': {
      parts.push({ geo: pendek(1.07), mat: 'rambut' })
      const mahkota = lathe([[0.262, 0.075], [0.272, 0.08], [0.268, 0.16], [0.215, 0.245], [0.11, 0.285], [0, 0.292]], 48)
      const lidah = deform(ball(1, 34, 12), (v) => {
        v.set(v.x * 0.215, v.y * 0.011 - v.x * v.x * 0.045 + 0.085, 0.21 + v.z * 0.2)
      })
      const kancing = place(ball(0.016, 10, 8), [0, 0.292, 0])
      const topi = [paintBy(mahkota, (x, _y, z, out) => out.set(z > 0.02 && Math.abs(x) < 0.14 ? t.warnaBaju2 : t.aksen)), paint(lidah, t.aksen), paint(kancing, t.aksen)]
      parts.push({ geo: place(merge(topi.map((g) => uv(g, 4, 1))), [0, 0, 0], [-0.1, 0, 0]), mat: 'kain' })
      break
    }
  }
  return parts
}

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
  const kain = deform(new PlaneGeometry(1, 1, 14, 12), (v) => {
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
  const kulit = [place(ball(0.05, 14, 10), [s * 0.01, -0.408, 0.035], [0, 0, 0], [0.9, 0.55, 1.6]), place(new CylinderGeometry(0.036, 0.036, 0.07, 12), [s * 0.008, -0.385, 0])]
  // Sandal jepit.
  const sol = paint(place(ball(1, 22, 10), [s * 0.01, -0.43, 0.035], [0, 0, 0], [0.054, 0.012, 0.096]), '#f2f2f2')
  const tali = [-1, 1].map((k) => paint(tube([[s * 0.01, -0.4, 0.098], [s * 0.01 + k * 0.03, -0.388, 0.06], [s * 0.01 + k * 0.047, -0.42, 0.01]], 0.0075, 10, 6), '#2766c9'))
  return [
    { geo: celana, mat: 'kain' },
    { geo: merge(kulit.map((g) => paint(g, t.kulit))), mat: 'kulit' },
    { geo: merge([sol, ...tali]), mat: 'plastik' },
  ]
}

function mata(): Part[] {
  const g = []
  for (const s of [-1, 1]) {
    const yaw = s * 0.36
    g.push(paint(place(ball(1, 14, 10), diKepala(yaw, 0.02, 0.985), [0, yaw, 0], [0.029, 0.041, 0.017]), '#140c0a'))
    // Iris cokelat di separuh bawah, lalu dua titik kilau.
    g.push(paint(place(ball(1, 12, 8), diKepala(yaw, -0.025, 1.022), [0, yaw, 0], [0.019, 0.021, 0.009]), '#5a2c14'))
    g.push(paint(place(ball(0.0095, 7, 5), diKepala(yaw - 0.035, 0.085, 1.05)), '#ffffff'))
    g.push(paint(place(ball(0.005, 6, 4), diKepala(yaw + 0.045, -0.05, 1.055)), '#ffffff'))
  }
  return [{ geo: merge(g), mat: 'kilap' }]
}

function alis(t: Tampang): Part[] {
  const g = limb(curve([-0.034, -0.004, 0], [0, 0.006, 0.006], [0.034, -0.004, 0]), (u) => 0.0032 + Math.sin(u * Math.PI) * 0.0052, 10, 8)
  return [{ geo: paint(g, t.warnaRambut), mat: 'rambut' }]
}

function mulut(t: Tampang): Part[] {
  const [, y] = diKepala(0, -0.42)
  const senyum: V3[] = [-1, -0.5, 0, 0.5, 1].map((k) => {
    const x = k * 0.047
    const yy = y + k * k * 0.019
    return [x, yy, Math.sqrt(Math.max(0, R * R - x * x - (yy / 0.95) ** 2)) * 0.97 + 0.003]
  })
  const g = [paint(tube(senyum, 0.0058, 18, 8), '#7a1f1c')]
  const parts: Part[] = [{ geo: merge(g), mat: 'kulit' }]
  if (t.kumis) {
    const k = [-1, 1].map((s) => {
      const pts = [0, 0.5, 1].map((u): V3 => {
        const [vx, vy, vz] = diKepala(s * (0.03 + u * 0.24), -0.27 - u * u * 0.05, 1.015)
        return [vx, vy, vz]
      })
      return paint(limb(curve(...pts), (u) => 0.0135 * (1 - u * 0.75), 10, 9), t.warnaRambut)
    })
    parts.push({ geo: merge(k), mat: 'rambut' })
  }
  return parts
}

function kacamata(): Part[] {
  const bingkai = []
  for (const s of [-1, 1]) {
    bingkai.push(paint(place(new TorusGeometry(0.06, 0.0062, 8, 34), diKepala(s * 0.37, 0.02, 1.1), [0, s * 0.3, 0]), '#26190f'))
    bingkai.push(paint(tube([diKepala(s * 0.62, 0.05, 1.09), diKepala(s * 1.05, 0.05, 1.08), diKepala(s * 1.5, 0.03, 1.06)], 0.0055, 10, 6), '#26190f'))
  }
  bingkai.push(paint(tube([diKepala(-0.13, 0.05, 1.12), diKepala(0, 0.08, 1.14), diKepala(0.13, 0.05, 1.12)], 0.0055, 8, 6), '#26190f'))
  return [{ geo: merge(bingkai), mat: 'kilap' }]
}

export function rakitBadan(t: Tampang): BadanPembeli {
  return {
    kepala: [{ geo: wajah(t), mat: 'kulit' }, ...rambut(t), ...(t.kacamata ? kacamata() : [])],
    alisKiri: alis(t),
    alisKanan: alis(t),
    mata: mata(),
    mulut: mulut(t),
    badan: badan(t),
    lenganKiri: lengan(t, -1),
    lenganKanan: lengan(t, 1),
    kakiKiri: kaki(t, -1),
    kakiKanan: kaki(t, 1),
  }
}

/** Posisi alis di kepala. */
export const POSISI_ALIS = diKepala(0.37, 0.3, 1.02)
