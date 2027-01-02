/** Semua angka yang gampang diutak-atik kumpul di sini. Jarak dalam meter, waktu dalam detik. */

export type MenuId = 'nasiGoreng' | 'mieGoreng' | 'esTeh' | 'kopi' | 'gorengan' | 'bakso' | 'esJeruk' | 'wedangJahe' | 'sateAyam' | 'ikanBakar' | 'rotiBakar'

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
  /** Menu khas yang cuma dijual di satu tempat. */
  lokasi?: LokasiId
}

export const MENU: MenuItem[] = [
  { id: 'nasiGoreng', nama: 'Nasi Goreng', harga: 15000, cara: 'masak', durasi: 5, awal: true },
  { id: 'mieGoreng', nama: 'Mie Goreng', harga: 13000, cara: 'masak', durasi: 4, awal: true },
  { id: 'gorengan', nama: 'Gorengan', harga: 5000, cara: 'racik', durasi: 0.4, awal: true },
  { id: 'esTeh', nama: 'Es Teh', harga: 4000, cara: 'racik', durasi: 0.8, awal: true },
  { id: 'kopi', nama: 'Kopi', harga: 6000, cara: 'racik', durasi: 1, awal: true },
  { id: 'bakso', nama: 'Bakso', harga: 17000, cara: 'masak', durasi: 4.5 },
  { id: 'esJeruk', nama: 'Es Jeruk', harga: 7000, cara: 'racik', durasi: 0.8 },
  { id: 'wedangJahe', nama: 'Wedang Jahe', harga: 8000, cara: 'racik', durasi: 1 },
  { id: 'sateAyam', nama: 'Sate Ayam', harga: 18000, cara: 'masak', durasi: 5, lokasi: 'tenda' },
  { id: 'ikanBakar', nama: 'Ikan Bakar', harga: 24000, cara: 'masak', durasi: 6, lokasi: 'pantai' },
  { id: 'rotiBakar', nama: 'Roti Bakar', harga: 16000, cara: 'masak', durasi: 3.5, lokasi: 'stasiun' },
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
  /** Seberapa sering orang di album memesan kesukaannya. */
  peluangFavorit: 0.35,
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
  terimaPesanan: 2,
  /** Porsi yang selalu disiapkan koki tingkat 3, walau belum ada yang pesan. */
  stokKoki: 2,
}

export type UpgradeId = 'promosi' | 'pelayan' | 'kasir' | 'koki' | 'meja' | 'kompor' | 'nampan' | 'sepatu' | 'nyaman' | 'toples' | 'bakso' | 'esJeruk' | 'wedangJahe' | 'sateAyam' | 'ikanBakar' | 'rotiBakar' | 'ojek' | 'ruko'

export interface Upgrade {
  id: UpgradeId
  kelompok: 'Naik kelas' | 'Keramaian' | 'Karyawan' | 'Tempat dan dapur' | 'Menu baru' | 'Pelayanan'
  nama: string
  /** Satu entri per tingkat: keterangan dan harganya. */
  tingkat: { teks: string; harga: number }[]
  /** Cuma bisa dibeli di satu tempat. */
  lokasi?: LokasiId
}

