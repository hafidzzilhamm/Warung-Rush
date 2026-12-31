import { CanvasTexture, SRGBColorSpace } from 'three'
import { MENU } from '../../config'
import { sekaliPer } from '../../lib/sekali'

/** Spanduk ala tenda pecel lele: huruf gemuk warna-warni, dilukis di canvas 2D. Menu khasnya ikut lokasi. */
export const getTeksturSpanduk = sekaliPer((lokasi): CanvasTexture => {
  const W = 1536
  const H = 288
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const c = cv.getContext('2d')!
  c.fillStyle = '#fff6df'
  c.fillRect(0, 0, W, H)
  // Bingkai segitiga merah-biru di atas dan bawah.
  for (let i = 0; i < 48; i++) {
    const x = (i / 48) * W
    const w = W / 48
    c.fillStyle = i % 2 ? '#1d4fa8' : '#d8261c'
    for (const [y, d] of [[0, 1], [H, -1]] as const) {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + w, y)
      c.lineTo(x + w / 2, y + d * 20)
      c.fill()
    }
  }
  const teks = (s: string, x: number, y: number, size: number, isi: string | CanvasGradient, garis: string, tebal: number) => {
    c.font = `${size}px "Titan One", "Arial Black", sans-serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    c.strokeStyle = garis
    c.lineWidth = tebal
    c.strokeText(s, x + 4, y + 5)
    c.strokeText(s, x, y)
    c.fillStyle = isi
    c.fillText(s, x, y)
  }
  const g = c.createLinearGradient(0, 55, 0, 185)
  g.addColorStop(0, '#ffd21f')
  g.addColorStop(0.5, '#ff7a14')
  g.addColorStop(1, '#d8160f')
  teks('WARUNG RUSH', W / 2, 122, 142, g, '#14265c', 20)
  c.font = '40px "Titan One", "Arial Black", sans-serif'
  c.fillStyle = '#157a45'
  c.fillText(MENU.filter((m) => !m.lokasi || m.lokasi === lokasi).map((m) => m.nama).join('  •  '), W / 2, 226, W - 80)
  // Cabai kiri-kanan.
  for (const s of [-1, 1]) {
    c.save()
    c.translate(W / 2 + s * 620, 122)
    c.scale(s, 1)
    c.rotate(-0.35)
    c.beginPath()
    c.moveTo(-70, -16)
    c.quadraticCurveTo(10, -44, 78, 26)
    c.quadraticCurveTo(0, 26, -70, 16)
    c.closePath()
    c.fillStyle = '#d8160f'
    c.strokeStyle = '#14265c'
    c.lineWidth = 7
    c.stroke()
    c.fill()
    c.beginPath()
    c.moveTo(-68, 0)
    c.quadraticCurveTo(-96, -6, -104, -30)
    c.strokeStyle = '#157a45'
    c.lineWidth = 12
    c.lineCap = 'round'
    c.stroke()
    c.restore()
  }
  const t = new CanvasTexture(cv)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
})
