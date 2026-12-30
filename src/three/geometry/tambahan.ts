import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, PlaneGeometry, TorusGeometry, type BufferGeometry as Geo } from 'three'
import { SEED } from '../../config'
import { POS_TENDA, TENDA } from '../../game/peta'
import { createNoise, lerp, smoothstep } from '../../lib/noise'
import { createRng } from '../../lib/rng'
import { ball, box, deform, lathe, merge, paint, paintBy, place, tube, uv, type Part, type V3 } from './helpers'
import { neonKotak, neonTeks } from './warung'

/** Tamu dan tempat baru: kucing, motor ojek, gitar, sekring, TV nobar, ruko, pantai, dan stasiun. Mukanya ke +z. */

const noise = createNoise(SEED + 300)

const OREN = '#e8923a'
const BELANG = '#b8601c'
const PUTIH = '#fff3df'

/** Kucing oren. Kakinya terpisah supaya bisa dilangkahkan. */
export function kucing() {
  const bulu = (g: Geo, perut = false) => paintBy(g, (x, y, z, out) => out.set(perut && y < 0.17 ? PUTIH : Math.sin(z * 62 + x * 9) > 0.35 && y > 0.2 ? BELANG : OREN))
  const badan = bulu(place(ball(0.1, 26, 18), [0, 0.215, -0.02], [0, 0, 0], [0.82, 0.9, 1.75]), true)
  const kepala = [
    bulu(place(ball(0.092, 26, 18), [0, 0.31, 0.2], [0, 0, 0], [1.05, 0.92, 0.92])),
    paint(place(ball(0.04, 16, 10), [0, 0.288, 0.272], [0, 0, 0], [1.15, 0.75, 0.75]), PUTIH),
    paint(place(ball(0.011, 10, 8), [0, 0.303, 0.303]), '#e2707a'),
  ]
  const kilap: Geo[] = []
  for (const s of [-1, 1]) {
    kepala.push(paint(place(new CylinderGeometry(0.002, 0.036, 0.075, 4), [s * 0.054, 0.4, 0.185], [0, Math.PI / 4, s * -0.24], [1, 1, 0.55]), OREN))
    kepala.push(paint(place(new CylinderGeometry(0.001, 0.021, 0.05, 4), [s * 0.054, 0.394, 0.197], [0, Math.PI / 4, s * -0.24], [1, 1, 0.4]), '#f3b0a4'))
    kilap.push(paint(place(ball(0.019, 14, 10), [s * 0.038, 0.328, 0.272], [0, 0, 0], [0.8, 1.1, 0.55]), '#1c1408'))
    for (const k of [-1, 0, 1]) kepala.push(paint(tube([[s * 0.03, 0.288 + k * 0.006, 0.29], [s * 0.115, 0.29 + k * 0.022, 0.275]], 0.0013, 4, 4), '#ffffff'))
  }
  const ekor = bulu(tube([[0, 0, 0], [0, 0.07, -0.09], [0.02, 0.2, -0.1], [0.03, 0.29, -0.04]], 0.021, 20, 10))
  const kaki = merge([paint(place(new CylinderGeometry(0.024, 0.021, 0.15, 12), [0, -0.075, 0]), OREN), paint(place(ball(0.028, 12, 8), [0, -0.148, 0.01], [0, 0, 0], [1, 0.6, 1.25]), PUTIH)])
  return {
    badan: [{ geo: merge([badan, ...kepala]), mat: 'rambut' }, { geo: merge(kilap), mat: 'kilap' }] as Part[],
    ekor: [{ geo: ekor, mat: 'rambut' }] as Part[],
    kaki: [{ geo: kaki, mat: 'rambut' }] as Part[],
    curian: [{ geo: paint(place(ball(0.035, 14, 10), [0, 0.262, 0.33], [0, 0, 0], [1.6, 0.8, 1]), '#b8701f'), mat: 'renyah' }] as Part[],
  }
}
export const KAKI_KUCING: V3[] = [[-0.052, 0.17, 0.095], [0.052, 0.17, 0.095], [-0.052, 0.17, -0.13], [0.052, 0.17, -0.13]]

const HIJAU = '#12a14b'

