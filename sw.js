/* Offline-Unterstützung: immer zuerst das Netz (damit neue Bilder sofort da sind), sonst der Zwischenspeicher.
   Ab 1.23 (Schalter /__tcg_swr im Speicher „gen1-flags“): Kartenbilder sofort aus dem Speicher, im Hintergrund aktualisieren.
   15.12.2026 (erst Admin + Tester, Schalter /__tcg_fast, gesetzt von js/next/pre.js):
   - alle Bilder (Karten, Packs, Slot, Icons) sofort aus dem Speicher, im Hintergrund prüfen
   - Code + Daten (js, css, json): beim Server nur nachfragen, ob sich etwas geändert hat (ETag → meist „304“, fast keine Daten),
     gespeichert ohne ?v=…; antwortet das Netz nicht in 3,5 s, kommt die gespeicherte Version */
const C = 'gen1-v1';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const flag = (name) => { let p = null, t = 0, on = false; // „an“ 60 s merken, „aus“ nur 5 s (damit ein neu gesetzter Schalter schnell greift)
  return () => { if (!p || Date.now() - t > (on ? 60000 : 5000)) { t = Date.now(); p = caches.open('gen1-flags').then(c => c.match(location.origin + name)).then(r => (on = !!r)).catch(() => false); } return p; };
};
const swrOn = flag('/__tcg_swr'), fastOn = flag('/__tcg_fast');
const netFirst = r => fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r));
const store = (k, res) => { if (res && res.ok && res.type === 'basic') { const cp = res.clone(); caches.open(C).then(c => c.put(k, cp)).catch(() => {}); } return res; };
/* 15.12.2026: Bilder aus dem Speicher nur noch alle 6 Std. im Hintergrund prüfen (vorher bei JEDEM Anzeigen – beim Scrollen durchs
   Album Hunderte Anfragen gleichzeitig, das bremste und kostete Akku/Daten) */
const seen = new Map();
const swr = (e, r) => caches.match(r).then(hit => {
  const k = r.url, t = seen.get(k) || 0;
  if (hit && Date.now() - t < 6 * 3600e3) return hit;
  seen.set(k, Date.now());
  const upd = fetch(r).then(res => store(r, res));
  if (hit) { e.waitUntil(upd.catch(() => {})); return hit; }
  return upd.catch(() => caches.match(r));
});
const MEDIA = /\.(webp|jpe?g|png|gif|mp3|m4a|ogg|wav|woff2)$/i, CODE = /\.(js|css|json|webmanifest)$/i;
const codeKey = u => { const x = new URL(u); x.search = ''; return x.href; };
const fastCode = (e, r) => {
  const k = codeKey(r.url);
  const net = fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => store(k, res));
  e.waitUntil(net.catch(() => {}));
  const slow = new Promise(ok => setTimeout(ok, 3500)).then(() => caches.match(k)).then(h => h || net);
  return Promise.race([net, slow]).catch(() => caches.match(k).then(h => h || Response.error()));
};
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const art = /\/artworks\//.test(u.pathname);
  e.respondWith(fastOn().then(fast => {
    if (fast && r.mode !== 'navigate') {
      if (MEDIA.test(u.pathname)) return swr(e, r);
      if (CODE.test(u.pathname)) return fastCode(e, r);
    }
    if (art) return swrOn().then(on => on ? swr(e, r) : netFirst(r));
    return netFirst(r);
  }));
});
