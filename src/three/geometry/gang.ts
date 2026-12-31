import { BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three'
import { SEED } from '../../config'
import { GANG, POJOK_GANG, X_UJUNG_TOKO, Z_RUKO_SEBELAH } from '../../game/peta'
import { createRng } from '../../lib/rng'
import { bidangPapan, bidangMural, bidangPoster, bidangTulisan } from '../textures/poster'
import { ball, merge, paint, paintBy, place, satukan, tube, uv, type Part, type V3 } from './helpers'
import { motor, RODA_MOTOR } from './tambahan'

/** Semua ukuran di berkas ini ditulis seolah mulut gangnya di x 10.9, lalu hasilnya digeser ke tempat sebenarnya. */
const GESER = GANG.x0 - 10.9
const [X0, BELOK, X1] = [GANG.x0 - GESER, GANG.belok - GESER, GANG.x1 - GESER]

/** Ujung lorong yang paling dalam. Orang tidak sampai ke sini, cuma kelihatan. */
const DALAM = 19.8
const [LEBAR0, LEBAR1] = [GANG.z0, GANG.z1]

/** Lampu bohlam di sepanjang gang: [x, y, z, terang]. */
const LAMPU: [number, number, number, number][] = [
  [11.75, 2.36, LEBAR0 + 0.24, 7],
  [14.75, 2.3, LEBAR1 - 0.24, 7],
  [17.2, 2.36, LEBAR0 + 0.24, 7],
  [19.4, 2.3, LEBAR1 - 0.3, 6],
  // Di pojok samping gang dan di gapura.
  [10.15, 1.95, -4.5, 6],
  [10.7, 2.5, (LEBAR0 + LEBAR1) / 2, 2.5],
]

/**
 * Gang kampung di ujung jalan. `sisi` 1 untuk kanan, -1 untuk kiri, ukurannya selalu ditulis buat sisi kanan.
 * Lorong sempit di antara rumah bergenteng, dengan jemuran, bendera, kabel, motor parkir, dan lampu di tiap rumah.
 * Di dekat stasiun rumah sebelah jauhnya lebih pendek supaya tidak menembus pagar rel.
 */
export function gang(sisi: 1 | -1, stasiun: boolean): Part[] {
  const { z0, z1, ujung } = GANG
  const [x0, belok, x1] = [X0, BELOK, X1]
  const kanan = sisi > 0
  const rng = createRng(SEED + 220 + sisi)
  const cat: BufferGeometry[] = []
  const benda: BufferGeometry[] = []
  const nyala: BufferGeometry[] = []
  const kertas: BufferGeometry[] = []
  const taruh = (g: BufferGeometry, [x, y, z]: V3, [a, b, c]: V3 = [0, 0, 0], skala: number | V3 = 1) => place(g, [sisi * x, y, z], [a, sisi * b, sisi * c], skala)
  /** Balok dari sudut ke sudut. */
  const balok = (a: V3, b: V3, warna: string, ke = cat, ulang = 1.4, gain = 1) => {
    const n = (i: 0 | 1 | 2) => Math.min(12, Math.ceil((b[i] - a[i]) / 0.7))
    const g = new BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2], n(0), n(1), n(2))
    ke.push(paint(uv(taruh(g, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]), ulang), warna, gain))
  }

  /** Atap pelana bergenteng. `sumbu` arah bubungannya. Segitiga di kedua ujungnya ikut dibuat. */
  const atap = (ax: number, bx: number, az: number, bz: number, y: number, naik: number, warna: string, tembok: string, sumbu: 'x' | 'z' = 'x', tritis = 0.32) => {
    const memanjang = sumbu === 'x'
    const [p0, p1, q0, q1] = memanjang ? [ax, bx, az, bz] : [az, bz, ax, bx]
    const setengah = (q1 - q0) / 2
    const tengah = (q0 + q1) / 2
    const miring = Math.atan2(naik, setengah)
    const L = (setengah + tritis) / Math.cos(miring)
    const P = p1 - p0 + 0.24
    for (const s of [-1, 1]) {
      const g = new BoxGeometry(P, 0.07, L, Math.ceil(P / 0.2), 1, Math.ceil(L / 0.34))
      const kolom = P / Math.ceil(P / 0.2)
      const baris = L / Math.ceil(L / 0.34)
      const p = g.getAttribute('position')
      // Genteng: bergelombang memanjang dan berundak tiap baris.
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + (Math.round((p.getX(i) + P / 2) / kolom) % 2 ? 0.03 : 0))
      g.computeVertexNormals()
      paintBy(g, (x, _y, z, out) => out.set(warna).multiplyScalar((Math.round((x + P / 2) / kolom) % 2 ? 1.08 : 0.72) * (Math.round((z + L / 2) / baris) % 2 ? 1 : 0.84)))
      // Titik tengah bidang miringnya, dihitung dari bubungan.
      const [dq, dy] = [(s * (setengah + tritis)) / 2, naik - ((setengah + tritis) * Math.tan(miring)) / 2]
      g.rotateX(s * miring)
      if (!memanjang) g.rotateY(Math.PI / 2)
      cat.push(taruh(g, memanjang ? [(p0 + p1) / 2, y + dy + 0.03, tengah + dq] : [tengah + (sisi * dq), y + dy + 0.03, (p0 + p1) / 2]))
    }
    const bubungan = new CylinderGeometry(0.075, 0.075, P, 7, Math.ceil(P / 0.5))
    if (memanjang) bubungan.rotateZ(Math.PI / 2)
    else bubungan.rotateX(Math.PI / 2)
    cat.push(paint(taruh(bubungan, memanjang ? [(p0 + p1) / 2, y + naik + 0.05, tengah] : [tengah, y + naik + 0.05, (p0 + p1) / 2]), warna, 0.8))
    for (const u of [p0, p1]) {
      const t = (p: number, q: number, h: number): V3 => (memanjang ? [sisi * p, h, q] : [sisi * q, h, p])
      const [a, b, c] = [t(u, q0, y), t(u, q1, y), t(u, tengah, y + naik)]
      const g = new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(new Float32Array([...a, ...b, ...c, ...a, ...c, ...b]), 3))
      g.computeVertexNormals()
      cat.push(paint(g, tembok, 0.9))
    }
  }

  // Tembok rumah menghadap lorong. `d` 1: tembok jauh yang menghadap +z, -1: tembok dekat warung.
  const muka = (d: 1 | -1) => (d > 0 ? z0 : z1)
  /** Kotak yang menempel di tembok: x tengah, y bawah, lebar, tinggi, dan menonjol dari `n0` sampai `n1`. */
  const tempel = (d: 1 | -1, x: number, y: number, w: number, h: number, n0: number, n1: number, warna: string, ke = benda, gain = 1) => {
    const [a, b] = [muka(d) + d * n0, muka(d) + d * n1]
    balok([x - w / 2, y, Math.min(a, b)], [x + w / 2, y + h, Math.max(a, b)], warna, ke, 0.6, gain)
  }
  const seng = (d: 1 | -1, x: number, y: number, w: number, warna: string) => {
    const g = new BoxGeometry(w, 0.025, 0.55, Math.round(w / 0.07), 1, 1)
    paintBy(g, (gx, _y, _z, out) => out.set(warna).multiplyScalar(Math.round((gx + w / 2) / 0.07) % 2 ? 1 : 0.66))
    benda.push(taruh(g, [x, y, muka(d) + d * 0.27], [d * 0.32, 0, 0]))
  }
  const pintu = (d: 1 | -1, x: number, warna: string, terbuka = false) => {
    tempel(d, x, 0, 1.0, 2.12, -0.05, 0.05, '#e6dcc4', cat)
    if (terbuka) {
      tempel(d, x, 0.06, 0.8, 1.96, -0.05, 0.06, '#ff9d42', nyala, 0.5)
      // Gorden setengah terbuka.
      tempel(d, x - 0.27, 0.12, 0.26, 1.86, 0.05, 0.08, '#c8495a', cat)
    } else {
      tempel(d, x, 0.06, 0.8, 1.96, -0.05, 0.075, warna, cat)
      for (const h of [0.2, 1.05]) tempel(d, x, h, 0.52, 0.72, 0.07, 0.09, '#2a1a12', cat)
      tempel(d, x + 0.31, 1, 0.05, 0.05, 0.07, 0.13, '#e8b53a')
    }
    tempel(d, x, 0, 1.15, 0.12, 0, 0.26, '#9aa0a8', cat)
    seng(d, x, 2.32, 1.25, '#4f7f9c')
  }
  const jendela = (d: 1 | -1, x: number, terang: boolean, kusen = '#dfe3ea') => {
    tempel(d, x, 0.98, 0.98, 1.08, -0.04, 0.05, kusen, cat)
    tempel(d, x, 1.05, 0.84, 0.94, -0.04, 0.06, terang ? '#ffb055' : '#5f86b0', nyala, terang ? 0.75 : 0.07)
    for (let i = 0; i < 6; i++) tempel(d, x - 0.35 + i * 0.14, 1.05, 0.02, 0.94, 0.06, 0.09, '#20242e')
    for (const h of [1.33, 1.68]) tempel(d, x, h, 0.84, 0.02, 0.06, 0.09, '#20242e')
    tempel(d, x, 0.9, 1.1, 0.07, 0, 0.13, '#cfc6b2', cat)
  }
  const pot = (x: number, z: number, r: number, bunga?: string) => {
    benda.push(paint(taruh(new CylinderGeometry(r, r * 0.72, r * 1.8, 9), [x, r * 0.9, z]), rng.pick(['#b8552f', '#3f7fb8', '#d9d3c2'])))
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9
      benda.push(paint(taruh(new ConeGeometry(r * 0.32, r * 3, 4), [x + Math.cos(a) * r * 0.5, r * 2.8, z + Math.sin(a) * r * 0.5], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]), k % 2 ? '#3f8a3c' : '#5aa84a'))
      if (bunga && k % 2) benda.push(paint(taruh(ball(r * 0.24, 7, 5), [x + Math.cos(a) * r * 1.1, r * 4, z + Math.sin(a) * r * 1.1]), bunga))
    }
  }

  // Rumah-rumahnya. Tiap rumah beda cat, dengan cat bawah lebih gelap seperti di gang kampung sungguhan.
  const warna = kanan ? ['#d98f7a', '#7fb39a', '#8fb4d9', '#e0c37a'] : ['#8fb4d9', '#e0c37a', '#d98f7a', '#7fb39a']
  const bawah = kanan ? ['#8c3f3a', '#2f6b5c', '#35608f', '#96682c'] : ['#35608f', '#96682c', '#8c3f3a', '#2f6b5c']
  const rumah = (i: number, ax: number, bx: number, az: number, bz: number, h: number, naik: number, genteng: string) => {
    balok([ax, 0, az], [bx, h, bz], warna[i]!, cat, 1.8)
    balok([ax - 0.025, 0, az - 0.025], [bx + 0.025, 0.85, bz + 0.025], bawah[i]!, cat, 1.8)
    balok([ax - 0.035, 0.85, az - 0.035], [bx + 0.035, 0.91, bz + 0.035], '#efe6d2', cat, 0.6)
    atap(ax, bx, az, bz, h, naik, genteng, warna[i]!)
  }
  rumah(0, x0, belok, z1, -1.7, 2.8, 1.15, '#a8472c')
  rumah(1, x1, DALAM - 0.2, z1, -2.2, 2.65, 1.05, '#8f3d2a')
  // Di kota temboknya diteruskan sampai deretan toko seberang, jadi tokonya berhenti pas di tembok ini.
  rumah(2, x0, 15.1, stasiun ? -10.75 : -14.7, z0, 2.95, stasiun ? 1 : 1.75, '#94452f')
  rumah(3, 15.2, DALAM + 1.5, -10.75, z0, 3.5, 1, '#a8472c')
  // Rumah di sela toko tetangga dan gang, jadi latar pos ronda dan toko kelontong.
  balok([X_UJUNG_TOKO - GESER + 0.02, 0, Z_RUKO_SEBELAH], [x0 + 0.1, 3.3, -0.6], warna[0]!, cat, 1.8)
  balok([X_UJUNG_TOKO - GESER + 0.02, 3.3, Z_RUKO_SEBELAH - 0.06], [x0 + 0.1, 3.42, -0.6], '#efe6d2', cat, 0.6)
  // Tembok di ujung cabang.
  balok([belok, 0, ujung], [x1, 2.5, ujung + 0.25], '#b9ad98')
  balok([belok, 2.5, ujung - 0.06], [x1, 2.6, ujung + 0.31], '#a8472c')

  // Lantai paving dua warna, dengan selokan tertutup di satu sisi.
  for (let i = 0; i * 0.5 + x0 - 0.35 < DALAM; i++) {
    for (let k = 0; k < 4; k++) balok([x0 - 0.35 + i * 0.5, 0, z0 + 0.24 + k * 0.44], [x0 + 0.13 + i * 0.5, 0.035, z0 + 0.665 + k * 0.44], (i + k) % 2 ? '#8b8f9a' : '#9c6a58', cat, 0.4, rng.range(0.85, 1.1))
    for (const k of [0, 1]) balok([x0 - 0.35 + (i + k * 0.5) * 0.5, 0, z0 + 0.02], [x0 - 0.35 + (i + k * 0.5) * 0.5 + 0.21, 0.045, z0 + 0.22], '#6f7480', cat, 0.3)
  }
  balok([belok, 0, z1 - 0.02], [x1, 0.03, ujung], '#83868f')

  // Gapura dengan nama gang, beratap kecil.
  for (const z of [z0 - 0.17, z1 + 0.17]) {
    balok([x0 - 0.34, 0, z - 0.17], [x0 + 0.02, 2.7, z + 0.17], '#efe6d2', cat, 1)
    balok([x0 - 0.38, 0, z - 0.21], [x0 + 0.03, 0.62, z + 0.21], '#b5402b', cat, 0.6)
    balok([x0 - 0.38, 0.62, z - 0.21], [x0 + 0.03, 0.68, z + 0.21], '#e8b53a', cat, 0.6)
    balok([x0 - 0.38, 2.5, z - 0.21], [x0 + 0.03, 2.62, z + 0.21], '#e8b53a', cat, 0.6)
  }
  balok([x0 - 0.35, 2.7, z0 - 0.4], [x0 + 0.02, 3.34, z1 + 0.4], '#b5402b', cat, 0.8)
  atap(x0 - 0.36, x0 + 0.03, z0 - 0.42, z1 + 0.42, 3.34, 0.42, '#a8472c', '#b5402b', 'x', 0.12)
  const keJalan = [0, -Math.PI / 2, 0] as const
  kertas.push(taruh(bidangPapan(kanan ? 0 : 1, 2.1), [x0 - 0.362, 3.02, (z0 + z1) / 2], keJalan))
  kertas.push(taruh(bidangTulisan(0, 0.9), [x0 - 0.04, 1.62, z0 - 0.86], keJalan))
  kertas.push(taruh(bidangMural(2.05), [x0 - 0.03, 1.5, -10.32], keJalan))
  // Papan peringatan di tembok sebelah dalam, menghadap orang yang baru masuk.
  kertas.push(taruh(bidangTulisan(1, 0.62), [12.05, 1.75, z1 - 0.045], [0, Math.PI, 0]))

  // Isi tembok jauh.
  jendela(1, 11.75 + 0.1, true)
  pintu(1, 13, kanan ? '#5b3a78' : '#2f6f8c')
  jendela(1, 14.25, true)
  pintu(1, 16, '#7a3a22', true)
  jendela(1, 17.3, false)
  pintu(1, 18.6, '#2f6b5c')
  // Isi tembok dekat, sebelum dan sesudah cabang.
  jendela(-1, 11.45, false)
  jendela(-1, 14.75, true, '#c98a45')
  pintu(-1, 15.95, '#35608f')
  jendela(-1, 18.7, true)
  for (let i = 0; i < 2; i++) kertas.push(taruh(bidangPoster(i + (kanan ? 0 : 4), 0.62), [17.2 + i * 0.46, 1.45, z1 - 0.045], [0, Math.PI, 0.03 - i * 0.06]))

  // Meteran listrik, sapu, tabung gas, ember, dan bangku.
  for (const [d, x] of [[1, 12.42], [-1, 15.3], [1, 15.4]] as const) {
    tempel(d, x, 1.62, 0.22, 0.32, 0, 0.12, '#dfe3ea')
    tempel(d, x, 1.72, 0.12, 0.1, 0.12, 0.13, '#20242e')
    tempel(d, x, 1.94, 0.02, 1, 0, 0.03, '#15171d')
  }
  benda.push(paint(taruh(new CylinderGeometry(0.013, 0.013, 1.2, 6), [13.62, 0.68, z0 + 0.13], [-0.12, 0, 0.05]), '#d9a55b'), paint(taruh(new ConeGeometry(0.13, 0.3, 8), [13.65, 0.16, z0 + 0.2]), '#c99242'))
  benda.push(paint(taruh(new CylinderGeometry(0.15, 0.12, 0.26, 12), [16.75, 0.16, z0 + 0.3]), '#d9563a'), paint(taruh(new CylinderGeometry(0.13, 0.13, 0.22, 14), [12.42, 0.15, z0 + 0.4]), '#4fae3a'), paint(taruh(new CylinderGeometry(0.06, 0.13, 0.07, 14), [12.42, 0.295, z0 + 0.4]), '#4fae3a'), paint(taruh(new CylinderGeometry(0.07, 0.07, 0.07, 14, 1, true), [12.42, 0.36, z0 + 0.4]), '#3d8f2d'))
  tempel(-1, 14.75, 0.38, 1.15, 0.05, 0.05, 0.38, '#a9713c')
  for (const dx of [-0.48, 0.48]) tempel(-1, 14.75 + dx, 0, 0.06, 0.38, 0.1, 0.34, '#7a4a26')
  // Sangkar burung di bawah tritisan.
  const [bx, by, bz] = [11.45, 2.28, z1 - 0.3]
  for (let k = 0; k < 9; k++) benda.push(paint(taruh(new CylinderGeometry(0.005, 0.005, 0.26, 4), [bx + Math.cos(k * 0.7) * 0.12, by, bz + Math.sin(k * 0.7) * 0.12]), '#d9a55b'))
  for (const [h, r] of [[-0.13, 0.13], [0.13, 0.13]] as const) benda.push(paint(taruh(new CylinderGeometry(r, r, 0.02, 14), [bx, by + h, bz]), '#8a5a2c'))
  benda.push(paint(taruh(new ConeGeometry(0.13, 0.12, 14), [bx, by + 0.2, bz]), '#b5402b'), paint(taruh(ball(0.035, 8, 6), [bx, by - 0.03, bz]), '#ffd23d'))

  // Pot bunga di kedua sisi, sebagian di rak.
  for (const [x, z, r, b] of [[11.2, z0 + 0.42, 0.13, '#ff5a7a'], [12.3, z0 + 0.62, 0.09], [13.85, z0 + 0.4, 0.12, '#ffd23d'], [14.45, z0 + 0.38, 0.1], [15.45, z0 + 0.42, 0.12, '#ff5a7a'], [11, z1 - 0.3, 0.12, '#ffffff'], [11.75, z1 - 0.28, 0.1], [17.7, z0 + 0.4, 0.13], [18.1, z1 - 0.35, 0.13, '#ff8a1f']] as [number, number, number, string?][]) pot(x, z, r, b)

  // Jemuran melintang di dua tempat.
  for (const [n, x] of [14.95, 17.9].entries()) {
    balok([x - 0.007, 2.545, z0], [x + 0.007, 2.56, z1], '#e8e8e8', benda)
    const kain = ['#e8b53a', '#d9563a', '#e9e2cf', '#4f9fc4', '#7fb356']
    for (let i = 0; i < 4; i++) {
      const z = z0 + 0.3 + i * 0.4
      const h = rng.range(0.4, 0.6)
      const w = kain[(i + n * 2) % kain.length]!
      balok([x - 0.012, 2.56 - h, z], [x + 0.012, 2.57, z + 0.3], w, cat, 0.4)
      // Lengan kaus.
      if (i % 2 === 0) for (const dz of [-0.08, 0.3]) balok([x - 0.012, 2.38, z + dz], [x + 0.012, 2.57, z + dz + 0.08], w, cat, 0.4)
    }
  }
  // Untaian bendera merah putih zigzag dari gapura ke dalam.
  const bendera: number[] = []
  const titik: V3[] = [[x0 + 0.1, 2.72, z0 + 0.1], [12.4, 2.78, z1 - 0.1], [13.9, 2.82, z0 + 0.1], [15.6, 2.7, z1 - 0.1], [17.2, 2.82, z0 + 0.1], [18.8, 2.7, z1 - 0.1]]
  const warnaBendera: number[] = []
  for (let i = 0; i < titik.length - 1; i++) {
    const [a, b] = [titik[i]!, titik[i + 1]!]
    const di = (t: number): V3 => [sisi * (a[0] + (b[0] - a[0]) * t), a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.14, a[2] + (b[2] - a[2]) * t]
    benda.push(paint(tube([di(0), di(0.33), di(0.66), di(1)], 0.006, 8, 4), '#e8e8e8'))
    for (let k = 0; k < 10; k++) {
      const [p, q] = [di((k + 0.1) / 10), di((k + 0.9) / 10)]
      bendera.push(...p, ...q, (p[0] + q[0]) / 2, p[1] - 0.24, (p[2] + q[2]) / 2)
      for (let v = 0; v < 3; v++) warnaBendera.push(...(k % 2 ? [0.95, 0.95, 0.92] : [0.8, 0.02, 0.02]))
    }
  }
  const kainBendera = new BufferGeometry()
  kainBendera.setAttribute('position', new BufferAttribute(new Float32Array(bendera), 3))
  kainBendera.setAttribute('color', new BufferAttribute(new Float32Array(warnaBendera), 3))
  kainBendera.computeVertexNormals()

  // Kabel listrik di atas kepala.
  for (let k = 0; k < 3; k++) {
    const z = -7.3 + k * 0.35
    benda.push(paint(tube([[sisi * (x0 - 0.2), 3.55 + k * 0.05, z], [sisi * 13.4, 3.1 + k * 0.08, z + 0.1], [sisi * 16, 3.35, z - 0.1], [sisi * DALAM, 3.05 + k * 0.06, z]], 0.012, 18, 4), '#05060a'))
  }

  // Bohlam bertudung di tembok.
  for (const [x, y, z] of LAMPU.slice(0, 4)) {
    const d = z < (z0 + z1) / 2 ? 1 : -1
    benda.push(paint(tube([[sisi * x, y + 0.22, muka(d)], [sisi * x, y + 0.26, z], [sisi * x, y + 0.12, z]], 0.012, 8, 5), '#2a2f3a'), paint(taruh(new ConeGeometry(0.17, 0.1, 14, 1, true), [x, y + 0.12, z]), '#2f6b5c'))
    nyala.push(paint(taruh(new SphereGeometry(0.06, 10, 8), [x, y + 0.03, z]), '#ffd9a0', 3.2))
  }

  // Ujung lorong: musala kecil di kanan, rumah dengan pohon mangga di kiri.
  if (kanan) {
    balok([DALAM, 0, z0 - 0.3], [DALAM + 1.8, 3.1, z1 + 1.6], '#eef0e6', cat, 1.6)
    balok([DALAM - 0.05, 2.95, z0 - 0.3], [DALAM + 1.8, 3.12, z1 + 1.6], '#2f8f5a')
    balok([DALAM - 0.05, 0, -7.45], [DALAM + 0.02, 2.15, -6.45], '#2f8f5a')
    balok([DALAM - 0.08, 0.04, -7.33], [DALAM, 2.0, -6.57], '#ffc46a', nyala, 1, 0.75)
    for (const z of [-7.33, -6.95, -6.61]) balok([DALAM - 0.1, 0.04, z], [DALAM, 2.0, z + 0.04], '#2f8f5a')
    nyala.push(paint(taruh(new CylinderGeometry(0.38, 0.38, 0.02, 18, 1, false, 0, Math.PI), [DALAM - 0.07, 2.0, -6.95], [0, 0, Math.PI / 2]), '#ffc46a', 0.75))
    const kubah = new SphereGeometry(0.72, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2)
    cat.push(paint(taruh(kubah, [DALAM + 0.8, 3.1, -6.95], [0, 0, 0], [1, 1.15, 1]), '#3fae72'))
    benda.push(paint(taruh(new ConeGeometry(0.05, 0.4, 8), [DALAM + 0.8, 4.1, -6.95]), '#e8b53a'), paint(taruh(ball(0.07, 10, 8), [DALAM + 0.8, 4.28, -6.95]), '#e8b53a'))
  } else {
    balok([DALAM, 0, z0 - 0.3], [DALAM + 0.3, 1.7, z1 + 1.6], '#d9d3c2', cat, 1.2)
    balok([DALAM - 0.05, 1.7, z0 - 0.3], [DALAM + 0.35, 1.8, z1 + 1.6], '#a8472c')
    cat.push(paint(taruh(new CylinderGeometry(0.14, 0.2, 2.6, 9, 3), [DALAM + 0.9, 1.3, -6.9]), '#6b4a30'))
    for (const [x, y, z, r] of [[0.8, 3.2, -7.2, 0.95], [1.2, 3.6, -6.3, 1], [0.5, 2.9, -6.1, 0.7], [1.1, 4.2, -7, 0.8]] as const) {
      const g = ball(r, 12, 9)
      paintBy(g, (gx, gy, gz, out) => out.set('#2f7a3b').multiplyScalar(0.55 + 0.5 * (gy / r + 0.6) + Math.sin(gx * 13 + gz * 11) * 0.12))
      cat.push(taruh(g, [DALAM + x, y, z]))
    }
  }

  pojok()
  /** Pos ronda atau toko kelontong di samping mulut gang. Mukanya ke jalan. */
  function pojok() {
    const { z0: c, z1: d } = POJOK_GANG
    const [a, b] = [POJOK_GANG.x0 - GESER, POJOK_GANG.x1 - GESER]
    const zt = (c + d) / 2
    if (kanan) {
      balok([a, 0, c], [b, 0.42, d], '#8b8f9a')
      balok([a - 0.03, 0.42, c - 0.03], [b, 0.48, d + 0.03], '#a9713c', benda)
      for (const x of [a + 0.06, b - 0.06]) for (const z of [c + 0.06, d - 0.06]) balok([x - 0.045, 0.48, z - 0.045], [x + 0.045, 2.2, z + 0.045], '#2f6b5c', benda)
      // Dinding anyaman bambu.
      const anyam = (p: V3, q: V3, n: number) => {
        for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) {
          const t0 = i / n
          const t1 = (i + 1) / n
          const h = (q[1] - p[1]) / 6
          const di = (i2: 0 | 2, t: number) => p[i2] + (q[i2] - p[i2]) * t
          balok([Math.min(di(0, t0), di(0, t1)) - 0.012, p[1] + k * h, Math.min(di(2, t0), di(2, t1)) - 0.012], [Math.max(di(0, t0), di(0, t1)) + 0.012, p[1] + (k + 1) * h, Math.max(di(2, t0), di(2, t1)) + 0.012], (i + k) % 2 ? '#d9b877' : '#b98f4e', cat, 0.2)
        }
      }
      anyam([b - 0.04, 0.48, c + 0.05], [b - 0.04, 2.1, d - 0.05], 9)
      anyam([a + 0.06, 0.48, c + 0.05], [b - 0.05, 1.0, c + 0.05], 5)
      anyam([a + 0.06, 0.48, d - 0.05], [b - 0.05, 1.0, d - 0.05], 5)
      atap(a - 0.1, b + 0.05, c - 0.05, d + 0.05, 2.2, 0.62, '#a8472c', '#2f6b5c', 'z', 0.2)
      balok([a - 0.4, 2.0, zt - 0.62], [a - 0.34, 2.6, zt + 0.62], '#efe6d2', benda)
      kertas.push(taruh(bidangTulisan(2, 1.1), [a - 0.415, 2.3, zt], keJalan))
      // Kentongan, TV kecil, termos, gelas kopi, dan sarung yang dilipat.
      benda.push(paint(taruh(new CylinderGeometry(0.085, 0.085, 0.62, 12), [a - 0.02, 1.5, c + 0.32]), '#8a4a20'), paint(taruh(new BoxGeometry(0.03, 0.42, 0.035), [a - 0.1, 1.5, c + 0.32]), '#20120a'), paint(taruh(new CylinderGeometry(0.005, 0.005, 0.4, 4), [a - 0.02, 1.98, c + 0.32]), '#e8e8e8'))
      balok([b - 0.36, 1.2, zt - 0.25], [b - 0.08, 1.62, zt + 0.25], '#15171d', benda)
      balok([b - 0.375, 1.25, zt - 0.2], [b - 0.35, 1.57, zt + 0.2], '#6fb7ff', nyala, 1, 1.1)
      balok([b - 0.4, 1.14, zt - 0.32], [b - 0.05, 1.19, zt + 0.32], '#7a4a26', benda)
      benda.push(paint(taruh(new CylinderGeometry(0.06, 0.07, 0.28, 10), [a + 0.55, 0.62, zt + 0.55]), '#c3211a'))
      for (const dz of [0.25, 0.38]) benda.push(paint(taruh(new CylinderGeometry(0.032, 0.026, 0.07, 9), [a + 0.4, 0.515, zt + dz]), '#f4efe2'))
      for (const [k, w] of ['#7d3f8c', '#2f6f8c', '#c98a2c'].entries()) balok([a + 0.62, 0.48 + k * 0.05, c + 0.3], [a + 0.98, 0.525 + k * 0.05, c + 0.72], w, cat, 0.3)
    } else {
      balok([a + 0.1, 0, c], [a + 0.52, 0.95, d], '#2f7fb8', benda)
      balok([a + 0.02, 0.95, c - 0.03], [a + 0.6, 1.0, d + 0.03], '#efe6d2', benda)
      balok([a + 0.085, 0.42, c], [a + 0.1, 0.56, d], '#ffd23d', benda)
      for (const z of [c, d - 0.06]) balok([a + 0.1, 0, z], [b, 2.3, z + 0.06], '#3f9ac4', benda)
      balok([b - 0.06, 0, c], [b, 2.3, d], '#e0c37a')
      // Rak penuh dagangan.
      const isi = ['#e8543a', '#ffd23d', '#3fa7a0', '#d35a94', '#f4efe2', '#7d59c4', '#ff8a1f', '#4fae3a']
      for (let r = 0; r < 4; r++) {
        balok([b - 0.34, 0.98 + r * 0.32, c + 0.06], [b - 0.06, 1.0 + r * 0.32, d - 0.06], '#7a4a26', benda)
        for (let k = 0; k < 13; k++) balok([b - 0.3, 1.0 + r * 0.32, c + 0.1 + k * 0.155], [b - 0.12, 1.0 + r * 0.32 + rng.range(0.14, 0.26), c + 0.23 + k * 0.155], rng.pick(isi), benda)
      }
      // Renteng sachet menggantung di depan.
      for (let k = 0; k < 8; k++) if (k < 3 || k > 4) for (let r = 0; r < 5; r++) balok([a + 0.06, 1.98 - r * 0.115, c + 0.12 + k * 0.26], [a + 0.075, 2.08 - r * 0.115, c + 0.24 + k * 0.26], isi[(k * 3 + 1) % 8]!, benda, 1, r % 2 ? 1 : 0.8)
      for (const [k, w] of ['#ffb347', '#d9563a', '#f4efe2', '#7fb356'].entries()) benda.push(paint(taruh(new CylinderGeometry(0.09, 0.09, 0.2, 12), [a + 0.26, 1.1, c + 0.35 + k * 0.23]), w), paint(taruh(new CylinderGeometry(0.095, 0.095, 0.04, 12), [a + 0.26, 1.22, c + 0.35 + k * 0.23]), '#c3211a'))
      // Atap seng miring ke jalan, papan nama, dan lampu neonnya.
      const g = new BoxGeometry(1.75, 0.03, d - c + 0.3, 1, 1, 34)
      paintBy(g, (_x, _y, z, out) => out.set('#7f9aa8').multiplyScalar(Math.round((z + 1.24) / 0.073) % 2 ? 1 : 0.62))
      benda.push(taruh(g, [(a + b) / 2 - 0.1, 2.42, zt], [0, 0, 0.16]))
      balok([a - 0.42, 1.96, zt - 0.86], [a - 0.36, 2.64, zt + 0.46], '#efe6d2', benda)
      kertas.push(taruh(bidangTulisan(3, 1.24), [a - 0.435, 2.3, zt - 0.2], keJalan))
      balok([a + 0.3, 2.16, zt - 0.5], [a + 0.35, 2.2, zt + 0.5], '#e8f3ff', nyala, 1, 2.4)
      // Galon dan tabung gas melon di depan.
      for (const [k, w] of ['#7fc4ef', '#7fc4ef', '#4fae3a'].entries()) benda.push(paint(taruh(new CylinderGeometry(0.13, 0.13, k < 2 ? 0.36 : 0.26, 12), [a - 0.1, k < 2 ? 0.18 : 0.13, d - 0.2 - k * 0.3]), w), paint(taruh(new CylinderGeometry(0.045, 0.1, 0.09, 10), [a - 0.1, k < 2 ? 0.4 : 0.3, d - 0.2 - k * 0.3]), w))
    }
  }

  /** Cahaya lampu gangnya dicat langsung ke warna tembok, jadi tidak perlu lampu sungguhan yang bikin berat. */
  const terangi = (g: BufferGeometry) => {
    const p = g.getAttribute('position')
    const w = g.getAttribute('color')
    for (let i = 0; i < p.count; i++) {
      let k = 0
      for (const [x, y, z, kuat] of LAMPU) k += kuat * Math.exp(-((Math.abs(p.getX(i)) - x) ** 2 + (p.getY(i) - y + 0.3) ** 2 + (p.getZ(i) - z) ** 2) / 2.6)
      w.setXYZ(i, w.getX(i) * (1 + k), w.getY(i) * (1 + k * 0.72), w.getZ(i) * (1 + k * 0.42))
    }
    return g
  }
  // Motor warga, diparkir mepet tembok.
  const { badan, roda } = motor('#a8261c', false)
  const parkir = satukan([{ parts: badan }, ...RODA_MOTOR.map((pos) => ({ parts: roda, pos }))]).map((q) => ({ ...q, geo: taruh(q.geo, [17.1, 0.03, z1 - 0.42], [0, Math.PI / 2 - 0.08, 0]) }))
  return [
    { geo: terangi(merge(cat)), mat: 'plester' },
    { geo: terangi(merge(benda)), mat: 'plastik' },
    { geo: terangi(merge([kainBendera])), mat: 'terpal' },
    { geo: merge(nyala), mat: 'nyala' },
    { geo: terangi(merge(kertas)), mat: 'poster' },
    ...parkir.filter((q) => q.mat !== 'nyala').map((q) => ({ geo: terangi(q.geo), mat: q.mat })),
  ].map((q) => ({ geo: q.geo.translate(sisi * GESER, 0, 0), mat: q.mat as Part['mat'] }))
}
