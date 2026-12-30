import { useMemo } from 'react'
import type { V3 } from '../geometry/helpers'
import { gerobak, ruko, tiangListrik, Z_RUKO } from '../geometry/jalan'
import { neonKotak, neonTeks } from '../geometry/warung'
import { getMaterials } from '../materials'
import { Model } from './Model'

const NEON: { teks: string; tinggi: number; warna: string; bingkai: string; pos: V3; kotak: [number, number] }[] = [
  { teks: 'KOPI', tinggi: 0.46, warna: '#ff0f5f', bingkai: '#ff8a00', pos: [-2.12, 1.36, Z_RUKO + 0.62], kotak: [1.75, 0.78] },
  { teks: 'BAKSO', tinggi: 0.42, warna: '#00a2ff', bingkai: '#ff2210', pos: [2.12, 1.36, Z_RUKO + 0.62], kotak: [1.85, 0.76] },
  { teks: 'BUKA 24 JAM', tinggi: 0.4, warna: '#1fff3a', bingkai: '#1450ff', pos: [-7, 1.5, Z_RUKO + 0.62], kotak: [3.4, 0.72] },
  { teks: 'SATE', tinggi: 0.5, warna: '#ff8a00', bingkai: '#ff0f5f', pos: [8.1, 1.4, Z_RUKO + 0.62], kotak: [1.9, 0.86] },
]

export function Jalan() {
  const g = useMemo(
    () => ({
      ruko: ruko(),
      tiang: tiangListrik(),
      gerobak: gerobak(),
      neon: NEON.map((n) => [
        { geo: neonTeks(n.teks, n.tinggi, n.warna).translate(0, -n.tinggi / 2, 0), mat: 'nyala' as const },
        { geo: neonKotak(...n.kotak, n.bingkai), mat: 'nyala' as const },
      ]),
    }),
    [],
  )
  const mat = getMaterials()
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -3]} material={mat.aspal} receiveShadow dispose={null}>
        <planeGeometry args={[18, 18]} />
      </mesh>
      <Model parts={g.ruko} cast={false} receive={false} />
      <Model parts={g.tiang} cast={false} receive={false} />
      <Model parts={g.gerobak} position={[5.1, 0, -6.4]} rotation={[0, -0.35, 0]} cast={false} receive={false} />
      {NEON.map((n, i) => (
        <Model key={n.teks} parts={g.neon[i]!} position={n.pos} cast={false} />
      ))}
    </>
  )
}
