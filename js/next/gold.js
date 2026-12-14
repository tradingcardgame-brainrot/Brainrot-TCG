/* Gold-Pack (Test Admin, 14.12.2026): rechts neben dem normalen Pack, per Wischen wechseln.
   Gleiches Set, 500.000 pro Pack (×1 / ×10), keine garantierten Plätze – meist Häufige, dafür viel bessere Chancen auf
   Promo, Weihnachten, Krone, 1 von 5 und 1 von 1. Freischalten: ganzes Set (ohne Promos) gesammelt. Server: /api/gold, /api/gold/buy */
(function () {
  const B = window.BETA, $ = B.$, fmtN = B.fmtN, H = document.documentElement;
  let ST = null, page = 0, arm = 0, armT = 0;
  const odds = x => '1:' + fmtN(Math.round(1 / x));
  async function load() { try { ST = await API.get('/api/gold'); } catch { ST = null; } mount(); }
  function mount() {
    const spot = $('#v-home .pack-spot'); if (!ST || !spot || !$('#homePack')) return;
    if (!$('#gpPager')) {
      spot.insertAdjacentHTML('afterbegin', '<div class="gp-pager" id="gpPager"></div>');
      const pg = $('#gpPager'); pg.appendChild($('#homePack')); $('#homePack').classList.add('gp-slide');
      pg.insertAdjacentHTML('beforeend', '<div class="gp-slide" id="goldPack"></div>');
      spot.insertAdjacentHTML('beforeend', '<div class="gp-dots" id="gpDots"><button type="button" data-gp="0" aria-label="Normales Pack"></button><button type="button" data-gp="1" aria-label="Gold-Pack"></button></div>');
      $('#openBtn').insertAdjacentHTML('beforebegin', '<div class="gp-ctl" id="gpCtl"></div>');
      pg.addEventListener('scroll', () => { const p = Math.round(pg.scrollLeft / pg.clientWidth); if (p !== page) { page = p; SFX.play('tap'); apply(); } }, { passive: true });
      $('#gpDots').addEventListener('click', e => { const b = e.target.closest('[data-gp]'); if (b) pg.scrollTo({ left: +b.dataset.gp * pg.clientWidth, behavior: 'smooth' }); });
      $('#gpCtl').addEventListener('click', e => { const b = e.target.closest('[data-gbuy]'); if (b) buy(+b.dataset.gbuy); });
    }
    drawPack(); apply();
  }
  function drawPack() {
    const el = $('#goldPack'); if (!el) return;
    el.innerHTML = `<div class="gp-wrap${ST.unlocked ? '' : ' locked'}">${G.packHTML('idle-bob gold')}${ST.unlocked ? '' : '<div class="gp-lock"><b>🔒</b></div>'}</div>`;
    const p = el.querySelector('.pack'); if (window.TCG && TCG.tilt) TCG.tilt(p, { idle: true, strength: .6 });
    p.addEventListener('click', () => { if (ST.unlocked) buy(1); else { SFX.play('tap'); G.toast(`Sammle erst alle ${ST.total} Karten des Sets`); } });
  }
  function apply() {
    H.classList.toggle('gpage', page === 1);
    document.querySelectorAll('#gpDots [data-gp]').forEach(b => b.classList.toggle('on', +b.dataset.gp === page));
    ctl();
  }
  function ctl() {
    const c = $('#gpCtl'); if (!c || !ST) return;
    if (!ST.unlocked) {
      c.innerHTML = `<div class="gp-info"><b>GOLD-PACK</b><span>Wird freigeschaltet, wenn du alle ${ST.total} Karten des Sets gesammelt hast (Promos zählen nicht).</span>
        <div class="gp-bar"><i style="width:${Math.min(100, ST.have / ST.total * 100).toFixed(1)}%"></i></div><small>${ST.have} / ${ST.total} Karten</small></div>`;
      return;
    }
    const armed = Date.now() - armT < 3000 ? arm : 0, O = ST.odds;
    c.innerHTML = `<div class="gp-info"><b>GOLD-PACK</b><span>Keine garantierten Karten – meist Häufige, aber viel bessere Chancen auf das ganz Seltene.</span>
      <div class="gp-odds"><span>Promo ${odds(O.promo)}</span><span>Weihnachten ${odds(O.xmas)}</span><span>Krone ${odds(O.crown)}</span><span>Black Hole ${odds(O.bh)}</span><span>Iced Out ${odds(O.one)}</span></div></div>
      <button type="button" class="cta gp-b${armed === 1 ? ' armed' : ''}${B.canPay(ST.price) ? '' : ' poor'}" data-gbuy="1">${armed === 1 ? `Sicher? ${fmtN(ST.price)} bezahlen` : `Gold-Pack kaufen · ${fmtN(ST.price)}`}</button>
      <button type="button" class="cta gp-b ten${armed === 10 ? ' armed' : ''}${B.canPay(ST.price * 10) ? '' : ' poor'}" data-gbuy="10">${armed === 10 ? `Sicher? ${fmtN(ST.price * 10)} bezahlen` : `10 Gold-Packs · ${fmtN(ST.price * 10)}`}</button>`;
  }
  function buy(n) {
    if (G.opening || !ST || !ST.unlocked) return;
    if (!B.canPay(ST.price * n)) { G.toast('Nicht genug Freakcoins'); return; }
    if (arm !== n || Date.now() - armT > 3000) { arm = n; armT = Date.now(); SFX.play('tap'); ctl(); setTimeout(ctl, 3050); return; }
    arm = 0; ctl(); H.classList.add('gpk');
    G.startOpen({ fetch: () => API.post('/api/gold/buy', { n }), sumText: k => `${n === 10 ? '10 Gold-Packs' : 'Gold-Pack'} · ${k ? `${k} neue Karte${k > 1 ? 'n' : ''}` : 'keine neuen Karten'}` });
  }
  const oh = G.onHome; G.onHome = () => { oh && oh(); if (!G.opening) H.classList.remove('gpk'); if (ST) { if (!$('#gpPager')) mount(); else ctl(); } };
  load();
  B.goldLoad = load;
})();
