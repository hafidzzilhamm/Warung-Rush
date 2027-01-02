import { useEffect, useRef } from 'react'
import { MEJA_MAKAN } from '../game/peta'
import { buatHitungUang, LAMA_KOIN } from '../lib/rasa'
import { dengarKejadian, useGame } from '../store/game'
import { titikLayar } from './lapisan'
import { kePanggung } from './panggung'
import { rupiah } from './rupiah'

const KOIN = 12
const SELANG = 55

const tenang = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)')

/** Kotak uang di pojok. Koin terbang ke sini dari tempat bayarnya, lalu angkanya menghitung naik. */
export function UangHud() {
  const uang = useGame((s) => s.uang)
  const kotak = useRef<HTMLParagraphElement>(null)
  const angka = useRef<HTMLSpanElement>(null)
  const koin = useRef<HTMLDivElement>(null)
  const hitung = useRef(buatHitungUang())

  useEffect(() => {
    const h = hitung.current
    if (tenang?.matches) h.langsung(uang)
    else h.ubah(uang, performance.now())
    let id = 0
    const maju = () => {
      const { tampil, selesai } = h.pada(performance.now())
      angka.current!.textContent = rupiah(tampil)
      if (!selesai) id = requestAnimationFrame(maju)
    }
    maju()
    return () => cancelAnimationFrame(id)
  }, [uang])

  useEffect(() => {
    let giliran = 0
    return dengarKejadian((k) => {
      const n = k.jenis === 'bayar' ? 4 : k.jenis === 'ojek' ? 6 : k.jenis === 'tip' ? 2 : k.jenis === 'target' ? 6 : 0
      if (!n || tenang?.matches) return
      const r = kotak.current!.getBoundingClientRect()
      const ke = kePanggung(r.left + r.width / 2, r.top + r.height / 2)
      // Target tidak punya tempat, jadi koinnya keluar dari tengah layar.
      const dari = 'pos' in k ? titikLayar(k.pos.x, k.jenis === 'tip' ? MEJA_MAKAN.tinggi + 0.3 : 1.35, k.pos.z) : { x: ke.w / 2, y: ke.h * 0.55 }
      if (dari) {
        const ax = Math.min(ke.w - 12, Math.max(12, dari.x))
        const ay = Math.min(ke.h - 12, Math.max(12, dari.y))
        for (let i = 0; i < n; i++) {
          const el = koin.current!.children[giliran++ % KOIN] as HTMLElement
          const sx = ax + (Math.random() - 0.5) * 70
          const sy = ay - 10 - Math.random() * 45
          const di = (x: number, y: number, s: number) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s})`
          el.animate(
            [
              { transform: di(ax, ay, 0.4), opacity: 0, easing: 'ease-out' },
              { transform: di(sx, sy, 1.1), opacity: 1, offset: 0.32, easing: 'cubic-bezier(.55,0,.85,.45)' },
              { transform: di(ke.x, ke.y, 0.75), opacity: 1, offset: 0.97 },
              { transform: di(ke.x, ke.y, 0.3), opacity: 0 },
            ],
            { duration: LAMA_KOIN, delay: i * SELANG },
          )
        }
      }
      kotak.current!.animate([{ scale: '1' }, { scale: '1.16 1.1', offset: 0.3 }, { scale: '.96 1.02', offset: 0.65 }, { scale: '1' }], { duration: 300, delay: LAMA_KOIN - 20, easing: 'ease-out' })
    })
  }, [])

  return (
    <>
      <p ref={kotak} className="font-judul rounded-full bg-malam/75 px-3 py-1 text-lg text-kuning tabular-nums">
        <span ref={angka} />
      </p>
      <div ref={koin} className="contents" aria-hidden>
        {Array.from({ length: KOIN }, (_, i) => (
          <div key={i} className="koin" />
        ))}
      </div>
    </>
  )
}
