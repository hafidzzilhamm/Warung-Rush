import { BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three'
import { SEED } from '../../config'
import { GANG, TIANG_LISTRIK } from '../../game/peta'
import { createNoise } from '../../lib/noise'
import { createRng, type Rng } from '../../lib/rng'
import { bidangGang, bidangPoster, JUMLAH_POSTER } from '../textures/poster'
import { box, lathe, merge, paint, paintBy, place, tube, uv, type Part, type V3 } from './helpers'

const noise = createNoise(SEED + 70)

/** Deretan ruko menghadap +z, mukanya di z = 0: tembok, rolling door, kanopi, jendela menyala. */
export function ruko(xMulai: number, xAkhir: number, seed: number, dalam = 2, trotoar = false): Part[] {
  const rng = createRng(SEED + seed)
  const tembok: BufferGeometry[] = []
  const pintu: BufferGeometry[] = []
  const nyala: BufferGeometry[] = []
  const poster: BufferGeometry[] = []
  const acak = createRng(SEED + seed + 700)
  const cat = ['#6f86b8', '#a8788f', '#5f938d', '#9c8a6a', '#7c76a8']
  let x = xMulai
  let i = 0
  while (x < xAkhir - 1) {
    const w = Math.min(rng.range(2.7, 3.6), xAkhir - x)
    const h = rng.range(4.6, 6.4)
    const cx = x + w / 2
    const z = -1 + rng.range(-0.12, 0.12)
    tembok.push(paint(uv(place(new BoxGeometry(w - 0.04, h, dalam), [cx, h / 2, z + 1 - dalam / 2]), 1.4), cat[i % cat.length]!))
    tembok.push(paint(uv(place(new BoxGeometry(w + 0.02, 0.16, dalam + 0.3), [cx, h - 0.4, z + 1 - dalam / 2]), 1), '#8b93a8'))
    // Kanopi miring.
    tembok.push(paint(uv(place(new BoxGeometry(w - 0.2, 0.05, 0.95), [cx, 2.62, z + 1.4], [0.3, 0, 0]), 1), rng.pick(['#8c2f2a', '#2f5d8c', '#3b7a4f'])))
    const buka = i % 3 === 1
    if (buka) {
      // Toko masih buka: ruangan hangat di balik etalase.
      nyala.push(paintBy(place(new BoxGeometry(w - 0.8, 2, 0.04), [cx, 1.12, z + 1.0]), (px, py, _pz, out) => {
        const n = noise.noise3(px * 3, py * 2.4, i) * 0.5 + 0.5
        out.set('#ff9a3c').multiplyScalar(0.22 + n * 0.55)
      }))
      for (let k = 0; k < 4; k++) tembok.push(paint(place(new BoxGeometry(0.05, 2.05, 0.06), [cx - (w - 0.8) / 2 + ((w - 0.8) * k) / 3, 1.12, z + 1.05]), '#2a2f42'))
      tembok.push(paint(place(new BoxGeometry(w - 0.8, 0.5, 0.14), [cx, 0.36, z + 1.08]), '#39415c'))
    } else {
      if (trotoar) tempelPoster(poster, acak, cx, z + 1.045, w - 0.7)
      // Rolling door bergelombang.
      for (let k = 0; k < 17; k++) pintu.push(place(new CylinderGeometry(0.066, 0.066, w - 0.7, 6, 1, true), [cx, 0.14 + k * 0.128, z + 0.99], [0, 0, Math.PI / 2], [1, 1, 0.6]))
    }
    // Jendela lantai dua, sebagian menyala.
    for (let k = 0; k < 2; k++) {
      const jx = cx + (k - 0.5) * w * 0.46
      tembok.push(paint(place(new BoxGeometry(0.92, 1.04, 0.06), [jx, 3.7, z + 1.0]), '#c9cfdd'))
      const terang = rng.chance(0.55)
      nyala.push(paint(place(new BoxGeometry(0.78, 0.9, 0.05), [jx, 3.7, z + 1.02]), rng.pick(['#ffb65c', '#ff9d42', '#8fc7ff']), terang ? 0.75 : 0.03))
      tembok.push(paint(place(new BoxGeometry(0.035, 0.92, 0.04), [jx, 3.7, z + 1.05]), '#c9cfdd'))
    }
    x += w
    i++
  }
  if (trotoar) {
    const L = xAkhir - xMulai
    tembok.push(paint(uv(place(new BoxGeometry(L, 0.18, 1.6), [(xMulai + xAkhir) / 2, 0.09, 0.75]), L / 2, 1), '#8b90a0'))
    const n = Math.floor(L / 0.79)
    for (let k = 0; k < n; k++) tembok.push(paint(place(new BoxGeometry(0.76, 0.2, 0.16), [xMulai + 0.4 + k * 0.79, 0.1, 1.6]), k % 2 ? '#d9d9d9' : '#22252e'))
  }
  return [
    { geo: merge(tembok), mat: 'plester' },
    { geo: paint(merge(pintu), '#9aa4b8'), mat: 'plastik' },
    { geo: merge(nyala), mat: 'nyala' },
    ...(poster.length ? [{ geo: merge(poster), mat: 'poster' as const }] : []),
  ]
}

let nomorPoster = 0
/** Satu poster besar dan satu lagi di sebelahnya, agak miring seperti ditempel buru-buru. */
function tempelPoster(ke: BufferGeometry[], rng: Rng, cx: number, z: number, lebar: number) {
  const banyak = lebar > 2.1 ? 2 : 1
  for (let i = 0; i < banyak; i++) {
    const x = cx + (i - (banyak - 1) / 2) * lebar * 0.48 + rng.range(-0.05, 0.05)
    ke.push(place(bidangPoster(nomorPoster++ % JUMLAH_POSTER, rng.range(1.28, 1.42)), [x, 1.2 + rng.range(-0.08, 0.08), z], [0, 0, rng.range(-0.05, 0.05)]))
  }
}

/**
 * Bangunan dengan gang di ujung jalan. `sisi` 1 untuk kanan, -1 untuk kiri.
 * `kota`: rumah bertingkat di sisi jauhnya. Di pantai dan stasiun cukup tembok pekarangan.
 */
export function gang(sisi: 1 | -1, kota: boolean): Part[] {
  const { x0, belok, x1, z0, z1, ujung } = GANG
  const rng = createRng(SEED + 220 + sisi)
  const cat: BufferGeometry[] = []
  const benda: BufferGeometry[] = []
  const nyala: BufferGeometry[] = []
  /** Balok dari sudut ke sudut, dalam ukuran sisi kanan. */
  const balok = (a: V3, b: V3, warna: string, ke = cat, ulang = 1.4, gain = 1) => {
    const n = (i: 0 | 1 | 2) => Math.min(9, Math.ceil((b[i] - a[i]) / 0.75))
    const g = new BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2], n(0), n(1), n(2))
    ke.push(paint(uv(place(g, [(sisi * (a[0] + b[0])) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]), ulang), warna, gain))
  }
  // Rumah di dekat warung, rumah di seberangnya, dan tembok di dalam gang.
  balok([x0, 0, z1], [belok, 5.4, 6], '#a8788f', cat, 1.8)
  balok([x0 - 0.12, 5.4, z1 - 0.12], [belok + 0.1, 5.56, 6], '#8b93a8')
  balok([x0, 0, -11.6], [x1 + 0.6, kota ? 5 : 2.3, z0], '#5f938d', cat, 1.6)
  balok([x0 - 0.1, kota ? 5 : 2.3, -11.6], [x1 + 0.7, kota ? 5.16 : 2.42, z0 + 0.1], '#8b93a8')
  balok([x1, 0, z0], [x1 + 0.6, 4.2, 0], '#b79a6c', cat, 1.8)
  balok([belok, 0, ujung], [x1, 3.4, ujung + 0.4], '#9c8a6a')
  // Cat bawah tembok yang lebih gelap, seperti di sepanjang gang kampung.
  balok([x0 - 0.02, 0, z1 - 0.02], [belok + 0.02, 1.1, 2], '#4c6f9c')
  balok([x0 - 0.02, 0, -11.62], [x1, 1.1, z0 + 0.02], '#3f7a6c')
  balok([x1 - 0.02, 0, z0], [x1 + 0.1, 1.1, ujung], '#8c5a44')
  // Lantai semen gangnya.
  balok([x0, 0, z0], [x1, 0.03, z1], '#8b90a0')
  balok([belok, 0, z1], [x1, 0.03, ujung], '#8b90a0')

  // Gapura dengan nama gang.
  for (const z of [z0 + 0.14, z1 - 0.14]) {
    balok([x0 - 0.3, 0, z - 0.16], [x0 + 0.04, 2.75, z + 0.16], '#d9d3c2', cat, 1)
    balok([x0 - 0.33, 0, z - 0.19], [x0 + 0.05, 0.5, z + 0.19], '#b5402b', cat, 0.6)
    balok([x0 - 0.33, 1.9, z - 0.19], [x0 + 0.05, 2.02, z + 0.19], '#e8b53a', cat, 0.6)
  }
  balok([x0 - 0.32, 2.75, z0 - 0.08], [x0 + 0.06, 3.42, z1 + 0.08], '#b5402b', cat, 0.8)
  balok([x0 - 0.4, 3.42, z0 - 0.18], [x0 + 0.14, 3.52, z1 + 0.18], '#d9d3c2', cat, 0.8)
  const nama = place(bidangGang(sisi > 0 ? 0 : 1, 2.1), [sisi * (x0 - 0.335), 3.085, (z0 + z1) / 2], [0, (-sisi * Math.PI) / 2, 0])

  // Pintu dan jendela rumah di dinding ujung, yang kelihatan dari mulut gang.
  balok([x1 - 0.05, 0.03, -7.95], [x1 + 0.05, 2.1, -7.05], '#6b3a22', cat, 0.6)
  balok([x1 - 0.07, 1.05, -7.2], [x1 + 0.02, 1.13, -7.13], '#e8b53a', benda)
  balok([x1 - 0.06, 1.05, -6.75], [x1 + 0.05, 2.05, -5.95], '#dfe3ea', benda)
  balok([x1 - 0.08, 1.12, -6.68], [x1 + 0.05, 1.98, -6.02], '#ffad55', nyala, 1, 0.8)
  balok([x1 - 0.1, 1.12, -6.37], [x1, 1.98, -6.33], '#dfe3ea', benda)
  // Jendela di rumah yang menghadap jalan.
  for (const [z, terang] of [[-4.6, true], ...(kota ? [[-9.9, false] as const] : [])] as const) {
    balok([x0 - 0.05, 3.55, z - 0.5], [x0 + 0.05, 4.65, z + 0.5], '#c9cfdd', benda)
    balok([x0 - 0.07, 3.62, z - 0.43], [x0 + 0.05, 4.58, z + 0.43], terang ? '#ffb65c' : '#8fc7ff', nyala, 1, terang ? 0.75 : 0.05)
    balok([x0 - 0.09, 3.62, z - 0.02], [x0, 4.58, z + 0.02], '#c9cfdd', benda)
  }
  // Lampu gang di tembok.
  balok([x1 - 0.22, 2.42, -7.02], [x1, 2.48, -6.98], '#3a4157', benda)
  nyala.push(paint(place(new SphereGeometry(0.085, 10, 8), [sisi * (x1 - 0.22), 2.36, -7]), '#ffd9a0', 3))

  // Jemuran melintang, dan pot di mulut gang.
  balok([x0 + 1.05, 3.3, z0], [x0 + 1.065, 3.315, z1], '#1c1f2b', benda)
  const kain = ['#e8b53a', '#d9563a', '#e9e2cf', '#4f9fc4']
  for (let i = 0; i < 4; i++) balok([x0 + 1.05, 3.31 - rng.range(0.42, 0.62), z0 + 0.28 + i * 0.5], [x0 + 1.07, 3.32, z0 + 0.28 + i * 0.5 + rng.range(0.3, 0.42)], kain[i]!, cat, 0.4)
  for (const [x, z, r] of [[x0 - 0.35, z1 + 0.45, 0.16], [x0 - 0.3, z1 + 0.95, 0.12]] as const) {
    benda.push(paint(place(new CylinderGeometry(r, r * 0.72, r * 1.8, 10), [sisi * x, r * 0.9, z]), '#b8552f'))
    for (let k = 0; k < 7; k++) benda.push(paint(place(new ConeGeometry(r * 0.3, r * 3, 4), [sisi * x + Math.cos(k * 0.9) * r * 0.5, r * 2.8, z + Math.sin(k * 0.9) * r * 0.5], [Math.sin(k * 0.9) * 0.5, 0, -Math.cos(k * 0.9) * 0.5]), k % 2 ? '#3f8a3c' : '#5aa84a'))
  }
  /** Cahaya lampu gangnya dicat langsung ke warna tembok, jadi tidak perlu lampu sungguhan yang bikin berat. */
  const terangi = (g: BufferGeometry) => {
    const p = g.getAttribute('position')
    const w = g.getAttribute('color')
    for (let i = 0; i < p.count; i++) {
      const dekat = Math.exp(-((Math.abs(p.getX(i)) - x1) ** 2 + (p.getY(i) - 2.1) ** 2 + (p.getZ(i) + 7) ** 2) / 5)
      const dekatGapura = Math.exp(-((Math.abs(p.getX(i)) - x0) ** 2 + (p.getY(i) - 2.4) ** 2 + (p.getZ(i) + 7) ** 2) / 3.5)
      const k = dekat * 7 + dekatGapura * 3
      w.setXYZ(i, w.getX(i) * (1 + k), w.getY(i) * (1 + k * 0.72), w.getZ(i) * (1 + k * 0.42))
    }
    return g
  }
  return [
    { geo: terangi(merge(cat)), mat: 'plester' },
    { geo: terangi(merge(benda)), mat: 'plastik' },
    { geo: merge(nyala), mat: 'nyala' },
    { geo: terangi(merge([nama])), mat: 'poster' },
  ]
}

