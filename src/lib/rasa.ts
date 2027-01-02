/** Lama makanan melayang dari dapur ke nampan atau dari nampan ke meja, dalam detik. */
export const LAMA_TERBANG = 0.36

/** Ayunan yang mengecil: gepeng dulu, memanjang, lalu diam. Tepat nol sebelum mulai dan sesudah selesai (u 0..1). */
export const pegas = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI * 3) * (1 - u) ** 2)

/** Skala [mendatar, tegak] benda yang baru mendarat. Volumenya kira-kira tetap. */
export function gepeng(u: number, kuat: number): [number, number] {
  const p = pegas(u) * kuat
  return [1 + p * 0.55, 1 - p]
}

const JEDA_BERUNTUN = 6
const PUNCAK_BERUNTUN = 5

/** Menghitung sajian yang berdekatan. Hasilnya tingkat nada 0..5, balik ke 0 kalau kelamaan. */
export function buatBeruntun() {
  let lalu = -Infinity
  let tingkat = 0
  return (t: number) => {
    tingkat = t - lalu > JEDA_BERUNTUN || t < lalu ? 0 : Math.min(PUNCAK_BERUNTUN, tingkat + 1)
    lalu = t
    return tingkat
  }
}

/** Lama koin terbang ke kotak uang, dalam milidetik. */
export const LAMA_KOIN = 560
const LAMA_HITUNG = 380

/**
 * Angka di kotak uang. Uang masuk baru dihitung naik waktu koinnya sampai, uang keluar langsung kelihatan.
 * Tiap pembayaran punya waktunya sendiri, jadi yang datang berdekatan tidak saling menunda.
 */
export function buatHitungUang() {
  let uang: number | null = null
  let masuk: { jumlah: number; mulai: number }[] = []
  return {
    langsung(v: number) {
      uang = v
      masuk = []
    },
    ubah(v: number, kini: number) {
      if (uang !== null && v > uang) masuk.push({ jumlah: v - uang, mulai: kini + LAMA_KOIN - 60 })
      uang = v
    },
    pada(kini: number) {
      masuk = masuk.filter((m) => kini < m.mulai + LAMA_HITUNG)
      const kurang = masuk.reduce((n, m) => n + m.jumlah * (1 - Math.max(0, (kini - m.mulai) / LAMA_HITUNG)) ** 3, 0)
      return { tampil: masuk.length ? Math.max(0, Math.round(((uang ?? 0) - kurang) / 100) * 100) : (uang ?? 0), selesai: !masuk.length }
    },
  }
}
