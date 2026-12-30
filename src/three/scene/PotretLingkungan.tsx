import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { PMREMGenerator, Vector3, type WebGLRenderTarget } from 'three'
import { GRAFIS } from '../../config'
import { useGame } from '../../store/game'
import { potretMenu } from '../ikonMenu'

/**
 * Environment map tanpa file HDRI: scene ini sendiri dipotret 360 derajat dari tengah warung.
 * Dipotret tepat sebelum frame pertama, jadi shader tidak perlu dikompilasi dua kali.
 */
export function PotretLingkungan({ onSelesai }: { onSelesai: () => void }) {
  const { gl, scene } = useThree()
  const sudah = useRef(false)
  const target = useRef<WebGLRenderTarget | null>(null)

  useFrame(() => {
    if (sudah.current) return
    sudah.current = true
    const pmrem = new PMREMGenerator(gl)
    const position = new Vector3(0, 1.7, -0.6)
    target.current = pmrem.fromScene(scene, 0.015, 0.1, 40, { size: GRAFIS.envMap, position })
    scene.environment = target.current.texture
    pmrem.dispose()
    useGame.getState().setIkon(potretMenu(gl, scene.environment))
    onSelesai()
  })

  useEffect(
    () => () => {
      scene.environment = null
      target.current?.dispose()
      target.current = null
      sudah.current = false
    },
    [scene],
  )
  return null
}
