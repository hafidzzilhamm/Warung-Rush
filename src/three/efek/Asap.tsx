import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { DataTexture, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, MathUtils, PlaneGeometry, RedFormat, RepeatWrapping, ShaderMaterial, Vector3 } from 'three'
import { SEED } from '../../config'
import { DAPUR, STASIUN, X_KHAS } from '../../game/peta'
import { createNoise } from '../../lib/noise'
import { createRng } from '../../lib/rng'
import { infoMenu } from '../../game/sim'
import { dunia } from '../../store/game'

/** Tempat asapnya keluar. Panggangan menu khas selalu di tempat yang sama. */
const TUNGKU = ['nasiGoreng', 'mieGoreng', 'bakso', 'khas', 'wedangJahe'] as const
const X = (m: (typeof TUNGKU)[number]) => (m === 'khas' ? X_KHAS : STASIUN.find((s) => s.menu === m)!.x + (m === 'wedangJahe' ? 0.03 : 0))

function teksturAsap() {
  const N = 64
  const n = createNoise(SEED + 410)
  const d = new Uint8Array(N * N)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) d[y * N + x] = 255 * Math.min(1, Math.max(0, 0.5 + n.fbm(x / N, y / N, 4, 4, 4) * 0.8))
  const t = new DataTexture(d, N, N, RedFormat)
  t.wrapS = t.wrapT = RepeatWrapping
  t.minFilter = t.magFilter = LinearFilter
  t.needsUpdate = true
  return t
}

/** Asap tipis dari wajan dan panggangan yang sedang dipakai, uap panci bakso, dan uap kendi jahe. Semua gumpalan satu draw call. */
export function Asap({ gumpal }: { gumpal: number }) {
  const tekstur = useMemo(teksturAsap, [])
  const geo = useMemo(() => {
    const rng = createRng(SEED + 411)
    const g = new InstancedBufferGeometry()
    const p = new PlaneGeometry(1, 1)
    g.index = p.index
    g.setAttribute('position', p.getAttribute('position'))
    g.setAttribute('uv', p.getAttribute('uv'))
    const n = gumpal * TUNGKU.length
    const sifat = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) sifat.set([i % TUNGKU.length, (Math.floor(i / TUNGKU.length) + rng.range(-0.2, 0.2)) / gumpal, rng.range(0, 10)], i * 3)
    g.setAttribute('sifat', new InstancedBufferAttribute(sifat, 3))
    g.instanceCount = n
    return g
  }, [gumpal])
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uWaktu: { value: 0 },
          uKuat: { value: TUNGKU.map(() => 0) },
          uAsal: { value: TUNGKU.map((m) => new Vector3(X(m), DAPUR.tinggi + 0.2, DAPUR.z)) },
          uNoise: { value: tekstur },
        },
        transparent: true,
        depthWrite: false,
        vertexShader: `
          attribute vec3 sifat; uniform float uWaktu; uniform float uKuat[${TUNGKU.length}]; uniform vec3 uAsal[${TUNGKU.length}];
          varying vec2 vUv; varying float vAlfa, vUmur, vAcak;
          void main() {
            int k = int( sifat.x + 0.5 );
            float t = fract( uWaktu * 0.3 + sifat.y );
            vec3 p = uAsal[ k ] + vec3( sin( t * 4.0 + sifat.z ) * 0.12 * t + ( fract( sifat.z ) - 0.5 ) * 0.16, t * 1.35, t * -0.18 );
            float besar = mix( 0.22, 0.8, t );
            vec4 mv = viewMatrix * vec4( p, 1.0 );
            float c = cos( sifat.z + t ), s = sin( sifat.z + t );
            mv.xy += mat2( c, s, -s, c ) * position.xy * besar;
            gl_Position = projectionMatrix * mv;
            vUv = uv; vUmur = t; vAcak = sifat.z;
            vAlfa = uKuat[ k ] * smoothstep( 0.0, 0.15, t ) * pow( 1.0 - t, 1.3 ) * smoothstep( 0.7, 1.8, -mv.z );
          }`,
        fragmentShader: `
          uniform sampler2D uNoise; varying vec2 vUv; varying float vAlfa, vUmur, vAcak;
          void main() {
            float r = length( vUv - 0.5 ) * 2.0;
            float n = texture2D( uNoise, vUv * 0.7 + vAcak ).r;
            float a = smoothstep( 1.0, 0.15, r + ( n - 0.5 ) * 0.9 ) * vAlfa * 0.3;
            if ( a < 0.004 ) discard;
            gl_FragColor = vec4( mix( vec3( 0.62, 0.43, 0.29 ), vec3( 0.3, 0.32, 0.42 ), vUmur ), a );
          }`,
      }),
    [tekstur],
  )
  useEffect(() => () => geo.dispose(), [geo])
  useEffect(() => () => (mat.dispose(), tekstur.dispose()), [mat, tekstur])
  useFrame(({ clock }, dt) => {
    mat.uniforms.uWaktu!.value = clock.elapsedTime
    const kuat = mat.uniforms.uKuat!.value as number[]
    const { sim } = dunia
    TUNGKU.forEach((m, i) => {
      const t = sim.tungku.find((k) => (m === 'khas' ? infoMenu[k.menu].lokasi : k.menu === m))
      // Panci bakso dan kendi jahe selalu mengepul pelan.
      const uap = (m === 'bakso' || m === 'wedangJahe') && sim.stat.menu.includes(m) ? 0.4 : 0
      kuat[i] = MathUtils.damp(kuat[i]!, t?.masak && sim.kejutan?.jenis !== 'gas' ? 1 : uap, 2.5, Math.min(dt, 0.1))
    })
  })
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={7} />
}
