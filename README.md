# Warung Rush

Game web 3D melayani pembeli di warung pinggir jalan, malam hari habis hujan. Semua model dan tekstur dibuat lewat kode, tanpa file aset dari luar.

## Menjalankan

Butuh Node.js 20.19+ atau 22.12+.

```bash
npm install
npm run dev      # mode pengembangan
npm run build    # cek tipe + build ke dist/
npm run preview  # coba hasil build
```

Buka alamat `Local` di laptop. Untuk HP, sambungkan ke Wi-Fi yang sama lalu buka alamat `Network` yang muncul di terminal.

## Isi folder

| Lokasi | Isi |
| --- | --- |
| `src/config.ts` | Menu, harga, kamera, dan setelan grafis |
| `src/lib` | Acak ber-seed dan noise |
| `src/store` | State Zustand |
| `src/three/textures` | Generator tekstur PBR (albedo, normal, ORM) |
| `src/three/geometry` | Pembuat model prosedural, tanpa React |
| `src/three/scene` | Komponen React Three Fiber |
| `src/ui` | Layar HTML di atas canvas |

## Tahapan

- [x] 1. Warung, kamera, satu pembeli, procedural geometry, PBR texture
- [ ] 2. Refleksi, bloom, volumetric light, color grading, preset grafis
- [ ] 3. Inti permainan
- [ ] 4. Hari, toko upgrade, skor tertinggi
- [ ] 5. Animasi, suara, tes, optimasi

`three` ditahan di 0.187 karena `postprocessing` 6.39 baru mendukung three di bawah 0.188.
