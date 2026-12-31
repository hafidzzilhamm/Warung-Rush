import { type BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, IcosahedronGeometry, PlaneGeometry, TorusGeometry } from 'three'
import type { MenuId } from '../../config'
import { SEED } from '../../config'
import { createNoise, lerp, smoothstep } from '../../lib/noise'
import { createRng, type Rng } from '../../lib/rng'
import * as Khas from './khas'
import { ball, box, curve, deform, lathe, limb, merge, paint, paintBy, place, tube, uv, type Part, type V3 } from './helpers'

const noise = createNoise(SEED + 50)
const warna = new Color()

/** Campur dua warna berdasarkan t. */
const campur = (out: Color, a: string, b: string, t: number) => out.set(a).lerp(warna.set(b), t)

export function piring(warnaBibir: string, r = 0.165) {
  const geo = lathe(
    [
      [0, 0.004],
      [r * 0.5, 0.004],
      [r * 0.56, 0],
      [r * 0.6, 0.004],
      [r * 0.82, 0.016],
      [r, 0.034],
      [r * 1.005, 0.038],
      [r * 0.985, 0.0395],
      [r * 0.8, 0.023],
      [r * 0.6, 0.013],
      [r * 0.3, 0.011],
      [0, 0.011],
    ],
    56,
  )
  // Bibir piring dilukis garis tebal dan garis tipis.
  return paintBy(uv(geo, 2), (x, _y, z, out) => {
    const d = Math.hypot(x, z) / r
    const garis = smoothstep(0.88, 0.9, d) + smoothstep(0.8, 0.81, d) * smoothstep(0.835, 0.825, d)
    campur(out, '#fbf6ea', warnaBibir, Math.min(1, garis))
  })
}

/** Butiran nasi menutupi gundukan. Dipakai di piring dan di dalam wajan. */
export function butirNasi(rng: Rng, jumlah: number, r: number, tinggi: number, dasar = 0, besar = 1) {
  const geos = []
  for (let i = 0; i < jumlah; i++) {
    const d = Math.sqrt(rng.next()) * r
    const a = rng.next() * Math.PI * 2
    const x = Math.cos(a) * d
    const z = Math.sin(a) * d
    const y = dasar + tinggi * Math.cos((d / r) * Math.PI * 0.46) + rng.range(-0.004, 0.006)
    const g = new CapsuleGeometry(0.0042, 0.0085, 1, 4)
    place(g, [x, y, z], [rng.range(-1.2, 1.2), rng.range(0, 6), rng.range(0.6, 2.4)], besar)
    geos.push(paint(g, campur(new Color(), '#d98a3a', '#f3bd6b', rng.next())))
  }
  // Isian: wortel, daun bawang, potongan cabai.
  for (let i = 0; i < jumlah / 6; i++) {
    const d = Math.sqrt(rng.next()) * r * 0.9
    const a = rng.next() * Math.PI * 2
    const y = dasar + tinggi * Math.cos((d / r) * Math.PI * 0.46) + 0.007
    const g = box(0.011, 0.007, 0.011, 0.002, 1)
    place(g, [Math.cos(a) * d, y, Math.sin(a) * d], [rng.range(-0.6, 0.6), rng.range(0, 6), rng.range(-0.6, 0.6)])
    geos.push(paint(g, rng.pick(['#f0701c', '#58a838', '#d6281c', '#6fbb45'])))
  }
  return geos
}

function gundukan(r: number, tinggi: number, color: string) {
  const geo = ball(1, 28, 14)
  place(geo, [0, 0, 0], [0, 0, 0], [r, tinggi, r])
  return paint(geo, color)
}

function telurCeplok(pos: V3, rot: V3) {
  const putih = deform(ball(1, 40, 14), (v) => {
    const a = Math.atan2(v.z, v.x)
    const pinggir = 1 + noise.noise3(Math.cos(a) * 1.7 + 5, Math.sin(a) * 1.7, 2) * 0.24
    v.set(v.x * 0.07 * pinggir, v.y * 0.0085, v.z * 0.07 * pinggir)
  })
  paintBy(putih, (x, _y, z, out) => campur(out, '#fffaf0', '#c98a3c', smoothstep(0.056, 0.08, Math.hypot(x, z)) * 0.85))
  const kuning = paint(place(ball(1, 20, 12), [0.006, 0.006, 0.004], [0, 0, 0], [0.028, 0.019, 0.028]), '#ffa511')
  return [putih, kuning].map((g) => place(g, pos, rot))
}

