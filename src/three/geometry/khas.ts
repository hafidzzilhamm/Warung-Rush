import { type BufferGeometry, Color, CylinderGeometry, IcosahedronGeometry, PlaneGeometry } from 'three'
import type { MenuId } from '../../config'
import { SEED } from '../../config'
import { createNoise, lerp, smoothstep } from '../../lib/noise'
import { createRng, type Rng } from '../../lib/rng'
import { ball, box, deform, lathe, merge, paint, paintBy, place, tube, uv, type Part, type V3 } from './helpers'
import { cabai, irisan, piring } from './makanan'

/** Wedang jahe, menu khas tiap cabang, dan alat masaknya. */

export type MenuKhas = Extract<MenuId, 'sateAyam' | 'ikanBakar' | 'rotiBakar'>

const noise = createNoise(SEED + 52)

const daunPisang = (rx: number, rz: number) => {
  const g = new CylinderGeometry(1, 1, 0.003, 40, 1)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * rx, p.getY(i) + 0.026 + Math.abs(p.getZ(i)) ** 3 * 0.008, p.getZ(i) * rz)
  return paintBy(g, (x, _y, z, out) => out.set(Math.abs(z) < 0.004 ? '#a9cf62' : Math.sin(x * 260) > 0.55 ? '#2c7a35' : '#3a9142'))
}

/** Satu tusuk sate sepanjang sumbu x, tangkainya di +x. */
function tusuk(rng: Rng, matang = 1): BufferGeometry[] {
  const g = [paint(tube([[-0.075, 0, 0], [0.135, 0, 0]], 0.0028, 2, 5), '#d9b679')]
  for (let i = 0; i < 4; i++) {
    const geser = rng.range(0, 20)
    const d = deform(ball(1, 12, 9), (v) => {
      v.multiplyScalar(1 + noise.noise3(v.x * 2 + geser, v.y * 2, v.z * 2) * 0.28)
      v.set(v.x * 0.0185, v.y * 0.0125, v.z * 0.0165)
    })
    paintBy(d, (x, y, z, out) => out.set('#c46a24').lerp(new Color('#4a1c08'), Math.min(1, matang * (0.35 + noise.noise3(x * 130 + geser, y * 130, z * 130) * 0.75))))
    g.push(place(d, [-0.056 + i * 0.034, 0, 0], [rng.range(-0.4, 0.4), 0, 0]))
  }
  return g
}

export function sateAyam(): Part[] {
  const rng = createRng(SEED + 110)
  const isi = [daunPisang(0.142, 0.118)]
  for (let i = 0; i < 5; i++) for (const g of tusuk(rng)) isi.push(place(g, [0.0 + (i % 2) * 0.008, 0.043 + (i % 2) * 0.004, -0.062 + i * 0.027], [0, (i - 2) * -0.07, 0]))
  // Bumbu kacang disiram di tengahnya.
  const bumbu = deform(ball(1, 26, 10), (v) => {
    const a = Math.atan2(v.z, v.x)
    const r = 1 + noise.noise3(Math.cos(a) * 2, Math.sin(a) * 2, 4) * 0.3
    v.set(v.x * 0.03 * r, v.y * 0.011, v.z * 0.076 * r)
  })
  isi.push(place(paintBy(bumbu, (x, y, z, out) => out.set('#a5601e').lerp(new Color('#d9994a'), 0.5 + noise.noise3(x * 220, y * 200, z * 220) * 0.6)), [-0.012, 0.055, -0.008]))
  for (let i = 0; i < 12; i++) isi.push(paint(place(box(0.006, 0.004, 0.006, 0.001, 1), [-0.012 + rng.range(-0.022, 0.022), 0.067, rng.range(-0.065, 0.055)], [rng.next(), rng.next() * 3, 0]), rng.pick(['#d6281c', '#c94f86', '#58a838'])))
  // Lontong.
  for (const [x, z, a] of [[-0.1, 0.045, 0.3], [-0.078, 0.083, 0.9], [-0.112, 0.004, 0.1]] as const) isi.push(paint(place(box(0.034, 0.028, 0.034, 0.006), [x, 0.043, z], [0, a, 0]), '#f3f1dc'))
  isi.push(...irisan([0.03, 0.034, 0.097], [0.25, 0, 0], '#2f7d32', '#cfe8a0'), ...irisan([0.066, 0.037, 0.086], [0.3, 0.6, -0.1], '#2f7d32', '#cfe8a0'))
  return [
    { geo: piring('#8a5a2c'), mat: 'keramik' },
    { geo: merge(isi), mat: 'makanan' },
  ]
}

