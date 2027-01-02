# Warung Rush

Game web 3D membangun warung pinggir jalan, malam hari habis hujan. Kamu pemiliknya: jalan pakai joystick, terima pesanan, masak, antar ke meja, lalu bereskan. Tiap hari paling ramai di tengah, lalu warung tutup dan keluar rekap penghasilan. Untungnya dipakai beli karyawan dan upgrade, sampai jadi ruko dan buka cabang. Tiap hari suasananya beda (hujan, nobar, festival), ada target harian, kejadian dadakan, dan ojek online. Langganan punya cerita sendiri yang terbuka sedikit demi sedikit, dan kalau ketiga warung sudah penuh ada Lomba Kuliner Kota. Tidak ada game over. Semua model dan tekstur dibuat lewat kode, tanpa file aset dari luar.

## Menjalankan

Butuh Node.js 20.19+ atau 22.12+.

```bash
npm install
npm run dev      # mode pengembangan
npm run build    # cek tipe + build ke dist/
npm run preview  # coba hasil build
npm test         # tes logika permainan
```

Permainan selalu landscape: kalau HP dipegang tegak, layarnya otomatis tampil miring. Bisa dipegang dari dua sisi, ada juga tombol Balik layar di menu dan Setting. Kontrol HP: jempol kiri untuk jalan, geser layar untuk memutar kamera, tombol oranye untuk aksi. Di laptop: WASD atau panah, geser mouse, lalu E atau spasi.

Buka alamat `Local` di laptop. Untuk HP, sambungkan ke Wi-Fi yang sama lalu buka alamat `Network` yang muncul di terminal.

Progres disimpan di browser. Lewat Setting, progres bisa disalin jadi kode lalu dipulihkan di HP atau alamat lain.

## Menaruh di internet

Hasil build cuma berkas statis, tanpa server dan tanpa kunci rahasia. Di Vercel tinggal impor repo ini, setelannya sudah ada di `vercel.json` termasuk header keamanannya. Pastikan Production Branch menunjuk ke branch yang berisi kode game. Dari alamat HTTPS, game bisa dipasang di layar utama HP dan dibuka tanpa internet (`public/manifest.webmanifest` dan `src/sw.js`).

## Isi folder

| Lokasi | Isi |
| --- | --- |
| `src/config.ts` | Menu, harga, pencapaian, isi album, hiasan, kamera, dan setelan grafis |
| `src/game` | Logika permainan murni: simulasi, suasana dan target harian, celoteh, cerita langganan, lomba, pencapaian, album, hiasan, denah, pencari jalan, masukan |
| `src/audio` | Efek suara, celoteh, suasana malam, dan musik dari Web Audio, tanpa file |
| `src/lib` | Acak ber-seed dan noise |
| `src/store` | State Zustand, simpanan, dan kode simpanan |
| `src/three/textures` | Generator tekstur PBR (albedo, normal, ORM) |
| `src/three/geometry` | Pembuat model prosedural, tanpa React |
| `src/three/orang` | Karakter bertulang dan gerakannya |
| `src/three/efek` | Pantulan lantai, glow, cahaya di udara, asap, hujan, warna akhir |
| `src/three/scene` | Komponen React Three Fiber |
| `src/ui` | Layar HTML di atas canvas |
| `public` | Ikon dan manifest untuk dipasang di HP |

## Tahapan

- [x] 1. Warung, model prosedural, tekstur PBR
- [x] 2. Dunia orang ketiga dan permainan inti (dikerjakan sendiri)
- [x] 3. Sistem hari dan rekap, karyawan, upgrade, meja tambahan, menu baru, simpan otomatis
- [x] Tambahan: keramaian lewat upgrade promosi, selalu landscape, menu setting
- [x] Tambahan: toko bisa dibuka kapan saja, upgrade berlaku mulai besok
- [x] 4. Refleksi, bloom, cahaya volumetrik, asap, color grading, dan efeknya per preset grafis
- [x] 5. Animasi, suara dan musik, menu utama, cara main, tes
- [x] Tambahan: suasana dan ramalan harian, sifat pembeli, target harian, kejadian dadakan, ojek online, ruko dan cabang
- [x] Tambahan: layar ramai dirapikan, koleksi pencapaian, album pelanggan, hias warung
- [x] Tambahan: rambut dan muka tiap orang dirapikan dan dibedakan, ekspresi mulut, batas kecepatan gambar supaya HP lebih adem
- [x] Tambahan: gang di kedua ujung jalan, poster di rolling door, material ringan untuk grafis Rendah dan Sedang
- [x] Tambahan: ruko dua lantai dengan perabot baru, gang kampung, layar bisa dibalik, karyawan urut kedatangan, batas 60 atau 90 FPS
- [x] Tambahan: nampan pelayan ikut upgrade, hari selesai setelah meja bersih, gang dimundurkan ke belakang deretan toko, ujung jalan pantai jadi saung dan jalan setapak
- [x] Tambahan: wedang jahe, menu khas tiap cabang, koki menghadap pembeli, dapur ruko dengan loket, ujung jalan stasiun, celoteh orang, dikunci 60 FPS
- [x] Rasa: wajan melambung, piring loncat dan melenting, koin terbang ke kotak uang, nada sajian beruntun, kertas warna-warni waktu target beres, getar HP
- [x] Tambahan: salin dan pulihkan simpanan, cerita langganan, Lomba Kuliner Kota, bisa dipasang di HP dan dibuka tanpa internet

`three` ditahan di 0.187 karena `postprocessing` 6.39 baru mendukung three di bawah 0.188.
