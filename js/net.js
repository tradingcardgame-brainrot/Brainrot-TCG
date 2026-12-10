/* Verbindung zum Server: Anmelde-Token, Anfragen, verständliche Fehler */
(function () {
  const TK = 'tcg.g1.token', NK = 'tcg.g1.lastname';
  let base = '';
  try { const q = new URLSearchParams(location.search).get('api'); if (q) localStorage.setItem('tcg.api', q); base = localStorage.getItem('tcg.api') || ''; } catch { /* egal */ }
  base = (base || window.TCG_API || '').replace(/\/+$/, '');
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const set = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* egal */ } };
  async function req(method, path, body) {
    let r;
    try {
      r = await fetch(base + path, {
        method, cache: 'no-store',
        headers: { 'Content-Type': 'application/json', ...(get(TK) ? { Authorization: 'Bearer ' + get(TK) } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
    } catch { const e = new Error('Keine Verbindung zum Server – Internet prüfen'); e.status = 0; throw e; }
    let j = {}; try { j = await r.json(); } catch { /* leer */ }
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
