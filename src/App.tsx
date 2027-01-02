import '@fontsource/titan-one'
import '@fontsource-variable/baloo-2'
import { lazy, Suspense, useEffect } from 'react'
import { pasangSuara } from './audio/suara'
import { useApp } from './store/app'
import { useGame } from './store/game'
import { Hud } from './ui/Hud'
import { Kendali } from './ui/Kendali'
import { LayarCara } from './ui/LayarCara'
import { LayarCerita } from './ui/LayarCerita'
import { LayarHias } from './ui/LayarHias'
import { LayarKoleksi } from './ui/LayarKoleksi'
import { LayarLoading } from './ui/LayarLoading'
import { LayarMenu } from './ui/LayarMenu'
import { LayarRekap } from './ui/LayarRekap'
import { LayarSetelan } from './ui/LayarSetelan'
import { LayarTamat } from './ui/LayarTamat'
import { LayarToko } from './ui/LayarToko'
import { pasangGetar } from './ui/getar'
import { pasangPanggung, pasangPembalik } from './ui/panggung'
import { useSetelan } from './store/setelan'

const muatDunia = () => import('./three/Dunia')
const Dunia = lazy(() => muatDunia().then((m) => ({ default: m.Dunia })))

let mulai: Promise<void> | undefined

/** Siapkan font (dipakai spanduk) dan semua tekstur, sekali saja. */
function siapkan() {
  return (mulai ??= (async () => {
    const { setProgress, setTeksturSiap } = useApp.getState()
    const [{ preloadTextures }] = await Promise.all([import('./three/textures'), muatDunia(), document.fonts.load('40px "Titan One"').catch(() => [])])
    await preloadTextures(setProgress)
    setTeksturSiap()
  })())
}

export function App() {
  const teksturSiap = useApp((s) => s.teksturSiap)
  const siap = useApp((s) => s.siap)
  const layar = useGame((s) => s.layar)
  const tokoTerbuka = useGame((s) => s.tokoTerbuka)
  const setelan = useSetelan((s) => s.terbuka)
  const cara = useGame((s) => s.cara !== 'tutup')
  const buku = useGame((s) => s.buku)
  const cerita = useGame((s) => s.cerita)
  useEffect(() => void siapkan(), [])
  useEffect(pasangSuara, [])
  useEffect(pasangGetar, [])
  useEffect(pasangPembalik, [])
  const balik = useSetelan((s) => s.balik)
  return (
    <main ref={pasangPanggung} data-balik={balik || undefined} className="panggung overflow-hidden bg-malam text-krem select-none">
      {teksturSiap && (
        <Suspense fallback={null}>
          <Dunia />
        </Suspense>
      )}
      {siap && layar === 'menu' && !setelan && !cara && !buku && <LayarMenu />}
      {siap && layar === 'main' && (
        <>
          <Kendali />
          <Hud />
        </>
      )}
      {siap && layar === 'rekap' && <LayarRekap />}
      {siap && layar === 'tamat' && <LayarTamat />}
      {siap && cerita && <LayarCerita key={`${cerita.id} ${cerita.bab}`} cerita={cerita} />}
      {siap && (layar === 'toko' || tokoTerbuka) && !buku && <LayarToko />}
      {siap && buku === 'hias' && <LayarHias />}
      {siap && (buku === 'pencapaian' || buku === 'album') && (
        // Selama ceritanya dibaca lagi cuma disembunyikan, supaya baliknya ke tempat yang sama di album.
        <div className={cerita ? 'invisible contents' : 'contents'}>
          <LayarKoleksi buku={buku} />
        </div>
      )}
      {siap && setelan && <LayarSetelan />}
      {siap && cara && <LayarCara />}
      <LayarLoading />
    </main>
  )
}
