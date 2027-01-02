import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import type { MenuId } from '../../config'
import { DAPUR, DINDING_DAPUR, STASIUN, X_KHAS } from '../../game/peta'
import { infoMenu } from '../../game/sim'
import { gepeng } from '../../lib/rasa'
import { dunia, useGame } from '../../store/game'
import * as K from '../geometry/khas'
import { getMakanan } from '../geometry/makanan'
import * as P from '../geometry/perabot'
import { TINGGI_LOKET } from '../geometry/ruko'
import * as W from '../geometry/warung'
import { bidangTeks } from '../textures/papanTeks'
import { LAMA_LONCAT } from './Gerak'
import { Model } from './Model'

const Y = DAPUR.tinggi

const SELESAI = LAMA_LONCAT + 0.42

/** Porsi matang yang siap diambil di samping tungkunya. */
function Siap({ menu, x }: { menu: MenuId; x: number }) {
  const ref = useRef<Group>(null)
  const umur = useRef<number[]>([])
  const lalu = useRef(Infinity)
  useFrame((_, delta) => {
    const n = dunia.sim.tungku.find((k) => k.menu === menu)?.siap ?? 0
    // Yang baru matang loncat dulu dari tungkunya.
    for (let i = lalu.current; i < n; i++) umur.current[i] = 0
    lalu.current = n
    ref.current!.children.forEach((c, i) => {
      c.visible = i < n
      const t = umur.current[i] ?? SELESAI
      if (t >= SELESAI) return
      umur.current[i] = Math.min(SELESAI, t + Math.min(delta, 0.1))
      const u = Math.min(1, umur.current[i]! / LAMA_LONCAT)
      const [datar, tegak] = gepeng((umur.current[i]! - LAMA_LONCAT) / 0.42, 0.45)
      c.position.x = -0.52 * (1 - u)
      c.position.y = Math.sin(u * Math.PI) * 0.3 + 0.12 * (1 - u)
      c.scale.set(datar, tegak, datar)
    })
  })
  return (
    <group ref={ref} position={[x + 0.52, Y, DAPUR.z]}>
      {[-0.27, 0, 0.27].map((z) => (
        <group key={z} position-z={z}>
          <Model parts={getMakanan(menu)} scale={0.78} />
        </group>
      ))}
    </group>
  )
}

const sedangMasak = (menu: MenuId) => (dunia.sim.tungku.find((k) => k.menu === menu)?.masak ?? false) && dunia.sim.kejutan?.jenis !== 'gas'

/** Panggangan arang buat menu khas cabangnya. */
function Panggangan({ menu }: { menu: K.MenuKhas }) {
  const g = useMemo(() => ({ ...K.panggangan(), isi: K.isiPanggangan(menu) }), [menu])
  const bara = useRef<Group>(null)
  const isi = useRef<Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const masak = sedangMasak(menu)
    bara.current!.visible = isi.current!.visible = masak
    bara.current!.scale.y = 1 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.04
    isi.current!.position.y = K.TINGGI_PANGGANGAN - 0.008 + Math.max(0, Math.sin(t * 3)) * 0.006
  })
  return (
    <>
      <group position={[X_KHAS, Y, DAPUR.z]}>
        <Model parts={g.badan} />
        <group ref={bara}>
          <Model parts={g.bara} cast={false} />
        </group>
        <group ref={isi}>
          <Model parts={g.isi} />
        </group>
      </group>
      <Siap menu={menu} x={X_KHAS} />
    </>
  )
}

const JEDA_LAMBUNG = 1.9

