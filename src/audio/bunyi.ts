import { createRng } from '../lib/rng'
import { SEED } from '../config'

/** Semua bunyi dibuat dari osilator dan derau, tanpa file audio. Fungsi di sini tidak tahu apa-apa soal permainan. */

type Ctx = BaseAudioContext

const derauCache = new WeakMap<Ctx, AudioBuffer>()

export function derau(ctx: Ctx) {
  let b = derauCache.get(ctx)
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const d = b.getChannelData(0)
    const rng = createRng(SEED + 500)
    for (let i = 0; i < d.length; i++) d[i] = rng.next() * 2 - 1
    derauCache.set(ctx, b)
  }
  return b
}

interface Nada {
  lama?: number
  kuat?: number
  tipe?: OscillatorType
  /** Frekuensi di ujung bunyi. */
  ke?: number
  serang?: number
}

export function nada(ctx: Ctx, out: AudioNode, t: number, f: number, { lama = 0.2, kuat = 0.2, tipe = 'sine', ke, serang = 0.004 }: Nada = {}) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = tipe
  o.frequency.setValueAtTime(f, t)
  if (ke) o.frequency.exponentialRampToValueAtTime(ke, t + lama)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(kuat, t + serang)
  g.gain.exponentialRampToValueAtTime(0.0001, t + serang + lama)
  o.connect(g).connect(out)
  o.start(t)
  o.stop(t + serang + lama + 0.02)
}

export function desis(ctx: Ctx, out: AudioNode, t: number, f: number, { lama = 0.1, kuat = 0.2, jenis = 'bandpass' as BiquadFilterType, q = 0.8, serang = 0.003 } = {}) {
  const s = ctx.createBufferSource()
  const b = ctx.createBiquadFilter()
  const g = ctx.createGain()
  s.buffer = derau(ctx)
  s.loop = true
  b.type = jenis
  b.frequency.value = f
  b.Q.value = q
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(kuat, t + serang)
  g.gain.exponentialRampToValueAtTime(0.0001, t + serang + lama)
  s.connect(b).connect(g).connect(out)
  s.start(t, (t * 0.37) % 1.5)
  s.stop(t + serang + lama + 0.02)
}

type Bunyi = (ctx: Ctx, out: AudioNode, t: number) => void

const denting: Bunyi = (c, o, t) => {
  // Perbandingan nadanya sengaja tidak bulat, seperti piring keramik.
  for (const [f, k, l] of [[2150, 0.09, 0.16], [3420, 0.06, 0.1], [5280, 0.03, 0.07]] as const) nada(c, o, t, f, { kuat: k, lama: l, serang: 0.002 })
  nada(c, o, t, 170, { kuat: 0.16, lama: 0.07, ke: 110 })
}
const kentong: Bunyi = (c, o, t) => {
  nada(c, o, t, 640, { kuat: 0.3, lama: 0.09, ke: 560, serang: 0.002 })
  nada(c, o, t, 1490, { kuat: 0.08, lama: 0.04, serang: 0.002 })
  desis(c, o, t, 1200, { kuat: 0.12, lama: 0.02 })
}
const cring: Bunyi = (c, o, t) => {
  desis(c, o, t, 5200, { kuat: 0.09, lama: 0.05, jenis: 'highpass' })
  for (const [f, d] of [[1568, 0.05], [2093, 0.11]] as const) {
    nada(c, o, t + d, f, { kuat: 0.13, lama: 0.4, tipe: 'triangle' })
    nada(c, o, t + d, f * 2.01, { kuat: 0.045, lama: 0.25 })
  }
}
const urut = (c: Ctx, o: AudioNode, t: number, not: number[], jeda: number, opsi: Nada) => not.forEach((f, i) => nada(c, o, t + i * jeda, f, opsi))

