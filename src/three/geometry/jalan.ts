import { BoxGeometry, BufferGeometry, Color, CylinderGeometry } from 'three'
import { SEED } from '../../config'
import { TIANG_LISTRIK } from '../../game/peta'
import { createNoise } from '../../lib/noise'
import { createRng, type Rng } from '../../lib/rng'
import { bidangPoster, JUMLAH_POSTER } from '../textures/poster'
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
    const sisa = xAkhir - x
    const pilihan = rng.range(2.7, 3.6)
    // Toko terakhir pas sampai ujung: tidak menyisakan celah dan tidak ada toko yang kekecilan.
    const w = sisa - pilihan >= 2.7 ? pilihan : sisa > 4.4 ? sisa / 2 : sisa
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
  /** Kabelnya diteruskan sampai lewat rumah-rumah di gang. */
  const ujungKabel = [-24, ...tiang, 24]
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
