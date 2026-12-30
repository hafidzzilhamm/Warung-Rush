import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { KAMERA } from '../../config'
import { arahJalan, kamera, masukan, pasangKeyboard } from '../../game/masukan'
import { RINTANGAN_TETAP } from '../../game/peta'
import { langkah } from '../../game/sim'
import { perbaruiSuara } from '../../audio/suara'
import { useApp } from '../../store/app'
import { dunia, siarkanKejadian, sinkron, tutupHari, permainanJalan, ulangiLatar, useGame } from '../../store/game'
import { useSetelan } from '../../store/setelan'
import { perbaruiLapisan } from '../../ui/lapisan'

const LANGKAH_MAKS = 1 / 30
const PENGHALANG = RINTANGAN_TETAP.filter((k) => k.tinggi > 3)
const lihat = new Vector3()
const DIAM = { x: 0, z: 0, aksi: false }

/** Seberapa jauh kamera boleh mundur sebelum masuk ke dalam bangunan (0..1). */
function ruangKamera(ax: number, az: number, bx: number, bz: number) {
  let t = 1
  for (const k of PENGHALANG) {
    const dx = bx - ax
    const dz = bz - az
    const M = 0.25
    const tx = [(k.x0 - M - ax) / (dx || 1e-9), (k.x1 + M - ax) / (dx || 1e-9)].sort((a, b) => a - b)
    const tz = [(k.z0 - M - az) / (dz || 1e-9), (k.z1 + M - az) / (dz || 1e-9)].sort((a, b) => a - b)
    const masuk = Math.max(tx[0]!, tz[0]!)
    if (masuk > 0 && masuk < t && masuk < Math.min(tx[1]!, tz[1]!)) t = masuk
  }
  return Math.max(0.2, t)
}

/** Satu-satunya tempat waktu berjalan: logika dulu, lalu kamera, lalu lapisan HTML. */
export function Mesin() {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const fokus = useRef(new Vector3(dunia.sim.pemain.pos.x, KAMERA.tinggiLihat, dunia.sim.pemain.pos.z))
  const mundur = useRef(1)
  const siap = useApp((s) => s.siap)
  const dariMenu = useRef(true)

  useEffect(pasangKeyboard, [])

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    const diMenu = useGame.getState().layar === 'menu'
    if (siap && diMenu) {
      // Latar layar judul: warungnya dijalankan karyawan.
      for (let i = 0; i < 3; i++) langkah(dunia.sim, dt / 3, DIAM)
      if (dunia.sim.fase === 'selesai') ulangiLatar()
    }
    const { sim } = dunia
    const arah = arahJalan()

    if (siap && permainanJalan()) {
      const aksi = masukan.tahanAksi || masukan.tapAksi
      masukan.tapAksi = false
      const n = Math.max(1, Math.ceil(dt / LANGKAH_MAKS))
      for (let i = 0; i < n; i++) langkah(sim, dt / n, { x: arah.x, z: arah.z, aksi: aksi && (masukan.tahanAksi || i === 0) })
      // Jalan menyamping memutar kamera pelan-pelan, kecuali baru saja digeser manual.
      if (useSetelan.getState().kameraIkut && performance.now() / 1000 - kamera.terakhirDigeser > 0.7) kamera.yaw -= arah.samping * KAMERA.ikut * dt
      if (sim.fase === 'selesai') tutupHari()
    }
    sinkron()
    siarkanKejadian()
    perbaruiSuara(dt)

    if (camera instanceof PerspectiveCamera) {
      if (camera.fov !== KAMERA.fov) {
        camera.fov = KAMERA.fov
        camera.near = 0.1
        camera.far = 60
        camera.updateProjectionMatrix()
      }
      if (diMenu) {
        // Melayang pelan di seberang jalan. Titik lihatnya digeser supaya warungnya di kanan, judulnya di kiri.
        const t = clock.elapsedTime * 0.12
        camera.position.set(-1.2 + Math.sin(t) * 1.7, 2.35 + Math.sin(t * 1.7) * 0.22, -9.4)
        camera.lookAt(lihat.set(2.5 + Math.sin(t) * 0.5, 1.45, 0))
        camera.updateMatrixWorld()
        dariMenu.current = true
        return
      }
      const { pos } = sim.pemain
      if (dariMenu.current) {
        dariMenu.current = false
        fokus.current.set(pos.x, KAMERA.tinggiLihat, pos.z)
        kamera.yaw = sim.pemain.arah
      }
      const f = fokus.current
      f.x = MathUtils.damp(f.x, pos.x, 14, dt)
      f.z = MathUtils.damp(f.z, pos.z, 14, dt)
      const { jarak } = KAMERA
      const datar = Math.cos(kamera.tunduk) * jarak
      const bx = -Math.sin(kamera.yaw) * datar
      const bz = -Math.cos(kamera.yaw) * datar
      const ruang = ruangKamera(f.x, f.z, f.x + bx, f.z + bz)
      mundur.current = ruang < mundur.current ? ruang : MathUtils.damp(mundur.current, ruang, 5, dt)
      camera.position.set(f.x + bx * mundur.current, f.y + Math.sin(kamera.tunduk) * jarak * MathUtils.lerp(0.55, 1, mundur.current), f.z + bz * mundur.current)
      camera.lookAt(lihat.set(f.x + Math.sin(kamera.yaw) * 0.6, f.y + 0.32, f.z + Math.cos(kamera.yaw) * 0.6))
      camera.updateMatrixWorld()
    }
    perbaruiLapisan(camera, size.width, size.height)
  }, -1)
  return null
}
