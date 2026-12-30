import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Color, ShaderMaterial, type Group } from 'three'
import { LOKASI } from '../../config'
import { sekali } from '../../lib/sekali'
import { dunia } from '../../store/game'
import { cuaca } from '../efek/seragam'
import * as T from '../geometry/tambahan'
import { neonKotak, neonTeks } from '../geometry/warung'
import { Model } from './Model'

const matLaut = sekali(
  () =>
    new ShaderMaterial({
      uniforms: { ...cuaca, uKabut: { value: new Color('#121c42') } },
      vertexShader: `
        uniform float uWaktu; varying vec3 vP;
        void main() {
          vec3 p = ( modelMatrix * vec4( position, 1.0 ) ).xyz;
          p.y += sin( p.x * 0.35 + uWaktu * 0.8 ) * 0.05 + sin( p.z * 0.9 + uWaktu * 1.3 ) * 0.06;
          vP = p; gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
        }`,
      fragmentShader: `
        uniform float uWaktu, uHujan, uKilat; uniform vec3 uKabut; varying vec3 vP;
        float h( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + 1.0 ), f.x ), f.y ); }
        void main() {
          float a = n( vP.xz * vec2( 0.9, 2.6 ) + uWaktu * vec2( 0.25, 0.5 ) ) + n( vP.xz * vec2( 2.1, 6.0 ) - uWaktu * vec2( 0.3, -0.7 ) ) * 0.5;
          vec3 c = mix( vec3( 0.006, 0.03, 0.07 ), vec3( 0.03, 0.12, 0.2 ), a * 0.6 );
          // Jalur kilau bulan.
          float jalur = exp( -pow( ( vP.x + 6.0 + ( vP.z + 14.0 ) * 0.25 ) / ( 2.0 - vP.z * 0.06 ), 2.0 ) );
          c += vec3( 0.65, 0.78, 1.0 ) * jalur * smoothstep( 0.95, 1.25, a ) * ( 1.0 - uHujan * 0.7 );
          float tepi = -14.3 + sin( vP.x * 0.5 + uWaktu * 0.35 ) * 0.35 + sin( uWaktu * 0.6 ) * 0.45;
          float buih = smoothstep( 0.55, 0.0, abs( vP.z - tepi ) ) * smoothstep( 0.45, 0.9, a ) + 0.5 * smoothstep( 0.25, 0.0, abs( vP.z - tepi + 1.8 ) ) * smoothstep( 0.8, 1.1, a );
          c += vec3( 0.55, 0.65, 0.75 ) * buih + uKilat * 0.12;
          if ( vP.z > tepi + 0.25 ) discard;
          float d = distance( cameraPosition, vP );
          gl_FragColor = vec4( mix( uKabut * 0.75, c, exp( -d * d * 0.0007 ) ), 1.0 );
        }`,
    }),
)

/** Laut malam: ombak, kilau bulan, dan buih yang maju mundur di pasir. */
function Laut() {
  return (
    <mesh material={matLaut()} position={[0, 0.03, -34]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[110, 42, 60, 40]} />
    </mesh>
  )
}

const papan = (teks: string, tinggi: number, warna: string, bingkai: string, lebar: number) => [
  { geo: neonTeks(teks, tinggi, warna, 3.4, tinggi * 0.045).translate(0, -tinggi / 2, 0), mat: 'nyala' as const },
  { geo: neonKotak(lebar, tinggi * 1.7, bingkai, 2.7, tinggi * 0.036), mat: 'nyala' as const },
]

const modelPantai = sekali(() => ({ pasir: T.pantai(), papan: papan('PANTAI', 0.7, '#00b7ff', '#ff8a00', 3.6), es: papan('ES KELAPA', 0.42, '#38ff6a', '#ff2f8a', 3.5) }))

export function Pantai() {
  const g = modelPantai()
  return (
    <>
      <Model parts={g.pasir} cast={false} />
      <Laut />
      <Model parts={g.papan} position={[-7.6, 3.1, -11.1]} cast={false} />
      <Model parts={g.es} position={[7.8, 2.9, -10.6]} cast={false} />
      <mesh position={[-17, 13, -52]}>
        <circleGeometry args={[2.3, 40]} />
        <meshBasicMaterial color={[1.35, 1.4, 1.5]} fog={false} />
      </mesh>
    </>
  )
}

/** Letak kereta terhadap waktu: datang mengerem, berhenti sebentar, lalu berangkat lagi. */
function letakKereta(waktu: number) {
  for (const t0 of LOKASI.stasiun.kereta!) {
    const t = waktu - t0 + 1
    if (t < 0 || t > 20) continue
    if (t < 5) return 48 * (1 - t / 5) ** 2
    return t < 13 ? 0 : -1.4 * (t - 13) ** 2
  }
  return null
}

const modelStasiun = sekali(() => ({ peron: T.stasiun(), kereta: T.kereta(), papan: papan('STASIUN', 0.6, '#ff8a00', '#00a2ff', 3.9) }))

export function Stasiun() {
  const g = modelStasiun()
  const kereta = useRef<Group>(null)
  useFrame(() => {
    const x = letakKereta(dunia.sim.waktu)
    kereta.current!.visible = x !== null
    if (x !== null) kereta.current!.position.x = x
  })
  return (
    <>
      <Model parts={g.peron} cast={false} />
      <Model parts={g.papan} position={[0, 5.75, T.Z_REL - 5.1]} cast={false} />
      <group ref={kereta} position={[0, 0, T.Z_REL]}>
        <Model parts={g.kereta} cast={false} />
      </group>
    </>
  )
}
