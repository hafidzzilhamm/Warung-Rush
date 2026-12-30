import { useEffect, useLayoutEffect, useRef } from 'react'
import type { SpotLight } from 'three'
import { GRAFIS } from '../../config'
import { tingkatGrafis, useSetelan } from '../../store/setelan'

/** Satu lampu berbayangan dari atas tenda, sisanya cahaya isian tanpa bayangan. */
export function Cahaya() {
  const utama = useRef<SpotLight>(null)
  useLayoutEffect(() => {
    const l = utama.current!
    l.target.position.set(0, 0, 0.5)
    l.target.updateMatrixWorld()
  }, [])
  const peta = GRAFIS.tingkat[useSetelan(tingkatGrafis)].shadowMap
  useEffect(() => {
    const { shadow } = utama.current!
    if (shadow.mapSize.x === peta) return
    shadow.mapSize.set(peta, peta)
    // Dibuang supaya dibuat ulang dengan ukuran baru.
    shadow.map?.dispose()
    shadow.map = null
  }, [peta])
  return (
    <>
      <hemisphereLight args={['#5a74cc', '#3a2a30', 0.9]} />
      {/* Bulan: biru tipis buat jalanan. */}
      <directionalLight position={[-6, 10, -7]} color="#7f9bff" intensity={0.85} />
      <spotLight
        ref={utama}
        position={[1.2, 7.8, 0.6]}
        color="#ffd0a0"
        intensity={150}
        angle={0.82}
        penumbra={0.55}
        decay={1.7}
        distance={16}
        castShadow
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-camera-near={2}
        shadow-camera-far={11}
      />
      {/* Lampu gantung di bawah terpal: menerangi wajah dan sisi samping benda. */}
      <pointLight position={[-2.5, 2.7, 1.7]} color="#ffc48a" intensity={15} distance={8} decay={1.7} />
      <pointLight position={[2.6, 2.7, 1.5]} color="#ffc48a" intensity={15} distance={8} decay={1.7} />
      {/* Pantulan neon di jalan. */}
      <pointLight position={[-5, 2.6, -8.4]} color="#ff3f8e" intensity={26} distance={11} decay={1.7} />
      <pointLight position={[5, 2.6, -8.4]} color="#2fd0ff" intensity={26} distance={11} decay={1.7} />
    </>
  )
}
