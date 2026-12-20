/* 20.12.2026 (Test: Admin + jonas) – Wirtschaft 2
   - Freakcoins heißen jetzt Bronze; dazu Silber, Gold, Diamant (oben rechts neben dem Kontostand)
   - Händler im Markt: alle 6 Std neue Angebote, schwankende Kurse, Menge begrenzt
   - Auto-Booster-Öffner (Home): Packs kaufen + einlegen, nach Ablauf abholen, beste 20 Karten sehen (alle Karten kommen in die Sammlung)
   - 5 XP-Trees (Leicht … Experte): je Stufe eine gegradete Karte einsetzen (ist danach weg) → Belohnungen, Stufe 5 schaltet Öffner-Level frei
   Server: /api/econ, /api/trader, /api/abox/fill, /api/abox/collect, /api/xpt (Schlüssel 'econ2') */
(function () {
  const B = window.BETA, $ = B.$, esc = B.esc, fmtN = B.fmtN;
  const CUR = { b: { n: 'Bronze', ic: '🟤' }, s: { n: 'Silber', ic: '⚪' }, g: { n: 'Gold', ic: '🟡' }, d: { n: 'Diamant', ic: '💎' } };
  const RK = ['', '◆', '◆◆', '◆◆◆', '◆◆◆◆', '★', 'Shiny ✦', '★★', '★★★', '✦✦', '★★★★', '★★★★★', '✦✦✦', 'Promo / Design', 'Krone', '1 von X'];
  const RANK = { p1: 1, p2: 2, p3: 3, p4: 4, s1: 5, x1: 6, s2: 7, s3: 8, x2: 9, s4: 10, s5: 11, x3: 12, x4: 13, x5: 13, d1: 13, k1: 14, k2: 14, u1: 15, u2: 15, c1: 8, c2: 11, c3: 12, c4: 15 };
  const baseId = id => (id > 500000 ? id - 500000 : id > 1000 && id < 10000 ? id - 1000 : id);
  const rankOf = id => { const c = B.cardOf(baseId(+id)); return RANK[c.rarity] || 1; };
  const dur = ms => { const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h} Std ${m} Min` : m ? `${m} Min${m < 10 && x ? ` ${x} s` : ''}` : `${x} s`; };
  const curTxt = (c, n) => `${fmtN(n)} ${CUR[c].n}`;
  const rewTxt = r => r.map(([k, n]) => k === 'ab' ? `🤖 Auto-Öffner Level ${n}` : k === 'gp1' ? `${n}× Gold-Pack Gen 1` : k === 'gp2' ? `${n}× Gold-Pack Gen 2` : `${CUR[k].ic} ${curTxt(k, n)}`).join(' + ');
  let E = null, busy = false;

  /* ---------- Kontostand: Silber/Gold/Diamant neben den Bronze-Freakcoins ---------- */
  function pill() {
    const p = $('#coinPill'); if (!p || !E) return;
    p.title = 'Bronze-Freakcoins';
    let w = p.querySelector('.w2p'); if (!w) { p.insertAdjacentHTML('beforeend', '<span class="w2p"></span>'); w = p.querySelector('.w2p'); }
    w.innerHTML = ['s', 'g', 'd'].filter(k => E.w2[k] > 0).map(k => `<i class="w2c w2-${k}">${fmtN(E.w2[k])}</i>`).join('');
  }
  function apply(r) { if (!r || !r.w2) return; E = r; pill(); if (r.coins) B.setCoins(r.coins); card(); const a = $('#abxSheet'), x = $('#xptSheet'); if (a && !a.hidden) abxRender(); if (x && !x.hidden) xptRender(); if (TV && TV.isConnected) trRender(TV); }
  async function load() { try { apply(await API.get('/api/econ')); } catch { /* nicht freigegeben */ } }

  /* ---------- Home: Karte für Auto-Öffner + XP-Trees ---------- */
  function card() {
    if (!E || !$('#v-home')) return;
    let el = $('#abxCard');
    if (!el) { const after = $('#taskCard') || $('#stats'); if (!after) return; after.insertAdjacentHTML('afterend', '<div class="abx-row" id="abxCard"><button class="taskcard abx-c" type="button" data-abx></button><button class="taskcard abx-x" type="button" data-xpt></button></div>'); el = $('#abxCard'); }
    const A = E.abox, R = A.run, now = Date.now() + (E._skew || 0);
    const p = R ? Math.min(100, Math.round((now - R.t0) / (R.ends - R.t0) * 100)) : 0;
    el.querySelector('[data-abx]').classList.toggle('hot', !!(R && now >= R.ends));
    el.querySelector('[data-abx]').innerHTML = `<span class="tc-ring" style="--p:${p}"><b>🤖</b></span><span class="tc-t">Auto-Öffner · Lvl ${A.lvl}<small>${R ? (now >= R.ends ? `Fertig – ${R.n} Packs abholen` : `${R.n} Packs · noch ${dur(R.ends - now)}`) : `Leer · bis ${A.cap} Packs`}</small></span>`;
    const done = E.trees.reduce((a, t) => a + t.lvl, 0);
    el.querySelector('[data-xpt]').innerHTML = `<span class="tc-ring" style="--p:${Math.round(done / 50 * 100)}"><b>🌳</b></span><span class="tc-t">XP-Trees<small>${done} / 50 Stufen</small></span>`;
  }
  document.addEventListener('click', e => {
    if (e.target.closest('#abxCard [data-abx]')) { SFX.play('tap'); abxOpen(); }
    else if (e.target.closest('#abxCard [data-xpt]')) { SFX.play('tap'); xptOpen(); }
  });

  /* ---------- Auto-Öffner ---------- */
  let SEL = null, NUM = 10, ARM = 0;
  function abxOpen() { const sh = B.sheet('abxSheet'); sh.hidden = false; abxRender(); load(); }
  function abxRender() {
    const sh = B.sheet('abxSheet'); if (!E) { sh.body.innerHTML = '<p class="empty-note">Lädt …</p>'; return; }
    const A = E.abox, R = A.run, now = Date.now(), L = A.levels;
    const lvRow = `<div class="abx-lv">${[1, 2, 3, 4, 5].map(l => `<span class="${l === A.lvl ? 'on' : l < A.lvl ? 'ok' : ''}"><b>Lvl ${l}</b><small>${L.cap[l - 1]} Packs · ${l === 1 ? 'nur ◆' : `${Math.round(L.q[l - 1] * 100)} %`}</small></span>`).join('')}</div>`;
    const info = `<p class="abx-info">Level ${A.lvl}: bis <b>${A.cap} Packs</b>, ${dur(A.per)} pro Pack (voll: ${dur(A.cap * A.per)}). ${A.lvl === 1 ? 'Zieht <b>nur ◆-Karten</b>.' : `Gute Karten kommen mit <b>${Math.round(A.q * 100)} %</b> der normalen Chance.`} Alle Karten landen in deiner Sammlung – beim Abholen siehst du die besten 20.${A.lvl < 5 ? ` <br>Nächstes Level: ${['Leicht', 'Mittel', 'Schwer', 'Profi'][A.lvl - 1]}-Tree auf Stufe 5.` : ''}</p>`;
    if (R) {
      const p = Math.min(100, (now - R.t0) / (R.ends - R.t0) * 100), k = (A.kinds.find(x => x.kind === R.kind) || {}).name || R.kind;
      sh.body.innerHTML = `<h3>🤖 Auto-Öffner</h3>${lvRow}<div class="abx-run"><b>${R.n} × ${esc(k)}</b><div class="abx-bar"><i style="width:${p}%"></i></div>
        <p>${now >= R.ends ? 'Fertig!' : `Noch ${dur(R.ends - now)} (fertig um ${new Date(R.ends).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr)`}${R.done ? ` · ${R.done} schon geöffnet` : ''}</p>
        <button class="btn prime" type="button" id="abxGet" ${now >= R.ends ? '' : 'disabled'}>Abholen</button>${G.S.admin ? '<button class="btn" type="button" id="abxNow">Sofort fertig (Test)</button>' : ''}</div>`;
      return;
    }
    const ks = A.kinds; if (!SEL || !ks.some(k => k.kind === SEL && k.ok)) SEL = (ks.find(k => k.ok) || ks[0]).kind;
    const K = ks.find(k => k.kind === SEL); NUM = Math.max(1, Math.min(A.cap, NUM | 0)); const cost = K.price * NUM, can = B.canPay(cost);
    sh.body.innerHTML = `<h3>🤖 Auto-Öffner</h3>${lvRow}${info}
      <h4>Pack aussuchen</h4><div class="abx-kinds">${ks.map(k => `<button type="button" class="abx-k${k.kind === SEL ? ' on' : ''}" data-k="${k.kind}" ${k.ok ? '' : 'disabled'}><b>${esc(k.name)}</b><small>${k.ok ? `${fmtN(k.price)} je Pack` : 'noch gesperrt'}</small></button>`).join('')}</div>
      <h4>Wie viele?</h4><div class="abx-n"><input type="range" id="abxR" min="1" max="${A.cap}" value="${NUM}"><input class="inp" id="abxI" type="number" min="1" max="${A.cap}" value="${NUM}" inputmode="numeric"></div>
      <div class="abx-q">${[...new Set([1, 10, Math.round(A.cap / 4), Math.round(A.cap / 2), A.cap].filter(x => x >= 1 && x <= A.cap))].sort((a, b) => a - b).map(x => `<button type="button" class="chip" data-q="${x}">${x}</button>`).join('')}</div>
      <p class="abx-sum">${NUM} × ${esc(K.name)} · Dauer ${dur(NUM * A.per)} · <b>${fmtN(cost)} Bronze</b></p>
      <button class="cta${can ? '' : ' poor'}${ARM ? ' armed' : ''}" type="button" id="abxBuy">${ARM ? `Sicher? ${fmtN(cost)} bezahlen` : 'Kaufen & einlegen'}</button>`;
  }
  document.addEventListener('input', e => {
    if (e.target.id === 'abxR' || e.target.id === 'abxI') { NUM = +e.target.value || 1; ARM = 0; const o = $(e.target.id === 'abxR' ? '#abxI' : '#abxR'); if (o) o.value = NUM; const s = $('#abxSheet .abx-sum'), A = E.abox, K = A.kinds.find(k => k.kind === SEL); if (s && K) s.innerHTML = `${NUM} × ${esc(K.name)} · Dauer ${dur(NUM * A.per)} · <b>${fmtN(K.price * NUM)} Bronze</b>`; const b = $('#abxBuy'); if (b) { b.textContent = 'Kaufen & einlegen'; b.classList.remove('armed'); b.classList.toggle('poor', !B.canPay(K.price * NUM)); } }
  });
  document.addEventListener('click', async e => {
    const sh = e.target.closest('#abxSheet'); if (!sh) return;
    const k = e.target.closest('[data-k]'), q = e.target.closest('[data-q]');
    if (k) { SEL = k.dataset.k; ARM = 0; SFX.play('tap'); abxRender(); return; }
    if (q) { NUM = +q.dataset.q; ARM = 0; abxRender(); return; }
    const b = e.target.closest('#abxBuy');
    if (b) { const K = E.abox.kinds.find(x => x.kind === SEL); if (!B.canPay(K.price * NUM)) { G.toast('Nicht genug Bronze-Freakcoins'); return; }
      if (!ARM) { ARM = 1; abxRender(); setTimeout(() => { if (ARM) { ARM = 0; if (!sh.hidden) abxRender(); } }, 3000); return; }
      ARM = 0; const r = await B.act(b, () => API.post('/api/abox/fill', { kind: SEL, n: NUM })); if (r) { SFX.play('reveal2'); G.toast(`${NUM} Packs liegen im Automaten`); apply(r); } return; }
    const g = e.target.closest('#abxGet, #abxNow'); if (g) collect(g, g.id === 'abxNow');
  });
  async function collect(btn, now) {
    if (busy) return; busy = true; btn.disabled = true;
    try {
      let r; const R = E.abox.run;
      do { r = await API.post('/api/abox/collect', now ? { now: 1 } : {}); if (!r.fin) { btn.textContent = `Öffne … ${r.done} / ${r.n}`; if (r.coins) B.setCoins(r.coins); } } while (!r.fin);
      if (r.col) G.S.col = r.col; if (r.me) G.setMe(r.me); if (r.pc) G.S.pc = r.pc; G.renderHome && G.renderHome();
      apply(r); showTop(r, R);
    } catch (e) { G.toast(e.message); load(); }
    finally { busy = false; }
  }
  function showTop(r, R) {
    const sh = B.sheet('abxSheet');
    SFX.play('reveal4');
    sh.body.innerHTML = `<h3>🤖 Abgeholt: ${r.n} Packs</h3><p class="abx-info">${fmtN(r.got)} Karten sind jetzt in deiner Sammlung${r.nw ? `, davon <b>${r.nw} neu</b>` : ''}. Die besten 20:</p>
      <div class="cs-pgrid abx-top">${r.top.map(x => `<div class="cs-pi abx-t">${G.draw(B.cardOf(x.id), 'mini')}${x.nw ? '<i class="abx-new">NEU</i>' : ''}</div>`).join('')}</div>
      <button class="btn prime" type="button" data-close>Fertig</button>`;
    try { const b = sh.querySelector('.abx-top').getBoundingClientRect(); FX.burst(b.left + b.width / 2, b.top + 60, { n: 60, pal: 'gold', speed: 10 }); } catch { /* egal */ }
  }

  /* ---------- XP-Trees ---------- */
  function xptOpen() { const sh = B.sheet('xptSheet'); sh.hidden = false; xptRender(); load(); }
  function xptRender() {
    const sh = B.sheet('xptSheet'); if (!E) { sh.body.innerHTML = '<p class="empty-note">Lädt …</p>'; return; }
    sh.body.innerHTML = `<h3>🌳 XP-Trees</h3><p class="abx-info">Pro Stufe setzt du eine gegradete Karte ein – sie ist danach weg. Je höher die Stufe und je schwerer der Tree, desto seltener muss die Karte sein und desto größer die Belohnung. Stufe 5 in Leicht, Mittel, Schwer und Profi schaltet je ein neues Auto-Öffner-Level frei.</p>
      ${E.trees.map(t => { const fin = t.lvl >= 10, need = t.rk[t.lvl];
        return `<div class="xpt t${t.i}"><div class="xpt-h"><b>${esc(t.n)}</b><span>Stufe ${t.lvl} / 10</span></div>
          <div class="xpt-steps">${t.rk.map((r, i) => `<i class="${i < t.lvl ? 'ok' : i === t.lvl ? 'nx' : ''}${(i === 4 && t.i < 4) ? ' ab' : ''}" title="Stufe ${i + 1}: ab ${RK[r]}"></i>`).join('')}</div>
          ${fin ? '<p class="xpt-r">Fertig! 🎉</p>' : `<p class="xpt-r">Nächste Stufe: gegradete Karte <b>ab ${RK[need]}</b>, Note ab <b>${t.gmin}</b><br>Belohnung: <b>${rewTxt(t.rew[t.lvl])}</b></p>
          <button class="btn prime" type="button" data-xt="${t.i}">Karte einsetzen</button>`}</div>`; }).join('')}`;
  }
  let GR = null;
  document.addEventListener('click', async e => {
    const x = e.target.closest('#xptSheet [data-xt]'); if (!x) return;
    const t = E.trees[+x.dataset.xt], need = t.rk[t.lvl];
    const r = await B.act(x, () => API.get('/api/grading')); if (!r) return; GR = r.list;
    const sc = new Set((G.S.showcase || []).map(String));
    const ok = r.list.filter(g => g.status === 'done' && !sc.has('g' + g.id) && rankOf(g.card) >= need && Math.min(g.grade, 10) >= t.gmin).sort((a, b) => rankOf(a.card) - rankOf(b.card) || a.grade - b.grade);
    const sh = B.sheet('xptPick');
    sh.body.innerHTML = `<h3>${esc(t.n)} · Stufe ${t.lvl + 1}</h3><p class="abx-info">Gegradete Karte ab ${RK[need]}, Note ab ${t.gmin}. Belohnung: <b>${rewTxt(t.rew[t.lvl])}</b>.<br>Die Karte ist danach weg.</p>
      ${ok.length ? `<div class="xpt-pick">${ok.map(g => `<button type="button" class="xpt-g" data-g="${g.id}" data-t="${t.i}">${B.slab ? B.slab(g, 'mini') : G.draw(B.cardOf(g.card), 'mini')}</button>`).join('')}</div>` : '<p class="empty-note">Du hast gerade keine passende gegradete Karte (nicht in der Vitrine, nicht auf dem Markt).</p>'}`;
    sh.hidden = false;
  });
  let PARM = null;
  document.addEventListener('click', async e => {
    const b = e.target.closest('#xptPick [data-g]'); if (!b) return;
    if (PARM !== b) { if (PARM) PARM.classList.remove('armed'); PARM = b; b.classList.add('armed'); G.toast('Nochmal tippen zum Einsetzen'); setTimeout(() => { if (PARM === b) { b.classList.remove('armed'); PARM = null; } }, 3000); return; }
    PARM = null; b.disabled = true;
    try { const r = await API.post('/api/xpt', { tree: +b.dataset.t, g: +b.dataset.g });
      $('#xptPick').hidden = true; SFX.play('reveal4'); apply(r);
      G.toast(`${E.trees[r.tree].n} Stufe ${r.lvl}! ${rewTxt(r.rew)}`); if (r.unlocked) setTimeout(() => G.toast(`🤖 Auto-Öffner Level ${r.unlocked} freigeschaltet!`), 1800);
      try { FX.burst(innerWidth / 2, innerHeight / 2, { n: 90, pal: 'gold', speed: 13 }); } catch { /* egal */ }
    } catch (er) { b.disabled = false; G.toast(er.message); }
  });

  /* ---------- Händler (im Markt, oben „Händler“) ---------- */
  let TV = null;
  function trRender(el) {
    TV = el; if (!E) { el.innerHTML = '<p class="empty-note">Lädt …</p>'; load(); return; }
    const T = E.trader, left = T.ends - Date.now();
    el.innerHTML = `<div class="tr-wrap"><div class="tr-head"><h3>🧔 Händler</h3><p>Neue Angebote in ${dur(left)}</p></div>
      <div class="tr-bal">${['b', 's', 'g', 'd'].map(k => `<span class="w2b w2-${k}"><small>${CUR[k].n}</small><b>${k === 'b' ? (B.getCoins() && B.getCoins().inf ? '∞' : fmtN((B.getCoins() || {}).c)) : fmtN(E.w2[k])}</b></span>`).join('')}</div>
      <p class="tr-note">1 Silber ≈ 1 Mio Bronze · 1 Gold ≈ 1 Mio Silber · 1 Diamant ≈ 1 Mio Gold – die Kurse schwanken, jedes Angebot gibt es nur ein paar Mal.</p>
      <div class="tr-list">${T.offers.map(o => { const rest = o.lim - o.used;
        return `<div class="tr-o${rest ? '' : ' gone'}"><div class="tr-x"><span class="w2-${o.pay.c}">${curTxt(o.pay.c, o.pay.n)}</span><i>→</i><span class="w2-${o.get.c}">${curTxt(o.get.c, o.get.n)}</span></div>
          <div class="tr-a"><small>noch ${rest} / ${o.lim}</small><button class="btn prime" type="button" data-tr="${o.k}" ${rest ? '' : 'disabled'}>Tauschen</button></div></div>`; }).join('')}</div></div>`;
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-tr]'); if (!b || !TV || !TV.contains(b)) return;
    if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = 'Sicher?'; setTimeout(() => { if (b.isConnected) { b.classList.remove('armed'); b.textContent = 'Tauschen'; } }, 3000); return; }
    const r = await B.act(b, () => API.post('/api/trader', { k: +b.dataset.tr, n: 1 }));
    if (r) { SFX.play('reveal2'); G.toast(`Getauscht: ${curTxt(r.done.pay.c, r.done.pay.n)} → ${curTxt(r.done.get.c, r.done.get.n)}`); apply(r); }
  });
  window.ECON = { trader: el => trRender(el), load };

  (B.ready ||= []).push(load);
  setTimeout(load, 2500);
  setInterval(() => { if (!document.hidden && E) { card(); const a = $('#abxSheet'); if (a && !a.hidden && E.abox.run && !busy) abxRender(); } }, 15000);
  const oh = G.onHome; G.onHome = () => { oh && oh(); card(); };
})();
