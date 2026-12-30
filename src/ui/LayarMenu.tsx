import { LOKASI, SUASANA } from '../config'
import { suasanaHari } from '../game/hari'
import { bukaCara, bukaSetelan, mulaiMain, useGame } from '../store/game'
import { bukaLayarPenuh } from './panggung'
import { rupiah } from './rupiah'
import { TombolSuara } from './TombolSuara'

/** Layar judul. Di belakangnya warung jalan sendiri. */
export function LayarMenu() {
  const { hari, uang, bintang, lokasi } = useGame((s) => s.simpanan)
  const lanjut = hari > 1
  return (
    <section className="absolute inset-0 z-10 flex flex-col justify-between bg-linear-to-r from-malam/92 via-malam/45 via-45% to-transparent to-70% pt-[max(20px,var(--aman-atas))] pr-[max(20px,var(--aman-kanan))] pb-[max(22px,var(--aman-bawah))] pl-[max(32px,var(--aman-kiri))]" aria-label="Menu utama">
      <div className="flex items-start justify-between">
        <h1 className="font-judul text-[clamp(3.4rem,17cqh,7rem)] leading-[0.88] text-kuning [paint-order:stroke] [-webkit-text-stroke:10px_#0b1230]">
          Warung
          <br />
          <span className="text-jingga">Rush</span>
        </h1>
        <TombolSuara />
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
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={bukaCara} className="h-12 rounded-xl bg-krem/16 text-lg font-bold active:bg-krem/30">
            Cara main
          </button>
          <button type="button" onClick={() => bukaSetelan(true)} className="h-12 rounded-xl bg-krem/16 text-lg font-bold active:bg-krem/30">
            Setting
          </button>
        </div>
      </div>
    </section>
  )
}