export const BUNYI = {
  klik: (c, o, t) => nada(c, o, t, 560, { kuat: 0.13, lama: 0.05, ke: 400, tipe: 'triangle' }),
  langkah: (c, o, t) => desis(c, o, t, 420, { kuat: 0.16, lama: 0.05, jenis: 'lowpass' }),
  bayar: cring,
  tip: (c, o, t) => urut(c, o, t, [1976, 2637], 0.07, { kuat: 0.1, lama: 0.22, tipe: 'triangle' }),
  matang: (c, o, t) => {
    nada(c, o, t, 1318, { kuat: 0.17, lama: 0.8 })
    nada(c, o, t, 2650, { kuat: 0.07, lama: 0.45 })
    nada(c, o, t, 3970, { kuat: 0.03, lama: 0.25 })
  },
  ambil: (c, o, t) => nada(c, o, t, 330, { kuat: 0.2, lama: 0.09, ke: 760 }),
  saji: denting,
  bereskan: (c, o, t) => {
    denting(c, o, t)
    denting(c, o, t + 0.09)
    desis(c, o, t + 0.16, 2600, { kuat: 0.07, lama: 0.22, serang: 0.06 })
  },
  wajan: (c, o, t) => desis(c, o, t, 4600, { kuat: 0.22, lama: 0.6, serang: 0.02 }),
  puas: (c, o, t) => urut(c, o, t, [784, 988, 1175], 0.075, { kuat: 0.075, lama: 0.16, tipe: 'triangle' }),
  kabur: (c, o, t) => {
    nada(c, o, t, 230, { kuat: 0.15, lama: 0.16, ke: 185, tipe: 'triangle', serang: 0.015 })
    nada(c, o, t + 0.2, 185, { kuat: 0.17, lama: 0.32, ke: 118, tipe: 'triangle', serang: 0.015 })
  },
  puncak: (c, o, t) => [0, 0.16, 0.32, 0.4, 0.56].forEach((d) => kentong(c, o, t + d)),
  tutup: (c, o, t) => urut(c, o, t, [1047, 784, 659], 0.26, { kuat: 0.15, lama: 0.7 }),
  rekap: (c, o, t) => {
    urut(c, o, t, [523, 659, 784, 1047], 0.12, { kuat: 0.12, lama: 0.35, tipe: 'triangle' })
    urut(c, o, t + 0.48, [1319, 1568], 0, { kuat: 0.06, lama: 0.8 })
  },
  beli: (c, o, t) => {
    cring(c, o, t)
    urut(c, o, t + 0.18, [1047, 1319, 1568], 0.07, { kuat: 0.07, lama: 0.22, tipe: 'triangle' })
  },
  guruh: (c, o, t) => {
    desis(c, o, t, 110, { kuat: 0.75, lama: 2.1, jenis: 'lowpass', serang: 0.12 })
    desis(c, o, t + 0.35, 70, { kuat: 0.6, lama: 1.7, jenis: 'lowpass', serang: 0.2 })
    desis(c, o, t, 420, { kuat: 0.12, lama: 0.5, jenis: 'lowpass', serang: 0.03 })
  },
  meong: (c, o, t) => {
    nada(c, o, t, 620, { kuat: 0.12, lama: 0.2, ke: 940, tipe: 'triangle', serang: 0.05 })
    nada(c, o, t + 0.2, 940, { kuat: 0.12, lama: 0.34, ke: 480, tipe: 'triangle', serang: 0.03 })
    nada(c, o, t + 0.2, 1880, { kuat: 0.03, lama: 0.28, ke: 960, serang: 0.03 })
  },
  padam: (c, o, t) => {
    nada(c, o, t, 420, { kuat: 0.16, lama: 0.6, ke: 48, tipe: 'sawtooth' })
    desis(c, o, t, 1800, { kuat: 0.2, lama: 0.05 })
  },
  nyala: (c, o, t) => {
    desis(c, o, t, 2400, { kuat: 0.22, lama: 0.04 })
    nada(c, o, t + 0.05, 90, { kuat: 0.16, lama: 0.35, ke: 240, tipe: 'triangle' })
    nada(c, o, t + 0.2, 880, { kuat: 0.08, lama: 0.3 })
  },
  gas: (c, o, t) => desis(c, o, t, 3300, { kuat: 0.16, lama: 0.8, serang: 0.05, jenis: 'highpass' }),
  genjreng: (c, o, t) => {
    // Dua genjrengan, senarnya dipetik berurutan.
    for (const [d, dasar] of [[0, [196, 247, 294, 392]], [0.42, [220, 262, 330, 440]]] as const) dasar.forEach((f, i) => nada(c, o, t + d + i * 0.018, f, { kuat: 0.08, lama: 0.42, tipe: 'triangle', serang: 0.002 }))
  },
  klakson: (c, o, t) => {
    for (const d of [0, 0.17]) for (const f of [494, 622]) nada(c, o, t + d, f, { kuat: 0.05, lama: 0.1, tipe: 'square', serang: 0.008 })
  },
  kereta: (c, o, t) => {
    for (const f of [311, 370, 466]) nada(c, o, t, f, { kuat: 0.07, lama: 1.1, tipe: 'sawtooth', serang: 0.12 })
    for (let i = 0; i < 6; i++) desis(c, o, t + 0.5 + i * 0.24, 260, { kuat: 0.3, lama: 0.07, jenis: 'lowpass' })
  },
  target: (c, o, t) => {
    urut(c, o, t, [784, 988, 1175, 1568], 0.085, { kuat: 0.11, lama: 0.3, tipe: 'triangle' })
    nada(c, o, t + 0.34, 2349, { kuat: 0.05, lama: 0.6 })
  },
} satisfies Record<string, Bunyi>

