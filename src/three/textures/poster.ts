import { CanvasTexture, PlaneGeometry, SRGBColorSpace } from 'three'

/** Semua poster di rolling door dan papan nama gang dilukis di satu tekstur, jadi cukup satu draw call. */
const W = 1024
const H = 1664
const PW = 256
const PH = 384

type Lukis = (c: CanvasRenderingContext2D) => void

const teks = (c: CanvasRenderingContext2D, s: string, y: number, ukuran: number, warna: string, lebar = 226, garis?: string) => {
  c.font = `${ukuran}px "Titan One", "Arial Black", sans-serif`
  if (garis) {
    c.strokeStyle = garis
    c.lineWidth = ukuran * 0.2
    c.lineJoin = 'round'
    c.strokeText(s, PW / 2, y, lebar)
  }
  c.fillStyle = warna
  c.fillText(s, PW / 2, y, lebar)
}
const latar = (c: CanvasRenderingContext2D, warna: string) => {
  c.fillStyle = warna
  c.fillRect(0, 0, PW, PH)
}
const bulat = (c: CanvasRenderingContext2D, x: number, y: number, r: number, warna: string, ry = r) => {
  c.fillStyle = warna
  c.beginPath()
  c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2)
  c.fill()
}
const sinar = (c: CanvasRenderingContext2D, x: number, y: number, warna: string, n = 14) => {
  c.fillStyle = warna
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + Math.cos(a) * 480, y + Math.sin(a) * 480)
    c.lineTo(x + Math.cos(a + Math.PI / n) * 480, y + Math.sin(a + Math.PI / n) * 480)
    c.fill()
  }
}