/** Motor bebek pakai kotak antar di belakang. */
export function motor() {
  const plastik: Geo[] = [
    paint(place(box(0.24, 0.14, 0.62, 0.05, 3), [0, 0.42, 0.05]), '#20242e'),
    paint(place(box(0.3, 0.26, 0.72, 0.1, 4), [0, 0.52, -0.42]), HIJAU),
    paint(place(box(0.26, 0.09, 0.72, 0.04, 3), [0, 0.68, -0.36]), '#15171d'),
    // Tameng depan.
    paint(place(box(0.4, 0.62, 0.08, 0.035, 3), [0, 0.68, 0.42], [-0.3, 0, 0]), HIJAU),
    paint(place(box(0.24, 0.2, 0.2, 0.07, 4), [0, 1.02, 0.36]), HIJAU),
    paint(place(box(0.17, 0.05, 0.42, 0.025, 2), [0, 0.6, 0.72], [0.12, 0, 0]), HIJAU),
    // Kotak antar.
    paint(place(box(0.52, 0.46, 0.46, 0.04, 3), [0, 1.0, -0.78]), HIJAU),
    paint(place(box(0.54, 0.05, 0.48, 0.02, 2), [0, 1.24, -0.78]), '#0c7a38'),
    paint(place(box(0.34, 0.12, 0.02, 0.008, 1), [0, 1.03, -1.015]), '#fff6df'),
  ]
  const besi: Geo[] = [
    paint(tube([[-0.34, 1.12, 0.22], [-0.16, 1.13, 0.33], [0.16, 1.13, 0.33], [0.34, 1.12, 0.22]], 0.014, 18, 8), '#c4c8d0'),
    paint(tube([[0.13, 0.27, -0.2], [0.17, 0.27, -0.5], [0.18, 0.36, -0.9]], 0.042, 16, 12), '#9aa0ab'),
  ]
  for (const s of [-1, 1]) {
    plastik.push(paint(place(new CylinderGeometry(0.021, 0.021, 0.12, 10), [s * 0.33, 1.12, 0.23], [0, 0, Math.PI / 2]), '#15171d'))
    besi.push(paint(tube([[s * 0.07, 0.95, 0.42], [s * 0.075, 0.27, 0.72]], 0.018, 4, 8), '#8d939e'), paint(tube([[s * 0.09, 0.55, -0.3], [s * 0.09, 0.27, -0.58]], 0.02, 4, 8), '#8d939e'))
    besi.push(paint(tube([[s * 0.22, 1.13, 0.3], [s * 0.27, 1.3, 0.26]], 0.007, 4, 6), '#15171d'), paint(place(ball(0.06, 14, 8), [s * 0.28, 1.34, 0.26], [0, 0, 0], [1, 0.75, 0.25]), '#2a2f3a'))
  }
  const roda = merge([
    paint(place(new TorusGeometry(0.225, 0.048, 12, 34), [0, 0, 0], [0, Math.PI / 2, 0]), '#14151a'),
    paint(place(new TorusGeometry(0.17, 0.014, 8, 30), [0, 0, 0], [0, Math.PI / 2, 0]), '#c4c8d0'),
    ...[0, 1, 2, 3, 4].map((k) => paint(place(box(0.02, 0.34, 0.028, 0.006, 1), [0, 0, 0], [(k * Math.PI) / 5, 0, 0]), '#aab0bb')),
  ])
  return {
    badan: [
      { geo: merge([...plastik, ...besi]), mat: 'plastik' },
      { geo: merge([paint(place(ball(0.075, 18, 12), [0, 1.0, 0.45], [0, 0, 0], [1.1, 0.9, 0.5]), '#fff2cc', 4), paint(place(box(0.18, 0.045, 0.02, 0.008, 1), [0, 0.62, -0.79]), '#ff2418', 2.4)]), mat: 'nyala' },
    ] as Part[],
    roda: [{ geo: roda, mat: 'plastik' }] as Part[],
  }
}
export const RODA_MOTOR: V3[] = [[0, 0.273, 0.72], [0, 0.273, -0.6]]

