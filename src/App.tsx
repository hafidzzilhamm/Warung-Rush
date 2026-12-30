import '@fontsource/titan-one'
import '@fontsource-variable/baloo-2'
import { lazy, Suspense, useEffect } from 'react'
import { useApp } from './store/app'
import { useGame } from './store/game'
import { Hud } from './ui/Hud'
import { Kendali } from './ui/Kendali'
import { LayarLoading } from './ui/LayarLoading'
import { LayarRekap } from './ui/LayarRekap'
import { LayarSetelan } from './ui/LayarSetelan'
import { LayarToko } from './ui/LayarToko'
import { pasangPanggung } from './ui/panggung'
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
  useEffect(() => void siapkan(), [])
  return (
    <main ref={pasangPanggung} className="panggung overflow-hidden bg-malam text-krem select-none">
      {teksturSiap && (
        <Suspense fallback={null}>
          <Dunia />
        </Suspense>
      )}
      {siap && layar === 'main' && (
        <>
          <Kendali />
          <Hud />
        </>
      )}
      {siap && layar === 'rekap' && <LayarRekap />}
      {siap && (layar === 'toko' || tokoTerbuka) && <LayarToko />}
      {siap && setelan && <LayarSetelan />}
      <LayarLoading />
    </main>
  )
}
