/* Gold-Pack (Test Admin, 14.12.2026): rechts neben dem normalen Pack, per Wischen wechseln.
   Gleiches Set, 500.000 pro Pack (×1 / ×10), keine garantierten Plätze – meist Häufige, dafür viel bessere Chancen auf
   Promo, Weihnachten, Krone, 1 von 5 und 1 von 1. Freischalten: ganzes Set (ohne Promos) gesammelt. Server: /api/gold, /api/gold/buy */
(function () {
  const B = window.BETA, $ = B.$, fmtN = B.fmtN, H = document.documentElement;
  let ST = null, page = 0, arm = 0, armT = 0;
  const odds = x => '1:' + fmtN(Math.round(1 / x));
  /* 16.12.2026: Gen 2 gewählt → Gold-Seite = Gen-2-Gold-Pack, kein Promo-Pack (Seite −1 gesperrt). Daten aus gens.js (B.gen) */
  const g2 = () => !!(B.gen && B.gen.eco());
  const mioS = n => n >= 1e6 ? `${(n / 1e6).toLocaleString('de-DE')} Mio` : fmtN(n);
  /* 20.12.2026: Gen-2-Gold-Pack kostet Silber (eco.goldS vom Server, nur Tester) */
  const gpr = (E, n) => (E.goldS ? B.cm(E.goldS * n, 's') : B.cm ? B.cm(E.gold * n, 'b') : mioS(E.gold * n));
  const gcan = (E, n) => (E.goldS ? (B.getCoins() && B.getCoins().inf) || (B.w2 && B.w2().s >= E.goldS * n) : B.canPay(E.gold * n));
  B.goldTasks = () => { if (ST) tasksSheet(); };
  async function load() { try { ST = await API.get('/api/gold'); } catch { ST = null; } mount(); if (ST) taskBtn(); if (ST && ST.gift) { SFX.play('god'); G.toast(`Gold-Pack freigeschaltet – ${ST.gift} Gratis-Gold-Packs geschenkt!`); } }
  function mount() {
    const spot = $('#v-home .pack-spot'); if (!ST || !spot || !$('#homePack')) return;
    if (!$('#gpPager')) {
      spot.insertAdjacentHTML('afterbegin', '<div class="gp-pager" id="gpPager"><div class="gp-track" id="gpTrack"></div></div>');
      const pg = $('#gpPager'), tr = $('#gpTrack'); tr.appendChild($('#homePack')); $('#homePack').classList.add('gp-slide');
      tr.insertAdjacentHTML('afterbegin', '<div class="gp-slide" id="promoPack"></div>'); // 15.12.2026: Promo-Pack links (Seite −1)
      tr.insertAdjacentHTML('beforeend', '<div class="gp-slide" id="goldPack"></div>');
      spot.insertAdjacentHTML('beforeend', '<div class="gp-dots" id="gpDots"><button type="button" data-gp="-1" aria-label="Promo-Pack"></button><button type="button" data-gp="0" aria-label="Normales Pack"></button><button type="button" data-gp="1" aria-label="Gold-Pack"></button></div>');
      $('#openBtn').insertAdjacentHTML('beforebegin', '<div class="gp-ctl" id="gpCtl"></div>');
      /* Wechseln per Verschiebung (kein Browser-Scrollen – das blieb auf dem iPhone teils hängen): GP.set beim Ziehen, GP.snap zum Einrasten */
      let off = 0, anim = 0;
      const set = x => { off = x; tr.style.transform = `translate3d(${x}px,0,0)`; };
      const snap = p => {
        p = Math.max(GP.min(), Math.min(1, p)); const a = off, b = -(p + 1) * pg.clientWidth, t0 = performance.now(), ms = Math.min(340, 170 + Math.abs(b - a) * .45);
        cancelAnimationFrame(anim); if (p !== page) { page = p; SFX.play('tap'); apply(); }
        const step = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); set(a + (b - a) * e); if (k < 1) anim = requestAnimationFrame(step); else { anim = 0; set(b); document.documentElement.classList.remove('swp'); } };
        anim = requestAnimationFrame(step);
      };
      window.GP = { el: pg, page: () => page, off: () => off, stop: () => { cancelAnimationFrame(anim); anim = 0; }, set, snap, w: () => pg.clientWidth, min: () => (g2() ? 0 : -1), max: () => 1, lo: () => -2 * pg.clientWidth, hi: () => (g2() ? -pg.clientWidth : 0) };
      const fit = () => { if (!anim) set(-(page + 1) * pg.clientWidth); }; addEventListener('resize', fit); fit(); if (window.ResizeObserver) new ResizeObserver(fit).observe(pg); // Breite kann sich nach dem Start noch ändern
      $('#gpDots').addEventListener('click', e => { const b = e.target.closest('[data-gp]'); if (b) GP.snap(+b.dataset.gp); });
      $('#gpCtl').addEventListener('click', e => { if (e.target.closest('[data-g2free]')) { if (!G.opening) { H.classList.add('gpk'); B.gen.goldFree(); } return; } const b = e.target.closest('[data-gbuy]'); if (b) { buy(+b.dataset.gbuy); return; } if (e.target.closest('[data-gtasks]')) { SFX.play('tap'); tasksSheet(); return; } if (e.target.closest('[data-gfree]')) openFree(); });
      spot.insertAdjacentHTML('beforeend', '<button type="button" class="gp-hint" id="gpHint"><b>GOLD-PACK</b><i>›</i></button><button type="button" class="gp-hint pp-hint" id="ppHint"><i>‹</i><b>PROMO</b></button><i class="pp-edge" aria-hidden="true"></i>');
      $('#gpHint').addEventListener('click', () => GP.snap(page === 0 ? 1 : 0));
      $('#ppHint').addEventListener('click', () => GP.snap(page === -1 ? 0 : -1));
    }
    drawPack(); apply(); if (B.promoMount) B.promoMount();
  }
  function drawPack() {
    const el = $('#goldPack'); if (!el) return;
    const ul = g2() ? B.gen.eco().unlocked : ST.unlocked; el.dataset.g = g2() ? B.gen.id() : 1;
    el.innerHTML = `<div class="gp-wrap${ul ? '' : ' locked'}">${G.packHTML('idle-bob gold', g2() && B.gen.cover() ? { cover: B.gen.cover() } : null)}${ul ? '' : '<div class="gp-lock"><b><svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm2.4 0h5.2V7a2.6 2.6 0 0 0-5.2 0z"/></svg></b></div>'}</div>`;
    const gt = el.querySelector('.p-gt'); if (gt && g2() && G.gtHTML) gt.innerHTML = G.gtHTML(B.gen.name(), `Gen. ${B.gen.id()}`);
    const p = el.querySelector('.pack'); if (window.TCG && TCG.tilt) TCG.tilt(p, { idle: true, strength: .6 });
    p.addEventListener('click', () => { const E = g2() ? B.gen.eco() : null; if (E ? E.unlocked : ST.unlocked) buy(1); else { SFX.play('tap'); G.toast(E ? `Sammle erst alle ${E.need} Karten aus dem normalen ${B.gen.name()}-Pack` : `Sammle erst alle ${ST.total} Karten des Sets`); } });
  }
  function apply() {
    if (g2() && page === -1) { GP.snap(0); return; }
    H.classList.toggle('g2', g2());
    H.classList.toggle('gpage', page === 1); H.classList.toggle('ppage', page === -1);
    const h = $('#gpHint'); if (h) h.innerHTML = page === 1 ? '<i>‹</i><b>NORMAL</b>' : page === -1 ? '<b>NORMAL</b><i>›</i>' : '<b>GOLD-PACK</b><i>›</i>';
    const hp = $('#ppHint'); if (hp) hp.hidden = page !== 0; B.onPage && B.onPage(page);
    document.querySelectorAll('#gpDots [data-gp]').forEach(b => b.classList.toggle('on', +b.dataset.gp === page));
    ctl();
  }
  const pcN = k => { const pc = G.S.pc || {}; return pc[k] != null ? `<small class="gp-pc">${fmtN(pc[k])} ${k[0] === 'g' ? 'Gold-' : ''}Packs davon geöffnet</small>` : ''; }; // 19.12.2026: Zähler nur für dieses Pack
  function ctl() {
    const c = $('#gpCtl'); if (!c || !ST) return;
    if (g2()) { const E = B.gen.eco(), nm = B.gen.name(), armed = Date.now() - armT < 3000 ? arm : 0;
      c.innerHTML = !E.unlocked ? `${E.gfree ? `<button type="button" class="cta gp-b free" data-g2free>Gratis-Gold-Pack öffnen${E.gfree > 1 ? ` · ${E.gfree} übrig` : ''}</button>` : ''}<div class="gp-info"><b>${nm.toUpperCase()} · GOLD-PACK</b><span>Wird freigeschaltet, wenn du alle ${E.need} Karten gesammelt hast, die es im normalen ${nm}-Pack gibt (◆ bis ★★ und ✦).</span>
        <div class="gp-bar"><i style="width:${Math.min(100, E.have / Math.max(1, E.need) * 100).toFixed(1)}%"></i></div><small>${E.have} / ${E.need} Karten</small></div>`
        : `${E.gfree ? `<button type="button" class="cta gp-b free" data-g2free>Gratis-Gold-Pack öffnen${E.gfree > 1 ? ` · ${E.gfree} übrig` : ''}</button>` : ''}<div class="gp-info"><b>${nm.toUpperCase()} · GOLD-PACK</b><span>Die 5. Karte ist die besondere: ★ bis Gold, Shiny, Sonder-Designs, mit viel Glück Kronen und 1 von 1.</span></div>
        <button type="button" class="cta gp-b${armed === 1 ? ' armed' : ''}${gcan(E, 1) ? '' : ' poor'}" data-gbuy="1">${armed === 1 ? `Sicher? ${gpr(E, 1)} bezahlen` : `Gold-Pack kaufen · ${gpr(E, 1)}`}</button>
        <button type="button" class="cta gp-b ten${armed === 10 ? ' armed' : ''}${gcan(E, 10) ? '' : ' poor'}" data-gbuy="10">${armed === 10 ? `Sicher? ${gpr(E, 10)} bezahlen` : `10 Gold-Packs · ${gpr(E, 10)}`}</button>${true ? `<button type="button" class="cta gp-b ten${armed === 100 ? ' armed' : ''}" data-gbuy="100">${armed === 100 ? `Sicher? ${gpr(E, 100)} bezahlen` : `100 Gold-Packs · beste 10 · ${gpr(E, 100)}`}</button>` : ''}${(B.k1k || B.vip)() ? `<button type="button" class="cta gp-b ten${armed === 1000 ? ' armed' : ''}" data-gbuy="1000">${armed === 1000 ? `Sicher? ${gpr(E, 1000)} bezahlen` : `1000 Gold-Packs · max. Promo · ${gpr(E, 1000)}`}</button>` : ''}${pcN('g' + B.gen.id())}`;
      return; }
    if (!ST.unlocked) {
      c.innerHTML = `<div class="gp-info"><b>GOLD-PACK</b><span>Wird freigeschaltet, wenn du alle ${ST.total} Karten des Sets gesammelt hast (Promos zählen nicht).</span>
        <div class="gp-bar"><i style="width:${Math.min(100, ST.have / ST.total * 100).toFixed(1)}%"></i></div><small>${ST.have} / ${ST.total} Karten</small></div>${taskBtn()}`;
      return;
    }
    const armed = Date.now() - armT < 3000 ? arm : 0, O = ST.odds;
    c.innerHTML = `${pcN('g1')}<div class="gp-info"><b>GOLD-PACK</b><span>Keine garantierten Karten – meist Häufige, aber viel bessere Chancen auf das ganz Seltene.</span>
      <div class="gp-odds">${O.x3 ? `<span>✦✦✦ ${odds(O.x3)}</span>` : ''}${O.gold ? `<span>Gold ${odds(O.gold)}</span>` : ''}<span>Weihnachten ${odds(O.xmas)}</span><span>Promo ${odds(O.promo)}</span><span>Krone ${odds(O.crown)}</span><span>und vielleicht noch mehr …</span></div></div>
      ${ST.free ? `<button type="button" class="cta gp-b free" data-gfree>Gratis-Gold-Pack öffnen${ST.free > 1 ? ` · ${ST.free} übrig` : ''}</button>` : ''}
      <button type="button" class="cta gp-b${armed === 1 ? ' armed' : ''}${B.canPay(ST.price) ? '' : ' poor'}" data-gbuy="1">${armed === 1 ? `Sicher? ${fmtN(ST.price)} bezahlen` : `Gold-Pack kaufen · ${fmtN(ST.price)}`}</button>
      <button type="button" class="cta gp-b ten${armed === 10 ? ' armed' : ''}${B.canPay(ST.price * 10) ? '' : ' poor'}" data-gbuy="10">${armed === 10 ? `Sicher? ${fmtN(ST.price * 10)} bezahlen` : `10 Gold-Packs · ${fmtN(ST.price * 10)}`}</button>${true ? `<button type="button" class="cta gp-b ten${armed === 100 ? ' armed' : ''}" data-gbuy="100">${armed === 100 ? `Sicher? ${fmtN(ST.price * 100)} bezahlen` : `100 Gold-Packs · beste 10 · ${fmtN(ST.price * 100)}`}</button>` : ''}${(B.k1k || B.vip)() ? `<button type="button" class="cta gp-b ten${armed === 1000 ? ' armed' : ''}" data-gbuy="1000">${armed === 1000 ? `Sicher? ${fmtN(ST.price * 1000)} bezahlen` : `1000 Gold-Packs · max. Promo · ${fmtN(ST.price * 1000)}`}</button>` : ''}${taskBtn()}`;
  }
  function taskBtn() {
    const ready = ST.unlocked ? ST.tasks.filter(t => t.have >= t.goal && !t.claimed).length : 0, done = ST.tasks.filter(t => t.claimed).length;
    if (B.dock) B.dock('g', { ready, p: Math.round(done / Math.max(1, ST.tasks.length) * 100) }); // 20.12.2026: Gold-Aufgaben als Knopf unten links
    return `<button type="button" class="gp-tk${ready ? ' hot' : ''}" data-gtasks><span class="gp-tki">★</span><span><b>Gold-Aufgaben</b><small>${ST.unlocked ? `${done}/${ST.tasks.length} diese Woche · Belohnung: Gratis-Gold-Packs` : 'Mit vollem Set freischalten'}</small></span>${ready ? `<i>${ready} abholen</i>` : '<em>›</em>'}</button>`;
  }
  const left = ms => { const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24; return d ? `${d} T ${h} Std` : `${h} Std`; };
  function tasksSheet() {
    const sh = B.sheet('gpTasks');
    sh.body.innerHTML = `<h3>Gold-Aufgaben</h3><p class="cs-sub">${ST.unlocked ? `Neue Aufgaben in ${left(ST.endsIn)} · jede gibt Gratis-Gold-Packs` : `Freischalten mit vollem Set (${ST.have}/${ST.total}). Der Fortschritt zählt aber schon.`}</p>
      <div class="gp-tl">${ST.tasks.map(t => { const ok = t.have >= t.goal; return `<div class="gp-t${t.claimed ? ' done' : ''}${!ST.unlocked ? ' lock' : ''}">
        <div class="gp-tt"><b>${t.n}</b><div class="gp-bar"><i style="width:${(t.have / t.goal * 100).toFixed(1)}%"></i></div><small>${fmtN(t.have)} / ${fmtN(t.goal)}</small></div>
        ${t.claimed ? '<span class="gp-ok">✓</span>' : ok && ST.unlocked ? `<button type="button" class="btn prime" data-gclaim="${t.id}">${t.r} Gold-Pack${t.r > 1 ? 's' : ''}</button>` : `<span class="gp-rw">${t.r} ${t.r > 1 ? 'Packs' : 'Pack'}</span>`}</div>`; }).join('')}</div>`;
    sh.hidden = false;
    sh.body.onclick = async e => {
      const b = e.target.closest('[data-gclaim]'); if (!b) return; b.disabled = true;
      try { ST = await API.post('/api/gold/claim', { task: +b.dataset.gclaim }); SFX.play('god'); G.toast('Gratis-Gold-Pack erhalten!'); tasksSheet(); ctl(); } catch (er) { G.toast(er.message); b.disabled = false; }
    };
  }
  function openFree(n = 1) {
    if (G.opening || !ST || !ST.free) return; H.classList.add('gpk');
    G.startOpen({ fetch: () => API.post('/api/gold/free', n > 1 ? { n } : undefined), sumText: k => `${n === 100 ? 'Beste 10 aus 100 Gratis-Gold-Packs' : n > 1 ? `${n} Gratis-Gold-Packs` : 'Gratis-Gold-Pack'} · ${k ? `${k} neue Karte${k > 1 ? 'n' : ''}` : 'keine neuen Karten'}` });
    setTimeout(load, 1500);
  }
  function buy(n) {
    const E = g2() ? B.gen.eco() : null;
    if (G.opening || !ST || !(E ? E.unlocked : ST.unlocked)) return;
    if (E ? !gcan(E, n) : !B.canPay(ST.price * n)) { G.toast(E && E.goldS ? 'Nicht genug Silber' : 'Nicht genug Freakcoins'); return; }
    if (arm !== n || Date.now() - armT > 3000) { arm = n; armT = Date.now(); SFX.play('tap'); ctl(); setTimeout(ctl, 3050); return; }
    arm = 0; ctl(); H.classList.add('gpk');
    if (E) { B.gen.gold(n); return; }
    goldOpen(n);
  }
  /* 19.12.2026 (Test Admin): „Nochmal“ im Pack, 100 Gold-Packs → nur die besten 10 */
  function goldOpen(n) {
    setTimeout(load, 2500); H.classList.add('gpk');
    G.startOpen({ fetch: () => API.post('/api/gold/buy', { n }), sumText: k => `${n === 1000 ? 'Beste 10 aus 1000 Gold-Packs (alle behalten)' : n === 100 ? 'Beste 10 aus 100 Gold-Packs' : n === 10 ? '10 Gold-Packs' : 'Gold-Pack'} · ${k ? `${k} neue Karte${k > 1 ? 'n' : ''}` : 'keine neuen Karten'}`,
      again: { label: `Nochmal ${n}× · ${mioS(ST.price * n)}`, html: B.cm ? `Nochmal ${n}× · ${B.cm(ST.price * n, 'b')}` : null, fn: () => { if (B.canPay(ST.price * n)) goldOpen(n); else G.toast('Nicht genug Freakcoins'); } } });
  }
  const oh = G.onHome; G.onHome = () => { oh && oh(); if (!G.opening) H.classList.remove('gpk'); if (ST) { if (!$('#gpPager')) mount(); else ctl(); } };
  load();
  B.goldFree = openFree; B.goldBuy = goldOpen; B.goldLoad = load; B.goldState = () => ST;
  B.goldRefresh = () => { if (!ST) return; if ($('#gpPager')) { drawPack(); apply(); } };
})();
