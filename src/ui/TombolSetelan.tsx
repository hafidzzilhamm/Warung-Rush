import { bukaSetelan } from '../store/game'

export function TombolSetelan() {
  return (
    <button type="button" onClick={() => bukaSetelan(true)} aria-label="Setting" className="grid size-11 shrink-0 place-items-center rounded-full bg-malam/75 active:bg-malam">
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <circle cx="12" cy="12" r="3.2" />
        <path d="M12 2.8v2.6m0 13.2v2.6M2.8 12h2.6m13.2 0h2.6M5.5 5.5l1.8 1.8m9.4 9.4 1.8 1.8m0-13-1.8 1.8m-9.4 9.4-1.8 1.8" />
        <circle cx="12" cy="12" r="6.6" />
      </svg>
    </button>
  )
}
