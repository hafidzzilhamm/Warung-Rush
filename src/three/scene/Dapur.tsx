import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import type { MenuId } from '../../config'
import { DAPUR, STASIUN } from '../../game/peta'
import { infoMenu } from '../../game/sim'
import { dunia, useGame } from '../../store/game'
import { getMakanan } from '../geometry/makanan'
import * as P from '../geometry/perabot'
import * as W from '../geometry/warung'
import { bidangTeks } from '../textures/papanTeks'
import { Model } from './Model'

const Y = DAPUR.tinggi

/** Kompor dengan wajan atau panci. Api, isi, sutil, dan piring yang sudah matang mengikuti tungku di simulasi. */
function Tungku({ menu, x }: { menu: 'nasiGoreng' | 'mieGoreng' | 'bakso'; x: number }) {
  const g = useMemo(() => {
    const kuah = menu === 'bakso'
    return { kompor: W.kompor(), wajan: kuah ? W.panci() : W.wajan(), isi: kuah ? W.isiPanci() : W.isiWajan(menu), sutil: kuah ? null : W.sutil(), api: [{ geo: W.api(), mat: 'nyala' as const }] }
  }, [menu])
  const api = useRef<Group>(null)
  const wajan = useRef<Group>(null)
  const isi = useRef<Group>(null)
  const sutil = useRef<Group>(null)
  const siap = useRef<Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const tungku = dunia.sim.tungku.find((k) => k.menu === menu)
    const masak = (tungku?.masak ?? false) && dunia.sim.kejutan?.jenis !== 'gas'
    api.current!.visible = masak
    api.current!.scale.set(1.35, 1.35 + Math.sin(t * 23) * 0.12 + Math.sin(t * 37) * 0.1, 1.35)
    // Panci bakso selalu berisi, wajan hanya waktu dipakai.
    isi.current!.visible = masak || !g.sutil
    isi.current!.position.y = masak ? Math.abs(Math.sin(t * 7)) * (g.sutil ? 0.016 : 0.006) : 0
    isi.current!.rotation.y = masak ? t * (g.sutil ? 1.6 : 0.5) : 0
    wajan.current!.rotation.z = masak ? Math.sin(t * 14) * (g.sutil ? 0.03 : 0.008) : 0
    sutil.current?.position.set(masak ? Math.cos(t * 6) * 0.07 : 0.05, 0.07, masak ? Math.sin(t * 6) * 0.06 : 0.04)
    siap.current!.children.forEach((c, i) => (c.visible = i < (tungku?.siap ?? 0)))
  })
  return (
    <>
      {/* Diputar supaya kenop kompor menghadap pemain. */}
      <group position={[x, Y, DAPUR.z - 0.02]} rotation={[0, Math.PI, 0]}>
        <Model parts={g.kompor} />
        <group ref={api}>
          <Model parts={g.api} />
        </group>
        <group ref={wajan} position={[0, 0.142, 0]}>
          <Model parts={g.wajan} />
          <group ref={isi}>
            <Model parts={g.isi} />
          </group>
          {g.sutil && (
            <group ref={sutil}>
              <Model parts={g.sutil} />
            </group>
          )}
        </group>
      </group>
      <group ref={siap} position={[x + 0.52, Y, DAPUR.z]}>
        {[-0.27, 0, 0.27].map((z) => (
          <group key={z} position={[0, 0, z]}>
            <Model parts={getMakanan(menu)} scale={0.78} />
          </group>
        ))}
      </group>
    </>
  )
}

const X = (menu: MenuId) => STASIUN.find((s) => s.menu === menu)!.x

export function Dapur() {
  const menu = useGame((s) => s.menu)
  const g = useMemo(
    () => ({
      konter: P.konterDapur(),
      papan: STASIUN.map((s) => bidangTeks(infoMenu[s.menu].nama, 1.15, 0.24)),
      etalase: P.etalase(),
      dispenser: P.dispenserTeh(),
      termos: P.termos(),
      teko: W.tekoJeruk(),
      bumbu: W.bumbu(),
    }),
    [],
  )
  return (
    <>
      <Model parts={g.konter} position={[DAPUR.x, 0, DAPUR.z]} />
      {STASIUN.map((s, i) => menu.includes(s.menu) && (
        <Model key={s.menu} parts={[{ geo: g.papan[i]!, mat: 'papanTeks' }]} position={[s.x, 0.52, DAPUR.z - DAPUR.dalam / 2 - 0.012]} rotation={[0, Math.PI, 0]} cast={false} />
      ))}
      <Tungku menu="nasiGoreng" x={X('nasiGoreng')} />
      <Tungku menu="mieGoreng" x={X('mieGoreng')} />
      {menu.includes('bakso') && <Tungku menu="bakso" x={X('bakso')} />}
      {menu.includes('esJeruk') && (
        <group position={[X('esJeruk'), Y, DAPUR.z]}>
          <Model parts={g.teko} position={[0.22, 0, 0.1]} />
          <Model parts={getMakanan('esJeruk')} position={[-0.02, 0, -0.18]} scale={1.15} />
          <Model parts={getMakanan('esJeruk')} position={[-0.24, 0, -0.16]} rotation={[0, 2, 0]} scale={1.15} />
        </group>
      )}
      <Model parts={g.bumbu} position={[-1.86, Y, DAPUR.z + 0.1]} rotation={[0, Math.PI, 0]} />

      <group position={[X('gorengan'), Y, DAPUR.z]} rotation={[0, Math.PI, 0]}>
        <Model parts={g.etalase} />
        <Model parts={getMakanan('gorengan')} position={[-0.18, 0.025, 0.02]} />
        <Model parts={getMakanan('gorengan')} position={[0.18, 0.025, 0.02]} rotation={[0, 2, 0]} />
      </group>
      <group position={[X('esTeh'), Y, DAPUR.z]}>
        <Model parts={g.dispenser} position={[0.18, 0, 0.12]} />
        <Model parts={getMakanan('esTeh')} position={[-0.16, 0, -0.12]} scale={1.15} />
        <Model parts={getMakanan('esTeh')} position={[-0.34, 0, 0.04]} rotation={[0, 2, 0]} scale={1.15} />
      </group>
      <group position={[X('kopi'), Y, DAPUR.z]}>
        <Model parts={g.termos} position={[0.24, 0, 0.12]} />
        <Model parts={getMakanan('kopi')} position={[-0.02, 0, -0.14]} rotation={[0, 0.6, 0]} scale={1.15} />
        <Model parts={getMakanan('kopi')} position={[-0.32, 0, 0.06]} rotation={[0, 2.4, 0]} scale={1.15} />
      </group>
    </>
  )
}