const POSTER: Lukis[] = [
  // Bakso.
  (c) => {
    latar(c, '#d8261c')
    sinar(c, 128, 235, '#e8483a')
    teks(c, 'BAKSO', 58, 66, '#ffe04a', 226, '#6d0f0a')
    teks(c, 'PAK KUMIS', 108, 30, '#fff6df')
    for (const [x, y] of [[88, 208], [128, 192], [168, 208], [108, 218], [148, 218]] as const) bulat(c, x, y, 27, '#a3745a')
    c.fillStyle = '#fff6df'
    c.beginPath()
    c.arc(128, 222, 92, 0, Math.PI)
    c.fill()
    c.fillStyle = '#1d4fa8'
    c.fillRect(38, 236, 180, 12)
    teks(c, 'Urat & telur', 350, 30, '#fff6df')
  },
  // Kopi.
  (c) => {
    latar(c, '#f3dcae')
    bulat(c, 128, 210, 96, '#c98a45')
    c.fillStyle = '#fffaf0'
    c.beginPath()
    c.roundRect(76, 178, 96, 84, [6, 6, 34, 34])
    c.fill()
    c.strokeStyle = '#fffaf0'
    c.lineWidth = 12
    c.beginPath()
    c.arc(176, 212, 20, -1.4, 1.4)
    c.stroke()
    bulat(c, 124, 180, 46, '#3b1c0e', 10)
    c.strokeStyle = '#fffaf0'
    c.lineWidth = 7
    for (const x of [104, 128, 152]) {
      c.beginPath()
      c.moveTo(x, 164)
      c.bezierCurveTo(x - 14, 148, x + 14, 138, x, 120)
      c.stroke()
    }
    teks(c, 'KOPI', 62, 78, '#5b2a12')
    teks(c, 'Melek sampai pagi', 338, 26, '#5b2a12')
  },
  // Dangdut.
  (c) => {
    const g = c.createLinearGradient(0, 0, 0, PH)
    g.addColorStop(0, '#5a1fa0')
    g.addColorStop(1, '#ff3f8e')
    c.fillStyle = g
    c.fillRect(0, 0, PW, PH)
    sinar(c, 128, 180, 'rgba(255,255,255,0.13)', 18)
    teks(c, 'ORKES', 52, 44, '#ffffff')
    teks(c, 'DANGDUT', 104, 52, '#ffe04a', 230, '#3a0f66')
    // Penyanyi dan mikrofonnya.
    bulat(c, 128, 186, 34, '#2a0f3d')
    c.fillStyle = '#2a0f3d'
    c.beginPath()
    c.moveTo(70, 306)
    c.quadraticCurveTo(128, 180, 186, 306)
    c.fill()
    c.fillRect(150, 204, 40, 9)
    bulat(c, 194, 206, 12, '#ffe04a')
    teks(c, 'MALAM MINGGU', 338, 30, '#ffffff')
    teks(c, 'Lapangan RW 05', 366, 20, '#ffe9f4')
  },
  // Dikontrakkan.
  (c) => {
    latar(c, '#ffd23d')
    c.strokeStyle = '#1b1b1b'
    c.lineWidth = 10
    c.strokeRect(14, 14, PW - 28, PH - 28)
    teks(c, 'TOKO INI', 78, 38, '#1b1b1b')
    teks(c, 'DISEWAKAN', 134, 46, '#d8261c', 206)
    c.fillStyle = '#1b1b1b'
    c.beginPath()
    c.moveTo(68, 226)
    c.lineTo(128, 176)
    c.lineTo(188, 226)
    c.fill()
    c.fillRect(84, 226, 88, 58)
    c.fillStyle = '#ffd23d'
    c.fillRect(116, 246, 24, 38)
    teks(c, 'Tanya Bu RT', 330, 30, '#1b1b1b', 200)
  },
  // Es buah.
  (c) => {
    latar(c, '#25a7a0')
    bulat(c, 128, 220, 104, '#5fd0c3')
    teks(c, 'ES BUAH', 62, 58, '#ffffff', 228, '#0d5b57')
    c.fillStyle = '#eafcff'
    c.beginPath()
    c.moveTo(80, 170)
    c.lineTo(176, 170)
    c.lineTo(160, 294)
    c.lineTo(96, 294)
    c.fill()
    for (const [x, y, w] of [[104, 196, '#ff5a5a'], [136, 188, '#ffcb3d'], [152, 216, '#7fd34f'], [116, 226, '#ff8a00'], [138, 246, '#ff5a5a'], [112, 260, '#7fd34f']] as const) bulat(c, x, y, 13, w)
    c.strokeStyle = '#ff3f6d'
    c.lineWidth = 9
    c.beginPath()
    c.moveTo(142, 176)
    c.lineTo(170, 112)
    c.stroke()
    teks(c, 'SEGER BANGET', 346, 30, '#ffffff')
  },
  // Sate.
  (c) => {
    latar(c, '#1f6b4a')
    teks(c, 'SATE', 62, 78, '#ffe04a', 226, '#0d3323')
    teks(c, 'MADURA', 114, 40, '#fff6df')
    for (let k = 0; k < 4; k++) {
      const y = 170 + k * 34
      c.fillStyle = '#e6c58a'
      c.fillRect(34, y - 3, 190, 6)
      for (let i = 0; i < 4; i++) {
        c.fillStyle = i % 2 ? '#8c4a22' : '#6f3515'
        c.beginPath()
        c.roundRect(72 + i * 34, y - 13, 31, 26, 9)
        c.fill()
      }
    }
    teks(c, '100 tusuk gratis senyum', 344, 21, '#fff6df')
  },
  // Pangkas rambut.
  (c) => {
    latar(c, '#f7f1e3')
    for (let i = -4; i < 12; i++) {
      c.fillStyle = i % 2 ? '#d8261c' : '#1d4fa8'
      c.beginPath()
      c.moveTo(i * 32, 96)
      c.lineTo(i * 32 + 16, 96)
      c.lineTo(i * 32 + 66, 146)
      c.lineTo(i * 32 + 50, 146)
      c.fill()
    }
    teks(c, 'PANGKAS', 40, 46, '#1d4fa8')
    teks(c, 'RAMBUT', 80, 34, '#d8261c')
    bulat(c, 128, 244, 50, '#d99a6b', 58)
    c.fillStyle = '#20140f'
    c.beginPath()
    c.ellipse(128, 214, 58, 40, 0, Math.PI, 0)
    c.fill()
    c.fillRect(70, 210, 116, 12)
    for (const x of [108, 148]) bulat(c, x, 244, 6, '#20140f')
    c.strokeStyle = '#7a1f1c'
    c.lineWidth = 5
    c.beginPath()
    c.arc(128, 262, 17, 0.3, Math.PI - 0.3)
    c.stroke()
    teks(c, 'Ganteng 10 menit', 344, 25, '#1d4fa8')
  },
  // Kucing hilang.
  (c) => {
    latar(c, '#fdfbf5')
    teks(c, 'DICARI', 58, 62, '#d8261c')
    c.fillStyle = '#cfe3ee'
    c.fillRect(36, 92, 184, 170)
    c.fillStyle = '#f08a2c'
    for (const s of [-1, 1]) {
      c.beginPath()
      c.moveTo(128 + s * 56, 124)
      c.lineTo(128 + s * 60, 180)
      c.lineTo(128 + s * 14, 148)
      c.fill()
    }
    bulat(c, 128, 194, 58, '#f08a2c', 48)
    for (const s of [-1, 1]) bulat(c, 128 + s * 24, 186, 8, '#20140f', 11)
    bulat(c, 128, 208, 6, '#d9566a', 4)
    c.fillStyle = '#c9611a'
    for (const d of [-14, 0, 14]) c.fillRect(126 + d, 150, 5, 18)
    teks(c, 'Si OYEN', 298, 38, '#20140f')
    teks(c, 'Suka nyolong gorengan', 336, 21, '#20140f')
  },
]

