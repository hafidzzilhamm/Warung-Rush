import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, ExtrudeGeometry, Path, Shape, TorusGeometry } from 'three'
import { SEED } from '../../config'
import { POS_TENDA, TENDA } from '../../game/peta'
import { createNoise, lerp, smoothstep } from '../../lib/noise'
import { createRng } from '../../lib/rng'
import { ball, box, curve, lathe, limb, merge, paint, paintBy, place, roundedRect, slab, tube, uv, type Part, type V3 } from './helpers'
import { butirNasi, helaiMie, kerupuk } from './makanan'

const noise = createNoise(SEED + 60)

/** Seberapa dalam terpal melendut di z tertentu, supaya bambunya selalu di bawah kain. */
const lendut = (z: number) => 0.17 * Math.sin(Math.min(1, ((z - TENDA.zJalan) / (TENDA.zDapur + 0.3 - TENDA.zJalan)) * 1.15) * Math.PI)

const TERPAL = { tinggi: TENDA.tinggi, zJalan: TENDA.zJalan, zDapur: TENDA.zDapur + 0.3, lebar: TENDA.x * 2 + 0.3 }
/** Tinggi terpal di atas titik z tertentu. */
export const tinggiTerpal = (z: number) => TERPAL.tinggi + ((z - TERPAL.zJalan) / (TERPAL.zDapur - TERPAL.zJalan)) * 0.85

