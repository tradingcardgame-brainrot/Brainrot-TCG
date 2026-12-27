/* 1.23: Auftritt der 1-von-1-Karten beim Ziehen – Black Hole saugt den Bildschirm ein, Iced Out explodiert in Regenbogen und Diamanten */
window.MYTHIC_FX = (c, op) => {
  const hole = c.rarity === 'u1', el = document.createElement('div');
  el.className = 'myth ' + (hole ? 'myth-hole' : 'myth-icy');
  el.innerHTML = hole ? '<i class="mh-v"></i><i class="mh-v2"></i><i class="mh-hz"></i><b class="myth-t">1 VON ' + (window.BH5 ? 5 : 1) + '</b>'
    : '<i class="mi-rays"></i><i class="mi-ring"></i>' + [...Array(10)].map((_, i) => `<i class="mi-fl" style="--a:${i * 36}deg;--d:${(i % 5) * 90}ms"></i>`).join('') + '<b class="myth-t">' + (c.lim ? '1 VON ' + c.lim : c.id === 402 ? '1 VON 1' : 'MYTHISCH') + '</b>';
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
  window.OPEN_V2 = true; if (window.BETA) (BETA.ready ||= []).push(() => BETA.lazy && BETA.lazy(['pack3'])); // 27.12.2026: Packs in 3D
  if (window.BETA) (BETA.ready ||= []).push(() => setTimeout(() => { if (G.S && G.S.admin && window.CHIPD) BETA.lazy(['testitem']); }, 700)); // TESTTICKET (nur Admin): mit js/next/testitem.js wieder löschen
  /* Leistung (Test Admin + Tester): Funken ohne Variablen, Texturen als blob:-Adresse, Glitzer älterer Designs verschoben statt neu gemalt */
  window.MIX_AUDIO = true; try { if (!SFX.on) SFX.on = false; } catch { /* egal */ }
  window.OPEN_ALL = true; // Test: 10er-Packs mit einem Mal aufreißen
  document.documentElement.classList.add('pk2'); // Test 12.12.2026: Packs wie echte Packs + neue Öffnungsanimation
  window.BH5 = true; try { TCG.RAR.u1.label = '1 von 5'; } catch { /* egal */ } // Test 12.12.2026: Black Hole = 1 von 5
  window.FAST_SWIPE = true; // Test 12.12.2026: schneller wischen beim Öffnen
  try { localStorage.setItem('tcg.texc', '1'); localStorage.setItem('tcg.splash', '1'); } catch { /* egal */ } // 15.12.2026: Texturen merken + Startbildschirm (Admin/Tester)
  window.FAST_FX = true; document.documentElement.classList.add('fx2'); try { TCG.fastTex(); } catch { /* egal */ }
  /* ECO (13.12.2026, Test Admin + Tester): Akku sparen ohne sichtbaren Unterschied beim Benutzen.
     15 s ohne Berührung (und nichts läuft gerade) → html.zz: Dauer-Animationen pausieren, Karten-Wackeln schläft,
     Audio-Chip schläft nach 6 s Stille. Jede Berührung weckt sofort alles auf. */
  window.ECO = true;
  { const H = document.documentElement, B2 = window.BETA || {}; let tm = 0;
    const busy = () => (window.SLOT && SLOT.busy && SLOT.busy()) || H.classList.contains('op-open') || (window.FX && FX.busy && FX.busy());
    const nap = () => { if (busy()) { tm = setTimeout(nap, 4000); return; } H.classList.add('zz'); };
    const poke = () => { if (H.classList.contains('zz')) { H.classList.remove('zz'); window.TCG && TCG.resume && TCG.resume(); if (B2.poll && Date.now() - (B2.pollT || 0) > 45000) B2.poll(); } clearTimeout(tm); tm = setTimeout(nap, H.dataset.bg ? 60000 : 15000); }; // mit lebendem Hintergrund erst nach 60 s ruhen
    ['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'].forEach(ev => addEventListener(ev, poke, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(tm); H.classList.add('zz'); } else poke(); });
    poke(); }
  /* 14.12.2026 (Test): Wischen – die Seite folgt dem Finger und rastet auf dem nächsten Tab ein (Home ⇄ Album ⇄ Markt …).
     Im Gold-Pack-Bereich hat das Wechseln des Packs Vorrang vor dem Kippen des Packs.
     Nicht in waagerecht scrollbaren Leisten, Fenstern, beim Pack-Öffnen, in Eingabefeldern, auf Slot/Rad/Automat. */
  { const H = document.documentElement;
    let g = null, lastSwipe = 0;
    const hScroll = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.id === 'gpPager') return false; if (e.scrollWidth > e.clientWidth + 2) { const o = getComputedStyle(e).overflowX; if (o === 'auto' || o === 'scroll') return true; } } return false; };
    const blocked = el => !el || !el.closest || H.classList.contains('op-open') || el.closest('input,textarea,select,[contenteditable],.sheet,dialog,#op,.sl3-mach,.cs-wheel,.wh-wrap,.gm,[data-noswipe],.pick,.viewer,.sl3-bw,.sl3-pick') || hScroll(el)
      || [...document.querySelectorAll('.sheet, [role=dialog]')].some(x => !x.hidden && x.offsetParent);
    const curView = () => document.querySelector('main .view:not([hidden]), .view:not([hidden])');
    const tabsNow = () => { const t = [...document.querySelectorAll('.tabs button[data-v]')].filter(b => b.offsetParent); return { t, i: t.findIndex(b => b.getAttribute('aria-current') === 'page') }; };
    addEventListener('touchstart', e => {
      g = null; if (e.touches.length !== 1 || blocked(e.target)) return;
      const t = e.touches[0], pg = window.GP && GP.el.isConnected && e.target.closest('.pack-spot,#gpCtl') ? GP : null; // ganzer Pack-Bereich = Pack wechseln, nie Tab
      if (pg) pg.stop();
      g = { x: t.clientX, y: t.clientY, t: Date.now(), axis: '', pg, base: pg ? pg.off() : 0, view: pg ? null : curView(), lx: t.clientX, lt: Date.now(), vx: 0 };
    }, { passive: true, capture: true });
    addEventListener('touchmove', e => {
      if (!g) return; const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y, now = Date.now();
      g.vx = (t.clientX - g.lx) / Math.max(1, now - g.lt); g.lx = t.clientX; g.lt = now;
      if (!g.axis) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; g.axis = Math.abs(dx) > Math.abs(dy) * 1.15 ? 'x' : 'y';
        if (g.axis === 'x' && g.pg) { const pk = e.target.closest('.pack'); if (pk) pk.dispatchEvent(new PointerEvent('pointercancel', { bubbles: false })); } } // Pack-Kippen abbrechen: Wechseln hat Vorrang
      if (g.axis !== 'x') { g = null; return; }
      if (!g.on) { g.on = true; H.classList.add('swp'); if (g.view) { const { t: T, i } = tabsNow(); g.has = [!!T[i - 1], !!T[i + 1]]; g.view.style.willChange = 'transform'; g.view.style.transition = 'none'; } }
      g.dx = dx; if (!g.raf) g.raf = requestAnimationFrame(paint); // höchstens 1× pro Bild schreiben
    }, { passive: true, capture: true }); // passiv: senkrechtes Scrollen bleibt flüssig (touch-action:pan-y verhindert seitliches Verschieben)
    function paint() {
      const G1 = g; if (!G1) return; G1.raf = 0; const dx = G1.dx;
      if (G1.pg) { const w = G1.pg.w(), lo = G1.pg.lo ? G1.pg.lo() : -w; let x = G1.base + dx; const hi = G1.pg.hi ? G1.pg.hi() : 0; if (x > hi) x = hi + (x - hi) * .3; else if (x < lo) x = lo + (x - lo) * .3; G1.pg.set(x); return; } // an den Enden federt es
      const v = G1.view; if (!v) return; const d = G1.has[dx < 0 ? 1 : 0] ? dx : dx * .25; // am Rand federt es nur
      v.style.transform = `translate3d(${d}px,0,0)`; // nur verschieben – keine Deckkraft (würde die 3D-Karten teuer flachrechnen)
    }
    const done = () => H.classList.remove('swp');
    /* Pack einrasten: eigene Animation (scrollTo „smooth“ bleibt auf iOS in einem overflow:hidden-Bereich teils in der Mitte hängen) */
    function snap(pg, p) {
      const n = pg.children.length, w = pg.clientWidth; p = Math.max(0, Math.min(n - 1, p == null ? Math.round(pg.scrollLeft / w) : p));
      const a = pg.scrollLeft, b = p * w, t0 = performance.now(), ms = Math.min(340, 160 + Math.abs(b - a) * .5);
      if (pg._snap) cancelAnimationFrame(pg._snap);
      const step = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); pg.scrollLeft = a + (b - a) * e; if (k < 1) pg._snap = requestAnimationFrame(step); else { pg._snap = 0; pg.scrollLeft = b; done(); } };
      pg._snap = requestAnimationFrame(step);
    }
    window.GP_SNAP = snap;
    const reset = v => { v.style.transition = 'transform .22s cubic-bezier(.2,.8,.3,1)'; v.style.transform = ''; setTimeout(() => { v.style.transition = ''; v.style.willChange = ''; done(); }, 240); };
    addEventListener('touchend', e => {
      const G0 = g; g = null; if (!G0 || G0.axis !== 'x') return; if (G0.raf) cancelAnimationFrame(G0.raf);
      const t = e.changedTouches[0], dx = t.clientX - G0.x, avg = Math.abs(dx) / Math.max(1, Date.now() - G0.t), fast = (Math.abs(G0.vx) > .35 && Math.sign(G0.vx) === Math.sign(dx)) || (avg > .45 && Math.abs(dx) > 30);
      lastSwipe = Date.now();
      if (G0.pg) { const w = G0.pg.w(), p0 = G0.pg.page(); let p = p0; if (fast || Math.abs(dx) > w * .2) p = p0 + (dx < 0 ? 1 : -1); p = Math.max(G0.pg.min ? G0.pg.min() : 0, Math.min(G0.pg.max ? G0.pg.max() : 1, p)); G0.pg.snap(p); return; }
      const v = G0.view; if (!v) return; const { t: T, i } = tabsNow(), nx = T[i + (dx < 0 ? 1 : -1)];
      if (!nx || !(fast || Math.abs(dx) > innerWidth * .28)) { reset(v); return; }
      v.style.transition = 'transform .15s cubic-bezier(.4,0,1,1)'; v.style.transform = `translate3d(${dx < 0 ? -innerWidth : innerWidth}px,0,0)`;
      setTimeout(() => {
        const nv = document.getElementById('v-' + nx.dataset.v), from = dx < 0 ? innerWidth : -innerWidth;
        if (nv) { nv.style.transition = 'none'; nv.style.willChange = 'transform'; nv.style.transform = `translate3d(${from}px,0,0)`; }
        lastSwipe = 0; nx.click(); // neue Seite aufbauen, solange sie noch außerhalb liegt
        v.style.transition = ''; v.style.transform = ''; v.style.willChange = '';
        requestAnimationFrame(() => requestAnimationFrame(() => { // erst nach dem Aufbau hereingleiten lassen
          if (!nv) { done(); return; }
          nv.style.transition = 'transform .26s cubic-bezier(.15,.85,.3,1)'; nv.style.transform = '';
          setTimeout(() => { nv.style.transition = ''; nv.style.willChange = ''; done(); }, 280);
        }));
      }, 150);
    }, { passive: true, capture: true });
    addEventListener('touchcancel', () => { if (g && g.pg) g.pg.snap(g.pg.page()); else if (g && g.view) reset(g.view); else done(); g = null; }, { passive: true, capture: true });
    addEventListener('click', e => { if (Date.now() - lastSwipe < 400) { e.stopPropagation(); e.preventDefault(); } }, true); // nach dem Wischen kein versehentliches Antippen (z. B. Pack öffnen)
  }
  window.ALB_CACHE = true; // Album beim Tab-Wechsel nur neu aufbauen, wenn sich etwas geändert hat
  { const pre = () => { if (window.G && G.S && G.renderAlbum && document.getElementById('v-album') && document.getElementById('v-album').hidden && !G.opening) G.renderAlbum(); }; // Album im Leerlauf vorbauen → erster Wechsel ohne Hänger
    setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(pre, { timeout: 4000 }) : pre()), 2500); }
  window.TILT_SLEEP = true; // Leistung: unsichtbare Karten/Packs/Trophäen pausieren, Trophäen in Listen nur beim Antippen
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = '#000000';
  // Angriffswerte aus dem Kampfwerte-Entwurf sind seit 11.12.2026 fest in data/cards.json
})();

