import { EffectComposer } from '@react-three/postprocessing'
import { BlendFunction, BloomEffect, Effect, ToneMappingEffect, ToneMappingMode } from 'postprocessing'
import { useEffect, useMemo } from 'react'
import { GRAFIS } from '../../config'

/** Bayangan kebiruan, sorotan hangat, kontras lembut, vignette tipis, dan sedikit derau supaya gradasinya tidak bergaris. */
class EfekWarna extends Effect {
  constructor() {
    super(
      'Warna',
      `void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = clamp(inputColor.rgb, 0.0, 1.0);
        float l = sqrt(dot(c, vec3(0.2126, 0.7152, 0.0722)));
        c += vec3(-0.002, 0.0015, 0.011) * (1.0 - smoothstep(0.0, 0.42, l));
        c *= mix(vec3(1.0), vec3(1.045, 1.0, 0.925), smoothstep(0.35, 0.95, l));
        vec3 s = sqrt(max(c, 0.0));
        s = mix(s, s * s * (3.0 - 2.0 * s), 0.22);
        c = s * s;
        c = max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.08), 0.0);
        float tepi = length((uv - 0.5) * vec2(1.25, 1.15));
        c *= mix(1.0, 0.72, smoothstep(0.42, 0.95, tepi));
        float derau = fract(sin(dot(uv * resolution, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        outputColor = vec4(c * (1.0 + derau * 0.02) + derau * 0.0006, 1.0);
      }`,
      { blendFunction: BlendFunction.SRC },
    )
  }
}

/** Efek layar: glow, satu kali tone mapping, lalu warna akhir. Semuanya digabung jadi satu pass. */
export function Efek({ msaa, bloom }: { msaa: number; bloom: { level: number; kuat: number } }) {
  const glow = useMemo(() => {
    const e = new BloomEffect({ blendFunction: BlendFunction.ADD, mipmapBlur: true, levels: bloom.level, radius: 0.72, intensity: bloom.kuat, luminanceThreshold: GRAFIS.batasTerang, luminanceSmoothing: 0.5 })
    // Pakai kanal paling terang, bukan luminance. Neon merah dan biru luminance-nya rendah, jadi tidak akan pernah lolos.
    const m = e.luminanceMaterial
    m.fragmentShader = m.fragmentShader.replace('luminance(texel.rgb)', 'max(texel.r,max(texel.g,texel.b))')
    m.needsUpdate = true
    return e
  }, [bloom])
  const tone = useMemo(() => new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }), [])
  const warna = useMemo(() => new EfekWarna(), [])
  useEffect(() => () => glow.dispose(), [glow])
  useEffect(
    () => () => {
      tone.dispose()
      warna.dispose()
    },
    [tone, warna],
  )
  return (
    <EffectComposer multisampling={msaa}>
      <primitive object={glow} dispose={null} />
      <primitive object={tone} dispose={null} />
      <primitive object={warna} dispose={null} />
    </EffectComposer>
  )
}