export function irisan(pos: V3, rot: V3, kulit: string, daging: string, r = 0.026) {
  const g = new CylinderGeometry(r, r, 0.005, 22, 1)
  paintBy(g, (x, _y, z, out) => campur(out, daging, kulit, smoothstep(r * 0.7, r * 0.99, Math.hypot(x, z))))
  const biji = []
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    biji.push(paint(place(ball(0.0025, 4, 3), [Math.cos(a) * r * 0.45, 0.0028, Math.sin(a) * r * 0.45], [0, 0, 0], [1, 0.4, 1.6]), '#f4f1c0'))
  }
  return [g, ...biji].map((x) => place(x, pos, rot))
}

export function cabai(pos: V3, rot: V3, color: string, panjang = 0.06) {
  const c = curve([0, 0, 0], [panjang * 0.35, 0.006, 0], [panjang * 0.75, 0.003, 0.004], [panjang, -0.006, 0.01])
  const badan = paint(limb(c, (t) => 0.0068 * Math.sqrt(1.02 - t) * smoothstep(-0.12, 0.1, t), 10, 8), color)
  const tangkai = paint(tube([[0.002, 0, 0], [-0.008, 0.003, 0], [-0.015, 0.008, 0]], 0.0018, 6, 5), '#3f7a26')
  return [badan, tangkai].map((g) => place(g, pos, rot))
}

/** Kerupuk putih keriting: kurva bunga yang digulung rapat. */
export function kerupuk(rng: Rng, r = 0.052) {
  const pts: V3[] = []
  const N = 46
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2
    const rr = r * (0.6 + 0.38 * Math.sin(t * 7))
    pts.push([Math.cos(t * 2) * rr, Math.sin(t * 5) * 0.006 + rng.range(-0.002, 0.002), Math.sin(t * 2) * rr])
  }
  return paint(tube(pts, 0.0066, 64, 4, true), '#fff0d2')
}

/** Helai-helai mie yang saling melilit. */
export function helaiMie(rng: Rng, jumlah: number, r: number, tinggi: number, dasar = 0) {
  const geos = []
  for (let i = 0; i < jumlah; i++) {
    const pusat = Math.sqrt(rng.next()) * r * 0.5
    const arah = rng.next() * 6.28
    const cx = Math.cos(arah) * pusat
    const cz = Math.sin(arah) * pusat
    const rr = rng.range(0.25, 0.62) * r
    const mulai = rng.next() * 6.28
    const putaran = rng.range(3, 6.5)
    const lapis = rng.range(0.82, 1.06)
    const pts: V3[] = []
    for (let k = 0; k < 9; k++) {
      const a = mulai + (k / 8) * putaran
      const goyang = rr * (1 + 0.22 * Math.sin(k * 2.3 + i))
      const x = cx + Math.cos(a) * goyang
      const z = cz + Math.sin(a) * goyang * 0.9
      const d = Math.min(1, Math.hypot(x, z) / r)
      pts.push([x, dasar + tinggi * Math.cos(d * Math.PI * 0.47) * lapis + Math.sin(k * 1.9 + i * 2) * 0.005, z])
    }
    geos.push(paint(tube(pts, 0.0058, 22, 4), campur(new Color(), '#c9742a', '#f2b659', rng.next())))
  }
  return geos
}

function nasiGoreng(): Part[] {
  const rng = createRng(SEED + 101)
  const makanan = [
    place(gundukan(0.108, 0.062, '#c97a30'), [0, 0.012, 0]),
    ...butirNasi(rng, 230, 0.113, 0.066, 0.013, 1.55),
    ...telurCeplok([0.012, 0.083, 0.012], [0.16, 0.4, -0.1]),
    ...irisan([-0.103, 0.036, 0.055], [0.35, 0, 0.35], '#2f7d32', '#cfe8a0'),
    ...irisan([-0.118, 0.041, 0.018], [0.2, 0.7, 0.4], '#2f7d32', '#cfe8a0'),
    ...irisan([-0.085, 0.037, 0.088], [0.5, 1.4, 0.25], '#c81e17', '#f0583a', 0.024),
    ...cabai([0.058, 0.062, 0.075], [0.2, 2.4, -0.3], '#d81e14', 0.055),
  ]
  const krupuk = [
    place(kerupuk(rng, 0.05), [0.088, 0.078, -0.06], [0.9, 0.3, -0.75]),
    place(kerupuk(rng, 0.046), [0.036, 0.088, -0.095], [1.15, 0, -0.1]),
  ]
  return [
    { geo: piring('#2466b8'), mat: 'keramik' },
    { geo: merge([...makanan, ...krupuk]), mat: 'makanan' },
  ]
}

