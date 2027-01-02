import { createPortal, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { Group } from 'three'
import { useShallow } from 'zustand/react/shallow'
import { SUASANA, type MenuId } from '../../config'
import { atapWarung } from '../../game/peta'
import { cuaca } from '../efek/seragam'
import { payungTangan } from '../geometry/tambahan'
import type { Kejadian } from '../../game/sim'
import { LAMA_TERBANG } from '../../lib/rasa'
import { dengarKejadian, dunia, permainanJalan, useGame } from '../../store/game'
import { getMakanan } from '../geometry/makanan'
import { nampan } from '../geometry/warung'
import { mataKamera, Orang3D } from '../orang/Orang3D'
import type { IdOrang } from '../orang/rangka'
import { useHias } from '../hias'
import { Mendarat } from './Gerak'
import { Model } from './Model'

/** Semua orang diam di tempat waktu permainan berhenti. */
export const langkahGerak = (dt: number) => (permainanJalan() || useGame.getState().layar === 'menu' || useGame.getState().buku === 'hias' ? Math.min(dt, 0.1) : 0)

export function useOrang(id: IdOrang) {
  const orang = useMemo(() => new Orang3D(id), [id])
  useEffect(() => () => orang.buang(), [orang])
  return orang
}

/** Badannya melonjak kecil waktu ada kejadian miliknya. `kapan` memberi tundanya dalam detik, atau null. */
function useLonjak(orang: Orang3D, kapan: (k: Kejadian) => number | null) {
  useEffect(
    () =>
      dengarKejadian((k) => {
        const tunda = kapan(k)
        if (tunda !== null) orang.lonjak(tunda)
      }),
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- isinya cuma bergantung pada id, yang ikut mengganti orangnya
    [orang],
  )
}

/** Yang membawa nampan: waktu makanannya mendarat di nampan, dan waktu diserahkan. */
const lonjakNampan = (id: string, k: Kejadian) => (k.jenis === 'ambil' && k.siapa === id ? LAMA_TERBANG : k.jenis === 'saji' && k.siapa === id ? 0 : null)

const WARNA_PAYUNG = ['#e2382b', '#2f7fe0', '#ffcb3d', '#27a567', '#d35a94', '#7d59c4']

/** Di luar atap, jadi kehujanan. */
const kehujanan = (p: { x: number; z: number }) => {
  const atap = atapWarung(dunia.sim.stat.ruko)
  return cuaca.uHujan.value > 0.1 && (p.z < atap.zJalan || Math.abs(p.x) > atap.x)
}

function Pelanggan({ id, tampang }: { id: number; tampang: IdOrang }) {
  const orang = useOrang(tampang)
  const hujan = useGame((s) => SUASANA[s.suasana].hujan)
  useLonjak(orang, (k) => (k.jenis === 'saji' && k.pelanggan === id ? LAMA_TERBANG : null))
  const payung = useRef<Group>(null)
  const bentuk = useMemo(() => (hujan ? payungTangan(WARNA_PAYUNG[id % WARNA_PAYUNG.length]!) : null), [hujan, id])
  useEffect(() => () => bentuk?.forEach((b) => b.geo.dispose()), [bentuk])
  useFrame(({ camera }, dt) => {
    const p = dunia.sim.pelanggan.find((x) => x.id === id)
    if (!p) return
    const duduk = p.status === 'menunggu' || p.status === 'makan'
    orang.position.set(p.pos.x, 0.02, p.pos.z)
    // Kepala yang menempel di lensa disembunyikan.
    orang.visible = Math.hypot(camera.position.x - p.pos.x, camera.position.y - 1.5, camera.position.z - p.pos.z) > 1.15
    orang.rotation.y = p.arah
    const berpayung = kehujanan(p.pos) && !duduk && p.timer <= 0
    if (payung.current) payung.current.visible = berpayung
    orang.gerak({ laju: p.jalan ? 1.55 : 0, duduk, payung: berpayung, makan: p.status === 'makan', suasana: p.suasana === 'biasa' && p.sabar < 0.25 ? 'marah' : p.suasana, luapan: p.status === 'pulang' && p.timer > 0 }, langkahGerak(dt))
  })
  return (
    <>
      <primitive object={orang} dispose={null} />
      {bentuk &&
        createPortal(
          <group ref={payung} position={[0.2, 0.92, 0.3]} rotation={[0.06, 0, 0.12]}>
            <Model parts={bentuk} />
          </group>,
          orang,
        )}
    </>
  )
}

export function SemuaPelanggan() {
  const daftar = useGame(useShallow((s) => s.pelanggan.map((p) => `${p.id}:${p.tampang}`)))
  return daftar.map((k) => {
    const [id, tampang] = k.split(':') as [string, string]
    return <Pelanggan key={id} id={Number(id)} tampang={/^\d+$/.test(tampang) ? Number(tampang) : tampang} />
  })
}

/** Nampan berisi makanan di depan dada. Lebih dari tiga piring disusun dua baris. */
function IsiNampan({ orang, isi }: { orang: Orang3D; isi: MenuId[] }) {
  const alas = useMemo(() => nampan(), [])
  const depan = isi.length > 3 ? 3 : isi.length
  const skala = isi.length > 3 ? 0.5 : 0.62
  return createPortal(
    isi.length > 0 ? (
      <group>
        <Model parts={alas} />
        {isi.map((m, i) => {
          const baris = i < depan ? 0 : 1
          const n = baris ? isi.length - depan : depan
          return (
            <group key={i} position={[((i - baris * depan) - (n - 1) / 2) * 0.2, 0.014, isi.length > 3 ? (baris ? -0.082 : 0.082) : 0]}>
              <Mendarat>
                <Model parts={getMakanan(m)} scale={skala} />
              </Mendarat>
            </group>
          )
        })}
      </group>
    ) : null,
    orang.tangan,
  )
}

/** Koki di balik konter bisa berdiri persis di antara kamera dan pemain yang menghadap jalan. */
function menghalangi({ x, z }: { x: number; z: number }) {
  const { pos } = dunia.sim.pemain
  const dz = mataKamera.z - pos.z
  if (dz < 0.5 || z < pos.z || z > mataKamera.z + 0.3) return false
  return Math.abs(pos.x + ((mataKamera.x - pos.x) * (z - pos.z)) / dz - x) < 0.75
}

function Pekerja({ id, isi }: { id: string; isi: MenuId[] }) {
  const orang = useOrang(id)
  useLonjak(orang, (k) => (k.jenis === 'bayar' && id === 'kasir' ? 0 : lonjakNampan(id, k)))
  useFrame((_, dt) => {
    const k = dunia.sim.karyawan.find((x) => x.id === id)
    if (!k) return
    orang.visible = k.peran !== 'koki' || !menghalangi(k.pos)
    orang.position.set(k.pos.x, 0.02, k.pos.z)
    orang.rotation.y = k.arah
    orang.gerak({ laju: k.jalan ? k.laju : 0, bawaNampan: k.nampan.length > 0, sibuk: !k.jalan && k.proses > 0 }, langkahGerak(dt))
  })
  return (
    <>
      <primitive object={orang} dispose={null} />
      <IsiNampan orang={orang} isi={isi} />
    </>
  )
}

export function SemuaKaryawan() {
  const daftar = useGame((s) => s.karyawan)
  return daftar.map((k) => <Pekerja key={k.id} id={k.id} isi={k.nampan} />)
}

export function Pemain() {
  const orang = useOrang(useHias('baju'))
  const isi = useGame((s) => s.nampan)
  useLonjak(orang, (k) => (k.jenis === 'aksi' ? (k.aksi === 'ambil' || k.aksi === 'racik' ? null : 0) : lonjakNampan('pemain', k)))
  useFrame((_, dt) => {
    const { pemain, proses } = dunia.sim
    orang.position.set(pemain.pos.x, 0.02, pemain.pos.z)
    orang.rotation.y = pemain.arah
    orang.gerak({ laju: pemain.laju, bawaNampan: pemain.nampan.length > 0, sibuk: proses > 0 }, langkahGerak(dt))
  })
  return (
    <>
      <primitive object={orang} dispose={null} />
      <IsiNampan orang={orang} isi={isi} />
    </>
  )
}
