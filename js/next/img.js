/* 1.23 (Test: Admin + chrisslock) – Kartenbilder schneller laden und nicht mehr „reinpoppen“:
   - kleine Karten nutzen artworks/mini (max. 400 px statt 640 px) und laden erst, wenn sie in die Nähe kommen
   - jede Karte zeigt sofort eine winzige, unscharfe Vorschau ihres Bildes (data/lqip.json), bis das echte Bild da ist
   - freigestellte Figuren (cut) blenden sanft ein
   - Bilder kommen aus dem Speicher des Handys und werden im Hintergrund aktualisiert (Schalter für den Service Worker) */
(function () {
  const G = window.G;
  let LQ = null, MINI = null;
  const baseOf = p => { const m = /([^/]+?)\.(?:webp|jpe?g|png)(?:\?.*)?$/i.exec(p || ''); return m ? m[1] : null; };
  window.IMG_HOOK = (c, img, cls) => {
    if (!LQ) return img;
    const mini = /\bmini\b/.test(cls), out = { ...img }, q = {};
    let any = false;
    ['art', 'bg', 'cut'].forEach(k => {
      const b = baseOf(img[k]); if (!b || !MINI.has(b)) return; // nur für Bilder, zu denen es die kleinen Versionen gibt
      if (mini) out[k] = `artworks/mini/${b}.webp`;
      if (LQ[b]) q[k] = LQ[b];
      any = true;
    });
    if (any) out.o = { q, lazy: mini, fi: true };
    return out;
  };
  // freigestellte Figuren sanft einblenden, sobald geladen (Sicherung per CSS: spätestens nach 3 s sichtbar)
  const shown = e => { const t = e.target; if (t && t.tagName === 'IMG' && t.classList.contains('fi')) t.classList.add('in'); };
  /* 15.12.2026 21:40: kleine Bilder ~2 Bildschirmhöhen bevor sie sichtbar werden schon laden (statt alle auf einmal – das blockierte
     auf dem iPhone fast 1 s – oder erst ganz knapp wie beim normalen „lazy“) */
  const pre = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.loading = 'eager'; pre.unobserve(e.target); } }), { rootMargin: '1600px 0px' }) : null;
  const watch = root => pre && root.querySelectorAll && root.querySelectorAll('img[loading="lazy"]').forEach(i => pre.observe(i));
  // schon geladene Bilder (aus dem Speicher) sofort zeigen, ohne Einblenden
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && n.querySelectorAll) { n.querySelectorAll('img.fi:not(.in)').forEach(i => { if (i.complete && i.naturalWidth) i.classList.add('in', 'now'); }); watch(n); } }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('load', shown, true); document.addEventListener('error', shown, true);
  // Service Worker: Kartenbilder zuerst aus dem Speicher
  try { caches.open('gen1-flags').then(c => c.put(new Request(location.origin + '/__tcg_swr'), new Response('1'))).catch(() => {}); } catch { /* egal */ }
  fetch('data/lqip.json').then(r => r.json()).then(d => {
    LQ = d.q || {}; MINI = new Set(d.m || []);
    const av = document.getElementById('v-album');
    if (av && !av.hidden && G.renderAlbum) G.renderAlbum();
  }).catch(() => {});
})();
