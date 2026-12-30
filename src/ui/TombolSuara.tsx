import { useSetelan } from '../store/setelan'

export function TombolSuara() {
  const suara = useSetelan((s) => s.suara)
  const ubah = useSetelan((s) => s.ubah)
  return (
    <button type="button" onClick={() => ubah({ suara: !suara })} aria-label={suara ? 'Matikan suara' : 'Nyalakan suara'} className="grid size-11 shrink-0 place-items-center rounded-full bg-malam/75 active:bg-malam">
      <svg viewBox="0 0 24 24" className={`size-6 ${suara ? '' : 'text-krem/60'}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5z" fill="currentColor" />
        {suara ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6m2.6-8.6a7.9 7.9 0 0 1 0 11.2" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
      </svg>
    </button>
  )
}