/** Tulisan khas gang, pantai, stasiun, dan dapur ruko: [teks tiap baris, warna dasar, warna huruf]. Ukurannya setengah papan nama. */
const TULISAN: [string[], string, string][] = [
  [['TAMU 1 x 24 JAM', 'WAJIB LAPOR', 'RT 03 / RW 05'], '#fff6df', '#1d4fa8'],
  [['NGEBUT', 'BENJOL!'], '#ffd23d', '#c3211a'],
  [['POS RONDA', 'RT 03'], '#1f6b4a', '#ffe9b0'],
  [['TOKO BU TINI', 'Sembako & pulsa'], '#c3211a', '#fff6df'],
  [['KE PENGINAPAN', '50 meter'], '#fff1d6', '#7a3a1c'],
  [['PONDOK OMBAK', 'Ada kamar kosong'], '#1f5f7a', '#ffe9b0'],
  [['PINTU MASUK', 'Siapkan tiketmu'], '#ffc21f', '#1b2a4a'],
  [['PINTU KELUAR', 'Hati-hati di jalan'], '#ffc21f', '#1b2a4a'],
  [['RUANG TUNGGU', 'Peron 1 & 2'], '#1d4fa8', '#fff6df'],
  [['PARKIR MOTOR', 'Jangan lupa kunci'], '#1f5f7a', '#fff6df'],
  [['KHUSUS KOKI', 'yang laper antre'], '#c3211a', '#fff6df'],
  [['CUCI TANGAN', 'dulu, baru makan'], '#1f6b4a', '#fff6df'],
]

/** Mural tembok kampung. */
const mural: Lukis = (c) => {
  const g = c.createLinearGradient(0, 0, 0, 256)
  g.addColorStop(0, '#2f7fc4')
  g.addColorStop(1, '#ffb55c')
  c.fillStyle = g
  c.fillRect(0, 0, 512, 256)
  bulat(c, 398, 150, 46, '#fff0b8')
  c.fillStyle = '#2f6f5a'
  c.beginPath()
  c.moveTo(0, 200)
  for (const [x, y] of [[90, 104], [170, 190], [262, 84], [362, 196], [440, 150], [512, 204], [512, 256], [0, 256]] as const) c.lineTo(x, y)
  c.fill()
  // Rumah warna-warni berjajar.
  for (const [i, w] of ['#e8543a', '#ffd23d', '#3fa7a0', '#d35a94', '#f4efe2', '#7d59c4', '#ff8a1f'].entries()) {
    const x = 12 + i * 71
    c.fillStyle = w
    c.fillRect(x, 196, 58, 60)
    c.fillStyle = '#7a2c1a'
    c.beginPath()
    c.moveTo(x - 7, 198)
    c.lineTo(x + 29, 168)
    c.lineTo(x + 65, 198)
    c.fill()
    c.fillStyle = '#20243a'
    c.fillRect(x + 20, 216, 18, 40)
  }
  c.lineJoin = 'round'
  c.lineWidth = 12
  c.strokeStyle = '#0f2a4a'
  c.fillStyle = '#ffffff'
  c.font = '56px "Titan One", "Arial Black", sans-serif'
  c.strokeText('KAMPUNG RUKUN', 256, 62, 470)
  c.fillText('KAMPUNG RUKUN', 256, 62, 470)
}

