import { KENALAN } from '../config'
import { infoCerita } from '../game/cerita'
import { lanjutMalam, useGame } from '../store/game'
import { Lembar } from './Lembar'
import { rupiah } from './rupiah'

const WARNA = ['#ffcb3d', '#ff8a1f', '#7dffa6', '#ff6a8a', '#7ec8ff']

/** Potongan kertas yang turun terus di belakang piala. */
function Kertas() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: 36 }, (_, i) => (
        <span key={i} className="kertas" style={{ left: `${(i * 37) % 100}%`, background: WARNA[i % WARNA.length], animationDelay: `${-((i * 0.83) % 6)}s`, animationDuration: `${4.5 + (i % 5) * 0.7}s` }} />
      ))}
    </div>
  )
}

function Piala() {
  return (
    <svg viewBox="0 0 120 120" className="w-[min(70%,38cqh)]" aria-hidden>
      <path d="M30 24H12c0 24 8 34 26 36M90 24h18c0 24-8 34-26 36" fill="none" stroke="#e08a12" strokeWidth="8" strokeLinecap="round" />
      <path d="M28 12h64v26c0 24-13 38-32 38S28 62 28 38z" fill="#ffbf2e" />
      <path d="M38 12h12v50c-8-5-12-13-12-24z" fill="#ffe08a" />
      <path d="M53 74h14v16H53z" fill="#e08a12" />
      <path d="M36 90h48v18H36z" fill="#7a3a1c" />
      <path d="M48 95h24v8H48z" fill="#ffbf2e" />
      <path d="M62 24l4.300 9 9.800 1.200-7.200 6.800 1.900 9.700-8.800-4.800-8.700 4.800 1.800-9.700-7.200-6.800 9.800-1.200z" fill="#b5560a" />
    </svg>
  )
}

/** Akhir cerita warungnya. Sesudah ini tetap bisa jualan terus. */
export function LayarTamat() {
  const s = useGame((g) => g.simpanan)
  const potret = useGame((g) => g.potret)
  // Yang ceritanya kamu ikuti duduk paling depan.
  const tamu = KENALAN.filter((k) => s.album[k.id]).sort((a, b) => (s.cerita[b.id] ?? 0) - (s.cerita[a.id] ?? 0))
  const angka = [
    ['Hari jualan', String(s.hari - 1)],
    ['Pembeli dilayani', s.statistik.dilayani.toLocaleString('id-ID')],
    ['Total jualan', rupiah(s.statistik.jualan)],
  ]
  return (
    <>
      <Lembar
        judul="Juara kota!"
        tombol="Lanjut jualan"
        onTombol={lanjutMalam}
        kepala={
          <>
            <Piala />
            <p className="mt-3 text-lg leading-6 font-semibold">Lomba Kuliner Kota dimenangkan warung terpal pinggir jalan.</p>
          </>
        }
      >
        <div className="rounded-3xl bg-krem px-5 py-4 text-lg leading-6 text-malam">
          <p>Juragan Rahmat datang sendiri ke warungmu sesudah pengumuman. Pesan satu porsi, habis, lalu pesan lagi.</p>
          <p className="mt-2">“Cabang saya dua belas,” katanya. “Tapi nggak ada satu pun yang pembelinya saling kenal.”</p>
          <p className="mt-2">Malam itu warungnya tutup paling telat. Nggak ada yang mau pulang duluan.</p>
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
          {angka.map(([n, v]) => (
            <div key={n} className="flex flex-col-reverse justify-end rounded-2xl bg-krem/12 px-1 py-2">
              <dt className="text-base leading-5">{n}</dt>
              <dd className="font-judul text-lg leading-7 tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        {tamu.length > 0 && (
          <>
            <h2 className="font-judul mt-5 mb-2 text-xl">Yang ikut merayakan</h2>
            <ul className="grid grid-cols-4 gap-2 @xl:grid-cols-6">
              {tamu.map((k) => (
                <li key={k.id} className="text-center">
                  <div className={`aspect-square overflow-hidden rounded-2xl ${infoCerita(k.id) && s.cerita[k.id] ? 'bg-kuning' : 'bg-[#f3b866]'}`}>{potret[k.id] && <img src={potret[k.id]} alt="" draggable={false} className="size-full" />}</div>
                  <p className="mt-1 text-sm leading-4 font-semibold">{k.nama}</p>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="mt-5 text-lg leading-6">Warungmu masih buka besok. Gelar juaranya juga bisa ditantang warung lain, jadi jangan santai dulu.</p>
      </Lembar>
      <div className="pointer-events-none absolute inset-0 z-12 opacity-80">
        <Kertas />
      </div>
    </>
  )
}
