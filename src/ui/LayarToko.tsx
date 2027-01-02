import { LOKASI, UPGRADE, type Upgrade } from '../config'
import { syaratLomba } from '../game/lomba'
import { berikutnya, syaratRuko, upgradeDi } from '../game/upgrade'
import { beli, bukaBuku, bukaTokoHariIni, bukaWarung, useGame } from '../store/game'
import { DaftarCabang } from './DaftarCabang'
import { Persiapan } from './DaftarTarget'
import { Lembar } from './Lembar'
import { KartuLomba } from './Lomba'
import { TombolSetelan } from './TombolSetelan'
import { rupiah } from './rupiah'

const KELOMPOK = [...new Set(UPGRADE.map((u) => u.kelompok))]

/** Yang masih harus dilengkapi. Kalau kebanyakan, sisanya cukup jumlahnya. */
export function Syarat({ awal, daftar }: { awal: string; daftar: Upgrade[] }) {
  const sebut = daftar.length > 4 ? daftar.slice(0, 3) : daftar
  return (
    <p className="text-base leading-5 font-bold text-[#a8261a]">
      {awal} {sebut.map((u) => u.nama).join(', ')}
      {daftar.length > sebut.length && `, dan ${daftar.length - sebut.length} lagi`}
    </p>
  )
}

function Barang({ u }: { u: Upgrade }) {
  const uang = useGame((s) => s.uang)
  const upgrade = useGame((s) => s.upgrade)
  const lokasi = useGame((s) => s.simpanan.lokasi)
  // Dibeli waktu warungnya sedang buka.
  const besok = useGame((s) => s.layar === 'main' && (s.upgrade[u.id] ?? 0) > (s.simpanan.upgrade[u.id] ?? 0))
  const punya = upgrade[u.id] ?? 0
  const t = berikutnya(u.id, upgrade, lokasi)
  const kurang = t ? t.harga - uang : 0
  // Ruko baru terbuka setelah semua upgrade lain mentok.
  const syarat = t && u.id === 'ruko' ? syaratRuko(upgrade, lokasi) : []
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
        {besok && <p className="text-base leading-5 font-bold text-[#14693a]">Sudah dibeli, aktif mulai besok</p>}
        {syarat.length > 0 && <Syarat awal="Penuhi dulu:" daftar={syarat} />}
        {t && kurang > 0 && !syarat.length && <p className="text-base leading-5 font-bold text-[#a8261a]">Kurang {rupiah(kurang)}</p>}
      </div>
      {t ? (
        <button
          type="button"
          disabled={kurang > 0 || syarat.length > 0}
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

/** Belanja sebelum warung buka atau di tengah hari. Belanjaannya dicatat sebagai pengeluaran hari itu. */
export function LayarToko() {
  const lokasi = useGame((s) => s.simpanan.lokasi)
  const hari = useGame((s) => s.simpanan.hari)
  const uang = useGame((s) => s.uang)
  const belanja = useGame((s) => s.belanja)
  const baru = useGame((s) => s.simpanan.baru.length)
  const sedangMain = useGame((s) => s.layar === 'main')
  const bolehLomba = useGame((s) => syaratLomba(s.simpanan).boleh)
  return (
    <Lembar
      judul={sedangMain ? 'Toko upgrade' : `Persiapan Hari ${hari}`}
      tombol={sedangMain ? 'Lanjut main' : `Buka warung Hari ${hari}`}
      onTombol={sedangMain ? () => bukaTokoHariIni(false) : () => bukaWarung()}
      pojok={!sedangMain && <TombolSetelan />}
      kepala={
        <>
        {sedangMain && <p className="mb-2 text-lg leading-6 font-semibold text-[#ffd9a8]">Yang kamu beli sekarang baru aktif di Hari {hari + 1}.</p>}
        {!sedangMain && <p className="mb-2 text-lg leading-6 font-semibold text-[#ffd9a8]">{LOKASI[lokasi].nama}</p>}
        <dl aria-live="polite">
          <dt className="text-lg leading-6 font-semibold">Uang kamu</dt>
          <dd className="font-judul text-3xl leading-10 text-kuning tabular-nums">{rupiah(uang)}</dd>
          <dt className="mt-2 text-lg leading-6 font-semibold">Belanja</dt>
          <dd className="font-judul text-2xl leading-8 tabular-nums">{rupiah(-belanja)}</dd>
        </dl>
        </>
      }
    >
      {!sedangMain && (
        <div className="mb-3 grid grid-cols-2 gap-2 pt-1.5">
          <button type="button" onClick={() => bukaBuku('hias')} className="h-12 rounded-xl bg-krem/16 text-lg font-bold active:bg-krem/30">
            Hias warung
          </button>
          <button type="button" onClick={() => bukaBuku('pencapaian')} aria-label={baru ? `Koleksi, ${baru} baru` : 'Koleksi'} className="relative h-12 rounded-xl bg-krem/16 text-lg font-bold active:bg-krem/30">
            Koleksi
            {baru > 0 && <span className="absolute -top-1.5 right-0 min-w-6 rounded-full bg-[#b52a1c] px-1.5 text-sm leading-6 tabular-nums">{baru}</span>}
          </button>
        </div>
      )}
      {!sedangMain && bolehLomba && <KartuLomba />}
      {!sedangMain && <Persiapan />}
      {KELOMPOK.map((k) => (
        <section key={k} className="mb-5">
          <h2 className="font-judul mb-2 text-xl">{k}</h2>
          <ul className="grid gap-2 @3xl:grid-cols-2">
            {upgradeDi(lokasi).filter((u) => u.kelompok === k).map((u) => (
              <Barang key={u.id} u={u} />
            ))}
          </ul>
        </section>
      ))}
      {!sedangMain && <DaftarCabang />}
      {!sedangMain && !bolehLomba && <KartuLomba />}
    </Lembar>
  )
}