/** Isi dinding samping ruko yang menghadap warung: jendela, AC, pipa, dan poster. Mukanya ke +x. */
export function dindingSamping(panjang: number, seed: number): Part[] {
  const rng = createRng(SEED + seed)
  const cat: BufferGeometry[] = [paint(uv(place(new BoxGeometry(0.05, 1.15, panjang), [0.02, 0.575, panjang / 2]), panjang / 2, 0.6), '#4c8f8a')]
  cat.push(paint(uv(place(new BoxGeometry(0.07, 0.07, panjang), [0.03, 1.17, panjang / 2]), 2, 0.1), '#e2d3ae'))
  const benda: BufferGeometry[] = []
  const nyala: BufferGeometry[] = []
  for (const [i, z] of [1.5, 4.4, 7.2].entries()) {
    const terang = i !== 1
    cat.push(paint(place(new BoxGeometry(0.08, 1.16, 1.3), [0.02, 2.45, z]), '#dfe3ea'))
    nyala.push(paint(place(new BoxGeometry(0.09, 1, 1.14), [0.025, 2.45, z]), '#ffad55', terang ? 0.8 : 0.05))
    for (const dz of [-0.28, 0, 0.28]) benda.push(paint(place(new BoxGeometry(0.02, 1.02, 0.03), [0.085, 2.45, z + dz]), '#3a4157'))
    benda.push(paint(place(new BoxGeometry(0.3, 0.05, 1.5), [0.16, 3.16, z], [0, 0, -0.25]), rng.pick(['#b8452f', '#3f7fb8'])))
    if (z > panjang - 2) continue
    // AC di antara jendela.
    const az = z + 1.42
    benda.push(paint(place(box(0.3, 0.52, 0.78, 0.03, 2), [0.17, 2.75, az]), '#dcdcd4'))
    benda.push(paint(place(new CylinderGeometry(0.19, 0.19, 0.02, 22), [0.325, 2.75, az], [0, 0, Math.PI / 2]), '#4a4f5c'))
  }
  for (const z of [0.35, panjang - 0.3]) benda.push(paint(place(new CylinderGeometry(0.055, 0.055, 5, 10), [0.08, 2.5, z]), '#a9b0ba'))
  // Poster bekas tempelan.
  for (let i = 0; i < 9; i++) {
    const z = 2.7 + (i % 5) * 0.52 + rng.range(-0.04, 0.04) + (i > 4 ? 2.4 : 0)
    cat.push(paint(place(new BoxGeometry(0.012, 0.56, 0.4), [0.052, 1.6 + rng.range(-0.05, 0.05), z], [rng.range(-0.05, 0.05), 0, 0]), rng.pick(['#e8b53a', '#d9563a', '#e9e2cf', '#4f9fc4', '#7fb356'])))
  }
  return [
    { geo: merge(cat), mat: 'plester' },
    { geo: merge(benda), mat: 'plastik' },
    { geo: merge(nyala), mat: 'nyala' },
  ]
}

