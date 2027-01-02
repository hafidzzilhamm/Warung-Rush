import { dengarKejadian, useGame } from '../store/game'
import { layarSentuh, useSetelan } from '../store/setelan'

/** iPhone belum mendukung, jadi pilihannya juga tidak ditampilkan di sana. */
export const bisaGetar = layarSentuh && typeof navigator.vibrate === 'function'

/** Getaran pendek buat yang dikerjakan pemain sendiri. Pekerjaan karyawan tidak ikut, supaya HP-nya tidak bergetar terus. */
export function pasangGetar() {
  if (!bisaGetar) return
  return dengarKejadian((k) => {
    if (!useSetelan.getState().getar || useGame.getState().layar !== 'main') return
    if (k.jenis === 'aksi') navigator.vibrate(k.aksi === 'kasir' || k.aksi === 'ojek' ? 22 : 11)
    else if (k.jenis === 'target' || k.jenis === 'pencapaian') navigator.vibrate([18, 50, 18, 50, 40])
  })
}