/** Gitar kopong, dipegang menyilang di depan dada. */
export function gitar(): Part[] {
  const papan = (g: Geo) => paintBy(uv(g, 0.5), (_x, _y, z, out) => out.set(z > 0.03 ? '#e0a255' : '#8a4a20'))
  const badan = [papan(place(new CylinderGeometry(0.16, 0.16, 0.075, 34), [-0.12, 0, 0], [Math.PI / 2, 0, 0])), papan(place(new CylinderGeometry(0.125, 0.125, 0.075, 34), [0.07, 0, 0], [Math.PI / 2, 0, 0]))]
  const gelap = [
    paint(place(new CylinderGeometry(0.048, 0.048, 0.004, 24), [0.03, 0, 0.039], [Math.PI / 2, 0, 0]), '#1c0f08'),
    paint(place(box(0.44, 0.045, 0.022, 0.006, 1), [0.38, 0, 0.034]), '#4a2614'),
    paint(place(box(0.13, 0.065, 0.02, 0.008, 1), [0.65, 0, 0.022], [0, 0.16, 0]), '#3a1c0c'),
    paint(place(box(0.025, 0.11, 0.014, 0.004, 1), [-0.17, 0, 0.044]), '#3a1c0c'),
  ]
  for (let i = 0; i < 6; i++) gelap.push(paint(place(new BoxGeometry(0.77, 0.0016, 0.0016), [0.22, -0.016 + i * 0.0064, 0.05]), '#f2ead6'))
  return [{ geo: merge([...badan, ...gelap]), mat: 'kayu' }]
}

/** Kotak sekring di tiang, dengan tuas besar. */
export function sekring(): Part[] {
  return [
    {
      geo: merge([
        paint(place(new CylinderGeometry(0.045, 0.05, 1.9, 12), [0, 0.95, 0.09]), '#8d939e'),
        paint(place(box(0.36, 0.48, 0.14, 0.025, 2), [0, 1.36, 0]), '#d9dde4'),
        paint(place(box(0.29, 0.38, 0.02, 0.01, 1), [0, 1.36, -0.075]), '#eef0f3'),
        paint(place(box(0.05, 0.15, 0.06, 0.012, 1), [0, 1.4, -0.11], [-0.35, 0, 0]), '#d8261c'),
      ]),
      mat: 'plastik',
    },
    { geo: paint(place(ball(0.017, 12, 8), [0.1, 1.51, -0.088]), '#3dff6a', 2.4), mat: 'lampu' },
  ]
}

/** TV gantung untuk nobar. Layarnya digambar terpisah lewat shader. */
export const TV = { lebar: 1.5, tinggi: 0.84 }
export const bingkaiTv = (): Part[] => [
  {
    geo: merge([
      paint(box(TV.lebar + 0.08, TV.tinggi + 0.08, 0.06, 0.02, 2), '#0c0e14'),
      ...[-0.45, 0.45].map((x) => paint(place(new CylinderGeometry(0.012, 0.012, 0.6, 8), [x, TV.tinggi / 2 + 0.3, 0]), '#22252e')),
    ]),
    mat: 'plastik',
  },
]

/** Bendera segitiga warna-warni melintang dari tenda ke seberang jalan. */
export function umbul(): Part[] {
  const warna = ['#e2382b', '#ffcb3d', '#2f7fe0', '#27a567', '#ff8a1f', '#d35a94']
  const pos: number[] = []
  const col: number[] = []
  const tali: Geo[] = []
  const c = new Color()
  const rentang = (a: V3, b: V3, kendur: number, mulai: number) => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.34)
    const titik = (t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * kendur, lerp(a[2], b[2], t)]
    tali.push(paint(tube(Array.from({ length: 9 }, (_, i) => titik(i / 8)), 0.007, 24, 4), '#f1ead8'))
    for (let i = 0; i < n; i++) {
      const p = titik((i + 0.1) / n)
      const q = titik((i + 0.9) / n)
      pos.push(...p, ...q, (p[0] + q[0]) / 2 + 0.03, (p[1] + q[1]) / 2 - 0.3, (p[2] + q[2]) / 2 + 0.03)
      c.set(warna[(i + mulai) % warna.length]!)
      for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b)
    }
  }
  const y = TENDA.tinggi - 0.05
  rentang([-5, y, -4.1], [-1, y + 1.2, -11.2], 0.55, 0)
  rentang([1.8, y, -4.1], [-3, y + 1.2, -11.2], 0.5, 2)
  rentang([1.8, y, -4.1], [6, y + 1.2, -11.2], 0.55, 4)
  rentang([5, y, -4.1], [11, y + 1.2, -11.2], 0.6, 1)
  rentang([-5, y, -4.1], [-10.5, y + 1.2, -11.2], 0.6, 3)
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(pos.flatMap((v, i) => (i % 3 === 2 ? [] : [v]))), 2))
  g.computeVertexNormals()
  return [
    { geo: g, mat: 'terpal' },
    { geo: merge(tali), mat: 'plastik' },
  ]
}

