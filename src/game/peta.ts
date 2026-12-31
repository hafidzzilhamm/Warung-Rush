import type { LokasiId, MenuId } from '../config'

/** Denah warung. Sumbu -z ke arah jalan, +z ke arah dapur. Dipakai logika dan 3D sekaligus. */

export interface Titik2 {
  x: number
  z: number
}

export interface Kotak {
  x0: number
  z0: number
  x1: number
  z1: number
  /** Yang lebih tinggi dari kamera ikut menghalangi kamera. */
  tinggi: number
}

const kotak = (x: number, z: number, w: number, d: number, tinggi: number): Kotak => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, tinggi })

/** Batas jalan kaki. */
export const BATAS = { x0: -16.25, x1: 16.25, z0: -9.7, z1: 5 }

export const TENDA = { x: 5.2, zJalan: -4, zDapur: 4.6, tinggi: 3.5 }

/** Bangunan ruko: melebar sampai tembok tetangga, jadi meja samping ikut masuk ke dalam. */
export const RUKO = { x: 7.86, zJalan: -4.2, zBelakang: 5.36, plafon: 3.6 }

/** Setengah lebar dan tepi depan atapnya. Di luar ini kehujanan. */
export const atapWarung = (ruko: boolean) => (ruko ? { x: 8, zJalan: RUKO.zJalan } : { x: TENDA.x, zJalan: TENDA.zJalan })

export const KASIR = { x: 3.7, z: -1.5, lebar: 1.6, dalam: 0.62, tinggi: 0.95 }
export const POSISI_KASIR: Titik2 = { x: 3.7, z: -0.75 }
export const ANTREAN: Titik2[] = [
  { x: 3.7, z: -2.3 },
  { x: 3.7, z: -3.2 },
  { x: 3.7, z: -4.1 },
  { x: 3.7, z: -5 },
]

export const DAPUR = { x: 0, z: 3.75, lebar: 9.6, dalam: 0.86, tinggi: 0.86 }
export const STASIUN: { menu: MenuId; x: number }[] = [
  { menu: 'bakso', x: -4.08 },
  { menu: 'nasiGoreng', x: -2.72 },
  { menu: 'mieGoreng', x: -1.36 },
  { menu: 'gorengan', x: 0 },
  { menu: 'esTeh', x: 1.36 },
  { menu: 'esJeruk', x: 2.72 },
  { menu: 'kopi', x: 4.08 },
]
/** Tempat berdiri di depan tiap stasiun. */
export const Z_MASAK = 2.95

export const MEJA_MAKAN = { lebar: 0.95, dalam: 0.72, tinggi: 0.72 }
/** Urutan dibukanya meja. */
export const MEJA: Titik2[] = [
  { x: 0.1, z: -0.2 },
  { x: -3.4, z: -0.2 },
  { x: 0.1, z: -2.5 },
  { x: -3.4, z: -2.5 },
  // Area samping, di gang kiri dan kanan tenda.
  { x: 6.6, z: 1.2 },
  { x: -6.6, z: -0.6 },
]

/** Tempat nunggu karyawan yang lagi kosong. */
export const POS_PELAYAN: Titik2[] = [
  { x: -1.6, z: 1.3 },
  { x: 0.7, z: 1.9 },
]
export const POS_KOKI: Titik2 = { x: -2, z: 2.95 }

export const TUMPUKAN_KURSI: Titik2[] = [
  { x: -4.6, z: 1.35 },
  { x: -4.55, z: 1.85 },
]
export const GAS: Titik2 = { x: -5.2, z: 3.1 }
/** Kotak sekring di pojok kanan dapur, dan tempat berdirinya. */
export const SEKRING: Titik2 = { x: 5.5, z: 3.35 }
export const POSISI_SEKRING: Titik2 = { x: 5.45, z: 2.6 }
export const POSISI_GAS: Titik2 = { x: -5.2, z: 2.55 }
/** Kucing mengendus gorengan dari sini. */
export const POSISI_KUCING: Titik2 = { x: 0.68, z: 2.35 }
export const POSISI_PENGAMEN: Titik2 = { x: 1.1, z: -4.75 }
/** Motor ojek berhenti di pinggir jalan. Kamu berdiri di trotoarnya. */
export const PARKIR_OJEK: Titik2 = { x: -1.6, z: -6.35 }
export const POSISI_OJEK: Titik2 = { x: -1.6, z: -5.55 }
/** Meja di luar tenda, tidak kepakai waktu hujan selama belum jadi ruko. */
export const mejaLuar = (i: number) => Math.abs(MEJA[i]!.x) > TENDA.x

