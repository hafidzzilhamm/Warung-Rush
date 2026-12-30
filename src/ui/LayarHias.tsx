import { HIASAN, PENCAPAIAN, SLOT_HIAS, type Hiasan } from '../config'
import { punyaHiasan } from '../game/koleksi'
import { bukaBuku, hias, useGame } from '../store/game'
import { Gulir } from './Gulir'
import { rupiah } from './rupiah'

function Contoh({ warna }: { warna: string[] }) {
  return (
    <span className="flex size-10 shrink-0 overflow-hidden rounded-xl border-2 border-malam/25" aria-hidden>
      {warna.map((w) => (
        <span key={w} className="h-full flex-1" style={{ backgroundColor: w }} />
      ))}
    </span>
  )
}

function Barang({ h }: { h: Hiasan }) {
  const s = useGame((g) => g.simpanan)
  const coba = useGame((g) => g.coba === h.id)
  const punya = punyaHiasan(h, s)
  const pajangan = h.slot === 'pajangan'
  const dipakai = pajangan ? s.hias.pajangan.includes(h.id) : s.hias.pakai[h.slot as Exclude<Hiasan['slot'], 'pajangan'>] === h.id
  const kurang = h.harga - s.uang
  const syarat = h.dari && !punya ? PENCAPAIAN.find((p) => p.id === h.dari) : undefined
  const pilih = () => {
    useGame.setState({ sorot: h.id })
    // Yang sudah punya langsung dipasang. Yang belum, dilihat dulu di warungnya.
    if (punya) hias(h.id)
    else useGame.setState({ coba: coba ? null : h.id })
  }
  return (
    <li className={`overflow-hidden rounded-2xl bg-krem text-malam ${coba ? 'ring-4 ring-jingga' : dipakai ? 'ring-4 ring-[#2f9e63]' : ''}`}>
      <button type="button" onClick={pilih} aria-pressed={dipakai || coba} className="flex min-h-15 w-full items-center gap-3 px-3 py-2 text-left active:bg-malam/8">
        <Contoh warna={h.warna} />
        <span className="min-w-0 flex-1">
          <span className="block text-lg leading-6 font-extrabold">{h.nama}</span>
          {syarat && <span className="block text-base leading-5">Hadiah pencapaian "{syarat.judul}"</span>}
        </span>
        <span className={`shrink-0 text-base font-extrabold ${dipakai ? 'text-[#14693a]' : ''}`}>{dipakai ? (pajangan ? 'Lepas' : 'Dipakai') : punya ? (pajangan ? 'Pasang' : 'Pakai') : syarat ? 'Terkunci' : rupiah(h.harga)}</span>
      </button>
      {coba && !punya && (
        <div className="px-3 pb-3">
          {syarat ? (
            <p className="text-base leading-5 font-semibold">{syarat.teks} dulu buat dapat ini.</p>
          ) : (
            <button type="button" disabled={kurang > 0} onClick={() => hias(h.id)} className="font-judul h-12 w-full rounded-xl bg-jingga text-base shadow-[0_4px_0_#9c3c06] transition-[box-shadow,translate] active:translate-y-1 active:shadow-none disabled:bg-malam/12 disabled:text-malam/60 disabled:shadow-none">
              {kurang > 0 ? `Kurang ${rupiah(kurang)}` : 'Beli dan pasang'}
            </button>
          )}
        </div>
      )}
    </li>
  )
}

/** Hias warung. Bagian kiri layar dibiarkan kosong supaya perubahannya langsung kelihatan. */
export function LayarHias() {
  const slot = useGame((s) => s.slotHias)
  const uang = useGame((s) => s.simpanan.uang)
  return (
    <section className="absolute inset-0 z-12 flex justify-end" aria-label="Hias warung">
      <div className="pointer-events-none flex flex-1 flex-col items-start justify-between pt-[max(16px,var(--aman-atas))] pb-[max(20px,var(--aman-bawah))] pl-[max(16px,var(--aman-kiri))]">
        <div>
          <h1 className="font-judul text-3xl leading-8 text-kuning [paint-order:stroke] [-webkit-text-stroke:7px_#0b1230]">Hias warung</h1>
          <p className="font-judul mt-2 w-fit rounded-full bg-malam/80 px-3 py-1 text-lg tabular-nums">{rupiah(uang)}</p>
        </div>
        <button type="button" onClick={() => bukaBuku(null)} className="font-judul pointer-events-auto h-14 rounded-2xl bg-jingga px-8 text-lg text-malam shadow-[0_5px_0_#9c3c06] transition-[box-shadow,translate] active:translate-y-1 active:shadow-none">
          Selesai
        </button>
      </div>
      <div className="flex w-[52%] max-w-120 flex-col bg-malam/88 pr-[max(14px,var(--aman-kanan))] pl-3.5">
        <div className="grid grid-cols-3 gap-1.5 pt-[max(12px,var(--aman-atas))] pb-2.5" role="group" aria-label="Jenis hiasan">
          {SLOT_HIAS.map((s) => (
            <button key={s.id} type="button" aria-pressed={slot === s.id} onClick={() => useGame.setState({ slotHias: s.id, coba: null, sorot: null })} className={`h-11 rounded-xl text-base font-bold ${slot === s.id ? 'bg-krem text-malam' : 'bg-krem/14 active:bg-krem/30'}`}>
              {s.nama}
            </button>
          ))}
        </div>
        <Gulir key={slot} className="min-h-0 flex-1 px-1 pt-1 pb-[max(20px,var(--aman-bawah))]">
          <ul className="grid gap-2.5">
            {HIASAN.filter((h) => h.slot === slot).map((h) => (
              <Barang key={h.id} h={h} />
            ))}
          </ul>
          <p className="mt-3 text-base leading-5">Hiasan cuma mengubah tampilan, dan ikut ke semua cabangmu.</p>
        </Gulir>
      </div>
    </section>
  )
}
