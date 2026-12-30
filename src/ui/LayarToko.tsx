import { useState } from 'react'
import { UPGRADE, type Upgrade } from '../config'
import { berikutnya } from '../game/upgrade'
import { beli, bukaWarung, mulaiDariAwal, useGame } from '../store/game'
import { Lembar } from './Lembar'
import { rupiah } from './rupiah'

const KELOMPOK = [...new Set(UPGRADE.map((u) => u.kelompok))]

function Barang({ u }: { u: Upgrade }) {
  const { uang, upgrade } = useGame((s) => s.simpanan)
  const punya = upgrade[u.id] ?? 0
  const t = berikutnya(u.id, upgrade)
  const kurang = t ? t.harga - uang : 0
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-krem p-3 text-malam">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="text-lg leading-6 font-extrabold">{u.nama}</h3>
          <span className="flex gap-1" role="img" aria-label={`Tingkat ${punya} dari ${u.tingkat.length}`}>
            {u.tingkat.map((_, i) => (
              <span key={i} className={`size-2.5 rounded-full ${i < punya ? 'bg-[#d9620a]' : 'bg-malam/18'}`} />
            ))}
          </span>
        </div>
        <p className="text-base leading-5">{t ? t.teks : u.tingkat.length > 1 ? 'Semua tingkat sudah kamu beli' : 'Sudah ada di menu'}</p>
        {t && kurang > 0 && <p className="text-base leading-5 font-bold text-[#a8261a]">Kurang {rupiah(kurang)}</p>}
      </div>
      {t ? (
        <button
          type="button"
          disabled={kurang > 0}
          onClick={() => beli(u.id)}
          aria-label={`Beli ${u.nama} ${rupiah(t.harga)}`}
          className="font-judul h-13 min-w-28 shrink-0 rounded-xl bg-jingga px-3 text-base tabular-nums shadow-[0_4px_0_#9c3c06] transition-[box-shadow,translate] active:translate-y-1 active:shadow-none disabled:bg-malam/12 disabled:text-malam/60 disabled:shadow-none"
        >
          {rupiah(t.harga)}
        </button>
      ) : (
        <p className="min-w-28 shrink-0 text-center text-base font-extrabold text-[#14693a]">Sudah penuh</p>
      )}
    </li>
  )
}

/** Belanja sebelum warung buka. Belanjaannya dicatat sebagai pengeluaran hari itu. */
export function LayarToko() {
  const { hari, uang, belanja } = useGame((s) => s.simpanan)
  const [yakin, setYakin] = useState(false)
  return (
    <Lembar
      judul={`Persiapan Hari ${hari}`}
      tombol={`Buka warung Hari ${hari}`}
      onTombol={bukaWarung}
      kepala={
        <dl className="mt-1 flex justify-between gap-3 text-base leading-6" aria-live="polite">
          <div>
            <dt>Uang kamu</dt>
            <dd className="font-judul text-2xl text-kuning tabular-nums">{rupiah(uang)}</dd>
          </div>
          <div className="text-right">
            <dt>Belanja upgrade</dt>
            <dd className="font-judul text-2xl tabular-nums">{rupiah(-belanja)}</dd>
          </div>
        </dl>
      }
    >
      {KELOMPOK.map((k) => (
        <section key={k} className="mb-5">
          <h2 className="font-judul mb-2 text-xl">{k}</h2>
          <ul className="grid gap-2">
            {UPGRADE.filter((u) => u.kelompok === k).map((u) => (
              <Barang key={u.id} u={u} />
            ))}
          </ul>
        </section>
      ))}
      {yakin ? (
        <div className="rounded-2xl bg-krem/12 p-4">
          <p className="text-lg leading-6 font-semibold">Hapus semua progres dan balik ke Hari 1?</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setYakin(false)} className="h-12 rounded-xl bg-krem text-base font-bold text-malam">
              Nggak jadi
            </button>
            <button type="button" onClick={mulaiDariAwal} className="h-12 rounded-xl bg-[#b52a1c] text-base font-bold">
              Hapus progres
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setYakin(true)} className="h-12 w-full rounded-xl text-base font-semibold underline underline-offset-4">
          Mulai dari awal
        </button>
      )}
    </Lembar>
  )
}