function sawi(rng: Rng, pos: V3, rot: V3) {
  const daun = deform(ball(1, 16, 10), (v) => {
    v.set(v.x * 0.034, v.y * 0.0035 + Math.sin(v.x * 7 + rng.next() * 0.4) * 0.003 + v.x * v.x * 0.006, v.z * 0.02 * (1 + Math.sin(v.x * 9) * 0.12))
  })
  paintBy(daun, (x, _y, z, out) => campur(out, '#2f7a24', '#a6cf5c', smoothstep(0.005, 0, Math.abs(z)) * 0.8 + smoothstep(0, -0.03, x) * 0.5))
  return place(daun, pos, rot)
}

function mieGoreng(): Part[] {
  const rng = createRng(SEED + 102)
  const isi = [
    place(gundukan(0.094, 0.046, '#a85a1c'), [0, 0.012, 0]),
    ...helaiMie(rng, 44, 0.126, 0.062, 0.016),
    sawi(rng, [-0.05, 0.075, 0.045], [0.4, 0.6, 0.25]),
    sawi(rng, [0.06, 0.07, 0.05], [0.35, 2.4, -0.2]),
    sawi(rng, [0.01, 0.084, -0.05], [-0.3, 1.4, 0.1]),
    ...cabai([-0.02, 0.09, -0.01], [0, 0.6, -0.1], '#d81e14', 0.05),
    ...irisan([0.105, 0.036, 0.045], [0.4, 0, -0.4], '#c81e17', '#f0583a', 0.025),
    ...irisan([0.09, 0.036, 0.08], [0.5, 0.8, -0.3], '#c81e17', '#f0583a', 0.024),
  ]
  // Bakso iris dan telur orak-arik.
  for (let i = 0; i < 5; i++) {
    const a = 1.1 + i * 1.32
    const d = 0.055 + (i % 2) * 0.02
    const g = place(ball(0.019, 14, 9), [Math.cos(a) * d, 0.07 - d * 0.1, Math.sin(a) * d], [rng.next(), rng.next(), 0], [1, 0.62, 1])
    isi.push(paint(g, '#a9826a'))
  }
  for (let i = 0; i < 9; i++) {
    const a = rng.next() * 6.28
    const d = rng.range(0.01, 0.085)
    const g = deform(new IcosahedronGeometry(0.0135, 1), (v) => v.multiplyScalar(1 + noise.noise3(v.x * 110 + i * 7, v.y * 110, v.z * 110) * 0.3))
    isi.push(paint(place(g, [Math.cos(a) * d, 0.079 - d * 0.22, Math.sin(a) * d], [0, a, 0], [1.3, 0.6, 1]), '#ffd247'))
  }
  return [
    { geo: piring('#c5281c'), mat: 'keramik' },
    { geo: merge(isi), mat: 'makanan' },
  ]
}

/** Bongkah gorengan: bola ico yang ditarik, lalu permukaannya dibuat benjol. */
function gorenganSatu(pos: V3, rot: V3, size: V3, terang: string, gosong: string, benjol: number, geser: number) {
  const base = ball(1, 18, 12)
  deform(base, (v) => {
    const n = noise.noise3(v.x * 2.1 + geser, v.y * 2.1, v.z * 2.1) * 0.65 + noise.noise3(v.x * 5.2, v.y * 5.2 + geser, v.z * 5.2) * 0.35
    v.multiplyScalar(1 + n * benjol)
    v.set(v.x * size[0], v.y * size[1], v.z * size[2])
  })
  paintBy(base, (x, y, z, out) => {
    const n = noise.noise3(x * 60 + geser, y * 60, z * 60)
    const tepi = smoothstep(0.55, 1, Math.hypot(x / size[0], z / size[2]))
    campur(out, terang, gosong, Math.min(1, Math.max(0, n * 0.55 + tepi * 0.45)))
  })
  return place(uv(base, 2), pos, rot)
}

