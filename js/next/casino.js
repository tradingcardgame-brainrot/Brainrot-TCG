/* 1.23 – Casino: Markt, Glücksrad, Kaugummi-Automat, Poker gegen den Bot (seit 11.12.2026 für alle).
   Promo 1, Weihnachts-Promo und Kronen-Set im Album: noch nur für den Admin (NEWC).
   Server: /api/casino/* (Schlüssel „casino“), Promo/Weihnachten/Krone in Packs (Schlüssel „promo“, „xmas“, „crown“). */
(function () {
  const B = window.BETA, $ = B.$, esc = B.esc, fmtN = B.fmtN;
  const RANK = { p1: 1, p2: 2, p3: 3, p4: 4, s1: 5, x1: 6, s2: 7, s3: 8, s4: 9, x2: 10, s5: 11, x3: 12, x5: 13, x4: 14, d1: 15, sp: 16, k1: 18, k2: 18, u1: 20, u2: 20 }; // 21.12.2026: neue Reihenfolge wie Server
  const g2 = id => { const b = +id > 500000 ? +id - 500000 : +id; return b > 20000 && b < 30000; }; // Gen-2-Karte?
  /* 20.12.2026 22:10: Gen 2 wie Server (g2x): Rang + 4, mindestens doppelt → ◆ = 5, ◆◆ = 6, ◆◆◆ = 7, ab ◆◆◆◆ × 2 */
  const rk = id => { const c = B.cardOf(id) || {}; let r = c.lim > 0 ? 20 : RANK[c.rarity] || 1; if (c.rarity === 'd1' && g2(id)) r = RANK.sp; return g2(id) ? Math.max(2 * r, r + 4) : r; };
  const E2 = () => !!(B.econOn && B.econOn()); // Wirtschaft 2 (Silber usw.) aktiv?
  const sAmt = (n, k = 's') => (B.cm ? B.cm(n, k) : fmtN(n)); // Zahl + Münz-Symbol
  const val = (card, grade) => rk(card) * (grade ? Math.min(grade, 11) : 5);
  const cname = id => G.cname(B.cardOf(id));
  const burst = (el, pal = 'gold', n = 70) => { try { const r = el.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, { n, pal, speed: 11 }); } catch { /* egal */ } };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const owned = () => Object.entries(G.S.col).map(([id, n]) => ({ id: +id, n, c: B.cardOf(+id) })).filter(x => x.n > 0 && x.c);
  const NEWC = () => true; const ADM = () => !!(G.S && G.S.admin); // Diamant-Kronen (311–320) noch nur Admin // die 35 neuen Karten (Promo 1, Weihnachten, Krone) – noch nur Admin
  const CROWN = id => (id >= 301 && id <= 320) || id === 401 || id === 402; // Kronen- und 1-von-1-Karten: nicht handel- und nicht einsetzbar

  /* ---------- Tab „Markt“ heißt jetzt „Casino“, darin: Markt | Glücksrad | Automat | Poker ---------- */
  const tab = document.querySelector('.tabs button[data-v="market"]'), mv = $('#v-market');
  if (!tab || !mv) return;
  const setTabName = () => { [...tab.childNodes].forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) n.textContent = 'Markt'; }); const sp = tab.querySelector('span'); if (sp && /Casino/.test(sp.textContent)) sp.textContent = 'Markt'; };
  let mode = 'market', lastCs = 'wheel'; // Test 12.12.2026: Tab „Markt“ → oben Markt | Casino, im Casino Glücksrad | Automat | Poker
  function build() {
    if ($('#csSeg')) return;
    setTabName();
    mv.insertAdjacentHTML('afterbegin', `<div id="csSeg"><div class="seg cs-top">${[['market', 'Markt'], ['casino', 'Casino'], ...(window.ECON ? [['trader', 'Händler']] : [])].map(([k, t]) => `<button type="button" data-top="${k}">${t}</button>`).join('')}</div><div class="seg cs-seg" id="csSub">${[['slot', 'Slot'], ['wheel', 'Glücksrad'], ['gum', 'Automat'], ['poker', 'Poker']].map(([k, t]) => `<button type="button" data-cs="${k}">${t}</button>`).join('')}</div></div>`);
    mv.insertAdjacentHTML('beforeend', '<div id="csView" hidden></div>');
    $('#csSeg').addEventListener('click', e => { const t = e.target.closest('[data-top]'), b = e.target.closest('[data-cs]'); const nm = t ? (t.dataset.top === 'market' ? 'market' : t.dataset.top === 'trader' ? 'trader' : lastCs) : b ? b.dataset.cs : null; if (!nm || nm === mode) return; mode = nm; if (mode !== 'market' && mode !== 'trader') lastCs = mode; SFX.play('tap'); apply(); });
    $('#csView').addEventListener('click', onClick);
    apply(); // 23.12.2026: beim ersten Öffnen war nichts markiert und die Casino-Reiter standen auch im Markt
  }
  function apply() {
    $('#csSeg').querySelectorAll('[data-cs]').forEach(b => b.setAttribute('aria-selected', b.dataset.cs === mode));
    $('#csSeg').querySelectorAll('[data-top]').forEach(b => b.setAttribute('aria-selected', b.dataset.top === (mode === 'market' || mode === 'trader' ? mode : 'casino')));
    $('#csSub').hidden = mode === 'market' || mode === 'trader';
    [...mv.children].forEach(el => { if (el.id !== 'csSeg' && el.id !== 'csView') el.hidden = mode !== 'market'; });
    $('#csView').hidden = mode === 'market';
    if (mode !== 'slot' && window.SLOT) SLOT.stop();
    if (mode === 'slot') { if (window.SLOT) SLOT.render($('#csView')); else $('#csView').innerHTML = '<p class="empty-note">Lädt …</p>'; }
    else if (mode === 'trader') { if (window.ECON) ECON.trader($('#csView')); }
    else if (mode === 'wheel') { if (PREM) loadPW(); else renderWheel(); } else if (mode === 'gum') renderGum(); else if (mode === 'poker') loadPoker();
    else $('#csView').innerHTML = '';
  }
  (B.ready ||= []).push(() => { build(); });
  setTimeout(build, 1500);

  /* ---------- Karten auswählen (Blatt) ---------- */
  /* Leistung: im Auswahlfenster nur die Karten zeichnen, die gerade in der Nähe des Bildschirms sind */
  const PICK = new Map();
  const pickIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; const b = e.target; pickIO.unobserve(b); const h = PICK.get(b.dataset.k); if (h != null) { b.insertAdjacentHTML('beforeend', h); b.classList.remove('lazy'); }
  }), { rootMargin: '500px 0px' }) : null;
  let pickGF = 'all'; // 19.12.2026: Karten-Auswahl nach Gen filtern
  function pickSheet(o) { const { title, sub, extra = [], onPick, chosen = [], multi = 0, onMulti } = o;
    const sh = B.sheet('csPick'), gOk = id => pickGF === 'all' || !B.genOfId || String(B.genOfId(id)) === pickGF;
    if (pickIO) pickIO.disconnect(); PICK.clear();
    const used = new Map(); chosen.forEach(x => { if (!x.g) used.set(x.card, (used.get(x.card) || 0) + 1); });
    const list = owned().filter(x => !CROWN(x.id)).map(x => ({ ...x, left: x.n - (used.get(x.id) || 0), v: val(x.id, 0) })).filter(x => x.left > 0 && gOk(x.id)).sort((a, b) => b.v - a.v || a.id - b.id);
    const gl = extra.filter(g => !chosen.some(x => x.g === g.id) && !CROWN(g.card) && gOk(g.card)).sort((a, b) => val(b.card, b.grade) - val(a.card, a.grade));
    const tile = (k, v, html, n) => { PICK.set(k, html); return `<button type="button" class="cs-pi lazy" data-k="${k}"><span class="cs-v">${v}</span><span class="cs-n">×${n || 1}</span></button>`; };
    sh.body.innerHTML = `<h3>${esc(title)}</h3><p class="cs-sub">${sub}</p>${B.genChips ? B.genChips(pickGF, 'data-pgf') : ''}
      ${gl.length ? `<h4>Gegradet</h4><div class="cs-pgrid">${gl.map(g => tile('g' + g.id, val(g.card, g.grade), B.slab(g, 'mini'))).join('')}</div><h4>Karten</h4>` : ''}
      <div class="cs-pgrid">${list.map(x => tile('c' + x.id, x.v, G.draw(x.c, 'mini'), x.left)).join('') || '<p class="empty-note">Keine Karten.</p>'}</div>
      ${multi ? `<button class="btn wide prime cs-done" type="button" id="csDone">Fertig</button>` : ''}`;
    sh.hidden = false;
    sh.body.querySelectorAll('.cs-pi.lazy').forEach(b => { if (pickIO) pickIO.observe(b); else { b.insertAdjacentHTML('beforeend', PICK.get(b.dataset.k)); b.classList.remove('lazy'); } });
    if (multi) { // Mehrfachauswahl: antippen = eine mehr, bis die Plätze voll sind; nochmal bei vollem Stand = wieder raus
      const sel = new Map(), left = new Map(list.map(x => [x.id, x.left])), tot = () => [...sel.values()].reduce((a, b) => a + b, 0);
      const done = sh.body.querySelector('#csDone'), upd = () => { done.textContent = tot() ? `${tot()} Karte${tot() > 1 ? 'n' : ''} übernehmen` : 'Fertig'; };
      sh.body.onclick = e => {
        const pg = e.target.closest('[data-pgf]'); if (pg) { pickGF = pg.dataset.pgf; pickSheet(o); return; }
        if (e.target.closest('#csDone')) { sh.hidden = true; if (pickIO) pickIO.disconnect(); onMulti([...sel].flatMap(([id, k]) => Array(k).fill({ card: id }))); return; }
        const b = e.target.closest('.cs-pi'); if (!b || b.dataset.k[0] !== 'c') return;
        const id = +b.dataset.k.slice(1), k = sel.get(id) || 0;
        if (tot() < multi && k < left.get(id)) sel.set(id, k + 1); else sel.delete(id);
        SFX.play('tap'); b.classList.toggle('on', sel.has(id)); b.dataset.sel = sel.get(id) || ''; upd();
      };
      upd(); return;
    }
    sh.body.onclick = e => {
      const pg = e.target.closest('[data-pgf]'); if (pg) { pickGF = pg.dataset.pgf; pickSheet(o); return; }
      const b = e.target.closest('.cs-pi'); if (!b) return;
      SFX.play('tap'); sh.hidden = true; if (pickIO) pickIO.disconnect();
      const k = b.dataset.k;
      if (k[0] === 'g') { const g = gl.find(x => x.id === +k.slice(1)); onPick({ g: g.id, card: g.card, grade: g.grade }); }
      else onPick({ card: +k.slice(1) });
    };
  }

  /* ---------- Glücksrad ---------- */
  /* Test Admin (12.12.2026): 3 Karten, neue Felder – im Schnitt ~50 Coins pro Wertpunkt, 1 Mio nur mit sehr seltenen Karten und Glück */
  const WHEEL_SEG = [75, 25, 200, 0, 75, 25, 500, 75, 200, 25, 1000, 75, 25, 200, 0, 75, 5000, 25, 75, 25000, 1000000]; // Anzeige (15.12.2026 22:10: passend zu den neuen Chancen); das Ergebnis würfelt der Server
  const SEG_COL = { 0: '#dfe6ef', 5: '#cfe0ff', 25: '#bfead4', 75: '#bfdcfb', 200: '#a5e3e8', 500: '#d6c8fb', 1000: '#ffdca3', 2000: '#ffdca3', 5000: '#ffbd97', 25000: '#ffa6c2', 30000: '#ffa6c2', 1000000: '#ffd23a' }; // 23.12.2026: helle Farben passend zum neuen Aussehen
  const WMAX = 3;
  /* Autofill-Filter (bleiben gespeichert) */
  const WF_KEY = 'tcg.whf'; let WF = { dup: true, low: true, off: [] };
  try { WF = { ...WF, ...JSON.parse(localStorage.getItem(WF_KEY) || '{}') }; } catch { /* egal */ }
  const saveWF = () => { try { localStorage.setItem(WF_KEY, JSON.stringify(WF)); } catch { /* egal */ } };
  const RLIST = [['p', '◆'], ['s', '★'], ['x1', '✦'], ['x2', '✦✦'], ['x3', '✦✦✦'], ['x', 'Promo'], ['k', 'Krone'], ['u', '1 von 1']];
  const rGroup = r => r === 'x1' || r === 'x2' || r === 'x3' ? r : r[0];
  function autofill() {
    const used = new Map(); WSEL.forEach(x => used.set(x.card, (used.get(x.card) || 0) + 1));
    const pool = owned().filter(x => !CROWN(x.id) && !WF.off.includes(rGroup(x.c.rarity)))
      .map(x => ({ id: x.id, left: x.n - (WF.dup ? 1 : 0) - (used.get(x.id) || 0), r: rk(x.id) })).filter(x => x.left > 0)
      .sort((a, b) => (WF.low ? a.r - b.r : b.r - a.r) || a.id - b.id);
    for (const x of pool) while (x.left-- > 0 && WSEL.length < WMAX) WSEL.push({ card: x.id });
    if (!pool.length) G.toast('Keine passenden Karten – Filter prüfen'); SFX.play('tap'); renderWheel();
  }
  function wfSheet() {
    const sh = B.sheet('whFilt');
    const draw = () => { sh.body.innerHTML = `<h3>Autofill-Filter</h3><p class="cs-sub">Bleiben gespeichert.</p>
      <label class="wf-row"><input type="checkbox" id="wfDup"${WF.dup ? ' checked' : ''}> Nur Doppelte (eine bleibt immer)</label>
      <label class="wf-row"><input type="checkbox" id="wfLow"${WF.low ? ' checked' : ''}> Niedrigste Seltenheit zuerst</label>
      <h4>Seltenheiten</h4><div class="wf-chips">${RLIST.map(([k, l]) => `<button type="button" class="wf-c${WF.off.includes(k) ? '' : ' on'}" data-wf="${k}">${l}</button>`).join('')}</div>
      <button class="btn wide prime" type="button" id="wfGo">Auffüllen</button>${bulkHTML()}`; };
    draw(); sh.hidden = false;
    sh.body.onclick = e => {
      const c = e.target.closest('[data-wf]'); if (c) { const k = c.dataset.wf; WF.off = WF.off.includes(k) ? WF.off.filter(x => x !== k) : [...WF.off, k]; saveWF(); draw(); return; }
      const bp = e.target.closest('[data-bpick]'); if (bp) { const k = bp.dataset.bpick; BPICK = BPICK.includes(k) ? BPICK.filter(x => x !== k) : [...BPICK, k]; SFX.play('tap'); draw(); return; }
      if (e.target.closest('#bpGo') && BPICK.length && !spinning) { sh.hidden = true; BULK = [...BPICK]; WSEL = []; whArm = 0; SFX.play('tap'); renderWheel(); return; }
      if (e.target.closest('#wfGo')) { sh.hidden = true; autofill(); }
    };
    sh.body.onchange = () => { WF.dup = sh.body.querySelector('#wfDup').checked; WF.low = sh.body.querySelector('#wfLow').checked; saveWF(); };
  }
  const ICA = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="7" width="10" height="13" rx="2"/><path d="M9 4h8a3 3 0 0 1 3 3v9"/></svg>', ICX = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  let WSEL = [], wRot = 0, spinning = false, PREM = false, PW = null;
  /* 16.12.2026 (Test Admin): Premium-Rad – jeder Faktor × 10, frei ab 25 geöffneten Gold-Packs */
  const fmtM = m => m >= 1e6 ? `${m / 1e6} Mio` : m >= 1000 ? (m / 1000) + 'k' : m;
  /* 16.12.2026: Umschalter Normal | Premium oben im Glücksrad (wie beim Automaten) – seit 16:22 für alle */
  B.csRedraw = () => { if (spinning || gumBusy) return; if (mode === 'wheel' && $('#csView .wh-wrap')) renderWheel(); else if (mode === 'gum' && $('#gmMachine')) renderGum(); }; // Skin gewechselt
  /* 27.12.2026: Skins verbessern die Chancen (Faktor je Seltenheit, gleiche Rechnung wie boostList im Server) */
  const skF = t => (B.csF ? B.csF(t) : 1), pct = x => x.toLocaleString('de-DE', { maximumSignificantDigits: x < 1 ? 2 : 3 }), skL = F => (F > 1 ? `<li><b>Dein Skin</b> seltene Treffer ×${F.toLocaleString('de-DE')}</li>` : '');
  const wmSw = () => true ? `<div class="gm-mode wm-mode"><button type="button" class="${PREM ? '' : 'on'}" data-wm="0">Normal</button><button type="button" class="${PREM ? 'on' : ''}" data-wm="1">Premium · ×10</button></div>` : '';
  async function loadPW() {
    $('#csView').innerHTML = wmSw() + '<p class="empty-note">Lädt …</p>';
    try { PW = await API.get('/api/casino/pwheel'); } catch (e) { $('#csView').innerHTML = `<p class="empty-note">${esc(e.message)}</p>`; return; }
    if (!PW.unlocked) { $('#csView').innerHTML = `${wmSw()}<div class="cs-head pw-lock"><h2>Premium-Rad</h2><p>Wie das Glücksrad, nur ist jedes Feld zehnmal so viel wert – bis ×10 Mio.</p>
      <div class="pw-prog"><b>${PW.have} / ${PW.need}</b><span>geöffnete Gold-Packs</span><i style="--f:${Math.min(100, PW.have / PW.need * 100).toFixed(1)}%"></i></div></div>`; return; }
    renderWheel();
  }
  function renderWheel() {
    if (mode !== 'wheel') return; // Dreh läuft aus, während man schon woanders ist
    const SEG = PREM ? WHEEL_SEG.map(m => m * 10) : WHEEL_SEG;
    const sum = WSEL.reduce((a, x) => a + rk(x.card), 0), n = SEG.length;
    const wv = BULK ? bulkOf(BULK).v : sum, fmtS = v => (B.pf ? B.pf(v) : fmtN(v));
    const conic = SEG.map((m, i) => `${PREM ? (m ? ['#fff1c2', '#f7d885', '#ffe6a3', '#f1c65c'][i % 4] : '#efe6d2') : SEG_COL[m]} ${i * 360 / n}deg ${(i + 1) * 360 / n}deg`).join(',');
    $('#csView').innerHTML = `${wmSw()}<div class="cs-head${PREM ? ' pw-head' : ''}"><h2>${PREM ? 'Premium-Rad' : 'Glücksrad'}</h2><p>Bis zu 3 Karten rein · Wert × Feld = Gewinn</p></div>
      <div class="wh-wrap${PREM ? ' prem' : ''}"><div class="wh-ptr"></div><div class="wh" id="whWheel" style="background:conic-gradient(${conic});transform:rotate(${wRot}deg)">
        ${SEG.map((m, i) => `<span class="wh-l" style="--a:${(i + .5) * 360 / n}deg">×${fmtM(m)}</span>`).join('')}<i class="wh-hub"></i></div><div class="wh-sum${wv ? '' : ' off'}">Wert <b>${wv}</b>${wv ? ` · möglich: ${fmtS(wv * 25 * (PREM ? 10 : 1))} bis ${fmtS(wv * 1000000 * (PREM ? 10 : 1))}` : ''}</div></div>
      <div class="wh-cards">${WSEL.length === WMAX || BULK ? `<button class="sl3-rd" type="button" id="whClr">${ICX}<small>Leeren</small></button>` : `<button class="sl3-rd" type="button" id="whAuto">${ICA}<small>Autofill</small></button>`}<div class="wh-slots">${[...Array(WMAX).keys()].map(i => WSEL[i] ? `<button type="button" class="wh-slot full" data-rm="${i}"><span class="cs-v">${rk(WSEL[i].card)}</span><span class="cs-n">×${G.S.col[WSEL[i].card] || 0}</span>${G.draw(B.cardOf(WSEL[i].card), 'mini')}</button>` : `<button type="button" class="wh-slot" data-add="1">+</button>`).join('')}</div><span class="cs-od"></span></div>
      <button class="btn wide prime" type="button" id="whGo"${(WSEL.length || BULK) && !spinning ? '' : ' disabled'}>${BULK ? `${fmtN(bulkOf(BULK).k)} Doppelte einsetzen und drehen` : WSEL.length ? `${WSEL.length} Karte${WSEL.length > 1 ? 'n' : ''} einsetzen und drehen` : 'Erst Karten wählen'}</button>
      <ul class="cs-odds">${(F => { const L = [[1e6, .001], [25000, .08], [5000, .4], [1000, 1.5], [500, 5], [200, 25], [75, 31], [25, 25], [0, 12.019]], h = 6.981, k = (100 - h * F) / (100 - h); return L.map(([m, p]) => `<li><b>×${fmtN(m * (PREM ? 10 : 1))}</b> ${pct(p * (m >= 500 ? F : k))} %</li>`).join('') + skL(F); })(skF('wh'))}</ul>
      <p class="cs-note">Die Karten sind danach weg – egal, wo das Rad stehen bleibt.</p>`;
    if (window.CSKIN) CSKIN.wheel($('#csView .wh-wrap'), SEG, fmtM, PREM, wRot); // 27.12.2026: Rad-Skins
  }
  /* 19.12.2026 (Test Admin): alle doppelten ◆ / ◆◆ / ◆◆◆ in einem Dreh – je eine Karte bleibt */
  let BULK = null;
  const bulkOf = r => { const c = G.S.col || {}; let k = 0, v = 0; for (const id in c) { if ((+id > 1000 && +id < 10000) || +id > 500000) continue; const x = B.cardOf(+id); if (x && [].concat(r).includes(x.rarity) && c[id] > 1) { k += c[id] - 1; v += (c[id] - 1) * rk(+id); } } return { k, v }; };
  /* 24.12.2026 (für alle): selbst wählen, welche Seltenheiten – alle unter Gold und ✦✦✦, auch mehrere zusammen */
  const BRAR = ['p1', 'p2', 'p3', 'p4', 's1', 's2', 's3', 's4', 'x1', 'x2']; let BPICK = [];
  const bulkHTML = () => { BPICK = BPICK.filter(r => bulkOf(r).k); const t = bulkOf(BPICK); return `<div class="wh-bulk vip"><h4>Oder alle Doppelten auf einmal</h4><p class="cs-sub">Seltenheiten antippen. Je eine Karte bleibt.</p>${BRAR.map(r => { const b = bulkOf(r); return `<button type="button" class="btn${BPICK.includes(r) ? ' on' : ''}" data-bpick="${r}" aria-pressed="${BPICK.includes(r)}"${b.k ? '' : ' disabled'}>${B.sym(r)}<b>${fmtN(b.k)}</b></button>`; }).join('')}<button type="button" class="btn prime wide" id="bpGo"${t.k ? '' : ' disabled'}>${t.k ? `${fmtN(t.k)} Karten ins Rad · Wert ${fmtN(t.v)}` : 'Seltenheit wählen'}</button></div>`; };
  let whArm = 0;
  async function spin() {
    if (spinning || !(WSEL.length || BULK)) return;
    const bk = BULK ? bulkOf(BULK) : null, label = BULK ? `${fmtN(bk.k)} Karten` : `${WSEL.length} Karte${WSEL.length > 1 ? 'n' : ''}`;
    if (Date.now() - whArm > 3000) { whArm = Date.now(); $('#whGo').textContent = `Sicher? ${label} sind danach weg`; $('#whGo').classList.add('armed'); SFX.play('tap'); return; }
    whArm = 0; spinning = B.hold = true; document.documentElement.classList.add('cs-bz'); $('#whGo').disabled = true;
    let r; try { r = await API.post('/api/casino/wheel', { ...(BULK ? { bulk: BULK } : { cards: WSEL.map(x => x.card) }), ...(PREM ? { premium: true } : {}) }); BULK = null; } catch (e) { G.toast(e.message); spinning = B.hold = false; document.documentElement.classList.remove('cs-bz'); renderWheel(); return; }
    G.S.col = r.col; WSEL = [];
    const SEG = PREM ? WHEEL_SEG.map(m => m * 10) : WHEEL_SEG, n = SEG.length, idx = SEG.map((m, i) => [m, i]).filter(([m]) => m === r.mult).map(([, i]) => i), seg = idx[Math.floor(Math.random() * idx.length)];
    const target = 360 - (seg + .5) * 360 / n + (Math.random() - .5) * (300 / n);
    wRot = wRot - (wRot % 360) + 360 * 6 + target;
    const wh = $('#whWheel'); SFX.play('whoosh');
    wh.style.transition = 'transform 4.6s cubic-bezier(.12,.75,.12,1)'; wh.style.transform = `rotate(${wRot}deg)`; if (window.CSKIN) CSKIN.spin(wh.parentNode, wRot, 4600);
    let tk = 0; const iv = setInterval(() => { if (++tk < 40) SFX.play('tick', Math.max(.1, 1 - tk / 40)); }, 110);
    await wait(4700); clearInterval(iv);
    spinning = B.hold = false; document.documentElement.classList.remove('cs-bz'); if (B.syncBal) B.syncBal(r); B.setCoins(r.coins); if (B.onChip) B.onChip(r.chip);
    const big = r.mult >= (PREM ? 10000 : 1000);
    if (r.win) { SFX.play(big ? 'god' : r.mult >= (PREM ? 2000 : 200) ? 'reveal3' : 'reveal2'); burst(wh, big ? 'rainbow' : 'gold', big ? 160 : 80); if (big) FX.rain('gold', 120); }
    else SFX.play('tap');
    renderWheel();
    const wsum = $('#csView .wh-sum'); if (!wsum) { if (r.win) G.toast(`Glücksrad: ×${fmtN(r.mult)}, +${fmtN(r.win)} Bronze`); return; }
    wsum.classList.remove('off'); wsum.innerHTML = (r.k ? `${fmtN(r.k)} Karten · Wert ${fmtN(r.sum)} · ` : '') + (r.win ? `<b class="cs-win">×${fmtN(r.mult)} · +${fmtN(r.win)} Coins</b>` : '<b class="cs-lose">×0 · leider nichts</b>');
    G.renderAlbum && !$('#v-album').hidden && G.renderAlbum();
  }

  /* ---------- Kaugummi-Automat ---------- */
  const GUM_PRICE = 10000;
  const BALLS = ['#ff4f8b', '#ffc53d', '#3ddc97', '#3cb7ff', '#8f6bff', '#ff7a45', '#ff5fd2', '#2ee6d6', '#ffd23f', '#b66dff'];
  let gumBusy = false, gumArm = 0, gumArmN = 0, GUMR = false; // GUMR: seltene Kugeln (seit 12.12.2026 für alle)
  const RGUM_PRICE = 100000, gPrice = () => (GUMR ? RGUM_PRICE : GUM_PRICE);
  const gSil = () => GUMR && E2(), gLbl = n => (gSil() ? sAmt(n) : B.amount(gPrice() * n)); // 20.12.2026: seltene Kugel = 1 Silber
  const ballCSS = (c, i) => `--c:${c};--r:${(i * 47) % 360}deg`;
  function renderGum(prizes) {
    if (mode !== 'gum') { if (prizes) G.toast(`Automat: ${prizes.length} Gewinn${prizes.length > 1 ? 'e' : ''} gutgeschrieben`); return; }
    const pos = []; for (let row = 0; row < 6; row++) { const y = 80 - row * 12.5, half = Math.sqrt(Math.max(0, 46 * 46 - (y - 50) * (y - 50))) - 9; for (let x = 50 - half; x <= 50 + half; x += 15) pos.push([x + (row % 2 ? 7 : 0) - 8.5, y - 8.5]); }
    const balls = pos.slice(0, 30).map(([x, y], i) => `<i class="gb" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;${ballCSS(BALLS[(i * 7) % BALLS.length], i)}"></i>`).join('');
    $('#csView').innerHTML = `<div class="cs-head"><h2>Kaugummi-Automat</h2><p>Coins, Packs oder Karten${NEWC() ? ' · mit Glück Promo' : ''}</p></div>
      ${true ? `<div class="gm-mode"><button type="button" class="${GUMR ? '' : 'on'}" data-gm="0">Normal · 10K</button><button type="button" class="${GUMR ? 'on' : ''}" data-gm="1">Selten · ${E2() ? sAmt(1) : '100K'}</button></div>` : ''}
      <div class="gm-stage"><div class="gm-res${prizes ? ' on' : ''}" id="gmRes">${prizes ? `<div class="gm-rin">${resultHTML(prizes)}<button type="button" class="btn prime wide gm-ok" data-gmok>Weiter</button></div>` : ''}</div>
      <div class="gm${GUMR ? ' rare' : ''}" id="gmMachine"><div class="gm-top"></div><div class="gm-glass">${balls}<span class="gm-shine"></span></div>
        <div class="gm-body"><div class="gm-plate">GEN&nbsp;1${NEWC() ? ' · PROMO' : ''}</div><button class="gm-crank" type="button" id="gmCrank" aria-label="Kurbel drehen"><i></i></button>
        <div class="gm-chute" id="gmChute"></div><div class="gm-coin">${GUMR ? (E2() ? '1 S' : '100K') : '10K'}</div></div><div class="gm-foot"></div></div><span class="cs-od"></span></div>
      <div class="gm-btns"><button class="btn prime" type="button" id="gmGo" data-n="1">1 ${GUMR ? 'seltene ' : ''}Kugel · ${gLbl(1)}</button><button class="btn prime gm-ten" type="button" id="gmGo10" data-n="10">10 Kugeln · ${gLbl(10)}</button></div>
      ${GUMR ? (F => `<ul class="cs-odds">${E2() ? `<li><b>Coins</b> ${pct(57 * (100 - 7 * F) / 93)} % · 10.000–300.000</li><li><b>Packs</b> ${pct(20 * (100 - 7 * F) / 93)} % · 20–80</li><li><b>★★★ bis Gold</b> ${pct(16 * (100 - 7 * F) / 93)} %</li><li><b>Coins</b> ${pct(2.6 * F)} % · 1,5–15 Mio</li><li><b>Packs</b> ${pct(1.4 * F)} % · 200–600</li><li><b>✦✦✦</b> ${pct(1.5 * F)} %</li><li><b>Promo, Weihnachten</b> ${pct(.8 * F)} %</li><li><b>Krone</b> ${pct(.7 * F)} %</li>` : '<li><b>Meist Minus</b> 95 % · 1.000–30.000 Coins, 2–8 Packs oder eine ★★–Gold-Karte</li><li><b>Coins</b> 2,6 % · 150.000–1,5 Mio</li><li><b>Packs</b> 1,4 % · 40–200</li><li><b>✦✦✦</b> 0,6 %</li><li><b>Promo/Weihnachten</b> 0,32 %</li><li><b>Krone</b> 0,08 %</li>'}${skL(F)}</ul>`)(skF('gm')) : ''}${GUMR ? '' : `<ul class="cs-odds"><li><b>Coins</b> 40 % · 5.000–50.000</li><li><b>Packs</b> 30 % · 2–5</li>${NEWC() ? `<li><b>Karte</b> 30 %</li><li><b>Promo</b> ${pct(.1 * skF('gm'))} % · je Karte 1:${fmtN(Math.round(10000 / skF('gm')))}</li>${skL(skF('gm'))}` : '<li><b>Karte</b> 30 %</li>'}</ul>`}`;
    if (window.CSKIN) CSKIN.gum($('#gmMachine')); // 27.12.2026: Automaten-Skins
  }
  function prizeHTML(p, small) {
    if (p.kind === 'coins') return `<div class="gm-pz${small ? ' sm' : ''}">${B.coin(small ? '' : 'xl')}<b>+${fmtN(p.n)}</b>${small ? '' : '<small>Freakcoins</small>'}</div>`;
    if (p.kind === 'gold') return `<div class="gm-pz gold${small ? ' sm' : ''}"><span class="gm-pk">${G.packHTML('cl-mini gold')}</span><b>Gold-Pack Gen ${p.gen}!</b>${small ? '' : `<small>Gratis – auf der Gold-Seite von Gen ${p.gen} öffnen</small>`}</div>`; // 19.12.2026 (Test Admin)
    if (p.kind === 'packs' && p.gen) return `<div class="gm-pz${small ? ' sm' : ''}"><span class="gm-pk">${G.packHTML('cl-mini')}</span><b>${p.n} Gen-${p.gen}-Packs</b>${small ? '' : '<small>Bei Gen 2 auf der Startseite öffnen</small>'}</div>`;
    if (p.kind === 'packs') return `<div class="gm-pz${small ? ' sm' : ''}"><span class="gm-pk">${G.packHTML('cl-mini')}</span><b>${p.n} Packs</b>${small ? '' : '<small>Liegen auf der Startseite bereit</small>'}</div>`;
    const c = B.cardOf(p.id);
    return `<div class="gm-pz${p.promo ? ' promo' : ''}${small ? ' sm' : ''}"><button type="button" class="gm-card" data-view="${p.id}">${G.draw(c, 'mini')}${p.isNew ? '<span class="newb">NEU</span>' : ''}</button>
      <b>${p.promo ? 'PROMO!' : esc(cname(p.id))}</b>${small ? '' : `<small>${B.sym(c.rarity)} · ${esc(G.rarName(c))}</small>`}</div>`;
  }
  function resultHTML(prizes) {
    if (prizes.length === 1) return prizeHTML(prizes[0]);
    const coins = prizes.filter(p => p.kind === 'coins').reduce((a, p) => a + p.n, 0), packs = prizes.filter(p => p.kind === 'packs' || p.kind === 'gold').reduce((a, p) => a + p.n, 0);
    const order = [...prizes].sort((a, b) => (b.promo ? 99 : b.kind === 'card' ? RANK[B.cardOf(b.id).rarity] : 0) - (a.promo ? 99 : a.kind === 'card' ? RANK[B.cardOf(a.id).rarity] : 0));
    return `<div class="gm-sum">Zusammen: <b>+${fmtN(coins)} Coins</b> · <b>${packs} Packs</b> · <b>${prizes.filter(p => p.kind === 'card').length} Karten</b></div>
      <div class="gm-grid">${order.map(p => prizeHTML(p, true)).join('')}</div>`;
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-gmok]')) { const r = $('#gmRes'); if (r) { r.classList.remove('on'); r.classList.add('off'); setTimeout(() => { if (r.isConnected) r.innerHTML = ''; r.classList.remove('off'); }, 220); } } }); // Gewinne vor dem Automaten schließen
  async function pull(n) {
    if (gumBusy) return;
    const price = gPrice() * n, btn = $(n === 10 ? '#gmGo10' : '#gmGo');
    if (gSil() ? !G.S.admin && B.w2().s < n : !B.canPay(price)) { G.toast(gSil() ? `Nicht genug Silber – ${n === 10 ? '10 Kugeln kosten 10' : 'eine Kugel kostet 1'} Silber` : `Nicht genug Freakcoins – ${n === 10 ? '10 Kugeln kosten' : 'eine Kugel kostet'} ${fmtN(price)}`); return; }
    if (!(gSil() ? B.small(n, 's') : B.small(price)) && (Date.now() - gumArm > 3000 || gumArmN !== n)) { gumArm = Date.now(); gumArmN = n; renderGum(); const b2 = $(n === 10 ? '#gmGo10' : '#gmGo'); b2.innerHTML = `Sicher? ${gLbl(n)}`; b2.classList.add('armed'); SFX.play('tap'); return; }
    gumArm = 0; gumBusy = B.hold = true; document.documentElement.classList.add('cs-bz'); btn.disabled = true; $('#gmRes').innerHTML = ''; $('#gmRes').classList.remove('on');
    let r; try { r = await API.post('/api/casino/gum', { n, rare: GUMR }); } catch (e) { G.toast(e.message); gumBusy = B.hold = false; document.documentElement.classList.remove('cs-bz'); renderGum(); return; }
    const m = $('#gmMachine') || document.createElement('div'); m.classList.add('turn'); if (window.CSKIN) CSKIN.turn(); SFX.play('tick', .6);
    for (let i = 0; i < 6; i++) { await wait(110); SFX.play('tick', .3 + i * .1); }
    m.classList.add('shake'); await wait(420);
    const chute = $('#gmChute') || document.createElement('div') /* schon weggewechselt */, best = r.prizes.some(p => p.promo || (p.big && p.kind !== 'card')) ? 'promo' : r.prizes.some(p => p.kind === 'card' && RANK[B.cardOf(p.id).rarity] >= 5) ? 'rare' : '';
    for (let i = 0; i < r.prizes.length; i++) {
      const p = r.prizes[i];
      chute.insertAdjacentHTML('beforeend', `<i class="gb gm-ball${p.promo ? ' promo' : ''}" style="${ballCSS(p.promo ? '#ffb3a6' : p.kind === 'card' ? '#8f6bff' : p.kind === 'packs' ? '#3cb7ff' : '#ffc53d', i)};--dx:${(i % 5 - 2) * 9}px"></i>`);
      SFX.play('whoosh'); await wait(n > 1 ? 160 : 650);
    }
    await wait(250);
    chute.querySelectorAll('.gm-ball').forEach(b => b.classList.add('pop'));
    SFX.play(best === 'promo' ? 'god' : best === 'rare' ? 'reveal3' : 'reveal2');
    burst(chute, best === 'promo' ? 'rainbow' : 'gold', best === 'promo' ? 180 : n > 1 ? 100 : 60); if (best === 'promo') FX.rain('rainbow', 160);
    await wait(380);
    B.hold = false; document.documentElement.classList.remove('cs-bz'); if (B.syncBal) B.syncBal(r); B.setCoins(r.coins); if (B.onChip) B.onChip(r.chip); if (r.me) G.setMe(r.me); G.S.col = r.col; G.renderHome && G.renderHome();
    gumBusy = false; renderGum(r.prizes);
  }

  /* ---------- Poker gegen den Bot ---------- */
  let PK = null, PSEL = [], PRES = null, GRADED = [];
  async function loadPoker() {
    $('#csView').innerHTML = '<p class="empty-note">Lädt …</p>';
    try { PK = await API.get('/api/casino/poker'); } catch (e) { $('#csView').innerHTML = `<p class="empty-note">${esc(e.message)}</p>`; return; }
    if (!PK.game || PK.game.status !== 'owed') PRES = null;
    if (PK.game && PK.game.status === 'owed') PRES = { ...PK.game.res, mine: PK.game.p };
    renderPoker();
  }
  const botCard = (b, hidden) => hidden ? `<div class="pk-c back">${G.backHTML ? G.backHTML(B.cardOf(b.card || 1)) : ''}</div>`
    : `<div class="pk-c"><span class="pk-v">${b.v}<small>${rk(b.card)} × ${b.grade ? (b.grade === 11 ? 'AWL' : 'Note ' + b.grade) : '5'}</small></span>${b.grade ? B.slab({ id: -b.card * 100 - b.grade, card: b.card, grade: b.grade, seed: b.card * 7 + b.grade, year: 2026, status: 'done' }, 'mini') : G.draw(B.cardOf(b.card), 'mini')}</div>`;
  const myCard = (x, i) => x ? `<button type="button" class="pk-c mine" data-rm="${i}"><span class="pk-v">${val(x.card, x.grade)}<small>${rk(x.card)} × ${x.grade ? (x.grade === 11 ? 'AWL' : 'Note ' + x.grade) : '5'}</small></span>${x.g ? B.slab({ id: x.g, card: x.card, grade: x.grade, seed: (B.GC[x.g] || {}).seed || x.g, year: (B.GC[x.g] || {}).year || 2026, status: 'done' }, 'mini') : G.draw(B.cardOf(x.card), 'mini')}</button>`
    : `<button type="button" class="pk-c empty" data-add="1"><span>+</span><small>Karte legen</small></button>`;
  function renderPoker() {
    if (mode !== 'poker') return;
    const g = PK && PK.game;
    if (!g || (!PRES && g.status !== 'open' && g.status !== 'owed')) {
      $('#csView').innerHTML = `<div class="cs-line">${PK && PK.max ? `<p class="cs-sub">Heute noch <b>${PK.left} von ${PK.max}</b> Spielen</p>` : ''}<details class="cs-how"><summary>So funktioniert Poker</summary><p class="cs-sub">Wert = Seltenheitswert (◆ = 1 … ✦✦✦ = 12${NEWC() ? ', Promo = 13' : ''}) × Note. Karten ohne Grading zählen × 5. ${PK && PK.stakeLim ? 'Du wählst Münze und Einsatz – gewinnst du, bekommst du den Einsatz × Faktor zurück plus Preisgeld, bei Unentschieden den Einsatz.' : 'Jedes Spiel kostet <b>5.000 Coins Einsatz</b> – gewinnst du, bekommst du ihn zurück plus Preisgeld, bei Unentschieden zurück.'} Verlierst du, ist der Einsatz weg und eine deiner beiden Karten wird zufällig abgezogen. Auch auf Einfach gewinnt der Bot manchmal.</p><p class="cs-sub">Das Tageslimit gilt für alle Stufen zusammen und ist ab 0 Uhr wieder voll.</p></details></div>
        ${PK && PK.stakeLim ? stakeBox() : ''}<div class="pk-lv">${(PK ? PK.levels : []).map(l => `<button type="button" class="pk-lb lv${l.lvl}" data-lvl="${l.lvl}"${PK.max && PK.left < 1 ? ' disabled' : ''}><b>${esc(l.n)}</b>${l.x ? `<span>Sieg: Einsatz × ${String(l.x).replace('.', ',')}</span>` : `<span>Einsatz ${B.amount(5000)}</span>`}<span>${l.x ? '+ ' : 'Gewinn '}${B.amount(l.reward)}</span></button>`).join('')}</div>`;
      return;
    }
    const my = PSEL.reduce((a, x) => a + val(x.card, x.grade), 0), res = PRES;
    const owed = g.status === 'owed';
    $('#csView').innerHTML = `<div class="cs-head pk-h"><h2>Poker · ${esc(PK.levels.find(l => l.lvl === g.lvl).n)}</h2><span>Einsatz ${g.stake ? sAmt(g.stake.n, g.stake.c) : B.amount(5000)} · Gewinn ${g.stake ? '× ' + String((PK.levels.find(l => l.lvl === g.lvl) || {}).x || 1).replace('.', ',') + ' + ' : ''}${B.amount(g.reward)}</span></div>
      <div class="pk-side"><h4>Bot ${res ? `<b>${res.bot}</b>` : ''}</h4><div class="pk-row">${botCard(g.b1)}${res ? `<div class="pk-flip">${botCard(res.b2)}</div>` : botCard(g.b1, true)}</div></div>
      <div class="pk-vs">${res ? (res.result === 'win' ? `<b class="cs-win">Gewonnen! +${fmtN(res.reward)} Coins + ${res.stake ? sAmt(res.sBack, res.stake.c) : 'Einsatz zurück'}${res.g2pack ? ' + 1 Gen-2-Pack!' : ''}</b>` : res.result === 'draw' ? '<b>Unentschieden – Einsatz zurück</b>' : `<b class="cs-lose">Verloren</b>`) : 'VS'}</div>
      <div class="pk-side me"><h4>Du <b>${res ? res.my : my}</b></h4><div class="pk-row">${(res ? res.mine : [PSEL[0], PSEL[1]]).map((x, i) => res ? myCard(x, i).replace('<button', res.lost && res.lost.card === x.card && (res.lost.g || 0) === (x.g || 0) ? '<div data-lost="1"' : '<div').replace('</button>', '</div>') : myCard(x, i)).join('')}</div></div>
      ${owed ? `<div class="pk-owe"><p>Wähle die Karte, die du abgibst:</p><div class="pk-oweb">${res.mine.map((x, i) => `<button class="btn" type="button" data-pay="${i}">${esc(cname(x.card))}${x.grade ? ` · Note ${x.grade === 11 ? 'AWL' : x.grade}` : ''}</button>`).join('')}</div></div>`
        : res ? `<div class="pk-again"><button class="btn wide prime" type="button" id="pkSame"${PK.max && PK.left < 1 ? ' disabled' : ''}>Nochmal ${esc(PK.levels.find(l => l.lvl === g.lvl).n)}</button><button class="btn wide" type="button" id="pkAgain">Andere Stufe</button></div>`
        : `<button class="btn wide prime" type="button" id="pkGo"${PSEL.length === 2 ? '' : ' disabled'}>${PSEL.length === 2 ? 'Aufdecken' : 'Lege 2 Karten'}</button>${pkLaid(g.id) ? '' : '<button class="btn wide" type="button" id="pkQuit">Aufgeben</button>'}`}`;
    if (res && !owed && res.result === 'win') setTimeout(() => { const el = $('#csView .pk-vs'); if (el) burst(el, 'gold', 90); }, 50);
  }
  /* 20.12.2026 22:10 (Wirtschaft 2): Münze und Menge für den Einsatz wählen */
  const CURN = { b: 'Bronze', s: 'Silber', g: 'Gold', d: 'Diamant' };
  const STK = (() => { try { return JSON.parse(localStorage.getItem('pkStake')) || { c: 'b', n: 5000 }; } catch { return { c: 'b', n: 5000 }; } })();
  const stkSave = () => { try { localStorage.setItem('pkStake', JSON.stringify(STK)); } catch { /* egal */ } };
  const haveOf = c => (c === 'b' ? ((B.getCoins() || {}).inf ? Infinity : (B.getCoins() || {}).c || 0) : (B.w2()[c] || 0));
  function stakeBox() {
    const lim = PK.stakeLim[STK.c], have = haveOf(STK.c), quick = STK.c === 'b' ? [1000, 10000, 100000, 500000] : [1, 5, 10, 50];
    return `<div class="pk-stake"><div class="pk-cur">${Object.keys(CURN).map(c => `<button type="button" class="${c === STK.c ? 'on' : ''}" data-stc="${c}">${B.mcoin ? B.mcoin(c, 'sm') : ''}${CURN[c]}</button>`).join('')}</div>
      <div class="pk-amt"><input type="number" inputmode="numeric" id="pkN" min="${lim[0]}" max="${lim[1]}" value="${STK.n}"><span>${CURN[STK.c]} · du hast ${have === Infinity ? '∞' : fmtN(have)}</span></div>
      <div class="pk-q">${quick.map(q => `<button type="button" data-stn="${q}">${fmtN(q)}</button>`).join('')}<button type="button" data-stn="max">Max</button></div></div>`;
  }
  document.addEventListener('input', e => { if (e.target.id === 'pkN') { STK.n = +e.target.value || 0; stkSave(); } });
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-stc]'), q = e.target.closest('[data-stn]'); if (!c && !q) return;
    if (c) { STK.c = c.dataset.stc; const lim = PK.stakeLim[STK.c]; STK.n = Math.min(lim[1], Math.max(lim[0], STK.c === 'b' ? 5000 : 1)); }
    else { const lim = PK.stakeLim[STK.c]; STK.n = q.dataset.stn === 'max' ? Math.max(lim[0], Math.min(lim[1], haveOf(STK.c))) : +q.dataset.stn; }
    stkSave(); SFX.play('tap'); renderPoker();
  });
  /* 21.12.2026: Aufgeben nur, solange noch keine Karte gelegt wurde (gilt auch nach Neuladen) */
  const pkLaid = id => { if (PSEL.length) { try { localStorage.setItem('pkLaid', String(id)); } catch { /* egal */ } return true; } try { return localStorage.getItem('pkLaid') === String(id); } catch { return false; } };
  async function pokerStart(lvl) {
    if (PK.stakeLim) { const lim = PK.stakeLim[STK.c], n = Math.floor(+STK.n || 0); if (!(n >= lim[0] && n <= lim[1])) { G.toast(`Einsatz in ${CURN[STK.c]}: ${fmtN(lim[0])} bis ${fmtN(lim[1])}`); return; } }
    try { const r = await API.post('/api/casino/poker/start', { lvl, ...(PK.stakeLim ? { stake: { c: STK.c, n: Math.floor(+STK.n) } } : {}) }); PK.game = r.game; if (r.left != null) PK.left = r.left; if (r.coins != null) B.setCoins(r.coins); PSEL = []; PRES = null; SFX.play('whoosh'); renderPoker(); }
    catch (e) { G.toast(e.message); loadPoker(); }
  }
  async function pokerPick() {
    if (!GRADED.length) { try { const r = await API.get('/api/grading'); GRADED = (r.list || []).filter(g => g.status === 'done' && g.grade); GRADED.forEach(g => { B.GC[g.id] = g; }); } catch { /* ohne Gradings */ } }
    pickSheet({ title: 'Karte legen', sub: 'Die Zahl oben ist der Wert der Karte im Poker.', extra: GRADED, chosen: PSEL, onPick: x => { if (PSEL.length < 2) PSEL.push(x); renderPoker(); } });
  }
  async function pokerPlay() {
    const g = PK.game; $('#pkGo').disabled = true;
    let r; try { r = await API.post('/api/casino/poker/play', { game: g.id, picks: PSEL.map(x => (x.g ? { g: x.g } : { card: x.card })) }); } catch (e) { G.toast(e.message); renderPoker(); return; }
    SFX.play('flip'); PRES = r; B.setCoins(r.coins); if (B.onChip) B.onChip(r.chip);
    g.status = 'done'; if (r.safe) G.toast('Ass im Ärmel: Einsatz und Karte zurück');
    if (r.lost) { G.S.col = r.col; GRADED = []; }
    renderPoker();
    SFX.play(r.result === 'win' ? 'reveal3' : r.result === 'lose' ? 'tap' : 'reveal2');
    if (r.result === 'win' && g.lvl >= 3) FX.rain('gold', 90);
  }
  async function pokerPay(i) {
    const g = PK.game;
    try { const r = await API.post('/api/casino/poker/forfeit', { game: g.id, pick: i }); G.S.col = r.col; GRADED = []; G.toast(`${cname(r.lost.card)} abgegeben`); SFX.play('whoosh'); }
    catch (e) { G.toast(e.message); return; }
    PK.game = null; PSEL = []; PRES = null; loadPoker();
  }

  /* ---------- Klicks im Casino ---------- */
  function onClick(e) {
    const t = e.target;
    if (mode === 'wheel') {
      const wm = t.closest('[data-wm]'); if (wm && !spinning) { const p = wm.dataset.wm === '1'; if (p !== PREM) { PREM = p; WSEL = []; whArm = 0; SFX.play('tap'); if (PREM) loadPW(); else renderWheel(); } return; }
      if (t.closest('[data-add]')) { BULK = null; pickSheet({ title: 'Karten fürs Glücksrad', sub: `Bis zu ${WMAX - WSEL.length} antippen – die Zahl oben ist der Seltenheitswert.`, chosen: WSEL, multi: WMAX - WSEL.length, onMulti: xs => { WSEL.push(...xs.slice(0, WMAX - WSEL.length)); renderWheel(); } }); return; }
      if (t.closest('#whAuto')) { wfSheet(); return; } // erst Filter einstellen, dann „Auffüllen“
      if (t.closest('#whFilt')) { wfSheet(); return; }
      if (t.closest('#whClr')) { WSEL = []; BULK = null; whArm = 0; SFX.play('tap'); renderWheel(); return; }
      const rm = t.closest('[data-rm]'); if (rm && !spinning) { WSEL.splice(+rm.dataset.rm, 1); SFX.play('tap'); renderWheel(); return; }
      if (t.closest('#whGo')) spin();
    } else if (mode === 'gum') {
      if (t.closest('#gmGo') || t.closest('#gmCrank')) pull(1);
      if (t.closest('#gmGo10')) pull(10);
      const gm = t.closest('[data-gm]'); if (gm && !gumBusy) { GUMR = gm.dataset.gm === '1'; gumArm = 0; SFX.play('tap'); renderGum(); return; }
      const v = t.closest('[data-view]'); if (v) G.openViewer(+v.dataset.view);
    } else if (mode === 'poker') {
      const lv = t.closest('[data-lvl]'); if (lv) { pokerStart(+lv.dataset.lvl); return; }
      if (t.closest('#pkAgain')) { PK.game = null; PRES = null; PSEL = []; renderPoker(); return; }
      if (t.closest('#pkSame')) { const l = PK.game.lvl; PK.game = null; PRES = null; PSEL = []; pokerStart(l); return; } // 20.12.2026: gleiche Stufe direkt nochmal
      if (t.closest('#pkQuit')) { PK.game = null; PSEL = []; renderPoker(); return; }
      if (t.closest('#pkGo')) { pokerPlay(); return; }
      const pay = t.closest('[data-pay]'); if (pay) { pokerPay(+pay.dataset.pay); return; }
      if (PRES) return;
      if (t.closest('[data-add]')) { pokerPick(); return; }
      const rm = t.closest('[data-rm]'); if (rm) { PSEL.splice(+rm.dataset.rm, 1); SFX.play('tap'); renderPoker(); }
    }
  }

  /* ---------- Promo 1 und Kronen-Set im Album (eigene Reihen unter dem Set) ---------- */
  const extraRow = (title, cls, list, lab, sym) => {
    const got = list.filter(c => G.S.col[c.id] > 0).length;
    return `<div class="sec-h ${cls}"><h3>${title}</h3><span>${got} / ${list.length}</span></div><div class="alb-grid">${list.map(c => G.S.col[c.id] > 0
      ? (window.LZ_WATCH ? `<button class="slotc lz" type="button" data-id="${c.id}" data-n="${G.S.col[c.id]}"></button>` : `<button class="slotc" type="button" data-id="${c.id}">${G.draw(c, 'mini')}${G.S.col[c.id] > 1 ? `<span class="cnt">×${G.S.col[c.id]}</span>` : ''}</button>`)
      : `<div class="slotc"><div class="miss promo-miss ${cls}-miss"><span class="q">?</span><span class="mn">${lab(c)}</span><span class="mr">${sym}</span></div></div>`).join('')}</div>`;
  };
  window.ALB_AFTER = () => {
    if (!NEWC()) return;
    const grid = $('#albGrid'); if (!grid || !G.promos || !G.promos.length) return;
    let box = $('#albPromo'); if (!box) { grid.insertAdjacentHTML('afterend', '<div id="albPromo"></div>'); box = $('#albPromo'); box.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) G.openViewer(+b.dataset.id); }); }
    box.hidden = grid.hidden;
    /* 15.12.2026: Exklusiv-Karten (Promo-Pack) eigene Reihen; Reihenfolge nach Seltenheit – ultra seltene (1 von 1) immer ganz unten */
    const EX = c => !!c.excl, P = G.promos.filter(c => c.rarity === 'x4' && !EX(c)), X = G.promos.filter(c => c.rarity === 'x5'), K = G.promos.filter(c => c.rarity === 'k1' || c.rarity === 'k2'),
      U = G.promos.filter(c => c.rarity[0] === 'u').sort((a, b) => (a.id === 611) - (b.id === 611) || a.id - b.id),
      DS = { wind: 'Sturm', meer: 'Tiefsee' }, num = (l, c) => String(l.indexOf(c) + 1).padStart(2, '0');
    /* First Edition in derselben Reihenfolge wie die Sammlung (Set, Promo 1, Weihnachten, Exklusiv, Clan, Kronen, 1 von 1) – alles in einer Reihe */
    const feRank = f => { const r = f.baseRar || '', b = f.base; return b === 611 ? 9 : r[0] === 'u' ? 8 : r[0] === 'k' ? 7 : r[0] === 'c' ? 6 : f.excl ? (f.design === 'meer' ? 5 : 4) : r === 'x5' ? 3 : r === 'x4' ? 2 : 1; };
    const exRows = Object.entries(DS).map(([d, n]) => { const L = G.promos.filter(c => EX(c) && c.design === d && c.id !== 611).sort((a, b) => a.id - b.id);
      return L.length ? extraRow(`Exklusiv · ${n}`, 'excl-h', L, c => `${n.slice(0, 2).toUpperCase()}${num(L, c)}`, '✦✦✦✦') : ''; }).join('');
    box.innerHTML = extraRow('Promo 1', 'promo-h', P, c => `P${String(c.id - 200).padStart(2, '0')}`, '✦✦✦✦')
      + (X.length ? extraRow('Weihnachten', 'xmas-h', X, c => `X${String(c.id - 210).padStart(2, '0')}`, '❄') : '')
      + exRows
      + ((G.clanCards || []).some(c => (G.S.col[c.id] || 0) > 0) ? extraRow('Clan-Karten', 'clan-h', G.clanCards, c => `CL${String(c.id - 500).padStart(2, '0')}`, '⛨') : '')
      + ((window.FE_CARDS || []).some(c => (G.S.col[c.id] || 0) > 0) ? extraRow('First Edition', 'fe-h', window.FE_CARDS.filter(c => (G.S.col[c.id] || 0) > 0).sort((a, b) => feRank(a) - feRank(b) || (window.ALB_CMP && G.byId.get(a.base) && G.byId.get(b.base) ? ALB_CMP(G.byId.get(a.base), G.byId.get(b.base)) : 0) || a.base - b.base), c => `1ST·${String(c.base).padStart(3, '0')}`, '1ST') : '')
      + (K.length ? extraRow('Kronen-Set', 'crown-h', K, c => `K${String(c.id - 300).padStart(2, '0')}`, '♛') : '')
      + (U.length ? extraRow('1 von 1', 'one-h', U, c => c.id === 401 ? 'BH' : c.id === 611 ? 'TRI' : 'GRG', '1/1') : ''); // ganz unten
    if (window.LZ_WATCH) window.LZ_WATCH(box); // 17.12.2026: Karten erst zeichnen, wenn sie sichtbar werden
  };
})();
