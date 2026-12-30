import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { DAPUR, KASIR, MEJA_MAKAN, POSISI_KASIR } from '../../game/peta'
import { dunia } from '../../store/game'
import { cincin, panah } from '../geometry/perabot'
import { Model } from './Model'

/** Panah melayang di atas tempat yang perlu didatangi, plus cincin di lantai. */
export function Penunjuk() {
  const g = useMemo(() => ({ panah: [{ geo: panah(), mat: 'nyala' as const }], cincin: [{ geo: cincin(), mat: 'nyala' as const }] }), [])
  const atas = useRef<Group>(null)
  const bawah = useRef<Group>(null)
  useFrame(({ clock, camera }) => {
    const { pos } = dunia.sim.tujuan
    atas.current!.visible = bawah.current!.visible = pos !== null && dunia.sim.fase !== 'selesai'
    if (!pos) return
    const t = clock.elapsedTime
    const dapur = pos.z > 2
    const kasir = pos === POSISI_KASIR
    // Panah di atas bendanya, cincin di tempat berdirinya.
    const z = dapur ? DAPUR.z : kasir ? KASIR.z : pos.z
    atas.current!.position.set(pos.x, (dapur ? 1.75 : kasir ? 1.6 : MEJA_MAKAN.tinggi + 0.45) + Math.sin(t * 4) * 0.07, z)
    atas.current!.rotation.y = t * 1.8
    // Dekat kamera dikecilkan supaya tidak menutupi layar.
    atas.current!.scale.setScalar(Math.min(1, camera.position.distanceTo(atas.current!.position) / 5))
    bawah.current!.visible = dapur || kasir
    bawah.current!.position.set(pos.x, 0.02, pos.z)
    bawah.current!.scale.setScalar(1 + Math.sin(t * 4) * 0.06)
  })
  return (
    <>
      <group ref={atas}>
        <Model parts={g.panah} />
      </group>
      <group ref={bawah}>
        <Model parts={g.cincin} />
      </group>
    </>
  )
}
