/* 1.22 Beta – Grading: Karte einschicken (10 Min.), zufällige Note 1–10 oder „All White Label“,
   danach in einer Hülle (Slab) mit Label. Je schlechter die Note, desto abgenutzter die Karte. Nur Admin. */
(function () {
  const B = window.BETA, $ = B.$, esc = B.esc, fmtN = B.fmtN, T = window.TCG;
  const WORD = { 11: 'ALL WHITE LABEL', 10: 'GEM MINT', 9: 'MINT', 8: 'NM-MT', 7: 'NEAR MINT', 6: 'EX-MT', 5: 'EXCELLENT', 4: 'VG-EX', 3: 'VERY GOOD', 2: 'GOOD', 1: 'POOR' };
  let PR = null, LIST = [], skew = 0, view = 'album';
  const GC = B.GC = {}; // Infos zu gegradeten Karten (eigene + aus Profilen/Markt)
  const now = () => Date.now() - skew;
  /* 21.12.2026: Gen-2-Karten (20001–29999, First Edition 520001+) bekommen den Namen ihrer Gen auf die Hülle, nicht den von Gen 1 */
  const setName = id => { const b = +id > 500000 ? +id - 500000 : +id, gn = b > 20000 && b < 1e6 ? Math.floor(b / 10000) : 0;
    if (gn > 1 && window.GEN_NAMES && window.GEN_NAMES[gn]) return window.GEN_NAMES[gn]; const p = G.pack || {}; return (p.name || 'GEN 1').replace(/\s+-\s+/, ' · '); };
  const left = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const burst = (el, pal = 'gold', n = 60) => { try { const r = el.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, { n, pal, speed: 11 }); } catch { /* egal */ } };

  /* ---------- Gebrauchsspuren (deterministisch je Karte) ---------- */
  const rng = seed => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  /* Spuren als zwei fertige Bilder statt ~100 Einzelteilen (spart viel Akku/Leistung): Ebene 1 dunkelt ab (multiply), Ebene 2 liegt normal drüber */
  const WEAR = new Map();
  const svgUrl = (inner, defs = '') => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 63 88" preserveAspectRatio="none">${defs}${inner}</svg>`)}")`;
  function wear(grade, seed) {
    if (grade >= 10) return '';
    const key = grade + ':' + seed; if (WEAR.has(key)) return WEAR.get(key);
    const R = rng(seed), s = (10 - grade) / 9, W = 63, H = 88, f = n => n.toFixed(2);
    let m = '', o = '';
    // Verfärbung / ausgeblichen
    m += `<rect width="${W}" height="${H}" fill="#c9a24e" opacity="${f(s * .26)}"/>`;
    o += `<rect width="${W}" height="${H}" fill="#fff" opacity="${f(s * .16)}"/>`;
    // Flecken
    if (grade <= 4) for (let i = 0, n = grade <= 2 ? 3 : grade <= 3 ? 2 : 1; i < n; i++) {
      const x = 8 + R() * 47, y = 10 + R() * 68, r = 5 + R() * 10;
      m += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#st)" opacity="${f(.5 + s * .4)}"/>`;
    }
    // Kratzer
    for (let i = 0, n = Math.round(1 + s * 14); i < n; i++) {
      const x = R() * W, y = R() * H, a = R() * Math.PI, l = 4 + R() * (8 + s * 22);
      o += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x + Math.cos(a) * l)}" y2="${f(y + Math.sin(a) * l)}" stroke="#fff" stroke-width="${f(.12 + R() * .2)}" opacity="${f(.18 + R() * .35)}" stroke-linecap="round"/>`;
    }
    // Knicke
    if (grade <= 4) for (let i = 0, n = grade <= 2 ? 3 : grade <= 3 ? 2 : 1; i < n; i++) {
      const horiz = R() < .5, p = (horiz ? H : W) * (.25 + R() * .5), d = (R() - .5) * 18;
      const [x1, y1, x2, y2] = horiz ? [-2, p, W + 2, p + d] : [p, -2, p + d, H + 2];
      o += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="#000" stroke-width=".7" opacity=".38"/>`
        + `<line x1="${f(x1 + .5)}" y1="${f(y1 + .5)}" x2="${f(x2 + .5)}" y2="${f(y2 + .5)}" stroke="#fff" stroke-width=".45" opacity=".45"/>`;
    }
    // weiße Kanten (abgestoßen)
    for (let i = 0, n = Math.round(2 + s * 34); i < n; i++) {
      const e = Math.floor(R() * 4), l = 1 + R() * (2 + s * 6), w = .5 + R() * (.6 + s), p = R();
      const [x1, y1, x2, y2] = e === 0 ? [p * W, .3, p * W + l, .3] : e === 1 ? [p * W, H - .3, p * W + l, H - .3] : e === 2 ? [.3, p * H, .3, p * H + l] : [W - .3, p * H, W - .3, p * H + l];
      o += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="#f4f1e8" stroke-width="${f(w)}" opacity="${f(.55 + R() * .4)}" stroke-linecap="round"/>`;
    }
    // Ecken rund gestoßen
    if (s > .3) [[0, 0], [W, 0], [0, H], [W, H]].forEach(([x, y]) => { if (R() < .4 + s * .6) o += `<circle cx="${x}" cy="${y}" r="${f(1.2 + s * 3.2)}" fill="#efe9dc" opacity="${f(.6 + s * .3)}"/>`; });
    // Schmutz
    if (grade <= 3) for (let i = 0; i < 60 * s; i++) m += `<circle cx="${f(R() * W)}" cy="${f(R() * H)}" r="${f(.15 + R() * .4)}" fill="#3b2a12" opacity="${f(.2 + R() * .4)}"/>`;
    // abgerissene Ecke
    if (grade === 1) { const c = Math.floor(R() * 4), sx = c % 2 ? W : 0, sy = c > 1 ? H : 0, dx = c % 2 ? -1 : 1, dy = c > 1 ? -1 : 1, a = 7 + R() * 5;
      o += `<path d="M${sx} ${sy}h${dx * a}l${-dx * a * .35} ${dy * a * .3}l${-dx * a * .25} ${dy * a * .4}l${-dx * a * .4} ${dy * a * .3}z" fill="#0c0b18"/>`
        + `<path d="M${sx + dx * a} ${sy}l${-dx * a * .35} ${dy * a * .3}l${-dx * a * .25} ${dy * a * .4}l${-dx * a * .4} ${dy * a * .3}" stroke="#f4f1e8" stroke-width=".6" fill="none"/>`; }
    const defs = '<defs><radialGradient id="st"><stop offset="0" stop-color="#8a5a1a" stop-opacity=".55"/><stop offset=".7" stop-color="#a07030" stop-opacity=".25"/><stop offset="1" stop-color="#a07030" stop-opacity="0"/></radialGradient></defs>';
    const html = `<i class="w-m" style='background-image:${svgUrl(m, defs)}'></i><i class="w-n" style='background-image:${svgUrl(o)}'></i>`;
    WEAR.set(key, html); return html;
  }

  /* ---------- Hülle (Slab) ---------- */
  function slab(g, size = '') {
    GC[g.id] = g;
    const c = B.cardOf(g.card), awl = g.grade === 11, gr = awl ? 10 : g.grade;
    if (!g.grade) return `<div class="slab ${size} pending" data-g="${g.id}"><div class="sl-rot"><div class="sl-case"></div>
      <div class="sl-label"><div class="sl-l1"><span class="sl-set">${esc(setName(g.card))}</span><span class="sl-name">${esc(G.cname(c))}</span><span class="sl-rar">${B.sym(c.fe ? c.baseRar : c.rarity)} · #${c.gen ? `G${c.gen}-${T.pad(c.no)}` : T.pad(c.base || c.id)} · ${g.year}</span></div>
      <div class="sl-grade"><b>?</b><small>IM GRADING</small></div></div><div class="sl-well"><div class="sl-card">${G.draw(c, 'mini')}</div><div class="sl-wait"><i></i></div></div></div></div>`;
    return `<div class="slab ${size} ${awl ? 'awl' : ''} gr-${gr}" data-g="${g.id}"><div class="sl-rot">
      ${awl ? '<div class="sl-aura"></div>' : ''}<div class="sl-case"></div>
      <div class="sl-label"><div class="sl-l1"><span class="sl-set">${esc(setName(g.card))}</span><span class="sl-name">${esc(G.cname(c))}</span><span class="sl-rar">${B.sym(c.fe ? c.baseRar : c.rarity)} · #${c.gen ? `G${c.gen}-${T.pad(c.no)}` : T.pad(c.base || c.id)} · ${g.year}</span></div>
        <div class="sl-grade"><b>${gr}</b><small>${WORD[g.grade]}</small></div></div>
      <div class="sl-well"><div class="sl-card">${G.draw(c, size === 'mini' ? 'mini' : '')}${gr < 10 ? `<div class="sl-wear">${wear(gr, g.seed)}</div>` : ''}</div></div>
      <div class="sl-glare"></div>${awl ? '<div class="sl-prism"></div><div class="sl-stars">' + '<i></i>'.repeat(10) + '</div>' : ''}
    </div></div>`;
  }
  B.slab = slab;
  B.gradeCost = id => { if (!PR || !PR.prices) return 0; const c = B.cardOf(+id), rr = c.fe ? c.baseRar : c.rarity; return PR.prices[rr] || 10000; }; // 20.12.2026: für den Richtwert gegradeter Karten
  /* 20.12.2026: Preise ab 1 Mio kosten Silber (Server liefert PR.silver, nur Tester) */
  const sOf = r => ((PR && PR.silver) || {})[r] || 0;
  const svUnit = unit => (PR && PR.silver && Object.keys(PR.silver).length && unit >= 1e6 ? Math.round(unit / 1e6) : 0);
  const hasS = n => !n || (B.getCoins() && B.getCoins().inf) || (B.w2 && B.w2().s >= n);
  const amtS = n => B.cm(n, 's');
  B.gOwned = id => { const g = LIST.find(x => 'g' + x.id === id); return !!(g && g.status === 'done'); };
  B.vitSlab = id => { const g = GC[+String(id).slice(1)]; return g ? slab(g, 'mini') : '<span class="sl-miss">…</span>'; };

  /* Infos aus Profil- und Markt-Antworten merken */
  const og = API.get;
  API.get = async p => {
    const r = await og(p);
    try {
      if (/^\/api\/user\/[^/]+$/.test(p) && r.graded) Object.values(r.graded).forEach(g => { GC[g.id] = g; });
      if (p.startsWith('/api/market')) [...(r.list || []), ...(r.listings || []), ...(r.offers || []), ...(r.bought || [])].forEach(l => { if (l.g) GC[l.g.id] = l.g; });
    } catch { /* egal */ }
    return r;
  };

  /* ---------- Daten ---------- */
  async function load() {
    try { const r = await API.get('/api/grading'); PR = r; LIST = r.list; skew = Date.now() - r.now; LIST.forEach(g => { GC[g.id] = g; }); }
    catch { return; }
    renderGr(); badge(); maybeReveal();
    if (!$('#v-profile').hidden) G.renderProfile && G.renderProfile();
  }
  B.loadGrading = load;
  function badge() { const n = LIST.filter(g => g.status === 'done' && !g.seen).length; const el = $('#albSeg [data-av="graded"] .cnt'); if (el) { el.hidden = !n; el.textContent = n; } }
  let lastLoad = 0;
  setInterval(() => {
    const pend = LIST.filter(g => g.status === 'grading');
    if (!pend.length) return;
    if (pend.some(g => g.ready <= now())) { if (Date.now() - lastLoad > 6000) { lastLoad = Date.now(); load(); } } // 21.12.2026: höchstens alle 6 s (Uhr-Abweichung → sonst jede Sekunde)
    else document.querySelectorAll('[data-ready]').forEach(el => { const r = +el.dataset.ready; el.textContent = left(r - now()); const p = el.closest('.gr-pend'), bar = p && p.querySelector('.gr-bar i'); if (bar) bar.style.width = Math.max(2, 100 - (r - now()) / (PR.minutes * 600)) + '%'; });
  }, 1000);

  /* ---------- Album: Umschalter Album | Gradings ---------- */
  const av = $('#v-album');
  av.insertAdjacentHTML('afterbegin', `<div class="seg" id="albSeg"><button type="button" data-av="album" aria-selected="true">Album</button><button type="button" data-av="graded" aria-selected="false">Gradings<i class="cnt" hidden></i></button></div>`);
  av.insertAdjacentHTML('beforeend', '<div id="grView" hidden></div>');

  /* ---------- Sortieren: Nummer / seltenste zuerst / häufigste zuerst (Album + Gradings) ---------- */
  const RANK = ['p1', 'p2', 'p3', 'p4', 's1', 'x1', 's2', 's3', 'x2', 's4', 's5', 'x3', 'x5', 'x4', 'k1', 'k2', 'u1', 'u2', 'fe']; // je seltener, desto weiter hinten – Spezialkarten (Weihnachten, Promo, Krone, 1 von 1) ganz oben bei „Seltenste zuerst“
  const rk = c => { const i = RANK.indexOf(c && c.rarity); return i < 0 ? 0 : i; };
  const num = c => (c && (c.base || c.id)) || 0;
  let sortMode = 'nr'; try { sortMode = localStorage.getItem('tcg.sort') || 'nr'; } catch { /* egal */ }
  const cmp = (a, b) => sortMode === 'grade' ? num(a) - num(b) : sortMode === 'rare' ? rk(b) - rk(a) || num(a) - num(b) : sortMode === 'common' ? rk(a) - rk(b) || num(a) - num(b) : sortMode === 'cnt' ? (G.S.col[b.id] || 0) - (G.S.col[a.id] || 0) || num(a) - num(b) : sortMode === 'val' && window.WERT ? WERT.val(b.id) - WERT.val(a.id) || num(a) - num(b) : sortMode === 'name' ? String(G.cname(a)).localeCompare(String(G.cname(b)), 'de') : num(a) - num(b);
  /* Suche + Zusatzfilter (Test 12.12.2026), gilt für Album und Gradings */
  let Q = '', XF = ''; const LKA = !!window.LOOK;
  window.ALB_SIG = () => `${LIST.length}|${LIST.filter(g => g.status === 'done').length}|${sortMode}|${Q}|${XF}|${view}`; // Album-Cache: neu aufbauen, wenn sich Gradings/Sortierung/Suche ändern
  const SPEC = c => rk(c) >= 12;
  /* 23.12.2026 (neues Aussehen): weitere Filter */
  const own = c => (G.S.col[c.id] || 0) > 0, XFN = { one: c => (G.S.col[c.id] || 0) === 1, promo: c => c.rarity === 'x4' && !c.design, xmas: c => c.rarity === 'x5', design: c => !!c.design && c.rarity !== 'u2', crown: c => c.rarity[0] === 'k', lim: c => c.rarity[0] === 'u' || c.lim > 0, fe: c => c.rarity === 'fe', clan: c => c.rarity[0] === 'c', gr: c => own(c) && LIST.some(g => g.card === c.id) };
  const hit = c => (!Q || String(G.cname(c) || '').toLowerCase().includes(Q) || String(num(c)) === Q) && (XF !== 'spec' || SPEC(c)) && (XF !== 'dup' || (G.S.col[c.id] || 0) > 1) && (!XFN[XF] || XFN[XF](c));
  window.ALB_HIT = c => hit(c); window.ALB_ON = () => !!(Q || XF); window.ALB_XF = () => (Q ? '' : XF);
  window.ALB_CMP = (a, b) => (sortMode === 'nr' || sortMode === 'grade' ? num(a) - num(b) : cmp(a, b)); // 15.12.2026: gleiche Reihenfolge für die First-Edition-Reihe
  window.ALB_SORT = list => { list = Q || XF ? list.filter(hit) : list; return sortMode === 'nr' || sortMode === 'grade' ? list : [...list].sort(cmp); };
  const sortBar = () => { const el = $('#albSort'); if (!el) return; const gb = el.querySelector('[data-s="grade"]'); gb.hidden = view !== 'graded';
    const eff = view !== 'graded' && sortMode === 'grade' ? 'nr' : sortMode; el.querySelectorAll('[data-s]').forEach(x => x.setAttribute('aria-pressed', x.dataset.s === eff)); };
  $('#albSeg').insertAdjacentHTML('afterend', `<div class="sortrow" id="albSort"><span>Sortieren</span>${[['grade', 'Beste Note'], ['nr', 'Nummer'], ['rare', 'Seltenste zuerst'], ['common', 'Häufigste zuerst'], ...(LKA ? [['cnt', 'Meiste Exemplare'], ['val', 'Wertvollste'], ['name', 'Name A–Z']] : [])].map(([k, t]) => `<button class="chip" type="button" data-s="${k}" aria-pressed="${k === sortMode}">${t}</button>`).join('')}</div>`);
  $('#albSort').insertAdjacentHTML('afterend', `<div class="albq" id="albQ"><div class="albq-r"><input class="inp" id="albQi" type="search" placeholder="Name oder Nummer" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn" type="button" id="albFlt" aria-expanded="false">Filter</button></div>
    <div class="sortrow"><button class="chip" type="button" data-xf="dup" aria-pressed="false">Doppelte</button><button class="chip" type="button" data-xf="spec" aria-pressed="false">Spezialkarten</button>${LKA ? [['one', 'Nur 1×'], ['gr', 'Gegradet'], ['promo', 'Promo'], ['xmas', 'Weihnachten'], ['design', 'Design'], ['crown', 'Krone'], ['lim', '1 von X'], ['fe', 'First Edition'], ['clan', 'Clan']].map(([k, n]) => `<button class="chip" type="button" data-xf="${k}" aria-pressed="false">${n}</button>`).join('') : ''}</div></div>`);
  let qT = 0;
  $('#albQi').addEventListener('input', e => { clearTimeout(qT); qT = setTimeout(() => { Q = e.target.value.trim().toLowerCase(); G.renderAlbum(); if (view === 'graded') renderGr(); }, 180); });
  $('#v-album').addEventListener('click', e => { const b = e.target.closest('[data-xf]'); if (!b) return; XF = XF === b.dataset.xf ? '' : b.dataset.xf; $('#v-album').querySelectorAll('[data-xf]').forEach(x => x.setAttribute('aria-pressed', x.dataset.xf === XF)); SFX.play('tap'); G.renderAlbum(); if (view === 'graded') renderGr(); });
  $('#albFlt').addEventListener('click', e => { const on = $('#v-album').classList.toggle('flt'); e.currentTarget.setAttribute('aria-expanded', on); SFX.play('tap'); }); // 22.12.2026: Sortierung/Gen/Doppelte auf Knopfdruck – Karten beginnen weiter oben
  $('#albSort').addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (!b || b.dataset.s === sortMode) return;
    sortMode = b.dataset.s; try { localStorage.setItem('tcg.sort', sortMode); } catch { /* egal */ }
    SFX.play('tap'); sortBar();
    G.renderAlbum(); renderGr();
  });
  sortBar();
  $('#albSeg').addEventListener('click', e => { const b = e.target.closest('[data-av]'); if (!b) return; view = b.dataset.av; SFX.play('tap'); applyView(); if (view === 'graded') load(); });
  function applyView() {
    $('#albSeg').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.av === view));
    ['.alb-head', '#albLad', '#albChips', '#albGrid', '#albPromo', '#albGenF', '#albGens'].forEach(s => { const el = av.querySelector(s); if (el) el.hidden = view !== 'album'; });
    $('#grView').hidden = view !== 'graded'; if (view === 'album' && window.ALB_AFTER) window.ALB_AFTER(); // Gen-Filter wieder anwenden
    sortBar();
    if (view === 'graded') renderGr(); else clearGr();
  }
  /* Leistung: Kacheln erst zeichnen, wenn sie in die Nähe des Bildschirms kommen; Ansicht beim Verlassen leeren */
  const TILE = new Map();
  const tileIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; const b = e.target; tileIO.unobserve(b);
    const h = TILE.get(+b.dataset.gcard); if (h != null) { b.innerHTML = h; b.classList.remove('lazy'); }
  }), { rootMargin: '600px 0px' }) : null;
  function clearGr() { const el = $('#grView'); if (el && el.innerHTML) { if (tileIO) tileIO.disconnect(); el.innerHTML = ''; TILE.clear(); } }
  function batches(pend) {
    const out = [];
    [...pend].sort((x, y) => x.ready - y.ready || x.id - y.id).forEach(g => { const l = out[out.length - 1]; if (l && Math.abs(g.ready - l.ready) <= 2000) l.list.push(g); else out.push({ ready: g.ready, list: [g] }); });
    return out;
  }
  function renderGr() {
    const el = $('#grView'); if (!el || el.hidden || $('#v-album').hidden) { clearGr(); return; }
    if (tileIO) tileIO.disconnect(); TILE.clear();
    const pend = LIST.filter(g => g.status === 'grading'), done = LIST.filter(g => g.status !== 'grading');
    el.innerHTML = `<div class="gr-head"><h2>Gradings</h2><p>Album → Karte → „Graden“ · ${PR ? PR.minutes : 3} Min.</p>${PR ? `<button class="btn wide gr-mass" type="button" id="grMass">Massen-Grading <small>−10 %</small></button>` : ''}</div>
      ${pend.length ? `<div class="sec-h"><h3>Im Grading</h3><span>${fmtN(pend.length)} Karte${pend.length === 1 ? '' : 'n'}</span></div>` + batches(pend).map(b => {
        const c0 = B.cardOf(b.list[0].card), n = b.list.length, mins = PR ? PR.minutes : 3;
        const rars = n > 1 ? Object.entries(b.list.reduce((a, g) => { const r = (B.cardOf(g.card) || {}).rarity; if (r) a[r] = (a[r] || 0) + 1; return a; }, {})).sort((x, y) => RANK.indexOf(y[0]) - RANK.indexOf(x[0])).slice(0, 4).map(([r, k]) => `${B.sym(r)} ${k}`).join(' · ') : '';
        return `<div class="gr-pend${n > 1 ? ' gr-batch' : ''}"><span class="gr-pc">${b.list.slice(0, n > 1 ? 3 : 1).map((g, k) => `<span class="gr-pk" style="--k:${k}">${G.draw(B.cardOf(g.card), 'mini')}</span>`).join('')}</span>
        <div><b>${n > 1 ? `${fmtN(n)} Karten` : esc(G.cname(c0))}</b><small>${n > 1 ? rars : 'wird gerade geprüft …'}</small><span class="gr-bar"><i style="width:${Math.max(2, 100 - (b.ready - now()) / (mins * 600))}%"></i></span></div>
        <span class="gr-left" data-ready="${b.ready}">${left(b.ready - now())}</span></div>`;
      }).join('') : ''}
      <div class="sec-h"><h3>Sammlung</h3><span>${groups(done).length} Karten · ${done.length} Hüllen</span></div>${B.genChips ? B.genChips(B.genF(), 'data-grgf') : ''}
      ${done.length ? `<div class="gr-grid">${groups(done).map(({ best, list }) => { TILE.set(best.card, `${slab(best, 'mini')}${list.some(g => !g.seen) ? '<span class="gr-tag new">NEU</span>' : best.status === 'listed' ? '<span class="gr-tag">auf dem Markt</span>' : ''}${list.length > 1 ? `<span class="gr-cnt">×${list.length}</span>` : ''}`);
        return `<button class="gr-item lazy" type="button" data-gcard="${best.card}"></button>`; }).join('')}</div>`
        : '<p class="empty-note">Noch keine gegradeten Karten.</p>'}`;
    el.querySelectorAll('.gr-item.lazy').forEach(b => { if (tileIO) tileIO.observe(b); else { b.innerHTML = TILE.get(+b.dataset.gcard) || ''; b.classList.remove('lazy'); } });
  }
  $('#grView').addEventListener('click', e => {
    const gf = e.target.closest('[data-grgf]'); if (gf) { SFX.play('tap'); B.setGenF(gf.dataset.grgf); renderGr(); return; }
    if (e.target.closest('#grMass')) { SFX.play('tap'); massSheet(); return; }
    const gc = e.target.closest('[data-gcard]'); if (gc) { SFX.play('tap'); openGroup(+gc.dataset.gcard); return; }
    const b = e.target.closest('[data-slab]'); if (b) openSlab('g' + b.dataset.slab);
  });
  /* gegradete Karten je Karte zusammenfassen – Reihenfolge wie im Album, die beste Note vorne */
  const byGrade = (a, b) => b.grade - a.grade || (a.status === 'done' ? 0 : 1) - (b.status === 'done' ? 0 : 1) || b.id - a.id;
  function groups(done) {
    const m = new Map();
    done.forEach(g => { if (!m.has(g.card)) m.set(g.card, []); m.get(g.card).push(g); });
    return [...m].map(([card, list]) => { list.sort(byGrade); return { card, list, best: list[0], c: B.cardOf(card) }; })
      .filter(x => !B.genF || B.genF() === 'all' || String(B.genOfId(x.card)) === B.genF()) // 19.12.2026: nach Gen filtern
      .filter(x => (!Q && !XF) || ((!Q || String(G.cname(x.c) || '').toLowerCase().includes(Q) || String(num(x.c)) === Q) && (XF !== 'spec' || SPEC(x.c)) && (XF !== 'dup' || x.list.length > 1)))
      .sort((a, b) => (sortMode === 'grade' ? b.best.grade - a.best.grade || b.list.length - a.list.length : 0) || cmp(a.c, b.c) || a.card - b.card);
  }
  /* Karte antippen: beste Hülle groß, Note auswählen, alle anderen Hüllen dieser Karte sehen */
  function openGroup(card, selId) {
    const list = LIST.filter(g => g.card === card && g.status !== 'grading').sort(byGrade); if (!list.length) return;
    let sel = list.find(g => g.id === selId) || list[0];
    const sh = B.sheet('slabSheet'), c = B.cardOf(card);
    const grades = [...new Set(list.map(g => g.grade))];
    const gl = gr => gr === 11 ? 'AWL' : gr;
    function render() {
      sh.body.innerHTML = `<div class="sl-stage">${slab(sel, 'big')}</div>
        <h3 class="sl-title">${esc(G.cname(c))}</h3><p class="sl-sub">${sel.grade === 11 ? '<b class="awl-t">ALL WHITE LABEL</b> · perfekte 10' : `Note ${sel.grade} · ${WORD[sel.grade]}`} · gezogen ${sel.year}</p>
        ${list.length > 1 ? `<div class="gr-pick"><span class="gr-pl">Note</span>${grades.map(gr => { const n = list.filter(g => g.grade === gr).length; return `<button type="button" class="gr-gch${gr === 11 ? ' awl' : ''}" data-grade="${gr}" aria-pressed="${sel.grade === gr}"><b>${gl(gr)}</b><small>×${n}</small></button>`; }).join('')}</div>
          ` : ''}
        ${sel.status === 'done' ? `<div class="sl-acts"><button class="btn" type="button" id="slVit">In die Vitrine</button><button class="btn prime" type="button" id="slSell">Auf den Markt</button></div>` : sel.status === 'listed' ? '<p class="hint-s">Diese Hülle steht gerade auf dem Markt.</p>' : ''}`;
      const el = sh.body.querySelector('.sl-stage .slab'); T.tilt(el, { idle: true, strength: .7 });
      if ($('#slVit')) $('#slVit').onclick = () => vitSlot(sel);
      if ($('#slSell')) $('#slSell').onclick = () => sellForm(sel);
      const cur = sh.body.querySelector('.gr-si[aria-pressed="true"]'); if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
    sh.body.onclick = e => {
      const gb = e.target.closest('[data-grade]'), pk = e.target.closest('[data-pick]');
      if (gb) { const gr = +gb.dataset.grade; if (sel.grade !== gr) { sel = list.find(g => g.grade === gr); SFX.play('tap'); render(); } }
      else if (pk) { const g = list.find(x => x.id === +pk.dataset.pick); if (g && g !== sel) { sel = g; SFX.play('tap'); render(); } }
    };
    sh.hidden = false; render();
  }

  /* ---------- Massen-Grading (seit 10.12.2026 für alle): alle Doppelten / alle Karten / eine Seltenheit, 10 % Rabatt ---------- */
  const MASS_OFF = 0.9;
  function massSheet() {
    const sh = B.sheet('grMassSheet', '');
    let mode = 'dupes', rar = null, dupes = false, arm = 0;
    const RARS = Object.keys(PR.prices);
    const own = () => Object.entries(G.S.col).map(([id, n]) => ({ c: B.cardOf(+id), n })).filter(x => x.c && x.n > 0 && !x.c.fe); // First Edition nur einzeln
    const rarCnt = r => own().filter(x => x.c.rarity === r).reduce((a, x) => a + x.n, 0);
    function calc() {
      let n = 0, full = 0, price = 0, silver = 0, gone = 0;
      own().forEach(({ c, n: have }) => {
        if (mode === 'rar' && c.rarity !== rar) return;
        const k = mode === 'dupes' || (mode === 'rar' && dupes) ? have - 1 : have; if (k <= 0) return;
        const p = PR.prices[c.rarity] || 10000, unit = Math.round(p * MASS_OFF), sv = svUnit(unit);
        n += k; full += k * p; if (sv) silver += k * sv; else price += k * unit; if (k === have) gone++;
      });
      return { n, full, price, silver, gone };
    }
    function render() {
      if (mode === 'rar' && !rar) rar = RARS.find(r => rarCnt(r) > 0) || null;
      const x = calc(), armed = Date.now() - arm < 4000;
      sh.body.innerHTML = `<h3>Massen-Grading</h3>
        <p class="gr-mp">Viele Karten auf einmal einschicken – <b>10 % günstiger</b> als einzeln.</p>
        <div class="seg gr-mseg">${[['dupes', 'Alle Doppelten'], ['rar', 'Seltenheit'], ['all', 'Alle Karten']].map(([m, t]) => `<button type="button" data-m="${m}" aria-selected="${mode === m}">${t}</button>`).join('')}</div>
        ${mode === 'rar' ? `<div class="gr-rars">${RARS.filter(r => rarCnt(r) > 0).map(r => `<button type="button" data-r="${r}" aria-pressed="${r === rar}"><span>${B.sym(r)}</span><small>${rarCnt(r)}×</small></button>`).join('') || '<p class="empty-note">Keine Karten.</p>'}</div>
          <label class="row gr-dup"><span>Nur Doppelte<small>Von jeder Karte bleibt eine im Album</small></span><input type="checkbox" class="tgl" id="grDup"${dupes ? ' checked' : ''}></label>` : ''}
        <div class="gr-mtot"><div><b>${fmtN(x.n)}</b><small>Karte${x.n === 1 ? '' : 'n'}</small></div>
          <div class="gr-mprice">${x.full && !x.silver ? `<s>${fmtN(x.full)}</s>` : ''}<span>${x.price || !x.silver ? B.amount(x.price) : ''}${x.silver ? `${x.price ? ' + ' : ''}${amtS(x.silver)}` : ''}</span></div></div>
        ${x.gone ? `<div class="mk-warn"><b>${x.gone} Karte${x.gone === 1 ? '' : 'n'} fehlen danach im Album</b> – davon hast du nur die, die eingeschickt werden.</div>` : ''}
        ${x.n > 500 ? '<div class="mk-warn">Höchstens 500 Karten auf einmal.</div>' : ''}
        <p class="gr-mnote">Alle sind ${PR.minutes} Minuten weg und kommen dann einzeln benotet in Hüllen zurück.</p>
        <p class="err" id="grMErr"></p>
        <button class="btn wide prime${armed ? ' armed' : ''}" type="button" id="grMGo"${!x.n || x.n > 500 ? ' disabled' : ''}>${armed ? `Sicher? ${fmtN(x.n)} Karten für ${fmtN(x.price)} einschicken` : x.n ? `${fmtN(x.n)} Karte${x.n === 1 ? '' : 'n'} einschicken` : 'Keine passenden Karten'}</button>`;
    }
    sh.body.onclick = async e => {
      const m = e.target.closest('[data-m]'), r = e.target.closest('[data-r]');
      if (m) { mode = m.dataset.m; arm = 0; SFX.play('tap'); render(); return; }
      if (r) { rar = r.dataset.r; arm = 0; SFX.play('tap'); render(); return; }
      if (!e.target.closest('#grMGo')) return;
      const x = calc();
      if (!x.n) return;
      if (!B.canPay(x.price)) { $('#grMErr').textContent = 'Nicht genug Freakcoins'; return; }
      if (!hasS(x.silver)) { $('#grMErr').textContent = 'Nicht genug Silber'; return; }
      if (Date.now() - arm > 4000) { arm = Date.now(); SFX.play('tap'); render(); return; }
      arm = 0;
      const res = await B.act($('#grMGo'), () => API.post('/api/grading/mass', { mode, rar, dupes, expect: x.price }));
      if (res) {
        G.S.col = res.col; B.setCoins(res.coins); LIST = res.list; skew = Date.now() - res.now; LIST.forEach(g => { GC[g.id] = g; });
        sh.hidden = true; G.toast(`${fmtN(res.n)} Karten eingeschickt – fertig in ${PR.minutes} Minuten`); SFX.play('whoosh');
        G.renderAlbum && G.renderAlbum(); renderGr(); badge();
      }
    };
    sh.body.onchange = e => { if (e.target.id === 'grDup') { dupes = e.target.checked; arm = 0; render(); } };
    render(); sh.hidden = false;
  }
  const origView = G.onView;
  G.onView = v => { origView && origView(v); };
  document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return; if (b.dataset.v === 'album' && view === 'graded') load(); else if (b.dataset.v !== 'album') setTimeout(clearGr, 0); });

  /* ---------- Hülle groß ansehen ---------- */
  function openSlab(gid) {
    const g = GC[+String(gid).slice(1)]; if (!g) return;
    const mine = LIST.find(x => x.id === g.id);
    const sh = B.sheet('slabSheet'); sh.body.onclick = null;
    const c = B.cardOf(g.card);
    sh.body.innerHTML = `<div class="sl-stage">${slab(g, 'big')}</div>
      <h3 class="sl-title">${esc(G.cname(c))}</h3><p class="sl-sub">${g.grade === 11 ? '<b class="awl-t">ALL WHITE LABEL</b> · perfekte 10' : `Note ${g.grade} · ${WORD[g.grade]}`} · gezogen ${g.year}</p>
      ${mine && mine.status === 'done' ? `<div class="sl-acts"><button class="btn" type="button" id="slVit">In die Vitrine</button><button class="btn prime" type="button" id="slSell">Auf den Markt</button></div>` : mine && mine.status === 'listed' ? '<p class="hint-s">Steht gerade auf dem Markt.</p>' : ''}`;
    sh.hidden = false;
    const el = sh.body.querySelector('.slab'); T.tilt(el, { idle: true, strength: .7 });
    if (mine) { if ($('#slVit')) $('#slVit').onclick = () => vitSlot(g); if ($('#slSell')) $('#slSell').onclick = () => sellForm(g); }
  }
  B.openSlab = openSlab;
  B.gradedDone = () => LIST.filter(g => g.status === 'done'); // für den Markt (Test 12.12.2026)
  B.sellSlab = id => { const g = LIST.find(x => x.id === id); if (g) sellForm(g); };
  // Vitrine im eigenen Profil: gegradeten Platz antippen → Hülle ansehen
  $('#profBody').addEventListener('click', e => { const v = e.target.closest('.vs.vs-g'); if (v) { e.stopPropagation(); openSlab(v.dataset.id); } }, true);
  function vitSlot(g) {
    const sh = B.sheet('slabVitSheet', '');
    const sc = [...(G.S.showcase || [])]; while (sc.length < 9) sc.push(null);
    sh.body.innerHTML = `<h3>Platz in der Vitrine</h3><p class="hint-s">Wähle einen Platz. Was dort liegt, wird ersetzt.</p>
      <div class="gr-vit">${sc.slice(0, 9).map((id, i) => `<button class="btn" type="button" data-slot="${i}">${i + 1}${id ? ' · belegt' : ''}</button>`).join('')}</div>`;
    sh.hidden = false;
    sh.body.onclick = async e => {
      const b = e.target.closest('[data-slot]'); if (!b) return;
      const ids = sc.slice(0, 9).map(x => (x === 'g' + g.id ? null : x)); ids[+b.dataset.slot] = 'g' + g.id;
      const r = await B.act(b, () => API.post('/api/showcase', { ids }));
      if (r) { G.S.showcase = r.showcase; sh.hidden = true; $('#slabSheet').hidden = true; G.toast('In der Vitrine ausgestellt'); if (!$('#v-profile').hidden) G.renderProfile(); }
    };
  }
  function sellForm(g) {
    const sh = B.sheet('slabSellSheet', ''); let hours = 48, auc = !!(B.mkAuc && B.mkAuc() && !$('#v-market').hidden);
    sh.body.innerHTML = `<h3>Gegradete Karte verkaufen</h3><div class="sl-stage sm">${slab(g, 'mini')}</div>
      ${B.sellKind(auc)}
      ${window.WERT ? `<p class="mk-rv">Richtwert ${g.grade === 11 ? 'ALL WHITE' : 'Note ' + g.grade} <b>${B.amount(WERT.gval ? WERT.gval(g.card, g.grade) : WERT.val(g.card))}</b> · ungegradet ${B.amount(WERT.val(g.card))} · der Preis ist frei</p>` : ''}
      <label class="fldl" for="gsPrice"><span class="kf">Preis</span><span class="ka">Mindestgebot</span></label>
      <div class="mk-price"><span>${B.coin()}</span><input class="inp" id="gsPrice" type="number" inputmode="numeric" min="1" max="1000000000000000" step="1"${window.WERT && WERT.gval ? ` value="${WERT.gval(g.card, g.grade)}"` : ''}></div>
      <label class="fldl">Laufzeit</label>
      <div class="seg sm" id="gsDur"></div>
      <p class="mk-net" id="gsNet"></p>
      <div class="mk-warn ka">Das höchste Gebot gewinnt automatisch. <b>Abbrechen geht nicht.</b> Bietet keiner, kommt die Karte zurück.</div>
      <div class="mk-warn kf">Die Hülle ist bis zum Verkauf nicht in deiner Sammlung. <b>Zurückziehen geht nicht.</b> Kauft sie keiner, kommt sie nach Ablauf zurück.</div>
      <p class="err" id="gsErr"></p><button class="btn wide prime" type="button" id="gsGo"></button>`;
    sh.hidden = false;
    const setK = a => { auc = a; hours = a ? 24 : 48; B.sellKindSet(sh.body, a, $('#gsDur'), hours, $('#gsGo')); if (window.WERT && WERT.gval) $('#gsPrice').value = Math.max(1, Math.round(WERT.gval(g.card, g.grade) / (a ? 2 : 1))); $('#gsNet').innerHTML = ''; };
    setK(auc); sh.body.querySelector('.mk-sk').onclick = e => { const b = e.target.closest('[data-sk]'); if (!b) return; SFX.play('tap'); setK(!!b.dataset.sk); };
    $('#gsPrice').oninput = () => { const p = parseInt($('#gsPrice').value, 10); $('#gsNet').innerHTML = p > 0 ? `${auc ? 'Du bekommst mindestens' : 'Du bekommst'} ${B.amount(Math.floor(p * .95))} <small>(5 % Marktgebühr)</small>` : ''; };
    $('#gsDur').onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return; hours = +b.dataset.h; $('#gsDur').querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b)); };
    $('#gsGo').onclick = async () => {
      const p = parseInt($('#gsPrice').value, 10);
      if (!(p >= 1 && p <= 1e15)) { $('#gsErr').textContent = 'Bitte einen gültigen Preis eingeben'; return; }
      const r = await B.act($('#gsGo'), () => API.post('/api/market/list', { graded: g.id, price: p, hours, ...(auc ? { auction: true } : {}) }));
      if (r) { sh.hidden = true; $('#slabSheet').hidden = true; G.toast(auc ? 'Deine Auktion läuft' : 'Deine gegradete Karte ist auf dem Markt'); load(); if (!$('#v-market').hidden && B.mkGo) B.mkGo(auc); }
    };
  }

  /* ---------- Graden: Knopf in der großen Kartenansicht ---------- */
  const viewer = $('#viewer');
  new MutationObserver(() => {
    const old = $('#grBtnRow'); if (old) old.remove();
    if (viewer.hidden) return;
    const cardEl = $('#vStage .card'); if (!cardEl) return;
    const id = +cardEl.dataset.id, c = B.cardOf(id);
    if (!(G.S.col[id] > 0) || !PR) return;
    /* 15.12.2026: „Graden“ nur, wenn die Karte aus der eigenen Sammlung geöffnet wurde – nicht im Markt, Clan, bei Freunden usw. */
    const alb = $('#v-album'), other = [...document.querySelectorAll('.sheet')].some(sh => sh !== viewer && !sh.hidden);
    if (!alb || alb.hidden || other) return;
    const rr = c.fe ? c.baseRar : c.rarity, price = PR.prices[rr] || 10000, sv = sOf(rr); // First Edition: Preis der Grundkarte
    $('#vMeta').insertAdjacentHTML('afterend', `<div id="grBtnRow"><button class="btn wide gr-btn" type="button" id="grBtn">Graden · ${sv ? amtS(sv) : B.amount(price)}</button></div>`);
    $('#grBtn').onclick = () => confirmGrade(id, price);
  }).observe(viewer, { attributes: true, attributeFilter: ['hidden'] });
  function confirmGrade(id, price) {
    const c = B.cardOf(id), sh = B.sheet('grConfirm', ''), sv = sOf(c.fe ? c.baseRar : c.rarity);
    sh.body.innerHTML = `<h3>Karte graden</h3>
      <div class="mk-sum"><span class="mk-sumc">${G.draw(c, 'mini')}</span><div><b>${esc(G.cname(c))}</b><small>${B.sym(c.rarity)} · du hast ${G.S.col[id]}×</small><small>Kosten: ${sv ? amtS(sv) : B.amount(price)}</small></div></div>
      <ul class="gr-info"><li><b>${PR.minutes} Min.</b> weg</li><li>Note 1–10 · meist 5–8 · ganz selten <b class="awl-t">ALL WHITE</b></li></ul>
      ${G.S.col[id] <= 1 ? '<div class="mk-warn"><b>Das ist deine einzige Karte davon.</b> Sie fehlt danach im Album.</div>' : ''}
      <p class="err" id="grErr"></p><button class="btn wide prime" type="button" id="grGo">Für ${sv ? amtS(sv) : B.amount(price)} einschicken</button>`;
    sh.hidden = false;
    $('#grGo').onclick = async () => {
      if (sv ? !hasS(sv) : !B.canPay(price)) { $('#grErr').textContent = sv ? 'Nicht genug Silber' : 'Nicht genug Freakcoins'; return; }
      const r = await B.act($('#grGo'), () => API.post('/api/grading', { card: id }));
      if (r) {
        G.S.col = r.col; B.setCoins(r.coins); LIST = r.list || (LIST ? [...(r.add || []), ...LIST] : null); skew = Date.now() - r.now; if (LIST) LIST.forEach(g => { GC[g.id] = g; }); else load(); // 21.12.2026: Server schickt nur die neue Hülle
        sh.hidden = true; viewer.hidden = true; G.toast(`Eingeschickt – fertig in ${PR.minutes} Minuten`); SFX.play('whoosh');
        if (!$('#v-album').hidden) G.renderAlbum(); renderGr(); badge();
      }
    };
  }

  /* ---------- Ergebnis aufdecken ---------- */
  let revealing = false;
  function maybeReveal() {
    if (revealing || G.opening) return;
    const g = LIST.find(x => x.status === 'done' && !x.seen && x.grade); if (!g) return;
    const many = LIST.filter(x => x.status === 'done' && !x.seen && x.grade);
    if (many.length >= 3) { massReveal(many); return; }
    revealing = true;
    const sh = B.sheet('grReveal', 'gr-rev');
    sh.body.innerHTML = `<p class="gr-rk">Grading fertig</p><div class="gr-rstage"><div class="gr-drop">${slab(g, 'big')}</div></div>
      <p class="gr-rres" id="grRes"></p><button class="btn wide prime" type="button" id="grOk">Weiter</button>`;
    sh.hidden = false;
    const el = sh.body.querySelector('.slab'), res = $('#grRes');
    el.classList.add('hide-grade');
    setTimeout(() => {
      el.classList.remove('hide-grade'); el.classList.add('pop');
      const awl = g.grade === 11;
      res.innerHTML = awl ? '<b class="awl-t">ALL WHITE LABEL</b><br>Die perfekteste Karte, die es gibt.' : `<b>${g.grade}</b> · ${WORD[g.grade]}`;
      if (awl) { SFX.play('god'); try { FX.rain('rainbow', 160); } catch { /* egal */ } burst(el, 'white', 120); }
      else if (g.grade >= 9) { SFX.play('reveal3'); burst(el, 'gold', 90); }
      else if (g.grade >= 6) SFX.play('reveal2');
      else SFX.play('tap');
      T.tilt(el, { idle: true, strength: .6 });
    }, 1300);
    const done = () => { revealing = false; API.post('/api/grading/seen', { id: g.id }).catch(() => {}); g.seen = true; badge(); renderGr(); setTimeout(maybeReveal, 400); };
    $('#grOk').onclick = () => { sh.hidden = true; done(); };
    sh.onclose = done;
  }

  /* viele Ergebnisse auf einmal aufdecken (nach Massen-Grading) */
  function massReveal(list) {
    revealing = true;
    const sh = B.sheet('grReveal', 'gr-rev');
    const sorted = [...list].sort((a, b) => b.grade - a.grade || b.id - a.id), shown = sorted.slice(0, 120);
    const awl = sorted.filter(g => g.grade === 11).length, tens = sorted.filter(g => g.grade === 10).length, nines = sorted.filter(g => g.grade === 9).length;
    const avg = (sorted.reduce((a, g) => a + Math.min(g.grade, 10), 0) / sorted.length).toFixed(1).replace('.', ',');
    sh.body.innerHTML = `<p class="gr-rk">${sorted.length} Gradings fertig</p>
      <div class="gr-mgrid">${shown.map((g, i) => `<span class="gr-mi" style="--i:${Math.min(i, 30)}">${slab(g, 'mini')}</span>`).join('')}</div>
      ${sorted.length > shown.length ? `<p class="gr-mnote">… und ${sorted.length - shown.length} weitere unter Album → Gradings</p>` : ''}
      <p class="gr-rres">${awl ? `<b class="awl-t">${awl}× ALL WHITE LABEL</b><br>` : ''}${tens ? `<b>${tens}× 10</b> · ` : ''}${nines ? `${nines}× 9 · ` : ''}Durchschnitt ${avg}</p>
      <button class="btn wide prime" type="button" id="grOk">Weiter</button>`;
    sh.hidden = false;
    setTimeout(() => {
      const top = sh.body.querySelector('.gr-mi .slab');
      if (awl) { SFX.play('god'); try { FX.rain('rainbow', 160); } catch { /* egal */ } if (top) burst(top, 'white', 120); }
      else if (tens || nines) { SFX.play('reveal3'); if (top) burst(top, 'gold', 90); }
      else SFX.play('reveal2');
    }, 500);
    let closed = false;
    const done = () => {
      if (closed) return; closed = true; revealing = false;
      const ids = sorted.map(g => g.id); API.post('/api/grading/seen', { ids }).catch(() => {});
      sorted.forEach(g => { g.seen = true; }); badge(); renderGr(); setTimeout(maybeReveal, 400);
    };
    $('#grOk').onclick = () => { sh.hidden = true; done(); };
    sh.onclose = done;
  }

  (B.ready ||= []).push(() => { load(); });
  // 21.12.2026: zweite Abfrage alle 20 s entfernt – die Sekunden-Uhr oben lädt ohnehin, sobald eine Karte fertig ist (las je Aufruf bis zu 1.000 Zeilen)
})();
