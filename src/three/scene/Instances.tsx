import { useLayoutEffect, useRef } from 'react'
import { Color, Euler, Matrix4, Quaternion, Vector3, type BufferGeometry, type InstancedMesh } from 'three'
import type { V3 } from '../geometry/helpers'
import { getMaterials, type MaterialName } from '../materials'

export interface Titik {
  pos: V3
  rot?: V3
  skala?: number
  warna?: string
  gain?: number
}

const m = new Matrix4()
const q = new Quaternion()
const e = new Euler()
const c = new Color()

/** Banyak benda sama dalam satu draw call. */
export function Instances({ geo, mat, titik, cast = false }: { geo: BufferGeometry; mat: MaterialName; titik: readonly Titik[]; cast?: boolean }) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current!
    titik.forEach((t, i) => {
      const s = t.skala ?? 1
      mesh.setMatrixAt(i, m.compose(new Vector3(...t.pos), q.setFromEuler(e.set(...(t.rot ?? [0, 0, 0]))), new Vector3(s, s, s)))
      mesh.setColorAt(i, c.set(t.warna ?? '#ffffff').multiplyScalar(t.gain ?? 1))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [titik])
  return <instancedMesh ref={ref} args={[undefined, undefined, titik.length]} geometry={geo} material={getMaterials()[mat]} castShadow={cast} receiveShadow={mat !== 'nyala'} dispose={null} />
}
