import { Canvas } from '@react-three/fiber'
import { ACESFilmicToneMapping, PCFShadowMap } from 'three'
import * as bunyi from '../audio/bunyi'
import { GRAFIS, SUASANA } from '../config'
import { useApp } from '../store/app'
import { useSetelan } from '../store/setelan'
import { dunia, useGame } from '../store/game'
import { kamera } from '../game/masukan'
import { langkah } from '../game/sim'
import { Asap } from './efek/Asap'
import { Debu, KerucutCahaya } from './efek/CahayaUdara'
import { Efek } from './efek/Efek'
import { Cuaca, Hujan } from './efek/Hujan'
import { Pantulan, TanpaPantulan } from './efek/Pantulan'
import { Cahaya } from './scene/Cahaya'
import { Dapur } from './scene/Dapur'
import { MakananTerbang, Partikel } from './scene/Gerak'
import { FotoAlbum } from './scene/FotoAlbum'
import { Jalan } from './scene/Jalan'
import { Kualitas } from './scene/Kualitas'
import { Laju } from './scene/Laju'
import { Mesin } from './scene/Mesin'
import { Pemain, SemuaKaryawan, SemuaPelanggan } from './scene/Orang'
import { Penunjuk } from './scene/Penunjuk'
import { PotretLingkungan } from './scene/PotretLingkungan'
import { SemuaTamu } from './scene/Tamu'
import { LAMPU, LAMPU_RUKO, Warung } from './scene/Warung'
import { studioAlbum } from './potret'

export function Dunia() {
  const siap = useApp((s) => s.setSiap)
  const tingkat = useSetelan((s) => s.grafis)
  // Di balik layar rekap, toko, dan setting gambarnya diam, jadi HP tidak usah kerja terus.
  const sudahSiap = useApp((s) => s.siap)
  const jeda = useSetelan((s) => s.terbuka)
  const diam = useGame((s) => s.buku !== 'hias' && ((s.layar !== 'main' && s.layar !== 'menu') || s.tokoTerbuka || s.cara !== 'tutup' || s.buku !== null)) || jeda
  const diMenu = useGame((s) => s.layar === 'menu')
  const buku = useGame((s) => s.buku)
  const tamat = useGame((s) => s.layar === 'tamat')
  const cerita = useGame((s) => s.cerita?.id)
  const hujan = useGame((s) => SUASANA[s.suasana].hujan)
  const lokasi = useGame((s) => s.lokasi)
  const ruko = useGame((s) => s.ruko)
  const lampu = ruko ? LAMPU_RUKO : LAMPU
  const g = GRAFIS.tingkat[tingkat]
  return (
    <Canvas
      shadows={{ type: PCFShadowMap }}
      frameloop={sudahSiap && diam ? 'demand' : 'never'}
      dpr={[1, g.pixelRatio]}
      // Ukuran asli elemen, karena panggungnya bisa sedang diputar 90 derajat.
      resize={{ offsetSize: true }}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping, toneMappingExposure: GRAFIS.exposure }}
      onCreated={(s) => {
        // Buat ngukur dan ngetes dari luar. Tidak ikut di hasil build biasa.
        if (import.meta.env.DEV || import.meta.env.MODE === 'uji') Object.assign(window, { __r3f: s, __dunia: dunia, __game: useGame, __setelan: useSetelan, __kamera: kamera, __langkah: langkah, __bunyi: bunyi, __studio: studioAlbum })
      }}
    >
      <color attach="background" args={['#0a1230']} />
      <fogExp2 attach="fog" args={['#121c42', 0.032]} />
      <Laju jalan={!(sudahSiap && diam)} />
      <Kualitas />
      <Mesin />
      <Cuaca />
      <Cahaya />
      <Jalan />
      <Warung />
      <TanpaPantulan>
        <Dapur />
        <Asap gumpal={g.asap} />
        {g.kerucut && <KerucutCahaya key={lampu.length} lampu={lampu} />}
        {g.debu > 0 && <Debu key={lampu.length} jumlah={g.debu} lampu={lampu} />}
        {!diMenu && buku !== 'hias' && <Penunjuk />}
        <MakananTerbang />
        <Partikel />
        {hujan && <Hujan jumlah={g.hujan} />}
      </TanpaPantulan>
      <Pemain />
      <SemuaKaryawan />
      <SemuaPelanggan />
      <SemuaTamu />
      {/* Cahaya sekitarnya beda di tiap lokasi, jadi dipotret ulang. */}
      <PotretLingkungan key={`${lokasi} ${ruko}`} onSelesai={siap} />
      {(buku === 'album' || tamat) && <FotoAlbum />}
      {cerita && <FotoAlbum key={cerita} hanya={cerita} />}
      {/* Paling akhir, setelah semua benda bergerak. */}
      {g.pantulan && <Pantulan {...g.pantulan} />}
      <Efek msaa={g.msaa} bloom={g.bloom} />
    </Canvas>
  )
}