function gorengan(): Part[] {
  const rng = createRng(SEED + 103)
  const kue = []
  const bakwan = ['#f0962c', '#8a3f08'] as const
  const tahu = ['#dd8226', '#7a3508'] as const
  const pisang = ['#f7a838', '#9c4f0a'] as const
  // Lapis bawah melingkar, lapis atas tiga bongkah.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3
    const jenis = i % 3
    const pos: V3 = [Math.cos(a) * 0.076, 0.038, Math.sin(a) * 0.076]
    if (jenis === 0) kue.push(gorenganSatu(pos, [0.2, a, 0.1], [0.046, 0.019, 0.042], ...bakwan, 0.42, i * 3))
    else if (jenis === 1) kue.push(gorenganSatu(pos, [0, -a, 0.3], [0.039, 0.028, 0.031], ...tahu, 0.14, i * 3))
    else kue.push(gorenganSatu(pos, [0.1, -a + 1.4, 0.05], [0.058, 0.02, 0.026], ...pisang, 0.2, i * 3))
  }
  kue.push(gorenganSatu([-0.022, 0.07, 0.022], [0.25, 0.5, 0.2], [0.053, 0.021, 0.047], ...bakwan, 0.44, 31))
  kue.push(gorenganSatu([0.042, 0.071, -0.004], [0.1, 1.2, -0.3], [0.061, 0.021, 0.027], ...pisang, 0.2, 37))
  kue.push(gorenganSatu([-0.008, 0.07, -0.046], [-0.2, 0.3, 0.1], [0.04, 0.028, 0.032], ...tahu, 0.14, 41))
  // Alas kertas cokelat, ujungnya mencuat.
  const alas = new PlaneGeometry(0.235, 0.235, 22, 22).rotateX(-Math.PI / 2)
  const kertas = deform(alas, (v) => {
    const d = Math.hypot(v.x, v.z)
    v.y += 0.0135 + smoothstep(0.085, 0.16, d) * 0.026 + noise.noise3(v.x * 28, 3, v.z * 28) * 0.004
  })
  const cabe = [
    ...cabai([0.085, 0.052, 0.082], [0, 0.6, 0.1], '#4b9c2c', 0.058),
    ...cabai([0.068, 0.054, 0.1], [0, 0.2, 0], '#5fae34', 0.054),
    ...cabai([-0.115, 0.055, 0.052], [0, rng.next(), 0], '#4b9c2c', 0.05),
  ]
  return [
    { geo: piring('#3b8f5a', 0.158), mat: 'keramik' },
    { geo: merge(kue), mat: 'renyah' },
    { geo: merge([paint(place(kertas, [0, 0, 0], [0, 0.45, 0]), '#c89a62'), ...cabe]), mat: 'makanan' },
  ]
}

const T_GELAS = 0.205

const sedotan = (titik: V3[], warna: string) => paintBy(tube(titik, 0.0055, 48, 10), (_x, y, _z, out) => out.set((y * 46) % 1 > 0.5 ? '#ffffff' : warna))

/** Es teh: gelas tinggi, tehnya cokelat tua. */
function esTeh(): Part[] {
  const rng = createRng(SEED + 104)
  const T = T_GELAS
  // Gelas bertebal: dinding luar, bibir, lalu dinding dalam.
  const gelas = lathe(
    [
      [0, 0],
      [0.04, 0],
      [0.043, 0.004],
      [0.0465, 0.06],
      [0.054, T - 0.004],
      [0.0545, T],
      [0.0515, T],
      [0.0505, T - 0.006],
      [0.043, 0.06],
      [0.039, 0.014],
      [0, 0.013],
    ],
    40,
  )
  const teh = lathe(
    [
      [0, 0.015],
      [0.038, 0.016],
      [0.0425, 0.06],
      [0.049, 0.165],
      [0.0475, 0.168],
      [0, 0.168],
    ],
    36,
  )
  // Endapan teh di bawah lebih pekat.
  paintBy(teh, (_x, y, _z, out) => campur(out, '#4a1402', '#a8420a', smoothstep(0.03, 0.17, y)))
  const es = [
    place(box(0.036, 0.034, 0.034, 0.007), [0.012, 0.168, 0.014], [0.4, 0.5, 0.3]),
    place(box(0.034, 0.034, 0.036, 0.007), [-0.019, 0.172, 0.006], [-0.3, 1.1, 0.5]),
    place(box(0.034, 0.032, 0.034, 0.007), [0.006, 0.17, -0.022], [0.7, 0.2, -0.4]),
  ]
  // Embun di luar gelas.
  const embun = []
  for (let i = 0; i < 16; i++) {
    const y = rng.range(0.02, 0.16)
    const r = lerp(0.044, 0.0525, y / T)
    const a = rng.next() * 6.28
    embun.push(place(ball(rng.range(0.0009, 0.0021), 6, 5), [Math.cos(a) * r, y, Math.sin(a) * r], [0, 0, 0], [1, 1.25, 1]))
  }
  return [
    { geo: teh, mat: 'cairan' },
    { geo: merge([...es, ...embun]), mat: 'es' },
    { geo: sedotan([[-0.016, 0.03, 0.012], [0.012, 0.15, -0.006], [0.028, 0.226, -0.016], [0.046, 0.252, -0.022], [0.078, 0.262, -0.03]], '#e5322b'), mat: 'plastik' },
    { geo: gelas, mat: 'kaca' },
  ]
}

