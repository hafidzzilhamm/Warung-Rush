import { layarSentuh, useSetelan } from '../store/setelan'

/** Kotak permainan. Di HP kotak ini bisa diputar, jadi koordinat sentuhnya ikut diputar. */
let el: HTMLElement | null = null
export const pasangPanggung = (e: HTMLElement | null) => {
  el = e
}

/** Sama dengan aturan CSS `.panggung` di index.css. */
const tegak = typeof matchMedia === 'undefined' ? null : matchMedia('(orientation: portrait) and (pointer: coarse)')

/** Sudut putar panggung searah jarum jam. HP yang dipegang tegak dimiringkan, dan `balik` menambah setengah putaran. */
export const sudutPanggung = (): 0 | 90 | 180 | 270 => {
  const balik = layarSentuh && useSetelan.getState().balik
  return tegak?.matches ? (balik ? 270 : 90) : balik ? 180 : 0
}

export interface TitikLayar {
  x: number
  y: number
  /** Ukuran panggung, sudah dalam posisi landscape. */
  w: number
  h: number
}

/** Titik sentuh di layar jadi titik di dalam panggung. */
export function kePanggung(cx: number, cy: number): TitikLayar {
  const r = el!.getBoundingClientRect()
  const w = el!.offsetWidth
  const h = el!.offsetHeight
  switch (sudutPanggung()) {
    case 90: return { x: cy - r.top, y: r.right - cx, w, h }
    case 180: return { x: r.right - cx, y: r.bottom - cy, w, h }
    case 270: return { x: r.bottom - cy, y: cx - r.left, w, h }
    default: return { x: cx - r.left, y: cy - r.top, w, h }
  }
}

export const bisaLayarPenuh = () => typeof document !== 'undefined' && document.fullscreenEnabled === true

/** Layar penuh, lalu minta browser mengunci landscape. Yang tidak mendukung tetap diputar lewat CSS. */
export async function bukaLayarPenuh() {
  try {
    if (document.fullscreenElement) return
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    const o = screen.orientation as ScreenOrientation & { lock?(arah: string): Promise<void> }
    await o.lock?.('landscape')
  } catch {
    // Ditolak browser: permainan jalan terus seperti biasa.
  }
}

export const gantiLayarPenuh = () => (document.fullscreenElement ? document.exitFullscreen().catch(() => {}) : bukaLayarPenuh())

/** Seberapa searah atas panggung (sebelum dibalik) dengan langit: 1 tegak, -1 terbalik, dan 0 kalau HP-nya rebahan. */
export function searahLangit(beta: number, gamma: number, sudutLayar: number, tegak: boolean) {
  const r = Math.PI / 180
  // Arah langit dalam sumbu HP: x ke sisi kanan, y ke ujung atas.
  const langit = [-Math.cos(beta * r) * Math.sin(gamma * r), Math.sin(beta * r)] as const
  // Panggung di HP tegak atasnya ada di kanan layar.
  const a = (sudutLayar + (tegak ? 90 : 0)) * r
  return langit[0] * Math.sin(a) + langit[1] * Math.cos(a)
}

/**
 * Balik layar sendiri waktu HP-nya diputar ke sisi satunya. Kalau browser sudah memutar layarnya, tidak ada yang perlu dibalik.
 * Hanya bertindak waktu posisinya berubah, jadi tombol "Balik layar" tetap menang selama HP-nya tidak diputar lagi.
 */
export function pasangPembalik() {
  if (!layarSentuh) return
  let terakhir = 0
  let calon = 0
  let sejak = 0
  const goyang = (e: DeviceOrientationEvent) => {
    if (e.beta === null || e.gamma === null) return
    const s = searahLangit(e.beta, e.gamma, screen.orientation?.angle ?? 0, tegak?.matches === true)
    const kini = Math.abs(s) < 0.55 ? 0 : Math.sign(s)
    if (kini !== calon) {
      calon = kini
      sejak = e.timeStamp
    }
    // Ditunggu sebentar: siapa tahu browsernya memutar layar sendiri.
    if (!kini || kini === terakhir || e.timeStamp - sejak < 700) return
    terakhir = kini
    useSetelan.getState().ubah({ balik: kini < 0 })
  }
  const diputarBrowser = () => {
    terakhir = calon = 0
    useSetelan.getState().ubah({ balik: false })
  }
  addEventListener('deviceorientation', goyang)
  screen.orientation?.addEventListener('change', diputarBrowser)
  return () => {
    removeEventListener('deviceorientation', goyang)
    screen.orientation?.removeEventListener('change', diputarBrowser)
  }
}
