import { create } from 'zustand'

interface AppState {
  /** 0..1, kemajuan pembuatan tekstur. */
  progress: number
  teksturSiap: boolean
  /** Scene sudah tampil dan environment map sudah terpotret. */
  siap: boolean
  seedPembeli: number
  setProgress(p: number): void
  setTeksturSiap(): void
  setSiap(): void
  gantiPembeli(): void
}

export const useApp = create<AppState>((set) => ({
  progress: 0,
  teksturSiap: false,
  siap: false,
  seedPembeli: Number(new URLSearchParams(location.search).get('pembeli')) || 1,
  setProgress: (progress) => set({ progress }),
  setTeksturSiap: () => set({ teksturSiap: true }),
  setSiap: () => set({ siap: true }),
  gantiPembeli: () => set((s) => ({ seedPembeli: s.seedPembeli + 1 })),
}))
