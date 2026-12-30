import { Color, DoubleSide, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, Vector2, type MeshStandardMaterialParameters, type Texture } from 'three'
import { getTexture, type TextureName } from './textures'

function pbr(name: TextureName, normal = 1, extra: MeshStandardMaterialParameters = {}) {
  const t = getTexture(name)
  return {
    map: t.map,
    normalMap: t.normalMap,
    normalScale: new Vector2(normal, normal),
    roughnessMap: t.ormMap,
    metalnessMap: t.ormMap,
    aoMap: t.ormMap,
    roughness: 1,
    metalness: 1,
    vertexColors: true,
    ...extra,
  } satisfies MeshStandardMaterialParameters
}

const ulang = (tex: Texture, n: number) => {
  const t = tex.clone()
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(n, n)
  t.needsUpdate = true
  return t
}

/**
 * Aspal basah: kerikil halus diulang rapat, sedangkan peta genangan direntang besar.
 * Di bagian yang tergenang, normal map diratakan dan warnanya digelapkan.
 */
function buatAspal() {
  const dekat = getTexture('aspal')
  const basah = getTexture('genangan')
  const map = ulang(dekat.map, 17)
  const normalMap = ulang(dekat.normalMap, 17)
  map.anisotropy = normalMap.anisotropy = 8
  const m = new MeshStandardMaterial({ map, normalMap, roughnessMap: ulang(basah.ormMap, 2), roughness: 1, metalness: 0 })
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat kering = smoothstep( 0.05, 0.7, roughnessFactor );\ndiffuseColor.rgb *= mix( 0.35, 1.0, kering );')
      .replace('#include <normal_fragment_maps>', 'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;\nmapN.xy *= normalScale * kering;\nnormal = normalize( tbn * mapN );')
  }
  return m
}

function buat() {
  return {
    meja: new MeshPhysicalMaterial({ ...pbr('kayu', 0.55), clearcoat: 0.35, clearcoatRoughness: 0.28 }),
    kayu: new MeshStandardMaterial(pbr('kayu')),
    logam: new MeshStandardMaterial(pbr('logam', 0.5, { side: DoubleSide })),
    besi: new MeshStandardMaterial(pbr('besi', 0.8, { side: DoubleSide })),
    kain: new MeshStandardMaterial(pbr('kain', 0.7, { metalness: 0 })),
    batik: new MeshStandardMaterial(pbr('batik', 0.6, { metalness: 0 })),
    terpal: new MeshStandardMaterial(pbr('kain', 0.5, { metalness: 0, side: DoubleSide, roughness: 0.95 })),
    keramik: new MeshPhysicalMaterial({ ...pbr('keramik', 0.4), metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.08 }),
    blirik: new MeshPhysicalMaterial({ ...pbr('blirik', 0.4), metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.1, side: DoubleSide }),
    plastik: new MeshStandardMaterial(pbr('keramik', 0.5, { metalness: 0, roughness: 2.1 })),
    kulit: new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, sheen: 0.4, sheenRoughness: 0.5, sheenColor: new Color('#ff9a70') }),
    rambut: new MeshStandardMaterial({ vertexColors: true, roughness: 0.48 }),
    kilap: new MeshStandardMaterial({ vertexColors: true, roughness: 0.12 }),
    kaca: new MeshPhysicalMaterial({ color: '#dff2f5', roughness: 0.05, transparent: true, opacity: 0.11, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: DoubleSide }),
    cairan: new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, transparent: true, opacity: 0.94, emissive: '#4a1500', emissiveIntensity: 0.5, clearcoat: 1, clearcoatRoughness: 0.04 }),
    es: new MeshPhysicalMaterial({ color: '#f1fbff', roughness: 0.12, transparent: true, opacity: 0.55, clearcoat: 1 }),
    makanan: new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, normalMap: getTexture('renyah').normalMap, normalScale: new Vector2(0.25, 0.25) }),
    renyah: new MeshStandardMaterial(pbr('renyah', 0.8, { metalness: 0 })),
    plester: new MeshStandardMaterial(pbr('plester', 0.8, { metalness: 0 })),
    aspal: buatAspal(),
    /** Semua yang benar-benar menyala. Warnanya dari vertex color dan boleh lebih dari 1 (HDR). */
    nyala: new MeshBasicMaterial({ vertexColors: true }),
  }
}

export type Materials = ReturnType<typeof buat>
export type MaterialName = keyof Materials

let cache: Materials | undefined

/** Dibuat sekali setelah tekstur siap, lalu dipakai ramai-ramai oleh seluruh scene. */
export function getMaterials(): Materials {
  return (cache ??= buat())
}
