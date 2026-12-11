/* 1.20 Beta – Freakcoins (Anzeige oben rechts, Pack kaufen) und Aufgaben (im Home-Bereich). Nur Admin. */
(function () {
  const B = window.BETA, $ = B.$, esc = B.esc, fmtN = B.fmtN;
  const PACK_PRICE = 500, PACK10_PRICE = 4500;

  /* ---------- Freakcoin-Symbol: Münze mit verstörtem Gesicht (Vektor) ---------- */
  if (!document.getElementById('fcDefs')) document.body.insertAdjacentHTML('afterbegin', `<svg id="fcDefs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <radialGradient id="fc-face" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff6c4"/><stop offset=".32" stop-color="#ffd24a"/><stop offset=".72" stop-color="#e3970f"/><stop offset="1" stop-color="#8a5200"/></radialGradient>
    <linearGradient id="fc-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".45" stop-color="#e0a020"/><stop offset=".7" stop-color="#9a5e00"/><stop offset="1" stop-color="#ffd56a"/></linearGradient>
  </defs></svg>`);
  const COIN = `<svg viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="30.5" fill="url(#fc-rim)"/>
    <circle cx="32" cy="32" r="27.5" fill="none" stroke="#9a5e00" stroke-width="2.2" stroke-dasharray="1.6 2.6"/>
    <circle cx="32" cy="32" r="24.5" fill="url(#fc-face)" stroke="#7a4300" stroke-width="1.6"/>
    <path d="M14.5 17.5 28 21.2" stroke="#3d1d00" stroke-width="3" stroke-linecap="round"/>
    <path d="M36.5 19.5 47.5 14.8" stroke="#3d1d00" stroke-width="3" stroke-linecap="round"/>
    <circle cx="22.5" cy="27.5" r="7.2" fill="#fffbe6" stroke="#3d1d00" stroke-width="2"/>
    <circle cx="24.6" cy="28.8" r="2.3" fill="#140800"/>
    <path d="M18.6 31.6c1.5.9 3 .9 4.2.4" stroke="#c0392b" stroke-width=".9" fill="none" opacity=".8"/>
    <circle cx="42" cy="25.8" r="4.4" fill="#fffbe6" stroke="#3d1d00" stroke-width="2"/>
    <path d="M42 25.8m-1.9 0a1.9 1.9 0 1 0 1.9-1.9" stroke="#140800" stroke-width="1.2" fill="none"/>
    <path d="M16.5 37.5Q31 55 48.5 35Q33 45 16.5 37.5z" fill="#2e0f00"/>
    <path d="M18.6 38.4l2.6 3.6 2.4-2.6 2.4 4 2.5-3.2 2.6 3.8 2.8-3.4 2.4 2.6 2.6-3.6 2.4 1.9 3-4.6Q33 44.4 18.6 38.4z" fill="#fffbe6" stroke="#3d1d00" stroke-width=".7" stroke-linejoin="round"/>
    <path d="M30.5 46.2q2.6 9.6 8.6 3.6q-1.8-2.6-.8-4.8z" fill="#ff5f86" stroke="#7a1030" stroke-width=".9"/>
    <path d="M44.5 30.5l3.6 2.6-2.2 2.8 3.4 2.6" stroke="#6b3a00" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    <ellipse cx="21" cy="13.5" rx="8" ry="2.6" fill="#fff" opacity=".55" transform="rotate(-24 21 13.5)"/>
  </svg>`;
  B.coin = (cls = '') => `<span class="fc ${cls}">${COIN}</span>`;
  const amount = n => `<span class="fcv">${B.coin('sm')}${fmtN(n)}</span>`;
  B.amount = amount;

  /* ---------- Kontostand oben rechts ---------- */
  let COINS = null; // { c, inf }
  const setBtn = $('#setBtn');
  if (!$('#coinPill')) {
    const wrap = document.createElement('div'); wrap.className = 'ab-right';
    setBtn.parentNode.insertBefore(wrap, setBtn);
    wrap.innerHTML = `<button class="coinpill" id="coinPill" type="button" aria-label="Freakcoins">${B.coin()}<b id="coinN">…</b></button>`;
    wrap.appendChild(setBtn);
  }
  B.setCoins = c => {
    if (!c) return;
    const prev = COINS; COINS = c;
    $('#coinN').textContent = c.inf ? '∞' : fmtN(c.c);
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
  $('#coinPill').addEventListener('click', () => {
    SFX.play('tap');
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
    renderBuy1(); renderBuy10(); renderOpen10();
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
        if (Date.now() - buyArm10 > 3000) { buyArm10 = Date.now(); buyArm = 0; renderBuy(); SFX.play('tap'); return; }
        buyArm10 = 0; renderBuy();
        G.startOpen({ fetch: () => API.post('/api/pack/buy10'), sumText: n => `10 gekaufte Packs · ${n ? `${n} neue Karte${n > 1 ? 'n' : ''}` : 'keine neuen Karten'}` });
      });
    }
    b.hidden = $('#buyBtn').hidden;
    const armed = Date.now() - buyArm10 < 3000, key = armed ? 'a' : 'n';
    if (b.dataset.k !== key) { b.dataset.k = key; b.innerHTML = armed ? `Sicher? ${amount(PACK10_PRICE)} bezahlen` : `10 Packs kaufen · ${amount(PACK10_PRICE)} <small>−10 %</small>`; }
    b.classList.toggle('armed', armed);
    b.classList.toggle('poor', !canPay(PACK10_PRICE));
  }
  /* ab 1.23 (Test, nur Admin): gesammelte Packs in 10er-Chargen öffnen */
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
    b.hidden = !G.S.admin || k < 2;
    const t = k >= 10 ? '10 Packs öffnen' : `Alle ${k} Packs öffnen`;
    if (b.textContent !== t) b.textContent = t;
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
        if (Date.now() - buyArm > 3000) { buyArm = Date.now(); buyArm10 = 0; renderBuy(); SFX.play('tap'); return; }
        buyArm = 0; renderBuy();
        G.startOpen({ fetch: () => API.post('/api/pack/buy'), sumText: n => `Gekauftes Pack · ${n ? `${n} neue Karte${n > 1 ? 'n' : ''}` : 'keine neuen Karten'}` });
      });
    }
    const free = G.S.test || G.avail() > 0;
    $('#openBtn').hidden = !free;
    b.hidden = free;
    const armed = Date.now() - buyArm < 3000;
    const key = armed ? 'a' : 'n';
    if (b.dataset.k !== key) { b.dataset.k = key; b.innerHTML = armed ? `Sicher? ${amount(PACK_PRICE)} bezahlen` : `Pack kaufen · ${amount(PACK_PRICE)}`; }
    b.classList.toggle('armed', armed);
    b.classList.toggle('poor', !canPay(PACK_PRICE));
  }
  setInterval(() => { if (buyArm && Date.now() - buyArm >= 3000) { buyArm = 0; renderBuy(); } if (buyArm10 && Date.now() - buyArm10 >= 3000) { buyArm10 = 0; renderBuy(); } }, 500);

  /* ---------- Aufgaben ---------- */
  let TK = null, tseg = 'daily';
  function taskCard() {
    let el = $('#taskCard');
    if (!el) {
      $('#stats').insertAdjacentHTML('afterend', `<button class="taskcard" id="taskCard" type="button"></button>`);
      el = $('#taskCard'); el.addEventListener('click', () => { SFX.play('tap'); openTasks(); });
    }
    if (!TK) { el.innerHTML = '<span class="tc-ic">✓</span><span class="tc-t">Aufgaben<small>lädt …</small></span>'; return; }
    const done = TK.daily.filter(x => x.claimed).length, ready = [...TK.daily, ...TK.miles].filter(x => x.have >= x.goal && !x.claimed).length + (TK.clan ? TK.clan.list.filter(x => x.done && !x.claimed && !x.late).length : 0);
    const earned = TK.daily.filter(x => x.claimed).reduce((a, x) => a + x.r, 0);
    el.innerHTML = `<span class="tc-ring" style="--p:${done / TK.daily.length * 100}"><b>${done}/${TK.daily.length}</b></span>
      <span class="tc-t">Aufgaben<small>Heute ${fmtN(earned)} / 1.000 verdient</small></span>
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
      const c = e.target.closest('[data-claim]'); if (!c) return;
      const r = await B.act(c, () => API.post('/api/tasks/claim', { k: c.dataset.claim }));
      if (r) { TK = r.tasks; B.setCoins(r.coins); SFX.play('reveal2'); try { const rc = c.getBoundingClientRect(); FX.burst(rc.left + rc.width / 2, rc.top + rc.height / 2, { n: 40, pal: 'gold', speed: 8 }); } catch { /* egal */ } renderTasks(); taskCard(); B.poll && B.poll(); }
    };
    loadTasks().then(renderTasks);
  }
  B.openTasks = openTasks;
  const ICON = { login: '👋', pack2: '📦', pack4: '📦', swap: '⇄', list: '🏷', deal: '🤝', clan: '🛡', p100: '📦', p500: '📦', c100: '📖', c162: '📖', t50: '⇄', s25: '🏷', d50: '🛡', god: '✨', x3: '✦', cpacks: '📦', donate: '🎁', mpacks: '📦' };
  function row(t, key, extra = '') {
    const ok = t.have >= t.goal, pct = Math.min(100, t.have / t.goal * 100);
    const btn = t.claimed ? '<span class="tk-done">✓</span>' : t.late ? '<span class="muted">zu spät beigetreten</span>'
      : ok ? `<button class="btn small prime" type="button" data-claim="${key}">Abholen</button>` : '';
    return `<div class="tk ${t.claimed ? 'claimed' : ok ? 'ready' : ''}"><span class="tk-ic" aria-hidden="true">${ICON[t.k] || '★'}</span>
      <span class="tk-m"><b>${esc(t.n)}</b><span class="tk-bar"><i style="width:${pct.toFixed(1)}%"></i></span><small>${fmtN(t.have)} / ${fmtN(t.goal)}${extra}</small></span>
      <span class="tk-r">${amount(t.r)}${btn}</span></div>`;
  }
  function renderTasks() {
    const sh = $('#taskSheet'); if (!sh || !TK) return;
    const segs = [['daily', 'Täglich'], ['miles', 'Meilensteine'], ['clan', 'Clan']];
    let body = '';
    if (tseg === 'daily') body = `<p class="tk-note">Neue Aufgaben in ${left(TK.resetIn)} · zusammen bis 1.000 Freakcoins am Tag</p>` + TK.daily.map(t => row(t, 'd:' + t.k)).join('');
    else if (tseg === 'miles') body = `<p class="tk-note">Große Ziele – jedes gibt es nur einmal.</p>` + TK.miles.map(t => row(t, 'm:' + t.k)).join('');
    else body = TK.clan ? `<p class="tk-note">Gemeinsam als Clan – jedes Mitglied bekommt die Belohnung. Neue Woche in ${left(TK.clan.endsIn)}.</p>` + TK.clan.list.map(t => row(t, 'c:' + t.k)).join('')
      : `<div class="clan-none"><p>Clan-Aufgaben gibt es, sobald du in einem Clan bist.</p><button class="btn prime" type="button" id="tkToClan">Zum Clan</button></div>`;
    sh.body.innerHTML = `<div class="rk-head"><h2>Aufgaben</h2></div>
      <div class="seg">${segs.map(([k, n]) => `<button type="button" data-tseg="${k}" aria-selected="${k === tseg}">${n}${dot(k)}</button>`).join('')}</div>${body}`;
    const go = $('#tkToClan'); if (go) go.onclick = () => { sh.hidden = true; B.gotoClan && B.gotoClan(); };
  }
  function dot(k) {
    const n = k === 'daily' ? TK.daily.filter(x => x.have >= x.goal && !x.claimed).length : k === 'miles' ? TK.miles.filter(x => x.have >= x.goal && !x.claimed).length
      : TK.clan ? TK.clan.list.filter(x => x.done && !x.claimed && !x.late).length : 0;
    return n ? `<i class="dot"></i>` : '';
  }

  /* ---------- Einhängen ---------- */
  const origHome = G.onHome;
  G.onHome = () => { origHome && origHome(); renderBuy(); if (!$('#taskCard')) { taskCard(); } };
  const origPack = G.onPack;
  G.onPack = (res, src) => { origPack && origPack(res, src); if (res.coins) setTimeout(() => B.setCoins(res.coins), 900); setTimeout(loadTasks, 1200); };

  /* Rote Punkte: Aufgaben, Markt, Clan */
  function badge(sel, n, cls = 'badge') {
    const host = document.querySelector(sel); if (!host) return;
    let b = host.querySelector('.' + cls.split(' ').join('.')); if (!b) { host.insertAdjacentHTML('beforeend', `<i class="${cls}"></i>`); b = host.querySelector('.' + cls.split(' ').join('.')); }
    b.hidden = !n; b.textContent = n > 9 ? '9+' : n;
  }
  B.badge = badge;
  async function poll() {
    let s; try { s = await API.get('/api/beta/summary'); } catch { return; }
    B.setCoins(s.coins);
    badge('.tabs button[data-v="home"]', s.tasks, 'badge bb');
    badge('.tabs button[data-v="market"]', s.market, 'badge bb');
    badge('.tabs button[data-v="social"]', s.clan, 'badge bc');
    badge('#segBar [data-s="clan"]', s.clan, 'dot bd');
    if (s.tasks && TK && $('#v-home') && !$('#v-home').hidden) loadTasks();
    B.onPoll && B.onPoll(s);
  }
  B.poll = poll;
  setInterval(() => { if (G.S && !document.hidden) poll(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && G.S) poll(); });
  (B.ready ||= []).push(() => { poll(); loadTasks(); G.renderHome(); });
})();
