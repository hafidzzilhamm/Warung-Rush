import { useEffect, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { KEJUTAN, SIFAT, SUASANA, type KejutanId, type MenuId, type SifatId } from '../config'
import { masukan } from '../game/masukan'
import { ID_OJEK, infoMenu } from '../game/sim'
import { buangIsiNampan, dengarKejadian, useGame, type TampilPelanggan } from '../store/game'
import { useSetelan } from '../store/setelan'
import { TargetHud } from './DaftarTarget'
import { rupiah } from './rupiah'
import { TombolSetelan } from './TombolSetelan'
import { TombolSuara } from './TombolSuara'
import { TombolToko } from './TombolToko'
import { barSabar, cincinAksi, fpsLayar, jamHari, gelembung, melayang, type Melayang } from './lapisan'


function Ikon({ menu, className = '', redup = false }: { menu: MenuId; className?: string; redup?: boolean }) {
  const src = useGame((s) => s.ikon[menu])
  return src ? <img src={src} alt={infoMenu[menu].nama} draggable={false} className={`${className} ${redup ? 'opacity-30' : ''}`} /> : null
}

function BarSabar({ id }: { id: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const b = { id, el: ref.current! }
    barSabar.add(b)
    return () => void barSabar.delete(b)
  }, [id])
  return (
    <div className="h-2 overflow-hidden rounded-full bg-malam/25">
      <div ref={ref} className="h-full origin-left rounded-full" />
    </div>
  )
}

const WARNA_SIFAT: Record<SifatId, string> = { biasa: '', buruBuru: 'bg-[#b52a1c] text-krem', anakKos: 'bg-[#3f5f9e] text-krem', vlogger: 'bg-[#a3277a] text-krem', langganan: 'bg-[#14693a] text-krem' }

/** Label kecil supaya sifat pembeli langsung kebaca. */
function Sifat({ p }: { p: TampilPelanggan }) {
  if (p.id === ID_OJEK) return <p className="-mx-0.5 mb-0.5 rounded-lg bg-[#0c7a38] px-1.5 text-center text-sm leading-5 font-bold whitespace-nowrap text-krem">Ojek online</p>
  if (p.sifat === 'biasa') return null
  return <p className={`-mx-0.5 mb-0.5 rounded-lg px-1.5 text-center text-sm leading-5 font-bold whitespace-nowrap ${WARNA_SIFAT[p.sifat]}`}>{p.nama ?? SIFAT[p.sifat].nama}</p>
}

function Pesanan({ p, ukuran }: { p: TampilPelanggan; ukuran: string }) {
  return (
    <div className="flex justify-center gap-1">
      {p.pesanan.map((o) => (
        <div key={o.menu} className="relative">
          <Ikon menu={o.menu} className={ukuran} redup={o.diantar} />
          {o.diantar && (
            <svg viewBox="0 0 24 24" className="absolute inset-0 m-auto size-6" aria-label="sudah diantar">
              <path d="M4 13l5 5L20 6" fill="none" stroke="#1d8a4a" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>
      ))}
    </div>
  )
}

/** Balon pesanan di atas kepala pembeli. */
function Gelembung({ p }: { p: TampilPelanggan }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current!
    gelembung.set(p.id, el)
    return () => void gelembung.delete(p.id)
  }, [p.id])
  return (
    <div ref={ref} className="invisible absolute top-0 left-0 origin-bottom">
      <div className="min-w-16 rounded-2xl bg-krem px-2 pt-1 pb-2 shadow-[0_3px_0_rgb(0_0_0/.3)]">
        <Sifat p={p} />
        {/* Pesanan langganan sudah hafal, jadi bisa disiapkan duluan. */}
        {p.status === 'antre' && p.sifat !== 'langganan' ? <p className="px-1 text-center text-base leading-6 font-bold text-malam">Mau pesan!</p> : <Pesanan p={p} ukuran="size-10" />}
        <BarSabar id={p.id} />
      </div>
      <div className="mx-auto h-2 w-4 bg-krem [clip-path:polygon(0_0,100%_0,50%_100%)]" />
    </div>
  )
}

