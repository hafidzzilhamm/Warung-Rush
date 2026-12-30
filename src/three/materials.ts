import { Color, DoubleSide, MeshLambertMaterial, ShaderLib, type WebGLProgramParametersWithUniforms, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, Vector2, type Material, type Mesh, type MeshStandardMaterialParameters, type Object3D, type Texture } from 'three'
import { GRAFIS } from '../config'
import { cuaca, pantul } from './efek/seragam'
import { getTexture, type TextureName } from './textures'
import { tingkatGrafis, useSetelan } from '../store/setelan'
import { getAtlasPapan } from './textures/papanTeks'
import { getAtlasPoster } from './textures/poster'

/**
 * Kilap di piring atau kepala bisa jauh lebih terang dari 1. Kalau dibiarkan ikut glow, makanannya jadi silau.
 * Jadi semua permukaan yang kena cahaya dibatasi, dan glow cuma milik material `nyala`.
 */
ShaderLib.physical.fragmentShader = ShaderLib.physical.fragmentShader.replace(
  '#include <opaque_fragment>',
  `outgoingLight /= max( 1.0, max( outgoingLight.r, max( outgoingLight.g, outgoingLight.b ) ) / ${GRAFIS.batasTerang.toFixed(2)} );\n#include <opaque_fragment>`,
)

ShaderLib.lambert.fragmentShader = ShaderLib.lambert.fragmentShader.replace(
  '#include <opaque_fragment>',
  `outgoingLight /= max( 1.0, max( outgoingLight.r, max( outgoingLight.g, outgoingLight.b ) ) / ${GRAFIS.batasTerang.toFixed(2)} );\n#include <opaque_fragment>`,
)

/** Tambahkan pantulan dari `Pantulan` ke material lantai. Makin kasar permukaannya, makin buram dan redup. */
function pasangPantulan(shader: WebGLProgramParametersWithUniforms, { basah, kering, goyang, lod }: { basah: number; kering: number; goyang: number; lod: number }) {
  Object.assign(shader.uniforms, pantul)
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform mat4 uPantulMatriks;\nvarying vec4 vPantul;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvPantul = uPantulMatriks * modelMatrix * vec4( transformed, 1.0 );')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform sampler2D uPantul;\nuniform float uPantulKuat, uPantulLod;\nvarying vec4 vPantul;')
    .replace('#include <emissivemap_fragment>', PANTULAN.replace('GOYANG', goyang.toFixed(3)).replace('LOD', lod.toFixed(2)).replace('BASAH', basah.toFixed(2)).replace('KERING', kering.toFixed(2)))
}

const PANTULAN = `#include <emissivemap_fragment>
#ifdef USE_NORMALMAP
{
  vec3 arahLihat = normalize( vViewPosition );
  float hadap = saturate( dot( nonPerturbedNormal, arahLihat ) );
  float fresnel = 0.05 + 0.95 * pow( 1.0 - hadap, 4.0 );
  vec2 uvP = vPantul.xy / vPantul.w + ( normal - nonPerturbedNormal ).xy * GOYANG;
  float lod = max( 0.0, roughnessFactor * LOD + uPantulLod );
  // Diregangkan ke atas dan bawah, seperti cahaya di jalan basah.
  float regang = 0.012 + roughnessFactor * 0.05;
  vec3 p = textureLod( uPantul, uvP, lod ).rgb * 0.4;
  p += textureLod( uPantul, uvP + vec2( 0.0, regang ), lod ).rgb * 0.3;
  p += textureLod( uPantul, uvP - vec2( 0.0, regang ), lod ).rgb * 0.3;
  totalEmissiveRadiance += min( p, vec3( 2.5 ) ) * fresnel * uPantulKuat * mix( BASAH, KERING, smoothstep( 0.08, 0.75, roughnessFactor ) );
}
#endif`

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

const ulang = (tex: Texture, n: number, m = n) => {
  const t = tex.clone()
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(n, m)
  t.needsUpdate = true
  return t
}

/** Lingkaran riak kecil di genangan waktu hujan. Satu satuan UV = satu meter. */
const RIAK = `#include <common>
uniform float uHujan, uWaktu;
vec2 riak( vec2 p ) {
  vec2 jumlah = vec2( 0.0 );
  for ( int k = 0; k < 2; k ++ ) {
    vec2 q = p * ( 1.0 + float( k ) * 0.37 ) + float( k ) * 7.3;
    vec2 i = floor( q );
    float h = fract( sin( dot( i, vec2( 127.1, 311.7 ) ) ) * 43758.5 );
    float umur = fract( uWaktu * ( 0.9 + h * 0.5 ) + h * 13.0 );
    vec2 d = fract( q ) - 0.5 - ( vec2( h, fract( h * 57.0 ) ) - 0.5 ) * 0.45;
    float r = length( d );
    float jarak = r - umur * 0.36;
    jumlah += d / max( r, 0.01 ) * sin( jarak * 70.0 ) * smoothstep( 0.07, 0.0, abs( jarak ) ) * ( 1.0 - umur );
  }
  return jumlah * 0.75;
}`

