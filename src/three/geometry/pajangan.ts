import { BoxGeometry, Color, CylinderGeometry, PlaneGeometry, type BufferGeometry as Geo } from 'three'
import { SEED } from '../../config'
import { TENDA } from '../../game/peta'
import { createRng } from '../../lib/rng'
import { ball, box, deform, lathe, merge, paint, paintBy, place, tube, type Part, type V3 } from './helpers'

/** Pajangan dari menu hias warung. */

/** Lidah mertua di pot tanah liat. */
export function potTanaman(): Part[] {
  const rng = createRng(SEED + 710)
  const pot = paint(lathe([[0, 0], [0.125, 0], [0.155, 0.2], [0.18, 0.21], [0.18, 0.26], [0.155, 0.26], [0.15, 0.225], [0, 0.225]], 28), '#b5562b')
  const daun: Geo[] = []
  for (let i = 0; i < 15; i++) {
    const L = rng.range(0.45, 0.85)
    const g = new PlaneGeometry(0.15, L, 6, 10).translate(0, L / 2, 0)
    const pelintir = rng.range(-0.7, 0.7)
    deform(g, (v) => {
      const t = v.y / L
      const lebar = Math.min(1, (1 - t) * 2.6) * (0.72 + 0.28 * Math.sin(t * Math.PI))
      const x = v.x * lebar
      const a = t * pelintir
      v.set(x * Math.cos(a), v.y, x * Math.sin(a) + x * x * 5 + t * t * 0.1)
    })
    paintBy(g, (x, y, _z, out) => out.set(Math.abs(x) > 0.05 ? '#f0e560' : Math.sin(y * 60 + x * 30) > 0.2 ? '#3f9a4c' : '#7fd070'))
    daun.push(place(g, [Math.cos(i * 2.4) * 0.075, 0.2, Math.sin(i * 2.4) * 0.075], [0, i * 2.4, 0]))
  }
  return [
    { geo: pot, mat: 'plester' },
    { geo: merge(daun), mat: 'terpal' },
  ]
}

/** Deretan lampion di muka warung. */
export const TITIK_LAMPION: V3[] = [-4.75, -4, 4, 4.75].map((x) => [x, TENDA.tinggi - 0.78, TENDA.zJalan - 0.3])
export function lampion(): Part[] {
  const kertas = lathe([[0.07, -0.17], [0.14, -0.14], [0.2, -0.06], [0.21, 0], [0.2, 0.06], [0.14, 0.14], [0.07, 0.17]], 28)
  const emas = [
    paint(place(new CylinderGeometry(0.075, 0.075, 0.035, 20), [0, 0.18, 0]), '#d9a42b'),
    paint(place(new CylinderGeometry(0.075, 0.075, 0.035, 20), [0, -0.18, 0]), '#d9a42b'),
    paint(place(new CylinderGeometry(0.004, 0.004, 0.36, 5), [0, 0.37, 0]), '#141414'),
    paint(place(new CylinderGeometry(0.012, 0.03, 0.17, 10), [0, -0.29, 0]), '#d8261c'),
  ]
  return [
    { geo: paintBy(kertas, (x, y, z, out) => out.set('#ff2a14').multiplyScalar((0.62 + 0.38 * Math.abs(Math.cos(Math.atan2(z, x) * 7))) * (1.25 - Math.abs(y) * 2.6))), mat: 'lampu' },
    { geo: merge(emas), mat: 'plastik' },
  ]
}

/** Akuarium di atas meja kecil. Panjangnya di sumbu z. */
export const AIR = { panjang: 0.86, tinggi: 0.4, dalam: 0.32, y: 0.84 }
export function akuarium(): Part[] {
  const { panjang, tinggi, dalam, y } = AIR
  const rng = createRng(SEED + 720)
  const kayu: Geo[] = [paint(place(box(dalam + 0.08, 0.05, panjang + 0.08, 0.012, 2), [0, y - 0.245, 0]), '#8a5a34')]
  for (const x of [-1, 1]) for (const z of [-1, 1]) kayu.push(paint(place(new BoxGeometry(0.045, y - 0.27, 0.045), [x * dalam * 0.45, (y - 0.27) / 2, z * panjang * 0.45]), '#6f4626'))
  const bingkai: Geo[] = []
  for (const s of [-1, 1]) {
    const ky = y + s * (tinggi / 2 + 0.008)
    for (const x of [-1, 1]) bingkai.push(paint(place(new BoxGeometry(0.02, 0.024, panjang + 0.02), [(x * dalam) / 2, ky, 0]), '#16181f'))
    for (const z of [-1, 1]) bingkai.push(paint(place(new BoxGeometry(dalam, 0.024, 0.02), [0, ky, (z * panjang) / 2]), '#16181f'))
  }
  bingkai.push(paint(place(new BoxGeometry(dalam * 0.7, 0.035, panjang * 0.8), [0, y + tinggi / 2 + 0.03, 0]), '#16181f'))
  // Dinding belakangnya biru menyala, jadi airnya kelihatan terang tanpa lampu tambahan.
  const air = place(new BoxGeometry(dalam - 0.03, tinggi - 0.02, panjang - 0.03), [0, y, 0])
  paintBy(air, (_x, ay, z, out) => out.set('#0d5fa8').lerp(new Color('#46c8ff'), Math.max(0, Math.min(1, (ay - y) / tinggi + 0.5))).multiplyScalar(0.75 + Math.sin(z * 17) * 0.08))
  const isi: Geo[] = []
  for (let i = 0; i < 46; i++) isi.push(paint(place(ball(rng.range(0.012, 0.024), 7, 5), [dalam / 2 - 0.012, y - tinggi / 2 + rng.range(0.01, 0.045), rng.range(-0.4, 0.4)]), rng.pick(['#e8d6a8', '#c98f5a', '#f4efe2'])))
  for (const z of [-0.31, -0.26, 0.24, 0.3, 0.34]) {
    const t = rng.range(0.16, 0.3)
    isi.push(paint(tube([[dalam / 2 - 0.006, y - 0.18, z], [dalam / 2 - 0.002, y - 0.18 + t * 0.5, z + 0.018], [dalam / 2 - 0.006, y - 0.18 + t, z - 0.012]], 0.009, 10, 5), '#3f9a4a'))
  }
  return [
    { geo: merge(kayu), mat: 'plastik' },
    { geo: merge(bingkai), mat: 'plastik' },
    { geo: air, mat: 'lampu' },
    { geo: merge(isi), mat: 'plastik' },
  ]
}
/** Ikan menghadap +z, badannya tipis supaya pas di balik kaca. */
export function ikan(warna: string): Part[] {
  const badan = place(ball(0.036, 16, 10), [0, 0, 0], [0, 0, 0], [0.3, 0.72, 1.35])
  const ekor = place(new CylinderGeometry(0.001, 0.036, 0.045, 4), [0, 0, -0.062], [Math.PI / 2, 0, 0], [0.25, 1, 1])
  return [{ geo: merge([paintBy(badan, (_x, _y, z, out) => out.set(Math.abs(z - 0.012) < 0.008 ? '#fff6df' : warna)), paint(ekor, warna), paint(place(ball(0.006, 8, 6), [0.011, 0.007, 0.032]), '#101010')]), mat: 'kilap' }]
}

