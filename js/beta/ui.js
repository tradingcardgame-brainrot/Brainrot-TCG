/* 1.23: Auftritt der 1-von-1-Karten beim Ziehen – Black Hole saugt den Bildschirm ein, Iced Out explodiert in Regenbogen und Diamanten */
window.MYTHIC_FX = (c, op) => {
  const hole = c.rarity === 'u1', el = document.createElement('div');
  el.className = 'myth ' + (hole ? 'myth-hole' : 'myth-icy');
  el.innerHTML = hole ? '<i class="mh-v"></i><i class="mh-v2"></i><i class="mh-hz"></i><b class="myth-t">1 VON 1</b>'
    : '<i class="mi-rays"></i><i class="mi-ring"></i>' + [...Array(10)].map((_, i) => `<i class="mi-fl" style="--a:${i * 36}deg;--d:${(i % 5) * 90}ms"></i>`).join('') + '<b class="myth-t">1 VON 1</b>';
  (op || document.body).appendChild(el);
  const r = (document.querySelector('#stage') || document.body).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  try {
    SFX.play(hole ? 'impact' : 'god'); SFX.play('reveal4');
    if (navigator.vibrate) navigator.vibrate(hole ? [60, 40, 120, 40, 260] : [40, 30, 40, 30, 200]);
    const s = document.querySelector('#stage'); if (s) { s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake'); }
    if (hole) { setTimeout(() => FX.burst(x, y, { n: 160, pal: 'gold', speed: 20 }), 1500); setTimeout(() => FX.rain('gold', 60), 1700); }
    else { FX.burst(x, y, { n: 200, pal: 'rainbow', speed: 22 }); setTimeout(() => FX.rain('rainbow', 160), 200); setTimeout(() => FX.burst(x, y, { n: 120, pal: 'gold', speed: 16 }), 700); }
  } catch { /* egal */ }
  setTimeout(() => el.remove(), 3400);
};

/* 1.23 (seit 11.12.2026 für alle) – neue Oberfläche: schwarzer Look, Öffnen wie bei Pokémon (Stapel, 10er nacheinander) */
(function () {
  window.OPEN_V2 = true;
  /* Leistung (Test Admin + Tester): Funken ohne Variablen, Texturen als blob:-Adresse, Glitzer älterer Designs verschoben statt neu gemalt */
  window.OPEN_ALL = true; // 10er-Packs mit einem Mal aufreißen (für alle seit 11.12.2026)
  window.MIX_AUDIO = true; try { if (!SFX.on) SFX.on = false; } catch { /* egal */ }
  window.FAST_FX = true; document.documentElement.classList.add('fx2'); try { TCG.fastTex(); } catch { /* egal */ }
  window.TILT_SLEEP = true; // Leistung: unsichtbare Karten/Packs/Trophäen pausieren, Trophäen in Listen nur beim Antippen
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = '#000000';
  // Angriffswerte aus dem Kampfwerte-Entwurf sind seit 11.12.2026 fest in data/cards.json
})();

/* 1.23 (nur Admin, solange die Kronen-Karten nicht freigegeben sind): Spielhintergründe – Galaxy (ab einer Galaxy-Kronenkarte 301–310) und Diamant (311–320), im Profil auswählbar */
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