/** Di bagian yang tergenang normalnya diratakan, dan waktu hujan ditambah riak. */
const NORMAL_ASPAL = `vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
mapN.xy *= normalScale * kering;
if ( uHujan > 0.01 ) mapN.xy += riak( vNormalMapUv * 1.7 ) * uHujan * ( 1.0 - kering * 0.6 );
normal = normalize( tbn * mapN );`

/**
 * Aspal basah: kerikil halus diulang rapat, sedangkan peta genangan direntang besar.
 * Di bagian yang tergenang, normal map diratakan dan warnanya digelapkan.
 */
function buatAspal() {
  const dekat = getTexture('aspal')
  const basah = getTexture('genangan')
  const map = ulang(dekat.map, 60, 34)
  const normalMap = ulang(dekat.normalMap, 60, 34)
  map.anisotropy = normalMap.anisotropy = 8
  const m = new MeshStandardMaterial({ map, normalMap, roughnessMap: ulang(basah.ormMap, 7, 4), roughness: 1, metalness: 0 })
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, cuaca)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', RIAK)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= 1.0 - 0.5 * uHujan;\nfloat kering = smoothstep( 0.05, 0.7, roughnessFactor );\ndiffuseColor.rgb *= mix( 0.35, 1.0, kering );')
      .replace('#include <normal_fragment_maps>', NORMAL_ASPAL)
    pasangPantulan(shader, PANTUL_ASPAL)
  }
  return m
}

/** Tegel yang baru dipel: memantulkan lampu dan orang dengan buram. */
function buatTegel() {
  const m = new MeshStandardMaterial(pbr('tegel', 0.8, { metalness: 0 }))
  m.onBeforeCompile = (shader) => pasangPantulan(shader, PANTUL_TEGEL)
  return m
}

/**
 * Satu material untuk seluruh badan orang, jadi satu orang cukup satu draw call.
 * Atribut `bahan` = (roughness, kadar kain, kadar batik) menentukan tekstur tiap vertex.
 * Ada sedikit cahaya tepi hangat supaya orang selalu terpisah dari latar gelap.
 */
function buatOrang() {
  const kain = getTexture('kain')
  const batik = getTexture('batik')
  const m = new MeshStandardMaterial({ map: kain.map, normalMap: kain.normalMap, normalScale: new Vector2(0.6, 0.6), vertexColors: true, metalness: 0 })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.petaBatik = { value: batik.map }
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 bahan;\nvarying vec3 vBahan;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBahan = bahan;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBahan;\nuniform sampler2D petaBatik;')
      .replace('#include <map_fragment>', 'vec3 serat = mix( vec3( 1.0 ), texture2D( map, vMapUv ).rgb, vBahan.y );\nserat = mix( serat, texture2D( petaBatik, vMapUv ).rgb, vBahan.z );\ndiffuseColor.rgb *= serat;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vBahan.x;')
      .replace('#include <normal_fragment_maps>', 'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;\nmapN.xy *= normalScale * ( vBahan.y + vBahan.z );\nnormal = normalize( tbn * mapN );')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat tepi = pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 3.0 );\ntotalEmissiveRadiance += diffuseColor.rgb * ( 0.05 + tepi * vec3( 0.5, 0.36, 0.26 ) );')
  }
  return m
}

function buat() {
  return {
    orang: buatOrang(),
    papanTeks: new MeshStandardMaterial({ map: getAtlasPapan(), roughness: 0.55, emissive: '#ffffff', emissiveMap: getAtlasPapan(), emissiveIntensity: 0.12 }),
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
    poster: new MeshStandardMaterial({ map: getAtlasPoster(), vertexColors: true, roughness: 0.8, emissive: '#ffffff', emissiveMap: getAtlasPoster(), emissiveIntensity: 0.1 }),
    tegel: buatTegel(),
    aspal: buatAspal(),
    /** Semua yang benar-benar menyala. Warnanya dari vertex color dan boleh lebih dari 1 (HDR). */
    nyala: new MeshBasicMaterial({ vertexColors: true }),
    /** Sama seperti `nyala`, tapi ikut padam waktu listrik warung mati. */
    lampu: new MeshBasicMaterial({ vertexColors: true }),
  }
}

export type Materials = ReturnType<typeof buat>
export type MaterialName = keyof Materials

/**
 * Cahaya sekitar pengganti environment map untuk material ringan: hangat dari samping dan bawah, redup kebiruan dari atas.
 */
