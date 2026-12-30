import '@fontsource/titan-one'
import '@fontsource-variable/baloo-2'
import { lazy, Suspense, useEffect } from 'react'
import { useApp } from './store/app'
import { LayarLoading } from './ui/LayarLoading'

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
  const ganti = useApp((s) => s.gantiPembeli)
  useEffect(() => void siapkan(), [])
  return (
    <main className="relative h-full w-full overflow-hidden bg-malam text-krem select-none">
      {teksturSiap && (
        <Suspense fallback={null}>
          <Dunia />
        </Suspense>
      )}
      {siap && (
        // Sementara, khusus tahap 1: buat ngecek variasi pembeli.
        <button type="button" onClick={ganti} className="font-judul absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 min-h-14 -translate-x-1/2 rounded-2xl bg-jingga px-7 text-lg text-malam shadow-[0_4px_0_#9c3c06] active:translate-y-1 active:shadow-none">
          Ganti pembeli
        </button>
      )}
      <LayarLoading />
    </main>
  )
}
