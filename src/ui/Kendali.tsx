import { useRef, type PointerEvent } from 'react'
import { geserKamera, masukan } from '../game/masukan'
import { useSetelan } from '../store/setelan'
import { kePanggung } from './panggung'

const JANGKAU = 52

/**
 * Lapisan sentuh satu layar penuh. Jempol di sisi joystick memunculkan joystick di titik sentuhnya,
 * sentuhan di tempat lain memutar kamera.
 */
export function Kendali() {
  const kidal = useSetelan((s) => s.kidal)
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
    const { x, y, w, h } = kePanggung(e.clientX, e.clientY)
    const sisiJoystick = kidal ? x > w * 0.55 : x < w * 0.45
    if (e.pointerType !== 'mouse' && j.joystick === null && sisiJoystick && y > h * 0.35) {
      j.joystick = e.pointerId
      j.cx = Math.min(w - 76, Math.max(76, x))
      j.cy = Math.min(h - 76, y)
      taruh(j.cx, j.cy)
      gerakTuas(x, y)
    } else j.kamera.set(e.pointerId, { x, y })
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
    const { x, y } = kePanggung(e.clientX, e.clientY)
    if (e.pointerId === j.joystick) return gerakTuas(x, y)
    const k = j.kamera.get(e.pointerId)
    if (!k) return
    geserKamera(x - k.x, y - k.y, useSetelan.getState().kepekaan)
    k.x = x
    k.y = y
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
className={`pointer-events-none absolute size-32 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-krem/50 bg-malam/35 opacity-55 bottom-[calc(var(--aman-bawah)-40px)] pointer-fine:hidden ${kidal ? 'left-[calc(100%-max(8px,var(--aman-kanan))-92px)]' : 'left-[calc(max(8px,var(--aman-kiri))+92px)]'}`}
      >
        <div ref={tuas} className="absolute inset-0 m-auto size-14 rounded-full bg-krem/90 shadow-[0_3px_0_rgb(0_0_0/.35)]" />
      </div>
    </div>
  )
}