/** Papan nama panjang: [tulisan, warna dasar, warna huruf]. */
const PAPAN = [['GANG MELATI', '#1f6b4a', '#ffe9b0'], ['GANG KENANGA', '#1f6b4a', '#ffe9b0'], ['SEWA PAPAN SELANCAR', '#c3422a', '#fff1d6'], ['ES KELAPA MUDA', '#2f7a4a', '#fff1d6'], ['LOKET TIKET', '#1d3f7a', '#fff1d6'], ['MINIMARKET 24 JAM', '#c3211a', '#fff1d6']] as const

/** Letak tiap papan dan tulisan di atlas. */
const kotakPapan = (i: number) => [(i % 2) * 512, [768, 1152, 1408][i >> 1]!] as const
const kotakTulisan = (i: number) => (i < 4 ? ([512 + (i % 2) * 256, 896 + (i >> 1) * 128] as const) : ([((i - 4) % 4) * 256, i < 8 ? 1280 : 1536] as const))

let cache: CanvasTexture | undefined

export function getAtlasPoster() {
  if (cache) return cache
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const c = cv.getContext('2d')!
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  POSTER.forEach((lukis, i) => {
    c.save()
    c.translate((i % 4) * PW, Math.floor(i / 4) * PH)
    c.beginPath()
    c.rect(0, 0, PW, PH)
    c.clip()
    lukis(c)
    c.restore()
  })
  PAPAN.forEach(([s, dasar, huruf], i) => {
    const [x, y] = kotakPapan(i)
    c.fillStyle = dasar
    c.fillRect(x, y, 512, 128)
    c.strokeStyle = c.fillStyle = huruf
    c.lineWidth = 7
    c.strokeRect(x + 11, y + 11, 490, 106)
    c.font = '62px "Titan One", "Arial Black", sans-serif'
    c.fillText(s, x + 256, y + 68, 450)
  })
  c.save()
  c.translate(0, 896)
  mural(c)
  c.restore()
  TULISAN.forEach(([baris, dasar, huruf], i) => {
    const [x, y] = kotakTulisan(i)
    c.fillStyle = dasar
    c.fillRect(x, y, 256, 128)
    c.strokeStyle = c.fillStyle = huruf
    c.lineWidth = 5
    c.strokeRect(x + 7, y + 7, 242, 114)
    baris.forEach((s, k) => {
      const tinggi = 100 / baris.length
      c.font = `${Math.round(tinggi * 0.82)}px "Titan One", "Arial Black", sans-serif`
      c.fillText(s, x + 128, y + 15 + tinggi * (k + 0.5), 224)
    })
  })
  cache = new CanvasTexture(cv)
  cache.colorSpace = SRGBColorSpace
  cache.anisotropy = 4
  return cache
}

/** Bidang tegak menghadap +z yang memuat satu kotak dari atlas. */
function bidang(lebar: number, tinggi: number, x: number, y: number, w: number, h: number) {
  const g = new PlaneGeometry(lebar, tinggi)
  const uv = g.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / W, 1 - (y + (1 - uv.getY(i)) * h) / H)
  return g
}

export const JUMLAH_POSTER = POSTER.length
export const bidangPoster = (i: number, tinggi: number) => bidang((tinggi * PW) / PH, tinggi, (i % 4) * PW, Math.floor(i / 4) * PH, PW, PH)
/** Urutannya: gang kanan, gang kiri, sewa selancar, kelapa muda, loket tiket, minimarket. */
export const bidangPapan = (i: number, lebar: number) => bidang(lebar, lebar / 4, ...kotakPapan(i), 512, 128)
export const bidangMural = (lebar: number) => bidang(lebar, lebar / 2, 0, 896, 512, 256)
/** Urutannya: wajib lapor, ngebut, pos ronda, toko, arah penginapan, nama penginapan, pintu masuk, pintu keluar, ruang tunggu, parkir, khusus koki, cuci tangan. */
export const bidangTulisan = (i: number, lebar: number) => bidang(lebar, lebar / 2, ...kotakTulisan(i), 256, 128)
