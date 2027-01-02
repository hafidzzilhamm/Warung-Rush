import { KAMERA } from '../config'

/** Keadaan tombol dan joystick saat ini. Dibaca tiap frame, jadi sengaja bukan state React. */
export const masukan = {
  /** Joystick layar, -1..1. y positif = maju. */
  jx: 0,
  jy: 0,
  tahanAksi: false,
  /** Menyimpan tap singkat yang terjadi di sela dua frame. */
  tapAksi: false,
}

export function lepasSemua() {
  masukan.jx = masukan.jy = 0
  masukan.tahanAksi = masukan.tapAksi = false
}

/** Arah kamera mengelilingi karakter. yaw = arah pandang. */
export const kamera = { yaw: Math.PI, tunduk: KAMERA.tunduk.awal as number, terakhirDigeser: -10 }

export function geserKamera(dx: number, dy: number, kepekaan = 1) {
  kamera.yaw -= dx * KAMERA.sensitif * kepekaan
  kamera.tunduk = Math.max(KAMERA.tunduk.min, Math.min(KAMERA.tunduk.maks, kamera.tunduk + dy * KAMERA.sensitif * kepekaan * 0.6))
  kamera.terakhirDigeser = performance.now() / 1000
}

const tombol = new Set<string>()
const AKSI = new Set(['Space', 'KeyE', 'Enter'])
const GERAK = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']

export function pasangKeyboard() {
  const turun = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLTextAreaElement) return
    // Biarkan Enter dan spasi bekerja normal di tombol yang sedang difokuskan.
    if (e.target instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter')) return
    if (AKSI.has(e.code) || GERAK.includes(e.code)) e.preventDefault()
    if (AKSI.has(e.code) && !e.repeat) {
      masukan.tahanAksi = true
      masukan.tapAksi = true
    }
    tombol.add(e.code)
  }
  const naik = (e: KeyboardEvent) => {
    tombol.delete(e.code)
    if (AKSI.has(e.code)) masukan.tahanAksi = false
  }
  const lepas = () => {
    tombol.clear()
    masukan.tahanAksi = false
    masukan.jx = masukan.jy = 0
  }
  addEventListener('keydown', turun)
  addEventListener('keyup', naik)
  addEventListener('blur', lepas)
  return () => {
    removeEventListener('keydown', turun)
    removeEventListener('keyup', naik)
    removeEventListener('blur', lepas)
    lepas()
  }
}

/** Joystick atau keyboard diubah jadi arah di dunia, relatif ke arah kamera. */
export function arahJalan() {
  const ada = (...k: string[]) => (k.some((c) => tombol.has(c)) ? 1 : 0)
  let x = masukan.jx + ada('KeyD', 'ArrowRight') - ada('KeyA', 'ArrowLeft')
  let y = masukan.jy + ada('KeyW', 'ArrowUp') - ada('KeyS', 'ArrowDown')
  const L = Math.hypot(x, y)
  if (L > 1) {
    x /= L
    y /= L
  }
  const fx = Math.sin(kamera.yaw)
  const fz = Math.cos(kamera.yaw)
  return { x: fx * y - fz * x, z: fz * y + fx * x, samping: x }
}
