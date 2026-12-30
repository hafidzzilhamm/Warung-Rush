import { KARYAWAN, MEJA_AWAL, MENU, PEMAIN, UPGRADE, type MenuId, type UpgradeId } from '../config'

export type Tingkat = Partial<Record<UpgradeId, number>>

/** Kemampuan warung hari ini, hasil hitungan dari semua upgrade yang sudah dibeli. */
export interface Stat {
  /** Pengali jumlah pembeli dari promosi. */
  ramai: number
  menu: MenuId[]
  jumlahMeja: number
  muatNampan: number
  kecepatan: number
  faktorMasak: number
  faktorSabar: number
  faktorTip: number
  pelayan: number
  lajuPelayan: number
  kasir: boolean
  lamaKasir: number
  koki: boolean
  lajuKoki: number
  /** Tingkat langganan ojek online. 0 = belum daftar. */
  ojek: number
  ruko: boolean
  faktorHarga: number
}

export function hitungStat(t: Tingkat): Stat {
  const l = (id: UpgradeId) => t[id] ?? 0
  return {
    ramai: [1, 1.3, 1.7, 2, 2.6, 3.3][l('promosi')]!,
    menu: MENU.filter((m) => m.awal || l(m.id as UpgradeId) > 0).map((m) => m.id),
    jumlahMeja: MEJA_AWAL + l('meja'),
    muatNampan: PEMAIN.muatNampan + l('nampan'),
    kecepatan: PEMAIN.kecepatan * [1, 1.12, 1.25][l('sepatu')]!,
    faktorMasak: [1, 0.75, 0.55][l('kompor')]!,
    faktorSabar: [1, 1.2, 1.45][l('nyaman')]! * (l('ruko') ? 1.15 : 1),
    faktorTip: [1, 1.5, 2][l('toples')]!,
    pelayan: [0, 1, 1, 2][l('pelayan')]!,
    lajuPelayan: KARYAWAN.kecepatan * (l('pelayan') >= 2 ? KARYAWAN.gesit : 1),
    kasir: l('kasir') > 0,
    lamaKasir: KARYAWAN.terimaPesanan / (l('kasir') >= 2 ? 2 : 1),
    koki: l('koki') > 0,
    lajuKoki: KARYAWAN.kecepatan * (l('koki') >= 2 ? KARYAWAN.gesit : 1),
    ojek: l('ojek'),
    ruko: l('ruko') > 0,
    faktorHarga: l('ruko') ? 1.2 : 1,
  }
}

/** Tingkat berikutnya yang bisa dibeli, atau null kalau sudah mentok. */
export function berikutnya(id: UpgradeId, t: Tingkat) {
  return UPGRADE.find((u) => u.id === id)!.tingkat[t[id] ?? 0] ?? null
}
