/* Gens (Test Admin, 15.12.2026): Feld auf dem Startbildschirm → Gen auswählen → deren Packs öffnen. Album: alle Karten zusammen, Filter nach Gen.
   Karten: data/gens.json (im Karten-Editor angelegt). Server: GET /api/gens, POST /api/gen/open { gen, n } */
(function () {
  const B = window.BETA, $ = s => document.querySelector(s), esc = B.esc;
  const KEY = 'tcg.gen';
  let GS = null, DATA = [], cur = 1, off = false, albF = 'all', txt = false, orig = null;
  /* Gleiches Pack für jede Gen – nur das Bild darauf wechselt (Feld pack in data/gens.json, im Editor über ⚙︎ setzen) */
  function cover() {
    const P = G.pack; if (!P) return;
    const d = genAct() ? DATA.find(x => x.id === cur) : null, want = d && d.pack ? d.pack : null; // 16.12.2026: Cover gilt für alle Pack-Seiten der Gen (nicht nur Seite 0)
    if (want) { if (orig === null) orig = { c: P.cover || '', t: P.title, l: P.genLabel }; if (P.cover !== want) { P.cover = want; document.querySelectorAll('#homePack img.p-cov').forEach(i => { i.src = want; }); } P.title = d.name; P.genLabel = `Gen. ${d.id}`; } // 19.12.2026: auch die Pack-Animation zeigt den Gen-Namen
    else if (orig !== null) { P.cover = orig.c || null; P.title = orig.t; P.genLabel = orig.l; document.querySelectorAll('#homePack img.p-cov').forEach(i => { if (orig.c) i.src = orig.c; }); orig = null; }
    /* 15.12.2026: Gen-Name mittig auf dem Pack (Gen 1: „Brainwashed Konflicts“ aus data/pack.json) */
    const t = document.querySelector('#homePack .p-gt'), tt = d ? d.name : (P.title || 'Brainwashed Konflicts'), tl = d ? `Gen. ${d.id}` : (P.genLabel || 'Gen. 1');
    if (t && t.dataset.k !== tt + tl) { t.dataset.k = tt + tl; if (G.gtHTML) t.innerHTML = G.gtHTML(tt, tl); else { t.querySelector('b').textContent = tt; t.querySelector('i').textContent = tl; } }
  }
  try { cur = +localStorage.getItem(KEY) || 1; } catch (e) { /* egal */ }
  const genOf = id => (GS && GS.gens.find(g => g.id === id)) || null;
  const fmtT = ms => { const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} Std ${m} Min` : `${m} Min ${s % 60} s`; };
  const HUE = id => (id * 67 + 200) % 360; // eigene Farbe je Gen

  /* Karten der Gens laden und überall darstellbar machen */
  async function loadCards() {
    try { const d = await (await fetch('data/gens.json', { cache: 'no-store' })).json(); DATA = d.gens || []; } catch (e) { DATA = []; }
    window.GEN_PACK = Object.fromEntries(DATA.filter(g => g.pack).map(g => [g.id, g.pack])); // 20.12.2026: Pack-Bilder für den Auto-Öffner
    for (const g of DATA) { g.cards = (g.cards || []).filter(c => c.name && c.img && ['art', 'cut', 'bg', 'cutL', 'cutR'].some(k => c.img[k])); const tot = g.cards.length; /* 16.12.2026: leere Vorlagen (ohne Artwork) gehören noch nicht zum Set */ g.cards.forEach(c => { c.gen = g.id; c.gtot = tot; G.byId.set(c.id, c); }); }
    window.GEN_CARDS = DATA.flatMap(g => g.cards);
    window.GEN_NAMES = Object.fromEntries(DATA.map(g => [g.id, g.name])); // 21.12.2026: Gen-Name z. B. auf Grading-Hüllen
    /* 19.12.2026: First Edition von Gen-Karten (✦✦✦, Gold, Sonder-Design, 1 von 1) – ID = 500000 + Karte */
    const GFE = new Set(['x3', 's5', 'd1', 'u1', 'u2']);
    for (const c of window.GEN_CARDS) if (GFE.has(c.rarity) && !G.byId.has(500000 + c.id)) { const f = { ...c, id: 500000 + c.id, rarity: 'fe', baseRar: c.rarity, base: c.id, fe: true }; G.byId.set(f.id, f); (window.FE_CARDS = window.FE_CARDS || []).push(f); }
  }
  async function load() {
    try { GS = await API.get('/api/gens'); } catch (e) { if (e.status === 403) { off = true; cur = 1; } return; }
    if (cur > 1 && !genOf(cur)) cur = 1;
    picker(); G.renderHome(); if (B.goldRefresh) B.goldRefresh();
  }

  /* Feld „Gen wählen“ über dem Pack */
  /* 19.12.2026: überall einheitlich „Gen X · Set-Name“ */
  const genLabel = id => id > 1 ? `Gen ${id} · ${String((genOf(id) || {}).name || '').replace(/^Gen\s*\d+\s*[·\-–:]\s*/i, '')}` : `Gen 1 · ${(G.pack && (orig ? orig.t : G.pack.title)) || 'Brainwashed Konflicts'}`;
  function picker() {
    if (off || !GS) return;
    let b = $('#genPick');
    if (!b) { $('#v-home').insertAdjacentHTML('afterbegin', '<button class="gn-pick" type="button" id="genPick" aria-haspopup="dialog"></button>'); b = $('#genPick'); }
    const g = genOf(cur), ready = GS.gens.reduce((a, x) => a + (x.id !== cur && x.n + x.bonus > 0 ? 1 : 0), 0);
    b.style.setProperty('--gh', cur > 1 ? HUE(cur) : 265);
    b.innerHTML = `<span class="gn-k">Gen ${cur}</span><b>${esc(genLabel(cur).replace(/^Gen \d+ · /, ''))}</b>${ready ? `<i class="gn-dot">${ready}</i>` : ''}<span class="gn-arr">▾</span>`;
  }
  function sheet() {
    const sh = B.sheet('genSheet'), g1 = G.S;
    const row = (id, name, sub, n, bonus, cnt, live) => `<button type="button" class="gn-row${id === cur ? ' on' : ''}" data-gen="${id}" style="--gh:${id > 1 ? HUE(id) : 265}">
      <span class="gn-pk"><b>${id}</b></span><span class="gn-tx"><b>${esc(name)}</b><small>${esc(sub || `${cnt} Karten`)}${live === false ? ' · nur Admin' : ''}</small></span>
      <span class="gn-n">${n + bonus > 0 ? `${n + bonus} Pack${n + bonus > 1 ? 's' : ''}` : '–'}</span></button>`;
    sh.body.innerHTML = `<h3>Gen wählen</h3><p class="cs-sub">Jede Gen hat eigene Karten und eigene Packs.</p><div class="gn-list">
      ${row(1, genLabel(1), `${G.cards.length} Karten`, g1.packs ? g1.packs.n : 0, g1.bonus || 0, G.cards.length)}
      ${GS.gens.map(g => row(g.id, genLabel(g.id), `${g.count} Karten`, g.eco ? 0 : g.n, g.eco ? 0 : g.bonus, g.count, g.live)).join('')}</div>
      ${G.S.admin ? '<p class="cs-sub">Neue Gens legst du im Karten-Editor an (Knopf „+ Neue Gen“).</p>' : ''}`;
    sh.hidden = false;
    sh.body.onclick = e => { const r = e.target.closest('[data-gen]'); if (!r) return; cur = +r.dataset.gen; try { localStorage.setItem(KEY, String(cur)); } catch (er) { /* egal */ } sh.hidden = true; if (window.GP && GP.page() !== 0) GP.snap(0); picker(); G.renderHome(); if (B.goldRefresh) B.goldRefresh(); SFX.play('tap'); };
  }

  /* Startbildschirm: Anzeige der gewählten Gen */
  const genAct = () => !off && cur > 1 && !!genOf(cur); // Gen ≥ 2 gewählt (egal welche Pack-Seite)
  const genMode = () => !off && cur > 1 && !!genOf(cur) && !(window.GP && GP.page && GP.page() !== 0);
  let arm1k = 0; // 21.12.2026: „Sicher?“ für 1000 Packs
  function home() {
    picker(); cover();
    const hp = $('#homePack'); if (hp) { hp.classList.toggle('gn-on', genMode()); let t = hp.querySelector('.gn-tag'); if (!t) { hp.insertAdjacentHTML('beforeend', '<span class="gn-tag"></span>'); t = hp.querySelector('.gn-tag'); } const g = genOf(cur); t.textContent = g ? g.name : ''; t.style.setProperty('--gh', HUE(cur)); }
    $('#v-home').classList.toggle('gn-eco', genMode() && !!(genOf(cur) || {}).eco); document.documentElement.classList.toggle('g2eco', genAct() && !!(genOf(cur) || {}).eco);
    if (!genMode()) { const x = $('#gn10'); if (x) x.hidden = true; for (const k of ['#gn100', '#gn1000', '#gnFree']) { const y = $(k); if (y) y.hidden = true; } if (txt && !(window.GP && GP.page && GP.page() !== 0)) $('#openBtn').textContent = 'Pack öffnen'; txt = false; return; }
    const g = genOf(cur), test = G.S.test, now = Date.now(), sn = esc(g.name.split('·')[0].trim());
    if (g.eco) { ecoHome(g, sn); return; }
    const q = { n: g.n, t: g.t }; const gained = q.n >= GS.max ? 0 : Math.floor((now - q.t) / GS.period); if (gained > 0) { q.n = Math.min(GS.max, q.n + gained); q.t += gained * GS.period; }
    $('#charges').innerHTML = [...Array(GS.max).keys()].map(i => test || i < q.n ? '<i class="full"></i>' : `<i><b style="--f:${i === q.n ? Math.min(100, (now - q.t) / GS.period * 100).toFixed(1) : 0}%"></b></i>`).join('');
    $('#timer').innerHTML = test ? '<strong>Testmodus</strong> · unbegrenzte Packs' : q.n >= GS.max ? `<strong>${GS.max} ${sn}-Packs bereit</strong>` : `${q.n ? `<strong>${q.n} Pack${q.n > 1 ? 's' : ''} bereit</strong> · ` : ''}Nächstes ${sn}-Pack in <strong>${fmtT(q.t + GS.period - now)}</strong>`;
    $('#bonus').hidden = test || !g.bonus; $('#bonus').innerHTML = `<b>+${g.bonus}</b> Bonus-Pack${g.bonus === 1 ? '' : 's'}`;
    $('#openBtn').disabled = !(test || q.n + g.bonus > 0); $('#openBtn').textContent = `${g.name.split('·')[0].trim()}-Pack öffnen`; txt = true;
    const cards = DATA.find(x => x.id === cur), own = cards ? cards.cards.filter(c => (G.S.col[c.id] || 0) > 0).length : 0;
    $('#stats').textContent = `Sammlung ${own} / ${g.count} · ${(G.S.pc && G.S.pc['n' + cur]) != null ? G.S.pc['n' + cur] : (g.opened || 0)} Packs geöffnet`;
    let t10 = $('#gn10'); if (!t10) { $('#openBtn').insertAdjacentHTML('afterend', '<button class="btn gn10" type="button" id="gn10" hidden>10 Packs öffnen</button>'); t10 = $('#gn10'); }
    t10.hidden = !(test || q.n + g.bonus >= 2);
  }
  /* 16.12.2026 (nur Admin): Gen mit Kauf-Packs – kein Gratis-Timer, normales Pack und Gold-Pack für Freakcoins */
  const mio = n => n >= 1e6 ? `${(n / 1e6).toLocaleString('de-DE')} Mio` : n.toLocaleString('de-DE');
  function ecoHome(g, sn) {
    const E = g.eco;
    $('#charges').innerHTML = '';
    $('#timer').innerHTML = `<strong>${sn}-Packs kaufen</strong> · ${B.cm(E.buy, 'b')} pro Pack`;
    $('#bonus').hidden = true;
    const lock = E.open === false; // 17.12.2026: erst 10 verschiedene Gen-1-Kronen
    if (lock) $('#timer').innerHTML = `<strong>${sn} ist noch gesperrt</strong> · ${E.albNeed ? `Krone aus Gen 1 oder ganzes Album mit allen Promos: <b>${E.alb} / ${E.albNeed}</b>` : `Ziehe erst ${E.crownsNeed === 1 ? 'eine Kronen-Karte' : `${E.crownsNeed} verschiedene Kronen-Karten`} aus Gen 1: <b>${E.crowns} / ${E.crownsNeed}</b>`}`; else $('#timer').innerHTML = '';
    const ob = $('#openBtn'); ob.hidden = false; ob.disabled = lock; ob.textContent = lock ? (E.crownsNeed === 1 ? 'Erst eine Gen-1-Krone ziehen' : `${E.crowns} / ${E.crownsNeed} Gen-1-Kronen`) : `Pack kaufen · ${mio(E.buy)}`; txt = true;
    let t10 = $('#gn10'); if (!t10) { ob.insertAdjacentHTML('afterend', '<button class="btn gn10" type="button" id="gn10" hidden>10 Packs öffnen</button>'); t10 = $('#gn10'); }
    t10.hidden = lock; t10.textContent = `10 Packs · ${mio(E.buy * 10)}`;
    let tf = $('#gnFree'); if (!tf) { t10.insertAdjacentHTML('beforebegin', '<button class="btn gn10 gnfree" type="button" id="gnFree" hidden></button>'); tf = $('#gnFree'); } // 19.12.2026: geschenkte Gen-Packs
    if (tf) { tf.hidden = lock || !(g.bonus > 0); tf.textContent = `${g.bonus > 1 ? `${Math.min(10, g.bonus)} geschenkte Packs öffnen · ${g.bonus} übrig` : 'Geschenktes Pack öffnen'}`; }
    let t100 = $('#gn100'); if (!t100) { t10.insertAdjacentHTML('afterend', '<button class="btn gn10" type="button" id="gn100" hidden></button>'); t100 = $('#gn100'); }
    if (t100) { t100.hidden = lock; t100.textContent = `100 Packs (beste 10) · ${mio(E.buy * 100)}`; }
    let t1k = $('#gn1000'); if (!t1k && t100) { t100.insertAdjacentHTML('afterend', '<button class="btn gn10" type="button" id="gn1000" hidden></button>'); t1k = $('#gn1000'); } // 21.12.2026: Admin + Jonas
    if (t1k) { t1k.hidden = lock || !(B.k1k || B.vip)(); t1k.textContent = Date.now() - arm1k < 3000 ? `Sicher? ${mio(E.buy * 1000)} bezahlen` : `1000 Packs (max. Promo) · ${mio(E.buy * 1000)}`; }
    const cards = DATA.find(x => x.id === cur), own = cards ? cards.cards.filter(c => (G.S.col[c.id] || 0) > 0).length : 0;
    $('#stats').textContent = `Sammlung ${own} / ${g.count} · ${(G.S.pc && G.S.pc['n' + cur]) != null ? G.S.pc['n' + cur] : (g.opened || 0)} Packs geöffnet`;
  }
  function open(n, gold, free) {
    const g = genOf(cur); if (!g) return;
    const E = g.eco, price = free ? 0 : E ? (gold ? E.gold : E.buy) * n : 0;
    const sv = !free && E && gold && E.goldS ? E.goldS * n : 0, canP = () => (sv ? (B.getCoins() && B.getCoins().inf) || (B.w2 && B.w2().s >= sv) : B.canPay(price)); // Silber ab 1 Mio
    G.startOpen({ fetch: async () => { const r = await API.post('/api/gen/open', { gen: cur, n, ...(gold ? { gold: true } : {}), ...(free ? { free: true } : {}) }); if (r.gens) { GS = r.gens; setTimeout(() => B.goldRefresh && B.goldRefresh(), 600); } if (r.coins != null && B.setCoins) B.setCoins(r.coins); return r; },
      sumText: k => `${n === 1000 ? `Beste 10 aus 1000 ${g.name}-${gold ? 'Gold-' : ''}Packs (alle behalten)` : n === 100 ? `Beste 10 aus 100 ${g.name}-${gold ? 'Gold-' : ''}Packs` : n === 10 ? `10 ${g.name}-${gold ? 'Gold-' : ''}Packs` : `${g.name}-${gold ? 'Gold-' : ''}Pack`} · ${k ? `${k} neue Karte${k > 1 ? 'n' : ''}` : 'keine neuen Karten'}`,
      ...(E && !free ? { again: { label: `Nochmal ${n}× · ${sv ? B.cmT(sv, 's') : B.cmT(price, 'b')}`, html: `Nochmal ${n}× · ${sv ? B.cm(sv, 's') : B.cm(price, 'b')}`, fn: () => { if (canP()) { if (gold) document.documentElement.classList.add('gpk'); open(n, gold); } else G.toast('Nicht genug Freakcoins'); } } } : {}) }); /* 20.12.2026: Gold-Optik auch beim „Nochmal“ */ // 19.12.2026 (Test Admin): „Nochmal“
  }

  /* Öffnen abfangen, solange eine Gen ab 2 gewählt ist */
  document.addEventListener('click', e => {
    if (e.target.closest('#genPick')) { e.stopPropagation(); if (GS) sheet(); return; }
    if (e.target.closest('#gn10')) { e.stopPropagation(); open(10); return; }
    if (e.target.closest('#gn100')) { e.stopPropagation(); open(100); return; }
    if (e.target.closest('#gn1000')) { e.stopPropagation(); if (G.opening) return; if (Date.now() - arm1k > 3000) { arm1k = Date.now(); SFX.play('tap'); home(); setTimeout(home, 3050); return; } arm1k = 0; open(1000); return; }
    if (e.target.closest('#gnFree')) { e.stopPropagation(); const g = genOf(cur); open(Math.min(10, (g && g.bonus) || 1) >= 10 ? 10 : 1, false, true); return; }
    if (!genMode()) return;
    if (e.target.closest('#openBtn') || e.target.closest('#homePack .pack')) { e.stopImmediatePropagation(); e.preventDefault(); if (!$('#openBtn').disabled && !G.opening) open(1); }
  }, true);
  const oh = G.onHome; G.onHome = () => { oh && oh(); if (!off && GS) home(); };
  setInterval(() => { if (genMode() && !document.hidden && !$('#v-home').hidden && !document.documentElement.classList.contains('zz')) home(); }, 1000); // 21.12.2026: nicht im Ruhemodus

  /* Album: alle Karten zusammen, oben nach Gen filtern */
  const prev = window.ALB_AFTER;
  window.ALB_AFTER = () => {
    prev && prev();
    const grid = $('#albGrid'); if (!grid) return;
    const vis = DATA.filter(d => genOf(d.id) && d.cards.length);
    let ch = $('#albGenF');
    if (!vis.length) { if (ch) ch.remove(); const x = $('#albGens'); if (x) x.remove(); return; }
    if (!ch) { $('#albChips').insertAdjacentHTML('beforebegin', '<div class="chips gn-chips" id="albGenF"></div>'); ch = $('#albGenF'); ch.addEventListener('click', e => { const b = e.target.closest('[data-gf]'); if (b) { albF = b.dataset.gf; window.ALB_AFTER(); } }); }
    ch.innerHTML = [['all', 'Alle Gens'], ['1', 'Gen 1'], ...vis.map(d => [String(d.id), `Gen ${d.id}`])].map(([k, l]) => `<button class="chip" type="button" data-gf="${k}" aria-pressed="${k === albF}">${esc(l)}</button>`).join('');
    let box = $('#albGens');
    if (!box) { (($('#albPromo')) || grid).insertAdjacentHTML('afterend', '<div id="albGens"></div>'); box = $('#albGens'); box.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) G.openViewer(+b.dataset.id); }); }
    const col = G.S.col || {}, sym = r => { const R = window.TCG.RAR[r]; return (R.lad === 'p' ? '◆' : R.lad === 's' ? '★' : R.lad === 'k' ? '♛' : '✦').repeat(R.n); };
    box.innerHTML = vis.filter(d => albF === 'all' || albF === String(d.id)).map(d => { const own = d.cards.filter(c => (col[c.id] || 0) > 0).length;
      /* 19.12.2026: dieselben Filter/Sortierung wie bei Gen 1 (Alle/Besitz/Fehlt/◆★✦, Suche, Sortieren) */
      const af = window.ALB_F ? window.ALB_F() : 'all';
      let list = d.cards.filter(c => af === 'all' || (af === 'own' ? (col[c.id] || 0) > 0 : af === 'miss' ? !((col[c.id] || 0) > 0) : c.rarity[0] === af));
      if (window.ALB_SORT) list = window.ALB_SORT(list);
      return `<div class="gn-sec" style="--gh:${HUE(d.id)}"><div class="sec-h"><h3>Gen ${d.id} · ${esc(d.name)}</h3><span>${own} / ${d.cards.length}</span></div><div class="alb-grid">${list.map(c => (col[c.id] || 0) > 0
        ? (window.LZ_WATCH ? `<button class="slotc lz" type="button" data-id="${c.id}" data-n="${col[c.id]}"></button>` : `<button class="slotc" type="button" data-id="${c.id}">${G.draw(c, 'mini')}${col[c.id] > 1 ? `<span class="cnt">×${col[c.id]}</span>` : ''}</button>`)
        : `<div class="slotc"><div class="miss"><span class="q">?</span><span class="mn">${String(c.no).padStart(3, '0')}</span><span class="mr">${sym(c.rarity)}</span></div></div>`).join('')}</div></div>`; }).join('');
    if (window.LZ_WATCH) window.LZ_WATCH(box);
    const gv = !!($('#grView') && !$('#grView').hidden); // 16.12.2026: Gradings offen → Album-Teile ausgeblendet lassen (vorher kam hier die normale Sammlung zurück)
    const g1 = !gv && (albF === 'all' || albF === '1');
    grid.hidden = !g1; const pr = $('#albPromo'); if (pr) pr.hidden = !g1;
    const ah = $('#v-album .alb-head'); if (ah) ah.hidden = gv; const cx = $('#albChips'); if (cx) cx.hidden = gv; const lx = $('#albLad'); if (lx) lx.hidden = !g1; ch.hidden = gv; box.hidden = gv;
  };

  /* Für gold.js: Gen-2-Gold-Pack auf der Gold-Seite */
  G.genOpen = () => { if (!genMode()) return false; if (!$('#openBtn').disabled && !G.opening) open(1); return true; };
  /* 19.12.2026: Gen-Filter überall (Album, Gradings, Karten-Auswahl) – gleicher Wert wie die Album-Chips */
  B.genOfId = id => { id = +id; const b = id > 500000 ? id - 500000 : id > 1000 && id < 10000 ? id - 1000 : id; return b > 10000 ? Math.floor(b / 10000) : 1; };
  B.genF = () => albF; B.setGenF = v => { albF = v; if (window.ALB_AFTER) window.ALB_AFTER(); };
  B.genChips = (val, attr = 'data-gf') => { const vis = DATA.filter(d => genOf(d.id) && d.cards.length); return vis.length ? `<div class="chips gn-chips">${[['all', 'Alle Gens'], ['1', 'Gen 1'], ...vis.map(d => [String(d.id), `Gen ${d.id}`])].map(([k, l]) => `<button class="chip" type="button" ${attr}="${k}" aria-pressed="${k === val}">${l}</button>`).join('')}</div>` : ''; };
  B.gen = { open: (n, gold, free) => open(n, gold, free), state: () => genOf(cur), cards: () => (DATA.find(x => x.id === cur) || { cards: [] }).cards, goldFree: () => open(1, true, true), eco: () => (genAct() && (genOf(cur) || {}).eco) || null, cover: () => ((DATA.find(x => x.id === cur) || {}).pack) || null, name: () => (genOf(cur) || {}).name || '', id: () => cur, gold: n => open(n, true) };
  loadCards().then(load);
  setInterval(() => { if (!document.hidden && !off && !$('#v-home').hidden && !document.documentElement.classList.contains('zz')) API.get('/api/gens').then(r => { GS = r; picker(); }).catch(() => { }); }, 300000);
})();
