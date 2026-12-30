import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { MEJA_AWAL } from '../../config'
import { KASIR, KURSI, MEJA, MEJA_MAKAN, TENDA } from '../../game/peta'
import { useGame } from '../../store/game'
import * as P from '../geometry/perabot'
import * as W from '../geometry/warung'
import { getMakanan } from '../geometry/makanan'
import { getTexture } from '../textures'
import { bidangTeks } from '../textures/papanTeks'
import { getTeksturSpanduk } from '../textures/spanduk'
import { Instances, ModelInstances, type Titik } from './Instances'
import { Model } from './Model'

const WARNA_HIAS = ['#ff9a1f', '#ff1f4a', '#12b4ff', '#35ff2a']
const WARNA_KURSI = ['#e2382b', '#2f7fe0', '#27a567', '#e2382b']
const LAMPU: Titik[] = [-3.4, 0.1, 3.6].flatMap((x) => [-1.7, 1.6].map((z): Titik => ({ pos: [x, 3.02 + (z > 0 ? 0.36 : 0), z] })))

const meja = MEJA.slice(0, MEJA_AWAL)
const TITIK_MEJA = meja.map((m): Titik => ({ pos: [m.x, 0, m.z] }))
const TITIK_NOMOR = meja.map((m): Titik => ({ pos: [m.x, MEJA_MAKAN.tinggi, m.z - 0.25] }))
const TITIK_KURSI: Titik[] = [
  ...meja.flatMap((m, i) => KURSI.map((k): Titik => ({ pos: [m.x + k.dx, 0, m.z], warna: WARNA_KURSI[i]! }))),
  // Tumpukan kursi cadangan di pojok, dipakai kalau mejanya nambah.
  ...[0, 1, 2, 3].map((i): Titik => ({ pos: [-4.55, i * 0.055, 1.6], rot: [0, i * 0.12, 0], warna: WARNA_KURSI[i]! })),
  ...[0, 1, 2].map((i): Titik => ({ pos: [-4.5, i * 0.055, 2.15], rot: [0, 0.5 + i * 0.14, 0], warna: WARNA_KURSI[i + 1]! })),
]

function Spanduk() {
  const geo = useMemo(() => W.kainSpanduk(5.4, 0.86), [])
  const mat = useMemo(() => {
    // Cahaya lampu menembus kain sedikit, jadi tulisannya tetap kebaca dari jalan.
    const map = getTeksturSpanduk()
    return new MeshStandardMaterial({ map, normalMap: getTexture('kain').normalMap, roughness: 0.8, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.3 })
  }, [])
  const y = TENDA.tinggi - 0.36
  return (
    <>
      <mesh position={[-0.2, y, TENDA.zJalan - 0.14]} rotation-y={Math.PI} geometry={geo} material={mat} />
      <mesh position={[-0.2, y, TENDA.zJalan - 0.02]} geometry={geo} material={mat} />
    </>
  )
}

export function Warung() {
  const g = useMemo(() => {
    const hias = W.kabelLampuHias()
    return {
      terpal: W.terpal(),
      lampu: W.lampuGantung(0.62),
      kabelHias: [{ geo: hias.kabel, mat: 'plastik' as const }],
      titikHias: hias.bohlam.map((pos, i): Titik => ({ pos, warna: WARNA_HIAS[i % 4]!, gain: 2.2, skala: 1.35 })),
      bohlamKecil: W.bohlamKecil(),
      meja: P.mejaMakan(),
      nomor: P.dudukanNomor(),
      angka: meja.map((_, i) => bidangTeks(String(i + 1), 0.13, 0.11)),
      kursi: W.kursi(),
      kasir: P.konterKasir(),
      mesin: P.mesinKasir(),
      stoples: W.stoples(),
      kerupuk: W.kerupukSatuan(),
      isiStoples: W.isiStoples([[KASIR.x + 0.55, KASIR.tinggi, KASIR.z]]),
      papanKasir: bidangTeks('KASIR', 0.9, 0.24),
      gas: W.gasMelon(),
      bumbu: W.bumbu(),
      lantai: P.lantai(10.9, 9.4),
    }
  }, [])
  return (
    <>
      <Model parts={g.lantai} position={[0, 0.022, 0.6]} cast={false} />
      <Model parts={g.terpal} cast={false} />
      <Spanduk />
      <Model parts={g.kabelHias} cast={false} />
      <Instances geo={g.bohlamKecil} mat="nyala" titik={g.titikHias} />
      <ModelInstances parts={g.lampu} titik={LAMPU} />

      <ModelInstances parts={g.meja} titik={TITIK_MEJA} cast />
      <ModelInstances parts={g.nomor} titik={TITIK_NOMOR} />
      {meja.map((m, i) => (
        <group key={i} position={[m.x, MEJA_MAKAN.tinggi, m.z - 0.25]}>
          <Model parts={[{ geo: g.angka[i]!, mat: 'papanTeks' }]} position={[0, 0.076, 0.021]} rotation={[-0.14, 0, 0]} cast={false} />
          <Model parts={[{ geo: g.angka[i]!, mat: 'papanTeks' }]} position={[0, 0.076, -0.021]} rotation={[0.14, Math.PI, 0]} cast={false} />
        </group>
      ))}
      <Instances geo={g.kursi} mat="plastik" titik={TITIK_KURSI} cast />

      <group position={[KASIR.x, 0, KASIR.z]}>
        <Model parts={g.kasir} />
        <Model parts={g.mesin} position={[-0.3, KASIR.tinggi, 0.02]} />
        <Model parts={[{ geo: g.papanKasir, mat: 'papanTeks' }]} position={[0, 0.5, -KASIR.dalam / 2 - 0.012]} rotation={[0, Math.PI, 0]} cast={false} />
        <Model parts={[{ geo: g.papanKasir, mat: 'papanTeks' }]} position={[0, 0.5, KASIR.dalam / 2 + 0.012]} cast={false} />
        <Model parts={g.stoples} position={[0.55, KASIR.tinggi, 0]} />
      </group>
      <Instances geo={g.kerupuk} mat="makanan" titik={g.isiStoples} />
      <Model parts={g.gas} position={[-4.75, 0, 2.75]} />
      <ModelInstances parts={g.bumbu} titik={meja.map((m): Titik => ({ pos: [m.x + 0.02, MEJA_MAKAN.tinggi, m.z + 0.24], skala: 0.8 }))} />

      <SajianMeja />
    </>
  )
}

/** Makanan yang sudah diantar dan piring kotor yang ditinggal. */
function SajianMeja() {
  const sajian = useGame((s) => s.sajian)
  const kotor = useGame((s) => s.kotor)
  const piring = useMemo(() => P.piringKotor(), [])
  return (
    <>
      {sajian.map((s) => (
        <Model key={s.kunci} parts={getMakanan(s.menu)} position={s.pos} rotation={[0, s.pos[0], 0]} />
      ))}
      {kotor.map((id) => {
        const m = MEJA[id >> 1]!
        return <Model key={id} parts={piring} position={[m.x + Math.sign(KURSI[id % 2]!.dx) * 0.26, MEJA_MAKAN.tinggi, m.z]} rotation={[0, id * 1.7, 0]} />
      })}
    </>
  )
}