/** Es jeruk: gelas bulat pendek bergagang, isinya kuning terang, dengan irisan jeruk besar di bibirnya. */
function esJeruk(): Part[] {
  const rng = createRng(SEED + 108)
  const dinding: [number, number][] = [[0.046, 0.004], [0.064, 0.03], [0.074, 0.07], [0.072, 0.112], [0.064, 0.142]]
  const gelas = lathe([[0, 0], [0.044, 0], ...dinding, [0.067, 0.15], [0.062, 0.151], ...dinding.toReversed().map(([r, y]): [number, number] => [r - 0.005, y + 0.003]), [0, 0.012]], 40)
  const gagang = tube([[0.066, 0.125, 0], [0.104, 0.122, 0], [0.118, 0.085, 0], [0.104, 0.045, 0], [0.068, 0.038, 0]], 0.0085, 26, 10)
  const air = lathe([[0, 0.012], [0.04, 0.013], [0.0585, 0.034], [0.0685, 0.07], [0.0665, 0.11], [0.0635, 0.124], [0, 0.124]], 36)
  paintBy(air, (_x, y, _z, out) => campur(out, '#ff8a00', '#ffc814', smoothstep(0.02, 0.11, y)))
  const es: BufferGeometry[] = []
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26
    es.push(place(box(0.032, 0.03, 0.032, 0.007), [Math.cos(a) * 0.034, 0.127 + (i % 2) * 0.006, Math.sin(a) * 0.034], [rng.range(-0.6, 0.6), a, rng.range(-0.5, 0.5)]))
  }
  // Daun mint di tengah.
  const daun = [0, 1, 2].map((k) => paint(place(ball(0.02, 10, 7), [0.006 + Math.cos(k * 2.1) * 0.014, 0.15, 0.03 + Math.sin(k * 2.1) * 0.014], [0.2, k * 2.1, 0.3], [1, 0.16, 0.6]), k % 2 ? '#3fa34a' : '#5cc257'))
  return [
    { geo: air, mat: 'cairan' },
    { geo: merge(es), mat: 'es' },
    { geo: merge([sedotan([[0.012, 0.03, -0.014], [0.022, 0.13, -0.026], [0.03, 0.2, -0.034], [0.05, 0.226, -0.04]], '#1f9e4f')]), mat: 'plastik' },
    { geo: merge([gelas, gagang]), mat: 'kaca' },
    { geo: merge([...irisan([-0.05, 0.168, 0.034], [1.3, 0, 0.35], '#ff7a00', '#ffb52a', 0.046), ...daun]), mat: 'makanan' },
  ]
}

/** Bakso kuah di mangkuk jago: kuah bening, bakso, mie kuning, dan sawi. */
function bakso(): Part[] {
  const rng = createRng(SEED + 106)
  const mangkuk = paintBy(
    uv(lathe([[0, 0.006], [0.045, 0.006], [0.05, 0], [0.056, 0.004], [0.06, 0.014], [0.1, 0.034], [0.128, 0.072], [0.134, 0.098], [0.1355, 0.101], [0.131, 0.1015], [0.124, 0.074], [0.096, 0.04], [0, 0.02]], 52), 2),
    (x, y, z, out) => out.set(y > 0.092 ? '#c5281c' : Math.sin(Math.atan2(x, z) * 9) > 0.55 && y > 0.045 && y < 0.075 ? '#2f8f4f' : '#fbf6ea'),
  )
  const kuah = paint(place(lathe([[0.129, 0], [0.06, 0.0005], [0, 0]], 44), [0, 0.084, 0]), '#c8792a')
  const isi = [...helaiMie(rng, 12, 0.082, 0.014, 0.078)]
  const letak: [number, number, number][] = [[-0.03, 0.03, 0.034], [0.05, 0.035, 0.031], [0.012, -0.045, 0.036], [-0.066, -0.028, 0.028]]
  for (const [x, z, r] of letak) isi.push(paintBy(place(ball(r, 20, 14), [x, 0.09, z]), (_x, y, _z, out) => campur(out, '#8f6a52', '#c39a7e', smoothstep(0.075, 0.12, y))))
  isi.push(sawi(rng, [0.075, 0.094, -0.03], [0.2, 0.9, 0.2]), sawi(rng, [-0.02, 0.096, 0.082], [0.1, 0.1, 0.1]))
  for (let i = 0; i < 14; i++) {
    const a = rng.next() * 6.28
    const d = rng.range(0.02, 0.105)
    isi.push(paint(place(box(0.009, 0.004, 0.009, 0.0015, 1), [Math.cos(a) * d, 0.0875, Math.sin(a) * d], [0, a, 0]), rng.pick(['#58a838', '#6fbb45', '#d6281c'])))
  }
  return [
    { geo: mangkuk, mat: 'keramik' },
    { geo: kuah, mat: 'kilap' },
    { geo: merge(isi), mat: 'makanan' },
  ]
}

