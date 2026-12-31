import { useState } from 'react'
import { LOKASI, type LokasiId } from '../config'
import { bisaDitinggal, setoranCabang, warungBelumMentok } from '../game/hari'
import { pindahLokasi, useGame } from '../store/game'
import { Syarat } from './LayarToko'
import { rupiah } from './rupiah'

/** Pilih mau jualan di mana hari ini, atau beli cabang baru. */
export function DaftarCabang() {
  const s = useGame((g) => g.simpanan)
  const belum = warungBelumMentok(s)
  const [yakin, setYakin] = useState<LokasiId | null>(null)
  return (
    <section className="mb-5">
      <h2 className="font-judul text-xl">Cabang</h2>
      <p className="mt-0.5 mb-2 text-base leading-5">Cabang yang kamu tinggal tetap setor uang tiap hari, asal punya pelayan, kasir, dan koki. Cabang baru bisa dibeli kalau semua upgrade di warung yang sudah ada penuh, termasuk ruko.</p>
      <ul className="grid gap-2 @3xl:grid-cols-3">
        {(Object.keys(LOKASI) as LokasiId[]).map((id) => {
          const l = LOKASI[id]
          const disini = id === s.lokasi
          const tingkat = disini ? s.upgrade : s.cabang[id]
          const kurang = l.harga - s.uang
          const tombol = 'h-11 w-full rounded-xl px-3 text-base font-extrabold'
          return (
            <li key={id} className="flex flex-col rounded-2xl bg-krem p-3 text-malam">
              <h3 className="text-lg leading-6 font-extrabold">{l.nama}</h3>
              <p className="flex-1 text-base leading-5">{l.teks}</p>
              {tingkat && (
                <p className="mt-1 text-base leading-5 font-bold text-[#14693a]">
                  {bisaDitinggal(tingkat) ? `Setoran ${rupiah(setoranCabang(tingkat, id))} per hari kalau ditinggal` : <span className="text-[#a8261a]">Belum bisa jalan sendiri</span>}
                </p>
              )}
              <div className="mt-2">
                {disini ? (
                  <p className={`${tombol} grid place-items-center bg-malam/10`}>Kamu jualan di sini</p>
                ) : tingkat ? (
                  <button type="button" onClick={() => pindahLokasi(id)} className={`${tombol} bg-malam text-krem`}>
                    Jualan di sini hari ini
                  </button>
                ) : belum.length ? (
                  <>
                    <Syarat awal={`Penuhi dulu ${LOKASI[belum[0]!.lokasi].nama}:`} daftar={belum[0]!.kurang} />
                    <button type="button" disabled className={`${tombol} mt-1.5 bg-malam/12 tabular-nums text-malam/60`}>
                      {rupiah(l.harga)}
                    </button>
                  </>
                ) : yakin === id && kurang <= 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setYakin(null)
                      pindahLokasi(id)
                    }}
                    className={`${tombol} bg-[#1d7a45] text-krem`}
                  >
                    Yakin, beli dan pindah
                  </button>
                ) : (
                  <button type="button" disabled={kurang > 0} onClick={() => setYakin(id)} className={`${tombol} bg-jingga tabular-nums disabled:bg-malam/12 disabled:text-malam/60`}>
                    {kurang > 0 ? `${rupiah(l.harga)}, kurang ${rupiah(kurang)}` : `Beli ${rupiah(l.harga)}`}
                  </button>
                )}
                {yakin === id && !belum.length && kurang <= 0 && <p className="mt-1.5 text-base leading-5">Warungnya mulai kecil lagi. Resep ikut pindah, tapi nampan, sandal, dan karyawan mulai dari awal.</p>}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