/** Ikan utuh rebah di sisinya, kepala di -x, dengan bekas panggangan. */
function ikan(): BufferGeometry[] {
  const badan = deform(ball(1, 40, 18), (v) => {
    const t = (v.x + 1) / 2
    const lebar = 0.056 * Math.sin(Math.min(1, t * 1.02 + 0.13) * Math.PI) ** 0.62
    v.set(v.x * 0.112, v.y * 0.021 * (0.5 + 0.5 * Math.sin(Math.min(1, t + 0.18) * Math.PI)), v.z * Math.max(0.011, lebar))
  })
  paintBy(badan, (x, y, z, out) => {
    const kepala = x < -0.068
    const garis = !kepala && Math.sin((x + z * 0.55) * 150) > 0.62 && y > 0
    out.set(garis ? '#3a1606' : kepala ? '#a8602a' : '#dc8f38').lerp(new Color('#6e3010'), Math.max(0, 0.25 + noise.noise3(x * 60, y * 60, z * 60) * 0.55))
  })
  const ekor = deform(new PlaneGeometry(0.052, 0.09, 6, 10).rotateX(-Math.PI / 2), (v) => {
    const t = (v.x + 0.026) / 0.052
    v.z *= lerp(0.22, 1.05, t)
    v.x += Math.abs(v.z) * 0.35 * t
    v.y = Math.sin(v.z * 160) * 0.0015
  })
  const sirip = deform(new PlaneGeometry(0.1, 0.026, 12, 3).rotateX(-Math.PI / 2), (v) => {
    v.z = v.z - 0.054 + Math.abs(v.x) * 0.24
    v.y = Math.sin(v.x * 220) * 0.0012
  })
  return [
    badan,
    paint(place(ekor, [0.127, 0.002, 0]), '#8a4818'),
    paint(sirip, '#7a3c12'),
    paint(place(ball(0.0085, 10, 8), [-0.088, 0.0125, -0.012], [0, 0, 0], [1, 0.6, 1]), '#fff6df'),
    paint(place(ball(0.0045, 8, 6), [-0.088, 0.0172, -0.012], [0, 0, 0], [1, 0.6, 1]), '#141008'),
  ]
}

export function ikanBakar(): Part[] {
  const rng = createRng(SEED + 111)
  const isi = [daunPisang(0.15, 0.108), ...ikan().map((g) => place(g, [0.002, 0.05, -0.012], [0, 0.28, 0]))]
  // Sambal di cobek kecil, jeruk nipis, dan lalapan.
  isi.push(paint(place(lathe([[0, 0], [0.026, 0], [0.034, 0.014], [0.03, 0.016], [0.024, 0.007], [0, 0.006]], 22), [0.082, 0.03, 0.068]), '#4c4a4d'))
  isi.push(paintBy(place(ball(1, 14, 8), [0.082, 0.041, 0.068], [0, 0, 0], [0.026, 0.008, 0.026]), (x, _y, z, out) => out.set(noise.noise3(x * 300, 1, z * 300) > 0.1 ? '#f0402a' : '#b3150c')))
  isi.push(...irisan([-0.05, 0.042, 0.083], [0.5, 0.3, 0.1], '#4f9a2c', '#e4f08c', 0.024), ...irisan([-0.086, 0.04, 0.062], [0.4, 1.1, 0.2], '#4f9a2c', '#e4f08c', 0.024))
  isi.push(...irisan([0.012, 0.038, 0.09], [0.4, 0, 0], '#c81e17', '#f0583a', 0.021), ...cabai([0.03, 0.038, 0.095], [0, rng.next() * 0.3, 0], '#4b9c2c', 0.05))
  return [
    { geo: piring('#1f7f8a'), mat: 'keramik' },
    { geo: merge(isi), mat: 'makanan' },
  ]
}

