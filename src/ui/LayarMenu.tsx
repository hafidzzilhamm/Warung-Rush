import { LOKASI, SUASANA } from '../config'
import { suasanaHari } from '../game/hari'
import { bukaBuku, bukaCara, bukaSetelan, mulaiMain, useGame } from '../store/game'
import { layarSentuh, useSetelan } from '../store/setelan'
import { pasangGame, usePasang } from './pasang'
import { bukaLayarPenuh } from './panggung'
import { rupiah } from './rupiah'
import { TombolSuara } from './TombolSuara'

function TombolIkon({ label, gambar, tanda = 0, onKlik }: { label: string; gambar: string; tanda?: number; onKlik(): void }) {
  return (
    <button type="button" onClick={onKlik} aria-label={tanda ? `${label}, ${tanda} baru` : label} className="relative flex h-15 flex-col items-center justify-center rounded-xl bg-krem/16 text-base leading-5 font-bold active:bg-krem/30">
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={gambar} />
      </svg>
      {label}
      {tanda > 0 && <span className="absolute -top-1.5 -right-1 min-w-6 rounded-full bg-[#b52a1c] px-1.5 text-sm leading-6 tabular-nums">{tanda}</span>}
    </button>
  )
}

/** Layar judul. Di belakangnya warung jalan sendiri. */
export function LayarMenu() {
  const { hari, uang, bintang, lokasi, baru: daftarBaru } = useGame((s) => s.simpanan)
  const lanjut = hari > 1
  const baru = daftarBaru.length
  const ajakan = usePasang((p) => p.ajakan)
  return (
    <section className="absolute inset-0 z-10 flex flex-col justify-between bg-linear-to-r from-malam/92 via-malam/45 via-45% to-transparent to-70% pt-[max(20px,var(--aman-atas))] pr-[max(20px,var(--aman-kanan))] pb-[max(22px,var(--aman-bawah))] pl-[max(32px,var(--aman-kiri))]" aria-label="Menu utama">
      <div className="flex items-start justify-between">
        <h1 className="font-judul text-[clamp(3.4rem,17cqh,7rem)] leading-[0.88] text-kuning [paint-order:stroke] [-webkit-text-stroke:10px_#0b1230]">
          Warung
          <br />
          <span className="text-jingga">Rush</span>
        </h1>
        <div className="flex gap-2">
          {ajakan && (
            <button type="button" onClick={() => void pasangGame()} className="h-11 shrink-0 rounded-full bg-malam/75 px-4 text-base font-bold active:bg-malam">
              Pasang di HP
            </button>
          )}
          {layarSentuh && (
            <button type="button" onClick={() => useSetelan.getState().ubah({ balik: !useSetelan.getState().balik })} aria-label="Balik layar" className="grid size-11 shrink-0 place-items-center rounded-full bg-malam/75 active:bg-malam">
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M6 9.5h12v5H6zM4.5 6.5a9.2 9.2 0 0 1 14.6-.6m.4-3v3.4h-3.4M19.5 17.5a9.2 9.2 0 0 1-14.6.6m-.4 3v-3.4h3.4" />
              </svg>
            </button>
          )}
          <TombolSuara />
        </div>
      </div>
      <div className="w-72">
        <p className="mb-3 text-lg leading-6 font-semibold text-balance">{lanjut ? `${LOKASI[lokasi].nama}, bintang ${bintang.toFixed(1)}, uang ${rupiah(uang)}. Hari ini: ${SUASANA[suasanaHari(hari)].nama}.` : 'Bangun warung pinggir jalanmu sampai ramai.'}</p>
        <button
          type="button"
          onClick={() => {
            if (matchMedia('(pointer: coarse)').matches) void bukaLayarPenuh()
            mulaiMain()
          }}
          className="font-judul h-16 w-full rounded-2xl bg-jingga text-2xl text-malam shadow-[0_6px_0_#9c3c06] transition-[box-shadow,translate] active:translate-y-1.5 active:shadow-none"
        >
          {lanjut ? `Lanjut Hari ${hari}` : 'Mulai main'}
        </button>
        <div className="mt-4 grid grid-cols-4 gap-1.5">
          <TombolIkon label="Koleksi" tanda={baru} onKlik={() => bukaBuku('pencapaian')} gambar="M12 3l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.3l-5.3 2.8 1.1-5.8L3.5 9.2l5.9-.8z" />
          <TombolIkon label="Hias" onKlik={() => bukaBuku('hias')} gambar="M4 4h13v5H4zM17 6.5h3v5h-9V14m-1.5 0h3v6h-3z" />
          <TombolIkon label="Cara" onKlik={bukaCara} gambar="M9 9.2a3 3 0 1 1 4.2 2.8c-.8.4-1.2 1-1.2 2m0 3v.1M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />
          <TombolIkon label="Setting" onKlik={() => bukaSetelan(true)} gambar="M4 7h9m4 0h3M4 17h3m4 0h9M15 4.5v5M9 14.5v5" />
        </div>
      </div>
    </section>
  )
}