/** Daftar pesanan aktif di atas layar, tetap kelihatan walau pemain sedang menghadap dapur. */
function DaftarPesanan({ daftar }: { daftar: TampilPelanggan[] }) {
  return (
    <ul className="flex min-w-0 flex-1 gap-1.5 overflow-hidden" aria-label="Pesanan aktif">
      {daftar.map((p) => (
        <li key={p.id} className="shrink-0 rounded-xl bg-krem px-1.5 pb-1 shadow-[0_3px_0_rgb(0_0_0/.3)]">
          <p className="text-center text-sm leading-4.5 font-bold text-malam">{p.id === ID_OJEK ? 'Ojek' : `Meja ${p.meja + 1}`}</p>
          <Pesanan p={p} ukuran="size-7.5" />
          <BarSabar id={p.id} />
        </li>
      ))}
    </ul>
  )
}

function TombolAksi() {
  const aksi = useGame((s) => s.aksi)
  const kidal = useSetelan((s) => s.kidal)
  const cincin = useRef<SVGCircleElement>(null)
  useEffect(() => {
    cincinAksi.el = cincin.current
    return () => {
      cincinAksi.el = null
    }
  }, [])
  return (
    <div className={`absolute bottom-[calc(var(--aman-bawah)+18px)] flex w-40 flex-col items-center gap-1.5 ${kidal ? 'left-[max(8px,var(--aman-kiri))]' : 'right-[max(8px,var(--aman-kanan))]'}`}>
      <p className={`rounded-lg bg-malam/80 px-2 py-0.5 text-center text-base leading-5 font-semibold text-krem transition-opacity ${aksi ? '' : 'opacity-0'}`} aria-live="polite">
        {aksi?.label ?? ' '}
      </p>
      <button
        type="button"
        data-aksi
        disabled={!aksi}
        aria-label={aksi?.label ?? 'Belum ada aksi'}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          masukan.tahanAksi = true
          masukan.tapAksi = true
        }}
        onPointerUp={() => (masukan.tahanAksi = false)}
        onPointerCancel={() => (masukan.tahanAksi = false)}
        // Enter atau spasi saat tombol difokuskan.
        onClick={(e) => e.detail === 0 && (masukan.tapAksi = true)}
        onContextMenu={(e) => e.preventDefault()}
        className="relative grid size-26 touch-none place-items-center rounded-full bg-jingga shadow-[0_5px_0_#9c3c06] transition-[background-color,box-shadow,translate] active:translate-y-1 active:shadow-none disabled:bg-malam/45 disabled:shadow-none"
      >
        <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
          <circle ref={cincin} cx="18" cy="18" r="16.4" pathLength="100" fill="none" stroke="#fff1d6" strokeWidth="2.6" strokeDasharray="100 200" strokeDashoffset="100" />
        </svg>
        {aksi?.menu ? (
          <Ikon menu={aksi.menu} className="size-18" />
        ) : (
          <svg viewBox="0 0 24 24" className={`size-13 ${aksi ? 'text-malam' : 'text-krem/40'}`} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M8 12.5V5.8a1.6 1.6 0 0 1 3.2 0v5m0-.6V4.6a1.6 1.6 0 0 1 3.2 0v6.2m0-4.2a1.6 1.6 0 0 1 3.2 0V15c0 3.6-2.4 6.2-6 6.2-3 0-4.4-1.3-5.8-3.7l-2.3-4a1.6 1.6 0 0 1 2.7-1.7L8 14" />
          </svg>
        )}
      </button>
    </div>
  )
}

function Nampan() {
  const kidal = useSetelan((s) => s.kidal)
  const muat = useGame((s) => s.muatNampan)
  const isi = useGame((s) => s.nampan)
  if (!isi.length) return null
  return (
    <div className={`absolute bottom-[calc(var(--aman-bawah)+18px)] flex items-center ${kidal ? 'left-[calc(max(8px,var(--aman-kiri))+164px)]' : 'right-[calc(max(8px,var(--aman-kanan))+164px)]'} gap-1.5 rounded-2xl bg-malam/75 p-1.5`}>
      <button type="button" onClick={buangIsiNampan} aria-label="Kosongkan nampan" className="pointer-events-auto grid size-12 place-items-center rounded-xl bg-krem/15 active:bg-krem/35">
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" />
        </svg>
      </button>
      {Array.from({ length: muat }, (_, i) => (
        <div key={i} className="grid size-11 place-items-center rounded-lg bg-krem/12">
          {isi[i] && <Ikon menu={isi[i]} className="size-11" />}
        </div>
      ))}
    </div>
  )
}

let nomorTeks = 0

