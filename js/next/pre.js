/* 15.12.2026 (Test: Admin + Tester) – Beim ersten Start alles aufs Handy laden, danach fast nichts mehr aus dem Netz.
   - Schalter /__tcg_fast für den Service Worker (sw.js): Bilder nur noch aus dem Speicher, Code/Daten nur „hat sich was geändert?“ fragen
   - erster Start: Startbildschirm mit Fortschritt lädt alle Kartenbilder (klein + groß), Pack-, Slot- und Gen-Bilder und rechnet die Diamant-Mosaike vor
   - später: nur neue/fehlende Dateien leise im Hintergrund nachladen
   Merker: localStorage tcg.pre (fertig geladene Dateien), tcg.pre.ok (erster Durchlauf komplett), tcg.swfast (Schalter gesetzt) */
(function () {
  const T = window.TCG, CV = 'gen1-v1', KEY = 'tcg.pre', OK = 'tcg.pre.ok';
  const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* voll */ } } };
  try { caches.open('gen1-flags').then(c => c.put(new Request(location.origin + '/__tcg_fast'), new Response('1'))).then(() => ls.set('tcg.swfast', '1')).catch(() => {}); } catch { /* egal */ }
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch { /* egal */ }
  if (!('caches' in window)) return;
  /* 16.12.2026: Bilder-Neuladen nach dem Update (Gen 2 neu sortiert, Editor überträgt gesammelt) – einmal alle Bilder neu holen */
  const PRE_V = '2', resetP = ls.get('tcg.pre.v') === PRE_V ? Promise.resolve() : (ls.set(KEY, '[]'), ls.set(OK, ''), caches.open(CV).then(async c => {
    for (const r of await c.keys()) if (/\.(webp|jpe?g|png)(\?|$)/i.test(r.url) && !/\/icons\//.test(r.url)) await c.delete(r);
  }).catch(() => {}).then(() => ls.set('tcg.pre.v', PRE_V)));

  const abs = p => new URL(p, document.baseURI).href;
  const IMG = /\.(webp|jpe?g|png)$/i;
  const getJ = async p => { try { const r = await fetch(p); return r.ok ? await r.json() : null; } catch { return null; } };
  const walk = (o, out) => { if (!o) return out; if (typeof o === 'string') { if (IMG.test(o) && !/^(https?:|data:|blob:)/.test(o)) out.add(o.replace(/^\.\//, '')); }
    else if (Array.isArray(o)) o.forEach(v => walk(v, out)); else if (typeof o === 'object') Object.values(o).forEach(v => walk(v, out)); return out; };

  async function plan() {
    const [cards, gens, pack, slot, lq] = await Promise.all(['data/cards.json', 'data/gens.json', 'data/pack.json', 'data/slot.json', 'data/lqip.json'].map(getJ));
    const all = new Set(['icons/icon-512.png', 'icons/apple-touch-icon.png']);
    [cards, gens, pack, slot].forEach(j => walk(j, all));
    const mini = new Set((lq && lq.m) || []);
    mini.forEach(b => all.add(`artworks/mini/${b}.webp`));
    const big = p => /^artworks\/[^/]+$/.test(p); // große Artworks zuletzt
    const files = [...all].sort((a, b) => big(a) - big(b));
    // Diamant-Karten: Mosaik groß (Ansicht) + klein (Album) vorberechnen
    const gems = [];
    const list = [...((cards && cards.cards) || []), ...(((gens && gens.gens) || []).flatMap(g => g.cards || []))];
    for (const c of list) {
      let d = ''; try { d = T.design(c); } catch { /* egal */ }
      if (d !== 'diamond' || !c.img) continue;
      for (const k of ['art', 'bg']) {
        const src = c.img[k]; if (!src) continue;
        gems.push([src, false]);
        const m = /([^/]+?)\.(?:webp|jpe?g|png)$/i.exec(src), b = m && m[1];
        gems.push([b && mini.has(b) ? `artworks/mini/${b}.webp` : (c.img.t && c.img.t[k]) || src, true]);
      }
    }
    return { files, gems };
  }

  /* ---------- Startbildschirm mit Fortschritt ---------- */
  let ui = null;
  const st = document.createElement('style');
  st.textContent = `#splash .sp-pre{display:flex;flex-direction:column;align-items:center;gap:10px;width:min(82vw,340px);text-align:center;color:#fff;font:500 13px/1.35 -apple-system,system-ui,sans-serif}
#splash .sp-pre b{font-size:15px;font-weight:700}#splash .sp-pre small{color:rgba(255,255,255,.55);font-size:12px}
#splash .sp-bar{width:100%;height:6px;border-radius:6px;background:rgba(255,255,255,.12);overflow:hidden}#splash .sp-bar i{display:block;height:100%;width:0;border-radius:6px;background:linear-gradient(90deg,#9b7bff,#5fd3ff);transition:width .3s}
#splash .sp-n{font-variant-numeric:tabular-nums;color:rgba(255,255,255,.8)}
#splash .sp-skip{margin-top:6px;padding:10px 16px;border:0;border-radius:12px;background:rgba(255,255,255,.14);color:#fff;font:600 13px -apple-system,system-ui,sans-serif}
#splash.pre .sp-in{gap:22px}#splash.pre img{width:min(34vw,150px)}`;
  document.head.appendChild(st);
  function showUI() {
    let s = document.getElementById('splash');
    if (!s || s.classList.contains('out')) {
      s && s.remove();
      s = document.createElement('div'); s.id = 'splash'; if (ls.get('tcg.dark') === '1') s.style.background = '#10161f'; else if (ls.get('tcg.look') === '1') s.className = 'lk';
      s.innerHTML = '<div class="sp-in"><img src="icons/icon-512.png" alt=""><i class="sp-ring"></i><span class="sp-tx" id="spTx">Lädt …</span></div>';
      document.body.appendChild(s);
    }
    s.hidden = false; s.classList.add('pre');
    const box = document.createElement('div'); box.className = 'sp-pre';
    box.innerHTML = `<b>Karten werden geladen</b>
      <div class="sp-bar"><i></i></div><span class="sp-n">Wird vorbereitet …</span>
      <small>Einmalig ca. 30 MB. Danach startet das Spiel ohne Wartezeit.</small>
      <button type="button" class="sp-skip" hidden>Weiter – Rest im Hintergrund laden</button>`;
    s.querySelector('.sp-in').appendChild(box);
    const tx = s.querySelector('#spTx'); if (tx) tx.hidden = true;
    ui = { s, bar: box.querySelector('.sp-bar i'), n: box.querySelector('.sp-n'), skip: box.querySelector('.sp-skip') };
    return ui;
  }
  const mb = b => (b / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' MB';

  async function run(splash) {
    await resetP;
    const { files, gems } = await plan();
    let done = new Set(); try { done = new Set(JSON.parse(ls.get(KEY) || '[]')); } catch { /* neu */ }
    const cache = await caches.open(CV);
    const sw = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
    // Wurde der Speicher vom System geleert? Dann alles neu.
    if (done.size) { const probe = files.find(f => done.has(f)); if (probe && !(await caches.match(abs(probe)))) { done = new Set(); ls.set(OK, ''); } }
    const todo = files.filter(f => !done.has(f));
    const total = todo.length + gems.length;
    let n = 0, bytes = 0, saveT = 0, full = false;
    const save = force => { if (force || Date.now() - saveT > 1500) { saveT = Date.now(); ls.set(KEY, JSON.stringify([...done])); } };
    const tick = () => { if (!ui) return; const p = total ? n / total : 1; ui.bar.style.width = (p * 100).toFixed(1) + '%';
      ui.n.textContent = `${Math.round(p * 100)} % · ${n} von ${total} · ${mb(bytes)}`; };
    tick();
    const one = async f => {
      const u = abs(f);
      try {
        if (await caches.match(u)) { done.add(f); return; }
        const ac = 'AbortController' in window ? new AbortController() : null, to = setTimeout(() => ac && ac.abort(), 25000);
        const r = await fetch(u, { signal: ac && ac.signal }); clearTimeout(to);
        if (!r.ok) return; // fehlt auf dem Server → beim nächsten Mal nochmal
        const buf = await r.clone().arrayBuffer(); bytes += buf.byteLength;
        if (!sw) await cache.put(u, r); // mit Service Worker speichert der schon selbst
        done.add(f);
      } catch (e) { if (e && e.name === 'QuotaExceededError') full = true; }
    };
    let i = 0;
    const worker = async () => { while (i < todo.length && !full) { const f = todo[i++]; await one(f); n++; tick(); save(); } };
    await Promise.all(Array.from({ length: splash ? 6 : 2 }, worker));
    n = todo.length; tick();
    for (const [src, small] of gems) { try { await T.gemWarm(src, small); } catch { /* egal */ } n++; tick(); }
    save(true);
    if (todo.every(f => done.has(f))) ls.set(OK, '1');
    /* 22.12.2026: Kartenbilder sind jetzt WebP (zusammen ~27 statt ~117 MB) – alte PNG/JPG, die keine Karte mehr benutzt, aus dem Handy-Speicher räumen */
    if (todo.every(f => done.has(f))) try { const keep = new Set(files.map(abs)); for (const r of await cache.keys()) { const u = r.url.split('?')[0]; if (/\/artworks\/.*\.(png|jpe?g)$/i.test(u) && !keep.has(u) && !keep.has(r.url)) await cache.delete(r); } } catch { /* egal */ }
  }

  const first = ls.get(OK) !== '1';
  if (first) {
    showUI();
    window.SPLASH_BUSY = true;
    let release;
    window.SPLASH_WAIT = new Promise(r => { release = () => { window.SPLASH_BUSY = false; r(); }; });
    const t0 = Date.now();
    setTimeout(() => { if (ui && window.SPLASH_BUSY) { ui.skip.hidden = false; ui.skip.onclick = release; } }, 8000);
    // Startbildschirm erst schließen, wenn die App fertig ist (beta.js ruft SPLASH_DONE) UND alles geladen bzw. „Weiter“ gedrückt ist
    window.SPLASH_DONE = () => window.SPLASH_WAIT.then(() => { const s = ui.s; if (s.classList.contains('out')) return; s.classList.add('out'); setTimeout(() => s.remove(), 500); });
    run(true).catch(() => {}).then(() => {
      if (ui) { ui.n.textContent = 'Fertig ✓'; ui.bar.style.width = '100%'; ui.skip.hidden = true; }
      setTimeout(release, Date.now() - t0 < 1500 ? 0 : 400);
    });
  } else {
    setTimeout(() => run(false).catch(() => {}), 4000); // leise: neue/fehlende Dateien nachladen
  }
})();
