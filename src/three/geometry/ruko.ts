import { BoxGeometry, CylinderGeometry, PlaneGeometry, SphereGeometry, TorusGeometry, type BufferGeometry as Geo } from 'three'
import { MENU, SEED, type LokasiId, type MenuId } from '../../config'
import { DAPUR, DINDING_DAPUR, KULKAS, MEJA_MAKAN, PALEM_RUKO, POS_TENDA, RUKO, STASIUN } from '../../game/peta'
import { createRng } from '../../lib/rng'
import { bidangTeks } from '../textures/papanTeks'
import { bidangPoster, bidangTulisan } from '../textures/poster'
import { ball, box, lathe, merge, paint, paintBy, place, tube, uv, type Part, type V3 } from './helpers'
import { neonKotak, neonTeks } from './warung'

/** Ruko dua lantai: tembok samping tertutup, etalase kaca di kedua sayapnya, dan perabot kayu yang lebih bagus. */

const infoMenu = (id: MenuId) => MENU.find((m) => m.id === id)!

const KREM = '#f6e6c6'
const KAYU = '#9a6238'
const BESI = '#23262f'

/** Balok dari sudut ke sudut. `rapat`: dipecah supaya cahaya yang dicat di temboknya halus. */
const balok = (a: V3, b: V3, warna: string, gain = 1, rapat = 0) => {
  const n = (i: 0 | 1 | 2) => (rapat ? Math.min(24, Math.ceil((b[i] - a[i]) / rapat)) : 1)
  const [w, h, d] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  return paint(uv(place(new BoxGeometry(w, h, d, n(0), n(1), n(2)), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]), Math.max(w, d) / 1.6, Math.max(h, Math.min(w, d)) / 1.6), warna, gain)
}

const TITIK_LAMPU_DINDING = [-2.6, 0.3, 3.2]

/** Lampu dinding dicat langsung ke temboknya: terang di dekat lampu, meredup ke bawah. */
const sorotDinding = (g: Geo) => {
  const p = g.getAttribute('position')
  const w = g.getAttribute('color')
  for (let i = 0; i < p.count; i++) {
    let k = 0
    for (const z of TITIK_LAMPU_DINDING) k += 1.5 * Math.exp(-((p.getZ(i) - z) ** 2) / 0.7 - (p.getY(i) - 2.2) ** 2 / 1.1)
    w.setXYZ(i, w.getX(i) * (1.1 + k), w.getY(i) * (1.1 + k * 0.8), w.getZ(i) * (1.1 + k * 0.5))
  }
  return g
}

