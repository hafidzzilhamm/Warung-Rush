import type { ReactNode } from 'react'

/** Kerangka layar penuh di antara dua hari: isi bisa digulir, tombol utamanya selalu kelihatan. */
export function Lembar({ judul, kepala, children, tombol, onTombol }: { judul: string; kepala?: ReactNode; children: ReactNode; tombol: string; onTombol(): void }) {
  return (
    <section className="absolute inset-0 flex flex-col bg-malam/88" aria-label={judul}>
      <header className="mx-auto w-full max-w-xl shrink-0 px-4 pt-[max(16px,env(safe-area-inset-top))] pb-3">
        <h1 className="font-judul text-3xl leading-9 text-kuning">{judul}</h1>
        {kepala}
      </header>
      <div className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-xl px-4 pb-6">{children}</div>
      </div>
      <footer className="mx-auto w-full max-w-xl shrink-0 px-4 pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">
        <button type="button" onClick={onTombol} className="font-judul h-15 w-full rounded-2xl bg-jingga text-xl text-malam shadow-[0_5px_0_#9c3c06] transition-[box-shadow,translate] active:translate-y-1 active:shadow-none">
          {tombol}
        </button>
      </footer>
    </section>
  )
}