/** Dua kursi per meja, saling berhadapan. `arah` = rotasi Y saat duduk. */
export const KURSI = [
  { dx: -0.78, arah: Math.PI / 2 },
  { dx: 0.78, arah: -Math.PI / 2 },
]

export const POS_TENDA: Titik2[] = [
  { x: -5, z: -3.9 },
  { x: -1.65, z: -3.9 },
  { x: 1.85, z: -3.9 },
  { x: 5, z: -3.9 },
  { x: -5, z: 4.45 },
  { x: 5, z: 4.45 },
]

export const GEROBAK: Titik2 = { x: 8.4, z: -9.4 }
export const TIANG_LISTRIK: Titik2[] = [-5.6, 5.9].map((x) => ({ x, z: -11.15 }))

export const Z_TEMBOK = 5.45
export const Z_RUKO_SEBERANG = -12.7
export const Z_RUKO_SEBELAH = -3.4
export const X_RUKO_SEBELAH = 8
/** Ujung toko tetangga. Lewat dari sini sudah bukan bagian depan warung. */
export const X_UJUNG_TOKO = 10.9

/**
 * Gang di kedua ujung jalan, tempat pembeli datang dan pulang. Ukurannya untuk sisi kanan, yang kiri cerminannya.
 * Lorongnya lurus jauh ke dalam. Pembeli masuk lewat cabang di `belok`..`x1` ke arah +z, yang tidak kelihatan dari jalan.
 */
export const GANG = { x0: 12.7, belok: 14.1, x1: 15.8, z0: -7.95, z1: -5.95, ujung: -1.9 }
/** Pos ronda di kanan dan toko kelontong di kiri, di sela antara toko tetangga dan mulut gang. Ukuran sisi kanan. */
export const POJOK_GANG = { x0: 11.4, x1: 12.7, z0: -5.62, z1: -3.44 }
const cermin = (k: Kotak): Kotak[] => [k, { ...k, x0: -k.x1, x1: -k.x0 }]

/**
 * Di pantai tidak ada gang: jalannya terus menyusuri pantai. Pembeli lewat jalan setapak di samping saung,
 * lalu menghilang di belakangnya. Ukuran sisi kanan.
 */
export const SAUNG = { x0: 11, x1: 14, z0: -4, z1: -1.2, setapak: 15.9, belakang: 2.6 }

/** Pemain cuma boleh sampai mulut gang, atau sampai ujung saungnya di pantai. */
export const batasPemain = (lokasi: LokasiId): Kotak[] => cermin(lokasi === 'pantai' ? { x0: SAUNG.x0 + 1.7, x1: 30, z0: -20, z1: 6, tinggi: 1 } : { x0: GANG.x0 + 0.5, x1: 30, z0: GANG.z0, z1: GANG.z1, tinggi: 1 })

const RINTANGAN_GANG: Kotak[] = [
  ...[
    // Rumah di samping pos ronda dan toko kelontong.
    { x0: X_UJUNG_TOKO, x1: GANG.x0, z0: Z_RUKO_SEBELAH, z1: 6, tinggi: 6 },
    { x0: GANG.x0, x1: 30, z0: -20, z1: GANG.z0, tinggi: 6 },
    { x0: GANG.x0, x1: GANG.belok, z0: GANG.z1, z1: 6, tinggi: 6 },
    { x0: GANG.x1, x1: 30, z0: GANG.z0, z1: 6, tinggi: 6 },
    { x0: GANG.belok, x1: GANG.x1, z0: GANG.ujung, z1: 6, tinggi: 6 },
  ].flatMap(cermin),
  ...cermin({ ...POJOK_GANG, tinggi: 3.1 }),
]

