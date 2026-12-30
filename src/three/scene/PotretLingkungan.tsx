import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { PMREMGenerator, Vector3, type WebGLRenderTarget } from 'three'
import { GRAFIS } from '../../config'

/**
 * Environment map tanpa file HDRI: scene ini sendiri dipotret 360 derajat dari atas meja.
 * Dua kali potret, jadi pantulan pertama ikut memantul lagi di potret kedua.
 */
export function PotretLingkungan({ onSelesai }: { onSelesai: () => void }) {
  const { gl, scene } = useThree()
  const frame = useRef(0)
  const target = useRef<WebGLRenderTarget | null>(null)

  useFrame(() => {
    // Tunggu dua frame dulu supaya matriks dan shadow map sudah terisi.
    if (++frame.current !== 3) return
    const pmrem = new PMREMGenerator(gl)
    const position = new Vector3(0, 1.5, 0.35)
    for (let i = 0; i < 2; i++) {
      const lama = target.current
      const rt = pmrem.fromScene(scene, 0.015, 0.1, 40, { size: GRAFIS.envMap, position })
      scene.environment = rt.texture
      target.current = rt
      lama?.dispose()
    }
    pmrem.dispose()
    onSelesai()
  })

  useEffect(
    () => () => {
      scene.environment = null
      target.current?.dispose()
      target.current = null
      frame.current = 0
    },
    [scene],
  )
  return null
}