const TANGGA = [1047, 1175, 1319, 1568, 1760, 2093]

/** Nada piring mendarat. Makin beruntun sajiannya, makin tinggi. */
export function nadaSaji(c: Ctx, o: AudioNode, t: number, tingkat: number) {
  nada(c, o, t, TANGGA[tingkat]!, { kuat: 0.085, lama: 0.24, tipe: 'triangle' })
  nada(c, o, t + 0.05, TANGGA[tingkat]! * 1.5, { kuat: 0.03, lama: 0.16 })
}

export type NamaBunyi = keyof typeof BUNYI

/** Dua puncak suara tiap vokal, dalam Hz. Ini yang bikin "a" kedengaran beda dari "i". */
const VOKAL: Record<string, [number, number]> = { a: [820, 1350], i: [330, 2450], u: [360, 850], e: [540, 1950], o: [520, 980] }
const DESIS = 'sctkjzfh'

/**
 * Celoteh lucu: tiap suku kata dari teksnya jadi satu bunyi pendek dengan vokal yang sama, jadi iramanya ikut kalimatnya
 * walau katanya tidak jelas. Satu osilator untuk satu kalimat. Hasilnya lama ucapannya dalam detik.
 */
export function ucap(ctx: Ctx, out: AudioNode, t: number, teks: string, f0: number, rasa: 'biasa' | 'senang' | 'marah') {
  const suku = [...teks.toLowerCase().matchAll(/([^aiueo]*)([aiueo])/g)].slice(0, 15)
  if (!suku.length) return 0
  const naik = teks.endsWith('?') ? 1.35 : rasa === 'senang' ? 1.12 : 0.84
  const tempo = rasa === 'senang' ? 0.092 : rasa === 'marah' ? 0.104 : 0.1
  const lompat = rasa === 'senang' ? 0.2 : rasa === 'marah' ? 0.07 : 0.11
  const o = ctx.createOscillator()
  o.type = rasa === 'marah' ? 'square' : 'sawtooth'
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  const puncak = [0, 1].map((k) => {
    const b = ctx.createBiquadFilter()
    b.type = 'bandpass'
    b.Q.value = k ? 7 : 4.5
    const kuat = ctx.createGain()
    kuat.gain.value = k ? 0.5 : 1
    o.connect(b).connect(kuat).connect(g)
    return b
  })
  g.connect(out)
  // Suara tinggi berasal dari badan kecil, jadi puncak vokalnya ikut naik sedikit.
  const badan = 1 + (f0 - 200) / 900
  let w = t
  suku.forEach(([, depan, vokal], i) => {
    const maju = suku.length > 1 ? i / (suku.length - 1) : 1
    // Spasi dan koma jadi jeda kecil.
    if (i > 0 && /[\s,.!?]/.test(depan!)) w += /[,.!?]/.test(depan!) ? 0.09 : 0.028
    if ([...depan!].some((h) => DESIS.includes(h))) desis(ctx, out, w, depan!.includes('s') ? 5200 : 2600, { lama: 0.03, kuat: 0.05 })
    const f = f0 * (1 + (naik - 1) * maju ** 2) * (1 + lompat * Math.sin(i * 2.3 + teks.length)) * (rasa === 'senang' ? 1.1 : rasa === 'marah' ? 0.94 : 1)
    o.frequency.setValueAtTime(f * 1.06, w)
    o.frequency.exponentialRampToValueAtTime(f * 0.95, w + tempo)
    VOKAL[vokal!]!.forEach((hz, k) => puncak[k]!.frequency.setTargetAtTime(hz * badan, w, 0.008))
    g.gain.setTargetAtTime(0.42, w, 0.008)
    g.gain.setTargetAtTime(0.0001, w + tempo * 0.58, 0.014)
    w += tempo
  })
  o.start(t)
  o.stop(w + 0.12)
  return w + 0.12 - t
}

