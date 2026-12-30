import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, Matrix4, MeshBasicMaterial, MeshStandardMaterial, Object3D, Shape, type BufferGeometry, type Group, type InstancedMesh, type Material } from 'three'
import type { MenuId } from '../../config'
import { DAPUR, KASIR, MEJA_MAKAN } from '../../game/peta'
import { ID_OJEK, type Kejadian } from '../../game/sim'
import { dengarKejadian, dunia, posSajian } from '../../store/game'
import { getMakanan } from '../geometry/makanan'
import { Model } from './Model'

const LAMA_TERBANG = 0.36

/** Membesar dari nol dengan sedikit pantulan. `tunda` menunggu makanannya selesai terbang. */
export function Muncul({ tunda = LAMA_TERBANG, children }: { tunda?: number; children: ReactNode }) {
  const ref = useRef<Group>(null)
  const umur = useRef(-tunda)
  useFrame((_, dt) => {
    if (umur.current >= 1) return
    umur.current = Math.min(1, umur.current + Math.min(dt, 0.1) * (umur.current < 0 ? 1 : 4.5))
    const u = Math.max(0, umur.current) - 1
    ref.current!.scale.setScalar(Math.max(0.001, 1 + 2.7 * u ** 3 + 1.7 * u ** 2))
  })
  return (
    <group ref={ref} scale={0.001}>
      {children}
    </group>
  )
}

type Titik3 = [number, number, number]

const pembawa = (siapa: string) => (siapa === 'pemain' ? dunia.sim.pemain : dunia.sim.karyawan.find((k) => k.id === siapa))

/** Titik di atas nampan orangnya, ikut bergerak selama dia jalan. */
function posNampan(siapa: string, out: Titik3) {
  const p = pembawa(siapa)
  if (!p) return
  out[0] = p.pos.x + Math.sin(p.arah) * 0.42
  out[1] = 1.02
  out[2] = p.pos.z + Math.cos(p.arah) * 0.42
}

interface Penerbangan {
  id: number
  menu: MenuId
  dari: Titik3
  ke: Titik3
  /** Tujuannya nampan orang ini, bukan titik tetap. */
  siapa?: string
}

function Satu({ p, onSelesai }: { p: Penerbangan; onSelesai(id: number): void }) {
  const ref = useRef<Group>(null)
  const umur = useRef(0)
  useFrame((_, dt) => {
    umur.current += Math.min(dt, 0.1) / LAMA_TERBANG
    if (umur.current >= 1) {
      ref.current!.visible = false
      return onSelesai(p.id)
    }
    if (p.siapa) posNampan(p.siapa, p.ke)
    const u = umur.current * umur.current * (3 - 2 * umur.current)
    const { dari: a, ke: b } = p
    ref.current!.position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + Math.sin(u * Math.PI) * 0.42, a[2] + (b[2] - a[2]) * u)
    ref.current!.rotation.y = u * Math.PI * 2
  })
  return (
    <group ref={ref} position={p.dari}>
      <Model parts={getMakanan(p.menu)} cast={false} scale={0.8} />
    </group>
  )
}

let nomor = 0

/** Makanan melayang dari dapur ke nampan, dan dari nampan ke meja. */
export function MakananTerbang() {
  const [daftar, setDaftar] = useState<Penerbangan[]>([])
  useEffect(
    () =>
      dengarKejadian((k) => {
        const nampan: Titik3 = [0, 1, 0]
        if (k.jenis === 'ambil') {
          posNampan(k.siapa, nampan)
          setDaftar((d) => [...d, { id: nomor++, menu: k.menu, dari: [k.pos.x, DAPUR.tinggi + 0.12, DAPUR.z - 0.15], ke: nampan, siapa: k.siapa }])
        } else if (k.jenis === 'saji') {
          const p = dunia.sim.pelanggan.find((x) => x.id === k.pelanggan)
          posNampan(k.siapa, nampan)
          // Pesanan ojek masuk ke kotak di belakang motornya.
          if (k.pelanggan === ID_OJEK) return setDaftar((d) => [...d, { id: nomor++, menu: k.menu, dari: nampan, ke: [k.pos.x + 0.78, 1.25, k.pos.z] }])
          if (!p) return
          setDaftar((d) => [...d, { id: nomor++, menu: k.menu, dari: nampan, ke: posSajian(dunia.sim, p, k.item) }])
        }
      }),
    [],
  )
  const selesai = (id: number) => setDaftar((d) => d.filter((x) => x.id !== id))
  return daftar.map((p) => <Satu key={p.id} p={p} onSelesai={selesai} />)
}

interface Butir {
  umur: number
  lama: number
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  putar: number
  besar: number
}

interface Jenis {
  jumlah: number
  berat: number
  geo: () => BufferGeometry
  mat: () => Material
  /** Berapa butir yang keluar untuk satu kejadian, dan dari mana. */
  dari(k: Kejadian): { n: number; pos: Titik3 } | null
  tembak(b: Butir): void
  /** Besar butir sepanjang umurnya, 0..1. */
  ukuran(u: number): number
}

