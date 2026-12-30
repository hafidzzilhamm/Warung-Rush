import type { ReactNode } from 'react'
import { Gulir } from './Gulir'

/** Kerangka layar penuh: ringkasan dan tombol utama diam di kiri, isinya digulir di kanan. */
export function Lembar({ judul, kepala, children, tombol, onTombol, pojok, kunci }: { judul: string; kepala?: ReactNode; children: ReactNode; tombol: string; onTombol(): void; pojok?: ReactNode; /** Kalau berubah, gulirannya balik ke atas. */ kunci?: string }) {
  return (
    <section className="absolute inset-0 z-12 flex justify-center bg-malam/90 pr-(--aman-kanan) pl-(--aman-kiri)" aria-label={judul}>
      <div className="flex w-full max-w-5xl gap-5 px-4">
        <div className="flex w-[36%] max-w-80 min-w-56 shrink-0 flex-col pt-[max(16px,var(--aman-atas))] pb-[max(20px,var(--aman-bawah))]">
          <div className="flex items-start justify-between gap-2">
            <h1 className="font-judul text-3xl leading-8 text-balance text-kuning">{judul}</h1>
            {pojok}
          </div>
          <Gulir className="mt-2 min-h-0 flex-1">{kepala}</Gulir>
          <button type="button" onClick={onTombol} className="font-judul mt-3 min-h-14 w-full shrink-0 rounded-2xl bg-jingga px-3 text-lg leading-6 text-malam shadow-[0_5px_0_#9c3c06] transition-[box-shadow,translate] active:translate-y-1 active:shadow-none">
            {tombol}
          </button>
        </div>
        <Gulir key={kunci} className="@container min-w-0 flex-1 pt-[max(16px,var(--aman-atas))] pb-[max(20px,var(--aman-bawah))]">{children}</Gulir>
      </div>
    </section>
  )
}
