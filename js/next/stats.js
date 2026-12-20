/* Karten-Statistik (live) im Profil + First-Edition-Karten (Test Admin, 14.12.2026)
   Server: GET /api/stats/cards – je Karte: wie oft gezogen, wie viele im Umlauf, wer zuerst (alles ohne Admin). */
(function () {
  const B = window.BETA, $ = B.$, fmtN = B.fmtN, esc = B.esc || (s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]));
  const FE_RAR = new Set(['x2', 'x3', 'x4', 'x5', 'k1', 'k2', 'u1', 'u2']);
  const GFE_RAR = new Set(['x3', 's5', 'd1', 'u1', 'u2']); // Gen 2+: First Edition ab ✦✦✦ (20.12.2026: Statistik auch für Gen 2)
  const isGen = c => c.id > 10000 && c.id < 500000, feOk = c => (isGen(c) ? GFE_RAR : FE_RAR).has(c.rarity);
  const ORDER = ['u2', 'u1', 'k2', 'k1', 'd1', 'x5', 'x4', 'x3', 's5', 'x2', 's4', 's3', 'x1', 's2', 's1', 'p4', 'p3', 'p2', 'p1'];
  const rn = c => { const p = String(G.rarName ? G.rarName(c) : c.rarity).split(' · '); return p.filter((x, i) => !p.slice(0, i).some(y => y.includes(x))).join(' · '); }; // doppelte Teile weg („Obsidian 1 von 1 · 1 von 1“)
  const rk = c => { const i = ORDER.indexOf(c.rarity); return i < 0 ? 99 : i; };
  /* First-Edition-Karten als eigene Karten anlegen (ID = 1000 + Karte) */
  const FE = [];
  function regFE() {
    if (FE.length || !G.byId || !G.byId.size) return;
    const gfe = (window.FE_CARDS || []).filter(c => c.base > 10000); // Gen-FE aus gens.js behalten
    for (const c of [...G.byId.values()]) if (c && c.id < 1000 && FE_RAR.has(c.rarity)) { const f = { ...c, id: 1000 + c.id, rarity: 'fe', baseRar: c.rarity, base: c.id, fe: true }; FE.push(f); G.byId.set(f.id, f); }
    window.FE_CARDS = FE.concat(gfe.filter(c => !FE.includes(c)));
  }
  regFE(); setTimeout(regFE, 1500);
  if (!document.getElementById('feFont')) document.head.insertAdjacentHTML('beforeend', '<link id="feFont" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel+Decorative:wght@900&display=swap">'); // Schrift des First-Edition-Zeichens
  /* Knopf ganz unten im Profil */
  const BTN = '<button type="button" class="st-open" id="stOpen"><span class="st-dot"></span><b>Karten-Statistik</b><small>live · wie oft gezogen, im Umlauf, wer zuerst</small><em>›</em></button>';
  const mo = new MutationObserver(() => { const pb = $('#profBody'); if (pb && !pb.querySelector('#stOpen')) pb.insertAdjacentHTML('beforeend', BTN); });
  const watch = () => { const pb = $('#profBody'); if (pb) { mo.observe(pb, { childList: true }); if (!pb.querySelector('#stOpen')) pb.insertAdjacentHTML('beforeend', BTN); } else setTimeout(watch, 800); };
  watch();
  /* Statistik-Fenster */
  let D = null, sort = 'rare', filt = 'all', gf = 'all', tm = 0;
  const thumb = c => { const im = (window.IMG_HOOK && c.img ? window.IMG_HOOK(c, c.img, 'mini') : c.img) || {}, src = im.art || im.cut || ''; return src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async">` : '<i></i>'; };
  async function load() { try { D = await API.get('/api/stats/cards'); } catch (e) { D = { error: e.message }; } draw(); }
  function rows() {
    const S = G.S, own = id => (S.col[id] || 0) > 0;
    const st = new Map((D.cards || []).map(x => [x.id, x]));
    const g1 = gf === 'all' || gf === '1';
    let list = g1 ? [...G.byId.values()].filter(c => c && c.id < 1000 && c.name !== undefined && (G.cards.includes(c) || G.promos.includes(c))) : [];
    list = list.concat((window.GEN_CARDS || []).filter(c => c && c.name && c.img && (gf === 'all' || String(B.genOfId ? B.genOfId(c.id) : 2) === gf)));
    if (filt === 'own') list = list.filter(c => own(c.id)); else if (filt === 'miss') list = list.filter(c => !own(c.id));
    const v = c => st.get(c.id) || { pulls: 0, circ: 0 };
    list.sort(sort === 'rare' ? (a, b) => rk(a) - rk(b) || a.id - b.id : sort === 'pulls' ? (a, b) => v(b).pulls - v(a).pulls || rk(a) - rk(b) : sort === 'few' ? (a, b) => v(a).circ - v(b).circ || rk(a) - rk(b) : (a, b) => a.id - b.id);
    if (!list.length) return '<p class="empty-note">Keine Karten in dieser Auswahl.</p>';
    return list.map(c => { const x = v(c), mine = own(c.id), fe = feOk(c);
      return `<button type="button" class="st-row${mine ? '' : ' no'}" data-sid="${c.id}"><span class="st-th">${thumb(c)}</span>
        <span class="st-tx"><b>${esc(c.name || ('Nr. ' + c.id))}</b><small>${isGen(c) ? `Gen ${B.genOfId ? B.genOfId(c.id) : 2} · ` : ''}${esc(rn(c))}</small>
        <span class="st-nums"><span>🎴 ${fmtN(x.pulls)}× gezogen</span><span>🌍 ${fmtN(x.circ)} im Umlauf</span></span>
        <span class="st-first">${x.first ? `🥇 Zuerst: <b>${esc(x.first)}</b>` : '🥇 Noch von niemandem gezogen'}${fe && x.fe && x.fe !== x.first ? ` · 1st Edition: <b>${esc(x.fe)}</b>` : ''}${fe ? '<i class="st-fe">1ST ED.</i>' : ''}</span>${fe && x.fet ? `<span class="st-fe2">📅 1st Edition gezogen am ${new Date(x.fet).toLocaleDateString('de-DE')} · damals ${fmtN(x.fen || 1)}× im Umlauf</span>` : ''}</span></button>`; }).join('');
  }
  function draw() {
    const sh = $('#stSheet'); if (!sh || sh.hidden) return;
    const body = sh.querySelector('.st-list');
    if (!D) { body.innerHTML = '<p class="loading">Lädt …</p>'; return; }
    if (D.error) { body.innerHTML = `<p class="empty-note">${esc(D.error)}</p>`; return; }
    body.innerHTML = rows();
    sh.querySelector('.st-at').textContent = `Stand ${new Date(D.at).toLocaleTimeString('de-DE')} · aktualisiert sich jede Minute`;
  }
  function open() {
    const sh = B.sheet('stSheet');
    sh.body.innerHTML = `<h3>Karten-Statistik <span class="st-live">LIVE</span></h3><p class="cs-sub st-at">Lädt …</p>
      <div class="st-bar"><div class="seg st-sort">${[['rare', 'Seltenste'], ['pulls', 'Meist gezogen'], ['few', 'Wenigste'], ['nr', 'Nummer']].map(([k, l]) => `<button type="button" data-ss="${k}" aria-pressed="${k === sort}">${l}</button>`).join('')}</div>
      <div class="seg st-filt">${[['all', 'Alle'], ['own', 'Habe ich'], ['miss', 'Fehlen']].map(([k, l]) => `<button type="button" data-sf="${k}" aria-pressed="${k === filt}">${l}</button>`).join('')}</div>${B.genChips ? B.genChips(gf, 'data-sg') : ''}</div>
      <div class="st-list"></div><p class="hint-s">Zahlen ohne Admin-Account. „Gezogen“ wird seit 14.12.2026 genau gezählt, frühere Ziehungen sind aus dem Bestand geschätzt. Für jede Karte ab ✦✦ (Gen 2: ab ✦✦✦, Gold, Design und 1 von 1) bekommt der erste Spieler eine First-Edition-Version.</p>`;
    sh.hidden = false; sh.id = sh.id || 'stSheet';
    sh.body.onclick = e => {
      const s = e.target.closest('[data-ss]'), f = e.target.closest('[data-sf]'), r = e.target.closest('[data-sid]'), g = e.target.closest('[data-sg]');
      if (g) { gf = g.dataset.sg; sh.querySelectorAll('[data-sg]').forEach(b => b.setAttribute('aria-pressed', b === g)); draw(); }
      else if (s) { sort = s.dataset.ss; sh.querySelectorAll('[data-ss]').forEach(b => b.setAttribute('aria-pressed', b === s)); draw(); }
      else if (f) { filt = f.dataset.sf; sh.querySelectorAll('[data-sf]').forEach(b => b.setAttribute('aria-pressed', b === f)); draw(); }
      else if (r) G.openViewer(+r.dataset.sid);
    };
    draw(); load(); clearInterval(tm);
    tm = setInterval(() => { if (sh.hidden || document.hidden) { if (sh.hidden) clearInterval(tm); return; } load(); }, 60000);
  }
  document.addEventListener('click', e => { if (e.target.closest('#stOpen')) { SFX.play('tap'); open(); } });
  /* First-Edition-Enthüllung: beim App-Start für neu erhaltene Karten und nach dem Pack zurück auf dem Startbildschirm.
     Schon gezeigte merkt sich das Gerät (localStorage tcg.feSeen). */
  const seenGet = () => { try { return new Set(JSON.parse(localStorage.getItem('tcg.feSeen') || '[]')); } catch { return new Set(); } };
  const seenAdd = ids => { const s0 = seenGet(); ids.forEach(i => s0.add(i)); try { localStorage.setItem('tcg.feSeen', JSON.stringify([...s0])); } catch { /* egal */ } };
  let showing = false;
  let ckT = 0; const later = (f, ms) => { clearTimeout(ckT); ckT = setTimeout(f, ms); }; // 19.12.2026: immer nur ein wartender Check (vorher stapelten sich die Wiederholungen)
  function check(stable) {
    if (showing || G.opening || !G.S || !G.S.col) return; regFE(); if (!FE.length) return;
    if ([...document.querySelectorAll('.sheet, [role=dialog], #instBody')].some(x => !x.hidden && !x.closest('[hidden]')) || !document.getElementById('op').hidden) { later(check, 1500); return; } // erst wenn kein anderes Fenster offen ist
    const seen = seenGet(), todo = Object.keys(G.S.col).map(Number).filter(id => ((id > 1000 && id < 10000) || id > 500000) && G.S.col[id] > 0 && !seen.has(id) && G.byId.get(id));
    if (todo.length) { if (stable === true) feShow(todo); else later(() => check(true), 1800); } // erst zeigen, wenn 1,8 s lang kein anderes Fenster aufgeht
  }
  function feShow(ids) {
    regFE(); ids = ids.filter(id => G.byId.get(id)); if (!ids.length || showing) return; showing = true;
    let k = 0;
    document.body.insertAdjacentHTML('beforeend', `<div class="fer" id="feR"><i class="fer-bg"></i><i class="fer-rays"></i><i class="fer-flash"></i>
      <div class="fer-in"><div class="fer-top"><b>FIRST EDITION</b><small id="ferSub"></small></div><div class="fer-card" id="ferCard"></div>
      <div class="fer-btns"><button type="button" class="btn prime wide" id="ferNext"></button><button type="button" class="btn ghost" id="ferSkip">Alle überspringen</button></div></div></div>`);
    const el = $('#feR');
    const one = () => {
      const c = G.byId.get(ids[k]), base = G.byId.get(c.base) || c;
      $('#ferSub').textContent = `Du warst der Erste, der „${base.name || 'diese Karte'}“ gezogen hat – nur du hast diese Karte.`;
      $('#ferNext').textContent = k < ids.length - 1 ? `Weiter (${ids.length - k - 1} übrig)` : 'Ins Album';
      $('#ferSkip').hidden = ids.length - k <= 1;
      const box = $('#ferCard'); box.innerHTML = `<div class="fer-fly">${G.draw(c, 'big')}</div><i class="fer-wave"></i><i class="fer-wave b"></i>`;
      el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
      SFX.play('whoosh'); setTimeout(() => SFX.play('reveal3'), 700);
      setTimeout(() => { // Stempel knallt drauf
        SFX.play('impact'); SFX.play('god'); if (navigator.vibrate) navigator.vibrate([60, 40, 90]);
        const r = box.getBoundingClientRect(); FX.burst(r.left + r.width * .3, r.top + r.height * .62, { n: 140, pal: 'rainbow', speed: 15 }); FX.rain && FX.rain('rainbow', 90);
        el.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-5px,3px)' }, { transform: 'translate(4px,-3px)' }, { transform: 'none' }], { duration: 300 });
      }, 1550);
      const p = box.querySelector('.card'); if (p && window.TCG) setTimeout(() => TCG.tilt(p, { idle: true }), 1300);
      seenAdd([ids[k]]);
    };
    const close = () => { seenAdd(ids); el.classList.add('out'); setTimeout(() => { el.remove(); showing = false; }, 350); };
    el.addEventListener('click', e => {
      if (e.target.closest('#ferNext')) { if (++k < ids.length) one(); else close(); }
      else if (e.target.closest('#ferSkip')) close();
    });
    one();
  }
  const op = G.onPack; G.onPack = (res, src) => { op && op(res, src); };
  const oh = G.onHome; G.onHome = () => { oh && oh(); if (!G.opening) later(check, 700); }; // zurück auf dem Startbildschirm (z. B. nach dem Pack)
  setTimeout(check, 4500); setTimeout(check, 9000); // beim App-Start, nachdem die Daten da sind
  B.feShow = feShow;
})();
