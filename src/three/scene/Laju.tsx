import { advance, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { GRAFIS } from '../../config'
import { jadwalGambar } from '../../lib/laju'
import { useSetelan } from '../../store/setelan'

/**
 * Pengatur kecepatan gambar. Tanpa ini, layar 120 atau 144 Hz bikin GPU menggambar dua kali lipat yang perlu
 * dan HP-nya cepat panas.
 */
export function Laju({ jalan }: { jalan: boolean }) {
  const get = useThree((s) => s.get)
  useEffect(() => {
    if (!jalan) return
    let raf = 0
    let lalu = 0
    let jadwal = 0
    const detak = (t: number) => {
      raf = requestAnimationFrame(detak)
      const berikutnya = jadwalGambar(t, jadwal, GRAFIS.laju[useSetelan.getState().laju])
      if (berikutnya === null) return
      jadwal = berikutnya
      const dt = lalu ? (t - lalu) / 1000 : 0
      lalu = t
      // Mode 'never': jamnya kita yang majukan.
      advance(get().clock.elapsedTime + dt)
    }
    raf = requestAnimationFrame(detak)
    return () => cancelAnimationFrame(raf)
  }, [jalan, get])
  return null
}