/** Terpal bergelombang: BufferGeometry kustom, kendur di antara tali dan berlipit di tepinya. */
export function terpal([warna1, warna2]: string[]): Part[] {
  const { tinggi, zJalan, zDapur, lebar } = TERPAL
  // Kelipatan 18 supaya garis warnanya tegas.
  const NX = 126
  const NZ = 18
  const pos = new Float32Array((NX + 1) * (NZ + 1) * 3)
  const col = new Float32Array((NX + 1) * (NZ + 1) * 3)
  const uvs = new Float32Array((NX + 1) * (NZ + 1) * 2)
  const idx: number[] = []
  const biru = new Color(warna1)
  const oranye = new Color(warna2)
  for (let j = 0; j <= NZ; j++) {
    // Rumbai di tepi depan butuh baris lebih rapat daripada sisanya.
    const t = j < 6 ? (j / 6) * 0.16 : lerp(0.16, 1, (j - 6) / (NZ - 6))
    for (let i = 0; i <= NX; i++) {
      const s = i / NX
      const k = j * (NX + 1) + i
      const x = (s - 0.5) * lebar
      // Tiga petak antar-bambu, tiap petak melendut.
      const petak = Math.abs(Math.sin(s * Math.PI * 6))
      const kendur = petak * Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.16
      const lipit = Math.sin(s * 140 + noise.noise3(s * 6, 0, 1) * 4) * 0.02 * smoothstep(0.16, 0, t)
      const riak = noise.noise3(x * 1.6, t * 5, 4) * 0.035
      const menjuntai = smoothstep(0.07, 0, t)
      const y = tinggi + t * 0.85 - kendur + riak - menjuntai * (0.15 + petak * 0.035)
      const z = lerp(zJalan, zDapur, Math.max(0, t - 0.05) / 0.95) - menjuntai * 0.05 + lipit
      pos.set([x, y, z], k * 3)
      const c = Math.floor(s * 18) % 2 ? biru : oranye
      col.set([c.r, c.g, c.b], k * 3)
      uvs.set([s * 17, t * 14], k * 2)
      if (i < NX && j < NZ) idx.push(k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  geo.setAttribute('color', new BufferAttribute(col, 3))
  geo.setAttribute('uv', new BufferAttribute(uvs, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()

  // Rangka bambu.
  const bambu: BufferGeometry[] = []
  const batang = (from: V3, to: V3, r: number, sisi = 7) => {
    const dx = to[0] - from[0]
    const dy = to[1] - from[1]
    const dz = to[2] - from[2]
    const L = Math.hypot(dx, dy, dz)
    const profil: [number, number][] = []
    const ruas = Math.max(2, Math.round(L / 0.34))
    for (let i = 0; i < ruas; i++) {
      const y0 = (i / ruas) * L
      const y1 = ((i + 1) / ruas) * L
      profil.push([r * 0.96, y0 + 0.015], [r * 0.96, y1 - 0.015], [r * 1.22, y1])
    }
    const g = uv(lathe([[0, 0], [r * 1.1, 0], ...profil, [0, L]], sisi), 0.15, L * 0.6)
    paintBy(g, (_x, y, _z, out) => out.set('#d9b36a').multiplyScalar(0.75 + noise.noise3(0, y * 9, L) * 0.18))
    const yaw = Math.atan2(dx, dz)
    const pitch = Math.acos(dy / L)
    g.rotateX(pitch).rotateY(yaw).translate(...from)
    bambu.push(g)
  }
  for (const p of POS_TENDA) batang([p.x, 0, p.z], [p.x, tinggiTerpal(p.z) - 0.12, p.z], 0.042, 11)
  for (const x of [-5, -1.65, 1.85, 5]) batang([x, tinggi - 0.13, zJalan], [x, tinggi + 0.71, zDapur], 0.028)
  for (const z of [zJalan + 0.1, 0.4, zDapur - 0.15]) batang([-lebar / 2, tinggiTerpal(z) - 0.1 - lendut(z), z], [lebar / 2, tinggiTerpal(z) - 0.1 - lendut(z), z], 0.03)
  return [
    { geo, mat: 'terpal' },
    { geo: merge(bambu), mat: 'kayu' },
  ]
}

/** Kain spanduk melengkung, digantung di empat titik. UV 0..1 untuk tekstur lukisannya. */
export function kainSpanduk(w: number, h: number): BufferGeometry {
  const NX = 60
  const NY = 10
  const g = new BufferGeometry()
  const pos: number[] = []
  const uvs: number[] = []
  const idx: number[] = []
  for (let j = 0; j <= NY; j++) {
    for (let i = 0; i <= NX; i++) {
      const s = i / NX
      const t = j / NY
      const kendur = Math.pow(Math.abs(Math.sin(s * Math.PI * 3)), 1.4) * 0.028 * t
      const x = (s - 0.5) * w
      pos.push(x, (t - 0.5) * h - kendur, noise.noise3(s * 7, t * 1.4, 9) * 0.045 + Math.sin(s * 42) * 0.006 * t)
      uvs.push(s, t)
      const k = j * (NX + 1) + i
      if (i < NX && j < NY) idx.push(k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1)
    }
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Lampu gantung enamel. Titik asal ada di pangkal bohlam. */
export function lampuGantung(kabel: number): Part[] {
  const kap = lathe(
    [
      [0.15, -0.055],
      [0.153, -0.05],
      [0.128, 0.005],
      [0.075, 0.05],
      [0.036, 0.072],
      [0.03, 0.12],
      [0, 0.124],
      [0.027, 0.115],
      [0.032, 0.07],
      [0.071, 0.045],
      [0.122, 0.002],
      [0.147, -0.053],
      [0.15, -0.055],
    ],
    26,
  )
  paintBy(kap, (_x, y, _z, out) => out.set(y < -0.045 ? '#1b1b1b' : '#1f6b4a'))
  // Lapisan dalam putih gading, menutupi hijau di sisi bawah.
  const dalam = paint(lathe([[0.145, -0.05], [0.12, 0], [0.069, 0.043], [0.03, 0.066], [0, 0.066]], 26), '#fff1d6')
  const bohlam = paint(lathe([[0, -0.066], [0.018, -0.062], [0.033, -0.044], [0.036, -0.026], [0.028, -0.002], [0.016, 0.018], [0.015, 0.04], [0, 0.04]], 12), '#ffc27a', 7)
  const kabelGeo = paint(tube([[0, 0.12, 0], [0.006, 0.12 + kabel * 0.4, 0.004], [-0.004, 0.12 + kabel * 0.75, 0], [0, 0.12 + kabel, 0]], 0.0055, 16, 6), '#141414')
  return [
    { geo: merge([kap, dalam, kabelGeo]), mat: 'plastik' },
    { geo: bohlam, mat: 'lampu' },
  ]
}

/** Untaian lampu kecil di sepanjang terpal: kabel TubeGeometry dan posisi tiap bohlam. */
export function kabelLampuHias() {
  const { tinggi, zJalan, lebar } = TERPAL
  const titik: V3[] = []
  const bohlam: V3[] = []
  const N = 120
  for (let i = 0; i <= N; i++) {
    const s = i / N
    const ayun = Math.abs(Math.sin(s * Math.PI * 9)) * 0.13
    const p: V3 = [(s - 0.5) * (lebar + 0.05), tinggi - 0.3 - ayun, zJalan - 0.02]
    titik.push(p)
    if (i % 4 === 1) bohlam.push([p[0], p[1] - 0.035, p[2]])
  }
  return { kabel: paint(tube(titik, 0.0065, 240, 4), '#101010'), bohlam }
}

export const bohlamKecil = () => paint(lathe([[0, -0.026], [0.012, -0.02], [0.0165, -0.004], [0.011, 0.014], [0.007, 0.024], [0, 0.026]], 7), '#ffffff')

/** Kompor gas satu tungku. Pusat tungku di titik asal, tinggi dudukan wajan 0.15. */
export function kompor(): Part[] {
  const logam = [
    uv(place(box(0.5, 0.085, 0.42, 0.016, 3), [0, 0.057, 0]), 0.7),
    place(lathe([[0.17, 0.099], [0.16, 0.105], [0.135, 0.101], [0.06, 0.099], [0, 0.099]], 40), [0, 0.002, 0]),
  ]
  const hitam = []
  for (const x of [-0.2, 0.2]) for (const z of [-0.16, 0.16]) hitam.push(paint(place(new CylinderGeometry(0.018, 0.022, 0.022, 12), [x, 0.01, z]), '#8a8a8a'))
  // Tatakan wajan empat kaki dan kepala tungku.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4
    const g = tube([[0.05, 0.148, 0], [0.12, 0.151, 0], [0.155, 0.146, 0], [0.165, 0.1, 0]], 0.0065, 14, 6)
    hitam.push(paint(place(g, [0, 0, 0], [0, a, 0]), '#8a8a8a'))
  }
  hitam.push(paint(place(new TorusGeometry(0.15, 0.006, 6, 36), [0, 0.147, 0], [Math.PI / 2, 0, 0]), '#8a8a8a'))
  hitam.push(paint(lathe([[0.062, 0.1], [0.064, 0.118], [0.052, 0.126], [0, 0.128]], 28), '#a08a60'))
  // Kenop menghadap penjual.
  const kenop = [
    paint(place(new CylinderGeometry(0.027, 0.03, 0.022, 24), [0, 0.057, 0.22], [Math.PI / 2, 0, 0]), '#1c1c1c'),
    paint(place(box(0.009, 0.045, 0.014, 0.003), [0, 0.057, 0.235], [0, 0, -0.7]), '#e8e8e8'),
  ]
  const slang = paint(tube([[0.2, 0.05, 0.1], [0.28, 0.03, 0.2], [0.3, 0.015, 0.3]], 0.0125, 12, 6), '#e8661c')
  return [
    { geo: merge(logam), mat: 'logam' },
    { geo: merge(hitam), mat: 'besi' },
    { geo: merge([...kenop, slang]), mat: 'plastik' },
  ]
}

/** Lidah api biru dengan ujung oranye, melingkar di kepala tungku. */
export function api(): BufferGeometry {
  const lidah = []
  const dasar = new Color('#1540ff').multiplyScalar(2.2)
  const ujung = new Color('#ff7a1f').multiplyScalar(4)
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2
    const t = 0.05 + (i % 3) * 0.006
    const g = lathe([[0, 0], [0.007, 0.006], [0.0085, 0.016], [0.005, t * 0.65], [0, t]], 7)
    paintBy(g, (_x, y, _z, out) => out.copy(dasar).lerp(ujung, smoothstep(t * 0.35, t, y)))
    lidah.push(place(g, [Math.cos(a) * 0.066, 0.108, Math.sin(a) * 0.066], [Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75]))
  }
  return merge(lidah)
}

/** Wajan kosong dengan dua kuping. Isinya terpisah supaya bisa berganti. */
export function wajan(): Part[] {
  const R = 0.255
  const luar: [number, number][] = []
  const dalam: [number, number][] = []
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * 1.12
    const s = R / Math.sin(1.12)
    luar.push([Math.sin(a) * s, (1 - Math.cos(a)) * s])
    dalam.unshift([Math.sin(a) * (s - 0.006), (1 - Math.cos(a)) * (s - 0.006) + 0.006])
  }
  const mangkuk = paint(uv(lathe([...luar, [R + 0.004, luar[10]![1] + 0.004], ...dalam], 44), 3, 1), '#c9c4c0')
  const kuping = [-1, 1].map((s) =>
    paint(tube([[s * 0.235, 0.135, -0.055], [s * 0.285, 0.16, -0.05], [s * 0.312, 0.168, 0], [s * 0.285, 0.16, 0.05], [s * 0.235, 0.135, 0.055]], 0.0085, 14, 6), '#b8b2ac'),
  )
  return [{ geo: merge([mangkuk, ...kuping]), mat: 'besi' }]
}

export function isiWajan(menu: 'nasiGoreng' | 'mieGoreng'): Part[] {
  const rng = createRng(SEED + 130)
  const alas = place(ball(1, 22, 10), [0, 0.045, 0], [0, 0, 0], [0.165, 0.052, 0.155])
  const isi = menu === 'nasiGoreng' ? [paint(alas, '#c97a28'), ...butirNasi(rng, 190, 0.17, 0.062, 0.043, 1.9)] : [paint(alas, '#a85a1c'), ...helaiMie(rng, 34, 0.18, 0.055, 0.046)]
  return [{ geo: merge(isi), mat: 'makanan' }]
}

/** Panci bakso. Isinya terpisah, sama seperti wajan. */
export function panci(): Part[] {
  const badan = paint(uv(lathe([[0, 0], [0.19, 0], [0.205, 0.015], [0.21, 0.24], [0.222, 0.25], [0.205, 0.252], [0.198, 0.02], [0, 0.014]], 44), 3, 1), '#e6e6e6')
  const kuping = [-1, 1].map((s) => paint(tube([[s * 0.205, 0.2, -0.05], [s * 0.255, 0.205, -0.04], [s * 0.255, 0.205, 0.04], [s * 0.205, 0.2, 0.05]], 0.009, 14, 6), '#c9c9c9'))
  return [{ geo: merge([badan, ...kuping]), mat: 'logam' }]
}

export function isiPanci(): Part[] {
  const rng = createRng(SEED + 131)
  const bola: BufferGeometry[] = []
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4
    const d = 0.045 * Math.sqrt(i)
    bola.push(paint(place(ball(rng.range(0.03, 0.038), 14, 10), [Math.cos(a) * d, 0.19 + rng.range(-0.006, 0.006), Math.sin(a) * d]), '#b98f74'))
  }
  return [
    { geo: paint(place(lathe([[0.2, 0], [0.1, 0.001], [0, 0]], 40), [0, 0.188, 0]), '#b9702a'), mat: 'kilap' },
    { geo: merge(bola), mat: 'makanan' },
  ]
}

/** Teko es jeruk dan jeruk segar di piring. */
export function tekoJeruk(): Part[] {
  const isi = paintBy(place(lathe([[0, 0], [0.08, 0], [0.095, 0.1], [0.088, 0.19], [0, 0.19]], 30), [0, 0.012, 0]), (_x, y, _z, out) => out.set('#ff8a00').lerp(new Color('#ffcf2a'), smoothstep(0, 0.2, y)))
  const kaca = lathe([[0, 0], [0.09, 0], [0.106, 0.1], [0.094, 0.21], [0.088, 0.25], [0.1, 0.285]], 34)
  const gagang = paint(tube([[0.092, 0.24, 0], [0.16, 0.235, 0], [0.175, 0.14, 0], [0.105, 0.075, 0]], 0.012, 18, 8), '#2f9e4f')
  const alas = paint(place(lathe([[0, 0.004], [0.11, 0.004], [0.135, 0.02], [0.137, 0.024], [0.1, 0.012], [0, 0.011]], 32), [-0.27, 0, 0.06]), '#fbf6ea')
  const jeruk: BufferGeometry[] = []
  for (const [x, y, z] of [[-0.31, 0.055, 0.03], [-0.225, 0.055, 0.045], [-0.275, 0.055, 0.115], [-0.27, 0.122, 0.062]] as V3[]) {
    jeruk.push(paint(place(ball(0.045, 18, 13), [x, y, z]), '#ff8a14'), paint(place(ball(0.006, 6, 5), [x, y + 0.044, z]), '#2f7a24'))
  }
  return [
    { geo: isi, mat: 'cairan' },
    { geo: merge([gagang, alas]), mat: 'plastik' },
    { geo: merge(jeruk), mat: 'makanan' },
    { geo: kaca, mat: 'kaca' },
  ]
}

/** Payung warung untuk meja di luar tenda, lengkap dengan lampion di tiangnya. */
export function payung(): Part[] {
  const N = 8
  const pos: number[] = []
  const col: number[] = []
  const a = new Color('#c8321f')
  const b = new Color('#f1e4c4')
  const titik = (k: number, r: number, y: number): V3 => [Math.sin((k / N) * Math.PI * 2) * r, y, Math.cos((k / N) * Math.PI * 2) * r]
  for (let i = 0; i < N; i++) {
    const c = i % 2 ? a : b
    const p = titik(i, 0, 2.72)
    const [q1, q2] = [titik(i, 0.62, 2.55), titik(i + 1, 0.62, 2.55)]
    const [r1, r2] = [titik(i, 1.22, 2.26), titik(i + 1, 1.22, 2.26)]
    const [s1, s2] = [titik(i, 1.23, 2.12), titik(i + 1, 1.23, 2.12)]
    for (const v of [p, q1, q2, q1, r1, q2, q2, r1, r2, r1, s1, r2, r2, s1, s2]) {
      pos.push(...v)
      col.push(c.r, c.g, c.b)
    }
  }
  const kain = new BufferGeometry()
  kain.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  kain.setAttribute('color', new BufferAttribute(new Float32Array(col), 3))
  kain.setAttribute('uv', new BufferAttribute(new Float32Array(pos.flatMap((v, i) => (i % 3 === 1 ? [] : [v * 2]))), 2))
  kain.computeVertexNormals()
  const tiang = paint(lathe([[0.024, 0], [0.024, 2.7], [0.035, 2.72], [0.02, 2.79], [0, 2.8]], 14), '#e9e2d0')
  return [
    { geo: kain, mat: 'terpal' },
    { geo: tiang, mat: 'plastik' },
    { geo: paint(place(ball(0.075, 18, 12), [0, 1.92, 0], [0, 0, 0], [1, 1.2, 1]), '#ffb765', 2.2), mat: 'lampu' },
  ]
}

/** Papan gelap di belakang neon supaya tulisannya tidak terbaca terbalik dari sisi lain. */
export const papanNeon = (w: number, h: number): Part[] => [{ geo: paint(box(w + 0.12, h + 0.12, 0.03, 0.02, 2), '#141824'), mat: 'plastik' }]

/** Sutil, pangkalnya di titik asal supaya gampang diayun. */
export function sutil(): Part[] {
  return [
    {
      geo: merge([
        paint(limb(curve([0, 0.015, 0], [0.13, 0.15, 0.05], [0.24, 0.28, 0.1]), (t) => 0.0065 + t * 0.002, 8, 6), '#dddddd'),
        paint(place(box(0.085, 0.004, 0.075, 0.0015, 1), [-0.02, 0, 0], [0.2, -0.45, 0.75]), '#dddddd'),
      ]),
      mat: 'logam',
    },
    { geo: paint(limb(curve([0.23, 0.27, 0.097], [0.29, 0.33, 0.125], [0.325, 0.368, 0.142]), (t) => 0.012 + Math.sin(t * 3) * 0.003, 6, 8), '#b0703a'), mat: 'kayu' },
  ]
}

/** Stoples kerupuk kaca dengan tutup merah. */
export function stoples(): Part[] {
  const T = 0.34
  const kaca = lathe(
    [
      [0, 0],
      [0.118, 0],
      [0.13, 0.012],
      [0.134, 0.06],
      [0.134, T - 0.07],
      [0.122, T - 0.03],
      [0.105, T - 0.012],
      [0.105, T],
    ],
    44,
  )
  const tutup = paintBy(
    lathe(
      [
        [0.112, T - 0.014],
        [0.116, T - 0.01],
        [0.116, T + 0.022],
        [0.108, T + 0.034],
        [0.05, T + 0.042],
        [0.024, T + 0.044],
        [0.02, T + 0.056],
        [0.026, T + 0.07],
        [0.018, T + 0.082],
        [0, T + 0.084],
      ],
      40,
    ),
    (_x, _y, _z, out) => out.set('#d8261c'),
  )
  return [
    { geo: tutup, mat: 'plastik' },
    { geo: kaca, mat: 'kaca' },
  ]
}

/** Matriks acak kerupuk di dalam stoples, untuk InstancedMesh. */
export function isiStoples(pusat: readonly V3[]) {
  const rng = createRng(SEED + 140)
  const hasil: { pos: V3; rot: V3 }[] = []
  for (const [x, y, z] of pusat) {
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4 + rng.next()
      const d = rng.range(0.025, 0.07)
      hasil.push({ pos: [x + Math.cos(a) * d, y + 0.026 + i * 0.0085, z + Math.sin(a) * d], rot: [rng.range(-0.9, 0.9), rng.range(0, 6), rng.range(-0.9, 0.9)] })
    }
  }
  return hasil
}

export const kerupukSatuan = () => kerupuk(createRng(SEED + 141), 0.05)

/** Botol kecap, sambal, dan wadah sendok. */
export function bumbu(): Part[] {
  const kecap = place(lathe([[0, 0], [0.032, 0], [0.036, 0.006], [0.036, 0.12], [0.03, 0.145], [0.014, 0.17], [0.0125, 0.21], [0, 0.21]], 28), [0, 0, 0])
  paintBy(kecap, (_x, y, _z, out) => out.set(y > 0.04 && y < 0.108 ? (y > 0.062 && y < 0.09 ? '#f7d33b' : '#c3211a') : '#1d0c06'))
  const tutupKecap = paint(place(new CylinderGeometry(0.0145, 0.0155, 0.026, 18), [0, 0.218, 0]), '#2a9a48')
  const sambal = place(lathe([[0, 0], [0.034, 0], [0.038, 0.008], [0.038, 0.1], [0.031, 0.122], [0.011, 0.148], [0.005, 0.18], [0, 0.18]], 28), [0.105, 0, 0.035])
  paint(sambal, '#d8230f')
  const wadah = place(lathe([[0, 0], [0.042, 0], [0.045, 0.005], [0.052, 0.115], [0.0535, 0.118], [0.049, 0.115], [0.042, 0.012], [0, 0.01]], 28), [-0.12, 0, 0.03])
  paint(wadah, '#2f86c9')
  const alat = []
  const rng = createRng(SEED + 150)
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28
    const miring = rng.range(0.1, 0.2)
    const g = merge([limb(curve([0, 0, 0], [0, 0.07, 0.002], [0, 0.135, 0]), () => 0.0032, 6, 6), place(ball(1, 8, 6), [0, 0.158, 0], [0, 0, 0], [0.0135, 0.026, 0.0035])])
    alat.push(place(g, [-0.12 + Math.cos(a) * 0.018, 0.02, 0.03 + Math.sin(a) * 0.018], [Math.sin(a) * miring, a, -Math.cos(a) * miring]))
  }
  return [
    { geo: merge([kecap, tutupKecap, sambal, wadah]), mat: 'plastik' },
    { geo: merge(alat), mat: 'logam' },
  ]
}

/** Nampan plastik toska: warnanya sengaja beda jauh dari meja dan piring. */
export function nampan(w = 0.62, d = 0.34): Part[] {
  const alas = slab(roundedRect(w, d, 0.07), 0.004, 0)
  const bibirLuar = roundedRect(w + 0.05, d + 0.05, 0.09)
  const lubang = new Path(roundedRect(w - 0.004, d - 0.004, 0.068).getPoints(10))
  bibirLuar.holes.push(lubang)
  const bibir = slab(bibirLuar, 0.012, 0.004)
  const geo = merge([uv(alas, 1.4), uv(place(bibir, [0, 0.008, 0]), 1.4)])
  return [{ geo: paint(geo, '#197a73'), mat: 'plastik' }]
}

/** Kursi plastik bakso: dudukan persegi, empat kaki melebar, lubang di tengah. */
export function kursi(): BufferGeometry {
  const dudukan = roundedRect(0.27, 0.27, 0.045)
  const lubang = new Path()
  lubang.absarc(0, 0, 0.022, 0, Math.PI * 2, true)
  dudukan.holes.push(lubang)
  const geos: BufferGeometry[] = [place(slab(dudukan, 0.014, 0.009, 2), [0, 0.415, 0])]
  // Rok samping dengan lengkungan, diekstrusi lalu dimiringkan.
  for (let i = 0; i < 4; i++) {
    const rok = new Shape()
    rok.moveTo(-0.185, -0.42)
    rok.lineTo(-0.135, 0)
    rok.lineTo(0.135, 0)
    rok.lineTo(0.185, -0.42)
    rok.lineTo(0.14, -0.42)
    rok.bezierCurveTo(0.11, -0.19, 0.075, -0.13, 0, -0.13)
    rok.bezierCurveTo(-0.075, -0.13, -0.11, -0.19, -0.14, -0.42)
    const g = new ExtrudeGeometry(rok, { depth: 0.008, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1, curveSegments: 5 })
    g.rotateX(-0.118).translate(0, 0.425, 0.131)
    geos.push(place(g, [0, 0, 0], [0, (i * Math.PI) / 2, 0]))
  }
  return paint(uv(merge(geos), 1.5), '#ffffff')
}

/** Tabung gas melon 3 kg. */
export function gasMelon(): Part[] {
  const badan = lathe([[0, 0.03], [0.09, 0.03], [0.13, 0.06], [0.145, 0.12], [0.146, 0.2], [0.13, 0.26], [0.085, 0.3], [0.03, 0.312], [0, 0.313]], 40)
  const kaki = lathe([[0.1, 0], [0.104, 0], [0.108, 0.05], [0.1, 0.05]], 36)
  const pelindung = []
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 6.28
    pelindung.push(place(box(0.05, 0.075, 0.006, 0.003), [Math.sin(a) * 0.072, 0.335, Math.cos(a) * 0.072], [0, a, 0]))
  }
  const cincin = place(new TorusGeometry(0.074, 0.008, 8, 34), [0, 0.375, 0], [Math.PI / 2, 0, 0])
  const katup = paint(place(new CylinderGeometry(0.014, 0.018, 0.05, 14), [0, 0.335, 0]), '#caa24a')
  return [{ geo: merge([...[badan, kaki, ...pelindung, cincin].map((g) => paint(g, '#4fae3a')), katup]), mat: 'plastik' }]
}

