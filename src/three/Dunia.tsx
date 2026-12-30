import { Canvas } from '@react-three/fiber'
import { ACESFilmicToneMapping, PCFShadowMap } from 'three'
import { GRAFIS } from '../config'
import { useApp } from '../store/app'
import { dunia, useGame } from '../store/game'
import { kamera } from '../game/masukan'
import { langkah } from '../game/sim'
import { Cahaya } from './scene/Cahaya'
import { Dapur } from './scene/Dapur'
import { Jalan } from './scene/Jalan'
import { Mesin } from './scene/Mesin'
import { Pemain, SemuaKaryawan, SemuaPelanggan } from './scene/Orang'
import { Penunjuk } from './scene/Penunjuk'
import { PotretLingkungan } from './scene/PotretLingkungan'
import { Warung } from './scene/Warung'

export function Dunia() {
  const siap = useApp((s) => s.setSiap)
  return (
    <Canvas
      shadows={{ type: PCFShadowMap }}
      dpr={[1, GRAFIS.pixelRatioMaks]}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping, toneMappingExposure: GRAFIS.exposure }}
      onCreated={(s) => {
        // Buat ngukur dan ngetes dari luar. Tidak ikut di hasil build biasa.
        if (import.meta.env.DEV || import.meta.env.MODE === 'uji') Object.assign(window, { __r3f: s, __dunia: dunia, __game: useGame, __kamera: kamera, __langkah: langkah })
      }}
    >
      <color attach="background" args={['#0a1230']} />
      <fogExp2 attach="fog" args={['#121c42', 0.032]} />
      <Mesin />
      <Cahaya />
      <Jalan />
      <Warung />
      <Dapur />
      <Pemain />
      <SemuaKaryawan />
      <SemuaPelanggan />
      <Penunjuk />
      <PotretLingkungan onSelesai={siap} />
    </Canvas>
  )
}
