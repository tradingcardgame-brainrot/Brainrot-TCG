/* 16.12.2026 – Kartenwerte, Vitrine-Einkommen, First-Edition-Infos (für alle)
   - Richtwert je Karte (Markt): ungegradete Karten nur ±25 %, gegradete frei (Richtwert steht trotzdem dabei)
   - Vitrine: bis zu 9 Karten verdienen passiv Freakcoins (Seltenheit × Note, All White Label × 20) – sammelt bis zu 24 Std., jederzeit abholen
   - First Edition: zweiter Stempel „gezogen am … · damals N× im Umlauf“
   Gleiche Tabellen wie im Server (server/src/index.js: CVAL / CINC2) – bei Änderungen beide anpassen. */
(function () {
  const B = window.BETA, $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const CVAL = { p1: 2000, p2: 4000, p3: 7000, p4: 12000, s1: 20000, s2: 30000, s3: 45000, s4: 65000, s5: 90000, x1: 25000, x2: 50000, x3: 150000,
    x4: 200000, x5: 250000, k1: 350000, k2: 350000, sp: 500000, c1: 40000, c2: 100000, c3: 200000, c4: 400000, u1: 1500000, u2: 2500000 };
  const CINC = { p1: 100, p2: 200, p3: 300, p4: 500, s1: 750, s2: 1000, s3: 1500, s4: 1800, s5: 2400, x1: 900, x2: 2000, x3: 2800,
    x4: 4000, x5: 3000, k1: 40000, k2: 40000, sp: 10000, c1: 500, c2: 1500, c3: 3000, c4: 8000, u1: 300000, u2: 300000 }; // 27.12.2026: wie CINC2 im Server
  const card = id => G.byId.get(+id);
  const key = id => { const c = card(id); if (!c) return 'p1'; const b = c.fe ? card(c.base) || c : c, bid = b.base && !b.special ? b.base : b.id;
    if (bid >= 601 && bid <= 699) return +b.lim === 1 ? 'u2' : 'sp'; const r = c.fe ? c.baseRar : b.rarity; return CVAL[r] ? r : (r === 'd1' ? 'sp' : 'p1'); };
  const isFE = id => (+id > 1000 && +id < 10000) || +id > 500000; // Gen-FE: 500000 + Karte
  const genX = id => { const b = +id > 500000 ? +id - 500000 : +id; return b > 20000 && b < 30000 ? 2 : 1; }; // Gen 2: doppelter Wert
  const gMult = g => (g >= 11 ? 20 : Math.max(1, g | 0));
  const RNK = { p1: 1, p2: 2, p3: 3, p4: 4, s1: 5, x1: 6, s2: 7, s3: 8, s4: 9, x2: 10, s5: 11, x3: 12, x5: 13, x4: 14, d1: 15, sp: 16, k1: 18, k2: 18, u1: 20, u2: 20 };
  const g2inc = id => { const b = +id > 500000 ? +id - 500000 : +id, c = G.byId.get(b) || {}, r = c.lim > 0 ? 20 : c.rarity === 'd1' ? RNK.sp : RNK[c.rarity] || 1; return Math.max(3, (r + 8) / r); }; // 21.12.2026: wie Server g2v
  const W = window.WERT = {
    val: id => CVAL[key(id)] * (isFE(id) ? 4 : 1) * genX(id),
    inc: (id, grade) => Math.round(CINC[key(id)] * (isFE(id) ? 3 : 1) * (grade ? gMult(grade) : 1) * (genX(id) > 1 ? g2inc(id) : 1)), // Gen 2: wie Server (Rang + 4, mind. doppelt)
    /* 20.12.2026 22:30: Orientierung für gegradete Karten (nicht bindend): Note 1 = 1/5, 5 = Rohpreis, 10 = × 5, ALL WHITE = × 10, dazwischen gleichmäßig */
    gf: g => (g >= 11 ? 10 : g >= 5 ? 1 + (g - 5) * .8 : Math.max(1, g) * .2),
    /* 20.12.2026 23:45: + Grading-Kosten – ab Note 8 ganz, darunter nur teilweise (Note 1 gar nicht, Note 7 ≈ 86 %) */
    gcov: g => (g >= 8 ? 1 : Math.max(0, (g - 1) / 7)),
    gval: (id, g) => Math.round(W.val(id) * W.gf(g) + ((window.BETA && BETA.gradeCost) ? BETA.gradeCost(id) : 0) * W.gcov(g)),
    band: id => { const v = W.val(id); return [Math.ceil(v * .75), Math.floor(v * 1.25)]; },
    // Vitrine-Eintrag: Karten-ID oder 'g<Nr>' (gegradet)
    slotInc: k => { if (!k) return 0; if (typeof k === 'string') { const g = B.GC && B.GC[+k.slice(1)]; return g ? W.inc(g.card, g.grade) : 0; } return W.inc(k); }
  };
  const fmt = n => Math.round(n).toLocaleString('de-DE');
  const short = n => (n >= 1e6 ? (n / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' Mio' : n >= 1e4 ? Math.round(n / 1000).toLocaleString('de-DE') + 'k' : fmt(n));
  W.fmt = fmt; W.short = short;

  /* ---------- First Edition: Infos laden (für den 2. Stempel + Statistik) ---------- */
  window.FE_INFO = window.FE_INFO || {};
  async function loadFE() {
    try { const r = await API.get('/api/fe'); const m = {}; (r.fe || []).forEach(([c, t, n, name]) => { m[c] = { t, n, name }; }); window.FE_INFO = m; } catch { /* egal */ }
  }

  /* ---------- Vitrine-Einkommen ---------- */
  const V = { rate: 0, items: [], pending: 0, cap: 0, at: 0, ok: false };
  const live = () => (V.ok ? Math.min(Math.max(V.cap, V.pending), V.pending + V.rate * (Date.now() - V.at) / 864e5) : 0);
  async function loadV() {
    try { const r = await API.get('/api/vitrine'); Object.assign(V, r, { at: Date.now(), ok: true }); paint(); } catch { /* egal */ }
  }
  async function claim(btn) {
    const r = await B.act(btn, () => API.post('/api/vitrine/claim', {}));
    if (!r) return;
    Object.assign(V, r, { at: Date.now(), ok: true });
    if (r.coins !== undefined && B.setCoins) B.setCoins(r.coins);
    if (r.got > 0 || r.gotS > 0) { G.toast(`Vitrine: ${[r.gotS ? `+${fmt(r.gotS)} Silber` : '', r.got > 0 ? `+${fmt(r.got)} Bronze` : ''].filter(Boolean).join(' · ')}`); try { SFX.play('reveal2'); } catch { /* egal */ } } // 21.12.2026: Silber-Karten zahlen Silber
    paint();
  }
  // Startseite: auffällige Leiste mit laufendem Zähler
  function pill() {
    const home = $('#v-home'); if (!home) return;
    let p = $('#vitPill');
    if (!p) { home.insertAdjacentHTML('afterbegin', '<button type="button" id="vitPill" class="vit-pill"></button>'); p = $('#vitPill'); p.onclick = openSheet; }
    if (!V.ok) { p.hidden = true; return; }
    p.hidden = false; p.classList.toggle('empty', !V.rate);
    p.innerHTML = V.rate ? `<i class="vp-ic">🏛</i><span class="vp-t"><small>Vitrine verdient ${short(V.rate)}/Tag</small><b><span class="vp-n">${fmt(live())}</span> ${B.coin('sm')}</b></span><span class="vp-go">Abholen</span>`
      : '<i class="vp-ic">🏛</i><span class="vp-t"><small>Passives Einkommen</small><b>Karten in die Vitrine = Coins verdienen</b></span><span class="vp-go">Los</span>';
  }
  function bar() { // Profil: über der Vitrine
    const vit = $('#profBody .vit.edit'); if (!vit || !V.ok) return;
    let b = $('#vitBar'); if (!b) { vit.insertAdjacentHTML('beforebegin', '<div id="vitBar" class="vit-bar"></div>'); b = $('#vitBar'); }
    b.innerHTML = `<div><small>Passives Einkommen</small><b>${short(V.rate)} ${B.coin('sm')} / Tag</b></div><div><small>Abholbar</small><b><span class="vp-n">${fmt(live())}</span></b></div>
      <button class="btn prime" type="button" id="vitClaimP" ${live() >= 1 ? '' : 'disabled'}>Abholen</button>`;
    $('#vitClaimP').onclick = e => claim(e.currentTarget);
    // Einkommen unter jedem Platz (nicht auf der Karte)
    const sc = [...(G.S.showcase || [])]; vit.classList.add('w-inc'); vit.querySelectorAll('.vs').forEach((s, i) => { let t = s.querySelector('.vs-inc');
      const inc = W.slotInc(sc[i]); if (!inc) { if (t) t.remove(); return; }
      if (!t) { s.insertAdjacentHTML('beforeend', '<em class="vs-inc"></em>'); t = s.querySelector('.vs-inc'); } t.textContent = `+${short(inc)}/Tag`; });
  }
  function sheetHTML() {
    const sc = [...(G.S.showcase || [])]; while (sc.length < 9) sc.push(null);
    return `<div class="vit-hero"><h3>Vitrine = passives Einkommen</h3><p>Leg bis zu <b>9 Karten</b> in deine Vitrine. Sie verdienen <b>jede Sekunde</b> Freakcoins – bis zu 24 Std. lang, dann ist der Speicher voll. Abholen geht jederzeit.</p></div>
      <div class="vit-now"><div><small>Abholbar</small><b><span class="vp-n">${fmt(live())}</span> ${B.coin()}</b><i class="vit-fill"><i style="width:${V.cap ? Math.min(100, live() / V.cap * 100) : 0}%"></i></i></div>
        <button class="cta" type="button" id="vitClaim" ${live() >= 1 ? '' : 'disabled'}>Abholen</button></div>
      <p class="vit-rate">Deine Vitrine verdient <b>${fmt(V.rate)}</b> ${B.coin('sm')} pro Tag</p>
      <div class="vit-list">${sc.map((k, i) => { const inc = W.slotInc(k), c = k ? card(typeof k === 'string' ? (B.GC && B.GC[+k.slice(1)] || {}).card : k) : null;
        return `<div class="vl-r${k ? '' : ' no'}"><span>${i + 1}</span><b>${c ? esc(G.cname(c)) : 'leer'}${typeof k === 'string' && B.GC && B.GC[+k.slice(1)] ? ` <small>${B.GC[+k.slice(1)].grade === 11 ? 'White Label' : 'Note ' + B.GC[+k.slice(1)].grade}</small>` : ''}</b><em>${inc ? '+' + fmt(inc) + '/Tag' : '–'}</em></div>`; }).join('')}</div>
      <details class="vit-how"><summary>Wie viel bringt welche Karte?</summary>
        <p>Je seltener, desto mehr – pro Tag, ungegradet:</p>
        <ul><li>◆ Punkte-Karten: 20–100</li><li>★ Sterne: 150–600</li><li>✦ Shiny: 180 / 320 / 1.000</li><li>Promo: 3.000 · Weihnachten 4.000</li><li>Krone: 6.000 · Sonder-Design: 10.000</li><li><b>1 von 1: 50.000</b></li><li>First Edition: × 3</li></ul>
        <p><b>Gegradet</b> zählt die Note als Multiplikator: Note 7 = × 7, Note 10 = × 10, <b>All White Label = × 20</b>.<br>Beispiel: 1 von 1 als White Label = <b>1 Mio pro Tag</b>.</p></details>
      <button class="btn wide" type="button" id="vitEdit">Vitrine bearbeiten</button>`;
  }
  function openSheet() {
    const sh = B.sheet('vitSheet'); sh.body.innerHTML = sheetHTML(); sh.hidden = false;
    $('#vitClaim').onclick = e => claim(e.currentTarget);
    $('#vitEdit').onclick = () => { sh.hidden = true; const t = document.querySelector('.tabs button[data-v="profile"]'); t && t.click(); };
    loadV();
  }
  B.openVitrine = openSheet; B.vitState = () => ({ ok: V.ok, rate: V.rate, live: live(), cap: V.cap }); B.vitClaim = claim;
  function paint() {
    pill(); bar(); B.onVit && B.onVit();
    const sh = $('#vitSheet'); if (sh && !sh.hidden && $('#vitClaim')) { const y = sh.querySelector('.sh-body') ? sh.querySelector('.sh-body').scrollTop : 0; sh.querySelector('.sh-body').innerHTML = sheetHTML(); $('#vitClaim').onclick = e => claim(e.currentTarget); $('#vitEdit').onclick = () => { sh.hidden = true; const t = document.querySelector('.tabs button[data-v="profile"]'); t && t.click(); }; sh.querySelector('.sh-body').scrollTop = y; }
  }
  // laufender Zähler: nur Text, 1× pro Sekunde, nur wenn sichtbar
  setInterval(() => { if (document.hidden || !V.ok || !V.rate) return; const n = fmt(live()); document.querySelectorAll('.vp-n').forEach(e => { e.textContent = n; });
    const f = document.querySelector('.vit-fill > i'); if (f && V.cap) f.style.width = Math.min(100, live() / V.cap * 100) + '%';
    const c = $('#vitClaim'), cp = $('#vitClaimP'); if (c) c.disabled = live() < 1; if (cp) cp.disabled = live() < 1; }, 1000);
  // Profil neu gezeichnet → Leiste + Einkommen je Platz; Vitrine geändert → neu laden
  const pb = $('#profBody'); if (pb) new MutationObserver(() => { if (!$('#vitBar') && $('#profBody .vit.edit')) bar(); }).observe(pb, { childList: true });
  let sig = ''; setInterval(() => { const s = JSON.stringify(G.S && G.S.showcase || []); if (s !== sig) { const first = !sig; sig = s; if (!first) loadV(); } }, 1500);

  /* ---------- Große Kartenansicht: Marktwert + Vitrine-Einkommen (unter der Karte, nicht drauf) ---------- */
  const vw = $('#viewer');
  if (vw) new MutationObserver(() => {
    const old = $('#vWert'); if (old) old.remove(); if (vw.hidden) return;
    const el = $('#vStage .card'); if (!el) return; const id = +el.dataset.id; if (!card(id)) return;
    const alb = $('#v-album'), own = G.S.col[id] > 0 && alb && !alb.hidden && ![...document.querySelectorAll('.sheet')].some(x => x !== vw && !x.hidden);
    $('#vMeta').insertAdjacentHTML('afterend', `<p id="vWert" class="v-wert"><span>Marktwert ~${short(W.val(id))}</span><span>Vitrine +${short(W.inc(id))}/Tag</span>${QS && own ? `<button type="button" class="v-qs" id="vQs">Schnellverkauf · ${fmt(qsEach(id))}</button>` : ''}</p>`);
    const q = $('#vQs'); if (q) q.onclick = () => qsSheet(id);
  }).observe(vw, { attributes: true, attributeFilter: ['hidden'] });

  /* ---------- Schnellverkauf (16.12.2026, Test Admin): Karte sofort für 1 % des Richtwerts an die Bank ---------- */
  const QS = true;
  const qsEach = id => Math.max(1, Math.floor(W.val(id) / 100));
  function qsSheet(id) {
    const c = card(id), have = G.S.col[id] || 0, inVit = (G.S.showcase || []).includes(id), max = inVit ? have - 1 : have;
    const sh = B.sheet('qsSheet'); let n = Math.min(1, max);
    const draw = () => {
      sh.body.innerHTML = `<h3>Schnellverkauf</h3><div class="qs-card">${G.draw(c, 'mini')}</div>
        <p class="qs-t"><b>${esc(G.cname(c))}</b><br>Sofort an die Bank für <b>1 %</b> des Richtwerts: ${B.amount(qsEach(id))} pro Karte.<br><small>Richtwert ${fmt(W.val(id))} · auf dem Markt bekommst du meist viel mehr.</small></p>
        ${max < 1 ? '<p class="qs-t">Die letzte liegt in deiner Vitrine – erst rausnehmen.</p>' : `<div class="qs-n"><button type="button" class="sl3-b" data-d="-1">−</button><b>${n}</b><button type="button" class="sl3-b" data-d="1">+</button><button type="button" class="chip" data-d="max">alle ${max}</button></div>
        <p class="qs-t">Du bekommst <b>${B.amount(qsEach(id) * n)}</b> · du hast ${have}×${inVit ? ' (1 in der Vitrine)' : ''}</p>
        <button class="cta" type="button" id="qsGo">${n}× verkaufen</button>`}<p class="form-err" id="qsErr"></p>`;
      sh.body.querySelectorAll('[data-d]').forEach(b => { b.onclick = () => { n = b.dataset.d === 'max' ? max : Math.max(1, Math.min(max, n + +b.dataset.d)); draw(); }; });
      const go = $('#qsGo'); if (go) go.onclick = async () => {
        const r = await B.act(go, () => API.post('/api/quicksell', { card: id, n }), $('#qsErr')); if (!r) return;
        G.S.col = r.col; B.setCoins(r.coins); sh.hidden = true; G.toast(`+${fmt(r.got)} Freakcoins · ${n}× ${G.cname(c)} verkauft`); try { SFX.play('coin'); } catch { /* egal */ }
        if (!(G.S.col[id] > 0)) vw.hidden = true; G.renderAlbum && G.renderAlbum();
      };
    };
    draw(); sh.hidden = false;
  }

  /* ---------- Vitrine-Auswahl: alle eigenen Karten, bestes Einkommen zuerst, Einkommen dabei ---------- */
  const pk = $('#pkGrid');
  if (pk) new MutationObserver(() => {
    if (pk.dataset.w === '1') return; pk.dataset.w = '1';
    const used = new Set((G.S.showcase || []).filter(Boolean));
    const list = Object.keys(G.S.col).filter(k => G.S.col[k] > 0).map(k => card(+k)).filter(Boolean).sort((a, b) => W.inc(b.id) - W.inc(a.id) || b.id - a.id);
    pk.innerHTML = `<p class="hint-s vit-hint">Karten in der Vitrine verdienen passiv Coins – oben die, die am meisten bringen.</p>` + list.map(c => `<button class="slotc ${used.has(c.id) ? 'used' : ''}" type="button" data-id="${c.id}" aria-label="${esc(G.cname(c))}">${G.draw(c, 'mini')}<em class="pk-inc">+${short(W.inc(c.id))}/Tag</em></button>`).join('');
    setTimeout(() => { pk.dataset.w = ''; }, 0);
  }).observe(pk, { childList: true });

  /* ---------- Start ---------- */
  (B.ready ||= []).push(async () => {
    await Promise.all([loadFE(), loadV()]);
    try { if (!localStorage.getItem('tcg.vitIntro')) { localStorage.setItem('tcg.vitIntro', '1'); setTimeout(() => { if (!document.querySelector('.sheet:not([hidden])')) openSheet(); }, 2500); } } catch { /* egal */ }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadV(); });
})();