/** Render satu potongan jadi buffer yang menyambung mulus: ekornya ditumpuk ke awal. */
async function potongan(detik: number, ekor: number, isi: (c: OfflineAudioContext) => void) {
  const SR = 24000
  const c = new OfflineAudioContext(1, Math.ceil((detik + ekor) * SR), SR)
  isi(c)
  const penuh = await c.startRendering()
  const n = Math.round(detik * SR)
  const d = penuh.getChannelData(0)
  for (let i = n; i < d.length; i++) d[i - n]! += d[i]!
  const hasil = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: SR })
  hasil.copyToChannel(d.subarray(0, n), 0)
  return hasil
}

/** Malam habis hujan: gemuruh kota jauh, jangkrik, dan tetes air dari terpal. */
export const buatMalam = () =>
  potongan(12, 1, (c) => {
    const rng = createRng(SEED + 501)
    // Jangkrik: kepakan cepat, berkelompok, dua ekor yang tidak kompak.
    for (const [f, jeda, kuat] of [[4350, 1.5, 0.016], [4780, 2.4, 0.01]] as const) {
      for (let t = 0.2; t < 11.6; t += jeda) for (let i = 0; i < 9; i++) nada(c, c.destination, t + i * 0.055, f, { kuat, lama: 0.03, serang: 0.01 })
    }
    for (let i = 0; i < 16; i++) {
      const f = rng.range(700, 1300)
      nada(c, c.destination, rng.range(0, 11.8), f, { kuat: rng.range(0.015, 0.05), lama: 0.07, ke: f * 1.7 })
    }
  })

/** Hujan di atas terpal: gemuruh rata ditambah ketukan tetes yang acak. */
export const buatHujan = () =>
  potongan(7, 0.5, (c) => {
    const rng = createRng(SEED + 502)
    const lapis = (jenis: BiquadFilterType, f: number, kuat: number) => {
      const s = c.createBufferSource()
      const b = c.createBiquadFilter()
      const g = c.createGain()
      s.buffer = derau(c)
      s.loop = true
      b.type = jenis
      b.frequency.value = f
      g.gain.setValueAtTime(0.0001, 0)
      g.gain.linearRampToValueAtTime(kuat, 0.5)
      g.gain.setValueAtTime(kuat, 7)
      g.gain.linearRampToValueAtTime(0.0001, 7.5)
      s.connect(b).connect(g).connect(c.destination)
      s.start()
    }
    lapis('lowpass', 900, 0.1)
    lapis('highpass', 3800, 0.035)
    for (let i = 0; i < 230; i++) desis(c, c.destination, rng.range(0, 6.95), rng.range(500, 2100), { kuat: rng.range(0.015, 0.07), lama: rng.range(0.012, 0.035), q: 2.5 })
  })

