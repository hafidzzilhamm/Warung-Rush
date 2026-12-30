import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Matrix4, ShaderMaterial, type InstancedMesh } from 'three'
import { SEED } from '../../config'
import { createRng } from '../../lib/rng'
import { cuaca } from './seragam'
import type { Titik } from '../scene/Instances'

const TINGGI = 2.75

/** Kerucut cahaya di bawah tiap lampu gantung. Pinggirnya memudar, jadi tidak kelihatan seperti benda padat. */
export function KerucutCahaya({ lampu }: { lampu: readonly Titik[] }) {
  const ref = useRef<InstancedMesh>(null)
  const geo = useMemo(() => new CylinderGeometry(0.12, 1.15, TINGGI, 28, 1, true).translate(0, -TINGGI / 2, 0), [])
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uWaktu: { value: 0 }, uWarna: { value: new Color('#ffbf80') }, uListrik: cuaca.uListrik },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        side: DoubleSide,
        vertexShader: `
          varying vec3 vN, vPos; varying float vTurun;
          void main() {
            vec4 w = modelMatrix * instanceMatrix * vec4( position, 1.0 );
            vPos = w.xyz; vN = normal; vTurun = -position.y / ${TINGGI.toFixed(2)};
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: `
          uniform float uWaktu, uListrik; uniform vec3 uWarna;
          varying vec3 vN, vPos; varying float vTurun;
          void main() {
            vec3 v = cameraPosition - vPos;
            float jauh = length( v );
            // Hanya arah mendatar yang dihitung, supaya tepinya tetap lembut dilihat dari atas.
            float muka = abs( dot( normalize( vN.xz ), normalize( v.xz ) ) );
            float debu = 0.82 + 0.18 * sin( vPos.x * 5.0 + uWaktu * 0.35 ) * sin( vPos.y * 4.0 - uWaktu * 0.5 ) * sin( vPos.z * 5.0 );
            float a = pow( muka, 2.2 ) * pow( 1.0 - vTurun, 1.7 ) * debu * smoothstep( 1.0, 3.0, jauh );
            gl_FragColor = vec4( uWarna * a * 0.15 * uListrik, 1.0 );
          }`,
      }),
    [],
  )
  useLayoutEffect(() => {
    const m = new Matrix4()
    lampu.forEach((l, i) => ref.current!.setMatrixAt(i, m.makeTranslation(l.pos[0], l.pos[1] - 0.05, l.pos[2])))
    ref.current!.instanceMatrix.needsUpdate = true
  }, [lampu])
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat])
  useFrame(({ clock }) => {
    mat.uniforms.uWaktu!.value = clock.elapsedTime
  })
  return <instancedMesh ref={ref} args={[geo, mat, lampu.length]} frustumCulled={false} renderOrder={5} />
}

/** Debu melayang yang kelihatan waktu lewat di dekat lampu. */
export function Debu({ jumlah, lampu }: { jumlah: number; lampu: readonly Titik[] }) {
  const geo = useMemo(() => {
    const rng = createRng(SEED + 400)
    const pos = new Float32Array(jumlah * 3)
    const sifat = new Float32Array(jumlah * 2)
    for (let i = 0; i < jumlah; i++) {
      // Disebar di sekitar lampu, jadi tidak ada yang terbuang di tempat gelap.
      const l = lampu[i % lampu.length]!.pos
      const turun = rng.range(0.15, 2.3)
      const r = Math.sqrt(rng.next()) * (0.3 + turun * 0.5)
      const a = rng.range(0, Math.PI * 2)
      pos.set([l[0] + Math.cos(a) * r, l[1] - turun, l[2] + Math.sin(a) * r], i * 3)
      sifat.set([rng.range(0, 100), 1 - turun / 3], i * 2)
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(pos, 3))
    g.setAttribute('sifat', new BufferAttribute(sifat, 2))
    return g
  }, [jumlah, lampu])
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uWaktu: { value: 0 }, uTinggi: { value: 1 }, uListrik: cuaca.uListrik },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: `
          attribute vec2 sifat; uniform float uWaktu, uTinggi; varying float vTerang;
          void main() {
            float f = sifat.x;
            vec3 p = position + vec3( sin( uWaktu * 0.23 + f ), sin( uWaktu * 0.31 + f * 1.7 ), cos( uWaktu * 0.19 + f * 2.3 ) ) * 0.22;
            vec4 mv = viewMatrix * vec4( p, 1.0 );
            gl_Position = projectionMatrix * mv;
            gl_PointSize = clamp( uTinggi * 0.017 / -mv.z, 1.0, 9.0 );
            vTerang = sifat.y * ( 0.55 + 0.45 * sin( uWaktu * 0.9 + f * 5.0 ) ) * smoothstep( 0.6, 1.8, -mv.z ) * smoothstep( 11.0, 5.0, -mv.z );
          }`,
        fragmentShader: `
          varying float vTerang; uniform float uListrik;
          void main() {
            float r = length( gl_PointCoord - 0.5 ) * 2.0;
            gl_FragColor = vec4( vec3( 1.0, 0.78, 0.5 ) * vTerang * smoothstep( 1.0, 0.0, r ) * 0.75 * uListrik, 1.0 );
          }`,
      }),
    [],
  )
  useEffect(() => () => geo.dispose(), [geo])
  useEffect(() => () => mat.dispose(), [mat])
  useFrame(({ clock, gl }) => {
    mat.uniforms.uWaktu!.value = clock.elapsedTime
    mat.uniforms.uTinggi!.value = gl.domElement.height
  })
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={6} />
}