/* Spielhintergründe (Test 12.12.2026): einer pro seltener Stufe; einmal freigeschaltet = für immer (auch nach Grading/Verkauf).
   Freischaltung: Karte dieser Stufe besitzt/besaß man (Server /api/pulled + aktuelle Sammlung), gemerkt in localStorage tcg.bgu */
(function () {
  const KEY = 'tcg.bg', UK = 'tcg.bgu', B = window.BETA;
  const OPTS = [['std', window.LOOK ? 'Standard' : 'Schwarz', null], ['s3', '★★★ Silber', 's3'], ['s4', '★★★★ Saphir', 's4'], ['s5', 'Gold', 's5'], ['x1', '✦ Shiny', 'x1'], ['x2', '✦✦ Shiny', 'x2'],
    ['x3', '✦✦✦ Regenbogen', 'x3'], ['x4', 'Roségold', 'x4'], ['x5', 'Weihnachten', 'x5'], ['galaxy', 'Galaxy', 'k1'], ['diamond', 'Diamant', 'k2'], ['u1', 'Black Hole', 'u1'], ['u2', 'Iced Out', 'u2'],
    ['wind', 'Sturm', null, 'wind'], ['meer', 'Tiefsee', null, 'meer'], ['trio', 'Trilogie', null, 'trio']
    , ...(window.LOOK ? [['ring', 'Runenring', null, 'ring'], ['riss', 'Realitätsriss', null, 'riss'], ['zeit', 'Zeitraffer', null, 'zeit'], ['hoelle', 'Höllenfeuer', null, 'hoelle'], ['erde', 'Fels & Erde', null, 'erde'], ['elemente', 'Vier Elemente', null, 'elemente'], ['usa', 'America', null, 'usa'], ['turbo', 'Turbo-Tech', null, 'turbo'], ['allmacht', 'Allmacht', null, 'allmacht'], ['clan', 'Kriegsschmiede', 'c1'], ['first', 'First Edition', 'fe'], ['obsidian', 'Obsidian', null, 'obsidian']] : []), ...(window.CHIP_ON ? [['roulette', 'Roulette-Kosmos'], ['lava', 'Lavalampe'], ['kaleido', 'Kaleidoskop'], ['blutmond', 'Blutmond']] : [])]; // 23.12.2026: ein Hintergrund je Kartentyp (nur Admin) // 15.12.2026: für die neuen Exklusiv-Karten (nach Design)
  const RNAME = { s3: '★★★', s4: '★★★★', s5: 'Gold', x1: '✦', x2: '✦✦', x3: '✦✦✦', x4: 'Promo', x5: 'Weihnachts', k1: 'Galaxy-Kronen', k2: 'Diamant-Kronen', u1: 'Black-Hole', u2: 'Iced-Out', wind: 'Sturm', meer: 'Tiefsee', trio: 'Trilogie', ...Object.fromEntries(OPTS.slice(16).filter(o => o[2] || o[3]).map(o => [o[2] || o[3], o[1]])) };
  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* egal */ } };
  let U = new Set(lsGet(UK, []));
  const addCards = ids => { let ch = []; for (const id of ids) { const c = B.cardOf(+id); if (!c) continue; for (const o of OPTS.filter(x => (x[2] && (x[2] === c.rarity || (x[0] === 'clan' && c.rarity[0] === 'c'))) || (x[3] && c.design === x[3]))) if (!U.has(o[0])) { U.add(o[0]); ch.push(o); } } if (ch.length) lsSet(UK, [...U]); return ch; };
  const unlocked = k => k === 'std' || U.has(k); // 24.12.2026: auch der Admin nur, was er wirklich freigeschaltet hat
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || 'std'; } catch { try { return localStorage.getItem(KEY) || 'std'; } catch { return 'std'; } } };
  const set = v => { lsSet(KEY, v); apply(); };
  B.syncBg = own => { let ch = 0; for (const k of ['roulette', 'lava', 'kaleido', 'blutmond']) { const h = own.includes('bg:' + k); if (h !== U.has(k)) { h ? U.add(k) : U.delete(k); ch = 1; } } if (ch) { lsSet(UK, [...U]); apply(); profRow(); } }; // Stand vom Server gilt
  B.unlockBg = k => { if (U.has(k) || !OPTS.some(o => o[0] === k)) return; U.add(k); lsSet(UK, [...U]); apply(); profRow(); }; B.setBg = k => { if (unlocked(k)) { set(k); profRow(); } }; // 24.12.2026: Hintergründe aus dem Chip-Automaten
  B.bgName = k => (OPTS.find(o => o[0] === k) || OPTS[0])[1];
  function apply() {
    let v = get(); if (!unlocked(v)) v = 'std'; if (B.bgNow !== v) { B.bgNow = v; B.onBg && B.onBg(v); } // aktiver Hintergrund (looks.js merkt ihn am Server)
    if (window.LOOK && v !== 'std' && B.lazy) B.lazy(['bgfx', 'lkbg', ...(/^(roulette|lava|kaleido|blutmond)$/.test(v) ? ['chipbg'] : [])]); // Hintergründe erst laden, wenn einer gewählt ist
    const h = document.documentElement; h.classList.toggle('bg-galaxy', v === 'galaxy'); h.classList.toggle('bg-diamond', v === 'diamond');
    if (window.LOOK && v !== 'std') { h.classList.remove('bg-galaxy', 'bg-diamond'); h.dataset.bg = v; return; } // 23.12.2026: neue lebende Hintergründe (js/next/lkbg.js)
    if (v === 'std' || v === 'galaxy' || v === 'diamond') h.removeAttribute('data-bg'); else h.dataset.bg = v;
  }
  let first = true;
  function check() {
    const ch = addCards(Object.keys((G.S && G.S.col) || {}).filter(id => G.S.col[id] > 0));
    if (!first && !G.S.admin && ch.length) G.toast(ch.length > 1 ? `${ch.length} neue Spielhintergründe – im Profil unter „Looks“` : `Neuer Spielhintergrund: ${ch[0][1]} – im Profil unter „Looks“`); // 23.12.2026: nicht mehr automatisch umschalten
    first = false; apply(); profRow();
  }
  /* 20.12.2026 23:30: nur 1× am Tag beim Server nachfragen (las viele Zeilen) – neue Karten kommen ohnehin über die Sammlung (check) dazu */
  let pT = 0; try { pT = +localStorage.getItem('tcg.pulledT') || 0; } catch { /* egal */ }
  if (Date.now() - pT > 864e5) API.get('/api/pulled').then(r => { addCards(r.cards || []); apply(); profRow(); try { localStorage.setItem('tcg.pulledT', Date.now()); } catch { /* egal */ } }).catch(() => {});
  function profRow() {
    const pv = document.getElementById('v-profile'), body = document.getElementById('profBody'); if (!pv || !body || !body.firstElementChild) return;
    let box = document.getElementById('bgSet');
    if (!box) { body.insertAdjacentHTML('beforeend', '<div id="bgSet" class="bgset"></div>'); box = document.getElementById('bgSet');
      box.addEventListener('click', e => { const b = e.target.closest('[data-bg]'); if (!b || b.disabled) return; SFX.play('tap'); set(b.dataset.bg); profRow(); }); }
    const cur = unlocked(get()) ? get() : 'std';
    box.innerHTML = `<div class="sec-h"><h3>Spielhintergrund</h3><span>${U.size + 1}/${OPTS.length}</span></div><div class="bg-opts">${OPTS.map(([k, n]) => `<button type="button" ${unlocked(k) ? `class="bg-o bg-o-${k}" data-bg="${k}"` : 'class="bg-o q" disabled'} aria-pressed="${cur === k}"><i>${unlocked(k) ? '' : '?'}</i><b>${unlocked(k) ? n : '???'}</b><small>${unlocked(k) ? (cur === k ? 'Aktiv' : 'Tippen zum Wählen') : RNAME[k === 'galaxy' ? 'k1' : k === 'diamond' ? 'k2' : k] === undefined ? 'Aus dem Chip-Automaten' : `Ziehe eine ${RNAME[k === 'galaxy' ? 'k1' : k === 'diamond' ? 'k2' : k]}-Karte`}</small></button>`).join('')}</div>`;
  }
  new MutationObserver(() => { if (!document.getElementById('bgSet')) profRow(); }).observe(document.getElementById('profBody'), { childList: true });
  const op = G.onPack; G.onPack = (res, src) => { op && op(res, src); setTimeout(check, 400); };
  (B.ready ||= []).push(check);
  setInterval(() => { if (G.S) check(); }, 15000);
  apply();
})();