/** Payung kecil yang dibawa pembeli waktu hujan. Pegangannya di titik asal. */
export function payungTangan(warna: string): Part[] {
  const kain = lathe([[0, 0.98], [0.2, 0.95], [0.4, 0.86], [0.55, 0.7], [0.545, 0.69], [0.39, 0.845], [0.19, 0.935], [0, 0.965]], 8)
  return [
    { geo: paintBy(uv(kain, 2), (x, _y, z, out) => out.set(warna).multiplyScalar(0.78 + 0.22 * Math.abs(Math.cos(Math.atan2(z, x) * 4)))), mat: 'terpal' },
    { geo: merge([paint(tube([[0, -0.06, 0], [0, 1.03, 0]], 0.011, 4, 8), '#c4c8d0'), paint(tube([[0, 0.02, 0], [0, -0.1, 0], [0.03, -0.135, 0], [0.06, -0.1, 0]], 0.017, 12, 8), '#3a1c0c')]), mat: 'plastik' },
  ]
}

/** Bangunan ruko pengganti tenda: tiang beton, plafon, papan nama neon, dan lantai dua. */
export function bangunanRuko([papanNama, lis]: string[]): { dalam: Part[]; muka: Part[] } {
  const lebar = TENDA.x * 2 + 0.5
  const z0 = TENDA.zJalan - 0.25
  const z1 = TENDA.zDapur + 0.45
  const zt = (z0 + z1) / 2
  const beton: Geo[] = [paint(uv(place(new BoxGeometry(lebar, 0.2, z1 - z0), [0, 3.72, zt]), 5, 4), '#efe2c8')]
  for (const x of [-5, -1.65, 1.85, 5]) beton.push(paint(uv(place(new BoxGeometry(0.2, 0.16, z1 - z0 - 0.1), [x, 3.56, zt]), 0.4, 4), '#d9c49c'))
  for (const p of POS_TENDA) {
    beton.push(paint(uv(place(box(0.26, 3.62, 0.26, 0.02, 1), [p.x, 1.81, p.z]), 0.3, 3), '#f1e6cf'))
    beton.push(paint(uv(place(box(0.32, 0.95, 0.32, 0.02, 1), [p.x, 0.475, p.z]), 0.3, 1), lis!))
  }
  const muka: Geo[] = [
    // Papan nama, balkon, lalu tembok lantai dua.
    paint(uv(place(box(lebar + 0.1, 0.98, 0.14, 0.03, 2), [0, 3.92, z0 - 0.06]), 4, 0.5), papanNama!),
    paint(uv(place(new BoxGeometry(lebar, 3.1, 0.3), [0, 5.85, z0 + 0.6]), 5, 1.5), '#e9d3a4'),
    paint(uv(place(new BoxGeometry(lebar + 0.3, 0.18, 1.1), [0, 7.45, z0 + 0.4]), 5, 0.5), lis!),
  ]
  const nyala: Geo[] = []
  for (const x of [-3.6, -1.2, 1.2, 3.6]) {
    muka.push(paint(place(box(1.36, 1.56, 0.1, 0.02, 1), [x, 5.9, z0 + 0.44]), '#fff6df'))
    nyala.push(paint(place(new BoxGeometry(1.16, 1.36, 0.04), [x, 5.9, z0 + 0.39]), '#ffb765', x < 0 ? 0.85 : 0.6))
    for (const d of [-0.2, 0.2]) muka.push(paint(place(new BoxGeometry(0.04, 1.36, 0.05), [x + d, 5.9, z0 + 0.37]), '#fff6df'))
    // Pot di balkon.
    for (const d of [-0.35, 0.05, 0.4]) muka.push(paint(place(ball(0.15, 12, 8), [x + d, 4.62, z0 + 0.12], [0, d, 0], [1.1, 0.9, 0.8]), d > 0.2 ? '#3f8f45' : '#2f7a3b'))
  }
  const teks = merge([neonTeks('WARUNG RUSH', 0.52, '#ffb400', 3.2, 0.028), neonKotak(6.2, 0.84, '#ff2f6d', 2.6, 0.02).translate(0, 0.26, 0)])
  nyala.push(place(teks.clone(), [0, 3.66, z0 - 0.16], [0, Math.PI, 0]))
  return {
    dalam: [{ geo: merge(beton), mat: 'plester' }],
    muka: [
      { geo: merge(muka), mat: 'plester' },
      { geo: merge(nyala), mat: 'lampu' },
    ],
  }
}

