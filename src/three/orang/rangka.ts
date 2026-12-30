import { BufferAttribute, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { SEED } from '../../config'
import { place, type Part, type V3 } from '../geometry/helpers'
import { buatTampang, POSISI_ALIS, RANGKA, rakitBadan, type Tampang } from '../geometry/pembeli'
import type { MaterialName } from '../materials'

/** Urutan tulang di dalam skeleton. */
export const TULANG = { akar: 0, badan: 1, kepala: 2, mata: 3, alisKiri: 4, alisKanan: 5, lenganKiri: 6, lenganKanan: 7, kakiKiri: 8, kakiKanan: 9 } as const
export type NamaTulang = keyof typeof TULANG

const { pinggul, bahu, bahuX, kakiX, kepala } = RANGKA
const alis: V3 = [POSISI_ALIS[0], kepala + POSISI_ALIS[1], POSISI_ALIS[2]]

/** Letak sendi saat diam, dihitung dari telapak kaki. */
export const SENDI: Record<NamaTulang, V3> = {
  akar: [0, 0, 0],
  badan: [0, pinggul, 0],
  kepala: [0, kepala, 0],
  mata: [0, kepala, 0],
  alisKiri: [-alis[0], alis[1], alis[2]],
  alisKanan: alis,
  lenganKiri: [-bahuX, bahu, 0],
  lenganKanan: [bahuX, bahu, 0],
  kakiKiri: [-kakiX, pinggul, 0],
  kakiKanan: [kakiX, pinggul, 0],
}

/** (roughness, kadar tekstur kain, kadar tekstur batik) per material asal. */
const BAHAN: Partial<Record<MaterialName, V3>> = {
  kulit: [0.55, 0, 0],
  rambut: [0.46, 0, 0],
  kilap: [0.12, 0, 0],
  kain: [0.88, 1, 0],
  batik: [0.85, 0, 1],
  plastik: [0.42, 0, 0],
}

/** Gabung semua bagian badan jadi satu geometri, tiap vertex terikat ke satu tulang. */
function panggang(t: Tampang): BufferGeometry {
  const b = rakitBadan(t)
  const list: BufferGeometry[] = []
  const tambah = (parts: Part[], tulang: NamaTulang, asal: V3, rot: V3 = [0, 0, 0]) => {
    for (const { geo, mat } of parts) {
      place(geo, asal, rot)
      const n = geo.getAttribute('position').count
      const bahan = new Float32Array(n * 3)
      const idx = new Uint8Array(n * 4)
      const berat = new Float32Array(n * 4)
      const v = BAHAN[mat] ?? [0.6, 0, 0]
      for (let i = 0; i < n; i++) {
        bahan.set(v, i * 3)
        idx[i * 4] = TULANG[tulang]
        berat[i * 4] = 1
      }
      geo.setAttribute('bahan', new BufferAttribute(bahan, 3))
      geo.setAttribute('skinIndex', new BufferAttribute(idx, 4))
      geo.setAttribute('skinWeight', new BufferAttribute(berat, 4))
      if (!geo.index) geo.setIndex([...Array(n).keys()])
      geo.clearGroups()
      list.push(geo)
    }
  }
  tambah(b.badan, 'badan', [0, 0, 0])
  tambah(b.kepala, 'kepala', SENDI.kepala)
  tambah(b.mulut, 'kepala', SENDI.kepala)
  tambah(b.mata, 'mata', SENDI.kepala)
  tambah(b.alisKiri, 'alisKiri', SENDI.alisKiri, [0, -0.37, 0.06])
  tambah(b.alisKanan, 'alisKanan', SENDI.alisKanan, [0, 0.37, -0.06])
  tambah(b.lenganKiri, 'lenganKiri', SENDI.lenganKiri)
  tambah(b.lenganKanan, 'lenganKanan', SENDI.lenganKanan)
  tambah(b.kakiKiri, 'kakiKiri', SENDI.kakiKiri)
  tambah(b.kakiKanan, 'kakiKanan', SENDI.kakiKanan)
  const out = mergeGeometries(list)
  if (!out) throw new Error('Badan gagal digabung')
  for (const g of list) g.dispose()
  return out
}

/** Karakter utama: yang punya warung. */
export const TAMPANG_PEMAIN: Tampang = {
  kulit: '#dc9a68',
  rambut: 'topi',
  warnaRambut: '#17110f',
  aksen: '#e8503a',
  baju: 'polos',
  warnaBaju: '#fff1d6',
  warnaBaju2: '#ffcb3d',
  celana: '#33415f',
  kacamata: false,
  kumis: false,
  gemuk: 1.02,
  tinggi: 1.03,
  celemek: '#1f8a5b',
}

export interface Karakter {
  geo: BufferGeometry
  tampang: Tampang
}

const cache = new Map<number | 'pemain', Karakter>()

/** Kumpulan wajahnya terbatas dan dipakai ulang, jadi memorinya tidak terus bertambah. */
export function getKarakter(id: number | 'pemain'): Karakter {
  let k = cache.get(id)
  if (!k) {
    const tampang = id === 'pemain' ? TAMPANG_PEMAIN : buatTampang(SEED + id * 3 + 1)
    k = { tampang, geo: panggang(tampang) }
    cache.set(id, k)
  }
  return k
}