function roti(): BufferGeometry {
  return paintBy(box(0.112, 0.024, 0.1, 0.009, 3), (x, y, z, out) => {
    const tepi = Math.max(Math.abs(x) / 0.056, Math.abs(z) / 0.05)
    const gosong = y > 0.008 && Math.sin((x + z) * 200) > 0.5 ? 0.75 : 0
    out.set('#f2bd66').lerp(new Color('#7a3a10'), Math.min(1, Math.max(gosong, smoothstep(0.82, 1, tepi) * 0.8) + Math.max(0, noise.noise3(x * 70, y * 70, z * 70) * 0.3)))
  })
}

export function rotiBakar(): Part[] {
  const rng = createRng(SEED + 112)
  const isi: BufferGeometry[] = [place(roti(), [-0.022, 0.034, 0.014], [0, 0.35, 0]), paint(place(box(0.106, 0.009, 0.094, 0.004, 2), [-0.016, 0.05, 0.01], [0, 0.35, 0]), '#5a2a10'), place(roti(), [-0.01, 0.066, 0.004], [0.02, 0.45, 0.03])]
  isi.push(place(roti(), [0.062, 0.062, -0.052], [0.15, 1.15, -0.62], 0.9))
  // Meses, keju parut, dan susu kental.
  const diAtas = (n: number, warna: string[], ukuran: V3, y: number) => {
    for (let i = 0; i < n; i++) isi.push(paint(place(box(...ukuran, 0.0015, 1), [-0.01 + rng.range(-0.046, 0.044), y + rng.range(0, 0.004), 0.004 + rng.range(-0.042, 0.042)], [0, rng.next() * 6, rng.range(-0.2, 0.2)]), rng.pick(warna)))
  }
  diAtas(34, ['#3a1a0a', '#55260e'], [0.011, 0.004, 0.004], 0.08)
  diAtas(20, ['#ffc93a', '#ffe07a'], [0.02, 0.004, 0.005], 0.084)
  isi.push(paint(tube(Array.from({ length: 9 }, (_, i): V3 => [-0.058 + i * 0.012, 0.088, 0.004 + (i % 2 ? 0.036 : -0.036)]), 0.0042, 40, 6), '#fffaf0'))
  for (const [x, z] of [[-0.09, 0.072], [-0.054, 0.098]] as const) isi.push(paintBy(place(ball(0.021, 14, 10), [x, 0.04, z], [0.4, 0, 0.3], [0.9, 1.1, 0.9]), (px, py, pz, out) => out.set(noise.noise3(px * 420, py * 420, pz * 420) > 0.42 ? '#ffd98a' : '#e0231c')), paint(place(ball(0.012, 8, 5), [x + 0.004, 0.06, z + 0.006], [0.4, 0, 0.3], [1.1, 0.3, 1.1]), '#4fa53a'))
  return [
    { geo: piring('#e08a1e'), mat: 'keramik' },
    { geo: merge(isi), mat: 'makanan' },
  ]
}

const TEMBIKAR = '#b0552c'

