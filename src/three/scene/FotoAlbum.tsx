import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { KENALAN } from '../../config'
import { useGame } from '../../store/game'
import { studioAlbum } from '../potret'

/** Memotret semua orang di album, sekali saja waktu albumnya pertama dibuka. */
export function FotoAlbum() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    const antre = KENALAN.map((k) => k.id).filter((id) => !useGame.getState().potret[id])
    if (!antre.length) return
    const studio = studioAlbum(gl, scene.environment)
    let raf = 0
    const lanjut = () => {
      const id = antre.shift()
      if (!id) return
      const foto = studio.potret(id)
      useGame.setState((s) => ({ potret: { ...s.potret, [id]: foto } }))
      raf = requestAnimationFrame(lanjut)
    }
    raf = requestAnimationFrame(lanjut)
    return () => {
      cancelAnimationFrame(raf)
      studio.tutup()
    }
  }, [gl, scene])
  return null
}
