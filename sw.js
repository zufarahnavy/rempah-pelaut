/* Service worker: cangkang aplikasi tersedia offline (PWA).
   - Halaman, CSS & JS: ambil dari jaringan dulu (versi terbaru langsung terpakai setelah update),
     salinan cache hanya dipakai saat offline.
   - Gambar di assets/: cache dulu (jarang berubah).
   - Permintaan ke Apps Script (lintas domain) tidak disentuh — antrean offline diurus js/core.js. */
const VERSI = 'rp-2.1.0';
const CANGKANG = ['./', 'index.html', 'css/style.css?v=2.1.0', 'js/config.js?v=2.1.0', 'js/core.js?v=2.1.0', 'js/gerak.js?v=2.1.0', 'js/charts.js?v=2.1.0', 'js/app.js?v=2.1.0', 'js/dokumen.js?v=2.1.0', 'js/pages-catat.js?v=2.1.0', 'js/pages-keuangan.js?v=2.1.0', 'js/pages-belanja.js?v=2.1.0', 'js/pages-acara.js?v=2.1.0', 'js/pages-admin.js?v=2.1.0', 'js/pages-dana.js?v=2.1.0', 'js/lib/jspdf.umd.min.js?v=2.5.1', 'js/lib/jspdf.plugin.autotable.min.js?v=3.8.2', 'js/lib/xlsx.full.min.js?v=0.18.5', 'assets/logo-256.png', 'assets/logo-doc.png', 'assets/favicon-32.png', 'assets/img/menu/ice.svg', 'assets/img/menu/default.svg', 'assets/img/aset/lainnya.svg', 'manifest.webmanifest'];
/* satu berkas gagal (mis. 404) tidak boleh menggagalkan seluruh pemasangan */
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSI).then((c) => Promise.all(CANGKANG.map((u) => c.add(u).catch(() => null)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSI).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
const simpan = (req, res) => { if (res && res.ok) { const c = res.clone(); caches.open(VERSI).then((ca) => ca.put(req, c)); } return res; };
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/assets\//.test(u.pathname)) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => simpan(e.request, r))));
    return;
  }
  e.respondWith(fetch(e.request).then((r) => simpan(e.request, r)).catch(() => caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined))));
});
