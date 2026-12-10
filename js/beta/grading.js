/* 1.22 Beta – Grading: Karte einschicken (10 Min.), zufällige Note 1–10 oder „All White Label“,
   danach in einer Hülle (Slab) mit Label. Je schlechter die Note, desto abgenutzter die Karte. Nur Admin. */
(function () {
  const B = window.BETA, $ = B.$, esc = B.esc, fmtN = B.fmtN, T = window.TCG;
  const WORD = { 11: 'ALL WHITE LABEL', 10: 'GEM MINT', 9: 'MINT', 8: 'NM-MT', 7: 'NEAR MINT', 6: 'EX-MT', 5: 'EXCELLENT', 4: 'VG-EX', 3: 'VERY GOOD', 2: 'GOOD', 1: 'POOR' };
  let PR = null, LIST = [], skew = 0, view = 'album';
  const GC = B.GC = {}; // Infos zu gegradeten Karten (eigene + aus Profilen/Markt)
  const now = () => Date.now() - skew;
  const setName = () => { const p = G.pack || {}; return (p.name || 'GEN 1').replace(/\s+-\s+/, ' · '); };
  const left = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const burst = (el, pal = 'gold', n = 60) => { try { const r = el.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, { n, pal, speed: 11 }); } catch { /* egal */ } };

  /* ---------- Gebrauchsspuren (deterministisch je Karte) ---------- */
  const rng = seed => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  function wear(grade, seed) {
    if (grade >= 10) return '';
    const R = rng(seed), s = (10 - grade) / 9, W = 63, H = 88, f = n => n.toFixed(2), id = 'w' + seed;
    let o = '';
    // Verfärbung / ausgeblichen
    o += `<rect width="${W}" height="${H}" fill="#c9a24e" opacity="${f(s * .26)}" style="mix-blend-mode:multiply"/>`;
    o += `<rect width="${W}" height="${H}" fill="#fff" opacity="${f(s * .16)}" style="mix-blend-mode:screen"/>`;
    // Flecken
    if (grade <= 4) for (let i = 0, n = grade <= 2 ? 3 : grade <= 3 ? 2 : 1; i < n; i++) {
      const x = 8 + R() * 47, y = 10 + R() * 68, r = 5 + R() * 10;
      o += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${id}st)" opacity="${f(.5 + s * .4)}" style="mix-blend-mode:multiply"/>`;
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
    if (grade <= 3) for (let i = 0; i < 60 * s; i++) o += `<circle cx="${f(R() * W)}" cy="${f(R() * H)}" r="${f(.15 + R() * .4)}" fill="#3b2a12" opacity="${f(.2 + R() * .4)}"/>`;
    // abgerissene Ecke
    if (grade === 1) { const c = Math.floor(R() * 4), sx = c % 2 ? W : 0, sy = c > 1 ? H : 0, dx = c % 2 ? -1 : 1, dy = c > 1 ? -1 : 1, a = 7 + R() * 5;
      o += `<path d="M${sx} ${sy}h${dx * a}l${-dx * a * .35} ${dy * a * .3}l${-dx * a * .25} ${dy * a * .4}l${-dx * a * .4} ${dy * a * .3}z" fill="#0c0b18"/>`
        + `<path d="M${sx + dx * a} ${sy}l${-dx * a * .35} ${dy * a * .3}l${-dx * a * .25} ${dy * a * .4}l${-dx * a * .4} ${dy * a * .3}" stroke="#f4f1e8" stroke-width=".6" fill="none"/>`; }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><radialGradient id="${id}st"><stop offset="0" stop-color="#8a5a1a" stop-opacity=".55"/><stop offset=".7" stop-color="#a07030" stop-opacity=".25"/><stop offset="1" stop-color="#a07030" stop-opacity="0"/></radialGradient></defs>${o}</svg>`;
  }

  /* ---------- Hülle (Slab) ---------- */
  function slab(g, size = '') {
    GC[g.id] = g;
    const c = B.cardOf(g.card), awl = g.grade === 11, gr = awl ? 10 : g.grade;
    if (!g.grade) return `<div class="slab ${size} pending" data-g="${g.id}"><div class="sl-rot"><div class="sl-case"></div>
      <div class="sl-label"><div class="sl-l1"><span class="sl-set">${esc(setName())}</span><span class="sl-name">${esc(G.cname(c))}</span><span class="sl-rar">${B.sym(c.rarity)} · #${T.pad(c.base || c.id)} · ${g.year}</span></div>
      <div class="sl-grade"><b>?</b><small>IM GRADING</small></div></div><div class="sl-well"><div class="sl-card">${G.draw(c, 'mini')}</div><div class="sl-wait"><i></i></div></div></div></div>`;
    return `<div class="slab ${size} ${awl ? 'awl' : ''} gr-${gr}" data-g="${g.id}"><div class="sl-rot">
      ${awl ? '<div class="sl-aura"></div>' : ''}<div class="sl-case"></div>
      <div class="sl-label"><div class="sl-l1"><span class="sl-set">${esc(setName())}</span><span class="sl-name">${esc(G.cname(c))}</span><span class="sl-rar">${B.sym(c.rarity)} · #${T.pad(c.base || c.id)} · ${g.year}</span></div>
        <div class="sl-grade"><b>${gr}</b><small>${WORD[g.grade]}</small></div></div>
      <div class="sl-well"><div class="sl-card">${G.draw(c, size === 'mini' ? 'mini' : '')}${gr < 10 ? `<div class="sl-wear">${wear(gr, g.seed)}</div>` : ''}</div></div>
      <div class="sl-glare"></div>${awl ? '<div class="sl-prism"></div><div class="sl-stars">' + '<i></i>'.repeat(10) + '</div>' : ''}
    </div></div>`;
  }
  B.slab = slab;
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
  setInterval(() => {
    const pend = LIST.filter(g => g.status === 'grading');
    if (!pend.length) return;
    if (pend.some(g => g.ready <= now())) load();
    else document.querySelectorAll('[data-left]').forEach(el => { const g = GC[+el.dataset.left]; if (g) { el.textContent = left(g.ready - now()); const bar = el.closest('.gr-pend') && el.closest('.gr-pend').querySelector('.gr-bar i'); if (bar) bar.style.width = (100 - (g.ready - now()) / (PR.minutes * 600)) + '%'; } });
  }, 1000);

  /* ---------- Album: Umschalter Album | Gradings ---------- */
  const av = $('#v-album');
  av.insertAdjacentHTML('afterbegin', `<div class="seg" id="albSeg"><button type="button" data-av="album" aria-selected="true">Album</button><button type="button" data-av="graded" aria-selected="false">Gradings<i class="cnt" hidden></i></button></div>`);
  av.insertAdjacentHTML('beforeend', '<div id="grView" hidden></div>');
  $('#albSeg').addEventListener('click', e => { const b = e.target.closest('[data-av]'); if (!b) return; view = b.dataset.av; SFX.play('tap'); applyView(); if (view === 'graded') load(); });
  function applyView() {
    $('#albSeg').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.av === view));
    ['.alb-head', '#albLad', '#albChips', '#albGrid'].forEach(s => { const el = av.querySelector(s); if (el) el.hidden = view !== 'album'; });
    $('#grView').hidden = view !== 'graded';
    if (view === 'graded') renderGr();
  }
  function renderGr() {
    const el = $('#grView'); if (!el || el.hidden) return;
    const pend = LIST.filter(g => g.status === 'grading'), done = LIST.filter(g => g.status !== 'grading');
    el.innerHTML = `<div class="gr-head"><h2>Gradings</h2><p>Karte im Album antippen → „Graden“. Nach ${PR ? PR.minutes : 10} Minuten kommt sie mit Note in einer Hülle zurück.</p></div>
      ${pend.length ? '<div class="sec-h"><h3>Im Grading</h3></div>' + pend.map(g => `<div class="gr-pend"><span class="gr-pc">${G.draw(B.cardOf(g.card), 'mini')}</span>
        <div><b>${esc(G.cname(B.cardOf(g.card)))}</b><small>wird gerade geprüft …</small><span class="gr-bar"><i style="width:${Math.max(2, 100 - (g.ready - now()) / ((PR ? PR.minutes : 10) * 600))}%"></i></span></div>
        <span class="gr-left" data-left="${g.id}">${left(g.ready - now())}</span></div>`).join('') : ''}
      <div class="sec-h"><h3>Sammlung</h3><span>${done.length}</span></div>
      ${done.length ? `<div class="gr-grid">${done.map(g => `<button class="gr-item" type="button" data-slab="${g.id}">${slab(g, 'mini')}${g.status === 'listed' ? '<span class="gr-tag">auf dem Markt</span>' : !g.seen ? '<span class="gr-tag new">NEU</span>' : ''}</button>`).join('')}</div>`
        : '<p class="empty-note">Noch keine gegradeten Karten.</p>'}`;
  }
  $('#grView').addEventListener('click', e => { const b = e.target.closest('[data-slab]'); if (b) openSlab('g' + b.dataset.slab); });
  const origView = G.onView;
  G.onView = v => { origView && origView(v); };
  document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b && b.dataset.v === 'album' && view === 'graded') load(); });

  /* ---------- Hülle groß ansehen ---------- */
  function openSlab(gid) {
    const g = GC[+String(gid).slice(1)]; if (!g) return;
    const mine = LIST.find(x => x.id === g.id);
    const sh = B.sheet('slabSheet');
    const c = B.cardOf(g.card);
    sh.body.innerHTML = `<div class="sl-stage">${slab(g, 'big')}</div>
      <h3 class="sl-title">${esc(G.cname(c))}</h3><p class="sl-sub">${g.grade === 11 ? '<b class="awl-t">ALL WHITE LABEL</b> · perfekte 10' : `Note ${g.grade} · ${WORD[g.grade]}`} · gezogen ${g.year}</p>
      ${mine && mine.status === 'done' ? `<div class="sl-acts"><button class="btn" type="button" id="slVit">In die Vitrine</button><button class="btn prime" type="button" id="slSell">Auf den Markt</button></div>` : mine && mine.status === 'listed' ? '<p class="hint-s">Steht gerade auf dem Markt.</p>' : ''}`;
    sh.hidden = false;
    const el = sh.body.querySelector('.slab'); T.tilt(el, { idle: true, strength: .7 });
    if (mine) { if ($('#slVit')) $('#slVit').onclick = () => vitSlot(g); if ($('#slSell')) $('#slSell').onclick = () => sellForm(g); }
  }
  B.openSlab = openSlab;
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
    const sh = B.sheet('slabSellSheet', ''); let hours = 48;
    sh.body.innerHTML = `<h3>Gegradete Karte verkaufen</h3><div class="sl-stage sm">${slab(g, 'mini')}</div>
      <label class="fldl" for="gsPrice">Preis (Freakcoins)</label>
      <div class="mk-price"><span>${B.coin()}</span><input class="inp" id="gsPrice" type="number" inputmode="numeric" min="1" max="10000000" step="1"></div>
      <label class="fldl">Laufzeit</label>
      <div class="seg sm" id="gsDur">${[[12, '12 Std'], [24, '1 Tag'], [48, '2 Tage'], [72, '3 Tage'], [168, '7 Tage']].map(([h, t]) => `<button type="button" data-h="${h}" aria-selected="${h === hours}">${t}</button>`).join('')}</div>
      <p class="mk-net" id="gsNet"></p>
      <div class="mk-warn">Die Hülle ist bis zum Verkauf nicht in deiner Sammlung. <b>Zurückziehen geht nicht.</b> Kauft sie keiner, kommt sie nach Ablauf zurück.</div>
      <p class="err" id="gsErr"></p><button class="btn wide prime" type="button" id="gsGo">Auf den Markt stellen</button>`;
    sh.hidden = false;
    $('#gsPrice').oninput = () => { const p = parseInt($('#gsPrice').value, 10); $('#gsNet').innerHTML = p > 0 ? `Du bekommst ${B.amount(Math.floor(p * .95))} <small>(5 % Marktgebühr)</small>` : ''; };
    $('#gsDur').onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return; hours = +b.dataset.h; $('#gsDur').querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b)); };
    $('#gsGo').onclick = async () => {
      const p = parseInt($('#gsPrice').value, 10);
      if (!(p >= 1 && p <= 10000000)) { $('#gsErr').textContent = 'Bitte einen Preis von 1 bis 10.000.000 eingeben'; return; }
      const r = await B.act($('#gsGo'), () => API.post('/api/market/list', { graded: g.id, price: p, hours }));
      if (r) { sh.hidden = true; $('#slabSheet').hidden = true; G.toast('Deine gegradete Karte ist auf dem Markt'); load(); }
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
    const price = PR.prices[c.rarity] || 10000;
    $('#vMeta').insertAdjacentHTML('afterend', `<div id="grBtnRow"><button class="btn wide gr-btn" type="button" id="grBtn">Graden · ${B.amount(price)}</button></div>`);
    $('#grBtn').onclick = () => confirmGrade(id, price);
  }).observe(viewer, { attributes: true, attributeFilter: ['hidden'] });
  function confirmGrade(id, price) {
    const c = B.cardOf(id), sh = B.sheet('grConfirm', '');
    sh.body.innerHTML = `<h3>Karte graden</h3>
      <div class="mk-sum"><span class="mk-sumc">${G.draw(c, 'mini')}</span><div><b>${esc(G.cname(c))}</b><small>${B.sym(c.rarity)} · du hast ${G.S.col[id]}×</small><small>Kosten: ${B.amount(price)}</small></div></div>
      <ul class="gr-info"><li>Die Karte ist <b>${PR.minutes} Minuten</b> weg und gesperrt.</li><li>Danach bekommt sie eine zufällige Note von 1 bis 10 – meistens 5 bis 8, eine 10 ist selten. Je schlechter die Note, desto abgenutzter sieht sie aus.</li>
        <li>Ganz selten gibt es das <b class="awl-t">ALL WHITE LABEL</b>.</li><li>Gegradete Karten liegen danach in einer Hülle unter Album → Gradings und lassen sich ausstellen oder verkaufen.</li></ul>
      ${G.S.col[id] <= 1 ? '<div class="mk-warn"><b>Das ist deine einzige Karte davon.</b> Sie fehlt danach im Album.</div>' : ''}
      <p class="err" id="grErr"></p><button class="btn wide prime" type="button" id="grGo">Für ${fmtN(price)} Freakcoins einschicken</button>`;
    sh.hidden = false;
    $('#grGo').onclick = async () => {
      if (!B.canPay(price)) { $('#grErr').textContent = 'Nicht genug Freakcoins'; return; }
      const r = await B.act($('#grGo'), () => API.post('/api/grading', { card: id }));
      if (r) {
        G.S.col = r.col; B.setCoins(r.coins); LIST = r.list; skew = Date.now() - r.now; LIST.forEach(g => { GC[g.id] = g; });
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

  (B.ready ||= []).push(() => { load(); });
  setInterval(() => { if (!document.hidden && LIST.some(g => g.status === 'grading')) load(); }, 20000);
})();
