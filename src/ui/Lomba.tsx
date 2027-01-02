import { LOKASI, LOMBA } from '../config'
import { babakLomba, syaratLomba } from '../game/lomba'
import { bukaTamat, ikutLomba, useGame } from '../store/game'
import { rupiah } from './rupiah'

const JUARA = LOMBA.babak.length

/** Undangan lomba di layar persiapan. Sebelum semua warung penuh, ini cuma jadi tujuan akhir. */
export function KartuLomba() {
  const s = useGame((g) => g.simpanan)
  const { penuh, semua, boleh } = syaratLomba(s)
  const b = babakLomba(s.lomba, s.lokasi)
  const juara = s.lomba >= JUARA
  const { poin } = LOMBA
  return (
    <section className="mb-5 rounded-2xl bg-kuning p-4 text-malam">
      <h2 className="font-judul text-xl leading-7">Lomba Kuliner Kota</h2>
      {!boleh ? (
        <p className="text-base leading-5">
          Tiga babak lawan warung paling terkenal di kota. Undangannya datang kalau ketiga warungmu sudah penuh, sekarang baru {penuh} dari {semua}.
        </p>
      ) : (
        <>
          <p className="text-lg leading-6 font-extrabold">
            {b.nama}: lawan {b.lawan}
          </p>
          <p className="mt-1 text-base leading-5 italic">“{b.ejekan}”</p>
          <p className="mt-2 text-base leading-5">
            Kamu butuh {b.poin} poin di {LOKASI[b.lokasi].nama.toLowerCase()}. Tiap pembeli {poin.dilayani} poin, ditambah {poin.cepat} kalau cepat. Ojek {poin.ojek} poin, dan yang kabur mengurangi {-poin.kabur}. Hadiahnya {rupiah(b.hadiah)}. Kalau kalah, besok boleh coba lagi.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={ikutLomba} className="h-12 rounded-xl bg-malam px-5 text-lg font-extrabold text-krem">
              Ikut lomba hari ini
            </button>
            {juara && (
              <button type="button" onClick={bukaTamat} className="h-12 rounded-xl bg-malam/12 px-4 text-base font-bold">
                Lihat piala
              </button>
            )}
          </div>
        </>
      )}
    </section>
  )
}

function BarisPoin({ nama, poin, maks, warna }: { nama: string; poin: number; maks: number; warna: string }) {
  return (
    <div>
      <p className="flex justify-between gap-2 text-[15px] leading-5 font-bold">
        <span className="truncate">{nama}</span>
        <span className="tabular-nums">{poin}</span>
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-krem/20">
        <div className={`h-full origin-left rounded-full transition-transform ${warna}`} style={{ transform: `scaleX(${Math.min(1, poin / maks)})` }} />
      </div>
    </div>
  )
}

/** Papan poin di hari lomba, di tempat target harian. */
export function PapanLomba() {
  const l = useGame((s) => s.lomba)
  if (!l) return null
  const maks = Math.max(l.target, l.poin)
  return (
    <div className="w-52 shrink-0 self-start rounded-xl bg-malam/75 px-2.5 py-1.5" role="group" aria-label={`${l.nama}, butuh ${l.target} poin`}>
      <BarisPoin nama="Kamu" poin={l.poin} maks={maks} warna={l.poin >= l.poinLawan ? 'bg-[#7dffa6]' : 'bg-jingga'} />
      <BarisPoin nama={l.lawan} poin={l.poinLawan} maks={maks} warna="bg-[#ff6a5a]" />
    </div>
  )
}
