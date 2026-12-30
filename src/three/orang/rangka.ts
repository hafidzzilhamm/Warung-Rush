import { BufferAttribute, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { SEED } from '../../config'
import { place, type Part, type V3 } from '../geometry/helpers'
import { buatTampang, POSISI_ALIS, RANGKA, rakitBadan, type Tampang } from '../geometry/pembeli'
import { denganRincian, MUKA_BIASA, POSISI_MULUT, type Muka } from '../geometry/kepala'
import type { MaterialName } from '../materials'

/** Urutan tulang di dalam skeleton. */
export const TULANG = { akar: 0, badan: 1, kepala: 2, mata: 3, alisKiri: 4, alisKanan: 5, lenganKiri: 6, lenganKanan: 7, kakiKiri: 8, kakiKanan: 9, mulut: 10, mulutBuka: 11 } as const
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
  mulut: [0, kepala + POSISI_MULUT[1], POSISI_MULUT[2]],
  mulutBuka: [0, kepala + POSISI_MULUT[1], POSISI_MULUT[2]],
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
function panggang(t: Tampang, rincian: number): BufferGeometry {
  const b = denganRincian(rincian, () => rakitBadan(t))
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
  tambah(b.mulut, 'mulut', SENDI.mulut)
  tambah(b.mulutBuka, 'mulutBuka', SENDI.mulutBuka)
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

const muka = (m: Partial<Muka>): Muka => ({ ...MUKA_BIASA, ...m })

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
  muka: muka({ pipi: 0.75, alis: 'tebal', mulut: 'lebar' }),
  celemek: '#1f8a5b',
}

export const TAMPANG_KARYAWAN: Record<string, Tampang> = {
  pelayan1: { ...TAMPANG_PEMAIN, muka: muka({ mata: 'besar', bulu: true, lebar: 0.98, pipi: 0.8, alis: 'lengkung' }), kulit: '#f0b98d', rambut: 'hijab', aksen: '#ffcb3d', baju: 'garis', warnaBaju: '#fff5e2', warnaBaju2: '#e8503a', celana: '#4b3b34', gemuk: 0.95, tinggi: 0.97, celemek: '#d8432c' },
  pelayan2: { ...TAMPANG_PEMAIN, muka: muka({ lebar: 0.96, pipi: 0.2, dagu: 1.08, hidung: 'lebar', alis: 'lurus', mulut: 'miring' }), kulit: '#b36d3f', rambut: 'kribo', aksen: '#ffcb3d', baju: 'garis', warnaBaju: '#fff5e2', warnaBaju2: '#e8503a', gemuk: 0.96, tinggi: 1.05, celemek: '#d8432c' },
  kasir: { ...TAMPANG_PEMAIN, muka: muka({ mata: 'besar', bulu: true, lebar: 1.02, pipi: 0.6, mulut: 'kecil', hidung: 'kancing', poni: 1, kacamata: 'kotak' }), kulit: '#dc9a68', rambut: 'cepol', warnaRambut: '#241712', baju: 'batik', warnaBaju: '#3c78d8', kacamata: true, gemuk: 1, tinggi: 0.99, celemek: undefined },
  koki: { ...TAMPANG_PEMAIN, muka: muka({ lebar: 1.05, pipi: 1, hidung: 'jambu', alis: 'tebal', mata: 'sipit' }), kulit: '#c78150', rambut: 'peci', aksen: '#f4efe2', baju: 'polos', warnaBaju: '#f4efe2', kumis: true, gemuk: 1.2, tinggi: 1.02, celemek: '#2f6fb8' },
}

/** Baju dari menu hias. Yang tidak ada di sini memakai tampang bawaan. */
const TAMPANG_BAJU: Record<string, Tampang> = {
  'baju-batik': { ...TAMPANG_PEMAIN, rambut: 'peci', aksen: '#22304f', baju: 'batik', warnaBaju: '#8a4b1f', warnaBaju2: '#d9a441', celemek: '#22304f' },
  'baju-koki': { ...TAMPANG_PEMAIN, aksen: '#c2262e', warnaBaju: '#f4efe2', celemek: '#23252e', celana: '#23252e' },
  'baju-pantai': { ...TAMPANG_PEMAIN, aksen: '#ffd35c', baju: 'batik', warnaBaju: '#18a5a0', warnaBaju2: '#ffd35c', celemek: '#ff7a4a', celana: '#c9b48a' },
  'baju-emas': { ...TAMPANG_PEMAIN, rambut: 'peci', aksen: '#5b1f6e', baju: 'batik', warnaBaju: '#d9a42b', warnaBaju2: '#5b1f6e', celemek: '#5b1f6e', celana: '#1c1f2b', kacamata: true },
}

const PEMBELI: Tampang = { ...TAMPANG_PEMAIN, celemek: undefined, gemuk: 1, tinggi: 1 }

/** Orang yang harus langsung dikenali dari jauh. */
export const TAMPANG_KHUSUS: Record<string, Tampang> = {
  // Kemeja rapi dan kacamata: orang kantoran yang diburu waktu.
  buruBuru: { ...PEMBELI, muka: muka({ lebar: 0.95, pipi: 0.1, dagu: 1.1, hidung: 'mancung', alis: 'lurus', mulut: 'kecil', kacamata: 'kotak' }), kulit: '#dc9a68', rambut: 'belahSamping', baju: 'raglan', warnaBaju: '#f4f6fa', warnaBaju2: '#c2262e', celana: '#1c1f2b', kacamata: true, kumis: true, tinggi: 1.05 },
  anakKos: { ...PEMBELI, muka: muka({ lebar: 0.96, pipi: 0.3, mata: 'sayu', hidung: 'kancing', mulut: 'miring', ciri: 'bintik', alis: 'tipis' }), kulit: '#c78150', rambut: 'kribo', baju: 'polos', warnaBaju: '#8c95a6', celana: '#6b6450', gemuk: 0.86, tinggi: 0.98 },
  vlogger: { ...PEMBELI, muka: muka({ mata: 'besar', bulu: true, lebar: 1, pipi: 0.7, mulut: 'lebar', alis: 'lengkung', jarakMata: 0.38 }), kulit: '#f0b98d', rambut: 'kuncir', warnaRambut: '#ff5fa2', aksen: '#39d6ff', baju: 'garis', warnaBaju: '#ffe14d', warnaBaju2: '#7d59c4', celana: '#2a2440', gemuk: 0.94, tinggi: 1.02 },
  pakBudi: { ...PEMBELI, muka: muka({ lebar: 1.03, pipi: 0.9, mata: 'sayu', hidung: 'jambu', alis: 'tebal' }), kulit: '#b36d3f', rambut: 'peci', warnaRambut: '#5a5a5e', baju: 'batik', warnaBaju: '#a8532a', warnaBaju2: '#ffd35c', kumis: true, gemuk: 1.18, tinggi: 0.99 },
  buSri: { ...PEMBELI, muka: muka({ lebar: 1.02, pipi: 1, mata: 'sipit', bulu: true, hidung: 'lebar', mulut: 'senyum', poni: 2 }), kulit: '#dc9a68', rambut: 'cepol', warnaRambut: '#4a4a4f', aksen: '#d8432c', baju: 'batik', warnaBaju: '#1f8a7a', warnaBaju2: '#ffd35c', kacamata: true, gemuk: 1.12, tinggi: 0.95 },
  ojek: { ...PEMBELI, muka: muka({ lebar: 0.98, pipi: 0.4, hidung: 'lebar', alis: 'tebal', mulut: 'lebar' }), kulit: '#c78150', rambut: 'helm', aksen: '#12a14b', baju: 'raglan', warnaBaju: '#12a14b', warnaBaju2: '#15171d', celana: '#22252e' },
  pengamen: { ...PEMBELI, muka: muka({ lebar: 0.95, pipi: 0.1, dagu: 1.1, hidung: 'mancung', alis: 'lurus', mulut: 'miring', ciri: 'tahiLalat' }), kulit: '#b36d3f', rambut: 'topi', aksen: '#22304f', baju: 'garis', warnaBaju: '#f1ead8', warnaBaju2: '#e8503a', celana: '#33415f', gemuk: 0.94, tinggi: 1.03 },
}

export interface Karakter {
  geo: BufferGeometry
  /** Versi ringan untuk orang yang jauh dari kamera. */
  geoJauh: BufferGeometry
  tampang: Tampang
}

/** Nomor untuk pembeli, nama untuk orang warung. */
export type IdOrang = number | string
const cache = new Map<IdOrang, Karakter>()

/** Kumpulan wajahnya terbatas dan dipakai ulang, jadi memorinya tidak terus bertambah. */
export function getKarakter(id: IdOrang): Karakter {
  let k = cache.get(id)
  if (!k) {
    const tampang = typeof id === 'number' ? buatTampang(SEED + id * 3 + 1) : (TAMPANG_BAJU[id] ?? TAMPANG_KARYAWAN[id] ?? TAMPANG_KHUSUS[id] ?? TAMPANG_PEMAIN)
    k = { tampang, geo: panggang(tampang, 1), geoJauh: panggang(tampang, 0.45) }
    cache.set(id, k)
  }
  return k
}
