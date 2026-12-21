/* Verbindung zum Server: Anmelde-Token, Anfragen, verständliche Fehler */
(function () {
  const TK = 'tcg.g1.token', NK = 'tcg.g1.lastname';
  let base = '';
  try { const q = new URLSearchParams(location.search).get('api'); if (q) localStorage.setItem('tcg.api', q); base = localStorage.getItem('tcg.api') || ''; } catch { /* egal */ }
  base = (base || window.TCG_API || '').replace(/\/+$/, '');
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const set = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* egal */ } };
  /* 21.12.2026: Server down (Datenbank-Grenze erreicht / nicht erreichbar) → Vollbild statt Spiel; prüft alle 30 s, ob er wieder da ist */
  let downOn = false, fails = 0;
  function down(title, msg) {
    if (downOn || !document.body) return; downOn = true;
    const d = document.createElement('div'); d.id = 'downScr';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#0b0a14;color:#fff;display:grid;place-items:center;padding:24px;text-align:center;font-family:system-ui,sans-serif';
    d.innerHTML = `<div style="max-width:340px"><div style="font-size:54px;margin-bottom:10px">🛠️</div><h2 style="margin:0 0 8px;font-size:24px">${title}</h2>
      <p style="margin:0 0 20px;color:#aaa;font-size:15px;line-height:1.4">${msg}</p>
      <button type="button" style="padding:12px 22px;border-radius:12px;border:0;background:#fff;color:#111;font-weight:700;font-size:15px">Nochmal versuchen</button></div>`;
    d.querySelector('button').onclick = () => location.reload();
    document.body.appendChild(d);
    setInterval(async () => { try { const x = await fetch(base + '/api/health', { cache: 'no-store' }); if (x.ok) location.reload(); } catch { /* weiter warten */ } }, 30000);
  }
  async function req(method, path, body) {
    let r;
    const started = () => !!(window.G && G.S);
    try {
      r = await fetch(base + path + (path.includes('?') ? '&' : '?') + 'cd=1', { // 21.12.2026: cd=1 → Server schickt nur Sammlungs-Änderungen
        method, cache: 'no-store',
        headers: { 'Content-Type': 'application/json', ...(get(TK) ? { Authorization: 'Bearer ' + get(TK) } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
    } catch {
      if (navigator.onLine !== false && (!started() || ++fails >= 3)) down('Server nicht erreichbar', 'Der Server antwortet gerade nicht. Wir sind gleich zurück – probier es in ein paar Minuten nochmal.');
      const e = new Error('Keine Verbindung zum Server – Internet prüfen'); e.status = 0; throw e; }
    let j = {}; try { j = await r.json(); } catch { /* leer */ }
    if (r.ok) fails = 0;
    if (r.ok && j && j.cd && !j.col && window.G && G.S && G.S.col) { const c = G.S.col; for (const k in j.cd) { const v = (c[k] || 0) + j.cd[k]; if (v > 0) c[k] = v; else delete c[k]; } j.col = c; } // Änderung einrechnen – alter Code nutzt weiter r.col
    if (r.status === 503 || (r.status >= 500 && (!started() || ++fails >= 3))) down('Server gerade down', 'Der Server ist für heute überlastet oder wird gerade repariert. Sobald er wieder läuft, geht es hier automatisch weiter.');
    if (r.status === 429 && !started() && /Neustarts/.test(j.error || '')) down('Kurze Pause', 'Die App wurde sehr oft neu gestartet. Warte ein paar Minuten, dann geht es weiter.');
    if (!r.ok) {
      const e = new Error(j.error || `Serverfehler (${r.status})`); e.status = r.status;
      if (r.status === 401 && get(TK) && !/\/api\/(login|register)$/.test(path)) { set(TK, null); API.onAuthLost && API.onAuthLost(e.message); }
      throw e;
    }
    return j;
  }
  window.API = {
    base,
    token: () => get(TK),
    lastName: () => get(NK),
    setToken(t, name) { set(TK, t); if (name) set(NK, name); },
    get: p => req('GET', p),
    post: (p, b = {}) => req('POST', p, b),
    onAuthLost: null
  };
})();
