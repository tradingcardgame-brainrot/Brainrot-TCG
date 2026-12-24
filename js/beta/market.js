/* 1.20 Beta – Markt: Spieler verkaufen Karten an Spieler, nur gegen Freakcoins. Nur Admin. */
(function () {
  window.TRADE_ALL = true; // 15.12.2026 (Test Admin): alle Karten handelbar (Markt + Tausch), Server-Schlüssel 'tradeall'
  const B = window.BETA, $ = B.$, esc = B.esc, fmtN = B.fmtN, T = window.TCG;
  const DUR = [[12, '12 Std'], [24, '1 Tag'], [48, '2 Tage'], [72, '3 Tage'], [168, '7 Tage']];
  /* 23.12.2026: Auktionen – Mindestgebot + Laufzeit, höchstes Gebot gewinnt automatisch */
  const ADUR = [[1, '1 Std'], [6, '6 Std'], [12, '12 Std'], [24, '1 Tag'], [72, '3 Tage'], [168, '7 Tage']];
  const clock = ms => { const x = Math.max(0, Math.ceil(ms / 1000)); return ms >= 3600e3 ? left(ms) : x ? `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')} Min` : 'vorbei'; };
  const RARS = ['p1', 'p2', 'p3', 'p4', 's1', 's2', 's3', 's4', 's5', 'x1', 'x2', 'x3'];
  const FEE = .05, net = p => Math.floor(p * (1 - FEE));
  const burst = (el, pal = 'gold') => { try { const r = el.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 50, pal, speed: 9 }); } catch { /* egal */ } };
  const left = ms => { const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} T ${h} Std` : h ? `${h} Std ${m} Min` : m ? `${m} Min` : 'gleich'; };
  const draw = (id, cls = '') => G.draw(B.cardOf(id), cls);
  /* 1.22: gegradete Karten (Angebot card < 0, Infos in l.g) */
  const cid = l => (l.g ? l.g.card : l.card);
  const pic = (l, cls = '') => (l.g && B.slab ? B.slab(l.g, cls === 'mini' ? 'mini' : 'mk') : draw(cid(l), cls));
  const gTxt = l => (l.g ? ` · <b class="mk-gr">Grading ${l.g.grade === 11 ? 'ALL WHITE' : l.g.grade}</b>` : '');
  const cname = id => G.cname(B.cardOf(id));
  const rarTxt = id => { const c = B.cardOf(id); return `${B.sym(c.rarity)} · ${T.DNAME[T.design(c)] || ''}`; };

  /* ---------- Tab + Ansicht ---------- */
  const albumTab = document.querySelector('.tabs button[data-v="album"]');
  if (!document.querySelector('.tabs button[data-v="market"]')) albumTab.insertAdjacentHTML('afterend', `<button type="button" data-v="market">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 4h17l-1.2 5.2a3 3 0 0 1-5.3 1.3 3 3 0 0 1-4.9 0A3 3 0 0 1 3.9 9.4zM5 12.6a4.6 4.6 0 0 0 2.6.6c1 0 2-.3 2.8-.9.8.6 1.7.9 2.6.9s1.9-.3 2.6-.9c.8.6 1.8.9 2.8.9.9 0 1.7-.2 2.6-.6V20H5zm4.5 2.4V20h5v-5z"/></svg>Markt</button>`);
  document.querySelector('main').insertAdjacentHTML('beforeend', `<section class="view" id="v-market" hidden>
    <div class="seg cs-seg mk-kind" id="mkKind"><button type="button" data-kind="" aria-selected="true">Kaufen</button><button type="button" data-kind="1" aria-selected="false">Auktionen</button><span class="mk-rds"><button type="button" class="sl3-rd" id="mkFq" aria-label="Suchen und filtern" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M15.500 15.500L20 20"/></svg><small>Suche</small></button><button type="button" class="sl3-rd" id="mkMine"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.800"/><path d="M4.500 20c.800-4 3.700-6 7.500-6s6.700 2 7.500 6"/></svg><small>Meine</small><i class="dot" id="mkDot" hidden></i></button><button type="button" class="sl3-rd" id="mkSell"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.500v13M5.500 12h13"/></svg><small>Verkauf</small></button></span></div>
    <div class="mk-filter">
      <div class="mk-search"><input class="inp" id="mkQ" maxlength="30" autocomplete="off" spellcheck="false" placeholder="Karte suchen – Name oder Nummer" aria-label="Karte suchen">
        <select class="inp" id="mkSort" aria-label="Sortieren"><option value="new">Neueste</option><option value="cheap">Günstigste</option><option value="rare">Seltenste</option><option value="exp">Endet bald</option></select></div>
      <div class="chips mk-rar" id="mkRar"></div>
      <label class="mk-miss"><input type="checkbox" class="tgl" id="mkMiss"><span>Nur Karten, die mir fehlen</span></label>
    </div>
    <div class="mk-stage"><div class="mk-row" id="mkRow"></div></div>
    <div class="mk-info" id="mkInfo"></div>
  </section>`);

  let F = { rar: '', q: '', sort: 'new', miss: false, auc: false }, LIST = [], cur = 0, NOW = Date.now(), skew = 0, armed = 0, qT = 0;
  $('#mkRar').innerHTML = `<button class="chip" type="button" data-r="" aria-pressed="true">Alle</button><button class="chip" type="button" data-r="graded" aria-pressed="false">Gegradet</button>` + RARS.map(r => `<button class="chip" type="button" data-r="${r}" aria-pressed="false">${B.sym(r)}</button>`).join('');
  $('#mkRar').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; F.rar = b.dataset.r; SFX.play('tap'); $('#mkRar').querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', x === b)); load(); });
  $('#mkSort').addEventListener('change', e => { F.sort = e.target.value; load(); });
  $('#mkMiss').addEventListener('change', e => { F.miss = e.target.checked; load(); });
  $('#mkQ').addEventListener('input', e => { F.q = e.target.value.trim(); clearTimeout(qT); qT = setTimeout(load, 300); });
  $('#mkSell').addEventListener('click', () => { SFX.play('tap'); openSell(); });
  $('#mkMine').addEventListener('click', () => { SFX.play('tap'); openMine(); });

  function kind(on) { if (F.auc === on) return; F.auc = on; cur = 0; LIST = []; $('#mkKind').querySelectorAll('[data-kind]').forEach(x => x.setAttribute('aria-selected', !!x.dataset.kind === on)); if (on && F.sort === 'new') { F.sort = 'exp'; $('#mkSort').value = 'exp'; } else if (!on && F.sort === 'exp') { F.sort = 'new'; $('#mkSort').value = 'new'; } }
  $('#mkKind').addEventListener('click', e => { const b = e.target.closest('[data-kind]'); if (!b || !!b.dataset.kind === F.auc) return; SFX.play('tap'); kind(!!b.dataset.kind); load(); });

  $('#mkFq').addEventListener('click', () => { SFX.play('tap'); const o = $('#v-market').classList.toggle('flt'); $('#mkFq').setAttribute('aria-expanded', o); }); // Suche + Filter liegen hinter der Lupe, damit Karte und Knopf auf eine Seite passen
  const fqOn = () => $('#mkFq').classList.toggle('act', !!(F.rar || F.q || F.miss));

  let loadT = 0, loadN = 0;
  async function load() {
    fqOn(); const p = new URLSearchParams({ sort: F.sort }), my = ++loadN; loadT = Date.now(); if (F.auc) p.set('auc', '1');
    if (F.rar === 'graded') p.set('graded', '1'); else if (F.rar) p.set('rar', F.rar);
    if (F.miss) p.set('missing', '1');
    if (F.q) {
      const q = F.q.toLowerCase(), num = parseInt(q.replace(/^#/, ''), 10);
      const ids = G.allCards.filter(c => (c.name || '').toLowerCase().includes(q) || (num && (c.base || c.id) === num)).map(c => c.id).slice(0, 200);
      p.set('cards', ids.join(','));
    }
    $('#mkRow').classList.add('loading');
    let r; try { r = await API.get('/api/market?' + p); } catch (e) { if (my !== loadN) return; $('#mkRow').innerHTML = ''; $('#mkInfo').innerHTML = `<p class="empty-note">${esc(e.message)}</p>`; return; }
    finally { $('#mkRow').classList.remove('loading'); }
    if (my !== loadN) return; // inzwischen umgeschaltet
    NOW = r.now; skew = Date.now() - r.now; LIST = r.list; B.setCoins(r.coins);
    const keep = LIST.findIndex(x => x.id === (LIST[cur] && LIST[cur].id));
    cur = Math.max(0, keep);
    renderRow();
  }
  B.loadMarket = load;
  /* 1.21: Nur die Karte in der Mitte und ihre direkten Nachbarn werden wirklich gezeichnet.
     Vorher waren alle Karten gleichzeitig im Speicher (große Bilder + 3D) → Absturz auf dem iPhone. */
  const WIN = 2;
  function renderRow() {
    const row = $('#mkRow');
    if (!LIST.length) {
      row.innerHTML = `<div class="mk-empty"><p>${F.q || F.rar || F.miss ? F.auc ? 'Keine passenden Auktionen.' : 'Keine passenden Karten auf dem Markt.' : F.auc ? 'Gerade läuft keine Auktion. Starte die erste über „Verkauf“!' : 'Noch keine Karten auf dem Markt. Stell als Erster eine rein!'}</p></div>`;
      $('#mkInfo').innerHTML = ''; return;
    }
    row.innerHTML = LIST.map((l, i) => `<button class="mk-item${l.g ? ' gr' : ''}" type="button" data-i="${i}" aria-label="${esc(cname(cid(l)))}, ${fmtN(l.best || l.price)} Freakcoins">
      <span class="mk-card"><span class="mk-ph">${B.sym(B.cardOf(cid(l)).rarity)}</span></span>
      <span class="mk-tag">${B.coin('sm')}${fmtN(l.best || l.price)}</span>${l.mine ? '<span class="mk-mine">Deine</span>' : l.auc && l.my ? '<span class="mk-new">Du führst</span>' : ''}${!l.g && !(G.S.col[l.card] > 0) && !l.mine && !l.my ? '<span class="mk-new">Fehlt dir</span>' : ''}</button>`).join('');
    requestAnimationFrame(() => { scrollTo(cur, false); layout(true); renderInfo(); });
  }
  function hydrate() {
    const items = $('#mkRow').children;
    for (let i = 0; i < items.length; i++) {
      const it = items[i]; if (!it.classList.contains('mk-item')) continue;
      const want = Math.abs(i - cur) > WIN ? 'ph' : i === cur ? 'full' : 'mini', box = it.firstElementChild;
      if (box.dataset.s === want) continue;
      box.dataset.s = want;
      const l = LIST[i];
      box.innerHTML = want === 'ph' ? `<span class="mk-ph">${B.sym(B.cardOf(cid(l)).rarity)}</span>` : pic(l, want === 'full' ? '' : 'mini');
    }
  }
  function scrollTo(i, smooth = true) {
    const row = $('#mkRow'), it = row.children[i]; if (!it || !it.classList.contains('mk-item')) return;
    row.scrollTo({ left: it.offsetLeft - (row.clientWidth - it.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
  }
  function layout(force) {
    const row = $('#mkRow'), mid = row.scrollLeft + row.clientWidth / 2; let best = cur, bd = 1e9;
    [...row.children].forEach((it, i) => {
      if (!it.classList.contains('mk-item')) return;
      const c = it.offsetLeft + it.offsetWidth / 2, d = (c - mid) / it.offsetWidth;
      if (Math.abs(i - cur) <= WIN + 2) { const a = Math.min(1, Math.abs(d)); it.style.setProperty('--d', a.toFixed(3)); it.style.setProperty('--s', Math.sign(d)); }
      else it.style.setProperty('--d', 1);
      if (Math.abs(d) < bd) { bd = Math.abs(d); best = i; }
    });
    if (best !== cur || force) { const moved = best !== cur; cur = best; armed = 0; hydrate(); renderInfo(); if (moved) SFX.play('tick', .3); }
  }
  let raf = 0;
  $('#mkRow').addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; layout(); }); }, { passive: true });
  $('#mkRow').addEventListener('click', e => {
    const it = e.target.closest('.mk-item'); if (!it) return;
    const i = +it.dataset.i; if (i !== cur) { scrollTo(i); return; }
    if (LIST[i].g && B.openSlab) B.openSlab('g' + LIST[i].g.id); else G.openViewer(LIST[i].card);
  });
  window.addEventListener('resize', () => { if (!$('#v-market').hidden && LIST.length) { scrollTo(cur, false); layout(true); } });
  // Markt verlassen → Karten aus dem Speicher werfen
  document.querySelector('.tabs').addEventListener('click', e => {
    const b = e.target.closest('button[data-v]'); if (b && b.dataset.v !== 'market') { $('#mkRow').innerHTML = ''; $('#mkInfo').innerHTML = ''; }
  });

  const refVal = l => (window.WERT ? (l.g && WERT.gval ? WERT.gval(cid(l), l.g.grade) : WERT.val(cid(l))) : 0);
  const metaLine = (l, have) => `<p class="mk-meta">${window.WERT ? `<span>Richtwert ${B.amount(refVal(l))}</span>` : ''}<span>von <button class="linkish" type="button" data-u="${esc(l.seller)}">${esc(l.seller)}</button></span><span>${have ? `du hast ${have}×` : '<span class="mk-newt">fehlt dir</span>'}</span></p>`;
  function aucInfo(l) {
    const have = G.S.col[cid(l)] || 0, ms = l.ends - (Date.now() - skew), over = ms <= 0;
    $('#mkInfo').innerHTML = `<div class="mk-name"><h3>${esc(cname(cid(l)))}</h3><span>${rarTxt(cid(l))}${gTxt(l)}</span></div>
      <div class="mk-stats">
        <div><small>${l.best ? 'Höchstes Gebot' : 'Mindestgebot'}</small><b>${B.amount(l.best || l.price)}</b></div>
        <div><small>Endet in</small><b id="mkClock" class="${ms < 3600e3 ? 'hot' : ''}">${clock(ms)}</b></div>
        <div><small>Führt gerade</small><b>${l.my ? 'Du' : l.top ? `<button class="linkish" type="button" data-u="${esc(l.top)}">${esc(l.top)}</button>` : 'niemand'}</b></div>
      </div>${metaLine(l, have)}${over ? '<p class="mk-own">Diese Auktion ist vorbei.</p>' : l.mine ? `<p class="mk-own">Deine Auktion · ${l.bids ? `${l.bids} Gebot${l.bids > 1 ? 'e' : ''}` : 'noch kein Gebot'}</p>`
      : l.my ? '<p class="mk-own">Du führst gerade.</p>'
      : `<div class="mk-btns"><button class="cta mk-buy" type="button" id="mkBid">Bieten · ab ${B.amount(l.next)}</button></div>`}`;
  }
  function renderInfo() {
    const l = LIST[cur]; if (!l) { $('#mkInfo').innerHTML = ''; return; }
    if (l.auc) { aucInfo(l); return; }
    const have = G.S.col[cid(l)] || 0, ends = l.ends - (Date.now() - skew);
    const isArmed = Date.now() - armed < 3000;
    const acts = l.mine ? `<p class="mk-own">Das ist dein Angebot${l.offers ? ` · ${l.offers} Gebot${l.offers > 1 ? 'e' : ''} – unter „Meine“ annehmen oder ablehnen` : ''}</p>`
      : `<div class="mk-btns two"><button class="cta mk-buy ${isArmed ? 'armed' : ''}" type="button" id="mkBuy">${isArmed ? 'Sicher? ' : 'Kaufen '}${B.amount(l.price)}</button>
         ${l.my ? `<button class="btn" type="button" id="mkOfferCancel">${B.amount(l.my)} zurückziehen</button>` : l.price > 1 ? '<button class="btn" type="button" id="mkOffer">Angebot machen</button>' : ''}</div>`;
    $('#mkInfo').innerHTML = `<div class="mk-name"><h3>${esc(cname(cid(l)))}</h3><span>${rarTxt(cid(l))}${gTxt(l)}</span></div>
      <div class="mk-stats">
        <div><small>Preis</small><b>${B.amount(l.price)}</b></div>
        <div><small>Endet in</small><b>${left(ends)}</b></div>
        <div><small>${l.best ? 'Höchstes Angebot' : 'Angebote'}</small><b>${l.best ? B.amount(l.best) : l.offers || 0}</b></div>
      </div>${metaLine(l, have)}${acts}`;
  }
  $('#mkInfo').addEventListener('click', async e => {
    const l = LIST[cur]; if (!l) return;
    const u = e.target.closest('[data-u]'); if (u) { G.showUser(u.dataset.u); return; }
    const t = e.target.closest('button'); if (!t) return;
    if (t.id === 'mkBid') { SFX.play('tap'); openBid(l); return; }
    if (t.id === 'mkBuy') {
      if (!B.canPay(l.price)) { G.toast('Nicht genug Freakcoins'); return; }
      if (Date.now() - armed > 3000) { armed = Date.now(); SFX.play('tap'); renderInfo(); setTimeout(() => { if (armed && Date.now() - armed >= 3000) { armed = 0; renderInfo(); } }, 3100); return; }
      armed = 0;
      const r = await B.act(t, () => API.post(`/api/market/${l.id}/buy`));
      if (r) {
        G.S.col = r.col; B.setCoins(r.coins); SFX.play('reveal3'); burst($('#mkRow').children[cur] || t);
        G.toast(l.g ? `${cname(cid(l))} (gegradet) gekauft – liegt unter Album → Gradings` : `${cname(cid(l))} gekauft – liegt in deinem Album`); if (l.g && B.loadGrading) B.loadGrading(); B.loadTasks && B.loadTasks(); load();
      } else renderInfo();
    } else if (t.id === 'mkOffer') openOffer(l);
    else if (t.id === 'mkOfferCancel') {
      const mine = await API.get('/api/market/mine').catch(() => null);
      const o = mine && mine.offers.find(x => x.lid === l.id && x.status === 'open');
      if (o && await B.act(t, () => API.post(`/api/market/offer/${o.id}/cancel`))) { G.toast('Gebot zurückgezogen – Freakcoins sind zurück'); load(); B.poll(); }
    }
  });
  setInterval(() => { if (!$('#v-market').hidden && LIST.length && !document.hidden) renderInfo(); }, 30000);

  /* Auktion: Uhr läuft mit, Gebote der anderen kommen alle 20 s nach (nur solange man zuschaut) */
  setInterval(() => {
    if (!F.auc || document.hidden || !LIST.length || !$('#mkInfo').offsetParent) return;
    const l = LIST[cur], c = $('#mkClock'); if (!l || !c) return; const ms = l.ends - (Date.now() - skew), t = clock(ms);
    if (c.textContent !== t) { c.textContent = t; c.classList.toggle('hot', ms < 3600e3); }
    if (document.querySelector('.sheet:not([hidden])') || !$('#viewer').hidden) return;
    if (Date.now() - loadT > (ms <= 0 ? 4000 : 20000)) load();
  }, 1000);

  /* ---------- Bieten ---------- */
  function openBid(l) {
    const sh = B.sheet('mkBidSheet', ''), min = l.next, up = [['Mindestens', min], ['+10 %', Math.ceil(min * 1.1)], ['+25 %', Math.ceil(min * 1.25)], ['+50 %', Math.ceil(min * 1.5)]];
    sh.body.innerHTML = `<h3>Bieten</h3>
      <div class="mk-sum"><span class="mk-sumc">${pic(l, 'mini')}</span><div><b>${esc(cname(cid(l)))}</b><small>${rarTxt(cid(l))}${gTxt(l)}</small><small>${l.best ? 'Höchstes Gebot' : 'Mindestgebot'} ${B.amount(l.best || l.price)}</small></div></div>
      <label class="fldl" for="bdAmt">Dein Gebot</label>
      <div class="mk-price"><span>${B.coin()}</span><input class="inp" id="bdAmt" type="number" inputmode="numeric" min="${min}" step="1" value="${min}"></div>
      <div class="mk-up">${up.map(([n, v]) => `<button type="button" data-v="${v}"><small>${n}</small><b>${B.pf(v)}</b></button>`).join('')}</div>
      <p class="hint-s">Gebote sind verbindlich. Deine Coins werden reserviert, bis dich jemand überbietet.</p>
      <p class="err" id="bdErr"></p>
      <button class="btn wide prime" type="button" id="bdGo">Gebot abgeben</button><div id="bdHist"></div>`;
    sh.hidden = false;
    sh.body.querySelector('.mk-up').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { SFX.play('tap'); $('#bdAmt').value = b.dataset.v; $('#bdErr').textContent = ''; } };
    if (l.bids) API.get(`/api/market/${l.id}/bids`).then(r => { const h = sh.body.querySelector('#bdHist'); if (h) h.innerHTML = `<h4>Letzte Gebote</h4>${r.list.map(x => `<div class="mk-hb"><span>${esc(x.name)}</span><b>${B.amount(x.amount)}</b></div>`).join('')}`; }).catch(() => {});
    $('#bdGo').onclick = async () => {
      const amt = Math.floor(+$('#bdAmt').value);
      if (!(amt >= min)) { $('#bdErr').textContent = `Mindestens ${fmtN(min)}`; return; }
      if (!B.canPay(amt)) { $('#bdErr').textContent = 'Nicht genug Freakcoins'; return; }
      const r = await B.act($('#bdGo'), () => API.post(`/api/market/${l.id}/bid`, { amount: amt }));
      sh.hidden = true; if (r) { B.setCoins(r.coins); SFX.play('reveal2'); G.toast(r.longer ? 'Du führst! Die Auktion läuft noch 5 Minuten' : 'Du führst!'); }
      load(); // auch nach „jemand war schneller“ den neuen Stand zeigen
    };
  }

  /* ---------- Angebot machen ---------- */
  function openOffer(l) {
    const sh = B.sheet('mkOfferSheet', '');
    sh.body.innerHTML = `<h3>Angebot machen</h3>
      <div class="mk-sum"><span class="mk-sumc">${pic(l, 'mini')}</span><div><b>${esc(cname(cid(l)))}</b><small>${rarTxt(cid(l))}${gTxt(l)}</small><small>Preis: ${B.amount(l.price)} · von ${esc(l.seller)}</small></div></div>
      <label class="fldl" for="ofAmt">Dein Angebot (Freakcoins)</label>
      <div class="mk-price"><span>${B.coin()}</span><input class="inp" id="ofAmt" type="number" inputmode="numeric" min="1" max="${l.price - 1}" step="1" value="${Math.max(1, Math.round(l.price * .8))}"></div>
      <p class="hint-s">Coins werden reserviert · jederzeit zurückziehbar · sonst automatisch zurück</p>
      <p class="err" id="ofErr"></p>
      <button class="btn wide prime" type="button" id="ofGo">Angebot senden</button>`;
    sh.hidden = false;
    $('#ofGo').onclick = async () => {
      const amt = parseInt($('#ofAmt').value, 10);
      if (!(amt >= 1 && amt < l.price)) { $('#ofErr').textContent = `Bitte 1 bis ${fmtN(l.price - 1)} – für den vollen Preis direkt kaufen`; return; }
      if (!B.canPay(amt)) { $('#ofErr').textContent = 'Nicht genug Freakcoins'; return; }
      const r = await B.act($('#ofGo'), () => API.post(`/api/market/${l.id}/offer`, { amount: amt }));
      if (r) { B.setCoins(r.coins); sh.hidden = true; G.toast('Angebot gesendet'); SFX.play('tap'); load(); }
    };
  }

  /* ---------- Verkaufen ---------- */
  let sellF = 'dupe';
  function openSell(preset) {
    const sh = B.sheet('mkSellSheet');
    sh.hidden = false;
    if (preset) { sellForm(preset); return; }
    const own = window.TRADE_ALL ? Object.keys(G.S.col).filter(k => G.S.col[k] > 0).map(k => G.byId.get(+k)).filter(Boolean) : G.allCards.filter(c => G.S.col[c.id] > 0 && true); // Test Admin (12.12.2026): alle Karten verkaufbar; 15.12.2026 (TRADE_ALL): auch First Edition + Clan-Karten
    const list = (sellF === 'dupe' ? own.filter(c => G.S.col[c.id] > 1) : own).sort((a, b) => b.id - a.id);
    const gl = sellF === 'graded' && B.gradedDone ? B.gradedDone().sort((a, b) => b.grade - a.grade || b.card - a.card) : null;
    sh.body.innerHTML = `<h3>Karte verkaufen</h3>
      <div class="seg sm"><button type="button" data-sf="dupe" aria-selected="${sellF === 'dupe'}">Doppelte</button><button type="button" data-sf="all" aria-selected="${sellF === 'all'}">Alle</button>${B.gradedDone ? `<button type="button" data-sf="graded" aria-selected="${sellF === 'graded'}">Gegradet</button>` : ''}</div>
      ${gl ? `<div class="alb-grid pk-grid">${gl.length ? gl.map(g => `<button class="slotc" type="button" data-sellg="${g.id}">${B.slab(g, 'mini')}</button>`).join('') : '<p class="empty-note">Keine gegradeten Karten.</p>'}</div>` : ''}
      ${gl ? '' : `<div class="alb-grid pk-grid">${list.length ? list.map(c => `<button class="slotc" type="button" data-sell="${c.id}" aria-label="${esc(G.cname(c))}">${G.draw(c, 'mini')}<span class="cnt">×${G.S.col[c.id]}</span></button>`).join('')
        : `<p class="empty-note">${sellF === 'dupe' ? 'Keine doppelten Karten. Schau unter „Alle“.' : 'Du hast noch keine Karten.'}</p>`}</div>`}`;
    sh.body.onclick = e => {
      const f = e.target.closest('[data-sf]'); if (f) { sellF = f.dataset.sf; if (sellF === 'graded' && B.loadGrading && !B.gradedDone().length) Promise.resolve(B.loadGrading()).then(() => openSell()); openSell(); return; }
      const c = e.target.closest('[data-sell]'); if (c) sellForm(+c.dataset.sell);
      const g = e.target.closest('[data-sellg]'); if (g) { sh.hidden = true; B.sellSlab(+g.dataset.sellg); }
    };
  }
  async function sellForm(id) {
    const sh = $('#mkSellSheet'); let hours = 48, auc = F.auc;
    const n = G.S.col[id] || 0;
    sh.body.innerHTML = `<h3>Karte verkaufen</h3>
      <div class="mk-sellc">${draw(id, '')}</div>
      <div class="mk-name c"><h3>${esc(cname(id))}</h3><span>Nr. ${T.pad(B.cardOf(id).base || id)} · ${rarTxt(id)} · du hast ${n}×</span></div>
      <p class="mk-ref" id="slRef"></p>
      ${B.sellKind(auc)}
      ${window.WERT ? `<p class="mk-rv ka">Richtwert <b>${B.amount(WERT.val(id))}</b></p><p class="mk-rv kf">Richtwert <b>${B.amount(WERT.val(id))}</b> · ungegradet nur ±25 %: <b>${WERT.fmt(WERT.band(id)[0])}</b> bis <b>${WERT.fmt(WERT.band(id)[1])}</b></p>` : ''}
      <label class="fldl" for="slPrice"><span class="kf">Preis (Freakcoins)</span><span class="ka">Mindestgebot (Freakcoins)</span></label>
      <div class="mk-price"><span>${B.coin()}</span><input class="inp" id="slPrice" type="number" inputmode="numeric" min="${window.WERT ? WERT.band(id)[0] : 1}" max="${window.WERT ? WERT.band(id)[1] : 1e15}" step="1" value="${window.WERT ? WERT.val(id) : ''}" placeholder="z. B. 500"></div>
      ${window.WERT ? '<input type="range" class="mk-rng kf" id="slRng" min="-25" max="25" step="1" value="0" aria-label="Preis ±25 %"><div class="mk-rngl kf"><span>−25 %</span><span>Richtwert</span><span>+25 %</span></div>' : ''}
      <label class="fldl">Laufzeit</label>
      <div class="seg sm" id="slDur"></div>
      <p class="mk-net" id="slNet"></p>
      <div class="mk-warn ka">${n <= 1 ? '<b>Das ist deine einzige Karte davon.</b> ' : ''}Das höchste Gebot gewinnt automatisch. <b>Abbrechen geht nicht.</b> Bietet keiner, kommt die Karte zurück.</div>
      <div class="mk-warn kf">${n <= 1 ? '<b>Das ist deine einzige Karte davon.</b> ' : ''}Die Karte verschwindet bis zum Verkauf aus deiner Sammlung. <b>Zurückziehen geht nicht.</b> Kauft sie keiner, kommt sie nach Ablauf zurück.</div>
      <p class="err" id="slErr"></p>
      <div class="tr-send"><button class="btn" type="button" id="slBack">Zurück</button><button class="btn prime" type="button" id="slGo"></button></div>`;
    const setK = a => { auc = a; hours = a ? 24 : 48; B.sellKindSet(sh.body, a, $('#slDur'), hours, $('#slGo')); if (window.WERT) $('#slPrice').value = a ? Math.max(1, Math.round(WERT.val(id) / 2)) : WERT.val(id); if ($('#slRng')) $('#slRng').value = 0; };
    sh.body.querySelector('.mk-sk').onclick = e => { const b = e.target.closest('[data-sk]'); if (!b) return; SFX.play('tap'); setK(!!b.dataset.sk); upd(); };
    const upd = () => { const p = parseInt($('#slPrice').value, 10); $('#slNet').innerHTML = p > 0 ? `${auc ? 'Du bekommst mindestens' : 'Du bekommst'} ${B.amount(net(p))} <small>(5 % Marktgebühr)</small>` : ''; };
    setK(auc);
    $('#slPrice').addEventListener('input', () => { if (window.WERT && $('#slRng')) $('#slRng').value = Math.max(-25, Math.min(25, Math.round((parseInt($('#slPrice').value, 10) / WERT.val(id) - 1) * 100))) || 0; upd(); });
    if ($('#slRng')) $('#slRng').addEventListener('input', () => { const [lo, hi] = WERT.band(id); $('#slPrice').value = Math.max(lo, Math.min(hi, Math.round(WERT.val(id) * (1 + $('#slRng').value / 100)))); upd(); });
    upd();
    $('#slDur').onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return; hours = +b.dataset.h; $('#slDur').querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b)); };
    $('#slBack').onclick = () => openSell();
    $('#slGo').onclick = async () => {
      const p = parseInt($('#slPrice').value, 10);
      if (!(p >= 1 && p <= 1e15)) { $('#slErr').textContent = 'Bitte einen gültigen Preis eingeben'; return; }
      if (window.WERT && !auc) { const [lo, hi] = WERT.band(id); if (p < lo || p > hi) { $('#slErr').textContent = `Ungegradete Karten: ${WERT.fmt(lo)} bis ${WERT.fmt(hi)} (Richtwert ±25 %)`; return; } }
      const r = await B.act($('#slGo'), () => API.post('/api/market/list', { card: id, price: p, hours, ...(auc ? { auction: true } : {}) }));
      if (r) { G.S.col = r.col; sh.hidden = true; G.toast(auc ? 'Deine Auktion läuft' : 'Deine Karte ist jetzt auf dem Markt'); SFX.play('reveal2'); kind(auc); F.sort = 'new'; $('#mkSort').value = 'new'; load(); B.loadTasks && B.loadTasks(); }
    };
    sh.body.onclick = null;
    try {
      const r = await API.get(`/api/market?cards=${id}&sort=cheap`);
      const o = r.list.filter(x => !x.mine);
      $('#slRef').innerHTML = o.length ? `Gerade auf dem Markt: ${o.length}× ab ${B.amount(o[0].price)}` : 'Diese Karte ist gerade nicht auf dem Markt.';
    } catch { /* egal */ }
  }
  B.openSell = openSell;
  /* Umschalter Festpreis | Auktion – auch für gegradete Karten (grading.js). .kf / .ka = nur bei Festpreis / Auktion sichtbar */
  B.sellKind = a => `<div class="seg mk-sk"><button type="button" data-sk="" aria-selected="${!a}">Festpreis</button><button type="button" data-sk="1" aria-selected="${a}">Auktion</button></div>`;
  B.sellKindSet = (body, a, dur, h, go) => { body.classList.toggle('is-auc', a); body.querySelectorAll('[data-sk]').forEach(x => x.setAttribute('aria-selected', !!x.dataset.sk === a)); dur.innerHTML = (a ? ADUR : DUR).map(([v, t]) => `<button type="button" data-h="${v}" aria-selected="${v === h}">${t}</button>`).join(''); go.textContent = a ? 'Auktion starten' : 'Auf den Markt stellen'; };
  B.mkAuc = () => F.auc; B.mkGo = a => { kind(a); load(); };

  /* ---------- Meine Verkäufe und Gebote ---------- */
  let mseg = 'sell', MINE = null;
  const LST = { open: ['läuft', ''], sold: ['verkauft', 'ok'], expired: ['abgelaufen', 'no'] };
  const OST = { outbid: ['überboten', 'no'], open: ['offen', ''], accepted: ['angenommen', 'ok'], declined: ['abgelehnt', 'no'], cancelled: ['zurückgezogen', 'no'], refunded: ['erstattet', 'no'] };
  async function openMine() {
    const sh = B.sheet('mkMineSheet');
    sh.hidden = false; sh.body.innerHTML = '<p class="loading">Lädt …</p>';
    sh.body.onclick = async e => {
      const s = e.target.closest('[data-mseg]'); if (s) { mseg = s.dataset.mseg; renderMine(); return; }
      const a = e.target.closest('[data-oa]'); if (a) {
        const [id, act] = a.dataset.oa.split(':');
        const r = await B.act(a, () => API.post(`/api/market/offer/${id}/${act}`));
        if (r) { B.setCoins(r.coins); G.toast(act === 'accept' ? 'Verkauft!' : act === 'decline' ? 'Gebot abgelehnt' : 'Gebot zurückgezogen'); if (act === 'accept') { SFX.play('reveal3'); burst(a); } refreshMine(); load(); B.poll(); }
        return;
      }
      const n = e.target.closest('[data-goa]'); if (n) { SFX.play('tap'); sh.hidden = true; kind(true); F.rar = ''; F.q = ''; F.miss = false; $('#mkQ').value = ''; $('#mkMiss').checked = false; $('#mkRar').querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', x.dataset.r === '')); await load(); const i = LIST.findIndex(x => x.id === +n.dataset.goa); if (i >= 0) { cur = i; renderRow(); } return; }
      const v = e.target.closest('[data-card]'); if (v) { const id = +v.dataset.card; if (id < 0 && B.openSlab) B.openSlab('g' + -id); else G.openViewer(id); }
    };
    sh.onclose = () => { load(); B.poll(); };
    refreshMine();
  }
  async function refreshMine() {
    try { MINE = await API.get('/api/market/mine'); } catch (e) { $('#mkMineSheet').body.innerHTML = `<p class="empty-note">${esc(e.message)}</p>`; return; }
    skew = Date.now() - MINE.now; B.setCoins(MINE.coins); renderMine();
    API.post('/api/market/seen').then(() => { $('#mkDot').hidden = true; B.poll(); }).catch(() => {});
  }
  function renderMine() {
    const sh = $('#mkMineSheet'); if (!MINE) return;
    const now = Date.now() - skew;
    const newS = MINE.listings.filter(l => !l.seen_s || l.offers.some(o => !o.seen_s)).length, newB = MINE.offers.filter(o => !o.seen_b).length;
    let body = '';
    if (mseg === 'sell') {
      body = `<p class="tk-note">${MINE.listings.filter(l => l.status === 'open').length} / ${MINE.max} Karten auf dem Markt · 5 % Gebühr beim Verkauf</p>` + (MINE.listings.length ? MINE.listings.map(l => {
        const st = LST[l.status] || ['', ''];
        const A = l.auc != null, topB = l.offers[0], info = A && l.status === 'open' ? `Auktion · ${topB ? `${B.amount(topB.amount)} von <b>${esc(topB.buyer)}</b>` : `ab ${B.amount(l.price)}`} · endet in ${left(l.ends - now)}` : l.status === 'open' ? `${B.amount(l.price)} · endet in ${left(l.ends - now)}` : l.status === 'sold' ? `an <b>${esc(l.buyer)}</b> für ${B.amount(l.final)} · du bekamst ${fmtN(net(l.final))}` : 'Karte ist zurück in deiner Sammlung';
        return `<div class="mk-li ${l.seen_s ? '' : 'hot'}"><button class="mk-lic" type="button" data-card="${l.card}">${pic(l, 'mini')}</button>
          <div class="mk-lim"><b>${esc(cname(cid(l)))}</b><small>${info}</small>
          ${A ? (l.status === 'open' ? `<small class="muted">${l.auc ? `${l.auc} Gebot${l.auc > 1 ? 'e' : ''}` : 'Noch kein Gebot'}</small>` : '') : l.offers.length ? `<div class="mk-offs">${l.offers.map(o => `<div class="mk-off ${o.seen_s ? '' : 'hot'}"><span><b>${esc(o.buyer)}</b> bietet ${B.amount(o.amount)}<small>du bekämst ${fmtN(net(o.amount))}</small></span>
            <button class="btn small prime" type="button" data-oa="${o.id}:accept">Annehmen</button><button class="btn small" type="button" data-oa="${o.id}:decline">Ablehnen</button></div>`).join('')}</div>` : l.status === 'open' ? '<small class="muted">Noch keine Gebote</small>' : ''}</div>
          <span class="pill ${st[1]}">${st[0]}</span></div>`;
      }).join('') : '<p class="empty-note">Du hast noch nichts verkauft. Tippe auf „Verkaufen“.</p>');
    } else if (mseg === 'bids') {
      body = MINE.offers.length ? MINE.offers.map(o => { const st = OST[o.status] || ['', ''];
        if (o.auc != null) { const run = o.lstatus === 'open' && o.ends > now; return `<div class="mk-li ${o.seen_b ? '' : 'hot'}"><button class="mk-lic" type="button" data-card="${o.card}">${pic(o, 'mini')}</button>
          <div class="mk-lim"><b>${esc(cname(cid(o)))}</b><small>Auktion von ${esc(o.seller)} · dein Gebot ${B.amount(o.amount)}</small>
          <small>${o.status === 'open' ? `Du führst · endet in ${left(o.ends - now)}` : o.status === 'accepted' ? 'Gewonnen – die Karte gehört dir' : run ? `Coins sind zurück · endet in ${left(o.ends - now)}` : 'Coins sind zurück · Auktion vorbei'}</small>
          ${o.status === 'outbid' && run ? `<button class="btn small prime" type="button" data-goa="${o.lid}">Neu bieten</button>` : ''}</div>
          <span class="pill ${o.status === 'accepted' ? 'ok' : st[1]}">${o.status === 'open' ? 'führt' : o.status === 'accepted' ? 'gewonnen' : st[0]}</span></div>`; }
        return `<div class="mk-li ${o.seen_b ? '' : 'hot'}"><button class="mk-lic" type="button" data-card="${o.card}">${pic(o, 'mini')}</button>
          <div class="mk-lim"><b>${esc(cname(cid(o)))}</b><small>Dein Gebot ${B.amount(o.amount)} · Preis ${fmtN(o.price)} · von ${esc(o.seller)}</small>
          ${o.status === 'open' ? `<small>${o.lstatus === 'open' ? 'Coins reserviert · endet in ' + left(o.ends - now) : ''}</small><button class="btn small" type="button" data-oa="${o.id}:cancel">Zurückziehen</button>` : o.status === 'accepted' ? '<small>Die Karte liegt in deinem Album</small>' : '<small>Freakcoins sind zurück</small>'}</div>
          <span class="pill ${st[1]}">${st[0]}</span></div>`; }).join('') : '<p class="empty-note">Du hast noch keine Gebote abgegeben.</p>';
    } else {
      body = MINE.bought.length ? MINE.bought.map(b => `<div class="mk-li"><button class="mk-lic" type="button" data-card="${b.card}">${pic(b, 'mini')}</button>
        <div class="mk-lim"><b>${esc(cname(cid(b)))}</b><small>von ${esc(b.seller)} für ${B.amount(b.final)}</small></div><span class="pill ok">gekauft</span></div>`).join('') : '<p class="empty-note">Noch nichts gekauft.</p>';
    }
    sh.body.innerHTML = `<div class="rk-head"><h2>Mein Markt</h2></div>
      <div class="seg"><button type="button" data-mseg="sell" aria-selected="${mseg === 'sell'}">Verkäufe${newS ? '<i class="dot"></i>' : ''}</button><button type="button" data-mseg="bids" aria-selected="${mseg === 'bids'}">Gebote${newB ? '<i class="dot"></i>' : ''}</button><button type="button" data-mseg="bought" aria-selected="${mseg === 'bought'}">Gekauft</button></div>${body}`;
  }

  /* ---------- Einhängen ---------- */
  const origView = G.onView;
  G.onView = v => { if (v === 'market') { load(); return; } origView && origView(v); };
  const origPoll = B.onPoll;
  B.onPoll = s => { origPoll && origPoll(s); $('#mkDot').hidden = !s.market; };
})();