/** Angka uang yang melayang naik dari tempat kejadiannya. */
function TeksMelayang() {
  const [daftar, setDaftar] = useState<{ id: number; teks: string; warna: string; x: number; y: number; z: number }[]>([])
  useEffect(
    () =>
      dengarKejadian((k) => {
        const teks =
          k.jenis === 'bayar' ? [`+${rupiah(k.jumlah)}`, '#ffd84a'] : k.jenis === 'ojek' ? [`Ojek +${rupiah(k.jumlah)}`, '#7dffa6'] : k.jenis === 'biaya' ? [`-${rupiah(k.jumlah)}`, '#ff8a7a'] : k.jenis === 'ulasan' ? (k.bagus ? ['Review bintang 5!', '#ff9fd6'] : ['Direview jelek!', '#ff8a7a']) : k.jenis === 'tip' ? [`Tip ${rupiah(k.jumlah)}`, '#7dffa6'] : k.jenis === 'kembalian' ? [`-${rupiah(k.jumlah)}`, '#ff8a7a'] : k.jenis === 'matang' ? ['Matang!', '#fff1d6'] : k.jenis === 'kabur' ? ['Kelamaan!', '#ff8a7a'] : null
        if (!teks || !('pos' in k)) return
        const id = nomorTeks++
        // Kembalian dan "Kelamaan!" muncul bersamaan, jadi tingginya dibedakan.
        setDaftar((d) => [...d, { id, teks: teks[0]!, warna: teks[1]!, x: k.pos.x, y: k.jenis === 'kembalian' ? 1.45 : k.jenis === 'ulasan' ? 2.15 : 1.8, z: k.pos.z }])
        setTimeout(() => setDaftar((d) => d.filter((x) => x.id !== id)), 1500)
      }),
    [],
  )
  return daftar.map((t) => <SatuTeks key={t.id} t={t} />)
}

function SatuTeks({ t }: { t: { teks: string; warna: string; x: number; y: number; z: number } }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const m: Melayang = { el: ref.current!, x: t.x, y: t.y, z: t.z, lahir: performance.now() }
    melayang.add(m)
    return () => void melayang.delete(m)
  }, [t])
  return (
    <div ref={ref} className="font-judul absolute top-0 left-0 z-[200] text-2xl whitespace-nowrap opacity-0 [paint-order:stroke] [-webkit-text-stroke:5px_#0b1230]" style={{ color: t.warna }}>
      {t.teks}
    </div>
  )
}

function Bintang() {
  const n = useGame((s) => s.bintang)
  return (
    <div className="flex items-center gap-1 rounded-full bg-malam/75 py-1 pr-3 pl-2" aria-label={`Bintang warung ${n.toFixed(1)} dari 5`}>
      <svg viewBox="0 0 24 24" className="size-6 text-kuning" fill="currentColor" aria-hidden>
        <path d="M12 2.2l2.9 6.2 6.8.8-5 4.6 1.3 6.7L12 17.2l-6 3.3 1.3-6.7-5-4.6 6.8-.8z" />
      </svg>
      <span className="font-judul text-lg tabular-nums">{n.toFixed(1)}</span>
    </div>
  )
}

/** Hari keberapa, jam berapa, dan sisa waktu sampai tutup. */
function Jam() {
  const hari = useGame((s) => s.hari)
  const jam = useRef<HTMLSpanElement>(null)
  const isi = useRef<HTMLDivElement>(null)
  useEffect(() => {
    jamHari.teks = jam.current
    jamHari.isi = isi.current
    return () => {
      jamHari.teks = jamHari.isi = null
    }
  }, [])
  return (
    <div className="rounded-2xl bg-malam/75 px-3 pt-1 pb-1.5 text-base leading-5 font-bold whitespace-nowrap tabular-nums">
      Hari {hari} <span ref={jam} className="font-semibold text-krem/80" />
      <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-krem/20">
        <div ref={isi} className="h-full origin-left rounded-full bg-jingga" />
      </div>
    </div>
  )
}

const KABAR_KEJUTAN: Record<KejutanId, [string, string]> = {
  gas: ['Gas habis!', 'Ganti tabungnya di pojok kiri dapur'],
  listrik: ['Listrik mati!', 'Naikkan sekring di pojok kanan dapur'],
  kucing: ['Ada kucing!', 'Usir sebelum gorengannya disambar'],
  pengamen: ['Pengamen datang', `Sawer ${rupiah(KEJUTAN.saweran)} biar pembeli betah`],
}

const KABAR = { kereta: ['Kereta datang!', 'Siap-siap, penumpangnya turun'], ojekDatang: ['Pesanan ojek!', 'Antar ke motor di depan warung'], ojekBatal: ['Ojeknya pergi', 'Pesanannya kelamaan'], puncak: ['Jam ramai!', 'Pembeli datang lebih cepat'], tutup: ['Warung tutup', 'Selesaikan yang masih duduk'] } as const