export function bangunanRuko([papanNama, lis]: string[], lokasi: LokasiId): { dalam: Part[]; belakang: Part[]; muka: Part[]; loket: Part[] } {
  const { x: X, zJalan: Z0, zBelakang: Z1, plafon: H } = RUKO
  const rng = createRng(SEED + 640)
  const menu = STASIUN.map((s) => ({ x: s.x, ...infoMenu(s.menu) })).filter((m) => !m.lokasi || m.lokasi === lokasi)
  const samping: Geo[] = []
  const plester: Geo[] = []
  const kayu: Geo[] = []
  const benda: Geo[] = []
  const lampu: Geo[] = []
  const teks: Geo[] = []
  const poster: Geo[] = []

  for (const s of [-1, 1]) {
    /** Balok yang menempel di tembok samping, menonjol dari `n0` sampai `n1` ke dalam ruangan. */
    const tempel = (n0: number, n1: number, y0: number, y1: number, z0: number, z1: number, warna: string, gain = 1, rapat = 0) => balok([s > 0 ? X - n1 : -X + n0, y0, z0], [s > 0 ? X - n0 : -X + n1, y1, z1], warna, gain, rapat)
    samping.push(tempel(-0.18, 0, 0, H + 0.1, Z0 - 0.1, Z1 + 0.1, KREM, 1, 0.42))
    // Panel kayu setinggi pinggang, dengan lis dan papan kaki.
    samping.push(tempel(0, 0.03, 0.1, 1.02, Z0, Z1, KAYU, 0.85, 0.5), tempel(0, 0.055, 1.02, 1.09, Z0, Z1, lis!), tempel(0, 0.045, 0, 0.1, Z0, Z1, '#4a2a18'))
    for (let z = Z0 + 0.3; z < Z1; z += 0.62) samping.push(tempel(0.03, 0.045, 0.16, 0.96, z, z + 0.035, '#6b4226'))
    // Lampu dinding.
    for (const z of TITIK_LAMPU_DINDING) {
      benda.push(tempel(0, 0.05, 2.02, 2.3, z - 0.05, z + 0.05, BESI))
      lampu.push(paint(place(new CylinderGeometry(0.075, 0.055, 0.2, 12), [s * (X - 0.12), 2.2, z]), '#ffcf94', 2.4))
    }
    // Bingkai bergambar di antara lampu.
    const gambar = s > 0 ? [[-1.15, 1]] : [[1.75, 4], [-3.55, 5]]
    for (const [z, i] of gambar as [number, number][]) {
      benda.push(tempel(0, 0.035, 1.28, 2.46, z - 0.42, z + 0.42, '#3a2114'))
      poster.push(place(bidangPoster(i, 1.06), [s * (X - 0.04), 1.87, z], [0, (-s * Math.PI) / 2, 0]))
    }
  }
  // Tembok kanan: papan menu dan wastafel dengan cermin.
  benda.push(balok([X - 0.05, 1.22, 1.0], [X, 2.72, 2.5], '#3a2114'))
  menu.forEach((m, i) => teks.push(place(bidangTeks(m.nama, 1.3, 0.146), [X - 0.056, 2.62 - i * 0.162, 1.75], [0, -Math.PI / 2, 0])))
  benda.push(balok([X - 0.42, 0.74, 2.75], [X, 0.86, 3.45], '#f4f6f8'), balok([X - 0.3, 0.1, 3.0], [X - 0.08, 0.74, 3.2], '#dfe3ea'))
  benda.push(paint(place(new CylinderGeometry(0.15, 0.13, 0.02, 20), [X - 0.22, 0.862, 3.1]), '#9fb3c4'), paint(tube([[X - 0.04, 0.86, 3.1], [X - 0.04, 1.06, 3.1], [X - 0.16, 1.07, 3.1], [X - 0.17, 1.0, 3.1]], 0.014, 14, 7), '#c4c8d0'))
  benda.push(balok([X - 0.03, 1.22, 2.77], [X, 2.0, 3.43], KAYU), balok([X - 0.036, 1.27, 2.82], [X, 1.95, 3.38], '#b9d3e2'))
  // Tembok kiri: neon merah muda di atas sofanya.
  const neon = merge([neonTeks('MAKAN', 0.3, '#ff2f7d', 3, 0.02), neonTeks('ENAK', 0.3, '#ffb400', 3, 0.02).translate(0, -0.42, 0)])
  benda.push(balok([-X, 1.42, -1.62], [-X + 0.035, 2.4, -0.34], '#141826'))
  lampu.push(place(neon, [-X + 0.07, 1.95, -0.98], [0, Math.PI / 2, 0]))

  // Plafon dengan balok kayu dan garis lampu tersembunyi.
  plester.push(balok([-X, H, Z0], [X, H + 0.12, Z1], '#f1e4cc'))
  for (const x of [-7.2, -5, -1.65, 1.85, 5, 7.2]) kayu.push(balok([x - 0.09, H - 0.16, Z0], [x + 0.09, H, Z1], '#b0784a'))
  for (const z of [-2.7, 0.6, 3.4]) kayu.push(balok([-X, H - 0.12, z - 0.07], [X, H, z + 0.07], '#b0784a'))
  for (const [a, b] of [[-4.85, -1.8], [-1.5, 1.7], [2, 4.85]] as const) for (const z of [-2.45, 0.35]) lampu.push(balok([a, H - 0.03, z - 0.02], [b, H - 0.005, z + 0.02], '#ffc98a', 1.5))

  // Tiang beton dengan alas berpanel.
  for (const p of POS_TENDA) {
    plester.push(balok([p.x - 0.14, 0, p.z - 0.14], [p.x + 0.14, H, p.z + 0.14], '#f3e8d2'), balok([p.x - 0.18, 0, p.z - 0.18], [p.x + 0.18, 1, p.z + 0.18], lis!), balok([p.x - 0.195, 1, p.z - 0.195], [p.x + 0.195, 1.06, p.z + 0.195], '#f3e8d2'))
  }
  // Teras dengan satu undakan rendah.
  plester.push(balok([-X - 0.1, 0, Z0 - 0.72], [X + 0.1, 0.018, Z0 - 0.62], '#d9c49c'))

  // Palem di balik etalase.
  for (const p of PALEM_RUKO) {
    plester.push(paint(place(lathe([[0, 0], [0.17, 0], [0.22, 0.36], [0.2, 0.37], [0.18, 0.32], [0, 0.32]], 20), [p.x, 0.02, p.z]), '#efe9dc'))
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4
      const [L, naik] = [rng.range(0.42, 0.66), rng.range(0.75, 1.25)]
      const ujung: V3 = [p.x + Math.cos(a) * L, 0.35 + naik * 0.86, p.z + Math.sin(a) * L]
      benda.push(paint(tube([[p.x, 0.34, p.z], [p.x + Math.cos(a) * L * 0.35, 0.35 + naik * 0.7, p.z + Math.sin(a) * L * 0.35], ujung], 0.009, 8, 4), '#3f7a34'))
      const daun = new SphereGeometry(1, 9, 5)
      benda.push(paint(place(daun, [p.x + Math.cos(a) * L * 0.8, 0.35 + naik * 0.92, p.z + Math.sin(a) * L * 0.8], [0, -a, -0.5], [0.26, 0.012, 0.085]), i % 2 ? '#3f8a3c' : '#5aa84a'))
    }
  }

  // Tembok belakang dapur: keramik putih, penyedot asap, dan rak.
  const [bPlester, bBenda, bLampu]: Geo[][] = [[], [], []]
  bPlester.push(balok([-X, 0, Z1], [X, H + 0.1, Z1 + 0.12], KREM, 1.05, 0.8))
  for (let r = 0; r < 9; r++) for (let k = 0; k < 27; k++) bPlester.push(balok([-4.86 + k * 0.36 + (r % 2 ? 0.18 : 0), 0.95 + r * 0.19, Z1 - 0.02], [-4.52 + k * 0.36 + (r % 2 ? 0.18 : 0), 1.125 + r * 0.19, Z1], '#eef1ee', rng.range(0.92, 1.08)))
  bPlester.push(balok([-4.9, 2.67, Z1 - 0.05], [5.1, 2.75, Z1], lis!))
  bBenda.push(balok([-4.7, 2.08, Z1 - 0.75], [0.02, 2.24, Z1], '#b9c0c9'), balok([-4.5, 2.24, Z1 - 0.55], [-0.2, 2.52, Z1], '#a4acb6'), balok([-2.95, 2.52, Z1 - 0.4], [-2.5, H, Z1], '#b9c0c9'))
  bLampu.push(balok([-4.4, 2.065, Z1 - 0.5], [-0.3, 2.08, Z1 - 0.42], '#ffe0b0', 2))
  for (const y of [1.55, 2.05]) {
    bBenda.push(balok([0.2, y, Z1 - 0.26], [4.7, y + 0.035, Z1], KAYU))
    for (let k = 0; k < 13; k++) {
      const x = 0.42 + k * 0.34
      const jenis = (k + (y > 2 ? 1 : 0)) % 3
      if (jenis === 0) for (let t = 0; t < 4; t++) bBenda.push(paint(place(new CylinderGeometry(0.1, 0.08, 0.022, 14), [x, y + 0.05 + t * 0.026, Z1 - 0.13]), t % 2 ? '#3b8f5a' : '#fbf6ea'))
      else if (jenis === 1) bBenda.push(paint(place(new CylinderGeometry(0.06, 0.06, 0.18, 12), [x, y + 0.125, Z1 - 0.13]), rng.pick(['#d9563a', '#e8b53a', '#7fb356'])), paint(place(new CylinderGeometry(0.064, 0.064, 0.03, 12), [x, y + 0.23, Z1 - 0.13]), '#4a2a18'))
      else bBenda.push(paint(place(new CylinderGeometry(0.028, 0.045, 0.24, 10), [x, y + 0.155, Z1 - 0.13]), rng.pick(['#2f6b5c', '#8a3208', '#c3211a'])))
    }
  }

  // Dinding depan dapur. Di tengahnya loket selebar konter, tempat makanannya diambil.
  const [lPlester, lBenda, lLampu, lPoster]: Geo[][] = [[], [], [], []]
  const { z0: D0, z1: D1, x: DX } = DINDING_DAPUR
  const ATAS = TINGGI_LOKET
  for (const s of [-1, 1]) {
    const papan = (a: number, b: number, y0: number, y1: number, z0: number, z1: number, warna: string, ke = lPlester) => ke.push(balok([s > 0 ? a : -b, y0, z0], [s > 0 ? b : -a, y1, z1], warna, 1, ke === lPlester ? 0.45 : 0))
    papan(DX, X, 0, H, D0, D1, KREM)
    papan(DX, X, 0.1, 1.02, D0 - 0.03, D0, KAYU, lBenda)
    papan(DX, X, 1.02, 1.09, D0 - 0.055, D0, lis!, lBenda)
    papan(DX, X, 0, 0.1, D0 - 0.045, D0, '#4a2a18', lBenda)
    papan(DX - 0.03, DX + 0.08, DAPUR.tinggi, ATAS, D0 - 0.04, D1 + 0.03, '#6b4226', lBenda)
  }
  lPlester.push(balok([-DX, ATAS, D0], [DX, H, D1], KREM, 1, 0.45))
  // Kusen kayu, dan tiang tipis di antara loketnya.
  lBenda.push(balok([-DX - 0.08, ATAS - 0.02, D0 - 0.05], [DX + 0.08, ATAS + 0.07, D1 + 0.03], '#6b4226'))
  for (const x of [-2.1, 1.17]) lBenda.push(balok([x - 0.035, DAPUR.tinggi, D0], [x + 0.035, ATAS, D1], '#6b4226'))
  // Kanopi kain pendek dan neon di atas loket.
  for (let k = 0; k < 24; k++) lBenda.push(paint(place(new BoxGeometry((DX * 2 + 0.2) / 24, 0.02, 0.3), [-DX - 0.1 + ((k + 0.5) * (DX * 2 + 0.2)) / 24, 2.5, D0 - 0.13], [-0.5, 0, 0]), k % 2 ? '#fff1d6' : papanNama!))
  lBenda.push(balok([-1.75, 2.72, D0 - 0.05], [1.75, 3.3, D0], '#141826'))
  const ambil = neonTeks('AMBIL DI SINI', 0.3, '#ffb400', 3, 0.02)
  lLampu.push(place(ambil, [0, 2.86, D0 - 0.08], [0, Math.PI, 0]), place(neonKotak(3.3, 0.48, '#ff2f6d', 2.6, 0.016), [0, 3.01, D0 - 0.07], [0, Math.PI, 0]))
  // Lampu kecil di bawah kusen, menerangi piring di loket.
  lLampu.push(balok([-DX + 0.1, ATAS - 0.035, D0 + 0.03], [DX - 0.1, ATAS - 0.02, D0 + 0.08], '#ffd9a0', 1.8))
  // Pintu ayun dapur dengan jendela bulat, di kanan. Di kiri papan pengingat dan gambar.
  lBenda.push(balok([5.98, 0, D0 - 0.06], [7.02, 2.2, D0], '#6b4226'), balok([6.06, 0.02, D0 - 0.08], [6.94, 2.12, D0 - 0.02], '#2f6b5c'), balok([6.16, 0.1, D0 - 0.09], [6.84, 0.42, D0 - 0.07], '#b9c0c9'))
  lBenda.push(paint(place(new CylinderGeometry(0.21, 0.21, 0.03, 26), [6.5, 1.58, D0 - 0.08], [Math.PI / 2, 0, 0]), '#b9c0c9'), balok([6.12, 0.9, D0 - 0.12], [6.17, 1.25, D0 - 0.08], '#b9c0c9'))
  lLampu.push(paint(place(new CylinderGeometry(0.17, 0.17, 0.035, 26), [6.5, 1.58, D0 - 0.082], [Math.PI / 2, 0, 0]), '#ffd9a0', 0.9))
  lPoster.push(place(bidangTulisan(10, 1.0), [6.5, 2.52, D0 - 0.02], [0, Math.PI, 0]), place(bidangTulisan(11, 0.76), [7.45, 1.62, D0 - 0.02], [0, Math.PI, 0]))
  for (const [x, i] of [[-5.75, 1], [-6.95, 5]] as const) {
    lBenda.push(balok([x - 0.42, 1.28, D0 - 0.035], [x + 0.42, 2.46, D0], '#3a2114'))
    lPoster.push(place(bidangPoster(i, 1.06), [x, 1.87, D0 - 0.04], [0, Math.PI, 0]))
  }

  // Muka bangunan: etalase kaca di sayap kiri dan kanan, papan nama, lalu lantai dua dengan balkon.
  const [mPlester, mBenda, mKaca, mNyala]: Geo[][] = [[], [], [], []]
  for (const s of [-1, 1]) {
    const kiriKanan = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a])
    const papan = (a: number, b: number, y0: number, y1: number, d0: number, d1: number, warna: string, ke = mPlester) => {
      const [p, q] = kiriKanan(a, b)
      ke.push(balok([p, y0, Z0 + d0], [q, y1, Z0 + d1], warna))
    }
    papan(5.1, X, 0, 0.66, -0.09, 0.09, papanNama!)
    papan(5.08, X, 0.66, 0.74, -0.13, 0.13, '#f3e8d2')
    papan(5.1, X, 2.72, H + 0.1, -0.09, 0.09, KREM)
    for (const x of [5.1, 6.0, 6.92, X - 0.08]) papan(x, x + 0.07, 0.74, 2.72, -0.05, 0.05, BESI, mBenda)
    for (const y of [0.74, 2.1, 2.66]) papan(5.1, X, y, y + 0.06, -0.05, 0.05, BESI, mBenda)
    mKaca.push(place(new PlaneGeometry(X - 5.1, 1.98), [(s * (5.1 + X)) / 2, 1.73, Z0]))
    // Kanopi kain bergaris di atas etalase.
    for (let k = 0; k < 9; k++) {
      const lebar = (X - 5.0) / 9
      const x = s * (5.0 + lebar * (k + 0.5))
      const w = k % 2 ? '#fff1d6' : papanNama!
      mPlester.push(paint(place(new BoxGeometry(lebar, 0.03, 0.95), [x, 2.94, Z0 - 0.5], [0.42, 0, 0]), w), paint(place(new BoxGeometry(lebar, 0.17, 0.02), [x, 2.67, Z0 - 0.94]), w))
    }
  }
  // Papan nama menyatu dengan balok muka.
  mPlester.push(balok([-X - 0.14, 3.42, Z0 - 0.16], [X + 0.14, 4.42, Z0 + 0.1], papanNama!), balok([-X - 0.2, 4.42, Z0 - 0.62], [X + 0.2, 4.56, Z0 + 0.4], lis!), balok([-X - 0.17, 3.36, Z0 - 0.2], [X + 0.17, 3.44, Z0 + 0.1], '#f3e8d2'))
  const tulisan = merge([neonTeks('WARUNG RUSH', 0.56, '#ffb400', 3.2, 0.03), neonKotak(6.7, 0.84, '#ff2f6d', 2.6, 0.02).translate(0, 0.28, 0)])
  mNyala.push(place(tulisan, [0, 3.64, Z0 - 0.2], [0, Math.PI, 0]))
  for (const s of [-1, 1]) for (const x of [4.3, 5.5, 6.7]) mNyala.push(paint(place(ball(0.075, 10, 8), [s * x, 3.92, Z0 - 0.24]), '#ffd9a0', 2.6))

  // Lantai dua.
  const Z2 = Z0 + 0.42
  mPlester.push(balok([-X - 0.1, 4.5, Z2], [X + 0.1, 7.5, Z2 + 3], '#f6d08c', 1.9), balok([-X - 0.3, 7.42, Z2 - 0.35], [X + 0.3, 7.62, Z2 + 3.1], lis!), balok([-X - 0.2, 7.62, Z2 - 0.2], [X + 0.2, 7.95, Z2], '#f3e8d2'))
  for (const x of [-X + 0.05, -5.05, -1.72, 1.72, 5.05, X - 0.05]) mPlester.push(balok([x - 0.15, 4.5, Z2 - 0.09], [x + 0.15, 7.42, Z2], '#fff4dc'))
  for (const [i, x] of [-6.45, -3.4, 0, 3.4, 6.45].entries()) {
    const lebar = i % 4 ? 1.02 : 0.72
    // Jendela lengkung dengan daun kayu di kiri kanannya.
    mPlester.push(balok([x - lebar / 2 - 0.09, 4.95, Z2 - 0.06], [x + lebar / 2 + 0.09, 6.55, Z2], '#fff4dc'))
    mPlester.push(paint(place(new CylinderGeometry(lebar / 2 + 0.09, lebar / 2 + 0.09, 0.06, 24, 1, false, 0, Math.PI), [x, 6.55, Z2 - 0.03], [Math.PI / 2, Math.PI / 2, 0]), '#fff4dc'))
    const terang = i === 1 ? 0.35 : 0.85
    mNyala.push(balok([x - lebar / 2, 5.02, Z2 - 0.075], [x + lebar / 2, 6.55, Z2 - 0.055], '#ffb765', terang), paint(place(new CylinderGeometry(lebar / 2, lebar / 2, 0.02, 24, 1, false, 0, Math.PI), [x, 6.55, Z2 - 0.065], [Math.PI / 2, Math.PI / 2, 0]), '#ffb765', terang))
    mBenda.push(balok([x - 0.025, 5.02, Z2 - 0.095], [x + 0.025, 6.55 + lebar / 2, Z2 - 0.07], '#fff4dc'), balok([x - lebar / 2, 5.86, Z2 - 0.095], [x + lebar / 2, 5.91, Z2 - 0.07], '#fff4dc'))
    for (const s of [-1, 1]) {
      const a = x + s * (lebar / 2 + 0.31)
      mBenda.push(balok([a - 0.2, 5.0, Z2 - 0.07], [a + 0.2, 6.52, Z2 - 0.01], '#2f6b5c'))
      for (let k = 0; k < 9; k++) mBenda.push(balok([a - 0.16, 5.08 + k * 0.158, Z2 - 0.085], [a + 0.16, 5.16 + k * 0.158, Z2 - 0.06], '#3f8a76'))
    }
  }
  // Pagar balkon, pot bunga, dan toren air di atap.
  for (let x = -X; x <= X; x += 0.21) mBenda.push(balok([x - 0.011, 4.56, Z0 - 0.55], [x + 0.011, 5.12, Z0 - 0.53], BESI))
  mBenda.push(balok([-X - 0.1, 5.12, Z0 - 0.57], [X + 0.1, 5.17, Z0 - 0.51], KAYU))
  for (const x of [-7.1, -5.2, -4.1, -1.9, -0.8, 1, 2.1, 4.4, 5.3, 7]) {
    mBenda.push(paint(place(new CylinderGeometry(0.15, 0.11, 0.24, 10), [x, 4.68, Z0 - 0.34]), '#b8552f'))
    for (let k = 0; k < 6; k++) mBenda.push(paint(place(ball(rng.range(0.09, 0.15), 8, 6), [x + rng.range(-0.17, 0.17), 4.86 + rng.range(0, 0.14), Z0 - 0.36 + rng.range(-0.1, 0.08)]), k === 5 ? rng.pick(['#ff5a7a', '#ffd23d', '#ffffff']) : rng.pick(['#2f7a3b', '#3f8f45'])))
  }
  mBenda.push(paint(place(lathe([[0, 0], [0.55, 0], [0.58, 0.1], [0.55, 0.3], [0.58, 0.5], [0.55, 0.7], [0.58, 0.9], [0.5, 1.1], [0.18, 1.22], [0.18, 1.3], [0, 1.3]], 22), [5.6, 7.9, Z2 + 1.2]), '#ff8a1f'))

  return {
    dalam: [
      { geo: merge([...samping.map(sorotDinding), ...plester]), mat: 'plester' },
      { geo: merge(kayu), mat: 'kayu' },
      { geo: merge([...benda, ...kulkas()]), mat: 'plastik' },
      { geo: merge([...lampu, isiKulkas()]), mat: 'lampu' },
      { geo: merge(teks), mat: 'papanTeks' },
      { geo: merge(poster), mat: 'poster' },
    ],
    belakang: [
      { geo: merge(bPlester), mat: 'plester' },
      { geo: merge(bBenda), mat: 'plastik' },
      { geo: merge(bLampu), mat: 'lampu' },
    ],
    loket: [
      { geo: merge(lPlester), mat: 'plester' },
      { geo: merge(lBenda), mat: 'plastik' },
      { geo: merge(lLampu), mat: 'lampu' },
      { geo: merge(lPoster), mat: 'poster' },
    ],
    muka: [
      { geo: merge(mPlester), mat: 'plester' },
      { geo: merge(mBenda), mat: 'plastik' },
      { geo: merge(mNyala), mat: 'lampu' },
      { geo: merge(mKaca), mat: 'kaca' },
    ],
  }
}