const RINTANGAN_PANTAI: Kotak[] = [
  ...[
    { x0: X_UJUNG_TOKO, x1: SAUNG.x1, z0: SAUNG.z0, z1: SAUNG.z1, tinggi: 3.5 },
    { x0: SAUNG.setapak, x1: 30, z0: SAUNG.z0, z1: 6, tinggi: 3.5 },
    { x0: X_UJUNG_TOKO, x1: 30, z0: SAUNG.belakang, z1: 6, tinggi: 3.5 },
  ].flatMap(cermin),
  // Tembok rendah di pinggir pasir.
  { x0: -30, x1: 30, z0: -8.3, z1: -8, tinggi: 0.4 },
]

const RINTANGAN_TETAP: Kotak[] = [
  kotak(KASIR.x, KASIR.z, KASIR.lebar, KASIR.dalam, KASIR.tinggi),
  kotak(DAPUR.x, DAPUR.z, DAPUR.lebar, DAPUR.dalam, DAPUR.tinggi),
  // Ruko tetangga kiri dan kanan.
  ...cermin({ x0: X_RUKO_SEBELAH, x1: X_UJUNG_TOKO, z0: Z_RUKO_SEBELAH, z1: 6, tinggi: 6 }),
  // Ruko di seberang jalan.
  { x0: -30, x1: 30, z0: -20, z1: -11, tinggi: 6 },
  kotak(GEROBAK.x, GEROBAK.z, 1.8, 1.1, 2),
  ...[...TUMPUKAN_KURSI, GAS, SEKRING].map((p) => kotak(p.x, p.z, 0.26, 0.26, 0.5)),
  ...POS_TENDA.map((p) => kotak(p.x, p.z, 0.1, 0.1, 1)),
  ...TIANG_LISTRIK.map((p) => kotak(p.x, p.z, 0.26, 0.26, 1)),
]

/** Semua yang tidak bisa ditembus di satu lokasi, di luar isi warungnya. */
export const rintanganTetap = (lokasi: LokasiId): Kotak[] => [...RINTANGAN_TETAP, ...(lokasi === 'pantai' ? RINTANGAN_PANTAI : RINTANGAN_GANG)]

export const rintanganMeja = (i: number) => kotak(MEJA[i]!.x, MEJA[i]!.z, MEJA_MAKAN.lebar, MEJA_MAKAN.dalam, MEJA_MAKAN.tinggi)

/** Di balik belokan gang atau di belakang saung, tempat pembeli muncul dan menghilang tanpa kelihatan. Kiri dulu, lalu kanan. */
export const pintuDunia = (lokasi: LokasiId): Titik2[] => {
  const p = lokasi === 'pantai' ? { x: 12.8, z: -0.4 } : { x: 14.95, z: -4.85 }
  return [{ x: -p.x, z: p.z }, p]
}

/** Perabot tambahan yang cuma ada di ruko. */
export const KULKAS: Titik2 = { x: -4.62, z: 1.6 }
export const PALEM_RUKO: Titik2[] = [-7.3, 7.3].map((x) => ({ x, z: -3.55 }))
export const RINTANGAN_RUKO: Kotak[] = [
  // Etalase kaca di sayap kiri dan kanan.
  ...cermin({ x0: 5.1, x1: X_RUKO_SEBELAH, z0: RUKO.zJalan - 0.12, z1: RUKO.zJalan + 0.12, tinggi: 1 }),
  ...PALEM_RUKO.map((p) => kotak(p.x, p.z, 0.4, 0.4, 0.5)),
  kotak(KULKAS.x, KULKAS.z, 0.6, 0.92, 1.8),
]

/** Pajangan yang berdiri di lantai. Di ruko potnya di teras, di depan etalase. */
export const potTanaman = (ruko: boolean): Titik2[] => [-5.4, 5.4].map((x) => ({ x, z: ruko ? -4.62 : -4.05 }))
export const AKUARIUM: Titik2 = { x: -4.88, z: -1.35 }

export const rintanganPajangan = (dipasang: readonly string[], ruko = false) => [
  ...(dipasang.includes('tanaman') ? potTanaman(ruko).map((p) => kotak(p.x, p.z, 0.36, 0.36, 0.5)) : []),
  ...(dipasang.includes('akuarium') ? [kotak(AKUARIUM.x, AKUARIUM.z, 0.4, 0.95, 0.9)] : []),
]
