import type { MenuId } from '../config'
import type { Target } from './hari'
import { infoMenu } from './sim'

/** Obrolan sesudah warung tutup. Tiap langganan punya empat bab, dan bab ketiganya selalu minta tolong dimasakkan sesuatu. */

export interface Baris {
  siapa: 'dia' | 'kamu'
  teks: string
}

export interface Bab {
  judul: string
  isi: Baris[]
  /** Yang dipesan buat acaranya. Boleh dicicil beberapa hari. */
  pesanan?: { menu: MenuId; n: number; hadiah: number; acara: string }
}

export interface Cerita {
  /** Sama dengan id di album. */
  id: string
  bab: Bab[]
}

/** Sudah mampir berapa kali sebelum tiap bab terbuka. */
export const SYARAT_BAB = [1, 3, 6, 9]

const dia = (teks: string): Baris => ({ siapa: 'dia', teks })
const kamu = (teks: string): Baris => ({ siapa: 'kamu', teks })

export const CERITA: Cerita[] = [
  {
    id: 'pakBudi',
    bab: [
      {
        judul: 'Kursi yang sama',
        isi: [
          dia('Saya duduk sebentar lagi, ya. Di rumah sepi, istri saya jaga malam.'),
          kamu('Santai, Pak. Kopinya mau saya tambah?'),
          dia('Jangan, nanti nggak tidur. Besok saya harus bangun pagi, narik.'),
          kamu('Bapak kerja pagi, malamnya ke sini terus. Nggak capek?'),
          dia('Capek itu kalau makan sendirian.'),
        ],
      },
      {
        judul: 'Celengan kaleng',
        isi: [
          dia('Lihat ini. Kaleng biskuit, isinya recehan semua.'),
          kamu('Wah, berat. Nabung buat apa, Pak?'),
          dia('Dinda, anak saya, mau nikah. Calonnya baik, tukang servis AC.'),
          kamu('Selamat, Pak! Kapan acaranya?'),
          dia('Kalau kalengnya penuh. Makanya saya pesannya nasi goreng terus, biar nggak tergoda yang lain.'),
        ],
      },
      {
        judul: 'Katering batal',
        isi: [
          dia('Saya mau minta tolong, tapi malu ngomongnya.'),
          kamu('Ngomong aja, Pak. Di sini kan nggak ada orang lain.'),
          dia('Kateringnya batal. Acaranya tinggal beberapa hari, uangnya nggak balik semua.'),
          kamu('Tamunya suka nasi goreng nggak?'),
          dia('Kamu serius?'),
          kamu('Serius. Nasi goreng Bapak yang biasa, tapi yang banyak.'),
        ],
        pesanan: { menu: 'nasiGoreng', n: 12, hadiah: 180_000, acara: 'Nikahan Dinda' },
      },
      {
        judul: 'Dua kursi',
        isi: [
          dia('Tamunya nanya semua, ini katering dari mana. Saya bilang, dari warung langganan saya.'),
          kamu('Dinda senang, Pak?'),
          dia('Nangis dia. Katanya rasanya kayak makan malam kita waktu dia kecil.'),
          dia('Oh iya, mulai minggu depan istri saya pindah jaga pagi.'),
          kamu('Berarti Bapak nggak ke sini lagi, dong?'),
          dia('Ke sini, lah. Cuma sekarang kursinya dua.'),
        ],
      },
    ],
  },
  {
    id: 'buSri',
    bab: [
      {
        judul: 'Tukang cicip',
        isi: [
          dia('Gorenganmu tadi kurang lima detik.'),
          kamu('Ibu ngitung?'),
          dia('Nggak usah dihitung. Dengar bunyinya. Kalau sudah pelan, angkat.'),
          kamu('Ibu kayak pernah jualan aja.'),
          dia('Siapa bilang cuma kayak?'),
        ],
      },
      {
        judul: 'Warung biru',
        isi: [
          dia('Dua puluh dua tahun saya jualan. Dindingnya biru, di ujung jalan yang sekarang jadi minimarket.'),
          kamu('Kok berhenti, Bu?'),
          dia('Tangan saya mulai gemetar. Pegang wajan takut, pegang duit masih kuat.'),
          kamu('Kangen nggak, Bu?'),
          dia('Makanya saya ke sini tiap malam. Kamu pikir gorenganmu seenak itu?'),
          kamu('Jadi nggak enak, Bu?'),
          dia('Enak. Jangan besar kepala.'),
        ],
      },
      {
        judul: 'Reuni',
        isi: [
          dia('Pelanggan lama saya mau kumpul. Mereka minta gorengan saya yang dulu.'),
          kamu('Ibu mau masak lagi?'),
          dia('Tangannya kamu, resepnya saya. Berani?'),
          kamu('Kalau gosong?'),
          dia('Ya kamu yang disalahin. Saya kan sudah pensiun.'),
        ],
        pesanan: { menu: 'gorengan', n: 15, hadiah: 150_000, acara: 'Reuni warung biru' },
      },
      {
        judul: 'Celemek',
        isi: [
          dia('Tahu nggak mereka bilang apa? Katanya rasanya sama persis.'),
          kamu('Kan resepnya Ibu.'),
          dia('Resepnya sudah saya kasih ke lima orang. Yang rasanya sama cuma punyamu.'),
          dia('Nih. Celemek saya yang dulu. Sudah saya cuci tiga kali.'),
          kamu('Ini kan kenang-kenangan Ibu.'),
          dia('Celemek itu buat dipakai, bukan buat dikenang. Simpan dulu, nanti kalau kamu sudah dekat sama semua orang di sini, baru pantas kamu pakai.'),
        ],
      },
    ],
  },
  {
    id: '9',
    bab: [
      {
        judul: 'Numpang ngecas',
        isi: [
          dia('Numpang ngecas sebentar, boleh? Laptopku tinggal tiga persen.'),
          kamu('Boleh. Skripsinya sampai mana?'),
          dia('Bab empat.'),
          kamu('Bulan lalu juga bab empat.'),
          dia('Ini bab empat yang baru. Yang lama disuruh ulang semua.'),
        ],
      },
      {
        judul: 'Dosen pembimbing',
        isi: [
          dia('Aku sudah tahu kenapa skripsiku nggak maju-maju.'),
          kamu('Kenapa?'),
          dia('Topiknya. Aku nulis tentang ekspor baja. Aku bahkan nggak tahu baja itu dari apa.'),
          kamu('Memangnya kamu tahunya soal apa?'),
          dia('Soal... warung ini, sih. Aku sudah dua tahun duduk di sini.'),
          dia('Sebentar. Itu boleh juga.'),
        ],
      },
      {
        judul: 'Hari sidang',
        isi: [
          dia('Judulnya disetujui! "Ekonomi Warung Malam". Sidangnya minggu ini.'),
          kamu('Hebat! Ada yang bisa aku bantu?'),
          dia('Dosen pengujiku tiga orang, semuanya ngantukan. Kalau mereka ngantuk, nilaiku ikut tidur.'),
          kamu('Berarti butuh kopi.'),
          dia('Butuh kopi yang banyak.'),
        ],
        pesanan: { menu: 'kopi', n: 10, hadiah: 150_000, acara: 'Sidang Neng Sari' },
      },
      {
        judul: 'Sarjana warung',
        isi: [
          dia('LULUS!'),
          kamu('Serius? Nilainya?'),
          dia('A! Penguji yang paling galak sampai nanya alamat warungmu.'),
          kamu('Terus sekarang kamu nggak ke sini lagi dong, kan sudah lulus.'),
          dia('Ke sini lagi. Tapi sekarang aku duduk tanpa laptop. Aneh, ya, rasanya lega banget.'),
          dia('Namamu aku tulis di halaman terima kasih. Di atas nama dosenku. Jangan bilang-bilang.'),
        ],
      },
    ],
  },
  {
    id: 'anakKos',
    bab: [
      {
        judul: 'Es teh dua jam',
        isi: [
          dia('Maaf, ya, aku duduknya lama. Di kos panas.'),
          kamu('Nggak apa-apa. Es tehnya dari tadi nggak habis-habis.'),
          dia('Kalau habis kan aku harus pesan lagi. Kalau pesan lagi, besok aku nggak makan.'),
          kamu('Ya sudah, duduk aja dulu.'),
        ],
      },
      {
        judul: 'Lamaran ke-30',
        isi: [
          dia('Hari ini aku kirim lamaran kerja yang ketiga puluh.'),
          kamu('Yang dua puluh sembilan gimana?'),
          dia('Dua puluh delapan nggak dibalas. Yang satu dibalas, ternyata salah kirim.'),
          kamu('Nih, gorengan. Nggak usah bayar.'),
          dia('Aku catat, ya. Nanti kalau sudah kerja, aku traktir satu warung.'),
          kamu('Aku juga catat.'),
        ],
      },
      {
        judul: 'Hari pertama',
        isi: [
          dia('Aku keterima! Kantornya kecil, tapi ada AC-nya!'),
          kamu('Akhirnya! Mulai kapan?'),
          dia('Besok. Gajinya belum turun, tapi janji tetap janji.'),
          dia('Siapin es teh buat satu warung. Aku bayar pakai gaji pertama.'),
          kamu('Kalau kamu dipecat sebelum gajian?'),
          dia('Jangan gitu, dong.'),
        ],
        pesanan: { menu: 'esTeh', n: 15, hadiah: 150_000, acara: 'Traktiran Aldi' },
      },
      {
        judul: 'Lunas',
        isi: [
          dia('Lihat catatanku. "Traktir satu warung", sudah aku coret.'),
          kamu('Aku juga sudah coret punyaku.'),
          dia('Kamu beneran nyatat?'),
          kamu('Enggak. Tapi aku tahu kamu bakal bayar.'),
          dia('Besok aku pesan nasi goreng. Pakai telur. Dua!'),
          dia('Tapi duduknya tetap dua jam, ya.'),
        ],
      },
    ],
  },
  {
    id: '8',
    bab: [
      {
        judul: 'Ketukan meja',
        isi: [
          dia('Dengar, deh. Tuk tuk, cring, tuk. Enak, kan?'),
          kamu('Itu bunyi apa?'),
          dia('Bunyi dapurmu. Wajan sama sendok. Dari tadi aku rekam.'),
          kamu('Buat apa?'),
          dia('Buat lagu. Bandku personelnya empat, lagunya baru satu.'),
        ],
      },
      {
        judul: 'Tinggal bertiga',
        isi: [
          dia('Drummer kami keluar. Katanya musik nggak ada masa depannya.'),
          kamu('Terus kalian gimana?'),
          dia('Latihan jalan terus. Drumnya sementara aku ganti galon.'),
          kamu('Bunyinya gimana?'),
          dia('Kayak galon.'),
          kamu('Coba ajak Bang Jarwo. Dia hafal semua lagu sejak tahun delapan puluhan.'),
          dia('Pengamen yang senarnya tali pancing itu? Wah. Boleh juga.'),
        ],
      },
      {
        judul: 'Manggung',
        isi: [
          dia('Kami dipanggil manggung! Panggung beneran, ada lampunya!'),
          kamu('Serius? Di mana?'),
          dia('Di lapangan kecamatan. Bang Jarwo sudah latihan dari subuh.'),
          dia('Masalahnya satu. Kami nggak bisa main kalau lapar, dan krunya banyak.'),
          kamu('Mie goreng?'),
          dia('Mie goreng. Itu kan lagu andalan kami.'),
        ],
        pesanan: { menu: 'mieGoreng', n: 12, hadiah: 170_000, acara: 'Konser Jojo' },
      },
      {
        judul: 'Jam Sebelas',
        isi: [
          dia('Satu lapangan nyanyi bareng! "Mie goreng jam sebelas, hati yang lapar jadi waras!"'),
          kamu('Itu beneran liriknya?'),
          dia('Bang Jarwo yang nulis. Dia nangis di belakang panggung, katanya kena asap.'),
          kamu('Terus drummer yang dulu?'),
          dia('Minta balik. Aku bilang, posisinya sudah diisi galon.'),
          dia('Lagunya mau direkam. Bunyi pembukanya tetap wajan kamu.'),
        ],
      },
    ],
  },
  {
    id: '10',
    bab: [
      {
        judul: 'Sebelum jaga',
        isi: [
          dia('Lima belas menit lagi aku masuk. Cepat sedikit, ya, hehe.'),
          kamu('Jaga sampai pagi lagi?'),
          dia('Iya. Di puskesmas cuma berdua. Yang satu takut jarum.'),
          kamu('Perawat takut jarum?'),
          dia('Makanya aku yang selalu dipanggil.'),
        ],
      },
      {
        judul: 'Malam yang panjang',
        isi: [
          dia('Tadi malam ada ibu melahirkan. Listriknya mati pas di tengah-tengah.'),
          kamu('Terus gimana?'),
          dia('Bapaknya pegang senter. Tangannya gemetar, cahayanya ke mana-mana.'),
          kamu('Selamat semua?'),
          dia('Selamat. Bayinya perempuan. Dikasih nama Cahaya.'),
          dia('Habis itu aku duduk di tangga, pengen banget makan nasi goreng. Tapi warungmu sudah tutup.'),
        ],
      },
      {
        judul: 'Satu puskesmas',
        isi: [
          dia('Minggu ini ada imunisasi massal. Semua petugas masuk, nggak ada yang sempat pulang.'),
          kamu('Makannya gimana?'),
          dia('Biasanya biskuit. Kemarin biskuitnya juga habis.'),
          kamu('Kasih tahu aku jumlah orangnya.'),
          dia('Kamu nggak harus, lho.'),
          kamu('Jumlah orangnya, Mbak.'),
        ],
        pesanan: { menu: 'nasiGoreng', n: 10, hadiah: 160_000, acara: 'Puskesmas Mbak Tika' },
      },
      {
        judul: 'Pagi',
        isi: [
          dia('Dua ratus tiga puluh anak, selesai semua. Yang nangis cuma dua ratus dua puluh sembilan.'),
          kamu('Yang satu hebat.'),
          dia('Yang satu lagi makan nasi gorengmu. Nggak sadar sudah disuntik.'),
          kamu('Ha! Terus teman Mbak yang takut jarum?'),
          dia('Sudah berani. Katanya habis lihat anak itu, dia malu.'),
          dia('Malam ini aku libur. Pertama kalinya aku makan di sini nggak lihat jam.'),
        ],
      },
    ],
  },
]

