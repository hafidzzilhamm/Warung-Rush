import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { KAMERA, type Hiasan, type LokasiId } from '../../config'
import { arahJalan, kamera, masukan, pasangKeyboard } from '../../game/masukan'
import { rintanganTetap } from '../../game/peta'
import { langkah } from '../../game/sim'
import { sekaliPer } from '../../lib/sekali'
import { perbaruiSuara } from '../../audio/suara'
import { useApp } from '../../store/app'
import { dunia, siarkanKejadian, sinkron, tutupHari, permainanJalan, ulangiLatar, useGame } from '../../store/game'
import { majukanCeloteh } from '../../store/celoteh'
import { useSetelan } from '../../store/setelan'
import { mataKamera } from '../orang/Orang3D'
import { perbaruiLapisan } from '../../ui/lapisan'

type V3 = [number, number, number]

const LANGKAH_MAKS = 1 / 30
const penghalang = sekaliPer((lokasi) => rintanganTetap(lokasi as LokasiId).filter((k) => k.tinggi > 3))
const lihat = new Vector3()
/** Tempat berdiri kamera dan titik lihatnya untuk tiap jenis hiasan. */
const SUDUT_HIAS: Record<Exclude<Hiasan['slot'], 'baju'>, [V3, V3]> = {
  // Terpalnya paling kelihatan dari dalam.
  atap: [[-1.2, 1.35, 1.9], [0.3, 2.75, -2.6]],
  lampu: [[-1.4, 1.9, -8.8], [-3.2, 2.8, -4.3]],
  kursi: [[0.1, 2.2, -4.1], [-0.6, 0.3, -0.3]],
  lantai: [[0.1, 2.9, -4.1], [-0.4, 0, 0.6]],
  pajangan: [[0.3, 2.3, -10.4], [0.3, 1.5, -3]],
}

const SUDUT_PAJANGAN: Record<string, [V3, V3]> = {
  tanaman: [[-3.4, 1.3, -6.9], [-5.2, 0.5, -4.1]],
  lampion: [[-1.6, 1.9, -8.6], [-3.4, 2.7, -4.3]],
  akuarium: [[-2.5, 1.35, -2], [-4.8, 0.75, -1.35]],
  maneki: [[3.2, 1.45, -3.7], [3.85, 1.1, -1.55]],
  piala: [[1.5, 1.6, 1.8], [2.04, 1.1, 3.6]],
}

/** Atap ruko beton, yang ikut berubah papan nama dan lis di depannya. */
const SUDUT_RUKO: [V3, V3] = [[-1.6, 1.9, -10.2], [0.1, 3.3, -4]]

const DIAM = { x: 0, z: 0, aksi: false }

/** Seberapa jauh kamera boleh mundur sebelum masuk ke dalam bangunan (0..1). */
function ruangKamera(ax: number, az: number, bx: number, bz: number) {
  let t = 1
  for (const k of penghalang(dunia.sim.lokasi)) {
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
  const diHias = useRef(false)
  const titikHias = useRef(new Vector3())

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
    majukanCeloteh(dt)

    mataKamera.copy(camera.position)
    if (camera instanceof PerspectiveCamera) {
      const { buku, slotHias, sorot } = useGame.getState()
      if (buku === 'hias') {
        const { pos, arah: hadap } = sim.pemain
        const [dari, ke] = slotHias === 'baju' ? ([[pos.x + Math.sin(hadap - 0.35) * 2.9, 1.5, pos.z + Math.cos(hadap - 0.35) * 2.9], [pos.x, 0.95, pos.z]] as [V3, V3]) : slotHias === 'atap' && sim.stat.ruko ? SUDUT_RUKO : ((slotHias === 'pajangan' && sorot && SUDUT_PAJANGAN[sorot]) || SUDUT_HIAS[slotHias])
        const lama = diHias.current ? 5 : 1e6
        diHias.current = true
        dariMenu.current = true
        camera.position.set(...(dari.map((v, i) => MathUtils.damp(camera.position.getComponent(i), v, lama, dt)) as V3))
        titikHias.current.set(...(ke.map((v, i) => MathUtils.damp(titikHias.current.getComponent(i), v, lama, dt)) as V3))
        camera.lookAt(titikHias.current)
        // Panel pilihannya menutupi separuh kanan, jadi yang dilihat digeser ke tengah bagian kiri.
        camera.setViewOffset(size.width, size.height, size.width * 0.25, 0, size.width, size.height)
        camera.updateMatrixWorld()
        return
      }
      if (diHias.current) {
        diHias.current = false
        camera.clearViewOffset()
      }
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
