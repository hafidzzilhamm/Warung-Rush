import { useState } from 'react'
import { LOKASI } from '../config'
import { pulihkan, useGame } from '../store/game'
import { bacaKode, jadiKode } from '../store/kode'
import type { Simpanan } from '../store/simpan'
import { rupiah } from './rupiah'

const ringkas = (s: Simpanan) => `Hari ${s.hari}, ${LOKASI[s.lokasi].nama}, uang ${rupiah(s.uang)}`

/** Salin progres jadi kode, atau pulihkan dari kode. */
export function KartuSimpanan({ onPulih }: { onPulih(): void }) {
  const simpanan = useGame((s) => s.simpanan)
  const sedangMain = useGame((s) => s.layar === 'main')
  const [kabar, setKabar] = useState<{ teks: string; gagal?: boolean } | null>(null)
  /** Ditampilkan kalau browsernya tidak mengizinkan menyalin sendiri. */
  const [kode, setKode] = useState('')
  const [tempel, setTempel] = useState<string | null>(null)
  const [calon, setCalon] = useState<Simpanan | null>(null)
  const tombol = 'h-12 rounded-xl px-3 text-base font-bold'
  const gayaKotak = 'h-20 w-full resize-none rounded-xl border-2 border-malam/30 bg-white p-2 font-mono text-base leading-5 break-all select-text'

  const salin = async () => {
    setTempel(null)
    setCalon(null)
    const k = await jadiKode(simpanan)
    try {
      await navigator.clipboard.writeText(k)
      setKode('')
      setKabar({ teks: `Kode Hari ${simpanan.hari} sudah disalin. Tempel di catatan atau kirim ke chat kamu sendiri.` })
    } catch {
      setKode(k)
      setKabar({ teks: 'Browser ini nggak bisa menyalin sendiri. Tahan kotak di bawah, pilih semua, lalu salin.' })
    }
  }
  const periksa = async (teks: string) => {
    const s = await bacaKode(teks)
    setCalon(s)
    setKabar(s ? null : { teks: teks.trim() ? 'Kodenya salah atau terpotong. Salin ulang dari awal sampai akhir.' : 'Kotaknya masih kosong. Tempel kodenya dulu.', gagal: true })
  }
  const mulaiTempel = async () => {
    setKode('')
    setKabar(null)
    setCalon(null)
    setTempel('')
    try {
      const teks = await navigator.clipboard.readText()
      // Cuma dipakai kalau memang kode simpanan, isi lain dari papan klip dibiarkan.
      const s = await bacaKode(teks)
      if (!s) return
      setTempel(teks)
      setCalon(s)
    } catch {
      // Tidak diizinkan membaca: pemain menempel sendiri di kotaknya.
    }
  }
  return (
    <>
      <p className="text-base leading-5">Progresmu cuma ada di browser ini. Simpan kodenya supaya aman kalau ganti HP atau data browser terhapus.</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => void salin()} className={`${tombol} bg-malam text-krem`}>
          Salin simpanan
        </button>
        <button type="button" onClick={() => void mulaiTempel()} className={`${tombol} bg-malam/12`}>
          Pulihkan
        </button>
      </div>
      {kabar && (
        <p role="status" className={`text-base leading-5 font-bold ${kabar.gagal ? 'text-[#a8261a]' : 'text-[#14693a]'}`}>
          {kabar.teks}
        </p>
      )}
      {kode && <textarea readOnly value={kode} aria-label="Kode simpanan" onFocus={(e) => e.currentTarget.select()} className={gayaKotak} />}
      {tempel !== null &&
        (calon ? (
          <div>
            <p className="text-lg leading-6 font-extrabold">Ganti progres sekarang dengan yang ini?</p>
            <p className="mt-1 text-base leading-5">Dari kode: {ringkas(calon)}.</p>
            <p className="text-base leading-5">
              Sekarang: {ringkas(simpanan)}.{sedangMain && ' Hari yang sedang jalan ikut hilang.'}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => (setTempel(null), setCalon(null))} className={`${tombol} bg-malam/12`}>
                Nggak jadi
              </button>
              <button
                type="button"
                onClick={() => {
                  pulihkan(calon)
                  onPulih()
                }}
                className={`${tombol} bg-[#b52a1c] text-krem`}
              >
                Ganti progres
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-2">
            <textarea value={tempel} onChange={(e) => setTempel(e.target.value)} placeholder="Tempel kodenya di sini" aria-label="Kode simpanan yang mau dipulihkan" autoComplete="off" spellCheck={false} className={gayaKotak} />
            <button type="button" onClick={() => void periksa(tempel)} className={`${tombol} bg-malam text-krem`}>
              Periksa kode
            </button>
          </div>
        ))}
    </>
  )
}
