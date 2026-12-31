import { BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, PlaneGeometry, SphereGeometry } from 'three'
import { SEED } from '../../config'
import { SAUNG } from '../../game/peta'
import { createRng } from '../../lib/rng'
import { bidangPapan, bidangTulisan } from '../textures/poster'
import { ball, merge, paint, paintBy, place, satukan, tube, uv, type Part, type V3 } from './helpers'
import { kelapa, motor, RODA_MOTOR } from './tambahan'

/** Lampu di ujung jalan pantai: [x, y, z, terang]. Cahayanya dicat ke benda di sekitarnya. */
const LAMPU: [number, number, number, number][] = [
  [12.5, 2.2, -4.75, 8],
  [14.95, 2.5, -4.3, 7],
  [15, 1.5, -0.6, 5],
  [18, 2.2, -4.9, 7],
  [22.5, 2.3, -4.9, 6],
]

const JERAMI = '#c79a55'
const KAYU = '#9a6238'
const BAMBU = '#d9b36a'

/**
 * Ujung jalan di cabang pantai, pengganti gang. `sisi` 1 untuk kanan, -1 untuk kiri, ukurannya ditulis buat sisi kanan.
 * Jalannya terus menyusuri pantai. Di sisi darat ada saung beratap jerami, jalan setapak ke penginapan, lalu saung lain dan kebun kelapa.
 */
