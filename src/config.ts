/** Semua angka yang gampang diutak-atik kumpul di sini. Jarak dalam meter, waktu dalam detik. */

export type MenuId = 'nasiGoreng' | 'mieGoreng' | 'esTeh' | 'kopi' | 'gorengan' | 'bakso' | 'esJeruk'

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
  /** Sudah ada sejak hari pertama. Yang lain dibuka lewat upgrade. */
  awal?: boolean
}

export const MENU: MenuItem[] = [
  { id: 'nasiGoreng', nama: 'Nasi Goreng', harga: 15000, cara: 'masak', durasi: 5, awal: true },
  { id: 'mieGoreng', nama: 'Mie Goreng', harga: 13000, cara: 'masak', durasi: 4, awal: true },
  { id: 'gorengan', nama: 'Gorengan', harga: 5000, cara: 'racik', durasi: 0.4, awal: true },
  { id: 'esTeh', nama: 'Es Teh', harga: 4000, cara: 'racik', durasi: 0.8, awal: true },
  { id: 'kopi', nama: 'Kopi', harga: 6000, cara: 'racik', durasi: 1, awal: true },
  { id: 'bakso', nama: 'Bakso', harga: 17000, cara: 'masak', durasi: 4.5 },
  { id: 'esJeruk', nama: 'Es Jeruk', harga: 7000, cara: 'racik', durasi: 0.8 },
]

export const PEMAIN = {
  kecepatan: 3.1,
  /** Jari-jari badan untuk tabrakan. */
  badan: 0.24,
  /** Sejauh apa tangan sampai. Stasiun dapur dibuat sempit supaya tidak saling tumpang tindih. */
  jangkauan: 1.25,
  jangkauanStasiun: 0.67,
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
  maksAntre: 4,
  /** Jeda pembeli baru saat bintang 1 dan saat bintang 5, sebelum dikali keramaian. */
  jedaDatang: { bintang1: 25, bintang5: 12 },
  /** Kalau menunya sudah ditambah, satu orang bisa pesan sampai 3 macam. */
  itemMaks: 2,
  /** Tip hanya kalau sisa kesabaran di atas batas ini. */
  batasTip: 0.5,
  persenTip: 0.3,
}

export const BINTANG = { awal: 3, min: 1, maks: 5, puas: 0.07, lama: 0.02, kabur: -0.3 }

export const MEJA_AWAL = 2

/** Satu hari buka. Paling ramai di tengah hari, lalu warung tutup dan muncul rekap. */
export const HARI = {
  durasi: 150,
  jamBuka: 17,
  jamTutup: 23,
  /** Pengali keramaian di jam sepi dan jam puncak. */
  sepi: 0.7,
  puncak: 1.7,
}

export const KARYAWAN = {
  kecepatan: 1.75,
  /** Tambahan kecepatan di tingkat gesit. */
  gesit: 1.4,
  muat: 2,
  terimaPesanan: 2,
}

export type UpgradeId = 'promosi' | 'pelayan' | 'kasir' | 'koki' | 'meja' | 'kompor' | 'nampan' | 'sepatu' | 'nyaman' | 'toples' | 'bakso' | 'esJeruk'

export interface Upgrade {
  id: UpgradeId
  kelompok: 'Keramaian' | 'Karyawan' | 'Tempat dan dapur' | 'Menu baru' | 'Pelayanan'
  nama: string
  /** Satu entri per tingkat: keterangan dan harganya. */
  tingkat: { teks: string; harga: number }[]
}

