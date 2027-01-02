import type { MenuId } from '../config'
import { tutupCara, useGame } from '../store/game'
import { useSetelan } from '../store/setelan'
import { Lembar } from './Lembar'

const LANGKAH: { judul: string; isi: string; menu: MenuId }[] = [
  { judul: 'Terima pesanan', isi: 'Pembeli antre di kasir. Berdiri di belakang meja kasir, lalu tekan tombol oranye. Mereka langsung bayar.', menu: 'kopi' },
  { judul: 'Masak', isi: 'Nasi, mie, bakso, dan menu bakaran dimasak dulu. Gorengan dan minuman tinggal ambil.', menu: 'nasiGoreng' },
  { judul: 'Antar ke meja', isi: 'Bawa beberapa makanan sekaligus di nampan. Nomor mejanya ada di kartu pesanan.', menu: 'gorengan' },
  { judul: 'Bereskan meja', isi: 'Piring kotor harus diangkat dulu sebelum mejanya bisa dipakai lagi.', menu: 'mieGoreng' },
]

export function LayarCara() {
  const mulai = useGame((s) => s.cara === 'mulai')
  const ikon = useGame((s) => s.ikon)
  const kidal = useSetelan((s) => s.kidal)
  const sentuh = matchMedia('(pointer: coarse)').matches
  const kontrol = sentuh
    ? [
        ['Jalan', `Geser jempol ${kidal ? 'kanan' : 'kiri'} di bagian bawah layar`],
        ['Putar kamera', 'Geser bagian layar yang lain'],
        ['Aksi', `Tombol oranye di ${kidal ? 'kiri' : 'kanan'} bawah`],
      ]
    : [
        ['Jalan', 'WASD atau tombol panah'],
        ['Putar kamera', 'Tahan klik, lalu geser mouse'],
        ['Aksi', 'E atau spasi'],
      ]
  return (
    <Lembar judul="Cara main" tombol={mulai ? 'Mulai Hari 1' : 'Paham'} onTombol={tutupCara} kepala={<p className="text-lg leading-6">Ikuti panah kuning kalau bingung. Itu selalu menunjuk pekerjaan berikutnya.</p>}>
      <ol className="grid gap-2 @xl:grid-cols-2">
        {LANGKAH.map((l, i) => (
          <li key={l.judul} className="flex items-center gap-3 rounded-2xl bg-krem p-3 text-malam">
            {ikon[l.menu] && <img src={ikon[l.menu]} alt="" className="size-14 shrink-0" />}
            <div>
              <h2 className="text-lg leading-6 font-extrabold">
                {i + 1}. {l.judul}
              </h2>
              <p className="text-base leading-5">{l.isi}</p>
            </div>
          </li>
        ))}
      </ol>
      <dl className="mt-3 rounded-2xl bg-krem px-4 py-2 text-malam">
        {kontrol.map(([nama, isi]) => (
          <div key={nama} className="flex gap-3 border-malam/15 py-1.5 not-first:border-t">
            <dt className="w-28 shrink-0 text-base font-extrabold">{nama}</dt>
            <dd className="text-base">{isi}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-lg leading-6">Pembeli yang kelamaan menunggu bakal kabur dan bintangmu turun. Makin tinggi bintangnya, makin sering pembeli datang.</p>
      <h2 className="font-judul mt-4 text-xl">Yang bikin tiap hari beda</h2>
      <ul className="mt-1 grid gap-1.5 text-lg leading-6">
        <li>Cek ramalan sebelum buka. Waktu hujan bakso, kopi, dan wedang jahe laris, tapi ojeknya libur. Waktu nobar pembeli datang rombongan.</li>
        <li>Kerjakan tiga target di kanan atas. Hadiahnya langsung masuk.</li>
        <li>Orang buru-buru cepat kesal tapi tipnya besar. Vlogger bisa menaikkan atau menjatuhkan bintangmu.</li>
        <li>Gas habis, listrik mati, dan kucing cuma bisa kamu yang bereskan. Ojek online juga kamu yang antar.</li>
        <li>Tiap cabang punya menu khas: sate ayam di pinggir jalan, ikan bakar di pantai, roti bakar di stasiun.</li>
        <li>Pesanan di atas layar digabung per meja. Yang sedang kamu bawa ditandai oranye.</li>
        <li>Langganan kadang cerita sesudah warung tutup, dan ada yang minta dimasakkan buat acaranya. Ceritanya bisa dibaca lagi di album.</li>
        <li>Kalau ketiga warungmu sudah penuh, kamu diundang ke Lomba Kuliner Kota.</li>
        <li>Pembeli yang selesai makan masuk album. Pencapaian dan hiasan ada di menu utama dan di persiapan.</li>
      </ul>
      <p className="mt-3 text-lg leading-6">Uangnya dipakai di toko buat karyawan, meja, dan menu baru. Kalau semuanya sudah penuh kamu bisa jadi ruko dengan dapur sendiri dan loket, lalu buka cabang di pantai dan stasiun. Belanja di tengah hari baru aktif besok.</p>
    </Lembar>
  )
}