/** Tiang listrik dengan kabel semrawut, plus lampu jalan. */
export function tiangListrik(): Part[] {
  const beton: BufferGeometry[] = []
  const kabel: BufferGeometry[] = []
  const lampu: BufferGeometry[] = []
  const rng = createRng(SEED + 210)
  const tiang = TIANG_LISTRIK.map((t) => t.x)
  /** Kabelnya diteruskan ke atap rumah di kedua ujung jalan. */
  const ujungKabel = [-GANG.x1, ...tiang, GANG.x1]
  const zt = TIANG_LISTRIK[0]!.z
  for (const x of tiang) {
    beton.push(paint(uv(place(lathe([[0.1, 0], [0.085, 3], [0.07, 6.6], [0, 6.62]], 16), [x, 0, zt]), 0.5, 4), '#a7a9ad'))
    beton.push(paint(place(box(1.1, 0.07, 0.07, 0.01, 1), [x, 5.7, zt]), '#6a6d75'))
    beton.push(paint(tube([[x, 4.9, zt], [x + 0.1, 5.2, zt + 0.5], [x + 0.12, 5.2, zt + 1.05]], 0.028, 14, 7), '#6a6d75'))
    lampu.push(paint(place(box(0.2, 0.05, 0.34, 0.02, 2), [x + 0.12, 5.14, zt + 1.1]), '#ffc88a', 6))
  }
  const kabelAntar = (a: V3, b: V3, kendur: number, r = 0.014) => {
    const pts: V3[] = []
    for (let i = 0; i <= 8; i++) {
      const t = i / 8
      pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * kendur, a[2] + (b[2] - a[2]) * t])
    }
    kabel.push(paint(tube(pts, r, 22, 5), '#05060a'))
  }
  for (let i = 0; i < ujungKabel.length - 1; i++) {
    for (let k = 0; k < 6; k++) {
      const dx = -0.5 + k * 0.2
      kabelAntar([ujungKabel[i]! + dx, 5.7 - (k % 3) * 0.35, zt], [ujungKabel[i + 1]! + dx, 5.7 - (k % 3) * 0.35, zt], rng.range(0.25, 0.8))
    }
  }
  // Gulungan kabel di tiang tengah.
  for (let k = 0; k < 4; k++) {
    const pts: V3[] = []
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.28
      const r = 0.2 + k * 0.03 + rng.range(-0.02, 0.02)
      pts.push([tiang[1]! + Math.cos(a) * r, 5.05 + Math.sin(a) * r, zt + 0.12 + k * 0.012])
    }
    kabel.push(paint(tube(pts, 0.012, 36, 5, true), '#05060a'))
  }
  return [
    { geo: merge(beton), mat: 'plester' },
    { geo: merge(kabel), mat: 'plastik' },
    { geo: merge(lampu), mat: 'nyala' },
  ]
}

