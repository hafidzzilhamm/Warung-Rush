import { Bone, Group, MathUtils, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three'
import { pegas } from '../../lib/rasa'
import { getMaterials } from '../materials'
import { getKarakter, SENDI, TULANG, type IdOrang, type Karakter, type NamaTulang } from './rangka'

export const SKALA_ORANG = 1.14

export interface Pose {
  /** Meter per detik. */
  laju: number
  duduk?: boolean
  bawaNampan?: boolean
  makan?: boolean
  /** Sedang menyentuh sesuatu (masak, terima uang). */
  sibuk?: boolean
  /** Tangan kanan mengangkat payung. */
  payung?: boolean
  /** Tangan kiri memegang leher gitar, tangan kanan memetik kalau `sibuk`. */
  gitar?: boolean
  /** Dua tangan di setang motor. */
  setang?: boolean
  suasana?: 'biasa' | 'senang' | 'marah'
  /** Lompat senang atau menghentak kaki. */
  luapan?: boolean
}

const damp = MathUtils.damp
const LAMA_LONJAK = 0.38

/** Tempat kamera berdiri, diisi `Mesin` tiap frame. */
export const mataKamera = new Vector3()
/** Lebih dari ini (meter) pakai versi ringan. Ada jaraknya supaya tidak bolak-balik. */
const JAUH = { masuk: 5.6, keluar: 5.1 }

/** Satu orang bertulang. Semua gerakannya dihitung dari Pose, tanpa file animasi. */
export class Orang3D extends Group {
  private readonly t: Record<NamaTulang, Bone>
  private readonly skeleton: Skeleton
  /** Bisa dipatok, misalnya buat foto album. */
  rincian: 'otomatis' | 'dekat' | 'jauh' = 'otomatis'
  private readonly karakter: Karakter
  private readonly mesh: SkinnedMesh
  private fase: number
  private waktu = Math.random() * 10
  private jalan = 0
  private duduk = 0
  private bawa = 0
  private luap = 0
  private buka = 0
  private senyum = 1
  private lonjakan = 1
  /** Tempat menaruh nampan, ikut naik-turun bersama badan. */
  readonly tangan = new Group()

  constructor(id: IdOrang) {
    super()
    const k = getKarakter(id)
    const nama = Object.keys(TULANG) as NamaTulang[]
    const bones = nama.map(() => new Bone())
    this.t = Object.fromEntries(nama.map((n, i) => [n, bones[i]!])) as Record<NamaTulang, Bone>
    const pasang = (anak: NamaTulang, induk: NamaTulang) => {
      this.t[induk].add(this.t[anak])
      const a = SENDI[anak]
      const b = SENDI[induk]
      this.t[anak].position.set(a[0] - b[0], a[1] - b[1], a[2] - b[2])
    }
    pasang('badan', 'akar')
    pasang('kepala', 'badan')
    pasang('mata', 'kepala')
    pasang('alisKiri', 'kepala')
    pasang('alisKanan', 'kepala')
    pasang('mulut', 'kepala')
    pasang('mulutBuka', 'kepala')
    pasang('lenganKiri', 'badan')
    pasang('lenganKanan', 'badan')
    pasang('kakiKiri', 'akar')
    pasang('kakiKanan', 'akar')
    this.karakter = k
    const mesh = (this.mesh = new SkinnedMesh(k.geo, getMaterials().orang))
    mesh.add(this.t.akar)
    mesh.updateMatrixWorld(true)
    this.skeleton = new Skeleton(bones)
    mesh.bind(this.skeleton)
    // Batas tetap yang longgar, supaya tidak perlu dihitung ulang dari tulang.
    mesh.boundingSphere = new Sphere(new Vector3(0, 0.8, 0), 1.4)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.add(mesh)
    this.tangan.position.set(0, 0.37, 0.36)
    this.t.badan.add(this.tangan)
    this.scale.setScalar(SKALA_ORANG * k.tampang.tinggi)
    this.fase = this.waktu
  }

  /** Dari jauh detailnya tidak kelihatan, jadi cukup pakai seperempat segitiganya. */
  private pilihRincian() {
    const { geo, geoJauh } = this.karakter
    if (this.rincian !== 'otomatis') {
      this.mesh.geometry = this.rincian === 'jauh' ? geoJauh : geo
      return
    }
    const e = this.matrixWorld.elements
    const d = Math.hypot(mataKamera.x - e[12]!, mataKamera.y - e[13]!, mataKamera.z - e[14]!)
    if (this.mesh.geometry === geo ? d > JAUH.masuk : d < JAUH.keluar) this.mesh.geometry = this.mesh.geometry === geo ? geoJauh : geo
  }

  /** Badan mengkeret sebentar lalu melenting, tanda baru selesai sesuatu. `tunda` dalam detik. */
  lonjak(tunda = 0) {
    this.lonjakan = -tunda / LAMA_LONJAK
  }

  gerak(p: Pose, dt: number) {
    const { t } = this
    this.pilihRincian()
    const w = (this.waktu += dt)
    this.fase += p.laju * dt * 4.6
    this.jalan = damp(this.jalan, Math.min(1, p.laju / 1.4), 10, dt)
    this.duduk = damp(this.duduk, p.duduk ? 1 : 0, 9, dt)
    this.bawa = damp(this.bawa, p.bawaNampan ? 1 : 0, 12, dt)
    this.luap = damp(this.luap, p.luapan ? 1 : 0, 12, dt)
    const j = this.jalan
    const ayun = Math.sin(this.fase)
    const napas = Math.sin(w * 2.1)
    const marah = p.suasana === 'marah'
    const pantul = Math.abs(Math.sin(w * 8))
    const lompat = this.luap * (marah ? 0 : pantul * 0.3)
    const hentak = this.luap * (marah ? 1 : 0)

    t.akar.position.y = Math.abs(Math.cos(this.fase)) * 0.028 * j + lompat - this.duduk * 0.045
    t.badan.rotation.set(j * 0.09 + (p.makan ? 0.1 + Math.sin(w * 3.4) * 0.04 : 0), Math.sin(this.fase) * -0.1 * j, Math.sin(w * 0.9) * 0.018 + hentak * Math.sin(w * 22) * 0.05)
    // Gepeng waktu mendarat, memanjang waktu di udara.
    if (this.lonjakan < 1) this.lonjakan += dt / LAMA_LONJAK
    const lentur = (marah ? 0 : this.luap * (pantul - 0.45) * 0.16) - pegas(this.lonjakan) * 0.13
    t.akar.scale.set(1 - lentur * 0.6, 1 + lentur, 1 - lentur * 0.6)
    t.akar.rotation.z = this.luap * (marah ? 0 : Math.sin(w * 8) * 0.09)
    t.badan.scale.y = 1 + napas * 0.008
    t.kepala.rotation.set(Math.sin(w * 1.3) * 0.03 + (p.makan ? 0.14 + Math.sin(w * 3.4) * 0.1 : 0) + (p.sibuk ? 0.18 : 0), Math.sin(w * 0.55) * 0.16 * (1 - j), Math.sin(w * 0.9 + 1) * 0.03 + hentak * Math.sin(w * 22) * 0.06)

    const lutut = -1.42 * this.duduk
    t.kakiKiri.rotation.x = lutut + ayun * 0.75 * j - hentak * Math.max(0, Math.sin(w * 16)) * 0.7
    t.kakiKanan.rotation.x = lutut - ayun * 0.75 * j - hentak * Math.max(0, -Math.sin(w * 16)) * 0.7

    const angkat = lompat > 0 ? this.luap * 2.5 : 0
    const kerja = p.sibuk ? 1 : 0
    const dasar = (1 - this.bawa) * (1 - angkat / 2.5)
    t.lenganKiri.rotation.x = dasar * (-ayun * 0.6 * j - this.duduk * 0.75 - kerja * (0.9 + Math.sin(w * 14) * 0.25)) - this.bawa * 1.12 - angkat
    t.lenganKanan.rotation.x = dasar * (ayun * 0.6 * j - this.duduk * 0.75 - kerja * (0.9 - Math.sin(w * 14) * 0.25) - (p.makan ? 0.55 + Math.sin(w * 3.4) * 0.6 : 0)) - this.bawa * 1.12 - angkat
    t.lenganKiri.rotation.z = -angkat * 0.12 + this.bawa * 0.12
    t.lenganKanan.rotation.z = angkat * 0.12 - this.bawa * 0.12

    if (p.payung) t.lenganKanan.rotation.set(-1.25, 0, 0.12)
    if (p.setang) {
      t.lenganKiri.rotation.set(-1.05, 0, 0.1)
      t.lenganKanan.rotation.set(-1.05, 0, -0.1)
    }
    if (p.gitar) {
      t.lenganKiri.rotation.set(-1.15, 0, -0.35)
      t.lenganKanan.rotation.set(-0.72 + (p.sibuk ? Math.sin(w * 13) * 0.2 : 0), 0, -0.5)
    }

    // Alis: miring ke dalam waktu marah, terangkat waktu senang.
    const alis = marah ? -0.5 : p.suasana === 'senang' ? 0.16 : 0
    t.alisKiri.rotation.z = damp(t.alisKiri.rotation.z, alis, 10, dt)
    t.alisKanan.rotation.z = damp(t.alisKanan.rotation.z, -alis, 10, dt)
    const naik = SENDI.alisKiri[1] - SENDI.kepala[1] + (marah ? -0.022 : p.suasana === 'senang' ? 0.016 : 0)
    t.alisKiri.position.y = t.alisKanan.position.y = damp(t.alisKiri.position.y, naik, 10, dt)

    // Mulut: tertawa waktu puas, mengunyah waktu makan, melengkung ke bawah waktu kesal.
    const kunyah = p.makan ? 0.25 + Math.abs(Math.sin(w * 5)) * 0.55 : 0
    this.buka = damp(this.buka, p.luapan && !marah ? 1 : kunyah, 16, dt)
    this.senyum = damp(this.senyum, marah ? -0.85 : 1, 9, dt)
    const terbuka = this.buka > 0.12
    t.mulutBuka.scale.set(terbuka ? 0.7 + this.buka * 0.3 : 0.001, terbuka ? this.buka : 0.001, terbuka ? 1 : 0.001)
    t.mulut.scale.set(terbuka ? 0.001 : 1, terbuka ? 0.001 : this.senyum, terbuka ? 0.001 : 1)

    // Kedip tiap tiga detikan.
    const k = w % 3.1
    t.mata.scale.y = k < 0.14 ? Math.max(0.08, Math.abs(k - 0.07) / 0.07) : 1
  }

  /** Geometri dan material dipakai bersama; yang milik sendiri cuma tekstur tulang. */
  buang() {
    this.skeleton.dispose()
  }
}
