import { createPortal, useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { ShaderMaterial, type Group } from 'three'
import { sekali } from '../../lib/sekali'
import { SEKRING } from '../../game/peta'
import { dunia, useGame } from '../../store/game'
import { cuaca } from '../efek/seragam'
import * as T from '../geometry/tambahan'
import { MukaWarung } from './JauhLensa'
import { Model } from './Model'
import { langkahGerak, useOrang } from './Orang'

const MODEL = { kucing: sekali(T.kucing), gitar: sekali(T.gitar), motor: sekali(T.motor), sekring: sekali(T.sekring), bingkaiTv: sekali(T.bingkaiTv), umbul: sekali(T.umbul) }

/** Yang datang bukan buat makan: kucing, pengamen, dan ojek online. */

function Kucing() {
  const g = MODEL.kucing()
  const akar = useRef<Group>(null)
  const ekor = useRef<Group>(null)
  const curian = useRef<Group>(null)
  const kaki = useRef<(Group | null)[]>([])
  const fase = useRef(0)
  useFrame(({ clock }, dt) => {
    const k = dunia.sim.kejutan
    if (k?.jenis !== 'kucing') return
    const lari = k.fase === 'pergi'
    const d = langkahGerak(dt)
    fase.current += d * (lari ? 24 : 13) * (k.jalan ? 1 : 0)
    const t = clock.elapsedTime
    const f = fase.current
    // Waktu mengendus dia berdiri sedikit di kaki belakang.
    const endus = k.fase === 'aktif' ? 1 : 0
    akar.current!.position.set(k.pos.x, 0.025 + (k.jalan ? Math.abs(Math.sin(f)) * (lari ? 0.07 : 0.015) : 0), k.pos.z)
    akar.current!.rotation.set(-endus * (0.32 + Math.sin(t * 7) * 0.05), k.arah, 0)
    kaki.current.forEach((x, i) => x && (x.rotation.x = k.jalan ? Math.sin(f + (i === 0 || i === 3 ? 0 : Math.PI)) * (lari ? 0.95 : 0.5) : 0))
    ekor.current!.rotation.set(lari ? -0.9 : Math.sin(t * 2) * 0.12, 0, Math.sin(t * (lari ? 14 : 3)) * 0.3)
    curian.current!.visible = k.senang
  })
  return (
    <group ref={akar} scale={1.5}>
      <Model parts={g.badan} />
      <group ref={ekor} position={[0, 0.245, -0.17]}>
        <Model parts={g.ekor} />
      </group>
      {T.KAKI_KUCING.map((p, i) => (
        <group key={i} position={p} ref={(x) => void (kaki.current[i] = x)}>
          <Model parts={g.kaki} />
        </group>
      ))}
      <group ref={curian}>
        <Model parts={g.curian} />
      </group>
    </group>
  )
}

function Pengamen() {
  const orang = useOrang('pengamen')
  const gitar = MODEL.gitar()
  useFrame((_, dt) => {
    const k = dunia.sim.kejutan
    if (k?.jenis !== 'pengamen') return
    orang.position.set(k.pos.x, 0.02, k.pos.z)
    orang.rotation.y = k.arah
    orang.gerak({ laju: k.jalan ? 1.5 : 0, gitar: true, sibuk: k.fase === 'aktif', suasana: k.senang ? 'senang' : 'biasa' }, langkahGerak(dt))
  })
  return (
    <>
      <primitive object={orang} dispose={null} />
      {createPortal(
        <group position={[0.02, -0.08, -0.13]} rotation={[0, 0, 0.42]} scale={0.8}>
          <Model parts={gitar} />
        </group>,
        orang.tangan,
      )}
    </>
  )
}

function OjekOnline() {
  const orang = useOrang('ojek')
  const g = MODEL.motor()
  const akar = useRef<Group>(null)
  const roda = useRef<(Group | null)[]>([])
  const lalu = useRef<{ x: number; z: number } | null>(null)
  const hadap = useRef(Math.PI)
  useFrame(({ clock }, dt) => {
    const o = dunia.sim.ojek
    if (!o) return
    const dx = lalu.current ? o.pos.x - lalu.current.x : 0
    const dz = lalu.current ? o.pos.z - lalu.current.z : 0
    lalu.current = { ...o.pos }
    const maju = Math.hypot(dx, dz)
    if (maju > 1e-4) {
      const beda = Math.atan2(dx, dz) - hadap.current
      hadap.current += Math.atan2(Math.sin(beda), Math.cos(beda)) * Math.min(1, dt * 9)
    }
    akar.current!.rotation.y = hadap.current
    // Mesinnya bergetar waktu menunggu.
    akar.current!.position.set(o.pos.x, 0.01 + (o.fase === 'tunggu' ? Math.sin(clock.elapsedTime * 60) * 0.0025 : 0), o.pos.z)
    for (const r of roda.current) if (r) r.rotation.x += maju / 0.273
    orang.gerak({ laju: 0, duduk: true, setang: true, suasana: o.senang ? 'senang' : o.sabar < 0.3 ? 'marah' : 'biasa' }, langkahGerak(dt))
  })
  return (
    <group ref={akar}>
      <Model parts={g.badan} />
      {T.RODA_MOTOR.map((p, i) => (
        <group key={i} position={p} ref={(x) => void (roda.current[i] = x)}>
          <Model parts={g.roda} />
        </group>
      ))}
      <primitive object={orang} position={[0, 0.17, -0.22]} dispose={null} />
    </group>
  )
}

export function SemuaTamu() {
  const kejutan = useGame((s) => s.kejutan)
  const adaOjek = useGame((s) => s.adaOjek)
  return (
    <>
      {kejutan === 'kucing' && <Kucing />}
      {kejutan === 'pengamen' && <Pengamen />}
      {adaOjek && <OjekOnline />}
    </>
  )
}

export function Sekring() {
  const parts = MODEL.sekring()
  return <Model parts={parts} position={[SEKRING.x, 0, SEKRING.z]} cast={false} />
}

const layarTv = sekali(
  () =>
    new ShaderMaterial({
      uniforms: cuaca,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `
        uniform float uWaktu, uListrik; varying vec2 vUv;
        float h( float n ) { return fract( sin( n * 91.7 ) * 43758.5453 ); }
        void main() {
          vec2 p = ( vUv - 0.5 ) * vec2( 1.79, 1.0 );
          // Kamera TV ikut bergeser mengejar bola.
          vec2 bola = vec2( sin( uWaktu * 0.7 ) * 0.9 + sin( uWaktu * 1.9 ) * 0.25, sin( uWaktu * 1.3 ) * 0.3 );
          vec2 q = p + vec2( bola.x * 0.6, 0.0 );
          vec3 c = mix( vec3( 0.05, 0.36, 0.09 ), vec3( 0.08, 0.46, 0.12 ), step( 0.5, fract( q.x * 2.5 ) ) );
          float garis = step( abs( q.x ), 0.008 ) + step( abs( length( q ) - 0.22 ), 0.007 ) + step( abs( abs( q.x ) - 1.25 ), 0.008 ) * step( abs( q.y ), 0.28 );
          c = mix( c, vec3( 0.85 ), min( 1.0, garis ) );
          for ( int i = 0; i < 12; i ++ ) {
            float f = float( i );
            vec2 rumah = vec2( ( h( f ) - 0.5 ) * 2.2, ( h( f + 20.0 ) - 0.5 ) * 0.75 );
            vec2 o = mix( rumah, bola, 0.35 ) + 0.09 * vec2( sin( uWaktu * ( 1.0 + h( f ) ) + f ), cos( uWaktu * 1.1 + f * 2.0 ) );
            c = mix( c, i < 6 ? vec3( 0.95, 0.08, 0.08 ) : vec3( 0.95 ), smoothstep( 0.034, 0.024, length( ( q - o ) * vec2( 1.3, 0.8 ) ) ) );
          }
          c = mix( c, vec3( 1.0, 0.95, 0.5 ), smoothstep( 0.021, 0.013, length( q - bola ) ) );
          if ( vUv.y > 0.86 && vUv.x < 0.36 ) c = vec3( 0.02, 0.04, 0.14 ) + vec3( 0.75 ) * step( 0.89, vUv.y ) * step( vUv.y, 0.96 ) * step( 0.55, h( floor( vUv.x * 42.0 ) ) );
          gl_FragColor = vec4( c * 1.05 * smoothstep( 0.1, 0.6, uListrik ), 1.0 );
        }`,
    }),
)

/** TV gantung yang cuma dipasang waktu nobar. Pertandingannya digambar di shader. */
export function TvNobar() {
  const bingkai = MODEL.bingkaiTv()
  const layar = layarTv()
  return (
    <MukaWarung>
      <group position={[1.75, 2.62, -3.55]} rotation={[0.16, 0, 0]}>
        <Model parts={bingkai} cast={false} />
        <mesh position={[0, 0, 0.034]} material={layar}>
          <planeGeometry args={[T.TV.lebar, T.TV.tinggi]} />
        </mesh>
      </group>
    </MukaWarung>
  )
}

export function Umbul() {
  const parts = MODEL.umbul()
  return <Model parts={parts} cast={false} />
}
