import { useEffect, useMemo, useState } from 'react'
import { targetAcara } from '../game/cerita'
import { bobotMenu, buatTarget, suasanaHari } from '../game/hari'
import { infoMenu } from '../game/sim'
import { hitungStat } from '../game/upgrade'
import { useGame, type TampilTarget } from '../store/game'
import { SUASANA, type SuasanaId } from '../config'
import { rupiah } from './rupiah'

export const angkaTarget = (t: { n: number; uang?: boolean }, v = t.n) => (t.uang ? `${Math.round(v / 1000)}rb` : String(v))

function Centang() {
  return (
    <svg viewBox="0 0 24 24" className="size-4.5 shrink-0" aria-label="beres">
      <path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Target hari ini. Terbuka sebentar di awal hari dan waktu ada yang beres, selebihnya cuma tombol kecil. */
export function TargetHud() {
  const target = useGame((s) => s.target)
  const hari = useGame((s) => s.hari)
  const ikon = useGame((s) => s.ikon)
  const [buka, setBuka] = useState(true)
  const beres = target.filter((t) => t.beres).length
  useEffect(() => setBuka(true), [hari, beres])
  useEffect(() => {
    if (!buka) return
    const t = setTimeout(() => setBuka(false), 7000)
    return () => clearTimeout(t)
  }, [buka, beres])
  if (!target.length) return null
  return (
    <button type="button" onClick={() => setBuka(!buka)} aria-expanded={buka} aria-label={`Target hari ini, ${beres} dari ${target.length} beres`} className="pointer-events-auto min-h-11 shrink-0 self-start rounded-xl bg-malam/75 px-2.5 text-left active:bg-malam">
      {buka ? (
        <ul className="w-41 py-1 text-[15px] leading-5 font-semibold">
          {target.map((t: TampilTarget) => (
            <li key={t.teks} className={`flex items-center justify-between gap-2 ${t.beres ? 'text-[#7dffa6]' : ''}`}>
              {t.acara ? (
                <span className="flex min-w-0 items-center gap-1">
                  {ikon[t.menu!] && <img src={ikon[t.menu!]} alt={infoMenu[t.menu!].nama} className="size-5 shrink-0" />}
                  <span className="truncate">{t.teks.split(':')[0]}</span>
                </span>
              ) : (
                <span className="truncate">{t.teks}</span>
              )}
              {t.beres ? (
                <Centang />
              ) : (
                t.n > 1 && (
                  <span className="shrink-0 tabular-nums">
                    {t.uang ? Math.floor(t.kini / 1000) : t.kini}/{angkaTarget(t)}
                  </span>
                )
              )}
            </li>
          ))}
        </ul>
      ) : (
        <span className={`flex items-center gap-1.5 text-base font-bold whitespace-nowrap ${beres === target.length ? 'text-[#7dffa6]' : ''}`}>
          <svg viewBox="0 0 24 24" className="size-5.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="5" />
            <circle cx="12" cy="12" r="1.4" fill="currentColor" />
          </svg>
          {beres}/{target.length}
        </span>
      )}
    </button>
  )
}

export function IkonSuasana({ id, className = 'size-7' }: { id: SuasanaId; className?: string }) {
  const isi: Record<SuasanaId, string> = {
    biasa: 'M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z',
    hujan: 'M7 15a4 4 0 0 1 .4-8 5.500 5.500 0 0 1 10.300 1.500A3.300 3.300 0 0 1 17.500 15zM8 18l-1 3m5-3-1 3m5-3-1 3',
    tanggalTua: 'M4 6h16v14H4zM4 10h16M8 3v4m8-4v4M9 15h6',
    malamMinggu: 'M12 20s-7.500-4.600-7.500-10A4.200 4.200 0 0 1 12 7.500 4.200 4.200 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z',
    nobar: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8l3.800 2.800-1.500 4.400H9.700l-1.500-4.400zM12 8V3.200m3.800 7.600 4.600-1.500m-6.100 5.900 2.800 3.900m-7.400-3.900-2.800 3.900m1.300-8.300L3.600 9.300',
    festival: 'M5 21V4m0 1h14l-4 4 4 4H5',
    lomba: 'M8 4h8v5a4 4 0 0 1-8 0zM8 5.500H4.500a3.500 3.500 0 0 0 3.800 4.500M16 5.500h3.500a3.500 3.500 0 0 1-3.800 4.500M12 13v4m-3.500 3.500h7M10 17h4',
  }
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={isi[id]} />
    </svg>
  )
}

/** Ramalan dan target di layar persiapan, dihitung dari upgrade yang sudah dibeli. */
export function Persiapan() {
  const { hari, bintang, lokasi, upgrade, acara } = useGame((s) => s.simpanan)
  const ikon = useGame((s) => s.ikon)
  const id = suasanaHari(hari)
  const suasana = SUASANA[id]
  const stat = useMemo(() => hitungStat(upgrade, lokasi), [upgrade, lokasi])
  const target = [...buatTarget(hari, stat, bintang, id, lokasi), ...(acara ? [targetAcara(acara)] : [])]
  const laris = stat.menu.filter((m) => bobotMenu(m, id, lokasi) >= 1.5)
  return (
    <section className="mb-5 grid gap-2 @xl:grid-cols-2">
      <div className="rounded-2xl bg-krem p-3 text-malam">
        <h2 className="flex items-center gap-2 text-xl leading-7 font-extrabold">
          <IkonSuasana id={id} className="size-7 text-[#c2520a]" />
          {suasana.nama}
        </h2>
        <p className="mt-1 text-base leading-5">{suasana.ramalan}</p>
        {laris.length > 0 && (
          <div className="mt-2 flex items-center gap-1">
            <span className="mr-1 text-base font-extrabold">Laris:</span>
            {laris.map((m) => ikon[m] && <img key={m} src={ikon[m]} alt={infoMenu[m].nama} className="size-10" />)}
          </div>
        )}
      </div>
      <div className="rounded-2xl bg-krem p-3 text-malam">
        <h2 className="text-xl leading-7 font-extrabold">Target hari ini</h2>
        <ul className="mt-1">
          {target.map((t) => (
            <li key={t.teks} className="flex items-baseline justify-between gap-3 border-malam/15 py-1 text-base leading-5 not-first:border-t">
              <span>
                {t.teks}
                {t.sudah ? ` ${t.sudah} dari ${t.n}` : t.n > 1 && ` ${t.uang ? rupiah(t.n) : `${t.n}x`}`}
              </span>
              <span className="shrink-0 font-extrabold text-[#14693a] tabular-nums">+{rupiah(t.hadiah)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
