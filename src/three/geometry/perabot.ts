import { BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, PlaneGeometry, TorusGeometry } from 'three'
import { SEED } from '../../config'
import { DAPUR, KASIR, MEJA_MAKAN } from '../../game/peta'
import { lerp, smoothstep } from '../../lib/noise'
import { createRng } from '../../lib/rng'
import { ball, box, lathe, merge, paint, paintBy, place, tube, uv, type Part } from './helpers'

/** Daun meja dari papan terpisah, ada celah dan beda tinggi sedikit. Pusat di permukaan atas. */
function papan(lebar: number, dalam: number, tebal: number, jumlah: number, seed: number) {
  const rng = createRng(SEED + seed)
  const hasil: BufferGeometry[] = []
  for (let i = 0; i < jumlah; i++) {
    const w = dalam / jumlah
    const g = box(lebar + rng.range(-0.02, 0.02), tebal, w - 0.007, 0.01, 2)
    // UV dari posisi: satu papan persis satu papan di tekstur.
    const p = g.getAttribute('position')
    const n = g.getAttribute('normal')
    const t = g.getAttribute('uv')
    const geser = rng.next()
    const baris = (i * 3 + 1) % 4
    for (let k = 0; k < p.count; k++) {
      const lintang = Math.abs(n.getY(k)) > 0.5 ? p.getZ(k) / w + 0.5 : p.getY(k) / tebal + 0.5
      t.setXY(k, p.getX(k) * 0.42 + geser, (baris + 0.06 + lintang * 0.88) / 4)
    }
    place(g, [0, -tebal / 2 + rng.range(-0.002, 0.002), -dalam / 2 + w * (i + 0.5)])
    hasil.push(paint(g, new Color('#ffffff').multiplyScalar(rng.range(0.82, 1.08))))
  }
  return hasil
}

export function mejaMakan(): Part[] {
  const { lebar, dalam, tinggi } = MEJA_MAKAN
  const kaki: BufferGeometry[] = []
  for (const x of [-1, 1]) for (const z of [-1, 1]) kaki.push(uv(place(new BoxGeometry(0.055, tinggi - 0.04, 0.055), [x * (lebar / 2 - 0.07), (tinggi - 0.04) / 2, z * (dalam / 2 - 0.07)]), 0.2))
  for (const z of [-1, 1]) kaki.push(uv(place(new BoxGeometry(lebar - 0.16, 0.06, 0.025), [0, tinggi - 0.075, z * (dalam / 2 - 0.07)]), 0.5, 0.2))
  return [
    { geo: place(merge(papan(lebar, dalam, 0.045, 4, 1)), [0, tinggi, 0]), mat: 'meja' },
    { geo: paint(merge(kaki), '#a98b70'), mat: 'kayu' },
  ]
}

/** Konter dapur dan kasir: daun meja papan, badan kayu dicat, garis kuning. */
function konter(lebar: number, dalam: number, tinggi: number, cat: string, seed: number): Part[] {
  const badan: BufferGeometry[] = [paint(uv(place(new BoxGeometry(lebar - 0.08, tinggi - 0.05, dalam - 0.08), [0, (tinggi - 0.05) / 2, 0]), lebar * 0.4, 0.5), cat)]
  const n = Math.round(lebar / 0.42)
  for (let i = 0; i <= n; i++) {
    const x = -lebar / 2 + 0.06 + (i / n) * (lebar - 0.12)
    for (const s of [-1, 1]) badan.push(paint(place(new BoxGeometry(0.035, tinggi - 0.06, 0.02), [x, (tinggi - 0.05) / 2, (s * (dalam - 0.07)) / 2]), new Color(cat).multiplyScalar(0.7)))
  }
  for (const s of [-1, 1]) badan.push(paint(place(new BoxGeometry(lebar - 0.05, 0.07, 0.025), [0, tinggi - 0.09, (s * (dalam - 0.06)) / 2]), '#e9b53a'))
  return [
    { geo: place(merge(papan(lebar, dalam, 0.05, Math.max(3, Math.round(dalam / 0.2)), seed)), [0, tinggi, 0]), mat: 'meja' },
    { geo: merge(badan), mat: 'plastik' },
  ]
}
export const konterDapur = () => konter(DAPUR.lebar, DAPUR.dalam, DAPUR.tinggi, '#2f8f86', 2)
export const konterKasir = () => konter(KASIR.lebar, KASIR.dalam, KASIR.tinggi, '#c8432c', 3)

