import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { DoubleSide, MeshStandardMaterial, type Mesh } from 'three'
import { MENU } from '../../config'
import { getMakanan } from '../geometry/makanan'
import * as W from '../geometry/warung'
import { getMaterials } from '../materials'
import { getTexture } from '../textures'
import { getTeksturSpanduk } from '../textures/spanduk'
import { Instances, type Titik } from './Instances'
import { Model } from './Model'
import { POSISI_MAKANAN, POSISI_NAMPAN, POSISI_STOPLES, SKALA_MAKANAN, TUNGKU } from './tataLetak'

const KURSI: Titik[] = [
  { pos: [-1.55, 0, -2.45], rot: [0, 0.3, 0], warna: '#e2382b' },
  { pos: [-2.25, 0, -2.1], rot: [0, 0.9, 0], warna: '#2f7fe0' },
  { pos: [-2.3, 0, -3.1], rot: [0, 0.1, 0], warna: '#e2382b' },
  { pos: [1.62, 0, -2.5], rot: [0, -0.4, 0], warna: '#2f7fe0' },
  { pos: [2.35, 0, -2.15], rot: [0, 0.2, 0], warna: '#27a567' },
  { pos: [2.35, 0.055, -2.15], rot: [0, 0.32, 0], warna: '#e2382b' },
  { pos: [2.35, 0.11, -2.15], rot: [0, 0.17, 0], warna: '#2f7fe0' },
  { pos: [2.5, 0, -3.2], rot: [0, 0.7, 0], warna: '#27a567' },
]
const WARNA_HIAS = ['#ff9a1f', '#ff1f4a', '#12b4ff', '#35ff2a']

function Api() {
  const ref = useRef<Mesh>(null)
  const geo = useMemo(W.api, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const m = ref.current!
    m.scale.y = 1 + Math.sin(t * 23) * 0.08 + Math.sin(t * 37) * 0.06
    m.rotation.y = Math.sin(t * 9) * 0.05
  })
  return <mesh ref={ref} geometry={geo} material={getMaterials().nyala} dispose={null} />
}

function Spanduk() {
  const geo = useMemo(() => W.kainSpanduk(2.5, 0.42), [])
  const mat = useMemo(() => {
    const kain = getTexture('kain')
    // Cahaya jalan dan lampu hias menembus kain sedikit, jadi tulisannya tetap kebaca.
    const map = getTeksturSpanduk()
    return new MeshStandardMaterial({ map, normalMap: kain.normalMap, roughness: 0.8, side: DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.16 })
  }, [])
  return <mesh position={[0, W.TERPAL.tinggi - 0.36, W.TERPAL.zJalan + 0.1]} geometry={geo} material={mat} />
}

export function Warung() {
  const g = useMemo(() => {
    const hias = W.kabelLampuHias()
    return {
      meja: W.meja(),
      terpal: W.terpal(),
      lampu: W.lampuGantung(0.5),
      hias: { kabel: [{ geo: hias.kabel, mat: 'plastik' as const }], titik: hias.bohlam.map((pos, i): Titik => ({ pos, warna: WARNA_HIAS[i % 4]!, gain: 2.2 })) },
      bohlamKecil: W.bohlamKecil(),
      kompor: W.kompor(),
      wajan: W.wajan(),
      stoples: W.stoples(),
      kerupuk: W.kerupukSatuan(),
      isiStoples: W.isiStoples(POSISI_STOPLES),
      bumbu: W.bumbu(),
      nampan: W.nampan(),
      kursi: W.kursi(),
      gas: W.gasMelon(),
    }
  }, [])

  return (
    <>
      <Model parts={g.meja} />
      <Model parts={g.terpal} cast={false} />
      <Spanduk />
      <Model parts={g.hias.kabel} cast={false} />
      <Instances geo={g.bohlamKecil} mat="nyala" titik={g.hias.titik} />
      {[-0.58, 0.58, -1.75, 1.75].map((x) => (
        <Model key={x} parts={g.lampu} position={[x, 2.52, -0.35]} cast={false} />
      ))}

      <group position={TUNGKU}>
        <Model parts={g.kompor} />
        <Api />
        <Model parts={g.wajan} position={[0, 0.142, 0]} rotation={[0, -0.25, 0]} />
      </group>
      <Model parts={g.gas} position={[-1.95, 0, -0.2]} />

      {POSISI_STOPLES.map((p, i) => (
        <Model key={i} parts={g.stoples} position={p} />
      ))}
      <Instances geo={g.kerupuk} mat="makanan" titik={g.isiStoples} />
      <Model parts={g.bumbu} position={[0.06, W.MEJA.tinggi, -0.5]} />

      <Model parts={g.nampan} position={POSISI_NAMPAN} />
      {MENU.map((m) => (
        <Model key={m.id} parts={getMakanan(m.id)} position={POSISI_MAKANAN[m.id]} scale={SKALA_MAKANAN} />
      ))}

      <Instances geo={g.kursi} mat="plastik" titik={KURSI} cast />
    </>
  )
}
