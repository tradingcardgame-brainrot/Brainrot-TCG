/* 1.23: Auftritt der 1-von-1-Karten beim Ziehen – Black Hole saugt den Bildschirm ein, Iced Out explodiert in Regenbogen und Diamanten */
window.MYTHIC_FX = (c, op) => {
  const hole = c.rarity === 'u1', el = document.createElement('div');
  el.className = 'myth ' + (hole ? 'myth-hole' : 'myth-icy');
  el.innerHTML = hole ? '<i class="mh-v"></i><i class="mh-v2"></i><i class="mh-hz"></i><b class="myth-t">1 VON ' + (window.BH5 ? 5 : 1) + '</b>'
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
  window.MIX_AUDIO = true; try { if (!SFX.on) SFX.on = false; } catch { /* egal */ }
  window.OPEN_ALL = true; // Test: 10er-Packs mit einem Mal aufreißen
  document.documentElement.classList.add('pk2'); // Test 12.12.2026: Packs wie echte Packs + neue Öffnungsanimation
  window.BH5 = true; try { TCG.RAR.u1.label = '1 von 5'; } catch { /* egal */ } // Test 12.12.2026: Black Hole = 1 von 5
  window.FAST_SWIPE = true; // Test 12.12.2026: schneller wischen beim Öffnen
  window.FAST_FX = true; document.documentElement.classList.add('fx2'); try { TCG.fastTex(); } catch { /* egal */ }
  /* ECO (13.12.2026, Test Admin + Tester): Akku sparen ohne sichtbaren Unterschied beim Benutzen.
     15 s ohne Berührung (und nichts läuft gerade) → html.zz: Dauer-Animationen pausieren, Karten-Wackeln schläft,
     Audio-Chip schläft nach 6 s Stille. Jede Berührung weckt sofort alles auf. */
  window.ECO = true;
  { const H = document.documentElement; let tm = 0;
    const busy = () => (window.SLOT && SLOT.busy && SLOT.busy()) || H.classList.contains('op-open') || (window.FX && FX.busy && FX.busy());
    const nap = () => { if (busy()) { tm = setTimeout(nap, 4000); return; } H.classList.add('zz'); };
    const poke = () => { if (H.classList.contains('zz')) { H.classList.remove('zz'); window.TCG && TCG.resume && TCG.resume(); } clearTimeout(tm); tm = setTimeout(nap, 15000); };
    ['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'].forEach(ev => addEventListener(ev, poke, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(tm); H.classList.add('zz'); } else poke(); });
    poke(); }
  /* 14.12.2026 (Test): Seiten wackeln nicht mehr seitlich; seitlich wischen wechselt den Tab (Home ⇄ Album ⇄ Markt …).
     Nicht ausgelöst in waagerecht scrollbaren Bereichen (z. B. Gold-Pack, Chips), Fenstern, beim Pack-Öffnen, in Eingabefeldern. */
  { let sx = 0, sy = 0, st = 0, ok = false;
    const H = document.documentElement;
    const hScroll = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.scrollWidth > e.clientWidth + 2) { const o = getComputedStyle(e).overflowX; if (o === 'auto' || o === 'scroll') return true; } } return false; };
    const blocked = el => !el || !el.closest || H.classList.contains('op-open') || el.closest('input,textarea,select,[contenteditable],.sheet,dialog,#op,.sl3-mach,.cs-wheel,.wh-wrap,.gm,[data-noswipe],.gp-pager,.pick,.viewer') || hScroll(el)
      || [...document.querySelectorAll('.sheet, [role=dialog]')].some(x => !x.hidden && x.offsetParent);
    addEventListener('touchstart', e => { const t = e.touches[0]; ok = e.touches.length === 1 && !blocked(e.target); sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
    addEventListener('touchend', e => {
      if (!ok) return; ok = false; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Date.now() - st > 650 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
      const tabs = [...document.querySelectorAll('.tabs button[data-v]')].filter(b => b.offsetParent), i = tabs.findIndex(b => b.getAttribute('aria-current') === 'page');
      const nx = tabs[i + (dx < 0 ? 1 : -1)]; if (i < 0 || !nx) return;
      nx.click();
      const v = document.getElementById('v-' + nx.dataset.v);
      if (v) v.animate([{ transform: `translateX(${dx < 0 ? 40 : -40}px)`, opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,.8,.3,1)' });
    }, { passive: true });
  }
  window.TILT_SLEEP = true; // Leistung: unsichtbare Karten/Packs/Trophäen pausieren, Trophäen in Listen nur beim Antippen
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = '#000000';
  // Angriffswerte aus dem Kampfwerte-Entwurf sind seit 11.12.2026 fest in data/cards.json
})();

/* Spielhintergründe (Test 12.12.2026): einer pro seltener Stufe; einmal freigeschaltet = für immer (auch nach Grading/Verkauf).
   Freischaltung: Karte dieser Stufe besitzt/besaß man (Server /api/pulled + aktuelle Sammlung), gemerkt in localStorage tcg.bgu */
(function () {
  const KEY = 'tcg.bg', UK = 'tcg.bgu', B = window.BETA;
  const OPTS = [['std', 'Schwarz', null], ['s3', '★★★ Silber', 's3'], ['s4', '★★★★ Saphir', 's4'], ['s5', 'Gold', 's5'], ['x1', '✦ Shiny', 'x1'], ['x2', '✦✦ Shiny', 'x2'],
    ['x3', '✦✦✦ Regenbogen', 'x3'], ['x4', 'Roségold', 'x4'], ['x5', 'Weihnachten', 'x5'], ['galaxy', 'Galaxy', 'k1'], ['diamond', 'Diamant', 'k2'], ['u1', 'Black Hole', 'u1'], ['u2', 'Iced Out', 'u2']];
  const RNAME = { s3: '★★★', s4: '★★★★', s5: 'Gold', x1: '✦', x2: '✦✦', x3: '✦✦✦', x4: 'Promo', x5: 'Weihnachts', k1: 'Galaxy-Kronen', k2: 'Diamant-Kronen', u1: 'Black-Hole', u2: 'Iced-Out' };
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* egal */ } };
  let U = new Set(lsGet(UK, []));
  const addCards = ids => { let ch = []; for (const id of ids) { const c = B.cardOf(+id); if (!c) continue; const o = OPTS.find(x => x[2] === c.rarity); if (o && !U.has(o[0])) { U.add(o[0]); ch.push(o); } } if (ch.length) lsSet(UK, [...U]); return ch; };
  const unlocked = k => k === 'std' || U.has(k);
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || 'std'; } catch { try { return localStorage.getItem(KEY) || 'std'; } catch { return 'std'; } } };
  const set = v => { lsSet(KEY, v); apply(); };
  function apply() {
    let v = get(); if (!unlocked(v)) v = 'std';
    const h = document.documentElement; h.classList.toggle('bg-galaxy', v === 'galaxy'); h.classList.toggle('bg-diamond', v === 'diamond');
    if (v === 'std' || v === 'galaxy' || v === 'diamond') h.removeAttribute('data-bg'); else h.dataset.bg = v;
  }
  let first = true;
  function check() {
    const ch = addCards(Object.keys((G.S && G.S.col) || {}).filter(id => G.S.col[id] > 0));
    if (!first) for (const o of ch) { G.toast(`Neuer Spielhintergrund: ${o[1]} – im Profil umstellbar`); set(o[0]); }
    first = false; apply(); profRow();
  }
  API.get('/api/pulled').then(r => { addCards(r.cards || []); apply(); profRow(); }).catch(() => {});
  function profRow() {
    const pv = document.getElementById('v-profile'), body = document.getElementById('profBody'); if (!pv || !body || !body.firstElementChild) return;
    let box = document.getElementById('bgSet');
    if (!box) { body.insertAdjacentHTML('beforeend', '<div id="bgSet" class="bgset"></div>'); box = document.getElementById('bgSet');
      box.addEventListener('click', e => { const b = e.target.closest('[data-bg]'); if (!b || b.disabled) return; SFX.play('tap'); set(b.dataset.bg); profRow(); }); }
    const cur = unlocked(get()) ? get() : 'std';
    box.innerHTML = `<div class="sec-h"><h3>Spielhintergrund</h3><span>${U.size + 1}/${OPTS.length}</span></div><div class="bg-opts">${OPTS.map(([k, n]) => `<button type="button" class="bg-o bg-o-${k}" data-bg="${k}" aria-pressed="${cur === k}"${unlocked(k) ? '' : ' disabled'}><i></i><b>${n}</b><small>${unlocked(k) ? (cur === k ? 'Aktiv' : 'Tippen zum Wählen') : `🔒 Ziehe eine ${RNAME[k === 'galaxy' ? 'k1' : k === 'diamond' ? 'k2' : k]}-Karte`}</small></button>`).join('')}</div>`;
  }
  new MutationObserver(() => { if (!document.getElementById('bgSet')) profRow(); }).observe(document.getElementById('profBody'), { childList: true });
  const op = G.onPack; G.onPack = (res, src) => { op && op(res, src); setTimeout(check, 400); };
  (B.ready ||= []).push(check);
  setInterval(() => { if (G.S) check(); }, 15000);
  apply();
})();