/** Pesanan dari bab ketiga yang sedang dikerjakan. */
export interface Pesanan {
  dari: string
  menu: MenuId
  n: number
  sudah: number
  hadiah: number
  acara: string
}

export interface KemajuanCerita {
  album: Record<string, number>
  /** Berapa bab yang sudah dibaca dari tiap orang. */
  cerita: Record<string, number>
  acara: Pesanan | null
}

export const infoCerita = (id: string) => CERITA.find((c) => c.id === id)
export const ceritaTamat = (s: Pick<KemajuanCerita, 'cerita'>) => CERITA.filter((c) => (s.cerita[c.id] ?? 0) >= c.bab.length).length

/** Siapa yang ngobrol malam ini. Cuma yang tadi mampir, dan paling banyak satu orang semalam. */
export function ceritaMalam(s: KemajuanCerita, hadir: readonly string[]): { id: string; bab: number } | null {
  const bisa = CERITA.flatMap((c) => {
    const bab = s.cerita[c.id] ?? 0
    const b = c.bab[bab]
    if (!b || !hadir.includes(c.id) || (s.album[c.id] ?? 0) < SYARAT_BAB[bab]! || s.acara?.dari === c.id || (b.pesanan && s.acara)) return []
    return [{ id: c.id, bab }]
  })
  // Yang pesanannya baru beres didahulukan, lalu yang ceritanya paling sedikit.
  return bisa.find((x) => x.bab === 3) ?? bisa.sort((a, b) => a.bab - b.bab)[0] ?? null
}

/** Selesai membaca satu bab. Membaca ulang tidak mengubah apa-apa. */
export function bacaBab<T extends KemajuanCerita>(s: T, id: string, bab: number): T {
  const b = infoCerita(id)?.bab[bab]
  if (!b || (s.cerita[id] ?? 0) !== bab) return s
  return { ...s, cerita: { ...s.cerita, [id]: bab + 1 }, acara: b.pesanan ? { ...b.pesanan, dari: id, sudah: 0 } : s.acara }
}

export const targetAcara = (a: Pesanan): Target => ({ jenis: 'jual', menu: a.menu, n: a.n, sudah: a.sudah, hadiah: a.hadiah, teks: `${a.acara}: ${infoMenu[a.menu].nama}`, acara: true })

/** Cicilan pesanan sesudah warung tutup. Null kalau sudah beres. */
export function majukanAcara(a: Pesanan | null, terjual: Partial<Record<MenuId, number>>, beres: boolean): Pesanan | null {
  if (!a || beres) return null
  return { ...a, sudah: Math.min(a.n, a.sudah + (terjual[a.menu] ?? 0)) }
}
