/* 1.23 (Test: Admin + chrisslock) – neue Oberfläche: schwarzer Look, Öffnen wie bei Pokémon (Stapel, 10er nacheinander),
   neue Angriffswerte aus dem Kampfwerte-Entwurf (data/atk.json – bei Freigabe fest in data/cards.json übernehmen) */
(function () {
  window.OPEN_V2 = true;
  window.TILT_SLEEP = true; // Leistung: unsichtbare Karten/Packs/Trophäen pausieren, Trophäen in Listen nur beim Antippen
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = '#000000';
  fetch('data/atk.json').then(r => r.json()).then(A => {
    for (const [id, atks] of Object.entries(A)) {
      const c = G.byId.get(+id); if (!c || !Array.isArray(c.attacks)) continue;
      atks.forEach((a, i) => { if (c.attacks[i]) { c.attacks[i].dmg = a.dmg; c.attacks[i].cost = a.cost; } });
    }
    const av = document.getElementById('v-album'); if (av && !av.hidden && G.renderAlbum) G.renderAlbum();
  }).catch(() => {});
})();

/* 1.23 (Test): Spielhintergründe – Galaxy (ab einer Galaxy-Kronenkarte 301–310) und Diamant (311–320), im Profil auswählbar */
(function () {
  const KEY = 'tcg.bg', B = window.BETA;
  const owns = (a, b) => !!(G.S && Object.keys(G.S.col).some(id => +id >= a && +id <= b && G.S.col[id] > 0));
  const unlocked = () => ({ std: true, galaxy: owns(301, 310), diamond: owns(311, 320) });
  const get = () => { try { return localStorage.getItem(KEY) || 'std'; } catch { return 'std'; } };
  const set = v => { try { localStorage.setItem(KEY, v); } catch { /* egal */ } apply(); };
  function apply() {
    const u = unlocked(); let v = get(); if (!u[v]) v = 'std';
    const h = document.documentElement; h.classList.toggle('bg-galaxy', v === 'galaxy'); h.classList.toggle('bg-diamond', v === 'diamond');
  }
  // neu freigeschaltet → einmal Bescheid geben und gleich einschalten
  let seen = null;
  function check() {
    const u = unlocked();
    if (seen) for (const k of ['galaxy', 'diamond']) if (u[k] && !seen[k]) { G.toast(`Neuer Spielhintergrund: ${k === 'galaxy' ? 'Galaxy' : 'Diamant'} – im Profil umstellbar`); set(k); }
    seen = u; apply(); profRow();
  }
  const OPTS = [['std', 'Schwarz', 'Standard'], ['galaxy', 'Galaxy', 'Ziehe eine Galaxy-Kronenkarte'], ['diamond', 'Diamant', 'Ziehe eine Diamant-Kronenkarte']];
  function profRow() {
    const pv = document.getElementById('v-profile'), body = document.getElementById('profBody'); if (!pv || !body || !body.firstElementChild) return;
    let box = document.getElementById('bgSet');
    if (!box) { body.insertAdjacentHTML('beforeend', '<div id="bgSet" class="bgset"></div>'); box = document.getElementById('bgSet');
      box.addEventListener('click', e => { const b = e.target.closest('[data-bg]'); if (!b || b.disabled) return; SFX.play('tap'); set(b.dataset.bg); profRow(); }); }
    const u = unlocked(), cur = get();
    box.innerHTML = `<div class="sec-h"><h3>Spielhintergrund</h3></div><div class="bg-opts">${OPTS.map(([k, n, hint]) => `<button type="button" class="bg-o bg-o-${k}" data-bg="${k}" aria-pressed="${(u[cur] ? cur : 'std') === k}"${u[k] ? '' : ' disabled'}><i></i><b>${n}</b><small>${u[k] ? (cur === k ? 'Aktiv' : 'Tippen zum Wählen') : '🔒 ' + hint}</small></button>`).join('')}</div>`;
  }
  new MutationObserver(() => { if (!document.getElementById('bgSet')) profRow(); }).observe(document.getElementById('profBody'), { childList: true });
  const op = G.onPack; G.onPack = (res, src) => { op && op(res, src); setTimeout(check, 400); };
  (B.ready ||= []).push(check);
  setInterval(() => { if (G.S) check(); }, 15000);
  apply();
})();
