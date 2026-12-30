import { CanvasTexture, PlaneGeometry, SRGBColorSpace } from 'three'
import { MENU } from '../../config'

/** Semua tulisan papan kecil dilukis di satu atlas, jadi cukup satu tekstur dan satu material. */
const KIRI = [...MENU.map((m) => m.nama), 'KASIR']
const KANAN = ['1', '2', '3', '4', '5', '6']
const W = 768
const BARIS = KIRI.length
const H = 96 * BARIS
const LEBAR_KIRI = 576

let cache: CanvasTexture | undefined

export function getAtlasPapan() {
  if (cache) return cache
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const c = cv.getContext('2d')!
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const h = H / BARIS
  const kotak = (x: number, y: number, w: number, teks: string, latar: string, tinta: string) => {
    c.fillStyle = latar
    c.fillRect(x, y, w, h)
    c.strokeStyle = tinta
    c.lineWidth = 5
    c.strokeRect(x + 8, y + 8, w - 16, h - 16)
    c.fillStyle = tinta
    c.font = `${teks.length > 1 ? 56 : 74}px "Titan One", "Arial Black", sans-serif`
    c.fillText(teks, x + w / 2, y + h / 2 + 4, w - 44)
  }
  KIRI.forEach((t, i) => kotak(0, i * h, LEBAR_KIRI, t, t === 'KASIR' ? '#d8261c' : '#fff1d0', t === 'KASIR' ? '#fff6df' : '#8a2a12'))
  KANAN.forEach((t, i) => kotak(LEBAR_KIRI, i * h, W - LEBAR_KIRI, t, '#ffcb3d', '#3a1c0c'))
  cache = new CanvasTexture(cv)
  cache.colorSpace = SRGBColorSpace
  cache.anisotropy = 8
  return cache
}

export function bidangTeks(teks: string, lebar: number, tinggi: number) {
  const g = new PlaneGeometry(lebar, tinggi)
  const kanan = KANAN.indexOf(teks)
  const baris = kanan >= 0 ? kanan : KIRI.indexOf(teks)
  if (baris < 0) throw new Error(`Teks papan "${teks}" belum ada di atlas`)
  const u0 = kanan >= 0 ? LEBAR_KIRI / W : 0
  const u1 = kanan >= 0 ? 1 : LEBAR_KIRI / W
  const uv = g.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), 1 - (baris + 1 - uv.getY(i)) / BARIS)
  return g
}
