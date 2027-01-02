import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { GANG, GEROBAK, X_RUKO_SEBELAH, X_UJUNG_TOKO, Z_RUKO_SEBELAH, Z_RUKO_SEBERANG, Z_TEMBOK } from '../../game/peta'
import { sekaliPer } from '../../lib/sekali'
import { satukan, type V3 } from '../geometry/helpers'
import { emplasemen } from '../geometry/emplasemen'
import { gang } from '../geometry/gang'
import { pesisir } from '../geometry/pesisir'
import { dindingSamping, gerobak, ruko, tiangListrik } from '../geometry/jalan'
import { tembokBelakang } from '../geometry/perabot'
import { neonKotak, neonTeks, papanNeon } from '../geometry/warung'
import { getMaterials } from '../materials'
import { useGame } from '../../store/game'
import { Pantai, Stasiun } from './Seberang'
import { Sekring, TvNobar, Umbul } from './Tamu'
import { BelakangRuko } from './Warung'
import { MukaWarung } from './JauhLensa'
import { Model } from './Model'

interface Neon {
  teks: string
  tinggi: number
  warna: string
  bingkai: string
  kotak: [number, number]
}

/** Ujung jalan: gang kampung, saung dan jalan setapak kalau di pantai, atau pintu tiket kalau di stasiun. Dipisah kiri dan kanan, supaya yang di luar layar tidak ikut digambar. */
const modelUjung = sekaliPer((kunci) => {
  const [lokasi, arah] = kunci.split(' ')
  const sisi = arah === 'kanan' ? 1 : -1
  return satukan([{ parts: (lokasi === 'pantai' ? pesisir : lokasi === 'stasiun' ? emplasemen : gang)(sisi) }])
})

/** Seluruh kota yang diam, sudah digabung. Di pantai dan stasiun seberang jalannya bukan ruko. Tembok samping tetangga ketutup kalau warungnya sudah jadi ruko. */
const modelKota = sekaliPer((kunci) => {
  const [lokasi, sudahRuko] = kunci.split(' ')
  const kota = lokasi === 'tenda'
  const sebelah = X_UJUNG_TOKO
  return satukan([
    ...(kota ? [{ parts: ruko(-GANG.x0, GANG.x0, 200, 2, true), pos: [0, 0, Z_RUKO_SEBERANG] as V3 }] : []),
    // Diputar menghadap jalan, jadi sumbu x-nya ikut terbalik.
    { parts: ruko(-sebelah, -X_RUKO_SEBELAH, 201, 9), pos: [0, 0, Z_RUKO_SEBELAH], putar: Math.PI },
    { parts: ruko(X_RUKO_SEBELAH, sebelah, 202, 9), pos: [0, 0, Z_RUKO_SEBELAH], putar: Math.PI },
    { parts: ruko(-15, 15, 203, 2), pos: [0, 0, 11], putar: Math.PI },
    ...(sudahRuko
      ? []
      : [
          { parts: dindingSamping(8.6, 205), pos: [-X_RUKO_SEBELAH, 0, Z_RUKO_SEBELAH + 0.2] as V3 },
          // Dicerminkan dengan putaran, jadi pangkalnya di ujung belakang.
          { parts: dindingSamping(8.6, 206), pos: [X_RUKO_SEBELAH, 0, Z_RUKO_SEBELAH + 8.8] as V3, putar: Math.PI },
        ]),
    { parts: tiangListrik() },
    { parts: gerobak(), pos: [GEROBAK.x, 0, GEROBAK.z], putar: -0.2 },
  ])
})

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
  const jadiRuko = useGame((s) => s.ruko)
  const g = useMemo(
    () => ({
      tembok: tembokBelakang(16.4),
      papanBuka: papanNeon(1.3, 0.56),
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
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -3]} material={getMaterials().aspal} renderOrder={3} receiveShadow dispose={null}>
        <planeGeometry args={[60, 34]} />
      </mesh>
      <Model parts={modelKota(jadiRuko ? `${lokasi} ruko` : lokasi)} cast={false} urutan={2} />
      <Model parts={modelUjung(`${lokasi} kanan`)} cast={false} urutan={2} />
      <Model parts={modelUjung(`${lokasi} kiri`)} cast={false} urutan={2} />
      <MukaWarung>
        <Model parts={g.papanBuka} position={[BX, BY, BZ]} cast={false} />
        {[1, -1].map((sisi) => (
          <Model key={sisi} parts={g.neonBuka} position={[BX, BY, BZ + sisi * 0.04]} rotation={[0, sisi > 0 ? 0 : Math.PI, 0]} cast={false} />
        ))}
      </MukaWarung>
      <group ref={tembok}>{jadiRuko ? <BelakangRuko /> : <Model parts={g.tembok} position={[0, 0, Z_TEMBOK]} cast={false} />}</group>
      {lokasi === 'pantai' && <Pantai />}
      {lokasi === 'stasiun' && <Stasiun />}
      <Sekring />
      {suasana === 'nobar' && <TvNobar />}
      {(suasana === 'festival' || suasana === 'lomba') && <Umbul />}
    </>
  )
}
