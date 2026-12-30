import { DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, RGBAFormat, SRGBColorSpace } from 'three'
import { clamp01 } from '../../lib/noise'

/** Satu titik permukaan. Generator mengisi objek ini, lalu buildPbr mengemasnya jadi tekstur. */
export interface Surface {
  r: number
  g: number
  b: number
  /** Ketinggian 0..1, sumber normal map. */
  h: number
  rough: number
  metal: number
  ao: number
}

export interface PbrMaps {
  map: DataTexture
  normalMap: DataTexture
  /** R = ambient occlusion, G = roughness, B = metalness. Satu tekstur dipakai tiga kali. */
  ormMap: DataTexture
}

export type Shade = (u: number, v: number, s: Surface) => void

function makeTexture(data: Uint8Array, size: number, srgb: boolean) {
  const tex = new DataTexture(data, size, size, RGBAFormat)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.magFilter = LinearFilter
  tex.minFilter = LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 4
  tex.colorSpace = srgb ? SRGBColorSpace : NoColorSpace
  tex.needsUpdate = true
  return tex
}

export function buildPbr(size: number, bump: number, shade: Shade): PbrMaps {
  const color = new Uint8Array(size * size * 4)
  const orm = new Uint8Array(size * size * 4)
  const normal = new Uint8Array(size * size * 4)
  const height = new Float32Array(size * size)
  const s: Surface = { r: 0, g: 0, b: 0, h: 0, rough: 1, metal: 0, ao: 1 }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      s.metal = 0
      s.ao = 1
      shade(x / size, y / size, s)
      const i = y * size + x
      const k = i * 4
      color[k] = clamp01(s.r) * 255
      color[k + 1] = clamp01(s.g) * 255
      color[k + 2] = clamp01(s.b) * 255
      color[k + 3] = 255
      orm[k] = clamp01(s.ao) * 255
      orm[k + 1] = clamp01(s.rough) * 255
      orm[k + 2] = clamp01(s.metal) * 255
      orm[k + 3] = 255
      height[i] = s.h
    }
  }

  // Normal dari selisih ketinggian tetangga, dibungkus di tepi supaya tetap menyambung.
  const scale = (bump * size) / 512
  for (let y = 0; y < size; y++) {
    const up = ((y + 1) % size) * size
    const down = ((y + size - 1) % size) * size
    for (let x = 0; x < size; x++) {
      const nx = (height[y * size + ((x + size - 1) % size)]! - height[y * size + ((x + 1) % size)]!) * scale
      const ny = (height[down + x]! - height[up + x]!) * scale
      const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1)
      const k = (y * size + x) * 4
      normal[k] = (nx * inv * 0.5 + 0.5) * 255
      normal[k + 1] = (ny * inv * 0.5 + 0.5) * 255
      normal[k + 2] = (inv * 0.5 + 0.5) * 255
      normal[k + 3] = 255
    }
  }

  return {
    map: makeTexture(color, size, true),
    normalMap: makeTexture(normal, size, false),
    ormMap: makeTexture(orm, size, false),
  }
}