/** Neon: huruf dari garis, masing-masing jadi tabung menyala. */
type Garis = readonly (readonly [number, number])[]
const busur = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 10): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = lerp(a0, a1, i / n) * Math.PI
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]
  })
const HURUF: Record<string, Garis[]> = {
  A: [[[0, 0], [0.3, 1], [0.6, 0]], [[0.12, 0.38], [0.48, 0.38]]],
  B: [[[0, 0], [0, 1], [0.28, 1], ...busur(0.28, 0.76, 0.24, 0.24, 0.5, -0.5), [0, 0.52]], [[0.28, 0.52], ...busur(0.28, 0.26, 0.28, 0.26, 0.5, -0.5), [0, 0]]],
  D: [[[0, 0], [0, 1], [0.2, 1], ...busur(0.2, 0.5, 0.38, 0.5, 0.5, -0.5, 16), [0, 0]]],
  E: [[[0.5, 1], [0, 1], [0, 0], [0.5, 0]], [[0, 0.52], [0.42, 0.52]]],
  G: [[...busur(0.32, 0.5, 0.32, 0.5, 0.25, 2, 20), [0.64, 0.46], [0.36, 0.46]]],
  H: [[[0, 0], [0, 1]], [[0.55, 0], [0.55, 1]], [[0, 0.52], [0.55, 0.52]]],
  I: [[[0.05, 0], [0.05, 1]]],
  J: [[[0.45, 1], [0.45, 0.25], ...busur(0.23, 0.25, 0.22, 0.25, 0, -1)]],
  K: [[[0, 0], [0, 1]], [[0.52, 1], [0, 0.45], [0.55, 0]]],
  M: [[[0, 0], [0, 1], [0.35, 0.4], [0.7, 1], [0.7, 0]]],
  L: [[[0, 1], [0, 0], [0.48, 0]]],
  N: [[[0, 0], [0, 1], [0.58, 0], [0.58, 1]]],
  O: [busur(0.32, 0.5, 0.32, 0.5, 0, 2, 26)],
  P: [[[0, 0], [0, 1], [0.28, 1], ...busur(0.28, 0.74, 0.27, 0.26, 0.5, -0.5), [0, 0.48]]],
  R: [[[0, 0], [0, 1], [0.28, 1], ...busur(0.28, 0.75, 0.27, 0.25, 0.5, -0.5), [0, 0.5]], [[0.26, 0.5], [0.56, 0]]],
  S: [[...busur(0.27, 0.75, 0.25, 0.25, 0.2, 1.5), ...busur(0.27, 0.25, 0.27, 0.25, 0.5, -0.85)]],
  T: [[[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]],
  U: [[[0, 1], [0, 0.3], ...busur(0.29, 0.3, 0.29, 0.3, 1, 2), [0.58, 1]]],
  W: [[[0, 1], [0.2, 0], [0.42, 0.72], [0.64, 0], [0.84, 1]]],
  '1': [[[0.05, 0.8], [0.25, 1], [0.25, 0]]],
  '2': [[...busur(0.26, 0.73, 0.26, 0.27, 0.95, -0.2), [0, 0], [0.55, 0]]],
  '4': [[[0.42, 0], [0.42, 1], [0, 0.32], [0.58, 0.32]]],
}

export function neonTeks(teks: string, tinggi: number, color: string, gain = 1.9, tebal = 0.022): BufferGeometry {
  const geos: BufferGeometry[] = []
  let x = 0
  for (const ch of teks) {
    if (ch === ' ') {
      x += 0.45
      continue
    }
    const garis = HURUF[ch]
    if (!garis) throw new Error(`Huruf neon "${ch}" belum ada`)
    let lebar = 0
    for (const g of garis) {
      for (const [px] of g) lebar = Math.max(lebar, px)
      // Titik dirapatkan supaya sudutnya tetap tajam walau lewat CatmullRom.
      const pts: V3[] = []
      for (let i = 0; i < g.length - 1; i++) {
        const [ax, ay] = g[i]!
        const [bx, by] = g[i + 1]!
        const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 0.09))
        for (let k = 0; k < n; k++) pts.push([(x + lerp(ax, bx, k / n)) * tinggi, lerp(ay, by, k / n) * tinggi, 0])
      }
      const [ex, ey] = g[g.length - 1]!
      pts.push([(x + ex) * tinggi, ey * tinggi, 0])
      geos.push(tube(pts, tebal, pts.length * 2, 6))
    }
    x += lebar + 0.24
  }
  const total = (x - 0.24) * tinggi
  return paint(place(merge(geos), [-total / 2, 0, 0]), color, gain)
}

export const neonKotak = (w: number, h: number, color: string, gain = 1.6, tebal = 0.018) =>
  paint(tube(roundedRect(w, h, Math.min(w, h) * 0.18).getPoints(8).slice(0, -1).map((p) => [p.x, p.y, 0] as V3), tebal, 110, 6, true), color, gain)

