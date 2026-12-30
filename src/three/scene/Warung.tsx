import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { GAS, KASIR, KURSI, MEJA, MEJA_MAKAN, TENDA, TUMPUKAN_KURSI } from '../../game/peta'
import { useGame } from '../../store/game'
import * as P from '../geometry/perabot'
import * as W from '../geometry/warung'
import { getMakanan } from '../geometry/makanan'
import { getTexture } from '../textures'
import { sekaliPer } from '../../lib/sekali'
import { bangunanRuko } from '../geometry/tambahan'
import { bidangTeks } from '../textures/papanTeks'
import { getTeksturSpanduk } from '../textures/spanduk'
import { useHias, warnaHias } from '../hias'
import { Muncul } from './Gerak'
import { Instances, ModelInstances, type Titik } from './Instances'
import { TanpaPantulan } from '../efek/Pantulan'
import { JauhLensa, MukaWarung } from './JauhLensa'
import { Model } from './Model'
import { Pajangan } from './Pajangan'

export const LAMPU: Titik[] = [-3.4, 0.1, 3.6].flatMap((x) => [-1.7, 1.6].map((z): Titik => ({ pos: [x, 3.02 + (z > 0 ? 0.36 : 0), z] })))

/** Meja di luar tenda punya lantai dan payung sendiri. */
const diLuar = (m: { x: number }) => Math.abs(m.x) > TENDA.x

const titikMeja = (jumlah: number, warna: string[]) => {
  const warnaKursi = (i: number) => warna[i % warna.length]!
  const meja = MEJA.slice(0, jumlah)
  return {
    meja: meja.map((m): Titik => ({ pos: [m.x, 0.02, m.z] })),
    nomor: meja.map((m): Titik => ({ pos: [m.x, MEJA_MAKAN.tinggi + 0.02, m.z - 0.25] })),
    bumbu: meja.map((m): Titik => ({ pos: [m.x + 0.02, MEJA_MAKAN.tinggi + 0.02, m.z + 0.24], skala: 0.8 })),
    kursi: [
      ...meja.flatMap((m, i) => KURSI.map((k): Titik => ({ pos: [m.x + k.dx, 0.02, m.z], warna: warnaKursi(i) }))),
      // Tumpukan kursi cadangan di pojok. Jaraknya cukup supaya kakinya tidak saling tembus.
      ...TUMPUKAN_KURSI.flatMap((p, t) => Array.from({ length: 4 - t }, (_, i): Titik => ({ pos: [p.x, 0.02 + i * 0.125, p.z], rot: [0, t * 0.4, 0], warna: warnaKursi(t) }))),
    ],
  }
}

function Spanduk() {
  const geo = useMemo(() => W.kainSpanduk(5.4, 0.86), [])
  const mat = useMemo(() => {
    // Cahaya lampu menembus kain sedikit, jadi tulisannya tetap kebaca dari jalan.
    const map = getTeksturSpanduk()
    return new MeshStandardMaterial({ map, normalMap: getTexture('kain').normalMap, roughness: 0.8, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.3 })
  }, [])
  const y = TENDA.tinggi - 0.36
  return (
    <MukaWarung>
      <mesh position={[-0.2, y, TENDA.zJalan - 0.14]} rotation-y={Math.PI} geometry={geo} material={mat} />
      <mesh position={[-0.2, y, TENDA.zJalan - 0.02]} geometry={geo} material={mat} />
    </MukaWarung>
  )
}

// Ruko bawaannya merah bata, bukan warna terpalnya.
const modelRuko = sekaliPer((id) => bangunanRuko(id === 'atap-klasik' ? ['#8f2318', '#b5402b'] : warnaHias(id)))
const modelTerpal = sekaliPer((id) => W.terpal(warnaHias(id)))
const modelLantai = sekaliPer((id) => ({ dalam: P.lantai(10.9, 9.4, warnaHias(id)[0]), luar: P.lantai(2.5, 2.6, warnaHias(id)[0]) }))

function Ruko({ atap }: { atap: string }) {
  const g = modelRuko(atap)
  return (
    <>
      <Model parts={g.dalam} cast={false} />
      <MukaWarung>
        <Model parts={g.muka} cast={false} />
      </MukaWarung>
    </>
  )
}

