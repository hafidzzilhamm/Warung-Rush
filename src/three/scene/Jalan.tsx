import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { GEROBAK, X_RUKO_SEBELAH, Z_RUKO_SEBELAH, Z_RUKO_SEBERANG, Z_TEMBOK } from '../../game/peta'
import type { V3 } from '../geometry/helpers'
import { gerobak, ruko, tiangListrik } from '../geometry/jalan'
import { tembokBelakang } from '../geometry/perabot'
import { neonKotak, neonTeks } from '../geometry/warung'
import { getMaterials } from '../materials'
import { Model } from './Model'

const Z = Z_RUKO_SEBERANG + 1.05
const NEON: { teks: string; tinggi: number; warna: string; bingkai: string; pos: V3; kotak: [number, number]; putar?: number }[] = [
  { teks: 'KOPI', tinggi: 0.62, warna: '#ff0f5f', bingkai: '#ff8a00', pos: [-3.6, 2.95, Z], kotak: [2.3, 1.02] },
  { teks: 'BAKSO', tinggi: 0.6, warna: '#00a2ff', bingkai: '#ff2210', pos: [2.4, 2.95, Z], kotak: [2.55, 1] },
  { teks: 'BUKA 24 JAM', tinggi: 0.5, warna: '#1fff3a', bingkai: '#1450ff', pos: [-10, 2.95, Z], kotak: [4.2, 0.9] },
  { teks: 'SATE', tinggi: 0.62, warna: '#ff8a00', bingkai: '#ff0f5f', pos: [9, 2.95, Z], kotak: [2.3, 1.02] },
  // Neon milik warung sendiri, menghadap jalan.
  { teks: 'BUKA', tinggi: 0.34, warna: '#ff0f5f', bingkai: '#00a2ff', pos: [-3.3, 2.5, -4.12], kotak: [1.3, 0.56], putar: Math.PI },
]

export function Jalan() {
  const g = useMemo(
    () => ({
      seberang: ruko(-24, 24, 200, 2, true),
      kanan: ruko(-24, -X_RUKO_SEBELAH, 201, 9),
      kiri: ruko(X_RUKO_SEBELAH, 24, 202, 9),
      belakang: ruko(-15, 15, 203, 2),
      tembok: tembokBelakang(16.4),
      tiang: tiangListrik(),
      gerobak: gerobak(),
      neon: NEON.map((n) => [
        { geo: neonTeks(n.teks, n.tinggi, n.warna, 1.9, n.tinggi * 0.045).translate(0, -n.tinggi / 2, 0), mat: 'nyala' as const },
        { geo: neonKotak(...n.kotak, n.bingkai, 1.6, n.tinggi * 0.036), mat: 'nyala' as const },
      ]),
    }),
    [],
  )
  // Waktu pemain di dapur menghadap jalan, kamera ada di balik tembok. Temboknya disembunyikan dulu.
  const tembok = useRef<Group>(null)
  useFrame(({ camera }) => {
    tembok.current!.visible = camera.position.z < Z_TEMBOK - 0.25
  })
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -3]} material={getMaterials().aspal} receiveShadow dispose={null}>
        <planeGeometry args={[60, 34]} />
      </mesh>
      <group name="kota">
        <Model parts={g.seberang} position={[0, 0, Z_RUKO_SEBERANG]} cast={false} />
        {/* Diputar menghadap jalan, jadi sumbu x-nya ikut terbalik. */}
        <Model parts={g.kanan} position={[0, 0, Z_RUKO_SEBELAH]} rotation={[0, Math.PI, 0]} cast={false} />
        <Model parts={g.kiri} position={[0, 0, Z_RUKO_SEBELAH]} rotation={[0, Math.PI, 0]} cast={false} />
        <Model parts={g.belakang} position={[0, 0, 11]} rotation={[0, Math.PI, 0]} cast={false} />
      </group>
      <group ref={tembok}>
        <Model parts={g.tembok} position={[0, 0, Z_TEMBOK]} cast={false} />
      </group>
      <Model parts={g.tiang} cast={false} receive={false} />
      <Model parts={g.gerobak} position={[GEROBAK.x, 0, GEROBAK.z]} rotation={[0, -0.2, 0]} cast={false} receive={false} />
      {NEON.map((n, i) => (
        <Model key={n.teks} parts={g.neon[i]!} position={n.pos} rotation={[0, n.putar ?? 0, 0]} cast={false} />
      ))}
    </>
  )
}
