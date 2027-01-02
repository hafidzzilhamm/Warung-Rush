import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { type Group, MeshStandardMaterial } from 'three'
import type { LokasiId } from '../../config'
import { DINDING_DAPUR, GAS, KASIR, KURSI, MEJA, MEJA_MAKAN, mejaLuar, TENDA, TUMPUKAN_KURSI } from '../../game/peta'
import { useGame } from '../../store/game'
import * as P from '../geometry/perabot'
import * as W from '../geometry/warung'
import { getMakanan } from '../geometry/makanan'
import { getTexture } from '../textures'
import { sekali, sekaliPer } from '../../lib/sekali'
import * as R from '../geometry/ruko'
import { bidangTeks } from '../textures/papanTeks'
import { getTeksturSpanduk } from '../textures/spanduk'
import { useHias, warnaHias } from '../hias'
import { Mendarat } from './Gerak'
import { Instances, ModelInstances, type Titik } from './Instances'
import { TanpaPantulan } from '../efek/Pantulan'
import { JauhLensa, MukaWarung } from './JauhLensa'
import { Model } from './Model'
import { Pajangan } from './Pajangan'

export const LAMPU: Titik[] = [-3.4, 0.1, 3.6].flatMap((x) => [-1.7, 1.6].map((z): Titik => ({ pos: [x, 3.02 + (z > 0 ? 0.36 : 0), z] })))

export const LAMPU_RUKO: Titik[] = [-6.5, -3.4, 0.1, 3.6, 6.5].flatMap((x) => (Math.abs(x) > 6 ? [x < 0 ? -0.6 : 1.2] : [-1.7, 1.4]).map((z): Titik => ({ pos: [x, R.TINGGI_LAMPU_RUKO, z] })))

const sisi = (i: number) => Math.sign(MEJA[i]!.x)
/** Di ruko, meja di sayap memakai sofa di sisi temboknya. */
const disofa = (i: number, dx: number) => mejaLuar(i) && Math.sign(dx) === sisi(i)