function kopi(): Part[] {
  const cangkir = uv(
    lathe(
      [
        [0, 0.012],
        [0.032, 0.012],
        [0.037, 0.016],
        [0.052, 0.034],
        [0.06, 0.066],
        [0.062, 0.1],
        [0.0645, 0.103],
        [0.0625, 0.106],
        [0.059, 0.101],
        [0.056, 0.068],
        [0.047, 0.036],
        [0.03, 0.022],
        [0, 0.02],
      ],
      44,
    ),
    3,
    1.2,
  )
  const kuping = uv(tube([[0.058, 0.088, 0], [0.086, 0.093, 0], [0.099, 0.068, 0], [0.085, 0.043, 0], [0.052, 0.04, 0]], 0.0068, 22, 9), 2, 0.3)
  const tatakan = uv(
    lathe(
      [
        [0, 0.003],
        [0.045, 0.003],
        [0.05, 0],
        [0.056, 0.004],
        [0.092, 0.016],
        [0.105, 0.021],
        [0.106, 0.0235],
        [0.09, 0.02],
        [0.052, 0.01],
        [0, 0.009],
      ],
      48,
    ),
    4,
    1,
  )
  const tubuh = merge([cangkir, kuping, tatakan])
  // Bibir enamel hijau tua.
  const bibir = paint(place(new TorusGeometry(0.0625, 0.0026, 8, 44), [0, 0.1045, 0], [Math.PI / 2, 0, 0]), '#12452f')
  const bibirTatakan = paint(place(new TorusGeometry(0.1055, 0.0022, 8, 48), [0, 0.022, 0], [Math.PI / 2, 0, 0]), '#12452f')
  const isi = place(lathe([[0.0585, 0.0008], [0.05, 0], [0.03, 0], [0, 0]], 40), [0, 0.0935, 0])
  paintBy(isi, (x, _y, z, out) => {
    const d = Math.hypot(x, z)
    const buih = smoothstep(0.045, 0.057, d + noise.noise3(x * 120, 0, z * 120) * 0.008)
    campur(out, '#1b0a04', '#9a5a28', buih)
  })
  const sendok = [
    place(ball(1, 14, 8), [0.077, 0.022, 0.045], [0, 0.6, 0.1], [0.017, 0.004, 0.011]),
    tube([[0.063, 0.022, 0.055], [0.03, 0.028, 0.079], [-0.012, 0.03, 0.103]], 0.0026, 14, 7),
  ]
  return [
    { geo: tubuh, mat: 'blirik' },
    { geo: merge([bibir, bibirTatakan]), mat: 'keramik' },
    { geo: isi, mat: 'kilap' },
    { geo: merge(sendok), mat: 'logam' },
  ]
}

const RESEP: Record<MenuId, () => Part[]> = { nasiGoreng, mieGoreng, gorengan, esTeh, kopi, bakso, esJeruk, wedangJahe: () => Khas.wedangJahe(), sateAyam: () => Khas.sateAyam(), ikanBakar: () => Khas.ikanBakar(), rotiBakar: () => Khas.rotiBakar() }
const cache = new Map<MenuId, Part[]>()

/** Model makanan dibuat sekali, lalu dipakai di meja, nampan, dan tangan pembeli. */
export function getMakanan(id: MenuId): Part[] {
  let parts = cache.get(id)
  if (!parts) cache.set(id, (parts = RESEP[id]()))
  return parts
}
