import { Canvas } from '@react-three/fiber'
import { ACESFilmicToneMapping, PCFShadowMap } from 'three'
import { GRAFIS } from '../config'
import { useApp } from '../store/app'
import { Cahaya } from './scene/Cahaya'
import { Jalan } from './scene/Jalan'
import { Kamera } from './scene/Kamera'
import { Pembeli } from './scene/Pembeli'
import { PotretLingkungan } from './scene/PotretLingkungan'
import { Z_PEMBELI } from './scene/tataLetak'
import { Warung } from './scene/Warung'

export function Dunia() {
  const seed = useApp((s) => s.seedPembeli)
  const siap = useApp((s) => s.setSiap)
  return (
    <Canvas
      shadows={{ type: PCFShadowMap }}
      dpr={[1, GRAFIS.pixelRatioMaks]}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping, toneMappingExposure: GRAFIS.exposure }}
      onCreated={(s) => {
        if (import.meta.env.DEV) Object.assign(window, { __r3f: s })
      }}
    >
      <color attach="background" args={['#0a1230']} />
      <fogExp2 attach="fog" args={['#101a3c', 0.042]} />
      <Kamera />
      <Cahaya />
      <Jalan />
      <Warung />
      <Pembeli key={seed} seed={seed} position={[0, 0, Z_PEMBELI]} />
      <PotretLingkungan onSelesai={siap} />
    </Canvas>
  )
}