/** Pohon kelapa, melengkung sedikit. */
function kelapa(x: number, z: number, tinggi: number, miring: number, seed: number) {
  const rng = createRng(SEED + seed)
  const puncak: V3 = [x + miring, tinggi, z]
  const batang = tube([[x, -0.1, z], [x + miring * 0.15, tinggi * 0.35, z], [x + miring * 0.5, tinggi * 0.7, z], puncak], 0.12, 34, 10)
  paintBy(batang, (_x, y, _z, out) => out.set('#8a6a4a').multiplyScalar(0.75 + 0.25 * Math.sin(y * 22)))
  const daun: Geo[] = []
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rng.range(-0.2, 0.2)
    const L = rng.range(1.7, 2.3)
    const helai = new PlaneGeometry(0.62, L, 6, 14).rotateX(-Math.PI / 2).translate(0, 0, L / 2)
    deform(helai, (v) => {
      const t = v.z / L
      // Pinggirnya bergerigi, ujungnya menjuntai.
      v.x *= Math.sin(Math.min(1, t * 1.05 + 0.08) * Math.PI) ** 0.6 * (0.8 + 0.2 * Math.sin(t * 40))
      v.y = -Math.abs(v.x) * 0.55 + Math.sin(t * 1.7) * 0.55 - t * t * 1.35
      v.z *= 1 - t * 0.16
    })
    daun.push(place(paintBy(uv(helai, 1), (_px, _y, pz, out) => out.set('#2f7a3b').multiplyScalar(0.55 + 0.5 * smoothstep(0, L, pz))), puncak, [0, a, 0]))
  }
  const buah = [0, 1, 2].map((k) => paint(place(ball(0.13, 14, 10), [puncak[0] + Math.cos(k * 2.1) * 0.17, puncak[1] - 0.14, puncak[2] + Math.sin(k * 2.1) * 0.17]), '#6d8f3a'))
  return { kayu: merge([batang]), daun: merge(daun), buah: merge(buah) }
}