/** Kucing hoki yang melambai. Tangannya terpisah, sendinya di BAHU_MANEKI. */
export const BAHU_MANEKI: V3 = [0.062, 0.145, 0.02]
export function maneki() {
  const putih = '#fff6df'
  const merah = '#d8261c'
  const badan: Geo[] = [
    paint(place(ball(0.088, 24, 16), [0, 0.085, 0], [0, 0, 0], [0.95, 1, 0.85]), putih),
    paint(place(ball(0.078, 24, 16), [0, 0.21, 0.008], [0, 0, 0], [1.08, 0.92, 0.95]), putih),
    paint(place(ball(0.02, 12, 8), [0, 0.196, 0.078], [0, 0, 0], [1.2, 0.8, 0.6]), putih),
    paint(place(ball(0.006, 8, 6), [0, 0.205, 0.09]), '#e2707a'),
    paint(place(new CylinderGeometry(0.056, 0.06, 0.02, 24), [0, 0.15, 0.005]), merah),
    paint(place(ball(0.016, 12, 8), [0, 0.142, 0.064]), '#ffc02a'),
    paint(place(box(0.05, 0.075, 0.016, 0.007, 2), [-0.022, 0.09, 0.078], [-0.1, 0, 0.12]), '#ffc02a'),
    paint(place(ball(0.03, 12, 8), [-0.055, 0.1, 0.055], [0, 0, 0], [0.8, 1, 0.9]), putih),
  ]
  for (const s of [-1, 1]) {
    badan.push(paint(place(new CylinderGeometry(0.001, 0.027, 0.05, 4), [s * 0.047, 0.283, 0.005], [0, Math.PI / 4, s * -0.25], [1, 1, 0.6]), putih))
    badan.push(paint(place(new CylinderGeometry(0.001, 0.016, 0.034, 4), [s * 0.047, 0.279, 0.012], [0, Math.PI / 4, s * -0.25], [1, 1, 0.5]), merah))
    badan.push(paint(tube([[s * 0.044, 0.222, 0.075], [s * 0.031, 0.23, 0.081], [s * 0.018, 0.222, 0.081]], 0.0032, 8, 5), '#1c1408'))
    badan.push(paint(place(ball(0.032, 12, 8), [s * 0.045, 0.02, 0.06], [0, 0, 0], [0.9, 0.7, 1.1]), putih))
  }
  const tangan = [paint(tube([[0, 0, 0], [0.012, 0.055, 0.012], [0.008, 0.11, 0.022]], 0.021, 12, 10), putih), paint(place(ball(0.028, 12, 8), [0.008, 0.122, 0.026]), putih)]
  return { badan: [{ geo: merge(badan), mat: 'plastik' }] as Part[], tangan: [{ geo: merge(tangan), mat: 'plastik' }] as Part[] }
}

/** Piala bintang lima. */
export function piala(): Part[] {
  const emas = [
    lathe([[0, 0.075], [0.045, 0.075], [0.022, 0.1], [0.016, 0.14], [0.03, 0.155], [0.075, 0.2], [0.09, 0.29], [0.095, 0.3], [0.086, 0.3], [0.068, 0.21], [0, 0.17]], 32),
    ...[-1, 1].map((s) => tube([[s * 0.085, 0.28, 0], [s * 0.14, 0.27, 0], [s * 0.125, 0.21, 0], [s * 0.06, 0.19, 0]], 0.0085, 18, 8)),
  ].map((g) => paint(g, '#ffbf2e'))
  const kaki = [paint(place(box(0.13, 0.075, 0.13, 0.01, 2), [0, 0.0375, 0]), '#4a2614'), paint(place(box(0.08, 0.035, 0.006, 0.002, 1), [0, 0.0375, 0.067]), '#ffbf2e')]
  return [
    { geo: merge(emas), mat: 'kilap' },
    { geo: merge(kaki), mat: 'plastik' },
  ]
}