/** Kulkas minuman berpintu kaca, menghadap +x. */
function kulkas(): Geo[] {
  const { x, z } = KULKAS
  const rng = createRng(SEED + 641)
  const g = [balok([x - 0.3, 0.02, z - 0.46], [x + 0.18, 1.86, z + 0.46], '#c3211a'), balok([x + 0.18, 1.6, z - 0.46], [x + 0.26, 1.86, z + 0.46], '#e2382b')]
  for (const [y0, y1, z0, z1] of [[0.12, 0.2, -0.46, 0.46], [1.54, 1.6, -0.46, 0.46], [0.12, 1.6, -0.46, -0.4], [0.12, 1.6, 0.4, 0.46], [0.12, 1.6, -0.02, 0.02]] as const) g.push(balok([x + 0.18, y0, z + z0], [x + 0.26, y1, z + z1], '#e8ebf0'))
  for (let r = 0; r < 4; r++) {
    const y = 0.22 + r * 0.33
    for (let k = 0; k < 10; k++) {
      const w = ['#ff8a00', '#3a1206', '#4fae3a', '#e2382b', '#2f7fe0'][(r * 2 + (k >> 1)) % 5]!
      const pz = z - 0.35 + k * 0.078
      if (Math.abs(pz - z) < 0.03) continue
      g.push(paint(place(new CylinderGeometry(0.028, 0.028, 0.17, 9), [x + 0.2, y + 0.085, pz]), w, rng.range(1.3, 1.8)), paint(place(new CylinderGeometry(0.01, 0.026, 0.07, 9), [x + 0.2, y + 0.205, pz]), w, 1.4))
    }
    g.push(balok([x + 0.18, y - 0.015, z - 0.42], [x + 0.245, y, z + 0.42], '#dfe3ea'))
  }
  return g
}
const isiKulkas = () => balok([KULKAS.x + 0.17, 0.2, KULKAS.z - 0.41], [KULKAS.x + 0.185, 1.55, KULKAS.z + 0.41], '#d6ecff', 1.05)

