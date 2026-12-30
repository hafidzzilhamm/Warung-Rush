import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Euler,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Quaternion,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type ColorRepresentation,
  type Curve,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { MaterialName } from '../materials'

export type V3 = readonly [number, number, number]

/** Sepotong model: satu geometri gabungan untuk satu material. */
export interface Part {
  geo: BufferGeometry
  mat: MaterialName
}

const m4 = new Matrix4()
const q = new Quaternion()
const e = new Euler()
const c = new Color()

/** Pindah, putar, dan skala geometri langsung di datanya, supaya bisa digabung. */
export function place(geo: BufferGeometry, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: number | V3 = 1) {
  const s = typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale)
  m4.compose(new Vector3(...pos), q.setFromEuler(e.set(...rot)), s)
  return geo.applyMatrix4(m4)
}

/** Beberapa model yang tidak pernah bergerak digabung per material, jadi seluruhnya cukup beberapa draw call. */
export function satukan(daftar: readonly { parts: readonly Part[]; pos?: V3; putar?: number }[]): Part[] {
  const kelompok = new Map<MaterialName, BufferGeometry[]>()
  for (const { parts, pos, putar = 0 } of daftar) for (const p of parts) kelompok.set(p.mat, [...(kelompok.get(p.mat) ?? []), place(p.geo.clone(), pos, [0, putar, 0])])
  return [...kelompok].map(([mat, geo]) => ({ geo: merge(geo), mat }))
}

/** Warna rata. `gain` > 1 dipakai untuk benda yang menyala. */
export function paint(geo: BufferGeometry, color: ColorRepresentation, gain = 1) {
  c.set(color)
  return paintBy(geo, (_x, _y, _z, out) => out.setRGB(c.r * gain, c.g * gain, c.b * gain))
}

/** Warna per vertex berdasarkan posisinya. */
export function paintBy(geo: BufferGeometry, fn: (x: number, y: number, z: number, out: Color) => void) {
  const p = geo.getAttribute('position')
  const arr = new Float32Array(p.count * 3)
  const out = new Color()
  for (let i = 0; i < p.count; i++) {
    fn(p.getX(i), p.getY(i), p.getZ(i), out)
    arr[i * 3] = out.r
    arr[i * 3 + 1] = out.g
    arr[i * 3 + 2] = out.b
  }
  geo.setAttribute('color', new BufferAttribute(arr, 3))
  return geo
}

export function uv(geo: BufferGeometry, su: number, sv = su, ou = 0, ov = 0) {
  const a = geo.getAttribute('uv')
  for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * su + ou, a.getY(i) * sv + ov)
  return geo
}

/** Geser tiap vertex, lalu hitung ulang normalnya. */
export function deform(geo: BufferGeometry, fn: (v: Vector3) => void) {
  const p = geo.getAttribute('position')
  const v = new Vector3()
  for (let i = 0; i < p.count; i++) {
    fn(v.fromBufferAttribute(p, i))
    p.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  return geo
}

/** Gabung banyak geometri jadi satu draw call. Atribut yang belum ada diisi dulu. */
export function merge(list: BufferGeometry[]): BufferGeometry {
  const ready = list.map((g) => {
    const n = g.getAttribute('position').count
    if (!g.getAttribute('normal')) g.computeVertexNormals()
    if (!g.getAttribute('uv')) g.setAttribute('uv', new BufferAttribute(new Float32Array(n * 2), 2))
    if (!g.getAttribute('color')) paint(g, '#ffffff')
    if (!g.index) g.setIndex([...Array(n).keys()])
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name)
    g.clearGroups()
    return g
  })
  const out = mergeGeometries(ready)
  if (!out) throw new Error('Geometri gagal digabung')
  for (const g of list) g.dispose()
  return out
}

/** Benda putar dari profil [jari-jari, tinggi]. */
export function lathe(profile: readonly (readonly [number, number])[], segments = 40) {
  return new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segments)
}

export function tube(points: readonly V3[], radius: number, segments = 24, radial = 8, closed = false) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed)
  return new TubeGeometry(curve, segments, radius, radial, closed)
}

/** Tabung yang tebalnya berubah sepanjang kurva: lengan, kaki, cabai. */
export function limb(curve: Curve<Vector3>, radius: (t: number) => number, segments = 14, radial = 14) {
  const geo = new TubeGeometry(curve, segments, 1, radial)
  const p = geo.getAttribute('position')
  const center = new Vector3()
  const v = new Vector3()
  for (let i = 0; i <= segments; i++) {
    curve.getPointAt(i / segments, center)
    const r = radius(i / segments)
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j
      v.fromBufferAttribute(p, k).sub(center).multiplyScalar(r).add(center)
      p.setXYZ(k, v.x, v.y, v.z)
    }
  }
  geo.computeVertexNormals()
  return geo
}

export const curve = (...points: V3[]) => new CatmullRomCurve3(points.map((p) => new Vector3(...p)))

export const ball = (r: number, w = 20, h = 14) => new SphereGeometry(r, w, h)

export const box = (w: number, h: number, d: number, r = 0.01, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, r)

export function roundedRect(w: number, h: number, r: number) {
  const x = w / 2
  const y = h / 2
  const s = new Shape()
  s.moveTo(-x + r, -y)
  s.lineTo(x - r, -y)
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x, y - r)
  s.absarc(x - r, y - r, r, 0, Math.PI / 2, false)
  s.lineTo(-x + r, y)
  s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(-x, -y + r)
  s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
  return s
}

/** Ekstrusi yang direbahkan: bentuk di bidang XZ, tebal ke arah Y. */
export function slab(shape: Shape, depth: number, bevel = 0.004, bevelSegments = 2) {
  const geo = new ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments, curveSegments: 10 })
  return geo.rotateX(-Math.PI / 2)
}