export function Warung() {
  const jumlah = useGame((s) => s.jumlahMeja)
  const ruko = useGame((s) => s.ruko)
  const atap = useHias('atap')
  const lampu = useHias('lampu')
  const kursi = useHias('kursi')
  const lantai = modelLantai(useHias('lantai'))
  const titik = useMemo(() => titikMeja(jumlah, warnaHias(kursi)), [jumlah, kursi])
  const meja = MEJA.slice(0, jumlah)
  const g = useMemo(() => {
    const hias = W.kabelLampuHias()
    return {
      lampu: W.lampuGantung(0.62),
      kabelHias: [{ geo: hias.kabel, mat: 'plastik' as const }],
      bohlam: hias.bohlam,
      bohlamKecil: W.bohlamKecil(),
      meja: P.mejaMakan(),
      nomor: P.dudukanNomor(),
      angka: MEJA.map((_, i) => bidangTeks(String(i + 1), 0.13, 0.11)),
      kursi: W.kursi(),
      kasir: P.konterKasir(),
      mesin: P.mesinKasir(),
      stoples: W.stoples(),
      kerupuk: W.kerupukSatuan(),
      isiStoples: W.isiStoples([[KASIR.x + 0.55, KASIR.tinggi, KASIR.z]]),
      papanKasir: bidangTeks('KASIR', 0.9, 0.24),
      gas: W.gasMelon(),
      bumbu: W.bumbu(),
      payung: W.payung(),
    }
  }, [])
  const titikHias = useMemo(() => {
    const w = warnaHias(lampu)
    return g.bohlam.map((pos, i): Titik => ({ pos, warna: w[i % w.length]!, gain: 2.2, skala: 1.35 }))
  }, [g, lampu])
  return (
    <>
      <Model parts={lantai.dalam} position={[0, 0.022, 0.6]} cast={false} urutan={1} />
      {ruko ? (
        <Ruko atap={atap} />
      ) : (
        <>
          <Model parts={modelTerpal(atap)} cast={false} />
          <Spanduk />
        </>
      )}
      <Model parts={g.kabelHias} cast={false} />
      <Instances geo={g.bohlamKecil} mat="lampu" titik={titikHias} />
      <Pajangan />
      {LAMPU.map((l) => (
        <JauhLensa key={l.pos.join()} pos={l.pos} radius={1.5}>
          <Model parts={g.lampu} position={l.pos} cast={false} />
        </JauhLensa>
      ))}

      <ModelInstances parts={g.meja} titik={titik.meja} cast />
      <TanpaPantulan>
        <ModelInstances parts={g.nomor} titik={titik.nomor} />
      {meja.map((m, i) => (
        <group key={i} position={[m.x, MEJA_MAKAN.tinggi + 0.02, m.z - 0.25]}>
          <Model parts={[{ geo: g.angka[i]!, mat: 'papanTeks' }]} position={[0, 0.076, 0.021]} rotation={[-0.14, 0, 0]} cast={false} />
          <Model parts={[{ geo: g.angka[i]!, mat: 'papanTeks' }]} position={[0, 0.076, -0.021]} rotation={[0.14, Math.PI, 0]} cast={false} />
        </group>
      ))}
      <Instances geo={g.kursi} mat="plastik" titik={titik.kursi} cast />
      <Instances geo={g.kerupuk} mat="makanan" titik={g.isiStoples} />
      <Model parts={g.gas} position={[GAS.x, 0, GAS.z]} />
      <ModelInstances parts={g.bumbu} titik={titik.bumbu} />
      <SajianMeja />
      </TanpaPantulan>

      <group position={[KASIR.x, 0, KASIR.z]}>
        <Model parts={g.kasir} />
        <Model parts={g.mesin} position={[-0.3, KASIR.tinggi, 0.02]} />
        <Model parts={[{ geo: g.papanKasir, mat: 'papanTeks' }]} position={[0, 0.5, -KASIR.dalam / 2 - 0.012]} rotation={[0, Math.PI, 0]} cast={false} />
        <Model parts={[{ geo: g.papanKasir, mat: 'papanTeks' }]} position={[0, 0.5, KASIR.dalam / 2 + 0.012]} cast={false} />
        <Model parts={g.stoples} position={[0.55, KASIR.tinggi, 0]} />
      </group>
      {meja.filter(diLuar).map((m) => (
        <group key={m.x} position={[m.x, 0, m.z]}>
          <Model parts={lantai.luar} position={[0, 0.016, 0]} cast={false} />
          <JauhLensa pos={[m.x, 2.4, m.z]} radius={2.6}>
            <Model parts={g.payung} />
          </JauhLensa>
        </group>
      ))}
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
        <group key={s.kunci} position={s.pos}>
          <Muncul>
            <Model parts={getMakanan(s.menu)} rotation={[0, s.pos[0], 0]} scale={s.skala} />
          </Muncul>
        </group>
      ))}
      {kotor.map((id) => {
        const m = MEJA[id >> 1]!
        return <Model key={id} parts={piring} position={[m.x + Math.sign(KURSI[id % 2]!.dx) * 0.26, MEJA_MAKAN.tinggi + 0.02, m.z]} rotation={[0, id * 1.7, 0]} />
      })}
    </>
  )
}