/** Meja kayu tebal berkaki besi. Ukurannya sama dengan meja lama, jadi piringnya tetap pas. */
export function mejaRuko(): Part[] {
  const { lebar, dalam, tinggi } = MEJA_MAKAN
  const besi: Geo[] = []
  for (const s of [-1, 1]) {
    const x = s * (lebar / 2 - 0.13)
    for (const d of [-1, 1]) besi.push(paint(tube([[x, 0.02, d * (dalam / 2 - 0.05)], [x, tinggi - 0.07, d * 0.1]], 0.02, 2, 7), BESI))
    besi.push(paint(place(new BoxGeometry(0.05, 0.03, dalam - 0.06), [x, 0.015, 0]), BESI), paint(place(new BoxGeometry(0.05, 0.02, 0.4), [x, tinggi - 0.065, 0]), BESI))
  }
  besi.push(paint(place(new BoxGeometry(lebar - 0.3, 0.03, 0.03), [0, 0.3, 0]), BESI))
  return [
    { geo: paint(uv(place(box(lebar + 0.04, 0.055, dalam + 0.04, 0.026, 3), [0, tinggi - 0.0275, 0]), 0.9, 0.24), '#e2b27c'), mat: 'meja' },
    { geo: merge(besi), mat: 'plastik' },
  ]
}

