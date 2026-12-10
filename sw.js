/* Offline-Unterstützung: immer zuerst das Netz (damit neue Bilder sofort da sind), sonst der Zwischenspeicher.
   Ab 1.23 (erst Admin + Tester, Schalter /__tcg_swr im Speicher „gen1-flags“): Kartenbilder sofort aus dem Speicher, im Hintergrund aktualisieren. */
const C = 'gen1-v1';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
let swr = null, swrT = 0;
const swrOn = () => {
  if (!swr || Date.now() - swrT > 30000) { swrT = Date.now(); swr = caches.open('gen1-flags').then(c => c.match(location.origin + '/__tcg_swr')).then(r => !!r).catch(() => false); }
  return swr;
};
const netFirst = r => fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (/\/artworks\//.test(new URL(r.url).pathname)) {
    e.respondWith(swrOn().then(on => {
      if (!on) return netFirst(r);
      return caches.match(r).then(hit => {
        const upd = fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; });
        if (hit) { e.waitUntil(upd.catch(() => {})); return hit; }
        return upd.catch(() => caches.match(r));
      });
    }));
    return;
  }
  e.respondWith(netFirst(r));
});
