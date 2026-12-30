import { useRef, type PointerEvent } from 'react'
import { geserKamera, masukan } from '../game/masukan'

const JANGKAU = 52

/**
 * Lapisan sentuh satu layar penuh. Jempol di kiri bawah memunculkan joystick di titik sentuhnya,
 * sentuhan di tempat lain memutar kamera.
 */
export function Kendali() {
  const dasar = useRef<HTMLDivElement>(null)
  const tuas = useRef<HTMLDivElement>(null)
  const jari = useRef<{ joystick: number | null; cx: number; cy: number; kamera: Map<number, { x: number; y: number }> }>({ joystick: null, cx: 0, cy: 0, kamera: new Map() })

  const taruh = (x: number | null, y = 0) => {
    const el = dasar.current!
    el.style.left = x === null ? '' : `${x}px`
    el.style.top = x === null ? '' : `${y}px`
    el.style.bottom = x === null ? '' : 'auto'
    el.style.opacity = x === null ? '' : '1'
  }

  const turun = (e: PointerEvent) => {
    const j = jari.current
    e.currentTarget.setPointerCapture(e.pointerId)
    if (e.pointerType !== 'mouse' && j.joystick === null && e.clientX < innerWidth * 0.55 && e.clientY > innerHeight * 0.45) {
      j.joystick = e.pointerId
      j.cx = Math.max(76, e.clientX)
      j.cy = Math.min(innerHeight - 76, e.clientY)
      taruh(j.cx, j.cy)
      gerakTuas(e.clientX, e.clientY)
    } else j.kamera.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }

  const gerakTuas = (x: number, y: number) => {
    const j = jari.current
    let dx = x - j.cx
    let dy = y - j.cy
    const L = Math.hypot(dx, dy)
    if (L > JANGKAU) {
      dx *= JANGKAU / L
      dy *= JANGKAU / L
    }
    tuas.current!.style.transform = `translate(${dx}px, ${dy}px)`
    masukan.jx = dx / JANGKAU
    masukan.jy = -dy / JANGKAU
  }

  const geser = (e: PointerEvent) => {
    const j = jari.current
    if (e.pointerId === j.joystick) return gerakTuas(e.clientX, e.clientY)
    const k = j.kamera.get(e.pointerId)
    if (!k) return
    geserKamera(e.clientX - k.x, e.clientY - k.y)
    k.x = e.clientX
    k.y = e.clientY
  }

  const lepas = (e: PointerEvent) => {
    const j = jari.current
    j.kamera.delete(e.pointerId)
    if (e.pointerId !== j.joystick) return
    j.joystick = null
    masukan.jx = masukan.jy = 0
    tuas.current!.style.transform = ''
    taruh(null)
  }

  return (
    <div className="absolute inset-0 touch-none" onPointerDown={turun} onPointerMove={geser} onPointerUp={lepas} onPointerCancel={lepas} onContextMenu={(e) => e.preventDefault()}>
      <div
        ref={dasar}
        className="pointer-events-none absolute left-[92px] size-32 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-krem/50 bg-malam/35 opacity-55 bottom-[calc(env(safe-area-inset-bottom)-24px)] pointer-fine:hidden"
      >
        <div ref={tuas} className="absolute inset-0 m-auto size-14 rounded-full bg-krem/90 shadow-[0_3px_0_rgb(0_0_0/.35)]" />
      </div>
    </div>
  )
}