/** Kursi kayu bersandaran, menghadap +z. Bantalnya terpisah karena warnanya ikut hiasan. */
export function kursiRuko(): { rangka: Geo; bantal: Geo } {
  const T = 0.4
  const g: Geo[] = [box(0.4, 0.035, 0.38, 0.014, 2).translate(0, T - 0.018, 0)]
  for (const x of [-1, 1]) {
    g.push(tube([[x * 0.17, T - 0.03, 0.155], [x * 0.185, 0, 0.175]], 0.018, 2, 7), tube([[x * 0.2, 0, -0.21], [x * 0.17, T, -0.165], [x * 0.17, 0.62, -0.185], [x * 0.165, 0.86, -0.235]], 0.018, 10, 7))
    g.push(tube([[x * 0.178, 0.16, 0.165], [x * 0.187, 0.16, -0.19]], 0.011, 2, 6))
  }
  // Sandaran melengkung.
  for (const [y, z] of [[0.84, -0.23], [0.66, -0.195]] as const) g.push(place(box(0.38, 0.1, 0.024, 0.01, 2), [0, y, z - 0.012], [-0.2, 0, 0]))
  return {
    rangka: paint(merge(g.map((k) => uv(k, 0.5))), '#c08a55'),
    bantal: paint(merge([place(box(0.36, 0.06, 0.34, 0.028, 3), [0, T + 0.026, 0.005]), place(box(0.3, 0.2, 0.05, 0.022, 3), [0, 0.75, -0.18], [-0.2, 0, 0])]), '#ffffff'),
  }
}

