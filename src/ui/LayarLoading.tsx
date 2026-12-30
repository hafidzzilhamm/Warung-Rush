import { useApp } from '../store/app'

const PESAN = ['Nyalain kompor dulu…', 'Ngelap meja…', 'Ngiris cabai…', 'Masang terpal…', 'Ngaduk nasi goreng…', 'Nyolokin lampu…']

export function LayarLoading() {
  const progress = useApp((s) => s.progress)
  const siap = useApp((s) => s.siap)
  const pesan = PESAN[Math.min(PESAN.length - 1, Math.floor(progress * PESAN.length))]
  return (
    <div className={`absolute inset-0 z-20 flex flex-col items-center justify-center gap-6 bg-malam px-8 transition-opacity duration-700 ${siap ? 'pointer-events-none opacity-0' : ''}`} aria-hidden={siap}>
      <h1 className="font-judul text-center text-5xl leading-none text-kuning sm:text-6xl">
        Warung
        <br />
        Rush
      </h1>
      <div className="h-4 w-56 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label="Menyiapkan warung">
        <div className="h-full origin-left rounded-full bg-jingga transition-transform duration-200" style={{ transform: `scaleX(${progress})` }} />
      </div>
      <p className="text-lg text-krem/80" role="status">
        {pesan}
      </p>
    </div>
  )
}
