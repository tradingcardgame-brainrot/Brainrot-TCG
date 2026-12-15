/* Effekt-Stufe je Gerät (15.12.2026, Test Admin + Tester) – für iPhone, Android und alles andere gleich:
   3 = Maximal (wie bisher), 2 = Mittel, 1 = Spar. Einstellbar im Profil unter „Grafik“ (Automatisch / Maximal / Mittel / Spar).
   Automatisch heißt:
   1. Leistungstest: kurze Rechenaufgabe (bestes von 3 Läufen, nach dem Start in Ruhe), Bildwiederholrate (60/90/120 Hz),
      bei Android/Chrome zusätzlich Arbeitsspeicher (deviceMemory). Es zählt immer der BESTE Wert, der je gemessen wurde –
      ein Test im Stromsparmodus stuft also nicht dauerhaft herunter. 120-Hz-Geräte (aktuelle Pro-iPhones, Top-Androids) = Maximal.
   2. Absturz-Erkennung: Während schwerer Szenen (Karte groß, Pack öffnen, Slot) merkt sich die App „ich bin gerade hier“.
      Startet sie neu, obwohl die Szene nie verlassen wurde (Handy hat die App wegen Speicher beendet), → eine Stufe runter.
   3. Ruckel-Wächter: läuft eine schwere Szene 3× hintereinander je 4 s unter 40 % der Bildrate → eine Stufe runter
      (nicht bei 120-Hz-Geräten auf Maximal). */