export const UPGRADE: Upgrade[] = [
  {
    id: 'promosi',
    kelompok: 'Keramaian',
    nama: 'Promosi',
    tingkat: [
      { teks: 'Bagi brosur, pembeli 30% lebih ramai', harga: 80_000 },
      { teks: 'Posting di medsos, 70% lebih ramai', harga: 180_000 },
      { teks: 'Daftar ojek online, 2 kali lebih ramai', harga: 350_000 },
      { teks: 'Undang food vlogger, 2,6 kali lebih ramai', harga: 600_000 },
      { teks: 'Warung viral, 3,3 kali lebih ramai', harga: 1_000_000 },
    ],
  },
  {
    id: 'pelayan',
    kelompok: 'Karyawan',
    nama: 'Pelayan',
    tingkat: [
      { teks: 'Antar makanan dan bereskan meja', harga: 150_000 },
      { teks: 'Pelayan jadi lebih gesit', harga: 220_000 },
      { teks: 'Tambah satu pelayan lagi', harga: 450_000 },
    ],
  },
  {
    id: 'kasir',
    kelompok: 'Karyawan',
    nama: 'Kasir',
    tingkat: [
      { teks: 'Terima pesanan dan uang otomatis', harga: 250_000 },
      { teks: 'Kasir dua kali lebih cepat', harga: 300_000 },
    ],
  },
  {
    id: 'koki',
    kelompok: 'Karyawan',
    nama: 'Koki',
    tingkat: [
      { teks: 'Masak pesanan yang masuk', harga: 350_000 },
      { teks: 'Koki jadi lebih gesit', harga: 400_000 },
    ],
  },
  {
    id: 'meja',
    kelompok: 'Tempat dan dapur',
    nama: 'Meja makan',
    tingkat: [
      { teks: 'Tambah meja ke-3', harga: 120_000 },
      { teks: 'Tambah meja ke-4', harga: 200_000 },
      { teks: 'Buka area samping, meja ke-5', harga: 350_000 },
      { teks: 'Buka area samping, meja ke-6', harga: 500_000 },
    ],
  },
  {
    id: 'kompor',
    kelompok: 'Tempat dan dapur',
    nama: 'Kompor',
    tingkat: [
      { teks: 'Masak 25% lebih cepat', harga: 180_000 },
      { teks: 'Masak 45% lebih cepat', harga: 350_000 },
    ],
  },
  { id: 'bakso', kelompok: 'Menu baru', nama: 'Bakso', tingkat: [{ teks: 'Jual bakso kuah Rp17.000', harga: 220_000 }] },
  { id: 'esJeruk', kelompok: 'Menu baru', nama: 'Es Jeruk', tingkat: [{ teks: 'Jual es jeruk Rp7.000', harga: 100_000 }] },
  {
    id: 'nampan',
    kelompok: 'Pelayanan',
    nama: 'Nampan besar',
    tingkat: [
      { teks: 'Muat 4 makanan', harga: 100_000 },
      { teks: 'Muat 5 makanan', harga: 200_000 },
    ],
  },
  {
    id: 'sepatu',
    kelompok: 'Pelayanan',
    nama: 'Sandal baru',
    tingkat: [
      { teks: 'Kamu jalan 12% lebih cepat', harga: 90_000 },
      { teks: 'Kamu jalan 25% lebih cepat', harga: 180_000 },
    ],
  },
  {
    id: 'nyaman',
    kelompok: 'Pelayanan',
    nama: 'Kipas angin',
    tingkat: [
      { teks: 'Pembeli 20% lebih sabar', harga: 130_000 },
      { teks: 'Pembeli 45% lebih sabar', harga: 260_000 },
    ],
  },
  {
    id: 'toples',
    kelompok: 'Pelayanan',
    nama: 'Toples tip',
    tingkat: [
      { teks: 'Tip 50% lebih besar', harga: 140_000 },
      { teks: 'Tip dua kali lipat', harga: 280_000 },
    ],
  },
]

/** Seed utama. Ganti angkanya, isi warung dan wajah pembeli ikut berubah. */
export const SEED = 2407

/** Kamera orang ketiga di belakang karakter. */
export const KAMERA = {
  jarak: 4.9,
  fov: 50,
  tinggiLihat: 1.2,
  tunduk: { awal: 0.37, min: 0.12, maks: 0.44 },
  sensitif: 0.0052,
  /** Kamera pelan-pelan ikut ke belakang karakter. */
  ikut: 1.15,
} as const

export type TingkatGrafis = 'rendah' | 'sedang' | 'tinggi'

export interface Preset {
  pixelRatio: number
  shadowMap: number
  /** Bayangan digambar ulang tiap sekian frame. */
  bayanganTiap: number
  /** Jumlah sampel anti-aliasing. */
  msaa: number
  /** Lebar tekstur pantulan lantai, dan diperbarui tiap sekian frame. */
  pantulan: { lebar: number; tiap: number } | null
  bloom: { level: number; kuat: number }
  /** Kerucut cahaya di bawah lampu. */
  kerucut: boolean
  debu: number
  /** Gumpalan asap per tungku. */
  asap: number
}

export const GRAFIS = {
  /** Dari paling ringan ke paling berat. */
  tingkat: {
    rendah: { pixelRatio: 1, shadowMap: 1024, bayanganTiap: 3, msaa: 0, pantulan: null, bloom: { level: 4, kuat: 0.55 }, kerucut: false, debu: 0, asap: 5 },
    sedang: { pixelRatio: 1.5, shadowMap: 2048, bayanganTiap: 2, msaa: 2, pantulan: { lebar: 512, tiap: 2 }, bloom: { level: 6, kuat: 0.75 }, kerucut: true, debu: 60, asap: 8 },
    tinggi: { pixelRatio: 2, shadowMap: 2048, bayanganTiap: 1, msaa: 4, pantulan: { lebar: 1024, tiap: 1 }, bloom: { level: 7, kuat: 0.8 }, kerucut: true, debu: 140, asap: 12 },
  } satisfies Record<TingkatGrafis, Preset>,
  /** Mode otomatis turun satu tingkat kalau FPS di bawah batas selama `lama` detik. */
  otomatis: { batasFps: 38, lama: 4, pemanasan: 5 },
  ukuranTekstur: 512,
  /** Resolusi environment map yang dipotret dari scene. */
  envMap: 256,
  exposure: 1.08,
  /** Permukaan biasa dibatasi sampai sini, jadi hanya lampu, neon, dan api yang lebih terang dan ikut glow. */
  batasTerang: 1.5,
} as const