const titikMeja = (jumlah: number, warna: string[]) => {
  const warnaKursi = (i: number) => warna[i % warna.length]!
  const meja = MEJA.slice(0, jumlah)
  return {
    kursiRuko: meja.flatMap((m, i) => KURSI.filter((k) => !disofa(i, k.dx)).map((k): Titik => ({ pos: [m.x + k.dx, 0.02, m.z], rot: [0, k.arah, 0], warna: warnaKursi(i) }))),
    sofa: meja.flatMap((m, i): Titik[] => (mejaLuar(i) ? [{ pos: [sisi(i) * 7.38, 0.02, m.z], rot: [0, sisi(i) > 0 ? 0 : Math.PI, 0], warna: warnaKursi(i) }] : [])),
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
  const lokasi = useGame((s) => s.lokasi)
  const geo = useMemo(() => W.kainSpanduk(5.4, 0.86), [])
  const mat = useMemo(() => {
    // Cahaya lampu menembus kain sedikit, jadi tulisannya tetap kebaca dari jalan.
    const map = getTeksturSpanduk(lokasi)
    return new MeshStandardMaterial({ map, normalMap: getTexture('kain').normalMap, roughness: 0.8, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.3 })
  }, [lokasi])
  const y = TENDA.tinggi - 0.36
  return (
    <MukaWarung>
      <mesh position={[-0.2, y, TENDA.zJalan - 0.14]} rotation-y={Math.PI} geometry={geo} material={mat} />
      <mesh position={[-0.2, y, TENDA.zJalan - 0.02]} geometry={geo} material={mat} />
    </MukaWarung>
  )
}

// Ruko bawaannya merah bata, bukan warna terpalnya.
const modelRuko = sekaliPer((kunci) => {
  const [lokasi, atap] = kunci.split(' ') as [LokasiId, string]
  return R.bangunanRuko(atap === 'atap-klasik' ? ['#8f2318', '#b5402b'] : warnaHias(atap), lokasi)
})
const useModelRuko = () => {
  const lokasi = useGame((s) => s.lokasi)
  return modelRuko(`${lokasi} ${useHias('atap')}`)
}
const modelTerpal = sekaliPer((id) => W.terpal(warnaHias(id)))
const modelLantaiRuko = sekaliPer((id) => P.lantai(16, 10.2, warnaHias(id)[0], true))
const modelLantai = sekaliPer((id) => ({ dalam: P.lantai(10.9, 9.4, warnaHias(id)[0]), luar: P.lantai(2.5, 2.6, warnaHias(id)[0]) }))

function Ruko() {
  const g = useModelRuko()
  const loket = useRef<Group>(null)
  // Waktu kameranya ada di dalam dapur, dindingnya disembunyikan supaya pemain tetap kelihatan.
  useFrame(({ camera }) => void (loket.current!.visible = camera.position.z < DINDING_DAPUR.z0 - 0.15))
  return (
    <>
      <Model parts={g.dalam} cast={false} />
      <group ref={loket}>
        <Model parts={g.loket} cast={false} />
      </group>
      <MukaWarung>
        <Model parts={g.muka} cast={false} />
      </MukaWarung>
    </>
  )
}

/** Tembok dapur ruko. Disembunyikan bareng tembok belakang tenda waktu kameranya ada di baliknya. */
export const BelakangRuko = () => <Model parts={useModelRuko().belakang} cast={false} />

const perabotRuko = sekali(() => ({ meja: R.mejaRuko(), kursi: R.kursiRuko(), sofa: R.sofaRuko(), lampu: R.lampuRotan() }))

/** Kursi dan sofa kayu. Bantalnya ikut warna hiasan. */
function KursiRuko({ titik }: { titik: ReturnType<typeof titikMeja> }) {
  const { kursi, sofa } = perabotRuko()
  const polos = useMemo(() => ({ kursi: titik.kursiRuko.map((t) => ({ ...t, warna: undefined })), sofa: titik.sofa.map((t) => ({ ...t, warna: undefined })) }), [titik])
  return (
    <>
      <Instances geo={kursi.rangka} mat="kayu" titik={polos.kursi} cast />
      <Instances geo={kursi.bantal} mat="plastik" titik={titik.kursiRuko} />
      {titik.sofa.length > 0 && (
        <>
          <Instances geo={sofa.rangka} mat="kayu" titik={polos.sofa} cast />
          <Instances geo={sofa.bantal} mat="plastik" titik={titik.sofa} />
        </>
      )}
    </>
  )
}

export function Warung() {
  const jumlah = useGame((s) => s.jumlahMeja)
  const ruko = useGame((s) => s.ruko)
  const atap = useHias('atap')
  const lampu = useHias('lampu')
  const kursi = useHias('kursi')
  const idLantai = useHias('lantai')
  const lantai = modelLantai(idLantai)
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
      {ruko ? (
        <>
          <Model parts={modelLantaiRuko(idLantai)} position={[0, 0.022, 0.25]} cast={false} urutan={1} />
          <Ruko />
        </>
      ) : (
        <>
          <Model parts={lantai.dalam} position={[0, 0.022, 0.6]} cast={false} urutan={1} />
          <Model parts={modelTerpal(atap)} cast={false} />
          <Spanduk />
        </>
      )}
      <Model parts={g.kabelHias} cast={false} />
      <Instances geo={g.bohlamKecil} mat="lampu" titik={titikHias} />
      <Pajangan />
      {(ruko ? LAMPU_RUKO : LAMPU).map((l) => (
        <JauhLensa key={l.pos.join()} pos={l.pos} radius={ruko ? 2.5 : 1.5}>
          <Model parts={ruko ? perabotRuko().lampu : g.lampu} position={l.pos} cast={false} />
        </JauhLensa>
      ))}

      <ModelInstances key={String(ruko)} parts={ruko ? perabotRuko().meja : g.meja} titik={titik.meja} cast />
      <TanpaPantulan>
        <ModelInstances parts={g.nomor} titik={titik.nomor} />
      {meja.map((m, i) => (
        <group key={i} position={[m.x, MEJA_MAKAN.tinggi + 0.02, m.z - 0.25]}>
          <Model parts={[{ geo: g.angka[i]!, mat: 'papanTeks' }]} position={[0, 0.076, 0.021]} rotation={[-0.14, 0, 0]} cast={false} />
          <Model parts={[{ geo: g.angka[i]!, mat: 'papanTeks' }]} position={[0, 0.076, -0.021]} rotation={[0.14, Math.PI, 0]} cast={false} />
        </group>
      ))}
      {ruko ? <KursiRuko titik={titik} /> : <Instances geo={g.kursi} mat="plastik" titik={titik.kursi} cast />}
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
      {!ruko && meja.filter((_, i) => mejaLuar(i)).map((m) => (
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
          <Mendarat>
            <Model parts={getMakanan(s.menu)} rotation={[0, s.pos[0], 0]} scale={s.skala} />
          </Mendarat>
        </group>
      ))}
      {kotor.map((id) => {
        const m = MEJA[id >> 1]!
        return <Model key={id} parts={piring} position={[m.x + Math.sign(KURSI[id % 2]!.dx) * 0.26, MEJA_MAKAN.tinggi + 0.02, m.z]} rotation={[0, id * 1.7, 0]} />
      })}
    </>
  )
}