/** Harga ruko beda di tiap tempat, lihat `hargaRuko` di LOKASI. Pakai `upgradeDi` supaya harganya pas. */
export const UPGRADE: Upgrade[] = [
  { id: 'ruko', kelompok: 'Naik kelas', nama: 'Jadi ruko', tingkat: [{ teks: 'Bangunan dua lantai berdinding, dapurnya jadi ruangan sendiri dengan loket di depan. Harga jual naik 25%, pembeli lebih betah, dan semua meja aman dari hujan', harga: 2_000_000 }] },
  {
    id: 'promosi',
    kelompok: 'Keramaian',
    nama: 'Promosi',
    tingkat: [
      { teks: 'Bagi brosur, pembeli 30% lebih ramai', harga: 80_000 },
      { teks: 'Posting di medsos, 70% lebih ramai', harga: 180_000 },
      { teks: 'Pasang baliho, 2 kali lebih ramai', harga: 350_000 },
      { teks: 'Undang food vlogger, 2,6 kali lebih ramai', harga: 600_000 },
      { teks: 'Warung viral, 3,3 kali lebih ramai', harga: 1_000_000 },
    ],
  },
  {
    id: 'ojek',
    kelompok: 'Keramaian',
    nama: 'Ojek online',
    tingkat: [
      { teks: 'Terima pesanan ojek, harganya 30% lebih tinggi', harga: 100_000 },
      { teks: 'Pesanan ojek datang lebih sering', harga: 250_000 },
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
      { teks: 'Koki selalu menyiapkan 2 porsi tiap masakan sebelum dipesan', harga: 500_000 },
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
  { id: 'wedangJahe', kelompok: 'Menu baru', nama: 'Wedang Jahe', tingkat: [{ teks: 'Minuman panas Rp8.000, paling laris waktu hujan', harga: 120_000 }] },
  { id: 'sateAyam', kelompok: 'Menu baru', nama: 'Sate Ayam', lokasi: 'tenda', tingkat: [{ teks: 'Menu khas pinggir jalan, jual Rp18.000', harga: 250_000 }] },
  { id: 'ikanBakar', kelompok: 'Menu baru', nama: 'Ikan Bakar', lokasi: 'pantai', tingkat: [{ teks: 'Menu khas tepi pantai, jual Rp24.000', harga: 350_000 }] },
  { id: 'rotiBakar', kelompok: 'Menu baru', nama: 'Roti Bakar', lokasi: 'stasiun', tingkat: [{ teks: 'Menu khas depan stasiun, jual Rp16.000', harga: 300_000 }] },
  {
    id: 'nampan',
    kelompok: 'Pelayanan',
    nama: 'Nampan besar',
    tingkat: [
      { teks: 'Kamu dan pelayan muat 4 makanan', harga: 100_000 },
      { teks: 'Kamu dan pelayan muat 5 makanan', harga: 200_000 },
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
  /** Rintik hujan. */
  hujan: number
}

export const GRAFIS = {
  /** Dari paling ringan ke paling berat. */
  tingkat: {
    rendah: { pixelRatio: 1, shadowMap: 1024, bayanganTiap: 3, msaa: 0, pantulan: null, bloom: { level: 4, kuat: 0.55 }, kerucut: false, debu: 0, asap: 5, hujan: 600 },
    sedang: { pixelRatio: 1.3, shadowMap: 2048, bayanganTiap: 2, msaa: 2, pantulan: { lebar: 512, tiap: 4 }, bloom: { level: 6, kuat: 0.75 }, kerucut: true, debu: 60, asap: 8, hujan: 1300 },
    tinggi: { pixelRatio: 2, shadowMap: 2048, bayanganTiap: 1, msaa: 4, pantulan: { lebar: 1024, tiap: 1 }, bloom: { level: 7, kuat: 0.8 }, kerucut: true, debu: 140, asap: 12, hujan: 2400 },
  } satisfies Record<TingkatGrafis, Preset>,
  /** Gambar per detik paling banyak, sama di semua HP dan laptop. */
  laju: 60,
  ukuranTekstur: 512,
  /** Resolusi environment map yang dipotret dari scene. */
  envMap: 256,
  exposure: 1.08,
  /** Permukaan biasa dibatasi sampai sini, jadi hanya lampu, neon, dan api yang lebih terang dan ikut glow. */
  batasTerang: 1.5,
} as const

export type SuasanaId = 'biasa' | 'hujan' | 'tanggalTua' | 'malamMinggu' | 'nobar' | 'festival' | 'lomba'

/** Pengali jumlah pembeli, kesabaran, dan tip. `bobot` membuat satu menu lebih sering dipesan. */
interface Pengaruh {
  ramai: number
  sabar: number
  tip: number
  bobot: Partial<Record<MenuId, number>>
}

export interface Suasana extends Pengaruh {
  nama: string
  /** Muncul besar waktu warung buka. */
  kabar: string
  /** Ramalan di layar persiapan. */
  ramalan: string
  /** Seberapa berat harinya buat hadiah target, 0 sampai 1. */
  hadiah: number
  hujan?: boolean
  /** Pembeli datang berkelompok sebanyak ini. */
  rombongan?: [number, number]
  /** Banyaknya macam pesanan paling banter. */
  itemMaks?: number
  berat?: boolean
}

export const SUASANA: Record<SuasanaId, Suasana> = {
  biasa: { nama: 'Malam cerah', kabar: 'Warung buka!', ramalan: 'Cerah dan santai. Cocok buat ngejar target.', ramai: 1, sabar: 1, tip: 1, hadiah: 0, bobot: {} },
  hujan: {
    nama: 'Hujan',
    kabar: 'Yang hangat-hangat bakal laris',
    ramalan: 'Yang lewat lebih sedikit dan meja luar nggak kepakai. Bakso, mie, dan minuman hangat laris, es sepi. Ojek online libur, tapi tipnya lebih besar.',
    ramai: 0.85, sabar: 1.1, tip: 1.6, hadiah: 0.4, hujan: true,
    bobot: { bakso: 3.5, kopi: 3, wedangJahe: 3.5, mieGoreng: 1.6, esTeh: 0.25, esJeruk: 0.25 },
  },
  tanggalTua: {
    nama: 'Tanggal tua',
    kabar: 'Dompet orang lagi tipis',
    ramalan: 'Pembeli banyak tapi pesannya yang murah, dan jarang kasih tip.',
    ramai: 1.25, sabar: 1.15, tip: 0.5, hadiah: 0.4, itemMaks: 2,
    bobot: { gorengan: 3, esTeh: 3, kopi: 2, esJeruk: 1.5, nasiGoreng: 0.6, mieGoreng: 0.8, bakso: 0.5, sateAyam: 0.5, ikanBakar: 0.4 },
  },
  malamMinggu: { nama: 'Malam Minggu', kabar: 'Pembeli ramai, tipnya besar', ramalan: 'Banyak yang keluar malam. Pembeli lebih ramai dan tipnya besar.', ramai: 1.3, sabar: 1, tip: 1.6, hadiah: 0.3, bobot: { esJeruk: 1.5 } },
  nobar: {
    nama: 'Nobar bola',
    kabar: 'Pembeli datang rombongan',
    ramalan: 'Pembeli datang berombongan sekaligus. Gorengan dan minuman paling dicari.',
    ramai: 1.15, sabar: 1.2, tip: 1, hadiah: 0.5, rombongan: [2, 3],
    bobot: { gorengan: 3.5, kopi: 2, esTeh: 2 },
  },
  festival: {
    nama: 'Festival kuliner',
    kabar: 'Hari berat, tapi hadiah targetnya paling besar!',
    ramalan: 'Hari berat. Pembeli membludak dan lebih cepat kesal, tapi hadiah targetnya paling besar.',
    ramai: 1.5, sabar: 0.85, tip: 1.4, hadiah: 1, berat: true, bobot: {},
  },
  // Tidak pernah muncul sendiri, cuma waktu kamu ikut lomba.
  lomba: {
    nama: 'Hari lomba',
    kabar: 'Kumpulkan poin lebih banyak dari lawan!',
    ramalan: 'Jurinya keliling kota. Pembeli ramai, dan tiap pembeli yang kamu layani jadi poin.',
    ramai: 1.4, sabar: 0.95, tip: 1.2, hadiah: 0, bobot: {},
  },
}

/** Jumlah hadiah ketiga target dalam sehari. Makin besar warungnya dan makin berat harinya, makin dekat ke `maks`. */
export const HADIAH_TARGET = { min: 90_000, maks: 160_000 }

export type SifatId = 'biasa' | 'buruBuru' | 'anakKos' | 'vlogger' | 'langganan'

export interface Sifat {
  nama: string
  /** Peluang muncul mulai hari ke-2. Sisanya pembeli biasa. */
  peluang: number
  sabar: number
  tip: number
  /** Pengali naik-turunnya bintang. */
  bintang: number
  laju: number
}

export const SIFAT: Record<SifatId, Sifat> = {
  biasa: { nama: '', peluang: 0, sabar: 1, tip: 1, bintang: 1, laju: 1 },
  buruBuru: { nama: 'Buru-buru', peluang: 0.14, sabar: 0.55, tip: 3, bintang: 1, laju: 1.35 },
  anakKos: { nama: 'Anak kos', peluang: 0.15, sabar: 1.4, tip: 0, bintang: 1, laju: 0.95 },
  vlogger: { nama: 'Vlogger', peluang: 0.07, sabar: 0.85, tip: 1, bintang: 4, laju: 1 },
  langganan: { nama: 'Langganan', peluang: 0.13, sabar: 1.4, tip: 1.5, bintang: 1, laju: 1 },
}

/** Orang yang itu-itu saja, dengan pesanan yang itu-itu saja. */
export const LANGGANAN: { id: string; nama: string; pesanan: MenuId[] }[] = [
  { id: 'pakBudi', nama: 'Pak Budi', pesanan: ['nasiGoreng', 'kopi'] },
  { id: 'buSri', nama: 'Bu Sri', pesanan: ['gorengan', 'esTeh'] },
]

export type KejutanId = 'gas' | 'listrik' | 'kucing' | 'pengamen'

export const KEJUTAN = {
  /** Mulai hari ke berapa, dan sejak hari ke berapa jadi dua kali sehari. */
  mulai: 3,
  dobel: 8,
  /** Kalau dibiarkan, beres sendiri setelah sekian detik. */
  gas: 40,
  listrik: 40,
  pengamen: 26,
  /** Lama kucing mengendus sebelum menyambar gorengan. */
  kucing: 4.5,
  rugiKucing: 10_000,
  saweran: 2000,
  /** Kesabaran yang balik setelah pengamennya disawer. */
  hiburan: 0.3,
}

export const OJEK = {
  /** Batas waktu menunggu, sebelum dikali kipas angin. */
  sabar: 75,
  /** Jeda antar pesanan di tiap tingkat. */
  jeda: [[42, 58], [26, 38]] as [number, number][],
  /** Harga di aplikasi lebih tinggi. */
  harga: 1.3,
  bintangBatal: -0.12,
}

export type LokasiId = 'tenda' | 'pantai' | 'stasiun'

export interface Lokasi extends Pengaruh {
  nama: string
  teks: string
  harga: number
  hargaRuko: number
  /** Kereta berhenti di detik-detik ini, dan pembeli turun berbarengan. */
  kereta?: number[]
}

export const LOKASI: Record<LokasiId, Lokasi> = {
  tenda: { nama: 'Pinggir jalan', teks: 'Tempat semuanya dimulai. Menu khasnya sate ayam.', harga: 0, hargaRuko: 2_000_000, ramai: 1, sabar: 1, tip: 1, bobot: {} },
  pantai: { nama: 'Tepi pantai', teks: 'Es laris manis dan turisnya royal soal tip. Menu khasnya ikan bakar.', harga: 5_000_000, hargaRuko: 2_500_000, ramai: 1.15, sabar: 1.05, tip: 1.5, bobot: { esTeh: 2, esJeruk: 2.5, kopi: 0.6, wedangJahe: 0.5, bakso: 0.8, ikanBakar: 1.8 } },
  stasiun: { nama: 'Depan stasiun', teks: 'Tiap kereta berhenti, pembeli turun berbarengan. Menu khasnya roti bakar.', harga: 6_000_000, hargaRuko: 3_000_000, ramai: 1.35, sabar: 0.9, tip: 1.2, bobot: { nasiGoreng: 1.4, kopi: 1.5, wedangJahe: 1.2, rotiBakar: 1.6 }, kereta: [10, 45, 80, 115] },
}

/** Tujuan akhir: lomba tiga babak, satu di tiap cabang. Terbuka kalau ketiga warung sudah penuh. */
export const LOMBA = {
  poin: { dilayani: 10, cepat: 5, ojek: 10, kabur: -15 },
  babak: [
    { nama: 'Penyisihan', lokasi: 'tenda', lawan: 'Warung Bang Jampang', ejekan: 'Warung terpal kemarin sore mau lawan saya? Saya jualan sejak kamu belum bisa pegang sendok.', hadiah: 500_000 },
    { nama: 'Semifinal', lokasi: 'pantai', lawan: 'Kedai Nyonya Besar', ejekan: 'Piring saya keramik Eropa, Sayang. Piring kamu hadiah sabun cuci.', hadiah: 1_000_000 },
    { nama: 'Final', lokasi: 'stasiun', lawan: 'Resto Juragan Rahmat', ejekan: 'Cabang saya dua belas. Kamu cuma tiga. Hitung sendiri peluangmu.', hadiah: 3_000_000 },
  ] satisfies { nama: string; lokasi: LokasiId; lawan: string; ejekan: string; hadiah: number }[],
  /** Poin akhir lawan di tiap tempat. */
  lawan: { tenda: 495, pantai: 515, stasiun: 490 } satisfies Record<LokasiId, number>,
  /** Setelah juara, penantangnya makin jago sampai batas ini. */
  bertahan: { lawan: ['Warung Cabe Setan', 'Dapur Mak Nyak', 'Kedai Anak Senja', 'Warteg Galaksi'], ejekan: 'Gelar juaramu enak juga kalau pindah ke sini.', awal: 1.02, tambah: 0.015, maks: 1.1, hadiah: 1_000_000 },
}

/** Setoran harian cabang yang ditinggal: sekian persen dari nilai upgrade-nya. */
export const SETORAN = { dasar: 40_000, persen: 0.045 }

/** Resep yang sudah kamu hafal, jadi ikut ke semua cabang. */
export const BAWAAN: UpgradeId[] = ['bakso', 'esJeruk', 'wedangJahe']

/** Isi album: orang yang bisa jadi kenalan. Nomor 0-13 mengikuti urutan wajah dari SEED, jadi kalau SEED diganti namanya ikut perlu disesuaikan. */
export interface Kenalan {
  id: string
  nama: string
  teks: string
  /** Baru terbuka setelah akrab. */
  cerita: string
  /** Lebih sering dipesan orang ini, kalau menunya sudah ada. */
  favorit?: MenuId
}

export const AKRAB = 5

export const KENALAN: Kenalan[] = [
  { id: '0', nama: 'Mbak Rani', favorit: 'esJeruk', teks: 'Pulang kantor selalu lewat sini.', cerita: 'Bekalnya sengaja nggak dihabiskan siang-siang, biar ada alasan mampir.' },
  { id: '1', nama: 'Mas Dimas', favorit: 'kopi', teks: 'Rapi dari ujung rambut sampai sandal.', cerita: 'Batiknya cuma satu. Dicuci tiap malam, dipakai lagi besoknya.' },
  { id: '2', nama: 'Bang Togar', favorit: 'nasiGoreng', teks: 'Suaranya terdengar sampai seberang jalan.', cerita: 'Pernah menang lomba makan kerupuk tiga tahun berturut-turut.' },
  { id: '3', nama: 'Bu Wati', favorit: 'gorengan', teks: 'Guru matematika. Kembalian selalu dihitung ulang.', cerita: 'Murid kesayangannya sekarang jadi kasir bank.' },
  { id: '4', nama: 'Ci Mei', favorit: 'mieGoreng', teks: 'Punya toko kain di ujung jalan.', cerita: 'Terpal warung ini dulu belinya di tokonya, masih kurang bayar dua ribu.' },
  { id: '5', nama: 'Teh Lilis', favorit: 'esTeh', teks: 'Pesannya cepat, ngobrolnya lama.', cerita: 'Dia tahu kabar satu kampung sebelum kabarnya terjadi.' },
  { id: '6', nama: 'Bu Haji Imah', favorit: 'bakso', teks: 'Datang bawa rantang, pulang bawa rantang penuh.', cerita: 'Resep sambal warungmu sebetulnya dari dia. Jangan bilang siapa-siapa.' },
  { id: '7', nama: 'Pak RT', favorit: 'kopi', teks: 'Selalu ada urusan yang mau dibahas.', cerita: 'Sudah lima kali mau pensiun jadi RT. Nggak ada yang mau gantikan.' },
  { id: '8', nama: 'Jojo', favorit: 'mieGoreng', teks: 'Anak band. Jarinya nggak pernah diam di meja.', cerita: 'Lagu barunya berjudul "Mie Goreng Jam Sebelas".' },
  { id: '9', nama: 'Neng Sari', favorit: 'esJeruk', teks: 'Mahasiswi yang skripsinya hampir selesai.', cerita: 'Kata "hampir" itu sudah dipakai sejak dua tahun lalu.' },
  { id: '10', nama: 'Mbak Tika', favorit: 'bakso', teks: 'Perawat jaga malam di puskesmas.', cerita: 'Kalau dia pesan dobel, berarti malamnya bakal panjang.' },
  { id: '11', nama: 'Om Gembul', favorit: 'nasiGoreng', teks: 'Katanya lagi diet.', cerita: 'Dietnya mulai besok. Selalu besok.' },
  { id: '12', nama: 'Pak Joko', favorit: 'gorengan', teks: 'Sopir angkot jurusan pasar.', cerita: 'Klaksonnya bisa bunyi lagu dangdut. Tiap ulang tahun ganti lagu.' },
  { id: '13', nama: 'Bu Ningsih', favorit: 'wedangJahe', teks: 'Penjahit. Matanya langsung ke jahitan bajumu.', cerita: 'Celemekmu pernah dia tambal diam-diam waktu kamu sibuk.' },
  { id: 'pakBudi', nama: 'Pak Budi', teks: 'Langganan. Selalu nasi goreng dan kopi.', cerita: 'Duduk di sini sejak istrinya sering dinas malam. Katanya biar nggak makan sendirian.' },
  { id: 'buSri', nama: 'Bu Sri', teks: 'Langganan. Selalu gorengan dan es teh.', cerita: 'Dulu punya warung juga. Dia yang pertama bilang warungmu bakal ramai.' },
  { id: 'buruBuru', nama: 'Mas Kantoran', teks: 'Selalu telat rapat. Tipnya besar kalau cepat dilayani.', cerita: 'Jam tangannya sengaja dimajukan sepuluh menit. Tetap telat.' },
  { id: 'anakKos', nama: 'Aldi anak kos', teks: 'Pesannya cuma es teh, duduknya dua jam.', cerita: 'Janji bakal traktir satu warung kalau sudah kerja. Dicatat ya.' },
  { id: 'vlogger', nama: 'Kak Vivi', teks: 'Food vlogger. Satu videonya bisa bikin warung ramai.', cerita: 'Video pertamanya cuma ditonton ibunya. Dua kali.' },
  { id: 'ojek', nama: 'Bang Ojol', teks: 'Driver ojek online yang hafal semua jalan tikus.', cerita: 'Kotak hijaunya pernah dipakai antar kue ulang tahun, utuh sampai tujuan.' },
  { id: 'pengamen', nama: 'Bang Jarwo', teks: 'Pengamen dengan tiga lagu andalan.', cerita: 'Gitarnya warisan kakek. Senar nomor empat sudah tiga kali diganti tali pancing.' },
  { id: 'kucing', nama: 'Si Oren', teks: 'Preman gang. Incarannya gorengan.', cerita: 'Punya enam nama dari enam rumah. Di semuanya dia makan malam.' },
]

export type PencapaianId =
  | 'pertama' | 'dikenal' | 'ramai' | 'legenda' | 'kilat' | 'utuh' | 'betah' | 'bintangLima' | 'review'
  | 'sejuta' | 'juragan' | 'sultan' | 'panen' | 'toples'
  | 'nasi' | 'mie' | 'bakso' | 'es' | 'kopi' | 'hangat' | 'khas' | 'lengkap'
  | 'kucing' | 'tukang' | 'musik' | 'ojol' | 'hujan' | 'festival' | 'bintangFestival'
  | 'sapuBersih' | 'pemburu' | 'bos' | 'ruko' | 'cabang' | 'tigaCabang' | 'akrab' | 'hafal' | 'estetik'
  | 'sahabat' | 'keluarga' | 'juara'

/** Yang dihitung untuk satu pencapaian. Cara menghitungnya ada di `game/koleksi.ts`. */
export type Ukuran =
  | 'dilayani' | 'cepat' | 'hariUtuh' | 'bintang' | 'vlogger' | 'jualan' | 'tip' | 'hariTerbaik' | 'menuLengkap' | 'menuKhas' | 'minumanEs'
  | 'kucing' | 'perbaikan' | 'sawer' | 'ojek' | 'hujan' | 'festival' | 'festivalSapu' | 'sapuBersih' | 'target'
  | 'karyawan' | 'ruko' | 'cabang' | 'akrab' | 'album' | 'hiasan' | 'cerita' | 'lomba' | MenuId

export interface Pencapaian {
  id: PencapaianId
  kelompok: 'Pelayanan' | 'Uang' | 'Masakan' | 'Kejadian' | 'Naik kelas'
  judul: string
  teks: string
  ukur: Ukuran
  n: number
  hadiah: number
  uang?: boolean
}

export const PENCAPAIAN: Pencapaian[] = [
  { id: 'pertama', kelompok: 'Pelayanan', judul: 'Pembeli pertama', teks: 'Layani 1 pembeli', ukur: 'dilayani', n: 1, hadiah: 5_000 },
  { id: 'dikenal', kelompok: 'Pelayanan', judul: 'Mulai dikenal', teks: 'Layani 50 pembeli', ukur: 'dilayani', n: 50, hadiah: 30_000 },
  { id: 'ramai', kelompok: 'Pelayanan', judul: 'Nggak pernah sepi', teks: 'Layani 250 pembeli', ukur: 'dilayani', n: 250, hadiah: 100_000 },
  { id: 'legenda', kelompok: 'Pelayanan', judul: 'Legenda kampung', teks: 'Layani 1.000 pembeli', ukur: 'dilayani', n: 1000, hadiah: 300_000 },
  { id: 'kilat', kelompok: 'Pelayanan', judul: 'Tangan kilat', teks: 'Sajikan pesanan dengan cepat 100 kali', ukur: 'cepat', n: 100, hadiah: 75_000 },
  { id: 'utuh', kelompok: 'Pelayanan', judul: 'Nggak ada yang kabur', teks: 'Tutup hari tanpa pembeli kabur, minimal 5 pembeli', ukur: 'hariUtuh', n: 1, hadiah: 20_000 },
  { id: 'betah', kelompok: 'Pelayanan', judul: 'Semua betah', teks: '10 hari tanpa pembeli kabur', ukur: 'hariUtuh', n: 10, hadiah: 120_000 },
  { id: 'bintangLima', kelompok: 'Pelayanan', judul: 'Bintang lima', teks: 'Tutup hari dengan bintang 5.0', ukur: 'bintang', n: 5, hadiah: 100_000 },
  { id: 'review', kelompok: 'Pelayanan', judul: 'Masuk FYP', teks: 'Dapat 5 review bagus dari Kak Vivi', ukur: 'vlogger', n: 5, hadiah: 100_000 },

  { id: 'sejuta', kelompok: 'Uang', judul: 'Sejuta pertama', teks: 'Total jualan Rp1.000.000', ukur: 'jualan', n: 1_000_000, hadiah: 50_000, uang: true },
  { id: 'juragan', kelompok: 'Uang', judul: 'Juragan warung', teks: 'Total jualan Rp10.000.000', ukur: 'jualan', n: 10_000_000, hadiah: 200_000, uang: true },
  { id: 'sultan', kelompok: 'Uang', judul: 'Sultan kaki lima', teks: 'Total jualan Rp50.000.000', ukur: 'jualan', n: 50_000_000, hadiah: 500_000, uang: true },
  { id: 'panen', kelompok: 'Uang', judul: 'Hari panen', teks: 'Penghasilan Rp1.000.000 dalam sehari', ukur: 'hariTerbaik', n: 1_000_000, hadiah: 100_000, uang: true },
  { id: 'toples', kelompok: 'Uang', judul: 'Toples jebol', teks: 'Kumpulkan tip Rp500.000', ukur: 'tip', n: 500_000, hadiah: 60_000, uang: true },

  { id: 'nasi', kelompok: 'Masakan', judul: 'Raja nasi goreng', teks: 'Jual 100 nasi goreng', ukur: 'nasiGoreng', n: 100, hadiah: 60_000 },
  { id: 'mie', kelompok: 'Masakan', judul: 'Jagoan mie', teks: 'Jual 100 mie goreng', ukur: 'mieGoreng', n: 100, hadiah: 60_000 },
  { id: 'bakso', kelompok: 'Masakan', judul: 'Spesialis bakso', teks: 'Jual 75 bakso', ukur: 'bakso', n: 75, hadiah: 75_000 },
  { id: 'es', kelompok: 'Masakan', judul: 'Penyejuk kampung', teks: 'Jual 150 es teh atau es jeruk', ukur: 'minumanEs', n: 150, hadiah: 60_000 },
  { id: 'kopi', kelompok: 'Masakan', judul: 'Teman begadang', teks: 'Jual 100 kopi', ukur: 'kopi', n: 100, hadiah: 60_000 },
  { id: 'hangat', kelompok: 'Masakan', judul: 'Penghangat malam', teks: 'Jual 75 wedang jahe', ukur: 'wedangJahe', n: 75, hadiah: 60_000 },
  { id: 'lengkap', kelompok: 'Masakan', judul: 'Serba ada', teks: 'Jual 9 macam menu, masing-masing 10 porsi', ukur: 'menuLengkap', n: 9, hadiah: 75_000 },
  { id: 'khas', kelompok: 'Masakan', judul: 'Khas tiap daerah', teks: 'Jual menu khas di 3 cabang, masing-masing 25 porsi', ukur: 'menuKhas', n: 3, hadiah: 200_000 },

  { id: 'kucing', kelompok: 'Kejadian', judul: 'Satpam gorengan', teks: 'Usir Si Oren 5 kali', ukur: 'kucing', n: 5, hadiah: 40_000 },
  { id: 'tukang', kelompok: 'Kejadian', judul: 'Serba bisa', teks: 'Bereskan gas habis atau listrik mati 8 kali', ukur: 'perbaikan', n: 8, hadiah: 60_000 },
  { id: 'musik', kelompok: 'Kejadian', judul: 'Penikmat musik', teks: 'Sawer Bang Jarwo 5 kali', ukur: 'sawer', n: 5, hadiah: 40_000 },
  { id: 'ojol', kelompok: 'Kejadian', judul: 'Andalan ojol', teks: 'Selesaikan 25 pesanan ojek', ukur: 'ojek', n: 25, hadiah: 80_000 },
  { id: 'hujan', kelompok: 'Kejadian', judul: 'Pawang hujan', teks: 'Jualan di 4 hari hujan', ukur: 'hujan', n: 4, hadiah: 50_000 },
  { id: 'festival', kelompok: 'Kejadian', judul: 'Tahan banting', teks: 'Lewati festival kuliner', ukur: 'festival', n: 1, hadiah: 50_000 },
  { id: 'bintangFestival', kelompok: 'Kejadian', judul: 'Bintang festival', teks: 'Selesaikan ketiga target di hari festival', ukur: 'festivalSapu', n: 1, hadiah: 150_000 },

  { id: 'sapuBersih', kelompok: 'Naik kelas', judul: 'Sapu bersih', teks: 'Selesaikan ketiga target dalam sehari', ukur: 'sapuBersih', n: 1, hadiah: 30_000 },
  { id: 'pemburu', kelompok: 'Naik kelas', judul: 'Pemburu target', teks: 'Selesaikan 50 target', ukur: 'target', n: 50, hadiah: 150_000 },
  { id: 'bos', kelompok: 'Naik kelas', judul: 'Jadi bos', teks: 'Punya pelayan, kasir, dan koki', ukur: 'karyawan', n: 3, hadiah: 75_000 },
  { id: 'ruko', kelompok: 'Naik kelas', judul: 'Selamat tinggal terpal', teks: 'Ubah warungmu jadi ruko', ukur: 'ruko', n: 1, hadiah: 150_000 },
  { id: 'cabang', kelompok: 'Naik kelas', judul: 'Buka cabang', teks: 'Punya 2 warung', ukur: 'cabang', n: 2, hadiah: 150_000 },
  { id: 'tigaCabang', kelompok: 'Naik kelas', judul: 'Di mana-mana ada', teks: 'Punya 3 warung', ukur: 'cabang', n: 3, hadiah: 300_000 },
  { id: 'akrab', kelompok: 'Naik kelas', judul: 'Kayak keluarga', teks: `Akrab dengan 8 orang di album`, ukur: 'akrab', n: 8, hadiah: 100_000 },
  { id: 'hafal', kelompok: 'Naik kelas', judul: 'Hafal semua', teks: 'Kenal semua orang di album', ukur: 'album', n: KENALAN.length, hadiah: 200_000 },
  { id: 'estetik', kelompok: 'Naik kelas', judul: 'Warung estetik', teks: 'Beli 8 hiasan', ukur: 'hiasan', n: 8, hadiah: 100_000 },
  { id: 'sahabat', kelompok: 'Naik kelas', judul: 'Pendengar yang baik', teks: 'Ikuti cerita satu langganan sampai tamat', ukur: 'cerita', n: 1, hadiah: 100_000 },
  { id: 'keluarga', kelompok: 'Naik kelas', judul: 'Rumah kedua', teks: 'Ikuti cerita 6 langganan sampai tamat', ukur: 'cerita', n: 6, hadiah: 500_000 },
  { id: 'juara', kelompok: 'Naik kelas', judul: 'Juara kota', teks: 'Menangkan 3 babak Lomba Kuliner Kota', ukur: 'lomba', n: 3, hadiah: 1_000_000 },
]

export type SlotHias = 'atap' | 'lampu' | 'kursi' | 'lantai' | 'baju'

/** Cuma mengubah tampilan, tidak mengubah angka permainan. Yang harganya 0 sudah punya dari awal. */
export interface Hiasan {
  id: string
  slot: SlotHias | 'pajangan'
  nama: string
  harga: number
  /** Dipakai di 3D dan di contoh warna. */
  warna: string[]
  /** Hadiah pencapaian, tidak dijual. */
  dari?: PencapaianId
}

export const SLOT_HIAS: { id: Hiasan['slot']; nama: string }[] = [
  { id: 'atap', nama: 'Atap' },
  { id: 'lampu', nama: 'Lampu' },
  { id: 'kursi', nama: 'Kursi' },
  { id: 'lantai', nama: 'Lantai' },
  { id: 'baju', nama: 'Baju' },
  { id: 'pajangan', nama: 'Pajangan' },
]

export const HIASAN: Hiasan[] = [
  { id: 'atap-klasik', slot: 'atap', nama: 'Biru oranye', harga: 0, warna: ['#1d4796', '#b9621f'] },
  { id: 'atap-merdeka', slot: 'atap', nama: 'Merah putih', harga: 60_000, warna: ['#b3201b', '#d9cdb4'] },
  { id: 'atap-daun', slot: 'atap', nama: 'Hijau kuning', harga: 60_000, warna: ['#1e6b3c', '#c98f1c'] },
  { id: 'atap-manis', slot: 'atap', nama: 'Pink ungu', harga: 90_000, warna: ['#c2457e', '#5b3a9c'] },
  { id: 'atap-emas', slot: 'atap', nama: 'Hitam emas', harga: 0, warna: ['#1a1a20', '#b8892b'], dari: 'juragan' },
  { id: 'atap-juara', slot: 'atap', nama: 'Ungu juara', harga: 0, warna: ['#4a1f6b', '#c9952c'], dari: 'juara' },

  { id: 'lampu-pasar', slot: 'lampu', nama: 'Pasar malam', harga: 0, warna: ['#ff9a1f', '#ff1f4a', '#12b4ff', '#35ff2a'] },
  { id: 'lampu-hangat', slot: 'lampu', nama: 'Putih hangat', harga: 50_000, warna: ['#ffbf73'] },
  { id: 'lampu-neon', slot: 'lampu', nama: 'Biru ungu', harga: 70_000, warna: ['#2a8cff', '#a23dff', '#ff3dc8'] },
  { id: 'lampu-festival', slot: 'lampu', nama: 'Merah emas', harga: 0, warna: ['#ff2a1f', '#ffc02a'], dari: 'bintangFestival' },

  { id: 'kursi-campur', slot: 'kursi', nama: 'Warna-warni', harga: 0, warna: ['#e2382b', '#2f7fe0', '#27a567'] },
  { id: 'kursi-merah', slot: 'kursi', nama: 'Serba merah', harga: 40_000, warna: ['#d62a20'] },
  { id: 'kursi-pastel', slot: 'kursi', nama: 'Pastel', harga: 60_000, warna: ['#f29bb0', '#8fc7e8', '#f2d27a'] },
  { id: 'kursi-hitam', slot: 'kursi', nama: 'Hitam kuning', harga: 60_000, warna: ['#2b2d36', '#f0b81c'] },

  { id: 'lantai-krem', slot: 'lantai', nama: 'Tegel krem', harga: 0, warna: ['#d8cabb'] },
  { id: 'lantai-hijau', slot: 'lantai', nama: 'Hijau mint', harga: 80_000, warna: ['#7fd4b4'] },
  { id: 'lantai-biru', slot: 'lantai', nama: 'Biru laut', harga: 80_000, warna: ['#6f9ff0'] },
  { id: 'lantai-gelap', slot: 'lantai', nama: 'Abu tua', harga: 120_000, warna: ['#77747a'] },

  { id: 'baju-biasa', slot: 'baju', nama: 'Celemek hijau', harga: 0, warna: ['#fff1d6', '#1f8a5b', '#e8503a'] },
  { id: 'baju-batik', slot: 'baju', nama: 'Batik', harga: 75_000, warna: ['#8a4b1f', '#22304f', '#d9a441'] },
  { id: 'baju-koki', slot: 'baju', nama: 'Koki hitam', harga: 90_000, warna: ['#23252e', '#c2262e', '#f4efe2'] },
  { id: 'baju-pantai', slot: 'baju', nama: 'Liburan', harga: 75_000, warna: ['#18a5a0', '#ffd35c', '#ff7a4a'] },
  { id: 'baju-emas', slot: 'baju', nama: 'Juragan emas', harga: 0, warna: ['#d9a42b', '#5b1f6e', '#ffd35c'], dari: 'legenda' },
  { id: 'baju-kenangan', slot: 'baju', nama: 'Celemek Bu Sri', harga: 0, warna: ['#f2ead8', '#9c3f5c', '#e9b44c'], dari: 'keluarga' },

  { id: 'tanaman', slot: 'pajangan', nama: 'Pot tanaman', harga: 45_000, warna: ['#2f7a3b', '#b5562b'] },
  { id: 'lampion', slot: 'pajangan', nama: 'Lampion', harga: 70_000, warna: ['#d8261c', '#ffc02a'] },
  { id: 'akuarium', slot: 'pajangan', nama: 'Akuarium', harga: 150_000, warna: ['#2f9fe0', '#ff8a1f'] },
  { id: 'maneki', slot: 'pajangan', nama: 'Kucing hoki', harga: 85_000, warna: ['#fff6df', '#d8261c'] },
  { id: 'piala', slot: 'pajangan', nama: 'Piala bintang lima', harga: 0, warna: ['#ffc02a', '#5a2f18'], dari: 'bintangLima' },
]
