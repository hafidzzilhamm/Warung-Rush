import { PENCAPAIAN, SUASANA } from '../config'
import { suasanaHari } from '../game/hari'
import { infoMenu } from '../game/sim'
import { lanjutMalam, useGame } from '../store/game'
import { Lembar } from './Lembar'
import { rupiah } from './rupiah'

function Baris({ nama, nilai, tebal = false }: { nama: string; nilai: string; tebal?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${tebal ? 'mt-1 border-t-2 border-malam/15 pt-2 text-xl font-extrabold' : 'text-lg'}`}>
      <dt>{nama}</dt>
      <dd className="tabular-nums">{nilai}</dd>
    </div>
  )
}

/** Hasil satu hari, lalu buku kas hari-hari sebelumnya. */
export function LayarRekap() {
  const { riwayat, uang, acara } = useGame((s) => s.simpanan)
  const gagalSimpan = useGame((s) => s.gagalSimpan)
  const r = riwayat.at(-1)
  if (!r) return null
  const kemarin = riwayat.at(-2)
  const beda = kemarin ? r.penghasilan - kemarin.penghasilan : 0
  const total = riwayat.reduce((a, x) => ({ masuk: a.masuk + x.penghasilan, keluar: a.keluar + x.belanja }), { masuk: 0, keluar: 0 })
  const kepala = (
    <>
      <p className="text-lg leading-6 font-semibold">Penghasilan hari ini</p>
      <p className="font-judul text-3xl leading-10 tabular-nums">{rupiah(r.penghasilan)}</p>
      {kemarin && (
        <p className={`text-base leading-5 font-bold ${beda >= 0 ? 'text-[#7dffa6]' : 'text-[#ff9c8e]'}`}>
          {beda === 0 ? 'Sama dengan kemarin' : beda > 0 ? `Naik ${rupiah(beda)} dari kemarin` : `Turun ${rupiah(-beda)} dari kemarin`}
        </p>
      )}
      <p className="mt-3 text-lg leading-6 font-semibold">Uang kamu sekarang</p>
      <p className="font-judul text-2xl leading-8 text-kuning tabular-nums">{rupiah(uang)}</p>
      <p className="mt-3 text-lg leading-6 font-semibold">Besok: {SUASANA[suasanaHari(r.hari + 1)].nama}</p>
    </>
  )
  return (
    <Lembar judul={`Hari ${r.hari} selesai!`} tombol="Lanjut" onTombol={lanjutMalam} kepala={kepala}>
      {r.lomba && (
        <div className={`mb-3 rounded-3xl px-5 py-3 text-malam ${r.lomba.menang ? 'bg-[#7dffa6]' : 'bg-[#ffb3a6]'}`}>
          <h2 className="font-judul text-xl leading-7">
            {r.lomba.nama}: {r.lomba.menang ? 'kamu menang!' : 'kamu kalah'}
          </h2>
          <p className="text-lg leading-6 font-bold tabular-nums">
            Kamu {r.lomba.poin}, {r.lomba.lawan} {r.lomba.poinLawan}
          </p>
          {!r.lomba.menang && <p className="text-base leading-5">Kurang {r.lomba.poinLawan - r.lomba.poin} poin lagi. Besok boleh coba lagi.</p>}
        </div>
      )}
      {r.pencapaian.length > 0 && (
        <div className="mb-3 rounded-3xl bg-kuning px-5 py-3 text-malam">
          <h2 className="font-judul text-xl leading-7">Pencapaian baru!</h2>
          <ul>
            {PENCAPAIAN.filter((p) => r.pencapaian.includes(p.id)).map((p) => (
              <li key={p.id} className="flex items-baseline justify-between gap-3 text-lg leading-7 font-bold">
                <span>{p.judul}</span>
                <span className="shrink-0 tabular-nums">+{rupiah(p.hadiah)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="rounded-3xl bg-krem px-5 py-4 text-malam">
        <dl>
          <Baris nama="Jualan" nilai={rupiah(r.jualan)} />
          <Baris nama="Tip" nilai={rupiah(r.tip)} />
          {r.ojek > 0 && <Baris nama="Ojek online" nilai={rupiah(r.ojek)} />}
          {r.bonus > 0 && <Baris nama="Hadiah target" nilai={rupiah(r.bonus)} />}
          {(r.lomba?.hadiah ?? 0) > 0 && <Baris nama="Hadiah lomba" nilai={rupiah(r.lomba!.hadiah)} />}
          {r.hadiah > 0 && <Baris nama="Hadiah pencapaian" nilai={rupiah(r.hadiah)} />}
          {r.setoran > 0 && <Baris nama="Setoran cabang" nilai={rupiah(r.setoran)} />}
          {r.biaya > 0 && <Baris nama="Saweran dan kucing" nilai={rupiah(-r.biaya)} />}
          {r.kembalian > 0 && <Baris nama="Uang dikembalikan" nilai={rupiah(-r.kembalian)} />}
          <Baris tebal nama="Penghasilan" nilai={rupiah(r.penghasilan)} />
          <Baris nama="Belanja" nilai={rupiah(-r.belanja)} />
          <Baris tebal nama="Sisa hari ini" nilai={rupiah(r.penghasilan - r.belanja)} />
        </dl>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[
          ['Dilayani', String(r.dilayani)],
          ['Kabur', String(r.kabur)],
          ['Bintang', r.bintang.toFixed(1)],
        ].map(([n, v]) => (
          <div key={n} className="flex flex-col-reverse rounded-2xl bg-krem/12 py-2">
            <dt className="text-base leading-5">{n}</dt>
            <dd className="font-judul text-2xl tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      {r.target.length > 0 && (
        <>
          <h2 className="font-judul mt-5 mb-1 text-xl">
            Target {r.target.filter((t) => t.beres).length} dari {r.target.length}
          </h2>
          <ul>
            {r.target.map((t) => (
              <li key={t.teks} className="flex justify-between border-krem/15 py-1.5 text-base leading-5 not-first:border-t">
                <span>{t.teks}</span>
                <span className={`font-bold ${t.beres ? 'text-[#7dffa6]' : 'text-[#ff9c8e]'}`}>{t.beres ? 'Beres' : 'Belum'}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {acara && (
        <p className="mt-3 text-base leading-5">
          {acara.acara}: {acara.sudah} dari {acara.n} {infoMenu[acara.menu].nama.toLowerCase()}, sisanya lanjut besok.
        </p>
      )}

      {riwayat.length > 1 && (
        <>
          <h2 className="font-judul mt-5 mb-1 text-xl">Buku kas</h2>
          <table className="w-full text-right text-base tabular-nums">
            <thead className="text-krem/75">
              <tr>
                <th className="py-1 text-left font-semibold">Hari</th>
                <th className="font-semibold">Penghasilan</th>
                <th className="font-semibold">Upgrade</th>
              </tr>
            </thead>
            <tbody>
              {riwayat
                .slice(-7)
                .reverse()
                .map((x) => (
                  <tr key={x.hari} className="border-t border-krem/15">
                    <td className="py-1.5 text-left">{x.hari}</td>
                    <td>{rupiah(x.penghasilan)}</td>
                    <td>{rupiah(-x.belanja)}</td>
                  </tr>
                ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-krem/40 font-extrabold">
                <th className="py-1.5 text-left">Total</th>
                <td>{rupiah(total.masuk)}</td>
                <td>{rupiah(-total.keluar)}</td>
              </tr>
            </tfoot>
          </table>
        </>
      )}
      <p className="mt-4 text-base leading-5 text-balance text-krem/80">{gagalSimpan ? 'Browser ini menolak menyimpan, jadi progresmu hilang kalau halaman ditutup.' : `Tersimpan. Kalau kamu keluar, nanti lanjut dari Hari ${r.hari + 1}.`}</p>
    </Lembar>
  )
}
