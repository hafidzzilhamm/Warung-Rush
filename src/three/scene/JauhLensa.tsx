import { useFrame } from '@react-three/fiber'
import { useRef, type ReactNode } from 'react'
import type { Group } from 'three'
import { TENDA } from '../../game/peta'
import { dunia, useGame } from '../../store/game'
import type { V3 } from '../geometry/helpers'

/** Benda yang hilang sementara waktu kamera terlalu dekat, supaya tidak menutupi layar. */
export function JauhLensa({ pos, radius, children }: { pos: V3; radius: number; children: ReactNode }) {
  const ref = useRef<Group>(null)
  useFrame(({ camera: { position: c } }) => {
    ref.current!.visible = Math.hypot(c.x - pos[0], c.y - pos[1], c.z - pos[2]) > radius
  })
  return <group ref={ref}>{children}</group>
}

/** Papan di muka warung: disembunyikan waktu posisinya ada di antara kamera dan pemain. */
export function MukaWarung({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null)
  useFrame(({ camera }) => {
    const z = camera.position.z - TENDA.zJalan
    const diDalam = dunia.sim.pemain.pos.z > TENDA.zJalan - 0.3
    // Di layar hias tidak ada pemain yang diikuti, dan papannya justru mau dilihat.
    ref.current!.visible = useGame.getState().buku === 'hias' || !(diDalam ? z < 0.9 && z > -4.5 : z > -0.3 && z < 4.5)
  })
  return <group ref={ref}>{children}</group>
}
