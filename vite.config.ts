import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Relatif, supaya hasil build bisa ditaruh di subfolder mana pun (mis. GitHub Pages).
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    // three.js sendiri sudah ~700 kB, jadi batas peringatannya dinaikkan.
    chunkSizeWarningLimit: 1200,
  },
})