/** Sofa panjang yang menempel di tembok kanan, dudukannya menghadap -x. Titik asalnya di tempat orang duduk. */
export function sofaRuko(): { rangka: Geo; bantal: Geo } {
  const dinding = RUKO.x - 7.38
  const empuk: Geo[] = []
  for (const z of [-0.5, 0, 0.5]) empuk.push(place(box(0.56, 0.17, 0.485, 0.05, 3), [0.02, 0.345, z]), place(box(0.17, 0.56, 0.485, 0.055, 3), [dinding - 0.16, 0.71, z], [0, 0, -0.1]))
  for (const z of [-0.5, 0, 0.5]) empuk.push(place(new SphereGeometry(0.016, 8, 6), [dinding - 0.255, 0.74, z]))
  return {
    rangka: paint(uv(merge([balok([-0.24, 0.06, -0.77], [dinding, 0.27, 0.77], '#ffffff'), balok([dinding - 0.09, 0.27, -0.77], [dinding, 1.04, 0.77], '#ffffff'), ...[-0.7, 0.7].map((z) => balok([-0.2, 0, z - 0.03], [-0.14, 0.06, z + 0.03], '#ffffff'))]), 1.2), '#8a5434'),
    bantal: paint(merge(empuk), '#ffffff'),
  }
}