/** Seberang jalan di cabang pantai: tembok rendah, pasir, kelapa, perahu, dan warung-warung payung. */
export function pantai(): Part[] {
  const pasir = new PlaneGeometry(64, 8.5, 110, 22).rotateX(-Math.PI / 2)
  deform(pasir, (v) => {
    // Landai ke arah laut.
    v.y = 0.1 + noise.noise3(v.x * 0.5, v.z * 0.7, 1) * 0.09 + noise.noise3(v.x * 2.2, v.z * 2.2, 5) * 0.025 - smoothstep(0.5, -4.2, v.z) * 0.32
  })
  pasir.computeVertexNormals()
  paintBy(uv(pasir, 20, 3), (x, _y, z, out) => out.set('#d8bd8a').lerp(new Color('#7d6848'), smoothstep(-1.5, -3.8, z)).multiplyScalar(0.9 + noise.noise3(x, z, 9) * 0.12))
  const semua = [[-11.2, -10.1, 5.4, 0.9], [-5, -10.8, 4.7, -0.7], [4.4, -10.4, 5.1, 0.8], [12.2, -10.6, 5.6, -1], [18, -9.8, 5, 0.6], [-18, -10, 5, -0.6]].map(([x, z, t, m], i) => kelapa(x!, z!, t!, m!, 310 + i))
  const batas: Geo[] = [paint(uv(place(box(64, 0.34, 0.3, 0.03, 1), [0, 0.17, -8.15]), 30, 0.3), '#cfd3da')]
  const plastik: Geo[] = []
  const nyala: Geo[] = []
  // Perahu nelayan bercadik.
  for (const [x, z, a, warna] of [[-1.2, -12, 0.35, '#2f7fe0'], [8.6, -12.2, -0.4, '#e2382b']] as const) {
    const lambung = deform(ball(1, 34, 16), (v) => {
      v.y = Math.max(v.y, -0.6) * 0.42 + v.z * v.z * 0.34
      v.x *= 0.42 * (1 - Math.abs(v.z) ** 3 * 0.6)
      v.z *= 1.75
    })
    const bagian = [paintBy(lambung, (_x, y, _z, out) => out.set(y > 0.2 ? '#fff6df' : warna)), paint(tube([[-1.1, 0.42, 0.5], [0, 0.62, 0.5], [1.1, 0.42, 0.5]], 0.025, 12, 6), '#d9b36a'), paint(tube([[-1.1, 0.42, -0.5], [0, 0.62, -0.5], [1.1, 0.42, -0.5]], 0.025, 12, 6), '#d9b36a')]
    for (const s of [-1.1, 1.1]) bagian.push(paint(tube([[s, 0.36, -1.3], [s, 0.4, 0], [s, 0.46, 1.4]], 0.045, 10, 8), '#d9b36a'))
    plastik.push(place(merge(bagian), [x, 0.12, z], [0, a + Math.PI / 2, 0]))
  }
  // Lampu gantung antar kelapa.
  for (let i = 0; i <= 40; i++) {
    const t = i / 40
    nyala.push(paint(place(ball(0.045, 8, 6), [-10.3 + t * 21.5, 3.5 - Math.abs(Math.sin(t * Math.PI * 5)) * 0.5, -10.2]), ['#ffb765', '#ff6a8f', '#6fd0ff'][i % 3]!, 2.4))
  }
  return [
    { geo: place(pasir, [0, 0, -12.2]), mat: 'kain' },
    { geo: merge(semua.map((k) => k.kayu)), mat: 'plastik' },
    { geo: merge(semua.map((k) => k.daun)), mat: 'terpal' },
    { geo: merge([...plastik, ...semua.map((k) => k.buah)]), mat: 'plastik' },
    { geo: merge(batas), mat: 'plester' },
    { geo: merge(nyala), mat: 'nyala' },
  ]
}

export const Z_REL = -12.9

