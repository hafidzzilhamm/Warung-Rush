/** Kotak permainan. Di HP yang dipegang tegak kotak ini diputar 90 derajat, jadi koordinat sentuhnya ikut diputar. */
let el: HTMLElement | null = null
export const pasangPanggung = (e: HTMLElement | null) => {
  el = e
}

/** Sama dengan aturan CSS `.panggung` di index.css. */
const tegak = typeof matchMedia === 'undefined' ? null : matchMedia('(orientation: portrait) and (pointer: coarse)')

export const panggungDiputar = () => tegak?.matches === true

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
  return panggungDiputar() ? { x: cy - r.top, y: r.right - cx, w, h } : { x: cx - r.left, y: cy - r.top, w, h }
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
