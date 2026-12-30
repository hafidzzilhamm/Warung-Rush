import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import { kePanggung, panggungDiputar } from './panggung'

/**
 * Kotak yang bisa digulir. Biasanya memakai gulir bawaan browser.
 * Waktu panggungnya diputar 90 derajat, gulir bawaan tidak bisa diandalkan (mati total di layar penuh),
 * jadi geserannya dihitung sendiri, lengkap dengan luncurannya.
 */
export function Gulir({ className = '', children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const g = useRef({ id: -1, awal: 0, y: 0, waktu: 0, laju: 0, geser: false, raf: 0 })
  useEffect(() => () => cancelAnimationFrame(g.current.raf), [])

  const turun = (e: PointerEvent) => {
    const s = g.current
    cancelAnimationFrame(s.raf)
    s.geser = false
    if (e.pointerType !== 'touch' || !panggungDiputar()) return
    s.id = e.pointerId
    s.awal = s.y = kePanggung(e.clientX, e.clientY).y
    s.waktu = e.timeStamp
    s.laju = 0
  }
  const gerak = (e: PointerEvent) => {
    const s = g.current
    if (e.pointerId !== s.id) return
    const { y } = kePanggung(e.clientX, e.clientY)
    if (!s.geser) {
      if (Math.abs(y - s.awal) < 8) return
      s.geser = true
      s.y = y
      ref.current!.setPointerCapture(e.pointerId)
      return
    }
    const d = s.y - y
    const dt = Math.max(1, e.timeStamp - s.waktu)
    ref.current!.scrollTop += d
    s.laju = s.laju * 0.6 + (d / dt) * 0.4
    s.y = y
    s.waktu = e.timeStamp
  }
  const lepas = (e: PointerEvent) => {
    const s = g.current
    if (e.pointerId !== s.id) return
    s.id = -1
    // Berhenti dulu baru diangkat: tidak perlu meluncur.
    if (!s.geser || e.timeStamp - s.waktu > 90) return
    let lalu = performance.now()
    const luncur = (kini: number) => {
      const dt = Math.min(40, kini - lalu)
      lalu = kini
      ref.current!.scrollTop += s.laju * dt
      s.laju *= Math.exp(-dt / 325)
      if (Math.abs(s.laju) > 0.03) s.raf = requestAnimationFrame(luncur)
    }
    s.raf = requestAnimationFrame(luncur)
  }
  return (
    <div
      ref={ref}
      className={`gulir overflow-y-auto overscroll-contain ${className}`}
      onPointerDown={turun}
      onPointerMove={gerak}
      onPointerUp={lepas}
      onPointerCancel={lepas}
      // Geseran yang berakhir di atas tombol bukan tap.
      onClickCapture={(e) => {
        if (!g.current.geser) return
        g.current.geser = false
        e.stopPropagation()
        e.preventDefault()
      }}
    >
      {children}
    </div>
  )
}
