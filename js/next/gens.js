/* Gens (Test Admin, 15.12.2026): Feld auf dem Startbildschirm → Gen auswählen → deren Packs öffnen. Album: alle Karten zusammen, Filter nach Gen.
   Karten: data/gens.json (im Karten-Editor angelegt). Server: GET /api/gens, POST /api/gen/open { gen, n } */
(function () {
  const B = window.BETA, $ = s => document.querySelector(s), esc = B.esc;
  const KEY = 'tcg.gen';
  let GS = null, DATA = [], cur = 1, off = false, albF = 'all', txt = false, orig = null;
  /* Gleiches Pack für jede Gen – nur das Bild darauf wechselt (Feld pack in data/gens.json, im Editor über ⚙︎ setzen) */
  function cover() {
    const P = G.pack; if (!P) return;
    const d = genMode() ? DATA.find(x => x.id === cur) : null, want = d && d.pack ? d.pack : null;
    if (want) { if (orig === null) orig = P.cover || ''; if (P.cover !== want) { P.cover = want; document.querySelectorAll('#homePack img.p-cov').forEach(i => { i.src = want; }); } }
    else if (orig !== null) { P.cover = orig || null; document.querySelectorAll('#homePack img.p-cov').forEach(i => { if (orig) i.src = orig; }); orig = null; }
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
    for (const g of DATA) { g.cards = (g.cards || []).filter(c => c.name && c.img && ['art', 'cut', 'bg', 'cutL', 'cutR'].some(k => c.img[k])); const tot = g.cards.length; /* 16.12.2026: leere Vorlagen (ohne Artwork) gehören noch nicht zum Set */ g.cards.forEach(c => { c.gen = g.id; c.gtot = tot; G.byId.set(c.id, c); }); }
    window.GEN_CARDS = DATA.flatMap(g => g.cards);
  }
  async function load() {
    try { GS = await API.get('/api/gens'); } catch (e) { if (e.status === 403) { off = true; cur = 1; } return; }
    if (cur > 1 && !genOf(cur)) cur = 1;
    picker(); G.renderHome();
  }

  /* Feld „Gen wählen“ über dem Pack */
  function picker() {
    if (off || !GS) return;
    let b = $('#genPick');
    if (!b) { $('#v-home').insertAdjacentHTML('afterbegin', '<button class="gn-pick" type="button" id="genPick" aria-haspopup="dialog"></button>'); b = $('#genPick'); }
    const g = genOf(cur), ready = GS.gens.reduce((a, x) => a + (x.id !== cur && x.n + x.bonus > 0 ? 1 : 0), 0);
    b.style.setProperty('--gh', cur > 1 ? HUE(cur) : 265);
    b.innerHTML = `<span class="gn-k">Gen</span><b>${cur > 1 ? esc(g.name) : 'Gen 1 · Brainrot'}</b>${ready ? `<i class="gn-dot">${ready}</i>` : ''}<span class="gn-arr">▾</span>`;
  }
  function sheet() {
    const sh = B.sheet('genSheet'), g1 = G.S;
    const row = (id, name, sub, n, bonus, cnt, live) => `<button type="button" class="gn-row${id === cur ? ' on' : ''}" data-gen="${id}" style="--gh:${id > 1 ? HUE(id) : 265}">
      <span class="gn-pk"><b>${id}</b></span><span class="gn-tx"><b>${esc(name)}</b><small>${esc(sub || `${cnt} Karten`)}${live === false ? ' · nur Admin' : ''}</small></span>
      <span class="gn-n">${n + bonus > 0 ? `${n + bonus} Pack${n + bonus > 1 ? 's' : ''}` : '–'}</span></button>`;
    sh.body.innerHTML = `<h3>Gen wählen</h3><p class="cs-sub">Jede Gen hat eigene Karten und eigene Packs.</p><div class="gn-list">
      ${row(1, 'Gen 1 · Brainrot', `${G.cards.length} Karten`, g1.packs ? g1.packs.n : 0, g1.bonus || 0, G.cards.length)}
      ${GS.gens.map(g => row(g.id, g.name, g.sub ? `${g.sub} · ${g.count} Karten` : `${g.count} Karten`, g.n, g.bonus, g.count, g.live)).join('')}</div>
      ${G.S.admin ? '<p class="cs-sub">Neue Gens legst du im Karten-Editor an (Knopf „+ Neue Gen“).</p>' : ''}`;
    sh.hidden = false;
    sh.body.onclick = e => { const r = e.target.closest('[data-gen]'); if (!r) return; cur = +r.dataset.gen; try { localStorage.setItem(KEY, String(cur)); } catch (er) { /* egal */ } sh.hidden = true; if (window.GP && GP.page() !== 0) GP.set && GP.set(0); picker(); G.renderHome(); SFX.play('tap'); };
  }

  /* Startbildschirm: Anzeige der gewählten Gen */
  const genMode = () => !off && cur > 1 && !!genOf(cur) && !(window.GP && GP.page && GP.page() !== 0);
  function home() {
    picker(); cover();
    const hp = $('#homePack'); if (hp) { hp.classList.toggle('gn-on', genMode()); let t = hp.querySelector('.gn-tag'); if (!t) { hp.insertAdjacentHTML('beforeend', '<span class="gn-tag"></span>'); t = hp.querySelector('.gn-tag'); } const g = genOf(cur); t.textContent = g ? g.name : ''; t.style.setProperty('--gh', HUE(cur)); }
    $('#v-home').classList.toggle('gn-eco', genMode() && !!(genOf(cur) || {}).eco); const gb = $('#gnGoldW'); if (gb) gb.hidden = !$('#v-home').classList.contains('gn-eco');
    if (!genMode()) { const x = $('#gn10'); if (x) x.hidden = true; if (txt && !(window.GP && GP.page && GP.page() !== 0)) $('#openBtn').textContent = 'Pack öffnen'; txt = false; return; }
    const g = genOf(cur), test = G.S.test, now = Date.now(), sn = esc(g.name.split('·')[0].trim());
    if (g.eco) { ecoHome(g, sn); return; }
    const q = { n: g.n, t: g.t }; const gained = q.n >= GS.max ? 0 : Math.floor((now - q.t) / GS.period); if (gained > 0) { q.n = Math.min(GS.max, q.n + gained); q.t += gained * GS.period; }
    $('#charges').innerHTML = [...Array(GS.max).keys()].map(i => test || i < q.n ? '<i class="full"></i>' : `<i><b style="--f:${i === q.n ? Math.min(100, (now - q.t) / GS.period * 100).toFixed(1) : 0}%"></b></i>`).join('');
    $('#timer').innerHTML = test ? '<strong>Testmodus</strong> · unbegrenzte Packs' : q.n >= GS.max ? `<strong>${GS.max} ${sn}-Packs bereit</strong>` : `${q.n ? `<strong>${q.n} Pack${q.n > 1 ? 's' : ''} bereit</strong> · ` : ''}Nächstes ${sn}-Pack in <strong>${fmtT(q.t + GS.period - now)}</strong>`;
    $('#bonus').hidden = test || !g.bonus; $('#bonus').innerHTML = `<b>+${g.bonus}</b> Bonus-Pack${g.bonus === 1 ? '' : 's'}`;
    $('#openBtn').disabled = !(test || q.n + g.bonus > 0); $('#openBtn').textContent = `${g.name.split('·')[0].trim()}-Pack öffnen`; txt = true;
    const cards = DATA.find(x => x.id === cur), own = cards ? cards.cards.filter(c => (G.S.col[c.id] || 0) > 0).length : 0;
    $('#stats').textContent = `Sammlung ${own} / ${g.count} · ${g.opened || 0} Packs geöffnet`;
    let t10 = $('#gn10'); if (!t10) { $('#openBtn').insertAdjacentHTML('afterend', '<button class="btn gn10" type="button" id="gn10" hidden>10 Packs öffnen</button>'); t10 = $('#gn10'); }
    t10.hidden = !(test || q.n + g.bonus >= 2);
  }
  /* 16.12.2026 (nur Admin): Gen mit Kauf-Packs – kein Gratis-Timer, normales Pack und Gold-Pack für Freakcoins */
  const mio = n => n >= 1e6 ? `${(n / 1e6).toLocaleString('de-DE')} Mio` : n.toLocaleString('de-DE');
  let goldArm = null;
  function ecoHome(g, sn) {
    const E = g.eco;
    $('#charges').innerHTML = '';
    $('#timer').innerHTML = `<strong>${sn}-Packs kaufen</strong> · ${mio(E.buy)} Freakcoins pro Pack`;
    $('#bonus').hidden = true;
    const ob = $('#openBtn'); ob.hidden = false; ob.disabled = false; ob.textContent = `${sn}-Pack kaufen · ${mio(E.buy)}`; txt = true;
    let t10 = $('#gn10'); if (!t10) { ob.insertAdjacentHTML('afterend', '<button class="btn gn10" type="button" id="gn10" hidden>10 Packs öffnen</button>'); t10 = $('#gn10'); }
    t10.hidden = false; t10.textContent = `10 Packs kaufen · ${mio(E.buy * 10)}`;
    let w = $('#gnGoldW'); if (!w) { t10.insertAdjacentHTML('afterend', '<div class="gn-goldw" id="gnGoldW"><button class="btn gn-gold" type="button" id="gnGold"></button><button class="btn gn-gold sm" type="button" id="gnGold10"></button><small id="gnGoldT"></small></div>'); w = $('#gnGoldW'); }
    w.hidden = false;
    const arm = goldArm && Date.now() - goldArm.t < 3000 ? goldArm.n : 0;
    $('#gnGold').disabled = !E.unlocked; $('#gnGold10').hidden = !E.unlocked;
    $('#gnGold').textContent = !E.unlocked ? `🔒 ${sn}-Gold-Pack` : arm === 1 ? `Nochmal tippen: ${mio(E.gold)} zahlen` : `${sn}-Gold-Pack · ${mio(E.gold)}`;
    $('#gnGold10').textContent = arm === 10 ? `Nochmal tippen: ${mio(E.gold * 10)}` : `10× · ${mio(E.gold * 10)}`;
    $('#gnGoldT').textContent = E.unlocked ? 'Gold-Packs: alle Seltenheiten, auch Sonder-Designs, Kronen und 1 von 1' : `Frei, wenn du alle ${sn}-Karten gesammelt hast: ${E.have} / ${E.need}`;
    const cards = DATA.find(x => x.id === cur), own = cards ? cards.cards.filter(c => (G.S.col[c.id] || 0) > 0).length : 0;
    $('#stats').textContent = `Sammlung ${own} / ${g.count} · ${g.opened || 0} Packs geöffnet`;
  }
  function open(n, gold) {
    const g = genOf(cur); if (!g) return;
    G.startOpen({ fetch: async () => { const r = await API.post('/api/gen/open', { gen: cur, n, ...(gold ? { gold: true } : {}) }); if (r.gens) GS = r.gens; if (r.coins != null && B.setCoins) B.setCoins(r.coins); return r; },
      sumText: k => `${n === 10 ? `10 ${g.name}-${gold ? 'Gold-' : ''}Packs` : `${g.name}-${gold ? 'Gold-' : ''}Pack`} · ${k ? `${k} neue Karte${k > 1 ? 'n' : ''}` : 'keine neuen Karten'}` });
  }
  function goldTap(n) {
    const g = genOf(cur); if (!g || !g.eco || !g.eco.unlocked || G.opening) return;
    if (!(goldArm && Date.now() - goldArm.t < 3000 && goldArm.n === n)) { goldArm = { t: Date.now(), n }; ecoHome(g, esc(g.name.split('·')[0].trim())); SFX.play('tap'); return; }
    goldArm = null; open(n, true);
  }
  /* Öffnen abfangen, solange eine Gen ab 2 gewählt ist */
  document.addEventListener('click', e => {
    if (e.target.closest('#genPick')) { e.stopPropagation(); if (GS) sheet(); return; }
    if (e.target.closest('#gn10')) { e.stopPropagation(); open(10); return; }
    if (e.target.closest('#gnGold')) { e.stopPropagation(); goldTap(1); return; }
    if (e.target.closest('#gnGold10')) { e.stopPropagation(); goldTap(10); return; }
    if (!genMode()) return;
    if (e.target.closest('#openBtn') || e.target.closest('#homePack .pack')) { e.stopImmediatePropagation(); e.preventDefault(); if (!$('#openBtn').disabled && !G.opening) open(1); }
  }, true);
  const oh = G.onHome; G.onHome = () => { oh && oh(); if (!off && GS) home(); };
  setInterval(() => { if (genMode() && !document.hidden && !$('#v-home').hidden) home(); }, 1000);

  /* Album: alle Karten zusammen, oben nach Gen filtern */
  const prev = window.ALB_AFTER;
  window.ALB_AFTER = () => {
    prev && prev();
    const grid = $('#albGrid'); if (!grid) return;
    const vis = DATA.filter(d => genOf(d.id) && d.cards.length);
    let ch = $('#albGenF');
    if (!vis.length) { if (ch) ch.remove(); const x = $('#albGens'); if (x) x.remove(); return; }
    if (!ch) { $('#albChips').insertAdjacentHTML('beforebegin', '<div class="chips gn-chips" id="albGenF"></div>'); ch = $('#albGenF'); ch.addEventListener('click', e => { const b = e.target.closest('[data-gf]'); if (b) { albF = b.dataset.gf; window.ALB_AFTER(); } }); }
    ch.innerHTML = [['all', 'Alle Gens'], ['1', 'Gen 1'], ...vis.map(d => [String(d.id), d.name])].map(([k, l]) => `<button class="chip" type="button" data-gf="${k}" aria-pressed="${k === albF}">${esc(l)}</button>`).join('');
    let box = $('#albGens');
    if (!box) { (($('#albPromo')) || grid).insertAdjacentHTML('afterend', '<div id="albGens"></div>'); box = $('#albGens'); box.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) G.openViewer(+b.dataset.id); }); }
    const col = G.S.col || {}, sym = r => { const R = window.TCG.RAR[r]; return (R.lad === 'p' ? '◆' : R.lad === 's' ? '★' : R.lad === 'k' ? '♛' : '✦').repeat(R.n); };
    box.innerHTML = vis.filter(d => albF === 'all' || albF === String(d.id)).map(d => { const own = d.cards.filter(c => (col[c.id] || 0) > 0).length;
      return `<div class="gn-sec" style="--gh:${HUE(d.id)}"><div class="sec-h"><h3>${esc(d.name)}</h3><span>${own} / ${d.cards.length}</span></div><div class="alb-grid">${d.cards.map(c => (col[c.id] || 0) > 0
        ? `<button class="slotc" type="button" data-id="${c.id}">${G.draw(c, 'mini')}${col[c.id] > 1 ? `<span class="cnt">×${col[c.id]}</span>` : ''}</button>`
        : `<div class="slotc"><div class="miss"><span class="q">?</span><span class="mn">${String(c.no).padStart(3, '0')}</span><span class="mr">${sym(c.rarity)}</span></div></div>`).join('')}</div></div>`; }).join('');
    const g1 = albF === 'all' || albF === '1';
    grid.hidden = !g1; const pr = $('#albPromo'); if (pr) pr.hidden = !g1;
    [$('#albChips'), $('#albLad')].forEach(x => { if (x) x.hidden = !g1; });
  };

  loadCards().then(load);
  setInterval(() => { if (!document.hidden && !off) API.get('/api/gens').then(r => { GS = r; picker(); }).catch(() => { }); }, 120000);
})();