const HZ = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
const KETUK = 60 / 96
/** Tiap bar: nada dasar bass, lalu tiga nada petikan. */
const KUNCI: [number, number, number, number][] = [
  [48, 64, 67, 72], [45, 64, 69, 72], [50, 65, 69, 74], [43, 62, 67, 71],
  [48, 64, 67, 72], [45, 64, 69, 72], [41, 65, 69, 72], [43, 62, 67, 71],
  [41, 65, 69, 72], [43, 62, 67, 71], [40, 64, 67, 71], [45, 64, 69, 72],
  [50, 65, 69, 74], [43, 62, 67, 71], [48, 64, 67, 72], [43, 62, 67, 71],
]
/** [nada, panjang ketukan]. 0 berarti diam. */
const MELODI: [number, number][] = [
  [76, 1.5], [74, 0.5], [72, 1], [67, 1], [69, 1.5], [72, 0.5], [69, 2], [74, 1.5], [72, 0.5], [69, 1], [65, 1], [67, 3], [0, 1],
  [76, 1.5], [74, 0.5], [72, 1], [76, 1], [79, 1.5], [76, 0.5], [72, 2], [69, 1], [72, 1], [77, 1], [76, 1], [74, 3], [0, 1],
  [69, 1], [72, 1], [77, 1.5], [76, 0.5], [74, 2], [71, 1], [67, 1], [76, 1.5], [74, 0.5], [71, 1], [67, 1], [69, 3], [0, 1],
  [77, 1], [76, 1], [74, 1], [72, 1], [71, 1], [74, 1], [67, 2], [72, 3], [0, 1], [0, 4],
]

/** Musik santai: bass, petikan bersahutan ala keroncong, shaker, dan melodi suling. 16 bar, diulang terus. */
export const buatMusik = () =>
  potongan(KUNCI.length * 4 * KETUK, 2, (c) => {
    const lembut = c.createBiquadFilter()
    lembut.type = 'lowpass'
    lembut.frequency.value = 3200
    lembut.connect(c.destination)
    KUNCI.forEach(([bass, ...nadaKunci], bar) => {
      const t0 = bar * 4 * KETUK
      nada(c, lembut, t0, HZ(bass), { kuat: 0.2, lama: 0.95, tipe: 'triangle', serang: 0.008 })
      nada(c, lembut, t0 + 2 * KETUK, HZ(bass + 7), { kuat: 0.15, lama: 0.8, tipe: 'triangle', serang: 0.008 })
      for (let i = 0; i < 16; i++) {
        const t = t0 + (i * KETUK) / 4
        // Dua ukulele: satu di ketukan genap, satu mengisi sela-selanya.
        if (i % 2 === 1 || i % 4 === 2) nada(c, lembut, t, HZ(nadaKunci[(i * 2 + bar) % 3]! + (i % 4 === 3 ? 12 : 0)), { kuat: i % 4 === 2 ? 0.075 : 0.042, lama: 0.2, tipe: 'triangle', serang: 0.003 })
        if (i % 2 === 0) desis(c, lembut, t, 6000, { kuat: i % 4 === 2 ? 0.02 : 0.01, lama: 0.04, jenis: 'highpass' })
      }
    })
    let k = 0
    for (const [m, n] of MELODI) {
      if (m) {
        const t = k * KETUK
        const lama = n * KETUK
        const o = c.createOscillator()
        const g = c.createGain()
        const getar = c.createOscillator()
        const dalam = c.createGain()
        o.frequency.value = HZ(m)
        getar.frequency.value = 5.2
        dalam.gain.setValueAtTime(0, t)
        dalam.gain.linearRampToValueAtTime(HZ(m) * 0.008, t + Math.min(0.5, lama))
        getar.connect(dalam).connect(o.frequency)
        g.gain.setValueAtTime(0.0001, t)
        g.gain.linearRampToValueAtTime(0.085, t + 0.05)
        g.gain.setValueAtTime(0.075, t + lama * 0.7)
        g.gain.linearRampToValueAtTime(0.0001, t + lama + 0.08)
        o.connect(g).connect(lembut)
        desis(c, lembut, t, HZ(m) * 2, { kuat: 0.018, lama: 0.09, q: 3, serang: 0.02 })
        o.start(t)
        getar.start(t)
        o.stop(t + lama + 0.1)
        getar.stop(t + lama + 0.1)
      }
      k += n
    }
  })
