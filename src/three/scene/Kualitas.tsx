import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { GRAFIS } from '../../config'
import { useApp } from '../../store/app'
import { useSetelan } from '../../store/setelan'
import { tukarMaterial } from '../materials'
import { bingkai } from '../efek/seragam'
import { fpsLayar } from '../../ui/lapisan'

/** Atur seberapa sering bayangan digambar, dan hitung FPS. */
export function Kualitas() {
  const gl = useThree((s) => s.gl)
  const tingkat = useSetelan((s) => s.grafis)
  const siap = useApp((s) => s.siap)
  const preset = GRAFIS.tingkat[tingkat]
  const hitung = useRef({ n: 0, waktu: 0 })

  const scene = useThree((s) => s.scene)
  useLayoutEffect(() => tukarMaterial(scene), [scene, tingkat])
  useEffect(() => {
    gl.shadowMap.autoUpdate = false
    return () => {
      gl.shadowMap.autoUpdate = true
    }
  }, [gl])

  useFrame(({ scene }, delta) => {
    // Posisi benda cukup dihitung sekali per gambar. `Pantulan` mematikannya setelah menghitung duluan.
    scene.matrixWorldAutoUpdate = true
    const h = hitung.current
    gl.shadowMap.needsUpdate = ++bingkai.n % preset.bayanganTiap === 0
    // Jeda panjang berarti tab baru dibuka lagi, bukan perangkat yang berat.
    if (!siap || delta > 0.5) {
      h.n = h.waktu = 0
      return
    }
    h.n++
    h.waktu += delta
    if (h.waktu < 0.5) return
    if (fpsLayar.el) fpsLayar.el.textContent = `${Math.round(h.n / h.waktu)} FPS`
    h.n = h.waktu = 0
  }, -2)
  return null
}