/** Lampu gantung anyaman rotan. */
export function lampuRotan(): Part[] {
  const L = RUKO.plafon - TINGGI_LAMPU_RUKO
  const kap = lathe([[0.22, -0.1], [0.216, -0.04], [0.185, 0.04], [0.12, 0.1], [0.045, 0.13], [0.04, 0.125], [0.11, 0.093], [0.175, 0.034], [0.206, -0.042], [0.21, -0.1], [0.22, -0.1]], 36)
  paintBy(kap, (x, y, z, out) => out.set(Math.sin(Math.atan2(z, x) * 18) * Math.sin(y * 70) > 0 ? '#e0b26c' : '#a97a3c'))
  return [
    { geo: merge([kap, paint(place(new TorusGeometry(0.216, 0.011, 6, 36), [0, -0.1, 0], [Math.PI / 2, 0, 0]), '#8a5a2c'), paint(place(new CylinderGeometry(0.006, 0.006, L - 0.12, 5), [0, 0.12 + (L - 0.12) / 2, 0]), '#15171d')]), mat: 'plastik' },
    { geo: paint(ball(0.075, 14, 10).translate(0, -0.02, 0), '#ffc88a', 5), mat: 'lampu' },
  ]
}
export const TINGGI_LAMPU_RUKO = 2.95
export const TINGGI_LOKET = 1.98
