/* Menyimpan seluruh game di HP, jadi bisa dibuka tanpa internet. Daftar berkas dan versinya diisi waktu build, lihat vite.config.ts. */
const VERSI = '__VERSI__'
const BERKAS = __BERKAS__
const AWALAN = 'warung-rush-'
const CACHE = AWALAN + VERSI

self.addEventListener('install', (e) => {
  // no-cache: jangan sampai versi baru terisi berkas lama dari cache biasa.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BERKAS.map((b) => new Request(b, { cache: 'no-cache' })))))
})

// Versi baru menunggu sampai semua tab lama ditutup, supaya yang sedang main tidak kehilangan berkasnya.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith(AWALAN) && n !== CACHE).map((n) => caches.delete(n)))))
})

/** Halaman selalu dicoba dari internet dulu. Kalau tidak ada atau kelamaan, pakai yang tersimpan. */
async function halaman(req) {
  const simpanan = await caches.match('./', { cacheName: CACHE })
  if (!simpanan) return fetch(req)
  const batas = new Promise((r) => setTimeout(r, 4000))
  const baru = await Promise.race([fetch(req).catch(() => null), batas])
  return baru?.ok ? baru : simpanan
}

self.addEventListener('fetch', (e) => {
  const { request: req } = e
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return
  if (req.mode === 'navigate') return e.respondWith(halaman(req))
  e.respondWith(caches.match(req, { cacheName: CACHE }).then((r) => r ?? fetch(req)))
})
