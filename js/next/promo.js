/* Promo-Pack (15.12.2026, für alle): links neben dem normalen Pack (nach rechts wischen).
   1 Karte je Pack · ein Gratis-Tages-Pack alle 24 h (nicht kaufbar) · jedes 10. Tages-Pack garantiert eine Promo-Karte (Balken).
   Dazu Promo-Packs aus dem Slot-Freispiel-Rad (zählen nicht zum Balken). Cover im Karten-Editor (Pack-Einstellungen → Promo-Pack-Cover).
   Server: GET /api/promo, POST /api/promo/open { kind: 'daily' | 'bonus' } */
(function () {
  const B = window.BETA, $ = B.$, fmtN = B.fmtN, H = document.documentElement;
  let ST = null, at = 0, tm = 0;
  const odds = x => '1:' + fmtN(Math.round(1 / x));
  const packOpt = () => ({ cover: (G.pack && G.pack.promo) || null, name: 'PROMO PACK', sub: '1 Karte · täglich gratis', cls: 'promo' });
  const waitLeft = () => Math.max(0, ST.wait - (Date.now() - at));
  const fmtW = ms => { const m = Math.ceil(ms / 6e4), h = Math.floor(m / 60); return h ? `${h} Std ${m % 60} Min` : `${m} Min`; };
  const ready = () => !!ST && (ST.ready || waitLeft() === 0);
  async function load() { try { ST = await API.get('/api/promo'); at = Date.now(); } catch { ST = null; } draw(); }
  function mount() { draw(); }
  B.promoMount = mount; B.promoLoad = load; B.promoState = () => (ST ? { ready: ready(), wait: fmtW(waitLeft()), bonus: ST.bonus || 0, bar: ST.bar, guar: ST.guar, odds: ST.odds } : null); B.promoOpen = k => open(k); B.promoPack = packOpt;
  function draw() {
    const el = $('#promoPack'); if (!el || !ST) return;
    H.classList.toggle('pp-ready', ready());
    if (!el.firstElementChild || el._cov !== packOpt().cover) {
      el._cov = packOpt().cover;
      el.innerHTML = `<div class="pp-wrap">${G.packHTML('idle-bob promo', packOpt())}</div>`;
      const p = el.querySelector('.pack'); if (window.TCG && TCG.tilt) TCG.tilt(p, { idle: true, strength: .6 });
      p.addEventListener('click', () => open(ready() ? 'daily' : ST.bonus ? 'bonus' : null));
    }
    ctl();
  }
  function ctl() {
    let c = $('#ppCtl');
    if (!c) { const ob = $('#openBtn'); if (!ob) return; ob.insertAdjacentHTML('beforebegin', '<div class="pp-ctl" id="ppCtl"></div>'); c = $('#ppCtl');
      c.addEventListener('click', e => { const b = e.target.closest('[data-pp]'); if (b) open(b.dataset.pp); }); }
    if (!ST) { c.innerHTML = ''; return; }
    const O = ST.odds || {}, bar = ST.bar, rd = ready(), left = 10 - bar;
    const pcp = (G.S.pc || {}).p1; // 19.12.2026: Zähler nur für dieses Pack
    c.innerHTML = `${pcp != null ? `<small class="gp-pc">${fmtN(pcp)} Promo-Packs davon geöffnet</small>` : ''}<div class="pp-info"><b>PROMO-PACK</b><span>1 Karte pro Pack · jeden Tag ein Gratis-Pack · jedes 10. garantiert eine Promo</span></div>
      <div class="pp-bar" aria-label="Fortschritt bis zur garantierten Promo">${[...Array(10)].map((_, i) => `<i class="${i < bar ? 'on' : ''}${i === 9 ? ' g' : ''}"></i>`).join('')}</div>
      <small class="pp-cnt">${ST.guar ? 'Nächstes Tages-Pack: <b>garantiert Promo!</b>' : `${bar} / 10 · noch ${left} Tages-Pack${left > 1 ? 's' : ''} bis zur garantierten Promo`}</small>
      <div class="gp-odds pp-odds"><span>Promo ${odds(O.promo)}</span><span>Weihnachten ${odds(O.xmas)}</span><span>Exklusiv ${odds(O.des)}</span><span>Krone ${odds(O.crown)}</span><span>1 von 5 ${odds(O.bh)}</span><span>1 von 1 ${odds(O.one)}</span><span>Trilogie ${odds(O.trio)}</span></div>
      ${rd ? '<button type="button" class="cta pp-b" data-pp="daily">✨ Tages-Pack öffnen</button>' : `<button type="button" class="cta pp-b wait" disabled>Nächstes Gratis-Pack in ${fmtW(waitLeft())}</button>`}
      ${ST.bonus ? `<button type="button" class="cta pp-b bonus" data-pp="bonus">Slot-Promo-Pack öffnen · ${fmtN(ST.bonus)} übrig</button>${ST.bonus >= 2 ? `<button type="button" class="cta pp-b bonus ten" data-pp="bonus10">${Math.min(10, ST.bonus)} Slot-Promo-Packs auf einmal</button>` : ''}` : '<small class="pp-hint2">Promo-Packs gibt es auch im Slot (Freispiel-Rad) – sie zählen nicht zum Balken.</small>'}`;
  }
  function open(kind) {
    if (!kind) { SFX.play('tap'); G.toast(`Nächstes Promo-Pack in ${fmtW(waitLeft())}`); return; }
    if (G.opening || !ST) return;
    const ten = kind === 'bonus10', n = ten ? Math.min(10, ST.bonus) : 1;
    G.startOpen({ fetch: () => API.post('/api/promo/open', ten ? { kind: 'bonus', n: 10 } : { kind }), pack: packOpt(), promo: true,
      sumText: k => `${ten ? `${n} Slot-Promo-Packs` : kind === 'bonus' ? 'Slot-Promo-Pack' : 'Promo-Pack'} · ${k ? `${k} neue Karte${k > 1 ? 'n' : ''}!` : 'keine neue Karte'}` });
  }
  const op = G.onPack; G.onPack = (res, src) => { op && op(res, src); if (src && src.promo && res.promo) { ST = res.promo; at = Date.now(); setTimeout(draw, 300); } };
  const oh = G.onHome; G.onHome = () => { oh && oh(); if (ST) draw(); };
  clearInterval(tm); tm = setInterval(() => { if (!ST || document.hidden) return; const was = H.classList.contains('pp-ready'); if (ready() !== was || H.classList.contains('ppage')) { draw(); } }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
  load();
})();