/** Wedang jahe di cangkir tembikar, dengan jahe iris, serai, dan kayu manis. */
export function wedangJahe(): Part[] {
  const cangkir = paintBy(
    uv(lathe([[0, 0.012], [0.04, 0.012], [0.046, 0.02], [0.058, 0.05], [0.061, 0.085], [0.057, 0.118], [0.0595, 0.122], [0.0545, 0.123], [0.051, 0.115], [0.054, 0.084], [0.05, 0.05], [0, 0.03]], 40), 3, 1),
    (x, y, z, out) => out.set(y > 0.112 ? '#5a2411' : y > 0.066 && y < 0.09 ? (Math.sin(Math.atan2(x, z) * 10) > 0 ? '#f0d9a6' : '#7a3418') : TEMBIKAR),
  )
  const kuping = paint(tube([[0.055, 0.104, 0], [0.092, 0.106, 0], [0.1, 0.074, 0], [0.086, 0.044, 0], [0.052, 0.045, 0]], 0.0085, 22, 9), TEMBIKAR)
  const tatakan = paint(lathe([[0, 0.002], [0.08, 0.002], [0.098, 0.01], [0.1, 0.015], [0.08, 0.011], [0, 0.01]], 36), '#c08a4e')
  const isi = [
    ...irisan([-0.018, 0.112, 0.014], [0.15, 0, 0.1], '#a9742c', '#f7dd98', 0.019),
    ...irisan([0.02, 0.112, 0.02], [-0.1, 0.8, 0.12], '#a9742c', '#f7dd98', 0.016),
    paint(tube([[0.012, 0.07, -0.012], [-0.012, 0.15, -0.03], [-0.03, 0.2, -0.042]], 0.0062, 10, 8), '#d6e59a'),
    paint(tube([[-0.01, 0.075, -0.012], [0.026, 0.145, -0.032], [0.04, 0.172, -0.04]], 0.0052, 8, 7), '#7a3a14'),
  ]
  return [
    { geo: merge([cangkir, kuping, tatakan]), mat: 'keramik' },
    { geo: paint(place(lathe([[0.0525, 0], [0.03, 0], [0, 0]], 36), [0, 0.107, 0]), '#d07a18'), mat: 'kilap' },
    { geo: merge(isi), mat: 'makanan' },
  ]
}

/** Kendi jahe di atas anglo kecil. Baranya selalu menyala. */
export function kendiJahe(): Part[] {
  const anglo = paint(lathe([[0, 0], [0.095, 0], [0.105, 0.02], [0.09, 0.05], [0.12, 0.1], [0.125, 0.112], [0.105, 0.112], [0.08, 0.075], [0, 0.07]], 30), '#8a4a2a')
  const kendi = paintBy(lathe([[0, 0.12], [0.06, 0.12], [0.112, 0.16], [0.125, 0.21], [0.108, 0.265], [0.066, 0.292], [0.062, 0.302], [0.07, 0.306], [0.03, 0.322], [0.012, 0.326], [0.016, 0.342], [0, 0.35]], 36), (x, y, z, out) => out.set(y > 0.2 && y < 0.226 ? (Math.sin(Math.atan2(x, z) * 12) > 0 ? '#f0d9a6' : '#6a2c12') : TEMBIKAR).multiplyScalar(1.05))
  const corong = paint(tube([[-0.105, 0.2, 0], [-0.155, 0.225, 0], [-0.175, 0.275, 0]], 0.017, 12, 10), TEMBIKAR)
  const gagang = paint(tube([[-0.06, 0.285, 0], [-0.045, 0.39, 0], [0.045, 0.39, 0], [0.06, 0.285, 0]], 0.01, 22, 8), '#4a2614')
  // Jahe segar di samping kendi.
  const jahe = [[0, 0, 0, 1], [0.035, 0.004, 0.014, 0.7], [-0.03, 0.004, 0.012, 0.75], [0.012, 0.018, -0.006, 0.6]].map(([x, y, z, s]) => paint(place(ball(1, 12, 8), [-0.13 + x!, 0.022 + y!, 0.13 + z!], [0, x! * 20, 0], [0.03 * s!, 0.02 * s!, 0.022 * s!]), '#d9b06a'))
  const bara = Array.from({ length: 9 }, (_, i) => paint(place(new IcosahedronGeometry(0.02, 0), [Math.cos(i * 0.7) * 0.075, 0.096, Math.sin(i * 0.7) * 0.075], [i, i * 2, 0]), i % 2 ? '#ff5a14' : '#ff8a2a', 1.8))
  return [
    { geo: merge([anglo, kendi, corong, gagang]), mat: 'plastik' },
    { geo: merge(jahe), mat: 'makanan' },
    { geo: merge(bara), mat: 'nyala' },
  ]
}

