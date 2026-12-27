/* 1.20 Beta – Freakcoins (Anzeige oben rechts, Pack kaufen) und Aufgaben (im Home-Bereich). Nur Admin. */
(function () {
  const B = window.BETA, $ = B.$, esc = B.esc, fmtN = B.fmtN;
  const PACK_PRICE = 500, PACK10_PRICE = 4500;

  /* ---------- Freakcoin-Symbol: Münze mit verstörtem Gesicht (Vektor) ---------- */
  if (!document.getElementById('fcDefs')) document.body.insertAdjacentHTML('afterbegin', `<svg id="fcDefs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <radialGradient id="fc-face" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff6c4"/><stop offset=".32" stop-color="#ffd24a"/><stop offset=".72" stop-color="#e3970f"/><stop offset="1" stop-color="#8a5200"/></radialGradient>
    <linearGradient id="fc-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".45" stop-color="#e0a020"/><stop offset=".7" stop-color="#9a5e00"/><stop offset="1" stop-color="#ffd56a"/></linearGradient>
  </defs></svg>`);
  /* Test 12.12.2026: Münze im App-Icon-Stil – goldener Prägerand, Icon als Prägung in der Mitte, Glanz */
  const COIN = `<i class="fc2"><i class="fc2-rim"></i><i class="fc2-face"><img src="icons/icon-192.png" alt="" draggable="false"></i><i class="fc2-shine"></i></i>`;
  B.coin = (cls = '') => `<span class="fc ${cls}">${COIN}</span>`;
  B.mcoin = (m, cls = '') => `<span class="fc ${cls} m-${m}">${COIN}</span>`;
  B.cmT = (n, k = 'b') => `${fmtN(n)} ${({ b: 'Bronze', s: 'Silber', g: 'Gold', d: 'Diamant' })[k]}`; // Text-Version (für Meldungen)
  B.cm = (n, k = 'b') => `<span class="fcv">${B.mcoin(k, 'sm')}${fmtN(n)}</span>`; // 20.12.2026 22:30: Betrag = Zahl + Münz-Symbol (ohne Wort) // 20.12.2026: Freakcoin in Bronze/Silber/Gold/Diamant
  const amount = n => `<span class="fcv">${B.coin('sm')}${fmtN(n)}</span>`;
  B.amount = amount;

  /* ---------- Kontostand oben rechts ---------- */
  let COINS = null; // { c, inf }
  const setBtn = $('#setBtn');
  if (!$('#coinPill')) {
    const wrap = document.createElement('div'); wrap.className = 'ab-right';
    setBtn.parentNode.insertBefore(wrap, setBtn);
    wrap.innerHTML = `<button class="coinpill cp2" id="coinPill" type="button" aria-label="Freakcoins"><span class="cur c-b" title="Bronze">${B.mcoin('b', 'sm')}<b id="coinN">…</b></span><span class="w2p"></span></button>`; // 20.12.2026: ohne gelbes Münz-Zeichen, alle Währungen nebeneinander
    wrap.appendChild(setBtn);
  }
  /* 23.12.2026 (neues Aussehen): kurze Zahl mit fester Höchstlänge, abgerundet – die Münzen stehen dadurch immer an derselben Stelle */
  if (window.LOOK) B.pf = n => { n = Number(n || 0); const a = Math.abs(n), f = (v, u) => { const d = v >= 100 ? 0 : 1; return (Math.floor(v * 10 ** d) / 10 ** d).toLocaleString('de-DE') + ' ' + u; }; return a >= 1e15 ? f(n / 1e15, 'Brd') : a >= 1e12 ? f(n / 1e12, 'Bio') : a >= 1e9 ? f(n / 1e9, 'Mrd') : a >= 1e6 ? f(n / 1e6, 'Mio') : a >= 1e5 ? Math.floor(n / 1e3) + ' Tsd' : n.toLocaleString('de-DE'); };
  B.setCoins = c => {
    if (!c) return;
    const prev = COINS; COINS = c;
    $('#coinN').textContent = c.inf ? '∞' : (B.pf || fmtN)(c.c);
    if (prev && !prev.inf && !c.inf && c.c !== prev.c) {
      const d = c.c - prev.c, p = $('#coinPill');
      p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump');
      const f = document.createElement('span'); f.className = 'coinfly ' + (d > 0 ? 'up' : 'down'); f.textContent = (d > 0 ? '+' : '−') + fmtN(Math.abs(d));
      p.appendChild(f); setTimeout(() => f.remove(), 1400);
    }
    renderBuy();
  };
  B.getCoins = () => COINS;
  const canPay = n => COINS && (COINS.inf || COINS.c >= n);
  B.canPay = canPay;
  /* 21.12.2026: kleine Beträge (≤ 5 % vom Kontostand) ohne „Sicher?“-Zwischenschritt */
  B.small = (n, k = 'b') => { if (k === 'b') return !!COINS && (COINS.inf || n <= COINS.c * .05); const w = B.w2 ? B.w2() : {}; return n <= (w[k] || 0) * .05; };
  $('#coinPill').addEventListener('click', () => {
    SFX.play('tap');
    if (B.coinSheet && B.coinSheet()) return; // 20.12.2026: neue Übersicht (Bronze/Silber/Gold/Diamant)
    const sh = B.sheet('fcSheet', '');
    sh.body.innerHTML = `<div class="fc-hero">${B.coin('xl')}<div><h3>Freakcoins</h3><p class="fc-bal">${COINS ? (COINS.inf ? '∞ <small>Admin</small>' : fmtN(COINS.c)) : '…'}</p></div></div>
      <div class="fc-grid"><div><h4>Verdienen</h4><ul><li>+50 für jedes geöffnete Pack</li><li>Tagesaufgaben: bis 1.000 am Tag</li><li>Meilensteine: 5.000 und mehr</li><li>Clan-Aufgaben jede Woche</li><li>Karten auf dem Markt verkaufen</li></ul></div>
      <div><h4>Ausgeben</h4><ul><li>Pack kaufen: 500 (wenn die Gratis-Packs weg sind)</li><li>10 Packs auf einmal: 4.500</li><li>Clan gründen: 5.000</li><li>Karten auf dem Markt kaufen</li></ul></div></div>
      <button class="btn wide prime" type="button" id="fcTasks">Zu den Aufgaben</button>`;
    sh.hidden = false;
    $('#fcTasks').onclick = () => { sh.hidden = true; openTasks(); };
  });

  /* ---------- Pack mit Freakcoins kaufen ---------- */
  let buyArm = 0, buyArm10 = 0;
  function renderBuy() {
    renderBuy1(); renderBuy10(); renderBuy100(); renderOpen10();
  }
  /* 10 Packs auf einmal für 4.500 */
  function renderBuy10() {
    if (!$('#v-home') || !G.S || !$('#buyBtn')) return;
    let b = $('#buy10Btn');
    if (!b) {
      $('#buyBtn').insertAdjacentHTML('afterend', `<button class="cta buy ten" id="buy10Btn" type="button" hidden></button>`);
      b = $('#buy10Btn');
      b.addEventListener('click', () => {
        if (G.opening) return;
        if (!canPay(PACK10_PRICE)) { G.toast('Nicht genug Freakcoins – 10 Packs kosten 4.500'); return; }
        if (!B.small(PACK10_PRICE) && Date.now() - buyArm10 > 3000) { buyArm10 = Date.now(); buyArm = 0; renderBuy(); SFX.play('tap'); return; }
        buyArm10 = 0; renderBuy();
        buy10();
      });
    }
    b.hidden = $('#buyBtn').hidden;
    const armed = Date.now() - buyArm10 < 3000, key = armed ? 'a' : 'n';
    if (b.dataset.k !== key) { b.dataset.k = key; b.innerHTML = armed ? `Sicher? ${amount(PACK10_PRICE)} bezahlen` : `<span class="bq">10 Packs <small>−10 %</small></span><span class="bp">${amount(PACK10_PRICE)}</span>`; }
    b.classList.toggle('armed', armed);
    b.classList.toggle('poor', !canPay(PACK10_PRICE));
  }
  /* ab 1.23 (seit 11.12.2026 für alle): gesammelte Packs in 10er-Chargen öffnen */
  function renderOpen10() {
    const ob = $('#openBtn'); if (!ob || !G.S) return;
    let b = $('#open10Btn');
    if (!b) {
      ob.insertAdjacentHTML('afterend', `<button class="cta open10" id="open10Btn" type="button" hidden></button>`);
      b = $('#open10Btn');
      b.addEventListener('click', () => {
        if (G.opening) return;
        const k = G.S.test ? 10 : Math.min(10, G.avail());
        if (k < 2) { G.toast('Dafür brauchst du mindestens 2 Packs'); return; }
        G.startOpen({ fetch: () => API.post('/api/open10'), sumText: n => `${k} Packs · ${n ? `${n} neue Karte${n > 1 ? 'n' : ''}` : 'keine neuen Karten'}` });
      });
    }
    const k = G.S.test ? 10 : Math.min(10, G.avail());
    b.hidden = k < 2;
    const t = k >= 10 ? '10 Packs öffnen' : `Alle ${k} Packs öffnen`;
    if (b.textContent !== t) b.textContent = t;
  }
  /* 19.12.2026 (Test Admin): „Nochmal“-Knopf im Pack + 100 Packs (nur die besten 10 Karten) */
  const nw = n => `${n ? `${n} neue Karte${n > 1 ? 'n' : ''}` : 'keine neuen Karten'}`;
  const buy1 = () => G.startOpen({ fetch: () => API.post('/api/pack/buy'), sumText: n => `Gekauftes Pack · ${nw(n)}`, again: { label: `Nochmal 1× · ${amount(PACK_PRICE)}`, fn: buy1 } });
  const buy10 = () => G.startOpen({ fetch: () => API.post('/api/pack/buy10'), sumText: n => `10 gekaufte Packs · ${nw(n)}`, again: { label: `Nochmal 10× · ${amount(PACK10_PRICE)}`, fn: buy10 } });
  const buy100 = () => G.startOpen({ fetch: () => API.post('/api/pack/buy100'), sumText: n => `Beste 10 aus 100 Packs · ${nw(n)}`, again: { label: `Nochmal 100× · ${amount(PACK10_PRICE * 10)}`, fn: buy100 } });
  B.packBuy = { 1: () => buy1(), 10: () => buy10(), 100: () => buy100(), 1000: () => buy1000(), price: { 1: PACK_PRICE, 10: PACK10_PRICE, 100: PACK10_PRICE * 10, 1000: PACK_PRICE * 1000 } }; // 23.12.2026: für die neue Pack-Ansicht (look.js)
  /* 21.12.2026: 1000 Packs (Admin + Jonas) – normaler Einzelpreis × 1000, beste 10 werden gezeigt, alle Karten bleiben */
  const buy1000 = () => G.startOpen({ fetch: () => API.post('/api/pack/buy100', { n: 1000 }), sumText: n => `Beste 10 aus 1000 Packs · alle Karten behalten · ${nw(n)}`, again: { label: `Nochmal 1000× · ${amount(PACK_PRICE * 1000)}`, fn: buy1000 } });
  let buyArm1000 = 0;
  function renderBuy1000() {
    const b100 = $('#buy100Btn'); if (!b100 || !G.S) return;
    let b = $('#buy1000Btn');
    if (!b) { b100.insertAdjacentHTML('afterend', '<button class="cta buy ten b100" id="buy1000Btn" type="button" hidden></button>'); b = $('#buy1000Btn');
      b.addEventListener('click', () => { if (G.opening) return; if (!canPay(PACK_PRICE * 1000)) { G.toast('Nicht genug Freakcoins'); return; }
        if (Date.now() - buyArm1000 > 3000) { buyArm1000 = Date.now(); renderBuy1000(); SFX.play('tap'); setTimeout(renderBuy1000, 3050); return; } buyArm1000 = 0; renderBuy1000(); buy1000(); }); }
    b.hidden = b100.hidden || !(B.k1k || B.vip)();
    const armed = Date.now() - buyArm1000 < 3000; b.innerHTML = armed ? `Sicher? ${amount(PACK_PRICE * 1000)} bezahlen` : `<span class="bq">1000 Packs <small>max. Promo</small></span><span class="bp">${amount(PACK_PRICE * 1000)}</span>`; b.classList.toggle('armed', armed);
  }
  let buyArm100 = 0;
  function renderBuy100() {
    const b10 = $('#buy10Btn'); if (!b10 || !G.S) return;
    let b = $('#buy100Btn');
    if (!b) { b10.insertAdjacentHTML('afterend', '<button class="cta buy ten b100" id="buy100Btn" type="button" hidden></button>'); b = $('#buy100Btn');
      b.addEventListener('click', () => { if (G.opening) return; if (!canPay(PACK10_PRICE * 10)) { G.toast('Nicht genug Freakcoins'); return; }
        if (Date.now() - buyArm100 > 3000) { buyArm100 = Date.now(); renderBuy100(); SFX.play('tap'); return; } buyArm100 = 0; renderBuy100(); buy100(); }); }
    b.hidden = b10.hidden;
    const armed = Date.now() - buyArm100 < 3000; b.innerHTML = armed ? `Sicher? ${amount(PACK10_PRICE * 10)} bezahlen` : `<span class="bq">100 Packs <small>beste 10</small></span><span class="bp">${amount(PACK10_PRICE * 10)}</span>`; b.classList.toggle('armed', armed);
    renderBuy1000();
  }
  function renderBuy1() {
    const hv = $('#v-home'); if (!hv || !G.S) return;
    let b = $('#buyBtn');
    if (!b) {
      $('#openBtn').insertAdjacentHTML('afterend', `<button class="cta buy" id="buyBtn" type="button" hidden></button>`);
      b = $('#buyBtn');
      b.addEventListener('click', () => {
        if (G.opening) return;
        if (!canPay(PACK_PRICE)) { G.toast('Nicht genug Freakcoins – ein Pack kostet 500'); return; }
        if (!B.small(PACK_PRICE) && Date.now() - buyArm > 3000) { buyArm = Date.now(); buyArm10 = 0; renderBuy(); SFX.play('tap'); return; }
        buyArm = 0; renderBuy();
        buy1();
      });
    }
    const free = G.S.test || G.avail() > 0;
    $('#openBtn').hidden = !free;
    b.hidden = free;
    const armed = Date.now() - buyArm < 3000;
    const key = armed ? 'a' : 'n';
    if (b.dataset.k !== key) { b.dataset.k = key; b.innerHTML = armed ? `Sicher? ${amount(PACK_PRICE)} bezahlen` : `<span class="bq">Pack kaufen</span><span class="bp">${amount(PACK_PRICE)}</span>`; }
    b.classList.toggle('armed', armed);
    b.classList.toggle('poor', !canPay(PACK_PRICE));
  }
  setInterval(() => { if (buyArm && Date.now() - buyArm >= 3000) { buyArm = 0; renderBuy(); } if (buyArm10 && Date.now() - buyArm10 >= 3000) { buyArm10 = 0; renderBuy(); } }, 500);

  /* ---------- Aufgaben ---------- */
  let TK = null, tseg = 'daily';
  /* 20.12.2026: Aufgaben + Gold-Aufgaben als runde Knöpfe unten links über der Leiste (statt als Karte auf der Startseite) */
  const DK = {};
  function dock() {
    let d = $('#qDock');
    if (!d) { ($('#v-home') || document.body).insertAdjacentHTML('beforeend', '<div class="qdock" id="qDock"></div>'); d = $('#qDock'); // 22.12.2026: eigene Zeile auf der Startseite (schwebte vorher auf jeder Seite über dem Inhalt)
      d.addEventListener('click', e => { const b = e.target.closest('[data-dk]'); if (!b) return; SFX.play('tap'); const v = DK[b.dataset.dk]; if (v && v.fn) v.fn(); else if (b.dataset.dk === 't') openTasks(); else if (B.goldTasks) B.goldTasks(); }); }
    const IC = { t: '✓', g: '★', e: '❄' }, NM = { t: 'Aufgaben', g: 'Gold-Aufgaben', e: 'Event' }, SN = { t: 'Aufgaben', g: 'Gold', e: 'Event', l: 'Level' };
    const h = Object.keys(DK).filter(k => DK[k] && !DK[k].off).map(k => { const v = DK[k]; return `<button type="button" class="qd qd-${k}${v.ready ? ' hot' : ''}" data-dk="${k}" aria-label="${v.name || NM[k] || k}" data-n="${SN[k] || v.name || k}" style="--p:${v.p || 0}"><b>${v.ic || IC[k] || '•'}</b>${v.ready ? `<i>${v.ready}</i>` : ''}</button>`; }).join(''); if (d.lkH !== h) { d.lkH = h; d.innerHTML = h; }
  }
  B.dock = (k, v) => { DK[k] = v; dock(); B.onDock && B.onDock(DK); }; B.docks = DK; B.tasksState = () => TK;
  function taskCard() {
    if (!TK) return;
    const done = TK.daily.filter(x => x.claimed).length, ready = [...TK.daily, ...TK.miles].filter(x => x.have >= x.goal && !x.claimed).length + (TK.clan ? TK.clan.list.filter(x => x.done && !x.claimed && !x.late).length : 0);
    B.dock('t', { ready, p: Math.round(done / TK.daily.length * 100) });
    const el = $('#taskCard'); if (!el) return;
    const earned = TK.daily.filter(x => x.claimed).reduce((a, x) => a + x.r, 0);
    el.innerHTML = `<span class="tc-ring" style="--p:${done / TK.daily.length * 100}"><b>${done}/${TK.daily.length}</b></span>
      <span class="tc-t">Aufgaben<small>Heute ${fmtN(earned)} / ${fmtN(TK.daily.reduce((a, x) => a + x.r, 0))} verdient</small></span>
      ${ready ? `<span class="tc-ready">${ready} abholen</span>` : '<span class="tc-go">›</span>'}`;
    el.classList.toggle('hot', !!ready);
  }
  async function loadTasks() { try { TK = await API.get('/api/tasks'); } catch { return; } taskCard(); if ($('#taskSheet') && !$('#taskSheet').hidden) renderTasks(); }
  B.loadTasks = loadTasks;
  const left = ms => { const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} T ${h} Std` : h ? `${h} Std ${m} Min` : `${m} Min`; };
  function openTasks(seg) {
    if (seg) tseg = seg;
    const sh = B.sheet('taskSheet');
    sh.hidden = false;
    sh.body.innerHTML = '<p class="loading">Lädt …</p>';
    sh.body.onclick = async e => {
      const s = e.target.closest('[data-tseg]'); if (s) { tseg = s.dataset.tseg; SFX.play('tap'); renderTasks(); return; }
      const ca = e.target.closest('[data-claimall]');
      if (ca) { ca.disabled = true; let r = null, n = 0; const cards = []; // 20.12.2026: alle Aufgaben mit einem Tipp
        for (const k of ca.dataset.claimall.split(',')) { try { r = await API.post('/api/tasks/claim', { k }); n++; cards.push(...(r.cards || [])); } catch (er) { G.toast(er.message); break; } }
        if (r) { TK = r.tasks; B.setCoins(r.coins); SFX.play('reveal2'); G.toast(`${n} Aufgaben abgeholt`); if (cards.length && B.ccShow) B.ccShow(cards); renderTasks(); taskCard(); B.poll && B.poll(); } return; }
      const c = e.target.closest('[data-claim]'); if (!c) return;
      const r = await B.act(c, () => API.post('/api/tasks/claim', { k: c.dataset.claim })); if (r && r.cards && r.cards.length && B.ccShow) B.ccShow(r.cards);
      if (r) { TK = r.tasks; B.setCoins(r.coins); SFX.play('reveal2'); try { const rc = c.getBoundingClientRect(); FX.burst(rc.left + rc.width / 2, rc.top + rc.height / 2, { n: 40, pal: 'gold', speed: 8 }); } catch { /* egal */ } renderTasks(); taskCard(); B.poll && B.poll(); }
    };
    loadTasks().then(renderTasks);
  }
  B.openTasks = openTasks;
  function row(t, key, extra = '') {
    const ok = t.have >= t.goal, pct = Math.min(100, t.have / t.goal * 100);
    const btn = t.claimed ? '<span class="tk-done">✓</span>' : t.late ? '<span class="muted">zu spät beigetreten</span>'
      : ok ? `<button class="btn small prime" type="button" data-claim="${key}">Abholen</button>` : '';
    return `<div class="tk ${t.claimed ? 'claimed' : ok ? 'ready' : ''}"><span class="tk-ic" aria-hidden="true"></span>
      <span class="tk-m"><b>${esc(t.n)}</b><span class="tk-bar"><i style="width:${pct.toFixed(1)}%"></i></span><small>${fmtN(t.have)} / ${fmtN(t.goal)}${extra}</small></span>
      <span class="tk-r">${amount(t.r)}${btn}</span></div>`;
  }
  /* 27.12.2026: je Reihe (Packs, Level …) nur das nächste offene Ziel, Fertiges zum Abholen zuerst */
  const milesOf = L => { if (!L.some(t => t.g)) return L; const seen = new Set(), op = L.filter(t => !t.claimed && (t.have >= t.goal || !seen.has(t.g) && seen.add(t.g))); return op.sort((a, b) => (b.have >= b.goal) - (a.have >= a.goal)); };
  function renderTasks() {
    const sh = $('#taskSheet'); if (!sh || !TK) return;
    const segs = [['daily', 'Täglich'], ['miles', 'Meilensteine'], ['clan', 'Clan']];
    let body = '';
    if (tseg === 'daily') body = `<p class="tk-note">${TK.lvl ? `Level ${TK.lvl}: ` : ''}bis ${fmtN(TK.daily.reduce((a, x) => a + x.r, 0))} am Tag · neu in ${left(TK.resetIn)}</p>` + TK.daily.map(t => row(t, 'd:' + t.k)).join('');
    else if (tseg === 'miles') body = `<p class="tk-note">Große Ziele, jedes gibt es einmal</p>` + milesOf(TK.miles).map(t => row(t, 'm:' + t.k)).join('');
    else body = TK.clan ? `<p class="tk-note">Gemeinsam als Clan – jedes Mitglied bekommt die Belohnung. Neue Woche in ${left(TK.clan.endsIn)}.</p>` + TK.clan.list.map(t => row(t, 'c:' + t.k)).join('')
      : `<div class="clan-none"><p>Clan-Aufgaben gibt es, sobald du in einem Clan bist.</p><button class="btn prime" type="button" id="tkToClan">Zum Clan</button></div>`;
    const ready = [...sh.ownerDocument.createRange().createContextualFragment(body).querySelectorAll('[data-claim]')].map(b => b.dataset.claim);
    sh.body.innerHTML = `<div class="rk-head"><h2>Aufgaben</h2></div>
      <div class="seg">${segs.map(([k, n]) => `<button type="button" data-tseg="${k}" aria-selected="${k === tseg}">${n}${dot(k)}</button>`).join('')}</div>
      ${ready.length > 1 ? `<button class="btn wide prime tk-all" type="button" data-claimall="${ready.join(',')}">Alle ${ready.length} abholen</button>` : ''}${body}`;
    const go = $('#tkToClan'); if (go) go.onclick = () => { sh.hidden = true; B.gotoClan && B.gotoClan(); };
  }
  function dot(k) {
    const n = k === 'daily' ? TK.daily.filter(x => x.have >= x.goal && !x.claimed).length : k === 'miles' ? TK.miles.filter(x => x.have >= x.goal && !x.claimed).length
      : TK.clan ? TK.clan.list.filter(x => x.done && !x.claimed && !x.late).length : 0;
    return n ? `<i class="dot"></i>` : '';
  }

  /* ---------- Einhängen ---------- */
  const origHome = G.onHome;
  G.onHome = () => { origHome && origHome(); renderBuy(); };
  const origPack = G.onPack;
  /* 20.12.2026 23:30: Aufgaben nach dem Pack-Öffnen höchstens alle 20 s neu laden (vorher nach jedem Pack – meistgenutzte Server-Abfrage) */
  let tkT = 0, tkW = 0;
  const tkLater = () => { const w = Math.max(1200, 20000 - (Date.now() - tkT)); clearTimeout(tkW); tkW = setTimeout(() => { tkT = Date.now(); loadTasks(); }, w); };
  G.onPack = (res, src) => { origPack && origPack(res, src); if (res.coins) setTimeout(() => B.setCoins(res.coins), 900); tkLater(); };

  /* Rote Punkte: Aufgaben, Markt, Clan */
  function badge(sel, n, cls = 'badge') {
    const host = document.querySelector(sel); if (!host) return;
    let b = host.querySelector('.' + cls.split(' ').join('.')); if (!b) { host.insertAdjacentHTML('beforeend', `<i class="${cls}"></i>`); b = host.querySelector('.' + cls.split(' ').join('.')); }
    b.hidden = !n; b.textContent = n > 9 ? '9+' : n;
  }
  B.badge = badge;
  let lastTk = -1;
  async function poll() {
    B.pollT = Date.now();
    let s; try { s = await API.get('/api/beta/summary?s=1'); } catch { return; } if (s.soc && G.setSum) G.setSum(s.soc);
    if (!B.hold && !(window.SLOT && SLOT.busy && SLOT.busy())) B.setCoins(s.coins); // nicht mitten im Dreh
    badge('.tabs button[data-v="home"]', s.tasks, 'badge bb');
    badge('.tabs button[data-v="market"]', s.market, 'badge bb');
    badge('.tabs button[data-v="social"]', s.clan, 'badge bc');
    badge('#segBar [data-s="clan"]', s.clan, 'dot bd');
    if (s.tasks !== lastTk) { lastTk = s.tasks; if (s.tasks && TK && $('#v-home') && !$('#v-home').hidden) loadTasks(); } // 20.12.2026: Aufgaben nur neu laden, wenn sich etwas geändert hat
    B.onPoll && B.onPoll(s);
  }
  B.poll = poll;
  setInterval(() => { if (G.S && !document.hidden && !document.documentElement.classList.contains('zz')) poll(); }, 45000); // liegt das Handy nur da (Ruhemodus), wird nicht gefragt // 20.12.2026: 30 → 45 s (Server entlasten)
  document.addEventListener('visibilitychange', () => { if (!document.hidden && G.S) poll(); });
  (B.ready ||= []).push(() => { poll(); loadTasks(); G.renderHome(); });
})();