const SEKITAR = `#include <emissivemap_fragment>
{
  vec3 nDunia = inverseTransformDirection( normal, viewMatrix );
  totalEmissiveRadiance += diffuseColor.rgb * mix( vec3( 0.2, 0.13, 0.1 ), vec3( 0.13, 0.1, 0.1 ), nDunia.y * 0.5 + 0.5 );
}`

/**
 * Versi ringan: cahayanya dihitung sederhana, tanpa kilap dan tanpa tekstur kekasaran. Ini yang paling banyak
 * menghemat GPU, karena material lengkap dihitung ulang di tiap piksel.
 */
function ringan(asal: MeshStandardMaterial) {
  const m = new MeshLambertMaterial({
    map: asal.map,
    vertexColors: asal.vertexColors,
    side: asal.side,
    color: asal.color,
    emissive: asal.emissive,
    emissiveMap: asal.emissiveMap,
    emissiveIntensity: asal.emissiveIntensity,
  })
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', SEKITAR)
  }
  return m
}

/** Lantai ringan tetap memantul dan tetap punya nat atau genangan, cuma kilap lampunya yang tidak dihitung. */
function lantaiRingan(asal: MeshStandardMaterial, ulangKasar: Vector2, pantulan: Parameters<typeof pasangPantulan>[1], basah: boolean) {
  const m = new MeshLambertMaterial({ map: asal.map, normalMap: asal.normalMap, normalScale: asal.normalScale, vertexColors: asal.vertexColors })
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, cuaca, { petaKasar: { value: asal.roughnessMap }, uUlangKasar: { value: ulangKasar } })
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `${basah ? RIAK : '#include <common>\nuniform float uHujan;'}\nuniform sampler2D petaKasar;\nuniform vec2 uUlangKasar;`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\nfloat roughnessFactor = texture2D( petaKasar, vMapUv * uUlangKasar ).g;${basah ? '\nroughnessFactor *= 1.0 - 0.5 * uHujan;\nfloat kering = smoothstep( 0.05, 0.7, roughnessFactor );\ndiffuseColor.rgb *= mix( 0.35, 1.0, kering );' : ''}`,
      )
      .replace('#include <emissivemap_fragment>', SEKITAR)
    if (basah) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', NORMAL_ASPAL)
    pasangPantulan(shader, pantulan)
  }
  m.customProgramCacheKey = () => `lantai-ringan-${basah}`
  return m
}

const PANTUL_ASPAL = { basah: 3.4, kering: 0.9, goyang: 0.12, lod: 5.5 }
const PANTUL_TEGEL = { basah: 3.2, kering: 2.2, goyang: 0.08, lod: 4.2 }

/** Yang sisanya tetap material lengkap: logam dan kaca butuh pantulan, sedangkan makanan dan orang memang pusat perhatian. */
function buatRingan(m: Materials): Materials {
  const ganti: Partial<Record<MaterialName, MeshLambertMaterial>> = {
    tegel: lantaiRingan(m.tegel, new Vector2(1, 1), PANTUL_TEGEL, false),
    // Peta genangannya direntang lebih besar dari kerikilnya.
    aspal: lantaiRingan(m.aspal, new Vector2(7 / 60, 4 / 34), PANTUL_ASPAL, true),
  }
  for (const n of ['meja', 'kayu', 'kain', 'batik', 'terpal', 'plastik', 'plester', 'poster', 'papanTeks', 'kulit', 'rambut'] as const) ganti[n] = ringan(m[n])
  return { ...m, ...ganti } as unknown as Materials
}

let lengkap: Materials | undefined
let hemat: Materials | undefined

/** Material lengkap, dibuat sekali setelah tekstur siap. Dipakai juga buat memotret ikon dan album. */
export const getMaterialLengkap = () => (lengkap ??= buat())

/** Material untuk seluruh scene, menurut kualitas grafis yang dipakai sekarang. */
export function getMaterials(): Materials {
  return tingkatGrafis(useSetelan.getState()) === 'tinggi' ? getMaterialLengkap() : (hemat ??= buatRingan(getMaterialLengkap()))
}

/** Tukar material semua benda yang sudah telanjur terpasang, waktu kualitas grafisnya diganti. */
export function tukarMaterial(scene: Object3D) {
  const ke = getMaterials()
  const dari = ke === lengkap ? hemat : lengkap
  if (!dari) return
  const pasangan = new Map<unknown, Material>((Object.keys(dari) as MaterialName[]).map((n) => [dari[n], ke[n]]))
  scene.traverse((o) => {
    const mesh = o as Mesh
    if (mesh.isMesh) mesh.material = pasangan.get(mesh.material) ?? mesh.material
  })
}
