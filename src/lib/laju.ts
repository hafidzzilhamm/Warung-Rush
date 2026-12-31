/**
 * Pengatur jadwal gambar. Hasilnya jadwal berikutnya kalau sekarang waktunya menggambar, atau null kalau belum.
 * Semua dalam milidetik, `t` dari requestAnimationFrame.
 */
export function jadwalGambar(t: number, jadwal: number, batas: number) {
  // Dikasih longgar sedikit karena waktu dari browser goyang.
  if (t < jadwal - 1) return null
  // Yang telat dikejar, jadi rata-ratanya pas walau layarnya 90 atau 144 Hz. Tapi paling banyak satu gambar.
  return Math.max(t, Math.min(t, jadwal) + 1000 / batas)
}
