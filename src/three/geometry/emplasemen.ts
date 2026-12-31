import { BoxGeometry, type BufferGeometry, CylinderGeometry, PlaneGeometry, SphereGeometry, TorusGeometry } from 'three'
import { SEED } from '../../config'
import { SAUNG } from '../../game/peta'
import { createRng } from '../../lib/rng'
import { bidangPapan, bidangPoster, bidangTulisan } from '../textures/poster'
import { ball, box, merge, paint, paintBy, place, satukan, tube, uv, type Part, type V3 } from './helpers'
import { motor, RODA_MOTOR } from './tambahan'

/** Lampu di ujung jalan stasiun: [x, y, z, terang]. Cahayanya dicat ke benda di sekitarnya. */
const LAMPU: [number, number, number, number][] = [
  [12.5, 2.3, -4.8, 7],
  [14.95, 2.5, -3.9, 7],
  [14.95, 2.2, -0.6, 6],
  [18.1, 2.3, -4.6, 7],
  [18.1, 5.6, -4.9, 4],
  [23.5, 2.2, -3.6, 6],
]

const KREM = '#efe2c8'
const HIJAU = '#2f6f63'
const GENTENG = '#b5402b'
const BESI = '#2a2f3a'

/**
 * Ujung jalan di cabang stasiun, pengganti gang. `sisi` 1 untuk kanan, -1 untuk kiri, ukurannya ditulis buat sisi kanan.
 * Bangunan loket, pintu tiket tempat orang keluar masuk, ruang tunggu dengan menara jam, parkiran motor, lalu jembatan penyeberangan.
 */
