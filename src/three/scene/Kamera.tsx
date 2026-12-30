import { useThree } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import { MathUtils, PerspectiveCamera } from 'three'
import { KAMERA } from '../../config'

/** Kamera diam. Komposisinya hanya berubah kalau rasio layarnya berubah. */
export function Kamera() {
  const camera = useThree((s) => s.camera)
  const aspek = useThree((s) => s.size.width / s.size.height)
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return
    const { tegak, lebar } = KAMERA
    const t = MathUtils.smoothstep(aspek, tegak.aspek, lebar.aspek)
    const mix = (a: readonly number[], b: readonly number[]) => a.map((v, i) => MathUtils.lerp(v, b[i]!, t)) as [number, number, number]
    camera.position.set(...mix(tegak.posisi, lebar.posisi))
    camera.fov = MathUtils.lerp(tegak.fov, lebar.fov, t)
    camera.near = 0.1
    camera.far = 60
    camera.lookAt(...mix(tegak.target, lebar.target))
    camera.updateProjectionMatrix()
  }, [camera, aspek])
  return null
}