/** Tulisan besar sekilas: hari baru, jam ramai, dan waktu tutup. */
function Pengumuman() {
  const hari = useGame((s) => s.hari)
  const suasana = SUASANA[useGame((s) => s.suasana)]
  const [kabar, setKabar] = useState<{ id: number; judul: string; isi: string; kecil?: boolean } | null>(null)
  useEffect(() => setKabar({ id: nomorTeks++, judul: hari > 1 ? suasana.nama : `Hari ${hari}`, isi: suasana.kabar }), [hari, suasana])
  useEffect(
    () =>
      dengarKejadian((k) => {
        const tampil = (judul: string, isi: string, kecil = false) => setKabar({ id: nomorTeks++, judul, isi, kecil })
        if (k.jenis === 'kejutan') {
          if (!k.beres) tampil(...KABAR_KEJUTAN[k.kejutan])
        } else if (k.jenis === 'target') tampil('Target beres!', `${k.teks} +${rupiah(k.jumlah)}`, true)
        else if (k.jenis === 'puncak' || k.jenis === 'tutup' || k.jenis === 'kereta' || k.jenis === 'ojekDatang' || k.jenis === 'ojekBatal') tampil(KABAR[k.jenis][0], KABAR[k.jenis][1], k.jenis !== 'puncak' && k.jenis !== 'tutup')
      }),
    [],
  )
  if (!kabar) return null
  return (
    <div key={kabar.id} className="pengumuman absolute inset-x-0 top-[30%] z-[250] px-6 text-center" role="status">
      <p className={`font-judul ${kabar.kecil ? 'text-3xl' : 'text-5xl'} leading-none text-kuning [paint-order:stroke] [-webkit-text-stroke:9px_#0b1230]`}>{kabar.judul}</p>
      <p className={`mt-2 ${kabar.kecil ? 'text-xl' : 'text-2xl'} leading-7 font-bold [paint-order:stroke] [-webkit-text-stroke:6px_#0b1230]`}>{kabar.isi}</p>
    </div>
  )
}

function Fps() {
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    fpsLayar.el = ref.current
    return () => {
      fpsLayar.el = null
    }
  }, [])
  return <p ref={ref} className="rounded-full bg-malam/75 px-3 py-1 text-base font-semibold whitespace-nowrap tabular-nums" />
}

export function Hud() {
  const uang = useGame((s) => s.uang)
  const tujuan = useGame((s) => s.tujuan)
  const pelanggan = useGame(useShallow((s) => s.pelanggan))
  const tampilFps = useSetelan((s) => s.tampilFps)
  const ojek = useGame((s) => s.ojek)
  const menunggu = [...(ojek ? [ojek] : []), ...pelanggan.filter((p) => p.status === 'menunggu')]
  return (
    <div className="pointer-events-none absolute inset-0 isolate">
      {pelanggan
        .filter((p) => p.status === 'menunggu' || p.status === 'antre')
        .map((p) => (
          <Gelembung key={p.id} p={p} />
        ))}
      {ojek && <Gelembung p={ojek} />}
      <TeksMelayang />
      <Pengumuman />
      <header className="@container absolute inset-x-0 top-0 z-[300] pt-[max(10px,var(--aman-atas))] pr-[max(14px,var(--aman-kanan))] pl-[max(14px,var(--aman-kiri))]">
        <div className="flex items-center gap-2">
          <p className="font-judul rounded-full bg-malam/75 px-3 py-1 text-lg text-kuning tabular-nums">{rupiah(uang)}</p>
          <Jam />
          <div className="flex min-w-0 flex-1 justify-center">
            <p className="rounded-xl bg-malam/75 px-3 py-1 text-center text-lg leading-6 font-semibold text-balance" role="status">
              {tujuan}
            </p>
          </div>
          {tampilFps && <Fps />}
          <Bintang />
          <div className="pointer-events-auto flex gap-2">
            <TombolToko />
            <TombolSuara />
            <TombolSetelan />
          </div>
        </div>
        <div className="mt-2 flex gap-2">
          <DaftarPesanan daftar={menunggu} />
          <TargetHud />
        </div>
      </header>
      <div className="contents [&_button]:pointer-events-auto">
        <Nampan />
        <TombolAksi />
      </div>
    </div>
  )
}