export function pesisir(sisi: 1 | -1): Part[] {
  const kanan = sisi > 0
  const { x0, x1, z0, z1, setapak, belakang } = SAUNG
  const rng = createRng(SEED + 260 + sisi)
  const cat: BufferGeometry[] = []
  const benda: BufferGeometry[] = []
  const nyala: BufferGeometry[] = []
  const kertas: BufferGeometry[] = []
  const daun: BufferGeometry[] = []
  const taruh = (g: BufferGeometry, [x, y, z]: V3, [a, b, c]: V3 = [0, 0, 0], skala: number | V3 = 1) => place(g, [sisi * x, y, z], [a, sisi * b, sisi * c], skala)
  const balok = (a: V3, b: V3, warna: string, ke = cat, gain = 1) => {
    const n = (i: 0 | 1 | 2) => Math.min(8, Math.ceil((b[i] - a[i]) / 0.8))
    ke.push(paint(uv(taruh(new BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2], n(0), n(1), n(2)), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]), 1.4), warna, gain))
  }
  const tiang = (x: number, z: number, y0: number, y1: number, r = 0.06, warna = KAYU) => benda.push(paint(taruh(new CylinderGeometry(r, r * 1.1, y1 - y0, 9), [x, (y0 + y1) / 2, z]), warna))
  const garis = (titik: V3[], r: number, warna: string, ruas = 10) => benda.push(paint(tube(titik.map(([x, y, z]): V3 => [sisi * x, y, z]), r, ruas, 6), warna))

  /** Atap jerami limasan: berlapis-lapis, pinggirnya menjuntai tidak rata. */
  const jerami = (ax: number, bx: number, az: number, bz: number, y: number, naik: number) => {
    const [cx, cz] = [(ax + bx) / 2, (az + bz) / 2]
    const [w, d] = [bx - ax, bz - az]
    const LAPIS = 4
    for (let l = 0; l < LAPIS; l++) {
      const [t0, t1] = [l / LAPIS, (l + 1.25) / LAPIS]
      // Bubungannya memanjang searah sisi yang lebih panjang.
      const ukuran = (t: number) => [Math.max(0.12, w / 2 - (Math.min(w, d) / 2) * t), Math.max(0.06, d / 2 - (Math.min(w, d) / 2) * t)] as const
      const [[wa, da], [wb, db]] = [ukuran(t0), ukuran(Math.min(1, t1))]
      const N = 13
      const pos: number[] = []
      const warna: number[] = []
      const sudut: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
      for (let s = 0; s < 4; s++) {
        const [p, q] = [sudut[s]!, sudut[(s + 1) % 4]!]
        for (let i = 0; i < N; i++) {
          const titik = (u: number, atas: boolean): [number, number, number] => {
            const [ex, ez] = atas ? [wb, db] : [wa, da]
            return [sisi * (cx + (p[0] + (q[0] - p[0]) * u) * ex), y + naik * (atas ? Math.min(1, t1) : t0) + (atas ? 0 : 0.05), cz + (p[1] + (q[1] - p[1]) * u) * ez]
          }
          const [a, b, c, e] = [titik(i / N, false), titik((i + 1) / N, false), titik((i + 1) / N, true), titik(i / N, true)]
          const turun = rng.range(0.03, 0.17)
          a[1] -= turun
          b[1] -= turun
          pos.push(...a, ...b, ...c, ...a, ...c, ...e)
          const g = rng.range(0.7, 1.05) * (0.8 + l * 0.07)
          for (let k = 0; k < 6; k++) {
            const h = g * (k < 2 || k === 3 ? 0.72 : 1)
            warna.push(0.56 * h, 0.32 * h, 0.09 * h)
          }
        }
      }
      const g = new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
      g.setAttribute('color', new BufferAttribute(new Float32Array(warna), 3))
      g.setAttribute('uv', new BufferAttribute(new Float32Array(pos.flatMap((v, i) => (i % 3 === 2 ? [] : [v]))), 2))
      g.computeVertexNormals()
      daun.push(g)
    }
    if (w > d) garis([[cx - (w - d) / 2 - 0.1, y + naik + 0.03, cz], [cx + (w - d) / 2 + 0.1, y + naik + 0.03, cz]], 0.09, JERAMI, 4)
    else garis([[cx, y + naik + 0.03, cz - (d - w) / 2 - 0.1], [cx, y + naik + 0.03, cz + (d - w) / 2 + 0.1]], 0.09, JERAMI, 4)
  }
  /** Dinding papan kayu tegak. */
  const papanKayu = (a: V3, b: V3, warna: string) => {
    const memanjang = b[0] - a[0] > b[2] - a[2]
    const L = memanjang ? b[0] - a[0] : b[2] - a[2]
    const n = Math.round(L / 0.24)
    for (let i = 0; i < n; i++) {
      const [p, q] = [(L * i) / n + 0.008, (L * (i + 1)) / n - 0.008]
      balok(memanjang ? [a[0] + p, a[1], a[2]] : [a[0], a[1], a[2] + p], memanjang ? [a[0] + q, b[1], b[2]] : [b[0], b[1], a[2] + q], warna, cat, rng.range(0.78, 1.12))
    }
  }
  const lampion = (x: number, y: number, z: number, warna = '#ffb765') => {
    nyala.push(paint(taruh(new SphereGeometry(0.12, 12, 9), [x, y, z], [0, 0, 0], [1, 1.2, 1]), warna, 1.7))
    benda.push(paint(taruh(new CylinderGeometry(0.004, 0.004, 0.4, 4), [x, y + 0.33, z]), '#20242e'))
  }
  const keJalan = [0, Math.PI, 0] as const
  const selancar = (x: number, z: number, h: number, warna: string, garisnya: string, miring = 0.1, putar = 0) => {
    const g = new SphereGeometry(1, 16, 20)
    paintBy(g, (gx, gy, _z, out) => out.set(Math.abs(gx) < 0.13 || Math.abs(gy - 0.35) < 0.07 ? garisnya : warna))
    benda.push(taruh(g, [x, h / 2, z], [miring, putar, 0], [0.24, h / 2, 0.035]))
  }

  // Tanah berpasir di sisi darat, sampai jauh ke ujung, dan sambungan aspalnya.
  const tanah = new PlaneGeometry(38, 9.6, 38, 10).rotateX(-Math.PI / 2)
  paintBy(uv(tanah, 12, 3), (x, _y, z, out) => out.set('#c9ac78').multiplyScalar(0.62 + 0.2 * Math.sin(x * 1.7 + z * 2.3) * Math.sin(x * 0.6 - z)))
  cat.push(taruh(tanah, [x0 + 19 - 0.1, 0.012, 1.4]))
  balok([30, -0.03, -8], [52, 0.004, 1], '#3a3f4c')
  // Tembok rendah di pinggir pantai diteruskan.
  balok([32, 0, -8.3], [52, 0.34, -8], '#cfd3da')
  for (let x = x0; x < 30; x += 1.1) balok([x, 0, z0 + 0.52], [x + 1.04, 0.09, z0 + 0.66], '#b9ad98')

  // Saung pertama, menutupi jalan setapak di belakangnya.
  const Y = 0.24
  balok([x0 + 0.05, 0, z0], [x1, Y, z1], '#7a4a26')
  for (let k = 0; k < 9; k++) balok([x0 + 0.05, Y, z0 + 0.02 + k * 0.31], [x1, Y + 0.03, z0 + 0.31 + k * 0.31], KAYU, cat, k % 2 ? 0.9 : 1.08)
  papanKayu([x0 + 0.05, Y, z1 - 0.08], [x1, 2.5, z1], kanan ? '#5fa7a0' : '#e0a95c')
  papanKayu([x0 + 0.05, Y, z0 + 1.3], [x0 + 0.13, 2.5, z1 - 0.08], kanan ? '#5fa7a0' : '#e0a95c')
  papanKayu([x1 - 0.08, Y, z0 + 0.2], [x1, 2.5, z1 - 0.08], kanan ? '#4f8f94' : '#c98a45')
  for (const x of [x0 + 0.14, x1 - 0.1]) tiang(x, z0 + 0.12, 0, 2.55, 0.075)
  balok([x0, 2.44, z0 + 0.04], [x1 + 0.02, 2.58, z0 + 0.18], '#7a4a26')
  jerami(x0 - 0.12, x1 + 0.4, z0 - 0.75, z1 + 0.35, 2.5, 1.45)
  balok([x0 + 0.42, 1.93, z0 - 0.02], [x1 - 0.42, 2.5, z0 + 0.03], '#7a4a26', benda)
  kertas.push(taruh(bidangPapan(kanan ? 2 : 3, 2.08), [(x0 + x1) / 2, 2.21, z0 - 0.03], keJalan))
  for (const x of [x0 + 0.5, x1 - 0.45]) lampion(x, 1.72, z0 - 0.25)
  if (kanan) {
    // Sewa papan selancar: meja kecil, rak papan, dan papan yang berjajar di depan.
    balok([x0 + 0.4, Y, z0 + 0.75], [x0 + 1.5, 1.05, z0 + 1.15], '#f2c230', benda)
    balok([x0 + 0.34, 1.05, z0 + 0.7], [x0 + 1.56, 1.1, z0 + 1.2], '#fff1d6', benda)
    for (const [i, [w, g]] of ([['#ff5a4a', '#fff6df'], ['#ffd23d', '#2f7fe0'], ['#35b5a8', '#fff6df'], ['#fff6df', '#e2382b']] as const).entries()) selancar(x0 + 1.75 + i * 0.36, z1 - 0.32, 1.9, w, g, -0.08)
    for (const [i, [w, g]] of ([['#2f7fe0', '#ffd23d'], ['#ff8a1f', '#fff6df']] as const).entries()) selancar(x1 - 0.42 + i * 0.02, z0 - 0.2 - i * 0.12, 1.85, w, g, 0.12, 0.35)
    for (const [i, w] of ['#ff5a4a', '#ffd23d', '#35b5a8'].entries()) benda.push(paint(taruh(new CylinderGeometry(0.2, 0.2, 0.07, 18, 1), [x0 + 0.16, 1.05 + i * 0.44, z0 + 1.75 + (i % 2) * 0.3], [0, 0, Math.PI / 2]), w))
  } else {
    // Kelapa muda: meja saji dengan tumpukan kelapa, papan harga, dan kursi bambu.
    balok([x0 + 0.4, Y, z0 + 0.5], [x1 - 0.5, 1.0, z0 + 1.0], '#2f8f7a', benda)
    balok([x0 + 0.34, 1.0, z0 + 0.45], [x1 - 0.44, 1.05, z0 + 1.05], '#fff1d6', benda)
    const kelapaMuda = (x: number, y: number, z: number) => {
      benda.push(paint(taruh(ball(0.13, 11, 8), [x, y, z], [0, rng.next() * 3, 0], [1, 1.12, 1]), rng.pick(['#5f9a3a', '#78ad45', '#4f8a34'])))
    }
    for (const [n, y] of [[5, 1.18], [4, 1.37], [3, 1.56]] as const) for (let i = 0; i < n; i++) kelapaMuda(x0 + 0.68 + (5 - n) * 0.125 + i * 0.25, y, z0 + 0.75)
    for (let i = 0; i < 9; i++) kelapaMuda(x0 + 0.5 + (i % 5) * 0.27 + (i > 4 ? 0.13 : 0), i > 4 ? 0.34 : 0.13, z0 - 0.28)
    // Kelapa yang siap minum, dengan sedotan.
    for (const x of [x1 - 1.05, x1 - 0.72]) {
      kelapaMuda(x, 1.17, z0 + 0.72)
      benda.push(paint(taruh(new CylinderGeometry(0.075, 0.09, 0.04, 12), [x, 1.3, z0 + 0.72]), '#fff6df'), paint(taruh(new CylinderGeometry(0.008, 0.008, 0.22, 6), [x + 0.02, 1.4, z0 + 0.72], [0.2, 0, -0.15]), '#e2382b'))
    }
  }

  // Gapura bambu di mulut jalan setapak, dan papan titian ke dalam.
  for (const x of [x1 + 0.12, setapak - 0.12]) {
    for (const d of [-0.07, 0.07]) tiang(x + d, z0 - 0.3, 0, 2.85, 0.045, BAMBU)
    benda.push(paint(taruh(new CylinderGeometry(0.13, 0.13, 0.06, 10), [x, 1.0, z0 - 0.3]), '#7a4a26'))
    // Obor di kanan kiri gapura.
    benda.push(paint(taruh(new ConeGeometry(0.09, 0.2, 9, 1, true), [x, 2.95, z0 - 0.3], [Math.PI, 0, 0]), '#3a2114'))
    nyala.push(paint(taruh(new ConeGeometry(0.07, 0.24, 8), [x, 3.12, z0 - 0.3]), '#ff9a3c', 3))
  }
  garis([[x1 - 0.05, 2.62, z0 - 0.3], [(x1 + setapak) / 2, 2.82, z0 - 0.3], [setapak + 0.05, 2.62, z0 - 0.3]], 0.045, BAMBU)
  balok([x1 + 0.27, 2.0, z0 - 0.34], [setapak - 0.27, 2.52, z0 - 0.29], '#7a4a26', benda)
  kertas.push(taruh(bidangTulisan(4, 1.0), [(x1 + setapak) / 2, 2.26, z0 - 0.35], keJalan))
  for (let k = 0; k < 13; k++) balok([x1 + 0.3 + rng.range(-0.05, 0.05), 0.02, z0 - 0.1 + k * 0.42], [setapak - 0.3 + rng.range(-0.05, 0.05), 0.06, z0 + 0.2 + k * 0.42], '#b98a5a', cat, rng.range(0.8, 1.1))
  // Ujung setapak: pagar bambu, semak, dan lampu taman.
  for (let k = 0; k < 40; k++) tiang(x0 + k * 0.128, belakang, 0, 1.95 + (k % 3) * 0.06, 0.055, k % 2 ? BAMBU : '#b98f4e')
  tiang(15, belakang - 0.4, 0, 1.4, 0.035, '#2a2f3a')
  nyala.push(paint(taruh(ball(0.12, 12, 9), [15, 1.5, belakang - 0.4]), '#ffd9a0', 2))

  // Saung kedua: penginapan kecil dengan teras.
  const [a, b] = [setapak + 0.1, 20.2]
  balok([a, 0, z0], [b, 0.3, 0.6], '#7a4a26')
  papanKayu([a, 0.3, -2.7], [b, 2.55, -2.6], kanan ? '#e8d2a0' : '#8fc4c4')
  papanKayu([a, 0.3, z0 + 0.1], [a + 0.08, 2.55, 0.6], kanan ? '#d9bd84' : '#74aeb0')
  for (const x of [a + 0.08, (a + b) / 2, b - 0.08]) tiang(x, z0 + 0.1, 0.3, 2.6, 0.075)
  jerami(a - 0.35, b + 0.4, z0 - 0.6, 1, 2.55, 1.75)
  for (const [i, x] of [a + 0.95, a + 3.1].entries()) {
    balok([x - 0.48, 0.3, -2.74], [x + 0.48, 2.25, -2.69], '#fff4dc', benda)
    balok([x - 0.38, 0.3, -2.76], [x + 0.38, 2.15, -2.72], i ? '#2f6b8a' : '#ffb765', i ? benda : nyala, i ? 1 : 0.7)
  }
  balok([a + 1.6, 1.05, -2.76], [a + 2.4, 1.95, -2.7], '#ffb765', nyala, 0.75)
  for (const x of [a + 1.6, a + 2, a + 2.36]) balok([x, 1.05, -2.79], [x + 0.04, 1.95, -2.74], '#fff4dc', benda)
  for (let k = 0; k < 12; k++) if (k < 5 || k > 6) tiang(a + 0.3 + k * 0.33, z0 + 0.1, 0.3, 0.95, 0.022, BAMBU)
  garis([[a + 0.1, 0.96, z0 + 0.1], [a + 1.75, 0.96, z0 + 0.1]], 0.035, BAMBU, 3)
  garis([[a + 2.5, 0.96, z0 + 0.1], [b - 0.1, 0.96, z0 + 0.1]], 0.035, BAMBU, 3)
  kertas.push(taruh(bidangTulisan(5, 1.15), [(a + b) / 2, 1.98, z0 + 0.02], keJalan))
  for (const x of [a + 0.35, b - 0.35]) lampion(x, 1.85, z0 + 0.05, '#ff8a5a')
  // Tempat tidur gantung di antara dua kelapa.
  const kain = new PlaneGeometry(0.62, 1.9, 4, 14).rotateX(-Math.PI / 2).rotateY(Math.PI / 2)
  const kp = kain.getAttribute('position')
  for (let i = 0; i < kp.count; i++) kp.setY(i, (kp.getX(i) / 0.95) ** 2 * 0.42 + (kp.getZ(i) / 0.31) ** 2 * 0.08)
  kain.computeVertexNormals()
  daun.push(paintBy(uv(taruh(kain, [22.5, 0.62, -3.1]), 1), (x, _y, _z, out) => out.set(Math.sin(x * 16) > 0 ? '#e8543a' : '#fff1d6')))
  garis([[21.1, 1.5, -3.1], [21.6, 1.05, -3.1]], 0.012, '#e8e8e8', 2)
  garis([[23.4, 1.05, -3.1], [23.9, 1.5, -3.1]], 0.012, '#e8e8e8', 2)

  // Pohon kelapa di sisi darat, makin jauh makin rapat supaya ujung jalannya menghilang di balik kebun.
  const pohon = [[21, -3.1, 5.2, 0.4], [24, -3.1, 4.8, -0.5], [15.1, 2, 5.4, 0.5], [18.6, 1.6, 6, -0.7], [27, -4, 5.6, 0.7], [29.5, -2.4, 5, -0.6], [33, -3.8, 5.8, 0.5], [38, -3.2, 5.2, -0.4]].map(([x, z, t, m], i) => kelapa(sisi * x!, z!, t!, sisi * m!, 340 + i + (kanan ? 0 : 20)))
  for (const p of pohon) {
    benda.push(p.kayu, p.buah)
    daun.push(p.daun)
  }
  const semak = (x: number, z: number, r: number) => {
    const g = new SphereGeometry(r, 9, 7)
    const p = g.getAttribute('position')
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (0.8 + 0.2 * Math.sin(p.getX(i) * 9 + p.getZ(i) * 7)))
    paintBy(g, (gx, gy, gz, out) => out.set('#2f7a3b').multiplyScalar(0.5 + 0.45 * (gy / r + 0.6) + Math.sin(gx * 13 + gz * 11) * 0.12))
    cat.push(taruh(g, [x, r * 0.55, z]))
  }
  for (const [x, z, r] of [[21.7, -1.2, 0.8], [23, -0.6, 1], [24.8, -1.6, 0.9], [26.2, -2.6, 1], [28.2, -3, 1.2], [31, -3.4, 1.3], [35, -3.4, 1.5], [40, -3.6, 1.6], [13.6, 2.2, 0.5], [12, 2.1, 0.6]] as const) semak(x, z, r)
  // Bunga di kaki saung.
  for (const [x, z] of [[x1 + 0.05, z0 - 0.62], [setapak + 0.35, z0 - 0.35], [18, z0 - 0.3], [b + 0.3, z0 + 0.1]] as const) {
    semak(x, z, 0.24)
    for (let k = 0; k < 5; k++) benda.push(paint(taruh(ball(0.045, 7, 5), [x + Math.cos(k * 1.3) * 0.16, 0.27 + (k % 2) * 0.06, z + Math.sin(k * 1.3) * 0.16]), k % 2 ? '#ff5a7a' : '#ffd23d'))
  }

  // Di sisi pasir: payung, kursi santai, dan papan arah.
  const payung = (x: number, z: number, w: string) => {
    tiang(x, z, -0.1, 2.05, 0.03, '#fff6df')
    const g = new ConeGeometry(1.05, 0.42, 10, 1, true)
    paintBy(g, (gx, _y, gz, out) => out.set(Math.floor(((Math.atan2(gz, gx) + Math.PI) / (Math.PI * 2)) * 10 + 0.001) % 2 ? w : '#fff6df'))
    daun.push(uv(taruh(g, [x, 2.05, z]), 1))
    for (const d of [-0.62, 0.62]) {
      balok([x + d - 0.27, 0.2, z - 0.95], [x + d + 0.27, 0.27, z + 0.35], '#fff6df', benda)
      benda.push(paint(taruh(new BoxGeometry(0.54, 0.07, 0.72), [x + d, 0.45, z + 0.58], [-0.65, 0, 0]), w))
      for (const [p, q] of [[-0.22, -0.85], [0.22, -0.85], [-0.22, 0.3], [0.22, 0.3]] as const) tiang(x + d + p, z + q, -0.1, 0.2, 0.02, '#fff6df')
    }
  }
  payung(14.6, -10.6, kanan ? '#e8543a' : '#2f7fe0')
  payung(18.4, -11, kanan ? '#2f8f7a' : '#ff8a1f')
  payung(23, -10.7, '#ffd23d')
  // Sepeda motor tamu penginapan, diparkir rapi di depan teras.
  const { badan, roda } = motor(kanan ? '#2f7fe0' : '#d9a51c', false)
  const parkir = [18.9, 19.7].flatMap((x) => satukan([{ parts: badan }, ...RODA_MOTOR.map((pos) => ({ parts: roda, pos }))]).map((q) => ({ ...q, geo: taruh(q.geo.clone(), [x, 0, z0 - 0.95], [0, 0.25, 0]) })))

  // Untaian bohlam dari saung ke saung.
  const untai = (p: V3, q: V3, n: number) => {
    const di = (t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - Math.sin(t * Math.PI) * 0.35, p[2] + (q[2] - p[2]) * t]
    garis([0, 0.25, 0.5, 0.75, 1].map(di), 0.008, '#15171d', 12)
    for (let i = 1; i < n; i++) {
      const [x, y, z] = di(i / n)
      nyala.push(paint(taruh(ball(0.045, 7, 5), [x, y - 0.05, z]), ['#ffb765', '#ff6a8f', '#6fd0ff'][i % 3]!, 2.4))
    }
  }
  untai([x1 + 0.3, 2.75, z0 - 0.7], [b + 0.2, 2.9, z0 - 0.65], 14)
  untai([b + 0.2, 2.9, z0 - 0.65], [27, 3.6, -4], 14)

  const terangi = (g: BufferGeometry) => {
    const p = g.getAttribute('position')
    const w = g.getAttribute('color')
    for (let i = 0; i < p.count; i++) {
      let k = 0
      for (const [x, y, z, kuat] of LAMPU) k += kuat * Math.exp(-((Math.abs(p.getX(i)) - x) ** 2 + (p.getY(i) - y + 0.3) ** 2 + (p.getZ(i) - z) ** 2) / 3.2)
      w.setXYZ(i, w.getX(i) * (1 + k), w.getY(i) * (1 + k * 0.72), w.getZ(i) * (1 + k * 0.42))
    }
    return g
  }
  return [
    { geo: terangi(merge(cat)), mat: 'plester' },
    { geo: terangi(merge([...benda, ...parkir.filter((q) => q.mat !== 'nyala').map((q) => q.geo)])), mat: 'plastik' },
    { geo: terangi(merge(daun)), mat: 'terpal' },
    { geo: merge(nyala), mat: 'nyala' },
    { geo: terangi(merge(kertas)), mat: 'poster' },
  ]
}
