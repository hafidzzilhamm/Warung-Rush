import { create } from 'zustand'
import { SEED } from '../config'
import { buatPenceloteh, type OcehanTampil } from '../game/celoteh'
import { createRng } from '../lib/rng'
import { dengarKejadian, dunia, permainanJalan, useGame } from './game'
import { useSetelan } from './setelan'

/** Yang sedang diucapkan, buat balon teksnya. */
export const useCeloteh = create<{ daftar: OcehanTampil[] }>(() => ({ daftar: [] }))

const penceloteh = buatPenceloteh(createRng(SEED + 700))
type Pendengar = (o: OcehanTampil) => void
const pendengar = new Set<Pendengar>()

/** Dipanggil sekali tiap ada yang mulai bicara. */
export function dengarCeloteh(fn: Pendengar) {
  pendengar.add(fn)
  return () => void pendengar.delete(fn)
}

function umumkan(o: OcehanTampil | null) {
  if (o) for (const fn of pendengar) fn(o)
  if (useCeloteh.getState().daftar !== penceloteh.daftar) useCeloteh.setState({ daftar: penceloteh.daftar })
}

dengarKejadian((k) => {
  if (useGame.getState().layar === 'main' && useSetelan.getState().celoteh) umumkan(penceloteh.dengar(k, dunia.sim))
})

/** Dipanggil tiap frame. */
export function majukanCeloteh(dt: number) {
  if (useGame.getState().layar !== 'main' || !useSetelan.getState().celoteh) {
    if (penceloteh.daftar.length) {
      penceloteh.diam()
      umumkan(null)
    }
    return
  }
  if (permainanJalan()) umumkan(penceloteh.maju(dt, dunia.sim))
}
