import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, Color, InstancedBufferAttribute, InstancedBufferGeometry, MathUtils, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import { bunyikan } from '../../audio/suara'
import { SEED } from '../../config'
import { derasHujan } from '../../game/hari'
import { atapWarung } from '../../game/peta'
import { createRng } from '../../lib/rng'
import { dunia, permainanJalan, useGame } from '../../store/game'
import { getMaterials } from '../materials'
import { cuaca } from './seragam'

const TENANG = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const LANGIT = new Color('#0a1230')
const LANGIT_HUJAN = new Color('#0b1022')
const LANGIT_KILAT = new Color('#4d5f9c')

/** Pusat cuaca: seberapa deras hujannya, kapan petir menyambar, dan apakah listriknya menyala. */
export function Cuaca() {
  const scene = useThree((s) => s.scene)
  const petir = useRef({ tunggu: 9, umur: 9, guruh: -1 })
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    const { sim } = dunia
    const { uHujan, uWaktu, uKilat, uListrik } = cuaca
    uWaktu.value = clock.elapsedTime
    uHujan.value = MathUtils.damp(uHujan.value, derasHujan(sim.suasana, sim.waktu), 1.2, dt)
    if (uHujan.value < 0.004) uHujan.value = 0

    const mati = sim.kejutan?.jenis === 'listrik'
    // Berkedip sebentar sebelum benar-benar padam atau menyala.
    const kedip = Math.abs(uListrik.value - (mati ? 0.05 : 1)) > 0.12 && Math.sin(clock.elapsedTime * 55) > 0.3 ? 0.35 : 0
    uListrik.value = MathUtils.clamp(MathUtils.damp(uListrik.value, mati ? 0.05 : 1, 7, dt) - kedip * dt * 8, 0.05, 1)
    getMaterials().lampu.color.setScalar(uListrik.value)
    scene.environmentIntensity = 0.45 + 0.55 * uListrik.value

    const p = petir.current
    if (uHujan.value > 0.75) p.tunggu -= dt
    if (p.tunggu <= 0) {
      p.tunggu = 13 + Math.random() * 15
      p.umur = 0
      p.guruh = 0.5 + Math.random() * 1.3
    }
    p.umur += dt
    // Dua kilatan pendek, yang kedua lebih redup. Tidak dipakai kalau perangkatnya minta gerakan dikurangi.
    uKilat.value = TENANG ? 0 : Math.exp(-p.umur * 9) + (p.umur > 0.16 ? 0.6 * Math.exp(-(p.umur - 0.16) * 6) : 0)
    if (uKilat.value < 0.004) uKilat.value = 0
    if (p.guruh > 0 && (p.guruh -= dt) <= 0 && permainanJalan()) bunyikan('guruh')

    const langit = scene.background as Color | null
    langit?.copy(LANGIT).lerp(LANGIT_HUJAN, uHujan.value).lerp(LANGIT_KILAT, uKilat.value * 0.45)
  }, -1)
  return null
}

const KOTAK = new Vector3(24, 9, 24)