export function emplasemen(sisi: 1 | -1): Part[] {
  const kanan = sisi > 0
  const { x0, x1, z0, z1, setapak, belakang } = SAUNG
  const rng = createRng(SEED + 280 + sisi)
  const cat: BufferGeometry[] = []
  const benda: BufferGeometry[] = []
  const nyala: BufferGeometry[] = []
  const kertas: BufferGeometry[] = []
  const taruh = (g: BufferGeometry, [x, y, z]: V3, [a, b, c]: V3 = [0, 0, 0], skala: number | V3 = 1) => place(g, [sisi * x, y, z], [a, sisi * b, sisi * c], skala)
  const balok = (a: V3, b: V3, warna: string, ke = cat, gain = 1) => {
    const n = (i: 0 | 1 | 2) => Math.min(9, Math.ceil((b[i] - a[i]) / 0.7))
    ke.push(paint(uv(taruh(new BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2], n(0), n(1), n(2)), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]), 1.6), warna, gain))
  }
  const tiang = (x: number, z: number, y0: number, y1: number, r = 0.06, warna = KREM, ke = benda) => ke.push(paint(taruh(new CylinderGeometry(r, r * 1.1, y1 - y0, 12), [x, (y0 + y1) / 2, z]), warna))
  const garis = (titik: V3[], r: number, warna: string, ruas = 10) => benda.push(paint(tube(titik.map(([x, y, z]): V3 => [sisi * x, y, z]), r, ruas, 6), warna))
  const keJalan = [0, Math.PI, 0] as const

  /** Atap pelana genteng, bubungannya sejajar jalan. */
  const genteng = (ax: number, bx: number, az: number, bz: number, y: number, naik: number) => {
    const d = (bz - az) / 2
    const miring = Math.atan2(naik, d)
    const L = Math.hypot(naik, d) + 0.1
    for (const s of [-1, 1]) {
      const g = new PlaneGeometry(bx - ax, L, Math.ceil((bx - ax) / 0.13), 7).rotateX(-Math.PI / 2)
      const p = g.getAttribute('position')
      // Gelombang gentengnya, dan undakan tiap barisnya.
      for (let i = 0; i < p.count; i++) p.setY(i, Math.abs(Math.sin((p.getX(i) / 0.26) * Math.PI)) * 0.045)
      g.computeVertexNormals()
      const jalur = (z: number) => 0.78 + 0.22 * Math.abs(Math.sin((z / L) * Math.PI * 7))
      paintBy(uv(g, 4, 2), (x, _y, z, out) => out.set(GENTENG).multiplyScalar(jalur(z) * (0.9 + 0.1 * Math.sin(x * 23))))
      cat.push(taruh(g, [(ax + bx) / 2, y + naik / 2 + 0.02, (az + bz) / 2 + (s * d) / 2], [s * miring, 0, 0]))
    }
    garis([[ax, y + naik + 0.05, (az + bz) / 2], [bx, y + naik + 0.05, (az + bz) / 2]], 0.07, '#8a2d1e', 2)
    // Tutup segitiga di kanan kirinya, berundak tipis supaya cukup dari balok.
    for (const x of [ax + 0.22, bx - 0.3]) for (let k = 0; k < 6; k++) balok([x, y + (naik * k) / 6, az + 0.25 + (d * k) / 6], [x + 0.08, y + (naik * (k + 1)) / 6 - 0.02, bz - 0.25 - (d * k) / 6], KREM, cat, 0.9)
  }
  /** Jendela lengkung khas stasiun lama. */
  const jendela = (x: number, y0: number, y1: number, lebar: number, z: number, terang = 0.85) => {
    const r = lebar / 2
    balok([x - r - 0.08, y0 - 0.08, z - 0.05], [x + r + 0.08, y1, z], '#fff8ea', benda)
    benda.push(paint(taruh(new CylinderGeometry(r + 0.08, r + 0.08, 0.05, 22, 1, false, 0, Math.PI), [x, y1, z - 0.025], [Math.PI / 2, Math.PI / 2, 0]), '#fff8ea'))
    balok([x - r, y0, z - 0.065], [x + r, y1, z - 0.045], '#ffbf73', nyala, terang)
    nyala.push(paint(taruh(new CylinderGeometry(r, r, 0.02, 22, 1, false, 0, Math.PI), [x, y1, z - 0.055], [Math.PI / 2, Math.PI / 2, 0]), '#ffbf73', terang))
    for (const dx of [-r / 3, r / 3]) balok([x + dx - 0.012, y0, z - 0.085], [x + dx + 0.012, y1 + r * 0.9, z - 0.06], HIJAU, benda)
    balok([x - r, y1 - 0.02, z - 0.085], [x + r, y1 + 0.02, z - 0.06], HIJAU, benda)
  }
  const lampu = (x: number, y: number, z: number) => {
    benda.push(paint(taruh(new CylinderGeometry(0.02, 0.15, 0.13, 14), [x, y + 0.12, z]), HIJAU))
    nyala.push(paint(taruh(ball(0.07, 10, 8), [x, y + 0.03, z]), '#ffe0b0', 3))
  }

  // Trotoar sampai jauh, sambungan aspal, dan jalur kuning buat tunanetra.
  const tanah = new PlaneGeometry(38, 9.6, 38, 10).rotateX(-Math.PI / 2)
  paintBy(uv(tanah, 12, 3), (x, _y, z, out) => out.set('#8d929e').multiplyScalar(0.62 + 0.16 * Math.sin(x * 1.7 + z * 2.3) * Math.sin(x * 0.6 - z)))
  cat.push(taruh(tanah, [x0 + 19 - 0.1, 0.012, 1.4]))
  balok([30, -0.03, -8.6], [52, 0.004, 1], '#3a3f4c')
  for (let x = x0; x < 30; x += 1.1) balok([x, 0, z0 + 0.52], [x + 1.04, 0.1, z0 + 0.66], '#c4c8d0')
  for (let x = x0 + 0.1; x < 20; x += 0.36) balok([x, 0.013, z0 - 0.32], [x + 0.33, 0.028, z0 - 0.06], '#ffc21f', cat, 0.85)

  // Bangunan pertama: loket tiket di kanan, minimarket di kiri.
  const T = 2.75
  balok([x0 + 0.02, 0, z0], [x1, T, z1], KREM)
  balok([x0, 0, z0 - 0.04], [x1 + 0.03, 0.72, z1 + 0.03], kanan ? HIJAU : '#1d4fa8')
  balok([x0, 0.72, z0 - 0.06], [x1 + 0.05, 0.79, z1 + 0.05], '#fff8ea')
  balok([x0, T - 0.16, z0 - 0.07], [x1 + 0.06, T, z1 + 0.06], '#fff8ea')
  genteng(x0 - 0.15, x1 + 0.3, z0 - 0.55, z1 + 0.35, T, 1.25)
  // Menutup celah antara tembok dan gentengnya.
  balok([x0 + 0.02, T, z0 + 0.02], [x1, T + 0.36, z0 + 0.14], KREM)
  kertas.push(taruh(bidangPapan(kanan ? 4 : 5, 1.9), [(x0 + x1) / 2, 2.27, z0 - 0.075], keJalan))
  for (const x of [x0 + 0.35, x1 - 0.3]) lampu(x, 2.3, z0 - 0.28)
  if (kanan) {
    // Tiga loket dengan kaca, lubang bicara, dan meja kecil.
    for (const x of [x0 + 0.62, (x0 + x1) / 2, x1 - 0.55]) {
      balok([x - 0.36, 0.98, z0 - 0.05], [x + 0.36, 1.86, z0], '#fff8ea', benda)
      balok([x - 0.3, 1.04, z0 - 0.07], [x + 0.3, 1.8, z0 - 0.045], '#ffd9a0', nyala, 0.8)
      balok([x - 0.38, 0.93, z0 - 0.24], [x + 0.38, 0.99, z0], '#8a5434', benda)
      benda.push(paint(taruh(new TorusGeometry(0.075, 0.013, 6, 18), [x, 1.42, z0 - 0.08]), BESI))
      // Petugasnya, cuma siluet di balik kaca.
      benda.push(paint(taruh(ball(0.1, 12, 9), [x, 1.42, z0 - 0.062], [0, 0, 0], [1, 1.1, 0.12]), '#7a4a34'), paint(taruh(ball(0.17, 12, 9), [x, 1.16, z0 - 0.062], [0, 0, 0], [1, 0.75, 0.1]), '#22304f'))
    }
    for (const x of [x0 + 1.05, x1 - 1.02]) for (const d of [0, 0.62]) tiang(x, z0 - 0.42 - d, 0, 0.85, 0.025, '#c4c8d0')
    for (const x of [x0 + 1.05, x1 - 1.02]) garis([[x, 0.8, z0 - 0.42], [x, 0.72, z0 - 0.73], [x, 0.8, z0 - 1.04]], 0.014, '#c3211a', 6)
  } else {
    // Etalase minimarket dengan rak yang penuh.
    balok([x0 + 0.3, 0.32, z0 - 0.05], [x1 - 1.15, 1.86, z0], BESI, benda)
    balok([x0 + 0.36, 0.38, z0 - 0.065], [x1 - 1.21, 1.8, z0 - 0.045], '#eaf4ff', nyala, 0.75)
    for (let r = 0; r < 4; r++) {
      balok([x0 + 0.36, 0.42 + r * 0.35, z0 - 0.1], [x1 - 1.21, 0.445 + r * 0.35, z0 - 0.06], '#c4c8d0', benda)
      for (let k = 0; k < 11; k++) balok([x0 + 0.4 + k * 0.126, 0.445 + r * 0.35, z0 - 0.095], [x0 + 0.5 + k * 0.126, 0.445 + r * 0.35 + rng.range(0.13, 0.24), z0 - 0.066], rng.pick(['#e2382b', '#ffd23d', '#2f7fe0', '#4fae3a', '#ff8a1f', '#f4f6f8']), benda, 1.5)
    }
    balok([x1 - 1.0, 0.05, z0 - 0.05], [x1 - 0.2, 1.95, z0], BESI, benda)
    for (const s of [0, 1]) balok([x1 - 0.95 + s * 0.37, 0.1, z0 - 0.065], [x1 - 0.63 + s * 0.37, 1.9, z0 - 0.045], '#d6ecff', nyala, 0.8)
    // Kursi besi dan tempat sampah di depannya.
    for (const x of [x0 + 0.62, x0 + 1.3]) balok([x - 0.27, 0.4, z0 - 0.5], [x + 0.27, 0.45, z0 - 0.18], '#c4c8d0', benda)
    for (const x of [x0 + 0.42, x0 + 1.5]) tiang(x, z0 - 0.34, 0, 0.4, 0.025, BESI)
  }

  // Pintu tiket. Orang lewat di antara mesin tiketnya, lalu berbelok ke belakang loket.
  const TENGAH = (x1 + setapak) / 2
  for (const x of [x1 + 0.14, setapak - 0.14]) {
    balok([x - 0.13, 0, z0 - 0.1], [x + 0.13, 2.9, z0 + 0.16], KREM)
    balok([x - 0.17, 0, z0 - 0.14], [x + 0.17, 0.6, z0 + 0.2], HIJAU)
  }
  balok([x1 - 0.05, 2.5, z0 - 0.12], [setapak + 0.05, 3.2, z0 + 0.18], HIJAU)
  balok([x1 - 0.12, 3.2, z0 - 0.2], [setapak + 0.12, 3.29, z0 + 0.26], '#fff8ea')
  kertas.push(taruh(bidangTulisan(kanan ? 6 : 7, 1.2), [TENGAH, 2.85, z0 - 0.13], keJalan))
  // Kanopi lorongnya, dan lantai ubinnya.
  balok([x1, 2.84, z0 + 0.16], [setapak, 2.92, belakang], '#d8d2c2', cat, 0.6)
  for (let i = 0; i < 4; i++) for (let k = 0; k < 13; k++) balok([x1 + 0.02 + i * 0.47, 0.012, z0 + k * 0.5], [x1 + 0.47 + i * 0.47, 0.03, z0 + 0.48 + k * 0.5], (i + k) % 2 ? '#e6dcc4' : '#a9604a', cat, 0.75)
  for (const x of [x1 + 0.36, setapak - 0.36]) {
    benda.push(paint(taruh(box(0.2, 0.98, 1.1, 0.05, 2), [x, 0.5, z0 + 0.95]), '#c4c8d0'), paint(taruh(box(0.215, 0.07, 1.12, 0.02, 1), [x, 0.95, z0 + 0.95]), BESI))
    balok([x - 0.06, 1.0, z0 + 0.5], [x + 0.06, 1.012, z0 + 0.72], '#5dffa0', nyala, 1.6)
    balok([x - 0.05, 0.7, z0 + 0.385], [x + 0.05, 0.8, z0 + 0.4], '#5dffa0', nyala, 1.8)
    // Palang kacanya terbuka ke samping.
    balok([x - 0.012, 0.35, z0 + 1.5], [x + 0.012, 0.9, z0 + 1.9], '#ff5a4a', benda, 1.1)
  }
  for (const z of [z0 + 1.6, -0.7]) balok([TENGAH - 0.55, 2.79, z - 0.05], [TENGAH + 0.55, 2.84, z + 0.05], '#eaf4ff', nyala, 1.8)
  // Dinding ujung lorong dengan poster, dan pagar di kanan kiri belakangnya.
  balok([x0, 0, belakang], [20.2, 3, belakang + 0.14], KREM, cat, 0.8)
  balok([x0, 0, belakang - 0.03], [20.2, 0.9, belakang], HIJAU, cat, 0.8)
  for (const [i, x] of [x1 + 0.52, setapak - 0.52].entries()) {
    balok([x - 0.42, 0.98, belakang - 0.07], [x + 0.42, 2.22, belakang - 0.03], '#3a2114', benda)
    kertas.push(taruh(bidangPoster(kanan ? [2, 1][i]! : [4, 6][i]!, 1.12), [x, 1.6, belakang - 0.08], keJalan))
  }

  // Ruang tunggu dengan bangku, dan menara jam di tengahnya.
  const [a, b] = [setapak + 0.02, 20.3]
  balok([a, 0, z0 + 1.2], [b, T + 0.2, 0.8], KREM)
  balok([a, 0, z0 - 0.02], [b, 0.12, z0 + 1.2], '#c9bfa8')
  balok([a, 0.12, z0 + 1.16], [b, 0.85, z0 + 1.2], HIJAU)
  for (const x of [a + 0.12, a + 1.45, b - 1.35, b - 0.14]) {
    tiang(x, z0 + 0.12, 0.12, T + 0.05, 0.075)
    for (const s of [-1, 1]) garis([[x, T - 0.5, z0 + 0.12], [x + s * 0.14, T - 0.18, z0 + 0.12], [x + s * 0.42, T - 0.04, z0 + 0.12]], 0.02, HIJAU, 7)
  }
  balok([a, T - 0.04, z0 + 0.04], [b, T + 0.16, z0 + 0.2], HIJAU)
  genteng(a - 0.02, b + 0.4, z0 - 0.45, 1.1, T + 0.14, 1.5)
  balok([a, T + 0.16, z0 + 0.06], [b, T + 0.4, z0 + 0.18], KREM)
  for (const x of [a + 0.75, b - 0.75]) jendela(x, 1.05, 1.75, 0.72, z0 + 1.2, 0.8)
  kertas.push(taruh(bidangTulisan(8, 1.1), [(a + b) / 2, 1.95, z0 + 1.14], keJalan))
  for (const x of [a + 0.75, (a + b) / 2, b - 0.75]) {
    for (let k = 0; k < 3; k++) balok([x - 0.5, 0.52, z0 + 0.62 + k * 0.12], [x + 0.5, 0.55, z0 + 0.72 + k * 0.12], '#a9673a', benda)
    for (let k = 0; k < 2; k++) balok([x - 0.5, 0.72 + k * 0.14, z0 + 1.02], [x + 0.5, 0.82 + k * 0.14, z0 + 1.05], '#a9673a', benda)
    for (const d of [-0.42, 0.42]) balok([x + d - 0.02, 0.12, z0 + 0.64], [x + d + 0.02, 0.52, z0 + 1.02], BESI, benda)
    lampu(x, 2.35, z0 + 0.6)
  }
  // Koper penumpang.
  for (const [x, w] of [[a + 1.45, '#d8453a'], [b - 1.5, '#2f7fe0']] as const) {
    benda.push(paint(taruh(box(0.3, 0.46, 0.18, 0.04, 2), [x, 0.4, z0 + 0.5], [0, 0.4, 0]), w))
    garis([[x - 0.07, 0.62, z0 + 0.5], [x - 0.07, 0.86, z0 + 0.5], [x + 0.07, 0.86, z0 + 0.5], [x + 0.07, 0.62, z0 + 0.5]], 0.01, '#c4c8d0', 8)
  }
  // Menara jamnya.
  const M = (a + b) / 2
  balok([M - 0.75, T + 0.1, z0 - 0.02], [M + 0.75, 6.4, z0 + 1.4], KREM, cat, 1.1)
  for (const y of [T + 1.1, 6.3]) balok([M - 0.84, y, z0 - 0.11], [M + 0.84, y + 0.15, z0 + 1.49], '#fff8ea')
  benda.push(paint(taruh(new CylinderGeometry(0.56, 0.56, 0.07, 30), [M, 5.35, z0 - 0.04], [Math.PI / 2, 0, 0]), BESI))
  nyala.push(paint(taruh(new CylinderGeometry(0.48, 0.48, 0.08, 30), [M, 5.35, z0 - 0.05], [Math.PI / 2, 0, 0]), '#fff3d6', 1.05))
  for (let k = 0; k < 12; k++) benda.push(paint(taruh(new BoxGeometry(0.025, 0.08, 0.02), [M + Math.sin(k * 0.5236) * 0.4, 5.35 + Math.cos(k * 0.5236) * 0.4, z0 - 0.095], [0, 0, -k * 0.5236]), BESI))
  benda.push(paint(taruh(new BoxGeometry(0.04, 0.36, 0.02), [M, 5.51, z0 - 0.1]), BESI), paint(taruh(new BoxGeometry(0.24, 0.045, 0.02), [M - 0.1, 5.35, z0 - 0.1]), BESI))
  const pucuk = new CylinderGeometry(0.05, 1.32, 1.15, 4, 3)
  paintBy(uv(pucuk, 3), (_x, y, _z, out) => out.set(GENTENG).multiplyScalar(0.8 + 0.2 * Math.abs(Math.sin(y * 12))))
  cat.push(taruh(pucuk, [M, 7.0, z0 + 0.69], [0, Math.PI / 4, 0]))

  // Parkiran motor beratap seng.
  for (const x of [21, 23.6, 26.2]) for (const z of [z0 + 0.25, -1.5]) tiang(x, z, 0, z > -2 ? 2.35 : 2.65, 0.045, HIJAU)
  const seng = new PlaneGeometry(5.9, 2.9, 46, 1).rotateX(-Math.PI / 2)
  const ps = seng.getAttribute('position')
  for (let i = 0; i < ps.count; i++) ps.setY(i, (i % 2) * 0.05)
  seng.computeVertexNormals()
  cat.push(taruh(paint(uv(seng, 5, 2), '#3f7f9a', 0.9), [23.6, 2.56, -2.6], [0.12, 0, 0]))
  balok([20.4, 0, -1.2], [27, 3.1, -1.06], '#c9c1ae', cat, 0.8)
  kertas.push(taruh(bidangTulisan(9, 1.15), [23.6, 2.02, -1.22], keJalan))
  for (const x of [22.3, 24.9]) lampu(x, 2.3, -2.9)
  const warnaMotor = kanan ? ['#d8261c', '#2f7fe0'] : ['#ffc21f', '#3a3f4a']
  const parkir = [21.6, 22.35, 23.1, 24.1, 24.85, 25.6].flatMap((x, i) => {
    const { badan, roda } = motor(warnaMotor[i % 2], false)
    return satukan([{ parts: badan }, ...RODA_MOTOR.map((pos) => ({ parts: roda, pos }))]).map((q) => ({ ...q, geo: taruh(q.geo.clone(), [x, 0, z0 + 1.35], [0, Math.PI + 0.2, 0]) }))
  })

  // Jembatan penyeberangan, menutup ujung jalan.
  const J = 28.4
  for (const z of [z0 + 0.6, -10.4]) for (const x of [J - 0.7, J + 0.7]) tiang(x, z, 0, 4.3, 0.12, HIJAU)
  balok([J - 0.95, 4.3, -11.4], [J + 0.95, 4.5, z0 + 1.6], '#7f8794')
  for (const x of [J - 0.93, J + 0.93]) {
    for (let z = -11.3; z < z0 + 1.6; z += 0.42) balok([x - 0.02, 4.5, z], [x + 0.02, 5.5, z + 0.04], HIJAU, benda)
    balok([x - 0.035, 5.5, -11.4], [x + 0.035, 5.57, z0 + 1.6], '#ffc21f', benda)
    for (const z of [-9, -6.5]) tiang(x, z, 5.5, 6.5, 0.03, HIJAU)
  }
  balok([J - 1.15, 6.5, -11.4], [J + 1.15, 6.58, z0 + 1.6], '#3f7f9a')
  for (const z of [-9.5, -7, -4.6]) balok([J - 0.5, 6.44, z], [J + 0.5, 6.5, z + 0.1], '#eaf4ff', nyala, 1.6)
  kertas.push(taruh(bidangPapan(kanan ? 4 : 5, 3.4), [J - 1.0, 5.0, -6.6], [0, -Math.PI / 2, 0]))
  for (let k = 0; k < 13; k++) balok([J - 0.9, k * 0.34, z0 + 1.6 + (12 - k) * 0.3], [J + 0.9, k * 0.34 + 0.08, z0 + 1.92 + (12 - k) * 0.3], '#7f8794')

  // Pohon peneduh dan semak sampai ke ujung.
  const daun = (x: number, y: number, z: number, r: number) => {
    const g = new SphereGeometry(r, 10, 8)
    const p = g.getAttribute('position')
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (0.8 + 0.18 * Math.sin(p.getX(i) * 8 + p.getZ(i) * 7)))
    paintBy(g, (gx, gy, gz, out) => out.set('#2f7a3b').multiplyScalar(0.45 + 0.45 * (gy / r + 0.6) + Math.sin(gx * 13 + gz * 11) * 0.12))
    cat.push(taruh(g, [x, y, z]))
  }
  for (const [x, z, t] of [[20.6, -0.4, 3.3], [27.4, -1.9, 3.6], [31.4, -3.6, 3.4], [35, -3.4, 3.8], [39.5, -3.6, 3.5]] as const) {
    tiang(x, z, 0, t, 0.11, '#5a3a22')
    for (const [dx, dy, dz, r] of [[0, 0.45, 0, 1.05], [-0.7, 0.1, 0.2, 0.75], [0.65, 0.15, -0.25, 0.8]] as const) daun(x + dx, t + dy, z + dz, r)
  }
  for (const [x, z, r] of [[x1 + 0.02, z0 - 0.3, 0.2], [setapak + 0.3, z0 - 0.28, 0.24], [b + 0.35, z0 + 0.1, 0.4], [30.4, -3.9, 0.7], [33, -4, 0.8], [37, -4, 0.9]] as const) daun(x, r * 0.6, z, r)

  const terangi = (g: BufferGeometry) => {
    const p = g.getAttribute('position')
    const w = g.getAttribute('color')
    for (let i = 0; i < p.count; i++) {
      let k = 0
      for (const [x, y, z, kuat] of LAMPU) k += kuat * Math.exp(-((Math.abs(p.getX(i)) - x) ** 2 + (p.getY(i) - y + 0.3) ** 2 + (p.getZ(i) - z) ** 2) / 3.2)
      w.setXYZ(i, w.getX(i) * (1 + k), w.getY(i) * (1 + k * 0.76), w.getZ(i) * (1 + k * 0.48))
    }
    return g
  }
  return [
    { geo: terangi(merge(cat)), mat: 'plester' },
    { geo: terangi(merge([...benda, ...parkir.filter((q) => q.mat !== 'nyala').map((q) => q.geo)])), mat: 'plastik' },
    { geo: merge(nyala), mat: 'nyala' },
    { geo: terangi(merge(kertas)), mat: 'poster' },
  ]
}