/** Kompor dengan wajan atau panci. Api, isi, sutil, dan piring yang sudah matang mengikuti tungku di simulasi. */
function Tungku({ menu, x, koki }: { menu: 'nasiGoreng' | 'mieGoreng' | 'bakso'; x: number; koki: boolean }) {
  const g = useMemo(() => {
    const kuah = menu === 'bakso'
    return { kompor: W.kompor(), wajan: kuah ? W.panci() : W.wajan(), isi: kuah ? W.isiPanci() : W.isiWajan(menu), sutil: kuah ? null : W.sutil(), api: [{ geo: W.api(), mat: 'nyala' as const }] }
  }, [menu])
  const api = useRef<Group>(null)
  const wajan = useRef<Group>(null)
  const isi = useRef<Group>(null)
  const sutil = useRef<Group>(null)
  const mulai = useRef(-1)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const masak = sedangMasak(menu)
    if (!masak) mulai.current = -1
    else if (mulai.current < 0) mulai.current = t
    // Wajannya dihentak waktu mulai masak dan tiap beberapa saat, isinya ikut melambung.
    const u = ((t - mulai.current) % JEDA_LAMBUNG) / 0.42
    const lambung = masak && g.sutil && u < 1 ? Math.sin(u * Math.PI) : 0
    api.current!.visible = masak
    api.current!.scale.set(1.35, 1.35 + Math.sin(t * 23) * 0.12 + Math.sin(t * 37) * 0.1, 1.35)
    // Panci bakso selalu berisi, wajan hanya waktu dipakai.
    isi.current!.visible = masak || !g.sutil
    isi.current!.position.y = (masak ? Math.abs(Math.sin(t * 7)) * (g.sutil ? 0.016 : 0.006) : 0) + lambung * 0.17
    isi.current!.rotation.x = lambung * 0.35
    wajan.current!.position.y = 0.142 + lambung * 0.045
    wajan.current!.rotation.x = lambung * -0.16
    isi.current!.rotation.y = masak ? t * (g.sutil ? 1.6 : 0.5) : 0
    wajan.current!.rotation.z = masak ? Math.sin(t * 14) * (g.sutil ? 0.03 : 0.008) : 0
    sutil.current?.position.set(masak ? Math.cos(t * 6) * 0.07 : 0.05, 0.07, masak ? Math.sin(t * 6) * 0.06 : 0.04)
  })
  return (
    <>
      {/* Kenopnya menghadap yang masak: pemain di depan, atau koki di balik konter. */}
      <group position={[x, Y, DAPUR.z - 0.02]} rotation={[0, koki ? 0 : Math.PI, 0]}>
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
      <Siap menu={menu} x={x} />
    </>
  )
}

const X = (menu: MenuId) => STASIUN.find((s) => s.menu === menu)!.x

export function Dapur() {
  const menu = useGame((s) => s.menu)
  const ruko = useGame((s) => s.ruko)
  const koki = useGame((s) => s.karyawan.some((k) => k.peran === 'koki'))
  const khas = menu.find((m): m is K.MenuKhas => Boolean(infoMenu[m].lokasi))
  const g = useMemo(
    () => ({
      konter: P.konterDapur(),
      papan: STASIUN.map((s) => bidangTeks(infoMenu[s.menu].nama, infoMenu[s.menu].cara === 'masak' ? 1.12 : 0.84, infoMenu[s.menu].cara === 'masak' ? 0.24 : 0.18)),
      etalase: P.etalase(),
      dispenser: P.dispenserTeh(),
      termos: P.termos(),
      teko: W.tekoJeruk(),
      kendi: K.kendiJahe(),
      bumbu: W.bumbu(),
    }),
    [],
  )
  return (
    <>
      <Model parts={g.konter} position={[DAPUR.x, 0, DAPUR.z]} />
      {STASIUN.map((s, i) => menu.includes(s.menu) && (
        <Model key={s.menu} parts={[{ geo: g.papan[i]!, mat: 'papanTeks' }]} position={ruko ? [s.x, TINGGI_LOKET + 0.24, DINDING_DAPUR.z0 - 0.012] : [s.x, 0.52, DAPUR.z - DAPUR.dalam / 2 - 0.012]} rotation={[0, Math.PI, 0]} cast={false} />
      ))}
      <Tungku menu="nasiGoreng" x={X('nasiGoreng')} koki={koki} />
      <Tungku menu="mieGoreng" x={X('mieGoreng')} koki={koki} />
      {menu.includes('bakso') && <Tungku menu="bakso" x={X('bakso')} koki={koki} />}
      {khas && <Panggangan key={khas} menu={khas} />}
      {menu.includes('wedangJahe') && (
        <group position={[X('wedangJahe'), Y, DAPUR.z]}>
          <Model parts={g.kendi} position={[0.2, 0, 0.1]} />
          <Model parts={getMakanan('wedangJahe')} position={[-0.08, 0, -0.17]} rotation={[0, 0.5, 0]} scale={1.1} />
          <Model parts={getMakanan('wedangJahe')} position={[-0.29, 0, 0.0]} rotation={[0, 2.2, 0]} scale={1.1} />
        </group>
      )}
      {menu.includes('esJeruk') && (
        <group position={[X('esJeruk'), Y, DAPUR.z]}>
          <Model parts={g.teko} position={[0.22, 0, 0.1]} />
          <Model parts={getMakanan('esJeruk')} position={[-0.02, 0, -0.18]} scale={1.15} />
          <Model parts={getMakanan('esJeruk')} position={[-0.24, 0, -0.16]} rotation={[0, 2, 0]} scale={1.15} />
        </group>
      )}
      <Model parts={g.bumbu} position={[-2.08, Y, DAPUR.z + 0.26]} rotation={[0, Math.PI, 0]} />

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
