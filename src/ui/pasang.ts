import { create } from 'zustand'

/** Memasang game di layar utama HP, dan menyiapkan supaya bisa dibuka tanpa internet. */

interface AjakanPasang extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/** Di dalam halaman lain, misalnya pratinjau, tidak ada yang bisa dipasang. */
const diHalamanSendiri = typeof window !== 'undefined' && window.top === window && window.isSecureContext
const terpasang = typeof matchMedia !== 'undefined' && matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches && typeof document !== 'undefined' && !document.fullscreenElement
const iOS = typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))

export const usePasang = create<{ ajakan: AjakanPasang | null }>(() => ({ ajakan: null }))

/** iPhone tidak punya tombol pasang, jadi cuma bisa dikasih tahu caranya. */
export const pasangLewatSafari = iOS && diHalamanSendiri && !terpasang

export async function pasangGame() {
  const { ajakan } = usePasang.getState()
  if (!ajakan) return
  // Ajakannya cuma bisa dipakai sekali.
  usePasang.setState({ ajakan: null })
  await ajakan.prompt()
}

/** Dipanggil sekali di awal, sebelum React jalan, supaya ajakan dari browser tidak kelewat. */
export function siapkanPasang() {
  if (!diHalamanSendiri) return
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    usePasang.setState({ ajakan: e as AjakanPasang })
  })
  addEventListener('appinstalled', () => usePasang.setState({ ajakan: null }))
  // Minta browser tidak menghapus simpanan waktu memorinya penuh. Firefox memunculkan pertanyaan, jadi dilewat.
  if (!navigator.userAgent.includes('Firefox')) void navigator.storage?.persist?.().catch(() => {})
  if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}))
}
