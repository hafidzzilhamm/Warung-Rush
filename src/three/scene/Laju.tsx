import { advance, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { GRAFIS } from '../../config'
import { waktunyaGambar } from '../../lib/laju'
import { useGame } from '../../store/game'
import { useSetelan } from '../../store/setelan'

/**
 * Pengatur kecepatan gambar. Tanpa ini, layar 120 atau 144 Hz bikin GPU menggambar dua kali lipat yang perlu
 * dan HP-nya cepat panas.
 *
 * Yang dibandingkan jarak antar gambar, bukan jumlahnya, jadi tiap gambar tampil sama lama dan geraknya tetap rata:
 * batas 60 menjadi 60 di layar 60 dan 120 Hz, 48 di 144 Hz, dan 45 di 90 Hz.
 */
export function Laju({ jalan }: { jalan: boolean }) {
  const get = useThree((s) => s.get)
  useEffect(() => {
    if (!jalan) return
    let raf = 0
    let lalu = 0
    const detak = (t: number) => {
      raf = requestAnimationFrame(detak)
      const { layar, buku } = useGame.getState()
      // Di menu dan layar hias tidak ada yang perlu gesit.
      const batas = GRAFIS.laju[layar === 'main' && !buku ? useSetelan.getState().laju : 'hemat']
      if (lalu && !waktunyaGambar(t, lalu, batas)) return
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
