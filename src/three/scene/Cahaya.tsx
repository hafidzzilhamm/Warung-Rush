import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import type { PointLight, SpotLight } from 'three'
import { GRAFIS } from '../../config'
import { TUNGKU } from './tataLetak'

/** Satu lampu berbayangan di atas meja, sisanya cahaya isian tanpa bayangan. */
export function Cahaya() {
  const utama = useRef<SpotLight>(null)
  const api = useRef<PointLight>(null)
  useLayoutEffect(() => {
    const l = utama.current!
    l.target.position.set(0, 0.7, -0.45)
    l.target.updateMatrixWorld()
  }, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    api.current!.intensity = 0.8 + Math.sin(t * 17) * 0.1 + Math.sin(t * 29.3) * 0.08
  })
  return (
    <>
      <hemisphereLight args={['#4a64b8', '#2a2030', 0.55]} />
      <spotLight
        ref={utama}
        position={[0.15, 2.72, 0.75]}
        color="#ffd0a0"
        intensity={30}
        angle={1.12}
        penumbra={0.85}
        decay={1.7}
        distance={9}
        castShadow
        shadow-mapSize={[GRAFIS.shadowMap, GRAFIS.shadowMap]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.018}
        shadow-camera-near={0.4}
        shadow-camera-far={7}
      />
      <pointLight ref={api} position={[TUNGKU[0], TUNGKU[1] + 0.12, TUNGKU[2] + 0.1]} color="#ff8a3c" distance={1.6} decay={2} />
      {/* Pantulan neon dari seberang jalan, jadi rim light di punggung dan bahu pembeli. */}
      <pointLight position={[-2.6, 2.1, -3.2]} color="#ff3f8e" intensity={13} distance={8} decay={1.8} />
      <pointLight position={[2.7, 2.2, -3.2]} color="#2fd0ff" intensity={13} distance={8} decay={1.8} />
    </>
  )
}