/** Seberang jalan di cabang stasiun: pagar, rel, peron beratap, dan gedung stasiun. */
export function stasiun(): Part[] {
  const cat: Geo[] = [
    paint(uv(place(new BoxGeometry(70, 0.12, 3.4), [0, 0.06, Z_REL]), 30, 1.5), '#5b5a60'),
    paint(uv(place(new BoxGeometry(70, 0.95, 4), [0, 0.475, Z_REL - 3.75]), 30, 2), '#a3a7b2'),
    paint(place(new BoxGeometry(70, 0.03, 0.22), [0, 0.965, Z_REL - 1.95]), '#ffcb3d'),
    paint(uv(place(new BoxGeometry(34, 5.6, 1), [0, 3.7, Z_REL - 6]), 14, 2.4), '#e4d2a6'),
    paint(uv(place(new BoxGeometry(7, 7.6, 1.2), [0, 4.6, Z_REL - 5.95]), 3, 3), '#efe2c8'),
    paint(uv(place(new BoxGeometry(7.6, 0.3, 1.7), [0, 8.45, Z_REL - 5.9]), 3, 1), '#b5402b'),
    // Atap peron.
    paint(uv(place(new BoxGeometry(38, 0.12, 3.6), [0, 4.35, Z_REL - 3.7], [0.07, 0, 0]), 16, 2), '#2f6f63'),
  ]
  const besi: Geo[] = []
  const nyala: Geo[] = []
  for (let x = -34; x <= 34; x += 0.75) cat.push(paint(place(new BoxGeometry(0.2, 0.07, 2.3), [x, 0.15, Z_REL]), '#3c332c'))
  for (const s of [-0.72, 0.72]) besi.push(paint(place(new BoxGeometry(70, 0.1, 0.07), [0, 0.23, Z_REL + s]), '#b9bfca'))
  for (let x = -18; x <= 18; x += 4.5) {
    besi.push(paint(place(new CylinderGeometry(0.07, 0.09, 3.5, 12), [x, 2.6, Z_REL - 2.7]), '#e9e2d0'))
    nyala.push(paint(place(box(1.5, 0.05, 0.12, 0.02, 1), [x + 2.2, 4.12, Z_REL - 3.2]), '#eaf4ff', 2.2))
  }
  for (const x of [-14, -10.5, -7, 7, 10.5, 14]) nyala.push(paint(place(new BoxGeometry(1.7, 1.9, 0.06), [x, 2.6, Z_REL - 5.47]), '#ffb765', 0.75))
  nyala.push(paint(place(new BoxGeometry(3.6, 2.6, 0.06), [0, 2.3, Z_REL - 5.32]), '#ffc98a', 0.85))
  // Jam di muka gedung.
  cat.push(paint(place(new CylinderGeometry(0.72, 0.72, 0.12, 34), [0, 7.35, Z_REL - 5.32], [Math.PI / 2, 0, 0]), '#22304f'))
  nyala.push(paint(place(new CylinderGeometry(0.62, 0.62, 0.13, 34), [0, 7.35, Z_REL - 5.31], [Math.PI / 2, 0, 0]), '#fff3d6', 1.1))
  cat.push(paint(place(new BoxGeometry(0.05, 0.42, 0.03), [0, 7.53, Z_REL - 5.22]), '#22304f'), paint(place(new BoxGeometry(0.34, 0.05, 0.03), [0.15, 7.35, Z_REL - 5.22]), '#22304f'))
  // Pagar pembatas di pinggir jalan.
  for (let x = -30; x <= 30; x += 0.5) besi.push(paint(place(new BoxGeometry(0.035, 0.95, 0.035), [x, 0.55, Z_REL + 1.85]), '#2f6f63'))
  for (const y of [0.35, 0.95]) besi.push(paint(place(new BoxGeometry(60, 0.05, 0.05), [0, y, Z_REL + 1.85]), '#2f6f63'))
  return [
    { geo: merge(cat), mat: 'plester' },
    { geo: merge(besi), mat: 'plastik' },
    { geo: merge(nyala), mat: 'nyala' },
  ]
}

const GERBONG = 8.6
/** Satu rangkaian kereta, tiga gerbong. Berjalan di sumbu x. */
export function kereta(): Part[] {
  const badan: Geo[] = []
  const nyala: Geo[] = []
  for (let i = -1; i <= 1; i++) {
    const cx = i * (GERBONG + 0.4)
    const g = box(GERBONG, 2.65, 2.35, 0.16, 3)
    badan.push(place(paintBy(g, (_x, y, _z, out) => out.set(y < -0.75 ? '#d8261c' : y < -0.62 ? '#ffcb3d' : y > 1.1 ? '#8d939e' : '#eef0f3')), [cx, 1.85, 0]))
    badan.push(paint(place(new BoxGeometry(GERBONG - 0.8, 0.4, 1.8), [cx, 0.42, 0]), '#22252e'))
    for (let k = 0; k < 6; k++) {
      const pintu = k === 1 || k === 4
      const x = cx - GERBONG / 2 + 0.95 + k * 1.34
      nyala.push(paint(place(new BoxGeometry(pintu ? 0.8 : 0.95, pintu ? 1.5 : 0.78, 2.39), [x, pintu ? 1.8 : 2.15, 0]), '#ffdf9e', pintu ? 1 : 1.25))
      if (pintu) badan.push(paint(place(new BoxGeometry(0.05, 1.56, 2.42), [x, 1.8, 0]), '#8d939e'))
    }
    for (const k of [-3, -2.2, 2.2, 3]) for (const z of [-0.72, 0.72]) badan.push(paint(place(new CylinderGeometry(0.33, 0.33, 0.12, 20), [cx + k, 0.6, z], [Math.PI / 2, 0, 0]), '#3a3f4a'))
  }
  for (const s of [-1, 1]) nyala.push(paint(place(ball(0.13, 14, 10), [-(GERBONG * 1.5 + 0.42), 1.1, s * 0.75], [0, 0, 0], [0.4, 1, 1]), '#fff6d8', 5))
  return [
    { geo: merge(badan), mat: 'plastik' },
    { geo: merge(nyala), mat: 'nyala' },
  ]
}
