/** Semua angka yang gampang diutak-atik kumpul di sini. Jarak dalam meter, waktu dalam detik. */

export type MenuId = 'nasiGoreng' | 'mieGoreng' | 'esTeh' | 'kopi' | 'gorengan'

export interface MenuItem {
  id: MenuId
  nama: string
  /** Harga jual dalam rupiah. */
  harga: number
  /**
   * masak: taruh di wajan, matang sendiri, lalu diambil.
   * racik: berdiri di tempat sebentar, langsung masuk nampan.
   */
  cara: 'masak' | 'racik'
  durasi: number
}

export const MENU: MenuItem[] = [
  { id: 'nasiGoreng', nama: 'Nasi Goreng', harga: 15000, cara: 'masak', durasi: 5 },
  { id: 'mieGoreng', nama: 'Mie Goreng', harga: 13000, cara: 'masak', durasi: 4 },
  { id: 'gorengan', nama: 'Gorengan', harga: 5000, cara: 'racik', durasi: 0.4 },
  { id: 'esTeh', nama: 'Es Teh', harga: 4000, cara: 'racik', durasi: 0.8 },
  { id: 'kopi', nama: 'Kopi', harga: 6000, cara: 'racik', durasi: 1 },
]

export const PEMAIN = {
  kecepatan: 3.1,
  /** Jari-jari badan untuk tabrakan. */
  badan: 0.24,
  /** Sejauh apa tangan sampai. Stasiun dapur dibuat sempit supaya tidak saling tumpang tindih. */
  jangkauan: 1.25,
  jangkauanStasiun: 0.84,
  muatNampan: 3,
}

export const DURASI = {
  terimaPesanan: 0.9,
  taruhWajan: 0.3,
  ambilMasakan: 0.25,
  antar: 0.35,
  bereskan: 0.9,
  makan: 9,
}

export const PELANGGAN = {
  kecepatan: 1.55,
  /** Kesabaran waktu antre dan waktu nunggu makanan. */
  sabarAntre: 70,
  sabarMakanan: 90,
  maksAntre: 3,
  /** Jeda pembeli baru saat bintang 1 dan saat bintang 5. */
  jedaDatang: { bintang1: 25, bintang5: 11 },
  itemMaks: 2,
  /** Tip hanya kalau sisa kesabaran di atas batas ini. */
  batasTip: 0.5,
  persenTip: 0.3,
}

export const BINTANG = { awal: 3, min: 1, maks: 5, puas: 0.07, lama: 0.02, kabur: -0.3 }

/** Jumlah meja yang dibuka di awal. Sisanya nanti dibeli. */
export const MEJA_AWAL = 2

/** Seed utama. Ganti angkanya, isi warung dan wajah pembeli ikut berubah. */
export const SEED = 2407

/** Kamera orang ketiga di belakang karakter. */
export const KAMERA = {
  jarak: { tegak: 5.3, lebar: 4.9 },
  fov: { tegak: 62, lebar: 50 },
  tinggiLihat: 1.2,
  tunduk: { awal: 0.37, min: 0.12, maks: 0.46 },
  sensitif: 0.0052,
  /** Kamera pelan-pelan ikut ke belakang karakter. */
  ikut: 1.15,
} as const

export const GRAFIS = {
  pixelRatioMaks: 1.5,
  ukuranTekstur: 512,
  shadowMap: 2048,
  /** Resolusi environment map yang dipotret dari scene. */
  envMap: 256,
  exposure: 1.08,
} as const