/** Gerobak di seberang jalan, isi latar supaya jalannya hidup. */
export function gerobak(): Part[] {
  const cat: BufferGeometry[] = [
    paint(place(box(1.5, 0.75, 0.7, 0.03), [0, 0.86, 0]), '#2e9bb3'),
    paint(place(box(1.52, 0.1, 0.72, 0.02), [0, 0.98, 0]), '#f2c230'),
    paint(place(box(1.75, 0.07, 0.95, 0.02), [0, 2.08, 0]), '#d23b2a'),
  ]
  for (const x of [-0.7, 0.7]) for (const z of [-0.3, 0.3]) cat.push(paint(place(new CylinderGeometry(0.022, 0.022, 0.9, 8), [x, 1.65, z]), '#e8e8e8'))
  const roda: BufferGeometry[] = []
  for (const x of [-0.42, 0.42]) roda.push(paint(place(lathe([[0.2, -0.035], [0.27, -0.03], [0.285, 0], [0.27, 0.03], [0.2, 0.035]], 26), [x, 0.29, 0.36], [Math.PI / 2, 0, 0]), '#16181f'))
  const lampu = paint(place(box(1.1, 0.045, 0.06, 0.02), [0, 1.98, 0.3]), '#e8f3ff', 3)
  const etalase = paintBy(place(box(1.3, 0.5, 0.5, 0.02), [0, 1.52, 0]), (_x, y, _z, out) => out.copy(new Color('#ffb35c')).multiplyScalar(0.25 + (y - 1.27) * 1.1))
  return [
    { geo: merge([...cat, ...roda]), mat: 'plastik' },
    { geo: merge([lampu, etalase]), mat: 'nyala' },
  ]
}