/** Mesin kasir jadul, layar menghadap penjual (+z). */
export function mesinKasir(): Part[] {
  const g = [
    paint(place(box(0.4, 0.11, 0.36, 0.015), [0, 0.055, 0]), '#e9e2cf'),
    paint(place(box(0.38, 0.12, 0.2, 0.02), [0, 0.16, -0.04], [0.35, 0, 0]), '#d8cfb8'),
    paint(place(box(0.06, 0.12, 0.05, 0.01), [0.1, 0.27, -0.1]), '#8c8674'),
    paint(place(box(0.26, 0.11, 0.05, 0.012), [0.1, 0.35, -0.1], [-0.15, 0, 0]), '#2a2d33'),
    paint(place(box(0.08, 0.02, 0.012, 0.004), [0, 0.055, 0.185]), '#3a3a3a'),
  ]
  for (let i = 0; i < 12; i++) g.push(paint(place(box(0.045, 0.018, 0.032, 0.005, 1), [-0.13 + (i % 4) * 0.06, 0.235 - Math.floor(i / 4) * 0.018, -0.035 + Math.floor(i / 4) * 0.048], [0.35, 0, 0]), i === 11 ? '#3fae5a' : '#fffaf0'))
  return [
    { geo: merge(g), mat: 'plastik' },
    { geo: paint(place(new PlaneGeometry(0.21, 0.065), [0.1, 0.354, -0.0735], [-0.15, 0, 0]), '#3dff8a', 0.75), mat: 'lampu' },
  ]
}

/** Dispenser es teh: tabung kaca besar berisi teh, keran di sisi pemain (-z). */
export function dispenserTeh(): Part[] {
  const teh = paintBy(place(lathe([[0, 0], [0.135, 0], [0.135, 0.25], [0, 0.25]], 28), [0, 0.2, 0]), (_x, y, _z, out) => out.set('#4a1402').lerp(new Color('#a8420a'), smoothstep(0.2, 0.45, y)))
  const kaca = place(lathe([[0, 0], [0.15, 0], [0.152, 0.34], [0.14, 0.36]], 32), [0, 0.185, 0])
  const plastik = [
    paint(place(lathe([[0, 0], [0.17, 0], [0.17, 0.02], [0.15, 0.03], [0.15, 0.15], [0.17, 0.17], [0.17, 0.185], [0, 0.185]], 32), [0, 0, 0]), '#2f7fe0'),
    paint(place(lathe([[0.158, 0], [0.16, 0.03], [0.06, 0.05], [0.03, 0.08], [0, 0.085]], 32), [0, 0.54, 0]), '#2f7fe0'),
    paint(place(box(0.03, 0.03, 0.09, 0.006), [0, 0.225, -0.18]), '#e8e8e8'),
    paint(place(box(0.022, 0.05, 0.022, 0.006), [0, 0.255, -0.205]), '#e2382b'),
  ]
  return [
    { geo: teh, mat: 'cairan' },
    { geo: merge(plastik), mat: 'plastik' },
    { geo: kaca, mat: 'kaca' },
  ]
}

/** Termos kopi loreng merah. */
export function termos(): Part[] {
  const g = paintBy(lathe([[0, 0], [0.1, 0], [0.105, 0.01], [0.105, 0.3], [0.085, 0.36], [0.055, 0.385], [0.055, 0.42], [0.06, 0.425], [0.06, 0.48], [0, 0.49]], 32), (x, y, z, out) => {
    const loreng = Math.sin(Math.atan2(x, z) * 4 + y * 34) > 0.35
    out.set(y > 0.37 ? '#f1ead8' : loreng ? '#f4c542' : '#c3211a')
  })
  const gagang = paint(tube([[0.1, 0.3, 0], [0.165, 0.27, 0], [0.17, 0.17, 0], [0.105, 0.12, 0]], 0.012, 16, 7), '#1c1c1c')
  return [{ geo: merge([g, gagang]), mat: 'plastik' }]
}

/** Etalase kaca kecil untuk gorengan. */
export function etalase(): Part[] {
  const w = 0.78
  const d = 0.46
  const h = 0.42
  const rangka: BufferGeometry[] = [paint(place(new BoxGeometry(w, 0.025, d), [0, 0.0125, 0]), '#dddddd')]
  const atap = paint(place(box(w + 0.04, 0.03, d + 0.04, 0.012, 2), [0, h, 0]), '#d8432c')
  for (const x of [-1, 1]) for (const z of [-1, 1]) rangka.push(paint(place(new BoxGeometry(0.02, h, 0.02), [(x * (w - 0.02)) / 2, h / 2, (z * (d - 0.02)) / 2]), '#dddddd'))
  const kaca = merge([place(new PlaneGeometry(w, h), [0, h / 2, d / 2]), place(new PlaneGeometry(d, h), [w / 2, h / 2, 0], [0, Math.PI / 2, 0]), place(new PlaneGeometry(d, h), [-w / 2, h / 2, 0], [0, Math.PI / 2, 0])])
  return [
    { geo: merge(rangka), mat: 'logam' },
    { geo: atap, mat: 'plastik' },
    { geo: paint(place(new BoxGeometry(w - 0.12, 0.012, 0.025), [0, h - 0.022, -0.05]), '#ffcf8f', 2.6), mat: 'lampu' },
    { geo: kaca, mat: 'kaca' },
  ]
}

