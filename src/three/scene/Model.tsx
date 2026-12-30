import type { ThreeElements } from '@react-three/fiber'
import type { Part } from '../geometry/helpers'
import { getMaterials, type MaterialName } from '../materials'

/** Yang tembus pandang, yang menyala, dan isi piring (terlalu kecil buat kelihatan) tidak usah bikin bayangan. */
export const TANPA_BAYANGAN = new Set<MaterialName>(['kaca', 'nyala', 'lampu', 'cairan', 'es', 'makanan', 'renyah', 'kilap'])

/** Isi gelas digambar dulu, kacanya belakangan. */
export const urutanGambar = (mat: MaterialName) => (mat === 'kaca' ? 3 : mat === 'es' ? 2 : mat === 'cairan' ? 1 : 0)

type Props = ThreeElements['group'] & { parts: Part[]; cast?: boolean; receive?: boolean }

/** Rakit potongan model. Geometri dan material dipakai bersama, jadi jangan di-dispose otomatis. */
export function Model({ parts, cast = true, receive = true, children, ...group }: Props) {
  const mat = getMaterials()
  return (
    <group {...group} dispose={null}>
      {parts.map((p, i) => (
        <mesh key={i} geometry={p.geo} material={mat[p.mat]} castShadow={cast && !TANPA_BAYANGAN.has(p.mat)} receiveShadow={receive && p.mat !== 'nyala' && p.mat !== 'lampu'} renderOrder={urutanGambar(p.mat)} />
      ))}
      {children}
    </group>
  )
}
