import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BoxGeometry, Color, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, Matrix4, MeshBasicMaterial, MeshStandardMaterial, Object3D, Shape, type BufferGeometry, type Group, type InstancedMesh, type Material } from 'three'
import type { MenuId } from '../../config'
import { DAPUR, KASIR, MEJA_MAKAN } from '../../game/peta'
import { ID_OJEK, infoMenu, type Kejadian } from '../../game/sim'
import { gepeng, LAMA_TERBANG } from '../../lib/rasa'
import { dengarKejadian, dunia, posSajian } from '../../store/game'
import { getMakanan } from '../geometry/makanan'
import { Model } from './Model'

const LAMA_LENTING = 0.42

/** Muncul tepat waktu makanannya selesai terbang, gepeng sebentar, lalu melenting ke bentuk aslinya. */
export function Mendarat({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null)
  const umur = useRef(-LAMA_TERBANG)
  useFrame((_, dt) => {
    if (umur.current >= LAMA_LENTING) return
    umur.current += Math.min(dt, 0.1)
    const [datar, tegak] = gepeng(umur.current / LAMA_LENTING, 0.45)
    ref.current!.visible = umur.current >= 0
    ref.current!.scale.set(datar, tegak, datar)
  })
  return (
    <group ref={ref} visible={false}>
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
  /** Besarnya waktu mendarat, sama dengan yang menggantikannya. */
  skala: number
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
    ref.current!.scale.setScalar(0.75 + (p.skala - 0.75) * u)
  })
  return (
    <group ref={ref} position={p.dari}>
      <Model parts={getMakanan(p.menu)} cast={false} />
    </group>
  )
}

/** Piring matang ada di samping tungkunya, yang racikan tepat di tempatnya. */
const xPiring = (menu: MenuId, x: number) => x + (infoMenu[menu].cara === 'masak' ? 0.52 : 0)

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
          setDaftar((d) => [...d, { id: nomor++, menu: k.menu, dari: [xPiring(k.menu, k.pos.x), DAPUR.tinggi + 0.12, DAPUR.z - 0.15], ke: nampan, skala: 0.6, siapa: k.siapa }])
        } else if (k.jenis === 'saji') {
          const p = dunia.sim.pelanggan.find((x) => x.id === k.pelanggan)
          posNampan(k.siapa, nampan)
          // Pesanan ojek masuk ke kotak di belakang motornya.
          if (k.pelanggan === ID_OJEK) return setDaftar((d) => [...d, { id: nomor++, menu: k.menu, dari: nampan, ke: [k.pos.x + 0.78, 1.25, k.pos.z], skala: 0.5 }])
          if (!p) return
          setDaftar((d) => [...d, { id: nomor++, menu: k.menu, dari: nampan, ke: posSajian(dunia.sim, p, k.item), skala: p.pesanan.length > 2 ? 0.78 : 1 }])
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
  dari(k: Kejadian): { n: number; pos: Titik3; tunda?: number } | null
  tembak(b: Butir): void
  /** Besar butir sepanjang umurnya, 0..1. */
  ukuran(u: number): number
  /** Warna campur, dan butirnya jungkir balik. */
  warna?: string[]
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

/** Lama piring matang loncat dari tungku ke sampingnya. */
export const LAMA_LONCAT = 0.28

function dariBintang(k: Kejadian): ReturnType<Jenis['dari']> {
  if (k.jenis === 'puas') return { n: 6, pos: [k.pos.x, 1.7, k.pos.z] }
  if (k.jenis === 'saji' && k.pelanggan !== ID_OJEK) {
    const p = dunia.sim.pelanggan.find((x) => x.id === k.pelanggan)
    return p ? { n: 3, pos: posSajian(dunia.sim, p, k.item), tunda: LAMA_TERBANG } : null
  }
  if (k.jenis === 'aksi' && k.aksi === 'bereskan') {
    const { pos, arah } = dunia.sim.pemain
    return { n: 4, pos: [pos.x + Math.sin(arah) * 0.75, MEJA_MAKAN.tinggi + 0.1, pos.z + Math.cos(arah) * 0.75] }
  }
  return null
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
  // Bintang kecil dari pembeli yang puas, piring yang mendarat di meja, dan meja yang baru dilap.
  {
    jumlah: 30,
    berat: 1.2,
    geo: geoBintang,
    mat: () => new MeshBasicMaterial({ color: '#ffd23f' }),
    dari: dariBintang,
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
  // Uap mengepul waktu masakannya matang.
  {
    jumlah: 24,
    berat: -0.9,
    geo: () => new IcosahedronGeometry(0.06, 2),
    mat: () => new MeshStandardMaterial({ color: '#fff4e2', roughness: 1, emissive: '#8a7a68', emissiveIntensity: 0.6 }),
    dari: (k) => (k.jenis === 'matang' ? { n: 6, pos: [xPiring(k.menu, k.pos.x), DAPUR.tinggi + 0.1, DAPUR.z - 0.1], tunda: LAMA_LONCAT } : null),
    tembak: (b) => Object.assign(b, { vx: acak(-0.75, 0.75), vy: acak(0.25, 0.7), vz: acak(-0.55, 0.35), lama: acak(0.45, 0.75), besar: acak(0.6, 1.15) }),
    ukuran: (u) => Math.sin(Math.min(1, u * 1.1 + 0.1) * Math.PI),
  },
  // Kertas warna-warni, cuma buat target dan pencapaian.
  {
    jumlah: 72,
    berat: 2.2,
    geo: () => new BoxGeometry(0.12, 0.07, 0.004),
    mat: () => new MeshBasicMaterial({ color: '#ffffff' }),
    dari: (k) => (k.jenis === 'target' || k.jenis === 'pencapaian' ? { n: 36, pos: [dunia.sim.pemain.pos.x, 1.5, dunia.sim.pemain.pos.z] } : null),
    tembak: (b) => Object.assign(b, { vx: acak(-1.5, 1.5), vy: acak(0.5, 2), vz: acak(-1.2, 1.2), lama: acak(1.2, 1.8), besar: acak(0.8, 1.3) }),
    ukuran: (u) => Math.min(1, u * 12) * Math.min(1, (1 - u) * 5),
    warna: ['#ffd23f', '#ff5a3c', '#35c46a', '#4aa8ff', '#ff7ac2', '#fff1d6'],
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
  useLayoutEffect(() => {
    const { warna } = jenis
    if (warna) for (let i = 0; i < jenis.jumlah; i++) ref.current!.setColorAt(i, new Color(warna[i % warna.length]))
  }, [jenis])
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
          // Di bawah nol artinya masih menunggu giliran.
          b.umur = -(asal.tunda ?? 0) / b.lama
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
      }
      if (b.umur >= 0 && b.umur < 1) {
        b.vy -= jenis.berat * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.z += b.vz * dt
      }
      if (b.umur < 1) hidup = true
      if (b.umur < 0 || b.umur >= 1) return mesh.setMatrixAt(i, NOL)
      benda.position.set(b.x, b.y, b.z)
      benda.rotation.set(jenis.warna ? b.putar * 2 + b.umur * 13 : 0, b.putar + b.umur * 9, 0)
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
