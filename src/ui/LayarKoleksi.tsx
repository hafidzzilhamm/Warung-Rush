import type { ReactNode } from 'react'
import { AKRAB, KENALAN, PENCAPAIAN, type Kenalan, type Pencapaian } from '../config'
import { infoCerita, SYARAT_BAB } from '../game/cerita'
import { ukur } from '../game/koleksi'
import { infoMenu } from '../game/sim'
import { bacaLagi, bukaBuku, useGame, type Buku } from '../store/game'
import { Lembar } from './Lembar'
import { rupiah } from './rupiah'

const KELOMPOK = [...new Set(PENCAPAIAN.map((p) => p.kelompok))]
const ribuan = (n: number) => n.toLocaleString('id-ID')

function Maju({ kini, n }: { kini: number; n: number }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-malam/15">
      <div className="h-full rounded-full bg-[#d9620a]" style={{ width: `${Math.min(100, (kini / n) * 100)}%` }} />
    </div>
  )
}

function SatuPencapaian({ p }: { p: Pencapaian }) {
  const s = useGame((g) => g.simpanan)
  const buka = s.pencapaian.includes(p.id)
  const kini = Math.min(p.n, ukur(p.ukur, s))
  return (
    <li className={`flex gap-3 rounded-2xl p-3 text-malam ${buka ? 'bg-krem' : 'bg-[#c9c2b8]'}`}>
      <svg viewBox="0 0 48 48" className="size-12 shrink-0" aria-hidden>
        <path d="M14 29 9 45l8-3 5 5 4-14zM34 29l5 16-8-3-5 5-4-14z" fill={buka ? '#c2362a' : '#8f897f'} />
        <circle cx="24" cy="19" r="16.5" fill={buka ? '#f2a81d' : '#a39d93'} />
        <circle cx="24" cy="19" r="12.5" fill={buka ? '#ffd35c' : '#b8b2a7'} />
        {buka ? (
          <path d="M24 10.5l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6-4.5-4.2 6.1-.8z" fill="#b5650a" />
        ) : (
          <path d="M19 18v-3a5 5 0 0 1 10 0v3m-11.5 0h13v8h-13z" fill="none" stroke="#6f6a61" strokeWidth="2.4" strokeLinejoin="round" />
        )}
      </svg>
      <div className="min-w-0 flex-1">
        <h3 className="text-lg leading-6 font-extrabold">
          {p.judul}
          {s.baru.includes(p.id) && <span className="ml-2 rounded-md bg-[#b52a1c] px-1.5 text-sm leading-5 text-krem">Baru</span>}
        </h3>
        <p className="text-base leading-5">{p.teks}</p>
        {buka ? (
          <p className="text-base leading-5 font-bold text-[#14693a]">Hadiah {rupiah(p.hadiah)} sudah masuk</p>
        ) : (
          <>
            <div className="mt-1.5">
              <Maju kini={kini} n={p.n} />
            </div>
            <p className="mt-1 flex justify-between gap-2 text-base leading-5 font-semibold tabular-nums">
              <span>{p.uang ? rupiah(kini) : `${p.ukur === 'bintang' ? kini.toFixed(1) : ribuan(kini)} dari ${ribuan(p.n)}`}</span>
              <span>+{rupiah(p.hadiah)}</span>
            </p>
          </>
        )}
      </div>
    </li>
  )
}

function DaftarPencapaian() {
  return KELOMPOK.map((k) => (
    <section key={k} className="mb-5">
      <h2 className="font-judul mb-2 text-xl">{k}</h2>
      <ul className="grid gap-2 @xl:grid-cols-2">
        {PENCAPAIAN.filter((p) => p.kelompok === k).map((p) => (
          <SatuPencapaian key={p.id} p={p} />
        ))}
      </ul>
    </section>
  ))
}

