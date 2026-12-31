import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { AKUARIUM, DAPUR, KASIR, potTanaman } from '../../game/peta'
import { sekali } from '../../lib/sekali'
import { useGame } from '../../store/game'
import * as P from '../geometry/pajangan'
import { usePajangan } from '../hias'
import { MukaWarung } from './JauhLensa'
import { Model } from './Model'

const MODEL = {
  pot: sekali(P.potTanaman),
  lampion: sekali(P.lampion),
  akuarium: sekali(P.akuarium),
  ikan: sekali(() => ['#ff7a14', '#ffcb3d', '#ff3b5c', '#f4f6fa'].map(P.ikan)),
  maneki: sekali(P.maneki),
  piala: sekali(P.piala),
}

function Akuarium() {
  const ikan = useRef<(Group | null)[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    ikan.current.forEach((g, i) => {
      if (!g) return
      const w = 0.32 + i * 0.07
      const f = t * w + i * 1.9
      g.position.set(P.AIR.dalam / 2 - 0.004, P.AIR.y - 0.08 + i * 0.062 + Math.sin(t * 1.3 + i) * 0.014, Math.sin(f) * 0.31)
      g.rotation.set(0, Math.cos(f) >= 0 ? 0 : Math.PI, Math.sin(t * 9 + i) * 0.05)
    })
  })
  return (
    <group position={[AKUARIUM.x, 0.02, AKUARIUM.z]}>
      <Model parts={MODEL.akuarium()} />
      {MODEL.ikan().map((parts, i) => (
        <group key={i} ref={(g) => void (ikan.current[i] = g)}>
          <Model parts={parts} cast={false} />
        </group>
      ))}
    </group>
  )
}

function Maneki() {
  const tangan = useRef<Group>(null)
  const g = MODEL.maneki()
  useFrame(({ clock }) => void (tangan.current!.rotation.x = 0.15 + Math.max(-0.2, Math.sin(clock.elapsedTime * 3.4)) * 0.6))
  return (
    // Menghadap jalan, menyambut yang antre.
    <group position={[KASIR.x + 0.17, KASIR.tinggi, KASIR.z - 0.08]} rotation={[0, Math.PI, 0]}>
      <Model parts={g.badan} />
      <group ref={tangan} position={P.BAHU_MANEKI}>
        <Model parts={g.tangan} />
      </group>
    </group>
  )
}

export function Pajangan() {
  const tanaman = usePajangan('tanaman')
  const ruko = useGame((s) => s.ruko)
  const lampion = usePajangan('lampion')
  const akuarium = usePajangan('akuarium')
  const maneki = usePajangan('maneki')
  const piala = usePajangan('piala')
  return (
    <>
      {tanaman && potTanaman(ruko).map((p) => <Model key={p.x} parts={MODEL.pot()} position={[p.x, 0.02, p.z]} />)}
      {lampion && (
        <MukaWarung>
          {P.TITIK_LAMPION.map((p) => (
            <Model key={p[0]} parts={MODEL.lampion()} position={p} cast={false} />
          ))}
        </MukaWarung>
      )}
      {akuarium && <Akuarium />}
      {maneki && <Maneki />}
      {piala && <Model parts={MODEL.piala()} position={[2.06, DAPUR.tinggi, DAPUR.z - 0.12]} rotation={[0, Math.PI, 0]} scale={1.15} />}
    </>
  )
}
