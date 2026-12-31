import { AmbientLight, Color, DirectionalLight, Group, Mesh, PerspectiveCamera, Scene, UnsignedByteType, WebGLRenderTarget, type Object3D, type Texture, type WebGLRenderer } from 'three'
import { MENU, type MenuId } from '../config'
import type { Part } from './geometry/helpers'
import { getMakanan } from './geometry/makanan'
import { kucing, KAKI_KUCING } from './geometry/tambahan'
import { getMaterialLengkap } from './materials'
import { Orang3D } from './orang/Orang3D'

/** Studio foto kecil di luar layar: tiap benda dipotret sendiri dengan latar tembus pandang. */
function buatStudio(gl: WebGLRenderer, environment: Texture | null, N: number) {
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

  const jepret = (isi: Object3D) => {
    const lama = { warna: gl.getClearColor(new Color()), alfa: gl.getClearAlpha() }
    gl.setClearColor(0x000000, 0)
    scene.add(isi)
    // Dipasang ulang tiap putaran: pembacaan piksel melepas ikatannya.
    gl.setRenderTarget(rt)
    gl.clear()
    gl.render(scene, cam)
    gl.readRenderTargetPixels(rt, 0, 0, N, N, px)
    gl.setRenderTarget(null)
    gl.setClearColor(lama.warna, lama.alfa)
    scene.remove(isi)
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
    return cv.toDataURL('image/png')
  }
  return { cam, jepret, tutup: () => rt.dispose() }
}

const rakit = (parts: Part[], g = new Group()) => {
  for (const p of parts) {
    const m = new Mesh(p.geo, getMaterialLengkap()[p.mat])
    m.renderOrder = p.mat === 'kaca' ? 3 : 0
    g.add(m)
  }
  return g
}

/** Potret tiap makanan dari model 3D-nya sendiri, dipakai sebagai ikon di UI. */
export function potretMenu(gl: WebGLRenderer, environment: Texture | null) {
  const { cam, jepret, tutup } = buatStudio(gl, environment, 144)
  const hasil: Partial<Record<MenuId, string>> = {}
  for (const { id } of MENU) {
    const gelas = id === 'esTeh' || id === 'esJeruk'
    cam.position.set(0, gelas ? 0.38 : 0.42, gelas ? 0.62 : id === 'kopi' || id === 'wedangJahe' ? 0.44 : id === 'bakso' ? 0.5 : 0.62)
    cam.lookAt(gelas ? 0.012 : 0, gelas ? 0.125 : id === 'wedangJahe' ? 0.075 : 0.035, 0)
    hasil[id] = jepret(rakit(getMakanan(id)))
  }
  tutup()
  return hasil
}

function fotoKucing() {
  const k = kucing()
  const g = rakit(k.badan)
  const ekor = rakit(k.ekor)
  ekor.position.set(0, 0.245, -0.17)
  g.add(ekor)
  for (const p of KAKI_KUCING) {
    const kaki = rakit(k.kaki)
    kaki.position.set(...p)
    g.add(kaki)
  }
  g.rotation.y = -0.45
  return { g, buang: () => [k.badan, k.ekor, k.kaki, k.curian].flat().forEach((p) => p.geo.dispose()) }
}

/** Foto setengah badan untuk album, satu orang tiap panggilan supaya layarnya tidak macet. */
export function studioAlbum(gl: WebGLRenderer, environment: Texture | null, ukuran = 200) {
  const { cam, jepret, tutup } = buatStudio(gl, environment, ukuran)
  const potret = (id: string, pose?: string) => {
    if (id === 'kucing') {
      cam.position.set(0, 0.45, 1.25)
      cam.lookAt(0, 0.225, 0.04)
      const { g, buang } = fotoKucing()
      const foto = jepret(g)
      buang()
      return foto
    }
    const orang = new Orang3D(/^\d+$/.test(id) ? Number(id) : id)
    orang.scale.setScalar(1)
    orang.rincian = pose === 'jauh' ? 'jauh' : 'dekat'
    orang.rotation.y = -0.32
    orang.gerak({ laju: 0, suasana: pose === 'marah' ? 'marah' : 'senang', makan: pose === 'makan', luapan: pose === 'tawa' }, 0.5)
    cam.position.set(0, 1.22, 2.05)
    cam.lookAt(0, 1.06, 0)
    const foto = jepret(orang)
    orang.buang()
    return foto
  }
  return { potret, tutup }
}
