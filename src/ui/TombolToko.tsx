import { UPGRADE } from '../config'
import { berikutnya } from '../game/upgrade'
import { bukaTokoHariIni, useGame } from '../store/game'

/** Buka toko di tengah hari. Titik oranye muncul kalau uangnya sudah cukup buat beli sesuatu. */
export function TombolToko() {
  const cukup = useGame((s) => UPGRADE.some((u) => s.uang >= (berikutnya(u.id, s.upgrade)?.harga ?? Infinity)))
  return (
    <button type="button" onClick={() => bukaTokoHariIni(true)} aria-label={cukup ? 'Toko, ada upgrade yang bisa dibeli' : 'Toko'} className="relative flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-malam/75 px-2.5 text-lg @3xl:pr-3.5 @3xl:pl-3 font-bold active:bg-malam">
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M5.5 8.5h13l1 11.5h-15zM8.5 11V7a3.5 3.5 0 0 1 7 0v4" />
      </svg>
      <span className="hidden @3xl:inline">Toko</span>
      {cukup && <span className="absolute -top-0.5 right-0.5 size-3.5 rounded-full border-2 border-malam bg-jingga" />}
    </button>
  )
}
