import type { SlotHias } from '../config'
import { infoHiasan } from '../game/koleksi'
import { useGame } from '../store/game'

/** Hiasan yang terpasang di satu jenis. Yang sedang dicoba di layar hias didahulukan. */
export const useHias = (slot: SlotHias) =>
  useGame((s) => {
    const coba = s.coba ? infoHiasan(s.coba) : undefined
    return coba?.slot === slot ? coba.id : s.simpanan.hias.pakai[slot]
  })

export const usePajangan = (id: string) => useGame((s) => s.coba === id || s.simpanan.hias.pajangan.includes(id))

export const warnaHias = (id: string) => infoHiasan(id)!.warna
