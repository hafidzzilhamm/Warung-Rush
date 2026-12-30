import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { createRng } from '../../lib/rng'
import type { V3 } from '../geometry/helpers'
import { buatTampang, getPembeli, POSISI_ALIS, RANGKA } from '../geometry/pembeli'
import { Model } from './Model'

const SKALA = 1.14

/** Pembeli yang lagi nunggu: napas, goyang pelan, kedip, sesekali menoleh. */
export function Pembeli({ seed, position }: { seed: number; position: V3 }) {
  const b = getPembeli(seed)
  const tinggi = buatTampang(seed).tinggi
  const fase = useMemo(() => createRng(seed).range(0, 10), [seed])
  const badan = useRef<Group>(null)
  const kepala = useRef<Group>(null)
  const mata = useRef<Group>(null)
  const kiri = useRef<Group>(null)
  const kanan = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + fase
    const napas = Math.sin(t * 2.1)
    badan.current!.scale.y = 1 + napas * 0.008
    badan.current!.rotation.z = Math.sin(t * 0.9) * 0.018
    kepala.current!.rotation.set(Math.sin(t * 1.3) * 0.03 + 0.05, Math.sin(t * 0.55) * 0.16, Math.sin(t * 0.9 + 1) * 0.03)
    kiri.current!.rotation.x = Math.sin(t * 0.9) * 0.05
    kanan.current!.rotation.x = Math.sin(t * 0.9 + 2) * 0.05
    // Kedip kira-kira tiap 3 detik.
    const k = t % 3.1
    mata.current!.scale.y = k < 0.14 ? Math.max(0.08, Math.abs(k - 0.07) / 0.07) : 1
  })

  return (
    <group position={position} scale={SKALA * tinggi}>
      <Model parts={b.kakiKiri} position={[-RANGKA.kakiX, RANGKA.pinggul, 0]} />
      <Model parts={b.kakiKanan} position={[RANGKA.kakiX, RANGKA.pinggul, 0]} />
      <group ref={badan}>
        <Model parts={b.badan} />
        <group ref={kiri} position={[-RANGKA.bahuX, RANGKA.bahu, 0]}>
          <Model parts={b.lenganKiri} />
        </group>
        <group ref={kanan} position={[RANGKA.bahuX, RANGKA.bahu, 0]}>
          <Model parts={b.lenganKanan} />
        </group>
        <group ref={kepala} position={[0, RANGKA.kepala, 0]}>
          <Model parts={b.kepala} />
          <group ref={mata}>
            <Model parts={b.mata} cast={false} />
          </group>
          <Model parts={b.mulut} cast={false} />
          <Model parts={b.alisKiri} position={[-POSISI_ALIS[0], POSISI_ALIS[1], POSISI_ALIS[2]]} rotation={[0, -0.37, 0.06]} cast={false} />
          <Model parts={b.alisKanan} position={[...POSISI_ALIS]} rotation={[0, 0.37, -0.06]} cast={false} />
        </group>
      </group>
    </group>
  )
}