const acak = (a: number, b: number) => a + Math.random() * (b - a)

function geoBintang() {
  const s = new Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.045 : 0.1
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
  }
  return new ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }).translate(0, 0, -0.01)
}

const JENIS: Jenis[] = [
  // Koin waktu dibayar dan dapat tip.
  {
    jumlah: 40,
    berat: 7.5,
    geo: () => new CylinderGeometry(0.08, 0.08, 0.02, 20).rotateX(Math.PI / 2),
    mat: () => new MeshStandardMaterial({ color: '#ffc531', metalness: 0.35, roughness: 0.3, emissive: '#c47a00', emissiveIntensity: 0.7 }),
    dari: (k) => (k.jenis === 'bayar' ? { n: 8, pos: [KASIR.x - 0.3, KASIR.tinggi + 0.3, KASIR.z] } : k.jenis === 'ojek' ? { n: 10, pos: [k.pos.x, 1.3, k.pos.z] } : k.jenis === 'tip' ? { n: 4, pos: [k.pos.x, MEJA_MAKAN.tinggi + 0.15, k.pos.z] } : null),
    tembak: (b) => Object.assign(b, { vx: acak(-0.9, 0.9), vy: acak(2.2, 3.5), vz: acak(-0.7, 0.7), lama: acak(0.7, 0.95), besar: 1 }),
    ukuran: (u) => Math.min(1, u * 9) * Math.min(1, (1 - u) * 5),
  },
  // Bintang kecil dari pembeli yang puas.
  {
    jumlah: 30,
    berat: 1.2,
    geo: geoBintang,
    mat: () => new MeshBasicMaterial({ color: '#ffd23f' }),
    dari: (k) => (k.jenis === 'puas' ? { n: 6, pos: [k.pos.x, 1.7, k.pos.z] } : null),
    tembak: (b) => Object.assign(b, { vx: acak(-0.8, 0.8), vy: acak(0.7, 1.7), vz: acak(-0.8, 0.8), lama: acak(0.8, 1.1), besar: acak(0.8, 1.3) }),
    ukuran: (u) => Math.min(1, u * 7) * (1 - u ** 3),
  },
  // Kepulan dari kepala pembeli yang kesal.
  {
    jumlah: 24,
    berat: -0.6,
    geo: () => new IcosahedronGeometry(0.085, 2),
    mat: () => new MeshStandardMaterial({ color: '#c9ccd8', roughness: 1, emissive: '#4a4d5c', emissiveIntensity: 0.5 }),
    dari: (k) => (k.jenis === 'kabur' ? { n: 8, pos: [k.pos.x, 1.72, k.pos.z] } : null),
    tembak: (b) => Object.assign(b, { vx: Math.sign(Math.random() - 0.5) * acak(0.5, 1), vy: acak(0.2, 0.7), vz: acak(-0.3, 0.3), lama: acak(0.6, 0.95), besar: acak(0.7, 1.2) }),
    ukuran: (u) => Math.sin(Math.min(1, u * 1.15 + 0.08) * Math.PI) * 1.1,
  },
]

const benda = new Object3D()
const NOL = new Matrix4().makeScale(0, 0, 0)

function Butiran({ jenis }: { jenis: Jenis }) {
  const ref = useRef<InstancedMesh>(null)
  const geo = useMemo(jenis.geo, [jenis])
  const mat = useMemo(jenis.mat, [jenis])
  const butir = useMemo(() => Array.from({ length: jenis.jumlah }, (): Butir => ({ umur: 1, lama: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, putar: 0, besar: 1 })), [jenis])
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat])
  useEffect(
    () =>
      dengarKejadian((k) => {
        const asal = jenis.dari(k)
        if (!asal) return
        let n = asal.n
        for (const b of butir) {
          if (b.umur < 1) continue
          if (n-- <= 0) break
          jenis.tembak(b)
          b.umur = 0
          ;[b.x, b.y, b.z] = asal.pos
          b.putar = acak(0, 6)
        }
      }),
    [jenis, butir],
  )
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    const mesh = ref.current!
    let hidup = false
    butir.forEach((b, i) => {
      if (b.umur < 1) {
        b.umur += dt / b.lama
        b.vy -= jenis.berat * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.z += b.vz * dt
      }
      if (b.umur >= 1) return mesh.setMatrixAt(i, NOL)
      hidup = true
      benda.position.set(b.x, b.y, b.z)
      benda.rotation.set(0, b.putar + b.umur * 9, 0)
      benda.scale.setScalar(Math.max(0, jenis.ukuran(b.umur)) * b.besar)
      benda.updateMatrix()
      mesh.setMatrixAt(i, benda.matrix)
    })
    if (hidup || mesh.visible) mesh.instanceMatrix.needsUpdate = true
    mesh.visible = hidup
  })
  return <instancedMesh ref={ref} args={[geo, mat, jenis.jumlah]} frustumCulled={false} visible={false} dispose={null} />
}

export const Partikel = () => JENIS.map((j, i) => <Butiran key={i} jenis={j} />)
