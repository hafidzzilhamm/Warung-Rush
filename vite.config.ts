import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Tulis sw.js berisi daftar semua berkas hasil build. Versinya berubah kalau ada isi yang berubah. */
function berkasLuring(): Plugin {
  return {
    name: 'berkas-luring',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const publik = readdirSync('public')
      const sidik = createHash('sha256')
      for (const n of Object.keys(bundle).sort()) {
        const b = bundle[n]!
        sidik.update(n).update(b.type === 'chunk' ? b.code : b.source)
      }
      for (const n of publik) sidik.update(n).update(readFileSync(`public/${n}`))
      const berkas = ['./', ...[...Object.keys(bundle).filter((n) => n !== 'index.html'), ...publik].sort().map((n) => `./${n}`)]
      const source = readFileSync('src/sw.js', 'utf8').replace('__VERSI__', sidik.digest('hex').slice(0, 12)).replace('__BERKAS__', JSON.stringify(berkas))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

export default defineConfig({
  // Relatif, supaya hasil build bisa ditaruh di subfolder mana pun (mis. GitHub Pages).
  base: './',
  plugins: [react(), tailwindcss(), berkasLuring()],
  build: {
    // three.js sendiri sudah ~700 kB, jadi batas peringatannya dinaikkan.
    chunkSizeWarningLimit: 1200,
  },
})
