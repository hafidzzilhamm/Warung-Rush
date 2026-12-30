import { AmbientLight, Color, DirectionalLight, Group, Mesh, PerspectiveCamera, Scene, UnsignedByteType, WebGLRenderTarget, type Texture, type WebGLRenderer } from 'three'
import { MENU, type MenuId } from '../config'
import { getMakanan } from './geometry/makanan'
import { getMaterials } from './materials'

const N = 144

/** Potret tiap makanan dari model 3D-nya sendiri, dipakai sebagai ikon di UI. */
export function potretMenu(gl: WebGLRenderer, environment: Texture | null): Partial<Record<MenuId, string>> {
  const scene = new Scene()
  scene.environment = environment
  scene.environmentIntensity = 0.6
  const depan = new DirectionalLight('#fff3e0', 2.6)
  depan.position.set(-1, 2, 1.6)
  scene.add(new AmbientLight('#ffffff', 1.1), depan)
  const cam = new PerspectiveCamera(28, 1, 0.1, 10)
  const rt = new WebGLRenderTarget(N, N, { type: UnsignedByteType, samples: 4 })
  const px = new Uint8Array(N * N * 4)
  const cv = document.createElement('canvas')
  cv.width = cv.height = N
  const ctx = cv.getContext('2d')!
  const lama = { warna: gl.getClearColor(new Color()), alfa: gl.getClearAlpha() }
  const hasil: Partial<Record<MenuId, string>> = {}

  gl.setClearColor(0x000000, 0)
  for (const { id } of MENU) {
    const g = new Group()
    for (const p of getMakanan(id)) {
      const m = new Mesh(p.geo, getMaterials()[p.mat])
      m.renderOrder = p.mat === 'kaca' ? 3 : 0
      g.add(m)
    }
    scene.add(g)
    const gelas = id === 'esTeh' || id === 'esJeruk'
    cam.position.set(0, gelas ? 0.38 : 0.42, gelas ? 0.62 : id === 'kopi' ? 0.42 : id === 'bakso' ? 0.5 : 0.62)
    cam.lookAt(gelas ? 0.012 : 0, gelas ? 0.125 : 0.035, 0)
    // Dipasang ulang tiap putaran: pembacaan piksel melepas ikatannya.
    gl.setRenderTarget(rt)
    gl.clear()
    gl.render(scene, cam)
    gl.readRenderTargetPixels(rt, 0, 0, N, N, px)
    gl.setRenderTarget(null)
    const img = ctx.createImageData(N, N)
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const s = ((N - 1 - y) * N + x) * 4
        const d = (y * N + x) * 4
        // Target render berisi warna linear premultiplied: kembalikan dulu, lalu ke sRGB.
        const a = px[s + 3]! / 255
        for (let c = 0; c < 3; c++) img.data[d + c] = a ? 255 * Math.min(1, px[s + c]! / 255 / a) ** (1 / 2.2) : 0
        img.data[d + 3] = px[s + 3]!
      }
    }
    ctx.putImageData(img, 0, 0)
    hasil[id] = cv.toDataURL('image/png')
    scene.remove(g)
  }
  gl.setClearColor(lama.warna, lama.alfa)
  rt.dispose()
  return hasil
}