export const TINGGI_PANGGANGAN = 0.172

/** Panggangan arang. Baranya terpisah supaya bisa padam. */
export function panggangan(): { badan: Part[]; bara: Part[] } {
  const rng = createRng(SEED + 113)
  const [L, D] = [0.58, 0.36]
  const bak = [
    paint(place(box(L, 0.012, D, 0.004, 1), [0, 0.045, 0]), '#8a8a8a'),
    ...[-1, 1].flatMap((s) => [paint(place(box(L, 0.11, 0.014, 0.004, 1), [0, 0.1, (s * D) / 2]), '#9a9a9a'), paint(place(box(0.014, 0.11, D, 0.004, 1), [(s * L) / 2, 0.1, 0]), '#9a9a9a')]),
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => paint(place(new CylinderGeometry(0.012, 0.012, 0.045, 8), [x * (L / 2 - 0.04), 0.022, z * (D / 2 - 0.04)]), '#6a6a6a'))),
  ]
  for (let i = 0; i < 17; i++) bak.push(paint(place(new CylinderGeometry(0.0035, 0.0035, D, 5), [-L / 2 + 0.035 + i * 0.032, 0.158, 0], [Math.PI / 2, 0, 0]), '#c9c9c9'))
  const gagang = [-1, 1].map((s) => paint(place(new CylinderGeometry(0.014, 0.014, 0.13, 10), [s * (L / 2 + 0.03), 0.12, 0], [Math.PI / 2, 0, 0]), '#7a4a26'))
  const arang: BufferGeometry[] = []
  const bara: BufferGeometry[] = []
  for (let i = 0; i < 60; i++) {
    const nyala = i % 3 === 0
    const g = place(new IcosahedronGeometry(rng.range(0.018, 0.03), 0), [rng.range(-L / 2 + 0.035, L / 2 - 0.035), 0.07 + rng.range(0, 0.025) + (nyala ? 0.012 : 0), rng.range(-D / 2 + 0.035, D / 2 - 0.035)], [rng.next() * 3, rng.next() * 3, 0])
    if (nyala) bara.push(paint(g, rng.pick(['#ff4a0c', '#ff7a1c', '#ff9a34']), 2.4))
    else arang.push(paint(g, '#26211f'))
  }
  return {
    badan: [{ geo: merge(bak), mat: 'besi' }, { geo: merge([...gagang, ...arang]), mat: 'plastik' }],
    bara: [{ geo: merge(bara), mat: 'nyala' }],
  }
}

/** Yang sedang dibakar. Alasnya di titik asal. */
export function isiPanggangan(menu: MenuKhas): Part[] {
  const rng = createRng(SEED + 114)
  const g: BufferGeometry[] = []
  if (menu === 'sateAyam') for (let i = 0; i < 8; i++) for (const t of tusuk(rng, 0.8)) g.push(place(t, [-0.21 + i * 0.06, 0.012, -0.02], [0, -Math.PI / 2, 0], 1.25))
  else if (menu === 'ikanBakar') for (const s of [-1, 1]) for (const t of ikan()) g.push(place(t, [s * 0.13, 0.02, 0], [0, 0.35 + (s > 0 ? Math.PI : 0), 0], 1.15))
  else for (let i = 0; i < 6; i++) g.push(place(roti(), [-0.17 + (i % 3) * 0.17, 0.014, i < 3 ? -0.075 : 0.075], [0, 0.08 * (i - 2), 0], 1.1))
  return [{ geo: merge(g), mat: 'makanan' }]
}