/** Bekas makan: piring kosong, sisa nasi, dan gelas. */
export function piringKotor(): Part[] {
  const piring = paint(uv(lathe([[0, 0.004], [0.08, 0.004], [0.092, 0], [0.135, 0.016], [0.165, 0.034], [0.163, 0.0395], [0.13, 0.023], [0.1, 0.013], [0, 0.011]], 36), 2), '#fbf6ea')
  const rng = createRng(SEED + 160)
  const sisa: BufferGeometry[] = [paint(place(ball(1, 14, 6), [0.02, 0.011, -0.01], [0, 0, 0], [0.075, 0.004, 0.055]), '#8a4a14')]
  for (let i = 0; i < 16; i++) sisa.push(paint(place(ball(0.007, 5, 4), [rng.range(-0.09, 0.09), 0.018, rng.range(-0.08, 0.08)], [0, rng.next() * 6, 0], [1.6, 0.8, 1]), '#e0a050'))
  const sendok = [-0.02, 0.025].map((z) => merge([paint(place(new BoxGeometry(0.15, 0.004, 0.009), [0.04, 0.036, z], [0, 0.4, 0.12]), '#dddddd'), paint(place(ball(1, 8, 6), [-0.045, 0.026, z + 0.03], [0, 0.4, 0], [0.024, 0.004, 0.014]), '#dddddd')]))
  return [
    { geo: piring, mat: 'keramik' },
    { geo: merge(sisa), mat: 'makanan' },
    { geo: merge(sendok), mat: 'logam' },
  ]
}

/** Dudukan nomor meja dari kayu, dua muka. */
export const dudukanNomor = (): Part[] => [{ geo: paint(uv(merge([place(box(0.15, 0.13, 0.014, 0.006, 1), [0, 0.075, -0.012], [0.14, 0, 0]), place(box(0.15, 0.13, 0.014, 0.006, 1), [0, 0.075, 0.012], [-0.14, 0, 0])]), 0.3), '#7a4a26'), mat: 'kayu' }]

/** Tembok belakang warung dengan genteng di atasnya. */
export function tembokBelakang(lebar: number): Part[] {
  const g: BufferGeometry[] = [paint(uv(place(new BoxGeometry(lebar, 1.6, 0.16), [0, 0.8, 0]), lebar / 2, 0.8), '#d49a78')]
  g.push(paint(uv(place(new BoxGeometry(lebar, 0.45, 0.18), [0, 0.225, 0]), lebar / 2, 0.3), '#3f6f78'))
  const genteng: BufferGeometry[] = []
  const n = Math.round(lebar / 0.2)
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) genteng.push(place(new CylinderGeometry(0.07, 0.085, 0.24, 7, 1, true, -Math.PI / 2, Math.PI), [-lebar / 2 + 0.1 + i * 0.2, 1.64, s * 0.09], [s * 1.15, 0, 0]))
  return [
    { geo: merge(g), mat: 'plester' },
    { geo: paint(merge(genteng), '#9c4a30'), mat: 'terpal' },
  ]
}

/** Lantai tegel. Di bawah tenda tepinya bergerigi dan makin kusam, di ruko rata sampai tembok. */
export function lantai(lebar: number, dalam: number, warna = '#d8cabb', rata = false): Part[] {
  const NX = 28
  const NZ = 24
  const g = new PlaneGeometry(lebar, dalam, NX, NZ).rotateX(-Math.PI / 2)
  const rng = createRng(SEED + 170)
  const p = g.getAttribute('position') as BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const tepi = !rata && Math.abs(p.getX(i)) > lebar / 2 - 0.01 || !rata && Math.abs(p.getZ(i)) > dalam / 2 - 0.01
    if (tepi) p.setXYZ(i, p.getX(i) * rng.range(0.985, 1), -0.03, p.getZ(i) * rng.range(0.985, 1))
  }
  g.computeVertexNormals()
  return [{ geo: paintBy(uv(g, lebar / 2, dalam / 2), (x, _y, z, out) => out.set(warna).multiplyScalar(lerp(1, rata ? 0.9 : 0.6, smoothstep(0.75, 1, Math.max(Math.abs(x) / (lebar / 2), Math.abs(z) / (dalam / 2)))))), mat: 'tegel' }]
}

/** Panah penunjuk tujuan dan cincin di lantai. */
export const panah = () => paint(merge([place(new ConeGeometry(0.15, 0.24, 4), [0, 0.12, 0], [Math.PI, Math.PI / 4, 0]), place(new BoxGeometry(0.095, 0.16, 0.095), [0, 0.31, 0])]), '#ff9500', 1.25)
export const cincin = () => paint(place(new TorusGeometry(0.42, 0.022, 6, 44), [0, 0.03, 0], [Math.PI / 2, 0, 0]), '#ff9500', 1.15)

