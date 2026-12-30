import { GRAFIS, SEED } from '../../config'
import { buildPbr, type PbrMaps, type Shade } from './pbr'
import * as S from './surfaces'

const N = GRAFIS.ukuranTekstur

/** nama: [ukuran, kekuatan normal, generator] */
const RESEP = {
  kayu: [N, 2.2, S.kayu(SEED + 1)],
  logam: [N / 2, 1.2, S.logam(SEED + 2)],
  besi: [N / 2, 2.4, S.besi(SEED + 3)],
  aspal: [N, 2.6, S.aspal(SEED + 4)],
  genangan: [N, 0, S.genangan(SEED + 5)],
  kain: [N / 2, 2.4, S.kain(SEED + 6)],
  batik: [N, 1.6, S.batik(SEED + 7)],
  keramik: [N / 2, 0.8, S.keramik(SEED + 8)],
  blirik: [N / 2, 0.6, S.blirik(SEED + 9)],
  plester: [N / 2, 2, S.plester(SEED + 10)],
  tegel: [N, 2, S.tegel(SEED + 12)],
  renyah: [N / 2, 3, S.renyah(SEED + 11)],
} satisfies Record<string, [number, number, Shade]>

export type TextureName = keyof typeof RESEP

const cache = new Map<TextureName, PbrMaps>()

export function getTexture(name: TextureName): PbrMaps {
  let maps = cache.get(name)
  if (!maps) {
    const [ukuran, bump, shade] = RESEP[name]
    maps = buildPbr(ukuran as number, bump as number, shade as Shade)
    cache.set(name, maps)
  }
  return maps
}

/** Bikin semua tekstur satu-satu, kasih napas ke browser di sela-selanya biar loading bar jalan. */
export async function preloadTextures(onProgress: (ratio: number) => void) {
  const names = Object.keys(RESEP) as TextureName[]
  for (let i = 0; i < names.length; i++) {
    getTexture(names[i]!)
    onProgress((i + 1) / names.length)
    await new Promise((r) => setTimeout(r))
  }
}
