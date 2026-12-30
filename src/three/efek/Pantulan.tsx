import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Group, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, Plane, Vector3, Vector4, WebGLRenderTarget } from 'three'
import { bingkai, pantul } from './seragam'

const disembunyikan = new Set<Group>()

/** Isinya tidak ikut digambar di pantulan: benda kecil, asap, penunjuk. Hemat, dan tidak kelihatan bedanya. */
export function TanpaPantulan({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null)
  useEffect(() => {
    const g = ref.current!
    disembunyikan.add(g)
    return () => void disembunyikan.delete(g)
  }, [])
  return <group ref={ref}>{children}</group>
}

const NORMAL = new Vector3(0, 1, 0)
const TITIK = new Vector3()
/** Dari koordinat clip (-1..1) ke koordinat tekstur (0..1). */
const KE_TEKSTUR = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)

/**
 * Satu cermin datar setinggi lantai, dipakai aspal basah dan tegel sekaligus.
 * Blurnya dari mipmap: makin kasar permukaannya, makin kecil tingkat mip yang dibaca.
 */
export function Pantulan({ lebar, tiap }: { lebar: number; tiap: number }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const alat = useMemo(
    () => ({ kamera: new PerspectiveCamera(), bidang: new Plane(), potong: new Vector4(), q: new Vector4(), pos: new Vector3(), arah: new Vector3(), putar: new Matrix4() }),
    [],
  )
  const target = useMemo(
    () => new WebGLRenderTarget(lebar, lebar / 2, { type: HalfFloatType, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true }),
    [lebar],
  )
  useEffect(() => {
    pantul.uPantul.value = target.texture
    pantul.uPantulLod.value = Math.log2(lebar / 512)
    return () => {
      pantul.uPantulKuat.value = 0
      pantul.uPantul.value = null
      target.dispose()
    }
  }, [target, lebar])

  useFrame(({ camera }) => {
    // Di frame yang tidak menggambar bayangan.
    if (bingkai.n % tiap !== tiap - 1 || !(camera instanceof PerspectiveCamera)) return
    const { kamera, bidang, potong, q, pos, arah, putar } = alat
    // Kamera dicerminkan ke bawah lantai.
    pos.setFromMatrixPosition(camera.matrixWorld)
    putar.extractRotation(camera.matrixWorld)
    arah.set(0, 0, -1).applyMatrix4(putar).add(pos)
    kamera.position.set(pos.x, -pos.y, pos.z)
    kamera.up.set(0, 1, 0).applyMatrix4(putar).reflect(NORMAL)
    kamera.lookAt(arah.x, -arah.y, arah.z)
    kamera.near = camera.near
    kamera.far = camera.far
    kamera.updateMatrixWorld()
    kamera.projectionMatrix.copy(camera.projectionMatrix)
    pantul.uPantulMatriks.value.copy(KE_TEKSTUR).multiply(kamera.projectionMatrix).multiply(kamera.matrixWorldInverse)

    // Bidang potong dekat dimiringkan sejajar lantai, supaya yang di bawahnya tidak ikut (Lengyel, oblique clipping).
    bidang.setFromNormalAndCoplanarPoint(NORMAL, TITIK).applyMatrix4(kamera.matrixWorldInverse)
    potong.set(bidang.normal.x, bidang.normal.y, bidang.normal.z, bidang.constant)
    const e = kamera.projectionMatrix.elements
    q.set((Math.sign(potong.x) + e[8]!) / e[0]!, (Math.sign(potong.y) + e[9]!) / e[5]!, -1, (1 + e[10]!) / e[14]!)
    potong.multiplyScalar(2 / potong.dot(q))
    e[2] = potong.x
    e[6] = potong.y
    e[10] = potong.z + 1
    e[14] = potong.w
    kamera.projectionMatrixInverse.copy(kamera.projectionMatrix).invert()

    // Lantainya sendiri tidak boleh membaca tekstur yang sedang digambar.
    pantul.uPantul.value = null
    pantul.uPantulKuat.value = 0
    const terlihat = [...disembunyikan].filter((g) => g.visible)
    for (const g of terlihat) g.visible = false
    // Bayangan digambar nanti bersama gambar utama, waktu semua bendanya kelihatan.
    const bayangan = gl.shadowMap.needsUpdate
    gl.shadowMap.needsUpdate = false
    const sebelum = gl.getRenderTarget()
    gl.setRenderTarget(target)
    gl.clear()
    gl.render(scene, kamera)
    gl.setRenderTarget(sebelum)
    gl.shadowMap.needsUpdate = bayangan
    for (const g of terlihat) g.visible = true
    pantul.uPantul.value = target.texture
    pantul.uPantulKuat.value = 1
    // Semua posisi sudah dihitung barusan, gambar utama tidak perlu mengulang.
    scene.matrixWorldAutoUpdate = false
  })
  return null
}
