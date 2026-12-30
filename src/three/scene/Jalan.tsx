import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { GEROBAK, X_RUKO_SEBELAH, Z_RUKO_SEBELAH, Z_RUKO_SEBERANG, Z_TEMBOK } from '../../game/peta'
import type { V3 } from '../geometry/helpers'
import { dindingSamping, gerobak, ruko, tiangListrik } from '../geometry/jalan'
import { tembokBelakang } from '../geometry/perabot'
import { neonKotak, neonTeks, papanNeon } from '../geometry/warung'
import { getMaterials } from '../materials'
import { useGame } from '../../store/game'
import { Pantai, Stasiun } from './Seberang'
import { Sekring, TvNobar, Umbul } from './Tamu'
import { MukaWarung } from './JauhLensa'
import { Model } from './Model'

const Z = Z_RUKO_SEBERANG + 1.05
interface Neon {
  teks: string
  tinggi: number
  warna: string
  bingkai: string
  kotak: [number, number]
}
const NEON: (Neon & { pos: V3 })[] = [
  { teks: 'KOPI', tinggi: 0.62, warna: '#ff0f5f', bingkai: '#ff8a00', pos: [-3.6, 2.95, Z], kotak: [2.3, 1.02] },
  { teks: 'BAKSO', tinggi: 0.6, warna: '#00a2ff', bingkai: '#ff2210', pos: [2.4, 2.95, Z], kotak: [2.55, 1] },
  { teks: 'BUKA 24 JAM', tinggi: 0.5, warna: '#1fff3a', bingkai: '#1450ff', pos: [-10, 2.95, Z], kotak: [4.2, 0.9] },
  { teks: 'SATE', tinggi: 0.62, warna: '#ff8a00', bingkai: '#ff0f5f', pos: [9, 2.95, Z], kotak: [2.3, 1.02] },
]

/** Neon milik warung sendiri, terbaca dari dalam dan dari jalan. */
const [BX, BY, BZ]: V3 = [-3.3, 2.5, -4.12]

const rakitNeon = (n: Neon) => [
  { geo: neonTeks(n.teks, n.tinggi, n.warna, 3.4, n.tinggi * 0.045).translate(0, -n.tinggi / 2, 0), mat: 'nyala' as const },
  { geo: neonKotak(...n.kotak, n.bingkai, 2.7, n.tinggi * 0.036), mat: 'nyala' as const },
]

/** Neon di warung sendiri ikut padam waktu listriknya mati. */
const rakitNeonWarung = (n: Neon) => rakitNeon(n).map((p) => ({ ...p, mat: 'lampu' as const }))

export function Jalan() {
  const lokasi = useGame((s) => s.lokasi)
  const suasana = useGame((s) => s.suasana)
  const diKota = lokasi === 'tenda'
  const g = useMemo(
    () => ({
      seberang: ruko(-24, 24, 200, 2, true),
      kanan: ruko(-24, -X_RUKO_SEBELAH, 201, 9),
      kiri: ruko(X_RUKO_SEBELAH, 24, 202, 9),
      belakang: ruko(-15, 15, 203, 2),
      tembok: tembokBelakang(16.4),
      tiang: tiangListrik(),
      ujung: ruko(-9, 9, 204, 3),
      samping: [dindingSamping(8.6, 205), dindingSamping(8.6, 206)],
      papanBuka: papanNeon(1.3, 0.56),
      gerobak: gerobak(),
      neon: NEON.map(rakitNeon),
      neonBuka: rakitNeonWarung({ teks: 'BUKA', tinggi: 0.34, warna: '#ff0f5f', bingkai: '#00a2ff', kotak: [1.3, 0.56] }),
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
        {diKota && <Model parts={g.seberang} position={[0, 0, Z_RUKO_SEBERANG]} cast={false} />}
        {/* Diputar menghadap jalan, jadi sumbu x-nya ikut terbalik. */}
        <Model parts={g.kanan} position={[0, 0, Z_RUKO_SEBELAH]} rotation={[0, Math.PI, 0]} cast={false} />
        <Model parts={g.kiri} position={[0, 0, Z_RUKO_SEBELAH]} rotation={[0, Math.PI, 0]} cast={false} />
        <Model parts={g.belakang} position={[0, 0, 11]} rotation={[0, Math.PI, 0]} cast={false} />
        {/* Bangunan di dua ujung jalan, supaya jalannya tidak berakhir di kegelapan. */}
        {diKota && <Model parts={g.ujung} position={[-21, 0, -8]} rotation={[0, Math.PI / 2, 0]} cast={false} />}
        {diKota && <Model parts={g.ujung} position={[21, 0, -8]} rotation={[0, -Math.PI / 2, 0]} cast={false} />}
        <Model parts={g.samping[0]!} position={[-X_RUKO_SEBELAH, 0, Z_RUKO_SEBELAH + 0.2]} cast={false} />
        {/* Dicerminkan dengan putaran, jadi pangkalnya di ujung belakang. */}
        <Model parts={g.samping[1]!} position={[X_RUKO_SEBELAH, 0, Z_RUKO_SEBELAH + 8.8]} rotation={[0, Math.PI, 0]} cast={false} />
      </group>
      <MukaWarung>
        <Model parts={g.papanBuka} position={[BX, BY, BZ]} cast={false} />
        {[1, -1].map((sisi) => (
          <Model key={sisi} parts={g.neonBuka} position={[BX, BY, BZ + sisi * 0.04]} rotation={[0, sisi > 0 ? 0 : Math.PI, 0]} cast={false} />
        ))}
      </MukaWarung>
      <group ref={tembok}>
        <Model parts={g.tembok} position={[0, 0, Z_TEMBOK]} cast={false} />
      </group>
      <Model parts={g.tiang} cast={false} receive={false} />
      <Model parts={g.gerobak} position={[GEROBAK.x, 0, GEROBAK.z]} rotation={[0, -0.2, 0]} cast={false} receive={false} />
      {lokasi === 'pantai' && <Pantai />}
      {lokasi === 'stasiun' && <Stasiun />}
      <Sekring />
      {suasana === 'nobar' && <TvNobar />}
      {suasana === 'festival' && <Umbul />}
      {diKota && NEON.map((n, i) => (
        <Model key={n.teks} parts={g.neon[i]!} position={n.pos} cast={false} />
      ))}
    </>
  )
}
