import { useEffect, useRef, useState } from 'react'
import { KENALAN } from '../config'
import { infoCerita } from '../game/cerita'
import { infoMenu } from '../game/sim'
import { selesaiCerita, useGame, type BacaCerita } from '../store/game'
import { Lembar } from './Lembar'
import { rupiah } from './rupiah'

/** Obrolan dengan langganan sesudah warung tutup, satu kalimat tiap tekan tombol. */
export function LayarCerita({ cerita: { id, bab, ulang } }: { cerita: BacaCerita }) {
  const b = infoCerita(id)!.bab[bab]!
  const nama = KENALAN.find((k) => k.id === id)!.nama
  const foto = useGame((s) => s.potret[id])
  const ikon = useGame((s) => (b.pesanan ? s.ikon[b.pesanan.menu] : undefined))
  const [n, setN] = useState(ulang ? b.isi.length : 1)
  const habis = n >= b.isi.length
  const daftar = useRef<HTMLUListElement>(null)
  useEffect(() => {
    if (ulang) return
    const kotak = daftar.current!.closest('.gulir')!
    kotak.scrollTop = kotak.scrollHeight
  }, [n, ulang])
  return (
    <Lembar
      judul={nama}
      tombol={!habis ? 'Lanjut' : ulang ? 'Kembali' : b.pesanan ? 'Siap, aku masakin' : 'Sampai besok'}
      onTombol={() => (habis ? selesaiCerita() : setN(n + 1))}
      pojok={
        !habis && (
          <button type="button" onClick={() => setN(b.isi.length)} className="-mt-1.5 h-11 shrink-0 rounded-xl bg-krem/16 px-3 text-base font-bold active:bg-krem/30">
            Lewati
          </button>
        )
      }
      kepala={
        <>
          <p className="text-lg leading-6 font-semibold text-[#ffd9a8]">
            Bab {bab + 1}: {b.judul}
          </p>
          <div className="mt-2 aspect-square w-[min(100%,46cqh)] overflow-hidden rounded-3xl bg-[#f3b866]">{foto && <img src={foto} alt="" draggable={false} className="size-full" />}</div>
        </>
      }
    >
      <ul ref={daftar} className="flex min-h-full flex-col justify-end gap-2.5" aria-live="polite">
        {b.isi.slice(0, n).map((x, i) => (
          <li key={i} className={`max-w-[85%] rounded-3xl px-4 py-2.5 text-lg leading-6 font-semibold ${!ulang && i === n - 1 ? 'ocehan' : ''} ${x.siapa === 'dia' ? 'self-start rounded-bl-md bg-krem text-malam' : 'self-end rounded-br-md bg-[#2c4a8f] text-krem'}`}>
            <span className="sr-only">{x.siapa === 'dia' ? nama : 'Kamu'}: </span>
            {x.teks}
          </li>
        ))}
        {habis && b.pesanan && (
          <li className="mt-1 flex items-center gap-3 rounded-2xl bg-kuning p-3 text-malam">
            {ikon && <img src={ikon} alt="" className="size-14 shrink-0" />}
            <div>
              <h2 className="text-lg leading-6 font-extrabold">{b.pesanan.acara}</h2>
              <p className="text-base leading-5">
                Jual {b.pesanan.n} {infoMenu[b.pesanan.menu].nama.toLowerCase()}, boleh dicicil beberapa hari. Hadiahnya {rupiah(b.pesanan.hadiah)}.
              </p>
            </div>
          </li>
        )}
      </ul>
    </Lembar>
  )
}