/** Bab yang sudah dibaca bisa dibuka lagi. */
function DaftarBab({ id, n }: { id: string; n: number }) {
  const baca = useGame((s) => s.simpanan.cerita[id] ?? 0)
  const acara = useGame((s) => (s.simpanan.acara?.dari === id ? s.simpanan.acara : null))
  const bab = infoCerita(id)?.bab
  if (!bab) return null
  const syarat = SYARAT_BAB[baca]
  return (
    <div className="mt-1.5 border-t-2 border-malam/15 pt-1.5">
      {baca > 0 && (
        <ul className="grid gap-1.5">
          {bab.slice(0, baca).map((b, i) => (
            <li key={b.judul}>
              <button type="button" onClick={() => bacaLagi(id, i)} className="min-h-11 w-full rounded-xl bg-[#7a3a08] px-3 py-1.5 text-left text-base leading-5 font-bold text-krem">
                Bab {i + 1}: {b.judul}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-1 text-base leading-5 font-semibold">
        {baca >= bab.length ? 'Ceritanya sudah tamat.' : acara ? `Bereskan dulu ${acara.acara}, baru ${acara.sudah} dari ${acara.n}.` : n < syarat! ? `Bab ${baca + 1} terbuka di kunjungan ke-${syarat}, sekarang baru ${n}.` : `Ada yang mau diceritakan. Tunggu waktu mampir lagi.`}
      </p>
    </div>
  )
}

function SatuKenalan({ k }: { k: Kenalan }) {
  const n = useGame((s) => s.simpanan.album[k.id] ?? 0)
  const foto = useGame((s) => s.potret[k.id])
  const ikon = useGame((s) => (k.favorit ? s.ikon[k.favorit] : undefined))
  return (
    <li className={`flex gap-3 rounded-2xl p-2.5 text-malam ${n ? 'bg-krem' : 'bg-[#c9c2b8]'}`}>
      <div className={`size-24 shrink-0 self-start overflow-hidden rounded-xl ${n ? 'bg-[#f3b866]' : 'bg-malam/20'}`}>
        {foto && <img src={foto} alt="" draggable={false} className={`size-24 ${n ? '' : 'opacity-55 brightness-0'}`} />}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-lg leading-6 font-extrabold">{n ? k.nama : 'Belum kenal'}</h3>
        {n ? (
          <>
            <p className="text-base leading-5">{k.teks}</p>
            {k.favorit && ikon && (
              <p className="flex items-center gap-1 text-base leading-7 font-semibold">
                Suka <img src={ikon} alt="" className="size-7" /> {infoMenu[k.favorit].nama}
              </p>
            )}
            {n >= AKRAB ? (
              <p className="mt-1 border-t-2 border-malam/15 pt-1 text-base leading-5 font-semibold text-[#7a3a08]">{k.cerita}</p>
            ) : (
              <p className="text-base leading-5 font-bold text-[#14693a]">Ketemu {n} dari {AKRAB} kali buat kenal dekat</p>
            )}
            <DaftarBab id={k.id} n={n} />
          </>
        ) : (
          <p className="text-base leading-5">{k.id === 'ojek' ? 'Daftar ojek online dulu di toko.' : k.id === 'kucing' ? 'Usir dia waktu datang.' : k.id === 'pengamen' ? 'Sawer dia waktu datang.' : 'Layani sampai selesai makan.'}</p>
        )}
      </div>
    </li>
  )
}

function Album() {
  return (
    <ul className="grid gap-2 @xl:grid-cols-2">
      {KENALAN.map((k) => (
        <SatuKenalan key={k.id} k={k} />
      ))}
    </ul>
  )
}

function Tab({ id, buku, children }: { id: Buku; buku: Buku; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={id === buku} onClick={() => bukaBuku(id)} className={`flex min-h-12 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-lg leading-6 font-bold ${id === buku ? 'bg-krem text-malam' : 'bg-krem/14 active:bg-krem/30'}`}>
      {children}
    </button>
  )
}

/** Pencapaian dan album pelanggan. */
export function LayarKoleksi({ buku }: { buku: 'pencapaian' | 'album' }) {
  const s = useGame((g) => g.simpanan)
  const kenal = KENALAN.filter((k) => s.album[k.id]).length
  return (
    <Lembar
      judul="Koleksi"
      tombol="Kembali"
      onTombol={() => bukaBuku(null)}
      kunci={buku}
      kepala={
        <div className="grid gap-2">
          <Tab id="pencapaian" buku={buku}>
            Pencapaian <span className="tabular-nums">{s.pencapaian.length}/{PENCAPAIAN.length}</span>
          </Tab>
          <Tab id="album" buku={buku}>
            Album pelanggan <span className="tabular-nums">{kenal}/{KENALAN.length}</span>
          </Tab>
          <p className="text-base leading-5">{buku === 'album' ? 'Layani orangnya sampai selesai makan supaya masuk album.' : 'Hadiahnya langsung masuk waktu warung tutup.'}</p>
        </div>
      }
    >
      {buku === 'album' ? <Album /> : <DaftarPencapaian />}
    </Lembar>
  )
}