(function () {
  const B = window.BETA, G = window.G || {};
  const H = document.documentElement, K = 'tcg.fxq', HK = 'tcg.fxh', NAME = { 1: 'Spar', 2: 'Mittel', 3: 'Maximal' };
  const st = (() => { try { return { mode: 'auto', best: 0, hz: 0, pen: 0, ...JSON.parse(localStorage.getItem(K) || '{}') }; } catch { return { mode: 'auto', best: 0, hz: 0, pen: 0 }; } })();
  const save = () => { try { localStorage.setItem(K, JSON.stringify(st)); } catch { /* egal */ } };
  const mem = navigator.deviceMemory, cores = navigator.hardwareConcurrency;
  function base() {
    if (!st.best && !st.hz) return 3; // noch nicht gemessen → wie bisher
    let q = st.hz >= 100 || st.best >= 140 ? 3 : st.best >= 75 ? 2 : 1; // Grenzen geschätzt (Testrechner = 100), werden mit echten Werten nachgestellt
    if (mem) { if (mem <= 2) q = 1; else if (mem <= 4) q = Math.min(q, 2); if (cores && cores <= 4) q = Math.min(q, 2); } // nur Chrome/Android liefern diese Werte
    return q;
  }
  const autoQ = () => Math.max(1, base() - (st.pen || 0));
  const level = () => (st.mode === 'auto' ? autoQ() : +st.mode || 3);
  function apply() {
    const q = level(); window.FXQ = q;
    H.classList.toggle('q2', q === 2); H.classList.toggle('q1', q === 1);
  }
  apply();

  /* ---------- Absturz-Erkennung ---------- */
  try {
    const h = +localStorage.getItem(HK) || 0; localStorage.removeItem(HK);
    if (h && Date.now() - h < 15 * 60000 && st.mode === 'auto' && autoQ() > 1) {
      st.pen = (st.pen || 0) + 1; st.crashT = Date.now(); st.ok = 0; save(); apply();
      (B.ready ||= []).push(() => setTimeout(() => G.toast && G.toast(`Die App wurde vom Handy beendet – Effekte auf „${NAME[level()]}“ gestellt (Profil → Grafik)`), 4000));
    }
  } catch { /* egal */ }
  const heavy = () => H.classList.contains('op-open') || (document.getElementById('viewer') && !document.getElementById('viewer').hidden)
    || !!document.getElementById('feR') || !!(window.SLOT && SLOT.busy && SLOT.busy());
  let inHeavy = false;
  setInterval(() => {
    const now = !document.hidden && heavy();
    try { if (now) localStorage.setItem(HK, String(Date.now())); else if (inHeavy) localStorage.removeItem(HK); } catch { /* egal */ }
    inHeavy = now;
  }, 1500);
  const clear = () => { try { localStorage.removeItem(HK); } catch { /* egal */ } inHeavy = false; };
  addEventListener('pagehide', clear); document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });

  /* ---------- Leistungstest (nach dem Start, wenn nichts los ist) ---------- */
  function round() {
    const t0 = performance.now(); let x = 0; const a = new Float64Array(4096);
    for (let k = 0; k < 240; k++) for (let i = 0; i < 4096; i++) { a[i] = Math.sin(i * k + .5) * Math.sqrt(i + k); x += a[i]; }
    let s = ''; for (let i = 0; i < 30000; i++) s += `<i style="left:${(i % 97).toFixed(1)}%;--d:${(i * .37 % 7).toFixed(2)}s"></i>`;
    const o = []; for (let i = 0; i < 60000; i++) o.push({ i, v: (i * 7919) % 10007 }); o.sort((p, q) => q.v - p.v);
    window.__pb = x + s.length + o[0].i; return performance.now() - t0;
  }
  const hz = () => new Promise(res => { let n = 0, t0 = 0; const f = t => { if (!t0) t0 = t; n++; if (t - t0 < 1000) requestAnimationFrame(f); else res(Math.round((n - 1) * 1000 / (t - t0))); }; requestAnimationFrame(f); });
  async function measure() {
    if (document.hidden || heavy()) { setTimeout(measure, 8000); return; }
    const f = await hz(); if (f > (st.hz || 0)) st.hz = f;
    round(); // Aufwärmen (JIT)
    const ms = []; for (let i = 0; i < 3; i++) { await new Promise(r => setTimeout(r, 120)); if (document.hidden) return; ms.push(round()); }
    const score = Math.round(100 * 55 / Math.min(...ms)); // 100 = Testrechner (Xeon 2,1 GHz); höher = schneller
    st.last = score; if (score > (st.best || 0)) st.best = score; st.t = Date.now(); save();
    const before = window.FXQ; apply(); if (before !== window.FXQ) row();
  }
  (B.ready ||= []).push(() => {
    if (G.S && G.S.admin && !st.set) { st.mode = 3; st.set = 1; save(); apply(); } // Admin-Handy: Maximal fest (im Profil umstellbar)
    setTimeout(measure, 6000);
  });

  /* ---------- Ruckel-Wächter + automatisches Hochstufen ----------
     Runter: 3 Messfenster (je 4 s) hintereinander unter 40 % der Bildrate. Hoch: läuft es in schweren Szenen lange flüssig (≥ 85 %),
     geht es eine Stufe hoch. Damit es nicht hin- und herspringt, wird die nötige flüssige Zeit nach jedem Runterstufen länger
     (60 s, 2 min, 4 min …), und nach einem Absturz wird 2 Tage lang nicht hochgestuft. */
  let fr = 0, w0 = 0, bad = 0;
  const upNeed = () => 15 * Math.pow(2, Math.min(4, st.dn || 0)); // Messfenster à 4 s
  function up() {
    if (st.mode !== 'auto' || !(st.pen > 0) || (st.crashT && Date.now() - st.crashT < 2 * 864e5)) return;
    st.pen--; st.ok = 0; save(); apply(); row(); G.toast && G.toast(`Läuft flüssig – Effekte wieder auf „${NAME[level()]}“ gestellt`);
  }
  let on = false; // misst nur, solange eine schwere Szene offen ist – sonst kein Dauer-Takt (spart Akku)
  setInterval(() => { if (!on && !document.hidden && st.mode === 'auto' && heavy()) { on = true; w0 = 0; requestAnimationFrame(tick); } }, 1000);
  function tick(t) {
    if (document.hidden || !heavy() || st.mode !== 'auto') { on = false; w0 = 0; fr = 0; return; }
    requestAnimationFrame(tick);
    if (!w0) { w0 = t; fr = 0; return; }
    fr++; if (t - w0 < 4000) return;
    const fps = fr * 1000 / (t - w0), target = st.hz || 60; w0 = 0; fr = 0;
    const canDown = autoQ() > 1 && !(st.hz >= 100 && autoQ() === 3);
    if (fps < target * .4 && canDown) { st.ok = 0; if (++bad >= 3) { bad = 0; st.pen = (st.pen || 0) + 1; st.dn = (st.dn || 0) + 1; save(); apply(); row(); G.toast && G.toast(`Effekte auf „${NAME[level()]}“ gestellt, damit es flüssig läuft (Profil → Grafik)`); } }
    else { bad = 0; if (fps >= target * .85 && st.pen > 0) { st.ok = (st.ok || 0) + 1; if (st.ok % 5 === 0) save(); if (st.ok >= upNeed()) up(); } }
  }

  /* ---------- Profil: Grafik-Einstellung ---------- */
  function row() {
    const body = document.getElementById('profBody'); if (!body || !body.firstElementChild) return;
    let box = document.getElementById('fxqSet');
    if (!box) {
      body.insertAdjacentHTML('beforeend', '<div id="fxqSet" class="fxqset"></div>'); box = document.getElementById('fxqSet');
      box.addEventListener('click', e => { if (e.target.closest('[data-hud]')) { hudSet(!hud); row(); return; } if (e.target.closest('[data-diag]')) { diag(); return; } const b = e.target.closest('[data-q]'); if (!b) return; try { SFX.play('tap'); } catch { /* egal */ }
        st.mode = b.dataset.q === 'auto' ? 'auto' : +b.dataset.q; st.set = 1; if (st.mode === 'auto') st.pen = 0; save(); apply(); row();
        G.toast && G.toast(`Grafik: ${st.mode === 'auto' ? 'Automatisch' : NAME[st.mode]} – gilt ab der nächsten Karte, die angezeigt wird`); });
    }
    const m = String(st.mode), info = st.best ? `Leistungswert ${st.best}${st.hz ? ` · ${st.hz} Hz` : ''}${mem ? ` · ${mem} GB` : ''}` : 'wird gerade gemessen …';
    box.innerHTML = `<div class="sec-h"><h3>Grafik</h3><span>${NAME[level()]}</span></div>
      <div class="fxq-opts">${[['auto', 'Automatisch'], ['3', 'Maximal'], ['2', 'Mittel'], ['1', 'Spar']].map(([k, n]) => `<button type="button" class="chip" data-q="${k}" aria-pressed="${m === k}">${n}</button>`).join('')}</div>
      ${G.S && G.S.admin ? `<button type="button" class="chip fxq-hud" data-hud aria-pressed="${!!hud}">Leistungsanzeige</button> <button type="button" class="chip fxq-hud" data-diag>Leistungstest (ca. 1 Min.)</button>` : ''}
      <p class="fxq-i">${st.mode === 'auto' ? `Automatisch erkannt: <b>${NAME[autoQ()]}</b> (${info})` : info}. Bei Abstürzen oder Ruckeln auf „Mittel“ oder „Spar“ stellen.</p>`;
  }
  new MutationObserver(() => { if (!document.getElementById('fxqSet')) row(); }).observe(document.getElementById('profBody'), { childList: true });
  window.FXQS = { get: () => ({ ...st, level: level(), auto: autoQ() }), measure };
  /* Leistungsanzeige (nur Admin, im Profil unter Grafik einschaltbar): Bilder pro Sekunde + längstes Bild der letzten Sekunde,
     damit man auf dem Handy sieht, WO es ruckelt (z. B. Album scrollen, Trilogie kippen) */
  let hud = null;
  function hudSet(on) {
    try { localStorage.setItem('tcg.hud', on ? '1' : '0'); } catch { /* egal */ }
    if (!on) { if (hud) { hud.el.remove(); cancelAnimationFrame(hud.r); hud = null; } return; }
    if (hud) return; const el = document.createElement('div'); el.id = 'fxHud'; document.body.appendChild(el);
    hud = { el, n: 0, t0: 0, last: 0, mx: 0, r: 0 };
    const f = t => { hud.r = requestAnimationFrame(f); if (hud.last) hud.mx = Math.max(hud.mx, t - hud.last); hud.last = t; hud.n++;
      if (!hud.t0) hud.t0 = t; if (t - hud.t0 >= 1000) { const fps = Math.round(hud.n * 1000 / (t - hud.t0));
        el.textContent = `${fps} fps · max ${Math.round(hud.mx)} ms · ${NAME[level()]}`; el.className = fps < 40 || hud.mx > 50 ? 'bad' : fps < 55 ? 'mid' : ''; hud.n = 0; hud.t0 = t; hud.mx = 0; } };
    hud.r = requestAnimationFrame(f);
  }
  (B.ready ||= []).push(() => { if (G.S && G.S.admin) { try { if (localStorage.getItem('tcg.hud') === '1') hudSet(true); } catch { /* egal */ } } });
  window.FXQS.hud = hudSet;
  /* Leistungstest (nur Admin): spielt typische Situationen automatisch durch und misst jeweils 2,5 s die Bilder pro Sekunde.
     Ergebnis als Tabelle – Screenshot davon zeigt genau, WAS auf dem Handy bremst. */
  async function diag() {
    const sl = ms => new Promise(r => setTimeout(r, ms)), res = [], bg0 = H.dataset.bg || '', cls0 = [...H.classList].filter(c => /^bg-/.test(c));
    const lab = document.createElement('div'); lab.id = 'fxDiagRun'; document.body.appendChild(lab);
    const keep = setInterval(() => dispatchEvent(new Event('wheel')), 1000); // ECO-Schlaf verhindern
    const fps = (ms = 2500, act) => new Promise(r => { let n = 0, t0 = 0, l = 0, mx = 0; const f = t => { if (!t0) t0 = l = t; mx = Math.max(mx, t - l); l = t; n++; if (act) act(t - t0);
      if (t - t0 < ms) requestAnimationFrame(f); else r([Math.round((n - 1) * 1000 / (t - t0)), Math.round(mx)]); }; requestAnimationFrame(f); });
    const setBg = k => { H.classList.remove('bg-galaxy', 'bg-diamond'); if (k) H.dataset.bg = k; else H.removeAttribute('data-bg'); };
    const tab = v => { const b = document.querySelector(`.tabs button[data-v="${v}"]`); b && b.click(); };
    const step = async (name, fn, act) => { lab.textContent = `Leistungstest: ${name} …`; try { await fn(); } catch { /* egal */ } await sl(900); res.push([name, ...(await fps(2500, act))]); };
    const vw = document.getElementById('viewer'), sc = document.scrollingElement || document.documentElement;
    const view = async (id, idle) => { const c = G.byId.get(id); if (!c) throw 0; vw.hidden = true; await sl(150); G.openViewer(id);
      const el = document.querySelector('#vStage .card'); if (el && !idle && el._t) el._t.idle = false; };
    try {
      tab('home'); setBg('');
      await step('Start · schwarz', () => {});
      for (const [k, n] of [['meer', 'Tiefsee'], ['wind', 'Sturm'], ['trio', 'Trilogie'], ['u2', 'Iced Out']]) await step(`Start · ${n}`, () => setBg(k));
      setBg(''); tab('album'); await sl(1200);
      await step('Sammlung · still', () => sc.scrollTo(0, 0));
      await step('Sammlung · scrollen', () => sc.scrollTo(0, 0), t => sc.scrollTo(0, (t / 2500) * Math.max(0, sc.scrollHeight - innerHeight)));
      setBg('meer'); await step('Sammlung · scrollen · Tiefsee', () => sc.scrollTo(0, 0), t => sc.scrollTo(0, (t / 2500) * Math.max(0, sc.scrollHeight - innerHeight))); setBg('');
      for (const [id, n] of [[1, 'Karte normal'], [305, 'Kronen-Karte'], [402, 'Iced Out'], [1402, 'First Ed. Iced Out'], [1156, 'First Ed. ✦✦'], [611, 'Trilogie'], [1611, 'First Ed. Trilogie']]) {
        await step(`Groß · ${n} · still`, () => view(id, false));
        await step(`Groß · ${n} · kippt`, () => view(id, true));
      }
    } finally {
      vw.hidden = true; clearInterval(keep); lab.remove(); setBg(bg0); cls0.forEach(c => H.classList.add(c));
    }
    const sh = B.sheet('fxDiag'), cl = f => (f >= 55 ? 'ok' : f >= 35 ? 'mid' : 'bad');
    sh.body.innerHTML = `<h3>Leistungstest · ${NAME[level()]}</h3><p class="fxq-i">${navigator.userAgent.match(/iPhone OS [\d_]+|Android [\d.]+|Mac OS X [\d_]+/)?.[0] || ''} · Wert ${st.best || '–'} · ${screen.width}×${screen.height}@${devicePixelRatio}</p>
      <table class="fxd-t">${res.map(([n, f, m]) => `<tr><td>${n}</td><td class="${cl(f)}">${f} fps</td><td>${m} ms</td></tr>`).join('')}</table><p class="fxq-i">Screenshot davon an Claude schicken.</p>`;
    sh.hidden = false;
  }
  window.FXQS.diag = diag;
})();

