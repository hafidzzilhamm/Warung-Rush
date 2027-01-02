import { useEffect, useState, type ReactNode } from 'react'
import { bukaCara, bukaSetelan, keMenu, mulaiDariAwal, useGame } from '../store/game'
import type { TingkatGrafis } from '../config'
import { KEPEKAAN, layarSentuh, PILIHAN_GRAFIS, useSetelan } from '../store/setelan'
import { bisaGetar } from './getar'
import { KartuSimpanan } from './KartuSimpanan'
import { Lembar } from './Lembar'
import { pasangGame, pasangLewatSafari, usePasang } from './pasang'
import { bisaLayarPenuh, gantiLayarPenuh } from './panggung'

const NAMA: Record<TingkatGrafis, string> = { rendah: 'Rendah', sedang: 'Sedang', tinggi: 'Tinggi' }

const ISI = {
  rendah: 'Paling ringan. Tanpa pantulan dan cahaya di udara.',
  sedang: 'Ada pantulan di jalan basah dan cahaya lampu di udara.',
  tinggi: 'Paling tajam, semua efek nyala. Di HP bikin cepat panas.',
}

function Pilihan<T extends string>({ label, nilai, daftar, onPilih }: { label: string; nilai: T; daftar: readonly (readonly [T, string])[]; onPilih(v: T): void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-lg leading-6 font-extrabold">{label}</legend>
      <div className="flex gap-1 rounded-xl bg-malam/12 p-1">
        {daftar.map(([v, nama]) => (
          <button key={v} type="button" aria-pressed={v === nilai} onClick={() => onPilih(v)} className="h-11 flex-1 rounded-lg px-1 text-base font-bold aria-pressed:bg-malam aria-pressed:text-krem">
            {nama}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function Saklar({ label, isi, nyala, onUbah }: { label: string; isi?: string; nyala: boolean; onUbah(v: boolean): void }) {
  return (
    <button type="button" role="switch" aria-checked={nyala} onClick={() => onUbah(!nyala)} className="group flex min-h-12 w-full items-center justify-between gap-4 text-left">
      <span>
        <span className="block text-lg leading-6 font-extrabold">{label}</span>
        {isi && <span className="block text-base leading-5">{isi}</span>}
      </span>
      <span className="h-8 w-14 shrink-0 rounded-full bg-malam/25 p-1 transition-colors group-aria-checked:bg-[#d9620a]" aria-hidden>
        <span className="block size-6 rounded-full bg-white transition-transform group-aria-checked:translate-x-6" />
      </span>
    </button>
  )
}

function TombolLangkah({ label, tanda, mati, onKlik }: { label: string; tanda: string; mati: boolean; onKlik(): void }) {
  return (
    <button type="button" aria-label={label} disabled={mati} onClick={onKlik} className="size-12 rounded-xl bg-malam text-2xl leading-none font-bold text-krem disabled:bg-malam/12 disabled:text-malam/40">
      {tanda}
    </button>
  )
}

const Kartu = ({ judul, children }: { judul: string; children: ReactNode }) => (
  <section className="mb-4">
    <h2 className="font-judul mb-2 text-xl">{judul}</h2>
    <div className="grid gap-4 rounded-2xl bg-krem p-4 text-malam">{children}</div>
  </section>
)

/** Menu setting. Selama terbuka, permainannya berhenti. */
export function LayarSetelan() {
  const s = useSetelan()
  const sedangMain = useGame((g) => g.layar === 'main')
  const [penuh, setPenuh] = useState(() => document.fullscreenElement !== null)
  const geser = (arah: number) => s.ubah({ kepekaan: Math.min(KEPEKAAN.maks, Math.max(KEPEKAAN.min, Math.round((s.kepekaan + arah * KEPEKAAN.langkah) * 10) / 10)) })
  const [yakin, setYakin] = useState<'hapus' | 'menu' | null>(null)
  const ajakan = usePasang((p) => p.ajakan)
  const diMenu = useGame((g) => g.layar === 'menu')
  useEffect(() => {
    const ganti = () => setPenuh(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', ganti)
    return () => document.removeEventListener('fullscreenchange', ganti)
  }, [])
  return (
    <Lembar judul="Setting" tombol={sedangMain ? 'Lanjut main' : 'Selesai'} onTombol={() => bukaSetelan(false)} kepala={sedangMain && <p className="text-lg leading-6">Warungnya berhenti sebentar.</p>}>
      <Kartu judul="Suara">
        <Saklar label="Suara" nyala={s.suara} onUbah={(suara) => s.ubah({ suara })} />
        {s.suara && <Saklar label="Musik" nyala={s.musik} onUbah={(musik) => s.ubah({ musik })} />}
        <Saklar label="Celoteh orang" isi="Pembeli dan karyawan ngobrol, dengan balon teks" nyala={s.celoteh} onUbah={(celoteh) => s.ubah({ celoteh })} />
      </Kartu>
      <Kartu judul="Tampilan">
        <Pilihan label="Kualitas grafis" nilai={s.grafis} daftar={PILIHAN_GRAFIS.map((p) => [p, NAMA[p]] as const)} onPilih={(grafis) => s.ubah({ grafis })} />
        <p className="-mt-2 text-base leading-5">{ISI[s.grafis]}</p>
        <Saklar label="Tampilkan FPS" nyala={s.tampilFps} onUbah={(tampilFps) => s.ubah({ tampilFps })} />
        {layarSentuh && <Saklar label="Balik layar" isi="Buat yang pegang HP dari sisi satunya" nyala={s.balik} onUbah={(balik) => s.ubah({ balik })} />}
        {bisaLayarPenuh() && <Saklar label="Layar penuh" nyala={penuh} onUbah={() => void gantiLayarPenuh()} />}
      </Kartu>
      <Kartu judul="Kontrol">
        {bisaGetar && <Saklar label="Getar" isi="HP bergetar sebentar tiap kamu selesai kerja" nyala={s.getar} onUbah={(getar) => s.ubah({ getar })} />}
        <Pilihan
          label="Posisi joystick"
          nilai={s.kidal ? 'kanan' : 'kiri'}
          daftar={[
            ['kiri', 'Kiri'],
            ['kanan', 'Kanan'],
          ]}
          onPilih={(v) => s.ubah({ kidal: v === 'kanan' })}
        />
        <div className="flex items-center justify-between gap-3">
          <p className="text-lg leading-6 font-extrabold">Kepekaan kamera</p>
          <div className="flex items-center gap-1">
            <TombolLangkah label="Kurangi kepekaan" tanda="−" mati={s.kepekaan <= KEPEKAAN.min} onKlik={() => geser(-1)} />
            <span className="w-14 text-center text-lg font-extrabold tabular-nums" role="status">
              {Math.round(s.kepekaan * 100)}%
            </span>
            <TombolLangkah label="Tambah kepekaan" tanda="+" mati={s.kepekaan >= KEPEKAAN.maks} onKlik={() => geser(1)} />
          </div>
        </div>
        <Saklar label="Kamera ikut berbelok" isi="Kamera berputar pelan waktu kamu jalan menyamping" nyala={s.kameraIkut} onUbah={(kameraIkut) => s.ubah({ kameraIkut })} />
      </Kartu>
      <Kartu judul="Simpanan">
        <KartuSimpanan onPulih={() => bukaSetelan(false)} />
      </Kartu>
      {(ajakan || pasangLewatSafari) && (
        <Kartu judul="Pasang di HP">
          <p className="text-base leading-5">{ajakan ? 'Jadi ikon di layar utama, langsung layar penuh, dan bisa dibuka tanpa internet.' : 'Di Safari, tekan tombol Bagikan lalu pilih Tambah ke Layar Utama.'}</p>
          {ajakan && (
            <button type="button" onClick={() => void pasangGame()} className="h-12 rounded-xl bg-malam text-base font-bold text-krem">
              Pasang Warung Rush
            </button>
          )}
        </Kartu>
      )}
      <Kartu judul="Permainan">
        {yakin ? (
          <div>
            <p className="text-lg leading-6 font-extrabold">{yakin === 'hapus' ? 'Hapus semua progres, koleksi, dan hiasan, lalu balik ke Hari 1?' : 'Balik ke menu utama? Hari ini nanti diulang dari awal.'}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setYakin(null)} className="h-12 rounded-xl bg-malam/12 text-base font-bold">
                Nggak jadi
              </button>
              <button
                type="button"
                onClick={() => {
                  if (yakin === 'hapus') mulaiDariAwal()
                  else keMenu()
                  bukaSetelan(false)
                }}
                className="h-12 rounded-xl bg-[#b52a1c] text-base font-bold text-krem"
              >
                {yakin === 'hapus' ? 'Hapus progres' : 'Ke menu utama'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <button type="button" onClick={bukaCara} className="h-12 rounded-xl bg-malam/12 text-base font-bold">
              Cara main
            </button>
            {!diMenu && (
              <button
                type="button"
                onClick={() => {
                  if (sedangMain) return setYakin('menu')
                  keMenu()
                  bukaSetelan(false)
                }}
                className="h-12 rounded-xl bg-malam/12 text-base font-bold"
              >
                Menu utama
              </button>
            )}
            <button type="button" onClick={() => setYakin('hapus')} className="h-12 rounded-xl bg-malam/12 text-base font-bold">
              Mulai dari awal
            </button>
          </>
        )}
      </Kartu>
    </Lembar>
  )
}
