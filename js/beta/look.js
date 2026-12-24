/* 23.12.2026 – neues Aussehen, Teil 2 (nur Admin). Baut Startseite, Pack-Ansicht, Aufgaben-Übersicht, Album-Filter und XP-Trees um.
   Es kommen keine neuen Server-Abfragen dazu: alles nutzt die Daten, die die anderen Module schon geladen haben. */
(function () {
  const B = window.BETA, G = window.G, $ = B.$, esc = B.esc, fmtN = B.fmtN, H = document.documentElement;
  H.classList.add('look');
  const ic = (d, x = '') => `<svg class="li-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${x}>${d}</svg>`;
  const I = {
    task: ic('<rect x="5" y="4.5" width="14" height="16" rx="3"/><path d="M9 4.500V3h6v1.500M8.600 12.500l2.300 2.300 4.500-4.600"/>'), day: ic('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>'),
    mile: ic('<path d="M6 21V4h11l-2.500 4L17 12H6"/>'), clan: ic('<path d="M12 3 5 6v5c0 4.500 3 8 7 10 4-2 7-5.500 7-10V6z"/>'), gold: ic('<circle cx="12" cy="14.500" r="6"/><path d="M8.500 9.600 6 3h4l2 4 2-4h4l-2.500 6.600"/>'),
    event: ic('<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500"/>'), flt: ic('<path d="M4 6h16M7 12h10M10 18h4"/>'), back: ic('<path d="M15 5l-7 7 7 7"/>'), lock: ic('<rect x="6" y="11" width="12" height="9" rx="2.500"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>'),
    sent: ic('<path d="M21 4 3.500 11l6.500 2.800L13 20.500z"/><path d="M10 13.800 21 4"/>'), star: ic('<path d="M12 3.500l2.500 5.200 5.700.700-4.200 3.900 1.100 5.700L12 16.200 6.900 19l1.100-5.700-4.200-3.900 5.700-.700z"/>'), card: ic('<rect x="6" y="3.500" width="12" height="17" rx="2.200"/><path d="M9 14.500h6M9 7h6v4.500H9z"/>'), info: ic('<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 8v.100"/>')
  };

  /* ================= Welche Seite ist offen (für Schleier, schwebende Knöpfe) ================= */
  const curTab = () => (document.querySelector('.tabs button[aria-current="page"]') || {}).dataset?.v || 'home';
  const setV = v => { H.dataset.view = v || curTab(); };
  document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return; if (b.dataset.v === 'home' || det) closeDet(); setV(b.dataset.v); fltClose(); });
  let scr = false, st = 0; addEventListener('scroll', () => { if (scrollY > 0) { if (!st) H.classList.add('scrl'); clearTimeout(st); st = setTimeout(() => { st = 0; H.classList.remove('scrl'); }, 180); } /* beim Scrollen ruht der Hintergrund */ const s = scrollY > 6; if (s !== scr) { scr = s; H.classList.toggle('scr', s); } }, { passive: true });

  /* ================= Startseite: eine Kachel mit allen Packs der Gen, darunter Level + Vitrine ================= */
  const hv = $('#v-home'); let det = false, sig = '';
  hv.insertAdjacentHTML('beforeend', `<div id="lkHome"><div class="lk-tile lk-packs"><div class="lk-gen" id="lkGen"></div><div class="lk-row" id="lkRow"></div></div>
    <div class="lk-two"><button type="button" class="lk-card" id="lkLv"></button><div class="lk-card" id="lkVit"></div></div></div>
    <div id="lkTop"><button type="button" class="lk-back" id="lkBack" aria-label="Zurück">${I.back}</button><b id="lkName"></b><button type="button" class="lk-own" id="lkOwn" aria-label="Alle Karten im Album ansehen"></button></div><div class="lk-strip" id="lkStrip"></div><div id="lkBuy"></div>`);
  hv.querySelector('.pack-spot').insertAdjacentHTML('beforeend', '<button type="button" id="lkQ" aria-label="Wahrscheinlichkeiten ansehen">?</button><span id="lkW" hidden>Gratis in <b></b></span><div id="lkOpen"></div>');
  const g2 = () => (B.gen && B.gen.eco && B.gen.id() > 1 ? B.gen.state() : null);
  function packs() { // [Seite, Name, Zustand, bereit?, HTML]
    const S = G.S, L = [], g = g2(), Go = B.goldState && B.goldState(), P = B.promoState && B.promoState(), D = B.docks || {};
    if (!g) {
      if (P) L.push([-1, 'Promo', P.ready ? 'gratis bereit' : P.bonus ? `${P.bonus} vom Slot` : `in ${P.wait.replace(' Std ', ':').replace(' Min', '')}${/Std/.test(P.wait) ? ' Std' : ' Min'}`, P.ready || P.bonus > 0]);
      const n = S.test ? '∞' : G.avail(); L.push([0, 'Normal', n ? `${n} bereit` : `in ${($('#timer b, #timer strong:last-of-type') || {}).textContent || '…'}`, !!n]);
      if (Go) L.push([1, 'Gold', !Go.unlocked ? `${Go.have} / ${Go.total}` : Go.free ? `${Go.free} gratis` : B.pf(Go.price), Go.unlocked && Go.free > 0, !Go.unlocked]);
    } else {
      const E = g.eco, lock = E && E.open === false;
      L.push([0, 'Normal', lock ? `${E.crowns} / ${E.crownsNeed} Kronen` : g.bonus ? `${g.bonus} geschenkt` : E ? `${B.pf(E.buy)}` : `${g.n} bereit`, g.bonus > 0, lock]);
      if (Go && E) L.push([1, 'Gold', !E.unlocked ? `${E.have} / ${E.need}` : E.gfree ? `${E.gfree} gratis` : E.goldS ? `${B.pf(E.goldS)} Silber` : B.pf(E.gold), E.gfree > 0, !E.unlocked]);
    }
    return L;
  }
  function packPic(p) {
    const g = g2(), cov = g ? B.gen.cover() : null;
    if (p === -1) return G.packHTML('promo', B.promoPack ? B.promoPack() : null);
    return G.packHTML(p === 1 ? 'gold' : '', cov ? { cover: cov } : null);
  }
  function home() {
    if (!G.S || hv.hidden) return;
    const gp = $('#genPick'), slot = $('#lkGen'); if (gp && gp.parentNode !== slot) slot.appendChild(gp);
    if (!det) {
      const L = packs(), s = `${B.gen && B.gen.id ? B.gen.id() : 1}|${L.map(x => x[0]).join()}|${(B.gen && B.gen.cover && B.gen.cover()) || ''}|${(G.pack || {}).cover}|${(G.pack || {}).promo}`, row = $('#lkRow');
      if (s !== sig) { sig = s; row.className = 'lk-row n' + L.length; row.innerHTML = L.map(([p, n]) => `<button type="button" class="lk-p p${p}" data-lp="${p}" aria-label="${n}-Pack ansehen"><span class="lk-pk">${packPic(p)}</span><b>${n}</b><small></small></button>`).join(''); const g = g2(); if (g && G.gtHTML) row.querySelectorAll('.p-gt').forEach(t => { t.innerHTML = G.gtHTML(B.gen.name(), `Gen. ${B.gen.id()}`); }); }
      L.forEach(([p, , t, hot, lock]) => { const b = row.querySelector(`[data-lp="${p}"]`); if (!b) return; const m = b.querySelector('small'); if (m.textContent !== t) m.textContent = t; b.classList.toggle('hot', !!hot); b.classList.toggle('lock', !!lock); });
    }
    lvTile(); vitTile(); if (det) buyBox();
  }
  $('#lkRow').addEventListener('click', e => { const b = e.target.closest('[data-lp]'); if (b) openDet(+b.dataset.lp); });
  function lvTile() {
    const E = B.econE && B.econE(), L = E && E.level, el = $('#lkLv'); el.hidden = !L; if (!L) return;
    const pct = L.next ? Math.min(100, (L.xp - L.cur) / (L.next - L.cur) * 100) : 100, pts = Math.max(0, L.pts), k = `${L.lv}|${pct.toFixed(0)}|${pts}|${L.open.length}`; if (el.dataset.k === k) return; el.dataset.k = k;
    el.innerHTML = `<span class="lk-ring" style="--p:${pct.toFixed(1)}"><b>${L.lv}</b></span><b>Level</b><small>${pts ? `${pts} Skillpunkt${pts > 1 ? 'e' : ''} frei` : 'Skilltree öffnen'}</small>${L.open.length ? '<i class="lk-dot">!</i>' : ''}`;
  }
  $('#lkLv').addEventListener('click', () => { SFX.play('tap'); document.querySelector('.tabs button[data-v="profile"]').click(); goPf('x'); });
  function vitTile() {
    const V = B.vitState && B.vitState(), el = $('#lkVit'); el.hidden = !(V && V.ok); if (!V || !V.ok) return;
    const can = V.live >= 1, k = `${V.rate}|${can}`; if (el.dataset.k === k) return; el.dataset.k = k;
    el.innerHTML = `<button type="button" class="lk-vt" data-vo aria-label="Vitrine öffnen"><span class="lk-vn">${B.coin()}<b class="vp-n">${Math.floor(V.live).toLocaleString('de-DE')}</b></span><b>Vitrine</b><small>${V.rate ? `+${B.pf(V.rate)} pro Tag` : 'noch leer'}</small></button>${V.rate ? `<button type="button" class="btn small prime" data-vc ${can ? '' : 'disabled'}>Abholen</button>` : ''}`;
  }
  $('#lkVit').addEventListener('click', e => { const c = e.target.closest('[data-vc]'); if (c) { B.vitClaim(c); return; } SFX.play('tap'); B.openVitrine(); });
  B.onVit = vitTile; B.onEcon = lvTile;

  /* ---------- Pack-Ansicht: großes Pack, oben eine Reihe mit den Karten daraus, darunter die Knöpfe ---------- */
  const pg = () => (window.GP ? GP.page() : 0), rnd = L => L[Math.floor(Math.random() * L.length)], EX = {};
  function strip(page) { // vier Beispiele aus dem Pack – nie Kronen, Diamant oder noch seltener
    const g = g2(), own = c => (G.S.col[c.id] || 0) > 0, L = g ? [...B.gen.cards()] : page === -1 ? G.promos.filter(c => c.rarity !== 'k1' && c.rarity !== 'k2') : page === 1 ? [...G.cards, ...G.promos.filter(c => !c.excl)] : [...G.cards];
    $('#lkName').textContent = `${page === -1 ? 'Promo-Pack' : page === 1 ? 'Gold-Pack' : 'Normales Pack'}`; $('#lkOwn').textContent = `${L.filter(own).length} / ${L.length}`;
    const key = `${g ? B.gen.id() : 1}|${page}`;
    if (!EX[key]) { // je eine Karte aus vier verschiedenen Seltenheiten, sonst auffüllen
      const want = g ? (page === 1 ? ['x2', 's4', 'x3', 's5'] : ['s1', 'x1', 's1', 'x1']) : page === -1 ? ['x4', 'x5', 'x4', 'x4'] : page === 1 ? ['s5', 'x3', 'x5', 'x4'] : ['s3', 'x2', 's4', 's5'];
      const pool = g || page !== 0 ? L : G.cards, out = []; want.forEach(r => { const c = pool.filter(x => x.rarity === r && !out.includes(x) && !(x.lim > 0) && !x.excl); if (c.length) out.push(rnd(c)); });
      EX[key] = out;
    }
    const el = $('#lkStrip'); if (el.dataset.k === key && el.firstChild) return; el.dataset.k = key;
    el.innerHTML = EX[key].map(c => `<button class="slotc" type="button" data-id="${c.id}" aria-label="${esc(G.cname(c))} ansehen">${G.draw(c, 'mini')}</button>`).join('');
  }
  $('#lkStrip').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) G.openViewer(+b.dataset.id); });
  $('#lkOwn').addEventListener('click', () => { const g = g2(); document.querySelector('.tabs button[data-v="album"]').click(); if (B.setGenF) B.setGenF(g ? String(B.gen.id()) : '1'); });

  /* Kaufen und Öffnen: ein großer Knopf, darunter 10 / 100 / 1000, darunter die Wahrscheinlichkeiten.
     Geschenkte Packs gehen immer zuerst weg – ohne eigenen Knopf. */
  const NOTE = { 10: '', 100: 'beste 10', 1000: 'max. Promo' }, SY = { s1: '★', s2: '★★', s3: '★★★', s4: '★★★★', x1: '✦', x2: '✦✦', x3: '✦✦✦', gold: 'Gold', des: 'Design', promo: 'Promo', xmas: 'Weihnachten', crown: 'Krone', god: 'God Pack', bh: '1 von 5', one: '1 von 1', trio: 'Trilogie' };
  const pct = x => (x >= .0005 ? (x * 100).toLocaleString('de-DE', { maximumFractionDigits: x >= .1 ? 0 : x >= .01 ? 1 : 2 }) + ' %' : '1 : ' + fmtN(Math.round(1 / x)));
  let ar = 0, arT = 0;
  function model(p) {
    const S = G.S, g = g2(), Go = B.goldState && B.goldState(), P = B.promoState && B.promoState(), N = (B.k1k || B.vip)() ? [1, 10, 100, 1000] : [1, 10, 100];
    const make = (o) => { // o: free, price(n) → [Betrag, Münze], open(n, frei)
      const b = n => { const fr = o.free >= n && n < 1000, [m, c] = o.price(n); return { n, free: fr, m, c, can: fr || (c === 's' ? (B.getCoins() || {}).inf || (B.w2 && B.w2().s >= m) : B.canPay(m)), fn: () => o.open(n, fr) }; };
      const L = N.map(b); return { main: L[0], row: L.slice(1), free: o.free, odds: o.odds, gold: o.gold, wait: o.wait };
    };
    if (p === -1) { if (!P) return null; const n = Math.min(10, P.bonus), o = P.odds || {};
      return { promo: P, main: P.ready ? { n: 1, free: 1, t: 'Tages-Pack öffnen', s: 'gratis', can: 1, fn: () => B.promoOpen('daily') } : P.bonus ? { n: 1, free: 1, t: 'Pack öffnen', s: `geschenkt · noch ${fmtN(P.bonus)}`, can: 1, fn: () => B.promoOpen('bonus') } : { n: 1, off: 1, t: `Nächstes in ${P.wait}`, s: 'jeden Tag ein Pack gratis' },
        row: n > 1 ? [{ n: 10, free: 1, t: `${n} Packs`, can: 1, fn: () => B.promoOpen('bonus10') }] : [], odds: { promo: o.promo, xmas: o.xmas, des: o.des, crown: o.crown, bh: o.bh, one: o.one, trio: o.trio } }; }
    if (!g && p === 0) { const pr = B.packBuy && B.packBuy.price; if (!pr) return null; const free = S.test ? Infinity : G.avail();
      return make({ free, price: n => [pr[n], 'b'], odds: Go && Go.nodds, wait: free ? '' : ($('#timer b, #timer strong:last-of-type') || {}).textContent, open: (n, f) => { if (!f) B.packBuy[n](); else if (n === 1) $('#openBtn').click(); else if (n === 10) $('#open10Btn').click(); else G.startOpen({ fetch: () => API.post('/api/open10', { n: 100 }), sumText: k => `Beste 10 aus 100 geschenkten Packs · ${k ? `${k} neue Karte${k > 1 ? 'n' : ''}` : 'keine neuen Karten'}` }); } }); }
    if (!g) { if (!Go) return null; if (!Go.unlocked) return { lock: [`Sammle alle ${Go.total} Karten des Sets, dann ist das Gold-Pack frei.`, Go.have, Go.total], odds: Go.odds };
      return make({ gold: 1, free: Go.free, price: n => [Go.price * n, 'b'], odds: Go.odds, open: (n, f) => (f ? B.goldFree(n) : B.goldBuy(n)) }); }
    const E = g.eco, O = E.odds || {}; const go = (n, f) => { if (p === 1) H.classList.add('gpk'); B.gen.open(n, p === 1, f); };
    if (p === 0) return E.open === false ? { lock: [E.crownsNeed === 1 ? 'Ziehe erst eine Kronen-Karte aus Gen 1.' : `Ziehe erst ${E.crownsNeed} verschiedene Kronen-Karten aus Gen 1.`, E.crowns, E.crownsNeed], odds: O.n } : make({ free: g.bonus || 0, price: n => [E.buy * n, 'b'], odds: O.n, open: go });
    if (!E.unlocked) { const m = E.gfree ? make({ gold: 1, free: E.gfree, price: n => [E.gold * n, 'b'], open: go }) : {}; return { main: m.main, row: (m.row || []).filter(x => x.free), free: E.gfree, gold: 1, lock: [`Sammle alle ${E.need} Karten aus dem normalen ${B.gen.name()}-Pack.`, E.have, E.need], odds: O.g }; }
    return make({ gold: 1, free: E.gfree || 0, price: n => (E.goldS ? [E.goldS * n, 's'] : [E.gold * n, 'b']), odds: O.g, open: go });
  }
  function btn(x, M, big) {
    const a = ar === x.n && Date.now() - arT < 3000, nm = M.gold ? 'Gold-Pack' : 'Pack';
    const t = x.t || (big ? (x.free ? `${nm} öffnen` : `${nm} kaufen`) : `${fmtN(x.n)} Packs`), s = a ? 'Nochmal tippen' : x.s || (x.free ? (big ? `geschenkt · noch ${M.free === Infinity ? '∞' : fmtN(M.free)}` : 'Geschenkte öffnen') : B.cm(x.m, x.c));
    return `<button type="button" class="${big ? 'cta ' : ''}lb${x.free ? ' fr' : ''}${a ? ' armed' : ''}${x.can || x.off ? '' : ' poor'}" data-lb="${x.n}"${x.off ? ' disabled' : ''}><b>${a ? 'Sicher?' : t}</b><span>${s}</span>${NOTE[x.n] && !a ? `<i>${NOTE[x.n]}</i>` : ''}</button>`;
  }
  let bSig = '', ODD = null;
  const put = (el, h) => { if (el.lkH !== h) { el.lkH = h; el.innerHTML = h; } };
  function buyBox() {
    if (!det || !G.S) return; const M = model(pg()), el = $('#lkBuy'), op = $('#lkOpen'), w = $('#lkW'); if (!M) { put(el, ''); put(op, ''); $('#lkQ').hidden = true; w.hidden = true; return; }
    ODD = Object.entries(M.odds || {}).filter(([k, v]) => v > 0 && SY[k]).sort((a, b) => b[1] - a[1]); $('#lkQ').hidden = !ODD.length;
    put(op, M.main ? btn(M.main, M, true) : '');
    const pp = M.promo ? `<div class="lb-pp"><span>${[...Array(10)].map((_, i) => `<i class="${i < M.promo.bar ? 'on' : ''}"></i>`).join('')}</span><small>${M.promo.guar ? 'Nächstes Tages-Pack: garantiert Promo' : `Noch ${10 - M.promo.bar} Tages-Packs bis zur garantierten Promo`}</small></div>` : '';
    put(el, `${M.lock ? `<div class="lb-lock"><b>${M.lock[0]}</b><i style="--p:${Math.min(100, M.lock[1] / Math.max(1, M.lock[2]) * 100).toFixed(1)}%"></i><small>${M.lock[1]} / ${M.lock[2]}</small></div>` : ''}<div class="lb-row">${pp}${(M.row || []).map(x => btn(x, M)).join('')}</div>`);
    w.hidden = !M.wait; if (M.wait) { const b = w.querySelector('b'); if (b.textContent !== M.wait) b.textContent = M.wait; }
  }
  $('#lkQ').addEventListener('click', e => { e.stopPropagation(); SFX.play('tap'); const s = B.sheet('odSheet'); s.body.innerHTML = `<h3>Wahrscheinlichkeiten</h3><p class="cs-sub">${pg() === -1 ? 'Pro Promo-Pack' : pg() === 1 ? (g2() ? 'Für die besondere fünfte Karte' : 'Pro Gold-Pack') : 'Chance, dass mindestens eine im Pack ist'}</p><div class="od-g">${(ODD || []).map(([k, v]) => `<div><b>${SY[k]}</b><span>${pct(v)}</span></div>`).join('')}</div>`; s.hidden = false; });
  function press(n) {
    if (G.opening) return; const M = model(pg()); if (!M) return; const x = [M.main, ...(M.row || [])].find(q => q && q.n === n);
    if (!x || x.off) { SFX.play('tap'); if (M.lock) G.toast(M.lock[0]); return; }
    if (!x.can) { G.toast(x.c === 's' ? 'Nicht genug Silber' : 'Nicht genug Freakcoins'); return; }
    if (!x.free && !(n <= 10 && B.small(x.m, x.c)) && !(ar === n && Date.now() - arT < 3000)) { ar = n; arT = Date.now(); SFX.play('tap'); buyBox(); setTimeout(buyBox, 3050); return; }
    ar = 0; x.fn(); buyBox();
  }
  hv.addEventListener('click', e => { const b = e.target.closest('[data-lb]'); if (b) press(+b.dataset.lb); });
  addEventListener('click', e => { if (det && e.target.closest('#gpPager .pack')) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); // geöffnet wird nur über den Knopf, nicht über das Pack

  /* Alles auf einen Blick: Pack so groß, wie Platz ist; was auf den Bildschirm passt, lässt sich nicht verschieben */
  const tabs = document.querySelector('.tabs'), mainE = document.querySelector('main');
  const lim = () => { const r = tabs.getBoundingClientRect(); return r.height ? r.top : innerHeight - 60; };
  function fit() {
    if (hv.hidden) return; const L = lim();
    if (!det) { const h = $('#lkHome'); H.style.setProperty('--hh', Math.max(380, Math.round(L - 12 - (h.getBoundingClientRect().top + scrollY))) + 'px'); return; }
    const sp = hv.querySelector('.pack-spot'), pk = $('#homePack .pack'), q = pk && pk.offsetWidth ? pk.offsetHeight / pk.offsetWidth : 1.7;
    const h = Math.max(230, L - 12 - $('#lkBuy').offsetHeight - 10 - (sp.getBoundingClientRect().top + scrollY));
    H.style.setProperty('--dph', Math.round(h) + 'px'); H.style.setProperty('--dpw', Math.max(110, Math.min(sp.clientWidth * .8, 380, (h - 46) / q)).toFixed(1) + 'px');
  }
  /* Passt alles auf den Bildschirm, wird das Verschieben per Finger abgefangen. Die Seite bleibt dabei absichtlich „scrollbar hoch“:
     overflow:hidden ließ iOS die untere Leiste um die Höhe der Statusleiste nach oben schieben (schwarzer Balken darunter). */
  let fx = false, own = false;
  const lockS = () => { const f = mainE.getBoundingClientRect().bottom + scrollY <= (window.visualViewport ? Math.max(innerHeight, visualViewport.height) : innerHeight) + 4; if (f === fx) return; fx = f; H.classList.toggle('lk-fix', f); (f ? document.addEventListener : document.removeEventListener).call(document, 'touchmove', hold, { passive: false }); if (f) scrollTo(0, 0); };
  const hold = e => { if (!own && e.cancelable && e.touches.length === 1) e.preventDefault(); };
  document.addEventListener('touchstart', e => { own = false; if (!fx) return; for (let x = e.target; x && x !== document.body && x.nodeType === 1; x = x.parentElement) { if (x.matches('.sheet,#op,#login,input,textarea,select,[contenteditable]')) { own = true; return; } if (x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1) { const c = getComputedStyle(x); if (/auto|scroll/.test(c.overflowX + c.overflowY)) { own = true; return; } } } }, { passive: true });
  addEventListener('scroll', () => { if (fx && scrollY > 0 && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName)) scrollTo(0, 0); }, { passive: true });
  const refit = () => { fit(); lockS(); }; addEventListener('resize', refit); if (window.visualViewport) visualViewport.addEventListener('resize', refit);
  if (window.ResizeObserver) { const ro = new ResizeObserver(refit); ro.observe(mainE); const pr = document.createElement('i'); pr.style.cssText = 'position:fixed;top:0;bottom:0;left:0;width:0;visibility:hidden;pointer-events:none'; document.body.appendChild(pr); new ResizeObserver(refit).observe(pr); }
  [100, 400, 1500, 4000].forEach(t => setTimeout(refit, t)); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(refit, 300); });

  function openDet(p) {
    det = true; H.classList.add('lk-det'); SFX.play('tap'); scrollTo(0, 0); G.renderHome();
    if (window.GP) { GP.set(-(p + 1) * GP.w()); GP.snap(p); } strip(p); buyBox(); fit();
  }
  function closeDet() { if (!det) return; det = false; H.classList.remove('lk-det'); $('#lkStrip').innerHTML = ''; if (window.GP && GP.page() !== 0) GP.snap(0); home(); fit(); }
  $('#lkBack').addEventListener('click', () => { SFX.play('tap'); closeDet(); scrollTo(0, 0); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && det && !document.querySelector('.sheet:not([hidden])')) closeDet(); });
  B.onPage = p => { if (det) { ar = 0; strip(p); buyBox(); fit(); } };
  const opE = $('#op'); if (opE) new MutationObserver(() => { H.classList.toggle('op-vis', !opE.hidden); if (opE.hidden && det) { $('#lkStrip').dataset.k = ''; strip(pg()); buyBox(); } }).observe(opE, { attributes: true, attributeFilter: ['hidden'] }); // Zähler nach dem Öffnen
  const oh = G.onHome; G.onHome = () => { oh && oh(); home(); if (!H.style.getPropertyValue('--hh')) fit(); };

  /* ================= Aufgaben: ein Knopf unten rechts, alles in einer Übersicht ================= */
  document.body.insertAdjacentHTML('beforeend', `<button type="button" id="lkFab" class="lk-fab" aria-label="Aufgaben">${I.task}<i hidden></i></button>`);
  const fab = $('#lkFab'); fab.addEventListener('click', () => { SFX.play('tap'); B.openTasks(); });
  let sel = 'daily';
  function stats() {
    const T = B.tasksState && B.tasksState(), Go = B.goldState && B.goldState(), X = B.xmasState && B.xmasState(), L = [];
    const n = (l, r) => ({ d: l.filter(x => x.claimed).length, n: l.length, r: l.filter(r).length });
    if (T) { L.push(['daily', 'Täglich', I.day, n(T.daily, x => x.have >= x.goal && !x.claimed)], ['miles', 'Ziele', I.mile, n(T.miles, x => x.have >= x.goal && !x.claimed)], ['clan', 'Clan', I.clan, T.clan ? n(T.clan.list, x => x.done && !x.claimed && !x.late) : { d: 0, n: 0, r: 0 }]); }
    if (Go) L.push(['gold', 'Gold', I.gold, n(Go.tasks, x => Go.unlocked && x.have >= x.goal && !x.claimed)]);
    if (X && (X.active || X.xpack)) { const s = n(X.tasks, x => x.unlocked && !x.claimed && x.prog >= x.goal); s.r += X.xpack ? 1 : 0; L.push(['event', 'Event', I.event, s]); }
    return L;
  }
  function fabN() { const n = stats().reduce((a, x) => a + x[3].r, 0), i = fab.querySelector('i'); const t = n > 99 ? '99+' : String(n); if (i.textContent !== t) { i.hidden = !n; i.textContent = t; } }
  B.onDock = () => { fabN(); hub(); };
  const sh = () => $('#taskSheet');
  function hub() { // Kacheln oben im Aufgaben-Fenster
    const s = sh(); if (!s || s.hidden) return; const p = s.querySelector('.panel'), body = s.querySelector('.sh-body');
    let h = p.querySelector('.tkh'); if (!h) { body.insertAdjacentHTML('beforebegin', '<div class="tkh"></div>'); body.insertAdjacentHTML('afterend', '<div class="tkh2"></div>'); h = p.querySelector('.tkh');
      h.addEventListener('click', e => { const b = e.target.closest('[data-hub]'); if (b) { SFX.play('tap'); pickHub(b.dataset.hub); return; } const a = e.target.closest('[data-hall]'); if (a) claimAll(a); }); }
    const L = stats(), ready = L.reduce((a, x) => a + x[3].r, 0) - ((B.xmasState && B.xmasState() || {}).xpack ? 1 : 0);
    h.innerHTML = `<h3>Aufgaben</h3><div class="tkh-g n${L.length}">${L.map(([k, n, i, s]) => `<button type="button" class="tkh-t t-${k}${k === sel ? ' on' : ''}" data-hub="${k}" aria-pressed="${k === sel}">${i}<b>${n}</b><small>${s.n ? `${s.d} / ${s.n}` : '–'}</small>${s.r ? `<i>${s.r}</i>` : ''}</button>`).join('')}</div>${ready > 1 ? `<button type="button" class="btn wide prime" data-hall>Alles abholen · ${ready}</button>` : ''}`;
    const ext = sel === 'gold' || sel === 'event'; body.hidden = ext; p.querySelector('.tkh2').hidden = !ext;
  }
  function pickHub(k) {
    sel = k; const s = sh(), h2 = s.querySelector('.tkh2');
    if (k === 'gold') B.goldTasks(); else if (k === 'event') B.xmasOpen(); else { if (h2) h2.innerHTML = ''; const b = s.querySelector(`.sh-body [data-tseg="${k}"]`); if (b) b.click(); }
    hub(); s.querySelector('.panel').scrollTop = 0;
  }
  const s0 = B.sheet; /* Gold- und Event-Aufgaben zeichnen in dasselbe Fenster statt in ein eigenes */
  B.sheet = (id, cls) => {
    const s = sh(); if ((id === 'gpTasks' || id === 'xmSheet') && s && !s.hidden) { const el = s.querySelector('.tkh2'); if (el) { setTimeout(hub, 0); return { body: el, get hidden() { return s.hidden; }, set hidden(v) { if (v) s.hidden = true; }, querySelector: q => el.querySelector(q) }; } }
    return s0(id, cls);
  };
  const ot = B.openTasks; B.openTasks = seg => { sel = seg || 'daily'; ot(sel); hub(); };
  const lt = B.loadTasks; B.loadTasks = async () => { await lt(); fabN(); hub(); };
  async function claimAll(btn) {
    btn.disabled = true; const T = B.tasksState(), Go = B.goldState(), X = B.xmasState && B.xmasState(), K = []; let n = 0, r = null; const cards = [];
    if (T) { T.daily.forEach(t => t.have >= t.goal && !t.claimed && K.push('d:' + t.k)); T.miles.forEach(t => t.have >= t.goal && !t.claimed && K.push('m:' + t.k)); if (T.clan) T.clan.list.forEach(t => t.done && !t.claimed && !t.late && K.push('c:' + t.k)); }
    try {
      for (const k of K) { btn.textContent = `Hole ab … ${n + 1}`; r = await API.post('/api/tasks/claim', { k }); n++; cards.push(...(r.cards || [])); }
      let gg = 0, xx = 0; if (Go && Go.unlocked) for (const t of Go.tasks) if (t.have >= t.goal && !t.claimed) { await API.post('/api/gold/claim', { task: t.id }); n++; gg++; }
      if (X && X.active) for (const t of X.tasks) if (t.unlocked && !t.claimed && t.prog >= t.goal) { const q = await API.post('/api/xmas/claim', { id: t.id }); if (q.me) G.setMe(q.me); n++; xx++; }
      if (gg) await B.goldLoad(); if (xx) await B.xmasLoad();
    } catch (e) { G.toast(e.message); }
    if (r) B.setCoins(r.coins); if (n) { SFX.play('reveal2'); G.toast(`${n} Belohnungen abgeholt`); } if (cards.length && B.ccShow) B.ccShow(cards);
    await B.loadTasks(); if (sel === 'gold' || sel === 'event') pickHub(sel); else { const b = sh().querySelector(`.sh-body [data-tseg="${sel}"]`); if (b) b.click(); } G.renderHome(); B.poll && B.poll();
  }

  /* ================= Album: Filter schwebt unten rechts ================= */
  const av = $('#v-album');
  av.insertAdjacentHTML('beforeend', `<button type="button" id="lkFlt" class="lk-fab" aria-label="Filter">${I.flt}<i hidden></i></button><div id="lkFp" class="lk-fp" hidden><div class="fg" data-g="st"><h4>Anzeigen</h4></div><div class="fg"><h4>Nur diese Karten</h4></div><div class="fg" data-g="gen"><h4>Gen</h4></div><div class="fg"><h4>Sortieren</h4></div><div class="fp-b"><button type="button" class="btn" data-fr>Zurücksetzen</button><button type="button" class="btn prime" data-fx>Fertig</button></div></div>`);
  const fp = $('#lkFp'), fg = fp.querySelectorAll('.fg');
  const mv = (el, to) => { if (el && el.parentNode !== to) to.appendChild(el); };
  function place() { mv($('#albChips'), fg[0]); mv(document.querySelector('.albq .sortrow') || fp.querySelector('.fg:nth-child(2) .sortrow'), fg[1]); mv($('#albSort'), fg[3]); if (!$('#albGenF')) return; mv($('#albGenF'), fg[2]); }
  place();
  function fltClose() { if (!fp.hidden) { fp.hidden = true; H.classList.remove('flt-on'); } }
  $('#lkFlt').addEventListener('click', () => { SFX.play('tap'); place(); fp.hidden = !fp.hidden; H.classList.toggle('flt-on', !fp.hidden); });
  const active = () => [...fp.querySelectorAll('[aria-pressed="true"]')].filter(b => !b.hidden && !['all', 'nr'].includes(b.dataset.f || b.dataset.s || b.dataset.gf || '')).length;
  function fltN() { const n = active(), i = $('#lkFlt i'); i.hidden = !n; i.textContent = n; }
  fp.addEventListener('click', e => {
    if (e.target.closest('[data-fx]')) { fltClose(); return; }
    if (e.target.closest('[data-fr]')) { const c = q => { const b = fp.querySelector(q); if (b) b.click(); }; c('[data-f="all"]:not([aria-pressed="true"])'); c('[data-xf][aria-pressed="true"]'); c('[data-gf="all"]:not([aria-pressed="true"])'); c('[data-s="nr"]:not([aria-pressed="true"])'); }
    setTimeout(fltN, 0);
  });
  document.addEventListener('click', e => { if (!fp.hidden && !e.target.closest('#lkFp,#lkFlt')) { fltClose(); } });
  /* Suche und Filter gelten auch für Promo-, Kronen- und First-Edition-Reihen */
  const aa = window.ALB_AFTER; window.ALB_AFTER = () => {
    aa && aa(); place(); fltN();
    const ld = $('#albLad'); if (ld && G.promos && !ld.querySelector('.sp')) { const all = G.promos.length, got = G.promos.filter(c => (G.S.col[c.id] || 0) > 0).length; ld.insertAdjacentHTML('beforeend', `<div class="lad sp"><span>Special</span><span class="bar"><b style="--w:${all ? got / all * 100 : 0}%"></b></span><span>${got}/${all}</span></div>`); }
    const f = window.ALB_F ? ALB_F() : 'all', on = window.ALB_ON && ALB_ON(), SEC = { crown: 'crown-h', promo: 'promo-h', xmas: 'xmas-h', design: 'excl-h', clan: 'clan-h', fe: 'fe-h', lim: 'one-h' }, xf = window.ALB_XF ? ALB_XF() : '';
    document.querySelectorAll('#albPromo > .alb-grid').forEach(gr => { let n = 0; const h0 = gr.previousElementSibling, full = f === 'all' && xf && h0 && (xf === 'spec' || h0.classList.contains(SEC[xf])); gr.querySelectorAll('.slotc').forEach(x => { const id = +x.dataset.id, c = id && G.byId.get(id); const ok = (f === 'all' || (f === 'own' ? !!c : f === 'miss' ? !c : false)) && (!on || full || (c && ALB_HIT(c))); x.hidden = !ok; if (ok) n++; }); gr.hidden = !n; const t = gr.previousElementSibling; if (t && t.classList.contains('sec-h')) t.hidden = !n; });
    document.querySelectorAll('#albGens .gn-sec').forEach(s => { s.hidden = !s.querySelector('.slotc'); });
    const gd = $('#albGrid'); if (gd && !gd.querySelector('.slotc')) gd.innerHTML = '';
    let e0 = $('#albNone'); const none = view() && ![...av.querySelectorAll('.slotc')].some(x => !x.hidden && [null, av].includes(x.parentElement.closest('[hidden]'))); if (!e0) { gd.insertAdjacentHTML('beforebegin', '<p class="empty-note" id="albNone">Keine Karte passt zu diesem Filter.</p>'); e0 = $('#albNone'); } e0.hidden = !none;
  };
  const view = () => { const b = document.querySelector('#albSeg [data-av="album"]'); return !b || b.getAttribute('aria-selected') === 'true'; };

  /* ================= XP-Trees ================= */
  const P = { // Symbole der Fähigkeiten (24 × 24)
    coin: '<circle cx="12" cy="12" r="8"/><path d="M14.500 9.200c-.600-.900-1.500-1.200-2.500-1.200-1.500 0-2.500.800-2.500 1.900 0 2.700 5 1.400 5 4.200 0 1.100-1.100 1.900-2.500 1.900-1.200 0-2.100-.500-2.600-1.300M12 6.500V8M12 16v1.500"/>', qs: '<path d="M4 12V5h7l9 9-7 7z"/><path d="M8 8.500v.100"/>', vit: '<path d="M4 9l8-5 8 5M6 9v9M10 9v9M14 9v9M18 9v9M4 20h16"/>',
    wheel: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17M3.500 12h17M6 6l12 12M18 6 6 18"/>', task: '<rect x="5" y="4.500" width="14" height="16" rx="3"/><path d="M8.600 12.500l2.300 2.300 4.500-4.600"/>', luck: '<path d="M12 12c-1-5-7-6-7-2.500S9 13 12 12c-5 1-6 7-2.500 7S13 15 12 12c1 5 7 6 7 2.500S15 11 12 12c5-1 6-7 2.500-7S11 9 12 12z"/>',
    grade: '<rect x="5" y="3.500" width="14" height="17" rx="2"/><path d="M5 8h14M9 12h6v5H9z"/>', abspd: '<path d="M13 3 5 13.500h6L10 21l8-10.500h-6z"/>', abq: '<path d="M6 4h12l3 5-9 11L3 9zM3 9h18M9 9l3 11 3-11"/>', gluck: '<path d="M12 3.500l2.500 5.200 5.700.700-4.200 3.900 1.100 5.700L12 16.200 6.900 19l1.100-5.700-4.200-3.900 5.700-.700z"/>',
    crown: '<path d="M4 8l4 4 4-7 4 7 4-4-1.500 10h-13zM5.500 21h13"/>', boss: '<path d="M5 4l9 9M4 9l3 3M14 13l5 5M12 15l3-3M19 4l-9 9M20 9l-3 3M10 13l-5 5"/>', poker: '<path d="M12 4c-4 4-7 6-7 9a3.500 3.500 0 0 0 6 2.300L10 20h4l-1-4.700A3.500 3.500 0 0 0 19 13c0-3-3-5-7-9z"/>', gmin: '<path d="M12 3 5 6v5c0 4.500 3 8 7 10 4-2 7-5.500 7-10V6zM9 12l2.200 2.200L15.500 10"/>',
    one: '<path d="M9 7l3-2.500V20M8.500 20h7"/>', ab: '<rect x="5" y="3.500" width="14" height="17" rx="2.500"/><path d="M8 7h5v7H8zM16 7.500v.100M16 10.500v.100M8 17.500h8"/>', tribS: '<path d="M5 10h14v10H5zM4 7h16v3H4zM12 7v13M12 7c-4 0-5-4-2.500-4S12 7 12 7c0 0 0-4 2.500-4S16 7 12 7z"/>', tribK: '<path d="M5 6l3.500 3.500L12 4l3.500 5.500L19 6l-1 8H6zM9 18h6M12 14.500V21"/>',
    gpack: '<path d="M7 3h10l1 2-1 2v10l1 2-1 2H7l-1-2 1-2V7L6 5zM12 9l1 2.200 2.300.300-1.700 1.600.400 2.400-2-1.100-2 1.100.400-2.400-1.700-1.600 2.300-.300z"/>', nolose: '<path d="M12 3 5 6v5c0 4.500 3 8 7 10 4-2 7-5.500 7-10V6z"/>', instant: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>', clone: '<rect x="4" y="7" width="10" height="13" rx="2"/><path d="M9 4h9a2 2 0 0 1 2 2v11"/>', bonus6: '<rect x="4" y="5" width="10" height="14" rx="2"/><path d="M18 9v6M15 12h6"/>'
  };
  const pi = k => ic(P[k] || P.gluck);
  const COL = ['#4fae62', '#3f93d8', '#8a63d2', '#e08a2e', '#d8475f'];
  const POS = [[170, 470], [82, 418], [258, 372], [86, 318], [170, 282], [258, 236], [84, 190], [254, 142], [108, 98], [176, 52]];
  function treeSVG(D) {
    const { t, NSEL, abShort } = D, nx = t.lvl, c = COL[t.i], lock = t.open === false;
    const leaf = (x, y, r, o) => `<g opacity="${o}"><circle cx="${x - r * .55}" cy="${y + r * .15}" r="${r * .62}"/><circle cx="${x + r * .55}" cy="${y + r * .1}" r="${r * .66}"/><circle cx="${x}" cy="${y - r * .35}" r="${r * .74}"/><circle cx="${x + r * .1}" cy="${y + r * .4}" r="${r * .6}"/></g>`;
    const br = ([x, y], i) => { if (i === 0 || i === 4 || i === 9) return ''; const by = y + 46, w = 13 - i * .7; return `<path d="M170 ${by + 8} C ${(170 + x) / 2} ${by + 4}, ${x + (x < 170 ? 14 : -14)} ${y + 34}, ${x} ${y}" stroke="${i < nx ? 'var(--c)' : 'var(--bk)'}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`; };
    const nd = ([x, y], i) => { const st = i < nx ? 'on' : i === nx && !lock ? 'nx' : 'off', k = t.ab[i][0][0], big = i === 4 || i === 9, r = big ? 30 : 25, [v] = abShort(t.ab[i][0]);
      return `<g class="nd ${st}${NSEL === i ? ' sel' : ''}" data-n="${i}" transform="translate(${x} ${y})">${st === 'nx' ? `<circle class="pul" r="${r + 7}"/>` : ''}<circle class="bg" r="${r}"/><g class="ico" transform="translate(${big ? -15 : -12.5} ${big ? -15 : -12.5}) scale(${big ? 1.25 : 1.04})" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${P[k] || ''}</g>${v === '★' ? '' : `<g transform="translate(0 ${r + 5})"><rect x="-23" y="-9" width="46" height="18" rx="9"/><text y="4.500">${esc(v)}</text></g>`}</g>`; };
    return `<svg class="xt" viewBox="0 0 340 540" style="--c:${c}" role="img" aria-label="${esc(t.n)}-Tree">
      <path class="hill h2" d="M-400 496 Q -150 470 -10 500 Q 90 462 190 492 T 350 478 Q 520 470 760 500 V 700 H -400z"/><path class="hill" d="M-400 512 Q -150 526 -10 518 Q 120 488 230 512 T 350 506 Q 540 500 760 516 V 700 H -400z"/>
      <g class="lf0">${leaf(170, 74, 78, .5)}${leaf(92, 140, 62, .42)}${leaf(250, 170, 66, .42)}${leaf(86, 250, 54, .34)}${leaf(256, 296, 54, .34)}</g>
      <g class="lf1">${POS.map(([x, y], i) => (i < nx ? leaf(x, y, i === 9 ? 62 : 46, .85) : '')).join('')}</g>
      <path class="tr" d="M146 522 C 160 430, 163 300, 168 96 L 174 96 C 180 300, 182 430, 200 522 Q 172 508 146 522z"/><path class="tr2" d="M172 516 C 176 420, 176 300, 173 110"/>
      ${POS.map(br).join('')}${POS.map(nd).join('')}</svg>`;
  }
  const allAb = D => { const m = new Map(); D.E.trees.forEach(t => t.ab.forEach((L, i) => L.forEach(([k, v]) => { const x = m.get(k) || { k, n: 0, h: 0, max: 0 }; x.n++; x.max = Math.max(x.max, v); if (i < t.lvl) x.h++; m.set(k, x); }))); return [...m.values()]; };
  let LD = null, full = false;
  const AN = { coin: 'Coins', vit: 'Vitrine', grade: 'Grading', boss: 'Boss', poker: 'Poker', gpack: 'Goldene Hand', nolose: 'Schutz', instant: 'Zeitdieb', clone: 'Kopie', bonus6: 'Zwilling', tribS: 'Tribut', tribK: 'Kronen-Tribut', task: 'Aufgaben', ab: 'Auto-Öffner', one: '1 von X', abspd: 'Öffner-Tempo', abq: 'Öffner-Glück', gluck: 'Gold-Glück', luck: 'Pack-Glück', qs: 'Schnellverkauf', gmin: 'Mindestnote', wheel: 'Glücksrad', crown: 'Kronen' };
  /* Tree als eigenes Fenster über den ganzen Bildschirm */
  document.body.insertAdjacentHTML('beforeend', '<div id="xpFull" data-noswipe role="dialog" aria-modal="true" aria-label="Skilltree" hidden></div>');
  const xf = $('#xpFull'), xfClose = () => { full = false; xf.hidden = true; H.classList.remove('xf-on'); };
  addEventListener('click', e => { if (e.target.closest('#xpView [data-t]')) { full = true; xf.hidden = false; H.classList.add('xf-on'); } }, true);
  xf.addEventListener('click', e => { if (e.target.closest('[data-xfc]')) { SFX.play('tap'); xfClose(); return; } B.xpClick(e); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && full && !document.querySelector('.sheet:not([hidden])')) xfClose(); });
  B.lkXp = (el, D) => {
    LD = D; const { E, t, NSEL, abTxt, abShort, RK: R, gNeed } = D, lock = t.open === false, i = NSEL >= 0 ? NSEL : Math.min(9, t.lvl), done = i < t.lvl, next = i === t.lvl, co = t.co ? t.co[i] : 1, pts = E.level ? E.level.pts : 99, c = COL[t.i];
    const tiers = `<div class="xp-tiers">${E.trees.map(x => `<button type="button" class="xp-t${x.open === false ? ' lock' : ''}" data-t="${x.i}" style="--c:${COL[x.i]};--p:${x.lvl * 10}"><span class="xr">${x.open === false ? I.lock : `<b>${x.lvl}</b>`}</span><b>${esc(x.n)}</b><small>${x.open === false ? (x.canOpen ? 'freischaltbar' : 'gesperrt') : `${x.lvl} / 10`}</small></button>`).join('')}${B.ctTile ? B.ctTile() : ''}</div>`;
    const gr = gNeed(t, i), req = t.req === 'promo' ? 'Promo' : t.req === 'special' ? 'Design' : t.req === 'crown' ? 'Krone' : `ab ${R[t.rk[i]]}`;
    const [v, nm] = abShort(t.ab[i][0]), can = pts >= co;
    const info = lock ? `<div class="xi-top"><span class="xi-ic">${I.lock}</span><div><b>${esc(t.n)} ist gesperrt</b><small>${t.canOpen ? 'Jetzt freischaltbar' : `Erst ${esc(E.trees[t.i - 1].n)} fertig machen`}</small></div></div>
        ${t.canOpen ? `<div class="xi-c"><span>${I.star}${E.openCost || 1} Skillpunkt</span><span>${I.card}PSA 10</span></div>${pts >= (E.openCost || 1) ? '<button class="cta" type="button" data-open>Freischalten</button>' : '<button class="cta" type="button" disabled>Kein Skillpunkt frei</button>'}` : ''}`
      : `<div class="xi-top"><span class="xi-ic${done ? ' on' : ''}">${pi(t.ab[i][0][0])}</span><div><b>${t.ab[i].map(abTxt).join('<br>')}</b><small>Stufe ${i + 1} · ${done ? 'freigeschaltet' : next ? 'als Nächstes' : 'noch gesperrt'}</small></div></div>
        ${done ? '' : `<div class="xi-c"><span class="${can ? '' : 'no'}">${I.star}${co} Skillpunkt${co > 1 ? 'e' : ''}</span><span>${I.card}${esc(req)}</span><span>${pi('grade')}${gr >= 11 ? 'ALL WHITE' : gr >= 10 ? 'PSA 10' : `PSA ${gr}+`}</span></div>`}
        ${next ? (can ? '<button class="cta" type="button" data-use>Karte einsetzen</button>' : `<button class="cta" type="button" disabled>${co - Math.max(0, pts)} Skillpunkt${co - pts > 1 ? 'e' : ''} fehlen</button>`) : ''}`;
    const A = allAb(D), got = A.filter(x => x.h), tot = E.trees.reduce((a, x) => a + x.lvl, 0);
    const own = got.length ? got : A, show = own.length > 8 ? own.slice(0, 7) : own;
    el.innerHTML = `${lvl(D)}${tiers}<button type="button" class="lk-ab" data-ab><span class="ab-h"><b>${got.length ? 'Meine Fähigkeiten' : 'Noch keine Fähigkeit'}</b><small>${tot} / 50 Stufen</small></span><span class="ab-g">${show.map(x => `<span class="${x.h ? 'on' : ''}"><i>${pi(x.k)}</i><small>${esc(AN[x.k] || (D.AB[x.k] || [])[1] || x.k)}</small></span>`).join('')}${own.length > 8 ? `<span class="mo"><i>+${own.length - 7}</i><small>alle</small></span>` : ''}</span></button>`;
    if (full) $('#xpFull').innerHTML = `<div class="xf-top"><button type="button" class="lk-back" data-xfc aria-label="Zurück">${I.back}</button><b>${esc(t.n)}<small>${t.lvl} / 10 Stufen</small></b><span class="xf-p"><b>${Math.max(0, pts)}</b>Punkte</span></div><div class="xf-s xp-stage lkx${lock ? ' lock' : ''}" style="--c:${c}">${treeSVG(D)}</div><div class="xp-info lkx" style="--c:${c}">${info}</div>`;
  };
  function lvl(D) {
    const L = D.E.level; if (!L) return ''; const me = G.S.name, pct = L.next ? Math.min(100, (L.xp - L.cur) / (L.next - L.cur) * 100) : 100, sum = L.open.reduce((a, x) => ({ p1: a.p1 + x.p1, g: a.g + x.g, p2: a.p2 + x.p2 }), { p1: 0, g: 0, p2: 0 });
    return `<div class="lv-card lkx"><div class="lv-top"><span class="lv-fr">${D.frameWrap(D.av0(me, 'lvav') || `<span class="av lvav">${esc([...me][0].toUpperCase())}</span>`, 0, L.fr, true)}</span>
      <div class="lv-t"><b>Level ${L.lv}</b><div class="lv-bar"><i style="width:${pct.toFixed(1)}%"></i></div><small>${fmtN(L.xp)} / ${L.next ? fmtN(L.next) : 'max'} XP</small></div><div class="lv-pts"><b>${Math.max(0, L.pts)}</b><small>Skillpunkte</small></div></div>
      ${L.open.length ? `<button class="cta lv-claim" type="button" data-lvc><b>Belohnung abholen</b><small>${D.rewTxt(sum)}</small></button>` : ''}
      <div class="lv-row"><button class="btn small" type="button" data-xi>${I.info}So gibt es XP</button></div></div>`;
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-xi]') && LD) { const w = LD.E.level.w, s = B.sheet('xiSheet', ''); SFX.play('tap'); s.body.innerHTML = `<h3>So gibt es XP</h3><div class="ab-grid xg">${[['gpack', 'Pack', w.opened], ['crown', 'God Pack', w.god], ['qs', 'Verkauf', w.sales], ['clone', 'Tausch', w.trades], ['grade', 'Grading', w.graded]].map(([k, n, x]) => `<div class="ab-k"><span class="xi-ic on">${pi(k)}</span><b>+${x}</b><small>${n}</small></div>`).join('')}</div>`; s.hidden = false; return; }
    if (e.target.closest('[data-ab]') && LD) {
      const D = LD, s = B.sheet('abSheet'), nm = k => (D.AB[k] ? D.AB[k][1] : k); SFX.play('tap');
      const N = AN;
      const A = allAb(D).sort((a, b) => (b.h > 0) - (a.h > 0)), val = x => { const v = (D.E.abil || {})[x.k]; if (!x.h || v == null) return '–'; return D.SPECIAL.has(x.k) && x.k !== 'gpack' && x.k !== 'bonus6' ? 'aktiv' : D.abShort([x.k, v])[0]; };
      s.body.innerHTML = `<h3>Fähigkeiten</h3><p class="ab-d">Tippe auf eine Fähigkeit.</p><div class="ab-grid">${A.map(x => `<button type="button" class="ab-k${x.h ? ' on' : ''}" data-abi="${x.k}"><span class="xi-ic${x.h ? ' on' : ''}">${pi(x.k)}</span><b>${val(x)}</b><small>${esc(N[x.k] || nm(x.k))}</small><span class="ab-p">${'<i class="on"></i>'.repeat(x.h)}${'<i></i>'.repeat(x.n - x.h)}</span></button>`).join('')}</div>`;
      s.body.onclick = ev => { const b = ev.target.closest('[data-abi]'); if (!b) return; const x = A.find(q => q.k === b.dataset.abi), d = s.body.querySelector('.ab-d'), v = (D.E.abil || {})[x.k]; d.textContent = D.abTxt([x.k, x.h && v != null ? v : x.max]) + (x.h ? '' : ' (noch nicht freigeschaltet)'); s.body.querySelectorAll('.ab-k').forEach(q => q.classList.toggle('sel', q === b)); };
      s.hidden = false;
    }
  });

  /* ================= Profil: Profil · XP-Tree · Vitrine · Einstellung ================= */
  const pv = $('#v-profile'), pb = $('#profBody');
  function pfSeg() {
    const s = $('#pfSeg'); if (!s || s.dataset.lk) return; s.dataset.lk = 1; pv.dataset.pf = 'p';
    s.innerHTML = [['p', 'Profil'], ['x', 'XP-Tree'], ['v', 'Vitrine'], ['s', 'Einstellung']].map(([k, n]) => `<button type="button" data-pf="${k}" aria-selected="${k === 'p'}">${n}</button>`).join('');
    s.addEventListener('click', e => { const b = e.target.closest('[data-pf]'); if (b) { pv.dataset.pf = b.dataset.pf; scrollTo(0, 0); if (b.dataset.pf === 's') setTab(); } });
  }
  new MutationObserver(pfSeg).observe(pv, { childList: true }); pfSeg();
  const tile = (v, n) => `<div><b>${v}</b><span>${n}</span></div>`;
  function setTab() { const F = B.myFrame && B.myFrame(); let b = $('#pfFr'); if (!F) return; if (!b) { pb.insertAdjacentHTML('beforeend', '<button type="button" id="pfFr" class="pg-s"></button>'); b = $('#pfFr'); } const h = `${F.html}<span><b>Rahmen</b><small>${esc(F.n)}</small></span><em>Ändern</em>`; if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; }
    let q = $('#pfBg'); if (!q) { pb.insertAdjacentHTML('beforeend', '<button type="button" id="pfBg" class="pg-s"></button>'); q = $('#pfBg'); } const on = document.querySelector('#bgSet [aria-pressed="true"]'), k = on ? on.dataset.bg : 'std', h2 = `<span class="bg-o" data-bg="${k}"><i></i></span><span><b>Spielhintergrund</b><small>${on ? esc(on.querySelector('b').textContent) : 'Standard'}</small></span><em>Ändern</em>`; if (q.dataset.h !== h2) { q.dataset.h = h2; q.innerHTML = h2; }
    if (window.DARK && !$('#pfDk')) { // 23.12.2026: Dark Mode, direkt unter Rahmen und Spielhintergrund
      pb.insertAdjacentHTML('beforeend', `<label id="pfDk" class="pg-s"><span class="dk-i"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.200A8.200 8.200 0 1 1 9.800 4a6.600 6.600 0 0 0 10.200 10.200z"/></svg></span><span><b>Dark Mode</b><small></small></span><input type="checkbox" class="tgl" aria-label="Dark Mode"></label>`);
      const d = $('#pfDk'), t = d.querySelector('input'), tx = () => { t.checked = DARK.on; d.querySelector('small').textContent = DARK.on ? 'An' : 'Aus'; }; tx();
      t.addEventListener('change', () => { SFX.play('tap'); DARK.set(t.checked); tx(); });
    }
    if (B.chip && B.chip()) { // 24.12.2026: Slot-Skin + allgemeine Einstellungen (Zahnrad oben ist jetzt das Inventar)
      let k = $('#pfSk'); if (!k) { q.insertAdjacentHTML('afterend', '<button type="button" id="pfSk" class="pg-s"></button>'); k = $('#pfSk'); k.addEventListener('click', () => { SFX.play('tap'); B.openSkins(); }); } const h3 = `<span class="sk-i">${CHIPI.ico('sk:' + (B.chip().skin || ''))}</span><span><b>Slot-Automat</b><small>${esc(B.SKN[B.chip().skin || ''])}</small></span><em>Ändern</em>`; if (k.dataset.h !== h3) { k.dataset.h = h3; k.innerHTML = h3; } }
    if (B.chip && !$('#pfSt')) { pb.insertAdjacentHTML('beforeend', '<button type="button" id="pfSt" class="pg-s"><span class="sk-i"><svg class="st-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.500"/><circle cx="9" cy="17" r="2.500"/></svg></span><span><b>Allgemein</b><small>Ton, Konto, Abmelden</small></span><em>Öffnen</em></button>'); $('#pfSt').addEventListener('click', () => $('#setBtn').click());
      pb.insertAdjacentHTML('beforeend', '<button type="button" id="pfTr" class="pg-s"><span class="sk-i"><svg class="st-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.500"/><path d="M14.800 9.200l-1.700 3.900-3.900 1.700 1.700-3.900z"/></svg></span><span><b>Führung</b><small>Alles Neue kurz erklärt</small></span><em>Starten</em></button>'); $('#pfTr').addEventListener('click', () => { SFX.play('tap'); B.tour && B.tour(); }); }
  }
  B.onChipState = () => { if (pv.dataset.pf === 's') setTab(); const x = $('#xpView'); if (x && !x.hidden && LD) B.lkXp(x, LD); };
  function sortProf() { // jedem Teil sagen, in welchen Reiter er gehört
    const vit = pb.querySelector('.vit'); if (!vit) return;
    [...pb.children].forEach(x => { const k = x === vit || x.id === 'vitBar' || (x.classList.contains('sec-h') && x.parentNode === pb) ? 'v' : /^(fxqSet|stOpen|pfFr|pfBg|pfDk|pfSk|pfSt|pfTr)$/.test(x.id) ? 's' : x.id === 'findForm' || x.id === 'bgSet' ? 'n' : 'p'; x.classList.add('pg-' + k); });
    if (!$('#pfMore')) {
      const S = G.S, col = S.col || {}, ids = Object.keys(col).filter(k => col[k] > 0), pc = S.pc || {}, sum = f => Object.entries(pc).filter(([k]) => f(k)).reduce((a, x) => a + (+x[1] || 0), 0), Pm = G.promos || [], have = f => Pm.filter(f).filter(c => col[c.id] > 0).length;
      const gd = B.gradedDone ? B.gradedDone() : [], V = B.vitState && B.vitState(), top = window.WERT ? ids.map(k => [k, WERT.val(+k) || 0]).sort((a, b) => b[1] - a[1])[0] : null, tc = top && B.cardOf(+top[0]), K = c => c.rarity === 'k1' || c.rarity === 'k2';
      pb.querySelector('.ph-stats').insertAdjacentHTML('afterend', `<div id="pfMore" class="ph-stats pg-p">${tile(B.pf(ids.reduce((a, k) => a + col[k], 0)), 'Karten insgesamt')}${tile(`${have(() => 1)} / ${Pm.length}`, 'Special-Karten')}${tile(`${have(K)} / ${Pm.filter(K).length}`, 'Kronen')}${tile(B.pf(sum(k => k[0] === 'g')), 'Gold-Packs')}${tile(fmtN(gd.length), 'Gegradet')}${tile(gd.filter(g => g.grade >= 10).length, 'PSA 10 und besser')}</div>${tc ? `<button type="button" id="pfTop" class="pg-p" data-id="${top[0]}"><span class="pt-c">${G.draw(tc, 'mini')}</span><span><small>Wertvollste Karte</small><b>${esc(G.cname(tc))}</b><small>${B.pf(top[1])} Coins${V && V.ok && V.rate ? ` · Vitrine +${B.pf(V.rate)} pro Tag` : ''}</small></span></button>` : ''}`);
    }
    setTab();
  }
  new MutationObserver(sortProf).observe(pb, { childList: true }); sortProf();
  pb.addEventListener('click', e => { if (e.target.closest('#pfFr')) { SFX.play('tap'); B.openFrames(); return; } if (e.target.closest('#pfBg')) { SFX.play('tap'); const x = $('#bgSet'), q = B.sheet('bgSheet'); if (x && x.parentNode !== q.body) q.body.appendChild(x); q.hidden = false; return; } const t = e.target.closest('#pfTop'); if (t) G.openViewer(+t.dataset.id); });
  const goPf = (k, n = 0) => { const x = document.querySelector(`#pfSeg [data-pf="${k}"]`); if (x) x.click(); else if (n < 30) setTimeout(() => goPf(k, n + 1), 60); };
  document.addEventListener('click', e => { if (e.target.closest('#vitEdit')) setTimeout(() => goPf('v'), 60); });
  addEventListener('click', e => { if (e.target.closest('#frSheet [data-fr],#bgSheet')) [400, 1500].forEach(t => setTimeout(setTab, t)); }, true);

  /* ================= Social: Chats als zwei Spalten mit Suche, Tausch mit großem Startknopf ================= */
  let SENT = [];
  const sb = $('#socBody'), sg = () => (document.querySelector('#segBar [aria-selected="true"]') || { dataset: {} }).dataset.s;
  const Q = document.createElement('div'); Q.className = 'ch-q'; Q.innerHTML = '<input class="inp" type="search" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Name suchen" aria-label="Chat suchen"><button type="button" class="btn wide" hidden></button>'; const Qi = Q.firstChild, Qb = Q.lastChild;
  function chFilter() { const q = Qi.value.trim().toLowerCase(); let n = 0; sb.querySelectorAll('.li-btn[data-chat]').forEach(b => { const ok = b.dataset.chat.toLowerCase().includes(q); b.hidden = !ok; if (ok) n++; }); Qb.hidden = !q || n > 0; Qb.textContent = `Profil von „${Qi.value.trim()}“ ansehen`; }
  Qi.addEventListener('input', chFilter); Qb.addEventListener('click', e => { e.stopPropagation(); G.showUser(Qi.value.trim()); });
  function social() {
    const k = sg(); if (sb.dataset.s !== k) sb.dataset.s = k;
    if (k === 'chats') { const act = document.activeElement === Qi, g = sb.querySelector('#gcOpen'); if (Q.parentNode !== sb) { if (g) g.after(Q); else sb.prepend(Q); if (act) Qi.focus(); } sb.querySelectorAll('.li-btn[data-chat]').forEach(b => { b.style.order = b.querySelector('.cnt') ? 3 : 4; }); chFilter(); }
    if (k === 'friends') {
      const h = [...sb.querySelectorAll(':scope>.sec-h')], g = h.find(x => /^Gesendet/.test(x.textContent.trim())); if (g) { SENT = []; for (let x = g; x;) { const n = x.nextElementSibling, b = x.querySelector && x.querySelector('[data-rem]'); if (b) SENT.push(b.dataset.rem); x.remove(); x = n; } } else if (!sb.querySelector('#lkSent')) SENT = [];
      const f = h.find(x => /^Freunde/.test(x.textContent.trim())); let row = sb.querySelector('.sn-row'); if (f && !row) { f.insertAdjacentHTML('afterend', `<div class="sn-row"><p class="sn-sum" id="snSum"></p><button type="button" id="lkSent" aria-label="Gesendete Anfragen">${I.sent}<i></i></button></div>`); row = sb.querySelector('.sn-row'); sb.querySelectorAll('.sn-sum').forEach(x => { if (x.parentNode !== row) { row.firstChild.replaceWith(x); } }); }
      const i = row && row.querySelector('#lkSent i'); if (i) { i.hidden = !SENT.length; i.textContent = SENT.length; }
    }
    if (k === 'trades' && !sb.querySelector('#trStart')) sb.insertAdjacentHTML('afterbegin', '<button type="button" class="cta" id="trStart">Tausch starten</button>'); if (k === 'trades') sb.querySelectorAll('.empty-note').forEach(x => { if (/Starte einen/.test(x.textContent)) x.textContent = 'Keine offenen Tausche'; });
  }
  new MutationObserver(social).observe(sb, { childList: true }); social();
  function sentSheet() { const s = B.sheet('sentSheet'); s.body.innerHTML = `<h3>Gesendete Anfragen</h3>${SENT.length ? SENT.map(n => `<div class="li">${B.av(n, '') || `<span class="av">${esc([...n][0].toUpperCase())}</span>`}<button class="li-n" type="button" data-su="${esc(n)}">${esc(n)}</button><button class="btn small" type="button" data-srem="${esc(n)}">Zurückziehen</button></div>`).join('') : '<p class="empty-note">Keine offenen Anfragen.</p>'}`; s.hidden = false; }
  document.addEventListener('click', async e => {
    if (e.target.closest('#lkSent')) { SFX.play('tap'); sentSheet(); return; }
    const u = e.target.closest('#sentSheet [data-su]'); if (u) { G.showUser(u.dataset.su); return; }
    const r = e.target.closest('#sentSheet [data-srem]'); if (r && await B.act(r, () => API.post('/api/friends/remove', { name: r.dataset.srem }))) { SENT = SENT.filter(n => n !== r.dataset.srem); sentSheet(); const t = document.querySelector('#segBar [data-s="friends"]'); if (t) t.click(); }
  });
  document.addEventListener('click', async e => {
    if (e.target.closest('#trStart')) {
      SFX.play('tap'); const s = B.sheet('trWho'); s.body.innerHTML = '<h3>Tauschen mit</h3><p class="loading">Lädt …</p>'; s.hidden = false; let r; try { r = await API.get('/api/friends'); } catch (er) { G.toast(er.message); s.hidden = true; return; }
      s.body.innerHTML = `<h3>Tauschen mit</h3>${r.friends.length ? `<div class="who-g">${r.friends.map(f => `<button type="button" class="li" data-who="${esc(f.name)}">${B.av(f.name, '') || `<span class="av">${esc([...f.name][0].toUpperCase())}</span>`}<span class="li-n">${esc(f.name)}</span></button>`).join('')}</div>` : '<p class="empty-note">Füge erst unter „Freunde“ jemanden hinzu.</p>'}`; return;
    }
    const w = e.target.closest('#trWho [data-who]'); if (w) { $('#trWho').hidden = true; const b = document.createElement('button'); b.dataset.trade = w.dataset.who; b.hidden = true; sb.appendChild(b); b.click(); b.remove(); }
  });

  /* ================= Casino: Regeln und Chancen in ein Fenster, damit das Spiel auf den Bildschirm passt ================= */
  const mk = $('#v-market');
  function casino() {
    const cv = $('#csView'); if (!cv) return;
    cv.querySelectorAll('details.cs-how').forEach(d => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small cs-i'; b.textContent = 'Regeln'; b.lkHtml = `<h3>Regeln</h3>${[...d.children].slice(1).map(x => x.outerHTML).join('')}`; d.replaceWith(b); });
    const o = cv.querySelector('ul.cs-odds'); if (o) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small cs-i'; b.textContent = 'Chancen'; b.lkHtml = `<h3>Chancen</h3>${o.outerHTML}`; o.remove(); const a = cv.querySelector('.cs-od'); if (a) { b.className = 'sl3-rd cs-i'; b.innerHTML = '<b>?</b><small>Chancen</small>'; a.appendChild(b); } else cv.appendChild(b); }
    grow(); cancelAnimationFrame(casino.r); casino.r = requestAnimationFrame(grow);
    clearTimeout(casino.t); casino.t = setTimeout(() => { grow(); casino.t = setTimeout(grow, 450); }, 150); // beim ersten Öffnen verschiebt sich der Inhalt noch
    if (!casino.o && window.ResizeObserver) { casino.o = new ResizeObserver(() => { clearTimeout(casino.d); casino.d = setTimeout(grow, 80); }); casino.o.observe($('#csView')); }
  }
  /* 24.12.2026: Rad, Automat und Markt-Karte werden so groß, wie bis zur unteren Leiste wirklich Platz ist (gemessen, nicht geschätzt) */
  B.lim = lim; let gSig = '', infoH = 0;
  function grow() {
    const cv = $('#csView'), cas = cv && !cv.hidden, wh = cas && cv.querySelector('.wh-wrap'), gm = cas && cv.querySelector('.gm'), it = !cas && mk.querySelector('.mk-item');
    if (mk.hidden || !(wh || gm || it)) return; // Slot usw.: nichts messen
    const W = document.documentElement.clientWidth, L = lim() - 12, put = (n, v) => { const t = v.toFixed(1) + 'px'; if (mk.style.getPropertyValue(n) !== t) mk.style.setProperty(n, t); }, bot = e => e.getBoundingClientRect().bottom + scrollY;
    if (wh || gm) {
      const go = cv.querySelector(wh ? '#whGo' : '.gm-btns'); if (!go || !go.offsetHeight) return;
      put('--gp', 0); let f = L - bot(go);
      if (wh) {
        const max = Math.min(W - 44, 460), sMax = Math.min(90, (Math.min(W, 560) - 36 - 108 - 34 - 18) / 3), v = Math.max(140, Math.min(max, wh.offsetWidth + f)); put('--ww', v); f = L - bot(go);
        const s = cv.querySelector('.wh-slot').offsetWidth; put('--ws', Math.max(44, Math.min(sMax, v < max && f >= 0 ? Math.max(s, 58) : s + f / 1.4))); f = L - bot(go); if (f < 0) put('--ww', Math.max(140, v + f)); else if (v < max) { put('--ww', Math.min(max, v + f)); }
      } else {
        const max = Math.min(W - 60, 420); put('--gb', 120); f = L - bot(go); const v = Math.max(130, Math.min(max, gm.offsetWidth + f)); put('--gw', v); f = L - bot(go); if (f > 0) put('--gb', 120 + Math.min(40, f));
      }
      put('--gp', Math.max(0, Math.min(28, (L - bot(go)) / 3))); return;
    }
    const inf = $('#mkInfo'); if (!inf.offsetHeight || mk.classList.contains('flt')) return;
    const h = Math.max(infoH, inf.offsetHeight), sig = [innerHeight, W, Math.round(L), h].join(); if (sig === gSig) return; gSig = sig; infoH = h; // Kasten unter der Karte immer in voller Höhe rechnen, sonst springt die Karte beim Wischen
    const row = $('#mkRow'), now = parseFloat(getComputedStyle(mk).getPropertyValue('--mw')) || it.offsetWidth, mx = Math.min(W * .72, 340);
    const fr = () => L - (bot(row) + (inf.getBoundingClientRect().top - row.getBoundingClientRect().bottom) + h);
    let c = it.offsetWidth / (it.classList.contains('gr') ? .86 : 1); for (let k = 0; k < 2; k++) { c = Math.max(104, Math.min(mx, c + fr() / 1.42)); put('--mw', c); }
  }
  addEventListener('resize', () => { gSig = ''; infoH = 0; requestAnimationFrame(grow); });
  if (mk) { new MutationObserver(casino).observe(mk, { childList: true, subtree: true }); mk.addEventListener('click', e => { const b = e.target.closest('.cs-i'); if (b && b.lkHtml) { SFX.play('tap'); const s = B.sheet('csInfo'); s.body.innerHTML = b.lkHtml; s.hidden = false; } }); }

  /* ================= Start ================= */
  setV(); if (B.getCoins && B.getCoins()) B.setCoins(B.getCoins()); fabN();
  /* 24.12.2026: auch beim Wechsel der Seite prüfen – vorher blieb „im Casino“ nach dem Verlassen gesetzt und alle Spielhintergründe standen still */
  const inCs = () => { const cs = $('#csView'), on = H.dataset.view === 'market' && !!(cs && !cs.hidden && cs.offsetParent); if (H.classList.contains('in-cs') !== on) H.classList.toggle('in-cs', on); };
  document.addEventListener('click', e => { if (e.target.closest('[data-top],[data-cs]')) setTimeout(inCs, 0); });
  new MutationObserver(() => { inCs(); setTimeout(inCs, 60); }).observe(H, { attributes: true, attributeFilter: ['data-view'] });
  G.renderHome();
})();
