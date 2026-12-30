import { createPortal, useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { dunia, useGame } from '../../store/game'
import { getMakanan } from '../geometry/makanan'
import { nampan } from '../geometry/warung'
import { Orang3D } from '../orang/Orang3D'
import { Model } from './Model'

function useOrang(id: number | 'pemain') {
  const orang = useMemo(() => new Orang3D(id), [id])
  useEffect(() => () => orang.buang(), [orang])
  return orang
}

function Pelanggan({ id, tampang }: { id: number; tampang: number }) {
  const orang = useOrang(tampang)
  useFrame((_, dt) => {
    const p = dunia.sim.pelanggan.find((x) => x.id === id)
    if (!p) return
    const duduk = p.status === 'menunggu' || p.status === 'makan'
    orang.position.set(p.pos.x, 0.02, p.pos.z)
    orang.rotation.y = p.arah
    orang.gerak({ laju: p.jalan ? 1.55 : 0, duduk, makan: p.status === 'makan', suasana: p.suasana === 'biasa' && p.sabar < 0.25 ? 'marah' : p.suasana, luapan: p.status === 'pulang' && p.timer > 0 }, Math.min(dt, 0.1))
  })
  return <primitive object={orang} dispose={null} />
}

export function SemuaPelanggan() {
  const daftar = useGame(useShallow((s) => s.pelanggan.map((p) => `${p.id}:${p.tampang}`)))
  return daftar.map((k) => {
    const [id, tampang] = k.split(':').map(Number)
    return <Pelanggan key={id} id={id!} tampang={tampang!} />
  })
}

export function Pemain() {
  const orang = useOrang('pemain')
  const isi = useGame((s) => s.nampan)
  const alas = useMemo(() => nampan(), [])
  useFrame((_, dt) => {
    const { pemain, proses } = dunia.sim
    orang.position.set(pemain.pos.x, 0.02, pemain.pos.z)
    orang.rotation.y = pemain.arah
    orang.gerak({ laju: pemain.laju, bawaNampan: pemain.nampan.length > 0, sibuk: proses > 0 }, Math.min(dt, 0.1))
  })
  return (
    <>
      <primitive object={orang} dispose={null} />
      {createPortal(
        isi.length > 0 ? (
          <group>
            <Model parts={alas} />
            {isi.map((m, i) => (
              <Model key={i} parts={getMakanan(m)} position={[(i - (isi.length - 1) / 2) * 0.2, 0.014, 0]} scale={0.62} />
            ))}
          </group>
        ) : null,
        orang.tangan,
      )}
    </>
  )
}