/* ---------- Leistung überall (15.12.2026, Test Admin + Tester), ohne sichtbaren Unterschied ----------
   1. Offenes Fenster (Karte groß, Menüs): alles dahinter steht still. Bei der großen Karte wird der Bereich dahinter ganz ausgeblendet
      (verdeckt ihn sowieso) – vorher liefen dahinter z. B. alle Album-Karten weiter und mussten durch den Weichzeichner neu berechnet werden.
   (2. „Kleine Karten außerhalb schlafen“ am 15.12. 21:40 wieder entfernt – das ständige Umschalten beim Scrollen bremste auf dem iPhone.) */
(function () {
  window.PF3 = true; document.documentElement.classList.add('pf3'); // 15.12.2026 abends (Test Admin): Trilogie-Seiten bauen/entfernen, kein Weichzeichner in Karten
  window.PERF2 = true; // schaltet die neuen Spar-Tricks in card.js ein (Trilogie-Speicher, Glanz-Takt auf Mittel/Spar)
  const H = document.documentElement;
  const sync = () => {
    const open = [...document.querySelectorAll('.sheet')].filter(s => !s.hidden), vw = document.getElementById('viewer');
    H.classList.toggle('sh-open', open.length > 0); H.classList.toggle('vw-open', !!(vw && !vw.hidden));
  };
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['hidden'], subtree: true });
  sync();
})();