/** Rintik, percikan di tanah, dan tetesan dari pinggir atap. Semuanya dihitung di GPU, dua draw call. */
export function Hujan({ jumlah }: { jumlah: number }) {
  const ruko = useGame((s) => s.ruko)
  const tepi = useMemo(() => atapWarung(ruko), [ruko])
  const alat = useMemo(() => {
    const rng = createRng(SEED + 420)
    const kepingan = (n: number, tetes: number) => {
      const g = new InstancedBufferGeometry()
      const p = new PlaneGeometry(1, 1)
      g.index = p.index
      g.setAttribute('position', p.getAttribute('position'))
      const acak = new Float32Array(n * 4)
      const jenis = new Float32Array(n)
      for (let i = 0; i < n; i++) {
        acak.set([rng.next(), rng.next(), rng.next(), rng.next()], i * 4)
        jenis[i] = i < tetes ? 1 : 0
      }
      g.setAttribute('acak', new InstancedBufferAttribute(acak, 4))
      g.setAttribute('tetes', new InstancedBufferAttribute(jenis, 1))
      g.instanceCount = n
      return g
    }
    const atap = `
      bool terlindung( vec3 p ) { return abs( p.x ) < ${(tepi.x + 0.12).toFixed(2)} && p.z > ${(tepi.zJalan - 0.12).toFixed(2)} && p.z < 5.3; }`
    const uniforms = { ...cuaca, uPusat: { value: new Vector3() }, uKotak: { value: KOTAK } }
    const opsi = { uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending }
    const rintik = new ShaderMaterial({
      ...opsi,
      vertexShader: `
        attribute vec4 acak; attribute float tetes; uniform float uWaktu, uHujan; uniform vec3 uPusat, uKotak;
        varying float vAlfa; varying vec2 vUv;
        ${atap}
        void main() {
          vUv = position.xy + 0.5;
          vec3 p; float panjang; float lebar = 0.007;
          if ( tetes > 0.5 ) {
            // Menetes dari bibir atap, makin lama makin cepat.
            float t = fract( uWaktu * ( 0.75 + acak.w * 0.3 ) + acak.y );
            p = vec3( ( acak.x - 0.5 ) * ${(tepi.x * 2 + 0.2).toFixed(2)}, 3.32 * ( 1.0 - t * t ), ${(tepi.zJalan - 0.2).toFixed(2)} + ( acak.z - 0.5 ) * 0.1 );
            panjang = 0.05 + t * 0.2; lebar = 0.011;
          } else {
            vec3 a = acak.xyz * uKotak;
            a.y -= uWaktu * ( 9.5 + acak.w * 3.5 );
            a.x -= uWaktu * 0.7;
            p = mod( a - uPusat, uKotak ) - uKotak * 0.5 + uPusat;
            p.y = mod( a.y, uKotak.y );
            panjang = 0.34 + acak.w * 0.22;
          }
          vec3 turun = normalize( vec3( tetes > 0.5 ? 0.0 : 0.07, 1.0, 0.0 ) );
          vec3 kamera = cameraPosition - p;
          float jauh = length( kamera );
          vec3 samping = normalize( cross( turun, kamera ) );
          // Yang jauh dilebarkan sedikit supaya tidak hilang di antara piksel.
          vec3 w = p + turun * position.y * panjang + samping * position.x * max( lebar, jauh * 0.0019 );
          bool tampil = tetes > 0.5 || ( acak.w < uHujan && !terlindung( p ) );
          vAlfa = tampil ? smoothstep( 0.5, 1.6, jauh ) * smoothstep( 17.0, 6.0, jauh ) * min( 1.0, uHujan * 1.6 ) * ( tetes > 0.5 ? 1.5 : 1.0 ) : 0.0;
          gl_Position = vAlfa > 0.0 ? projectionMatrix * viewMatrix * vec4( w, 1.0 ) : vec4( 2.0, 2.0, 2.0, 1.0 );
        }`,
      fragmentShader: `
        uniform float uKilat; varying float vAlfa; varying vec2 vUv;
        void main() {
          float a = vAlfa * ( 1.0 - abs( vUv.x - 0.5 ) * 2.0 ) * smoothstep( 0.0, 0.5, vUv.y ) * smoothstep( 1.0, 0.7, vUv.y );
          gl_FragColor = vec4( vec3( 0.5, 0.62, 0.9 ) * a * ( 0.8 + uKilat * 0.9 ), 1.0 );
        }`,
    })
    const percik = new ShaderMaterial({
      ...opsi,
      vertexShader: `
        attribute vec4 acak; uniform float uWaktu, uHujan; uniform vec3 uPusat;
        varying float vAlfa, vUmur; varying vec2 vUv;
        ${atap}
        float h( float n ) { return fract( sin( n ) * 43758.5453 ); }
        void main() {
          vUv = position.xy;
          float t = uWaktu * ( 2.2 + acak.w ) + acak.x * 9.0;
          float ke = floor( t ); vUmur = fract( t );
          vec3 p = vec3( uPusat.x + ( h( ke * 1.7 + acak.y * 91.0 ) - 0.5 ) * 17.0, 0.035, uPusat.z + ( h( ke * 2.3 + acak.z * 57.0 ) - 0.5 ) * 17.0 );
          float besar = 0.03 + vUmur * 0.16;
          // Setengahnya cipratan tegak, setengahnya lingkaran di tanah.
          vec3 w = p;
          if ( acak.w > 0.5 ) w += vec3( position.x, 0.0, position.y ) * besar;
          else w += ( vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] ) * position.x + vec3( 0.0, position.y + 0.5, 0.0 ) ) * besar * vec3( 1.0, 0.8, 1.0 );
          bool tampil = acak.y < uHujan && !terlindung( p ) && p.z > -11.0 && !( abs( p.x ) > 8.0 && p.z > -3.6 );
          vAlfa = tampil ? ( 1.0 - vUmur ) * uHujan : 0.0;
          vUv *= 2.0; if ( acak.w <= 0.5 ) vUv.y = -abs( vUv.y ) ;
          gl_Position = tampil ? projectionMatrix * viewMatrix * vec4( w, 1.0 ) : vec4( 2.0, 2.0, 2.0, 1.0 );
        }`,
      fragmentShader: `
        varying float vAlfa, vUmur; varying vec2 vUv;
        void main() {
          float r = length( vUv );
          float a = smoothstep( 0.28, 0.0, abs( r - 0.72 ) ) * vAlfa;
          gl_FragColor = vec4( vec3( 0.5, 0.62, 0.9 ) * a * 0.5, 1.0 );
        }`,
    })
    const tetes = Math.round(jumlah * 0.07)
    return { rintik, percik, geoRintik: kepingan(jumlah, tetes), geoPercik: kepingan(Math.round(jumlah * 0.22), 0), pusat: uniforms.uPusat.value }
  }, [jumlah, tepi])
  useEffect(
    () => () => {
      for (const x of [alat.rintik, alat.percik, alat.geoRintik, alat.geoPercik]) x.dispose()
    },
    [alat],
  )
  const arah = useMemo(() => new Vector3(), [])
  useFrame(({ camera }) => {
    camera.getWorldDirection(arah)
    alat.pusat.copy(camera.position).addScaledVector(arah, 7).setY(KOTAK.y / 2)
  })
  return (
    <>
      <mesh geometry={alat.geoRintik} material={alat.rintik} frustumCulled={false} renderOrder={8} />
      <mesh geometry={alat.geoPercik} material={alat.percik} frustumCulled={false} renderOrder={8} />
    </>
  )
}
