/* Karten-Statistik (live) im Profil + First-Edition-Karten (Test Admin, 14.12.2026)
   Server: GET /api/stats/cards – je Karte: wie oft gezogen, wie viele im Umlauf, wer zuerst (alles ohne Admin). */
(function () {
  const B = window.BETA, $ = B.$, fmtN = B.fmtN, esc = B.esc || (s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]));
  const FE_RAR = new Set(['x2', 'x3', 'x4', 'x5', 'k1', 'k2', 'u1', 'u2']);
  const ORDER = ['u2', 'u1', 'k2', 'k1', 'x5', 'x4', 'x3', 's5', 'x2', 's4', 's3', 'x1', 's2', 's1', 'p4', 'p3', 'p2', 'p1'];
  const rk = c => { const i = ORDER.indexOf(c.rarity); return i < 0 ? 99 : i; };
  /* First-Edition-Karten als eigene Karten anlegen (ID = 1000 + Karte) */
  const FE = [];
  function regFE() {
    if (FE.length || !G.byId || !G.byId.size) return;
    for (const c of [...G.byId.values()]) if (c && c.id < 1000 && FE_RAR.has(c.rarity)) { const f = { ...c, id: 1000 + c.id, rarity: 'fe', baseRar: c.rarity, base: c.id, fe: true }; FE.push(f); G.byId.set(f.id, f); }
    window.FE_CARDS = FE;
  }
  regFE(); setTimeout(regFE, 1500);
  if (!document.getElementById('feFont')) document.head.insertAdjacentHTML('beforeend', '<link id="feFont" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel+Decorative:wght@900&display=swap">'); // Schrift des First-Edition-Zeichens
  /* Knopf ganz unten im Profil */
  const BTN = '<button type="button" class="st-open" id="stOpen"><span class="st-dot"></span><b>Karten-Statistik</b><small>live · wie oft gezogen, im Umlauf, wer zuerst</small><em>›</em></button>';
  const mo = new MutationObserver(() => { const pb = $('#profBody'); if (pb && !pb.querySelector('#stOpen')) pb.insertAdjacentHTML('beforeend', BTN); });
  const watch = () => { const pb = $('#profBody'); if (pb) { mo.observe(pb, { childList: true }); if (!pb.querySelector('#stOpen')) pb.insertAdjacentHTML('beforeend', BTN); } else setTimeout(watch, 800); };
  watch();
  /* Statistik-Fenster */
  let D = null, sort = 'rare', filt = 'all', tm = 0;
  const thumb = c => { const im = c.img || {}, src = im.art || im.cut || ''; return src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async">` : '<i></i>'; };
  async function load() { try { D = await API.get('/api/stats/cards'); } catch (e) { D = { error: e.message }; } draw(); }
  function rows() {
    const S = G.S, own = id => (S.col[id] || 0) > 0;
    const st = new Map((D.cards || []).map(x => [x.id, x]));
    let list = [...G.byId.values()].filter(c => c && c.id < 1000 && c.name !== undefined && (G.cards.includes(c) || G.promos.includes(c)));
    if (filt === 'own') list = list.filter(c => own(c.id)); else if (filt === 'miss') list = list.filter(c => !own(c.id));
    const v = c => st.get(c.id) || { pulls: 0, circ: 0 };
    list.sort(sort === 'rare' ? (a, b) => rk(a) - rk(b) || a.id - b.id : sort === 'pulls' ? (a, b) => v(b).pulls - v(a).pulls || rk(a) - rk(b) : sort === 'few' ? (a, b) => v(a).circ - v(b).circ || rk(a) - rk(b) : (a, b) => a.id - b.id);
    return list.map(c => { const x = v(c), mine = own(c.id), fe = FE_RAR.has(c.rarity);
      return `<button type="button" class="st-row${mine ? '' : ' no'}" data-sid="${c.id}"><span class="st-th">${thumb(c)}</span>
        <span class="st-tx"><b>${esc(c.name || ('Nr. ' + c.id))}</b><small>${esc(G.rarName ? G.rarName(c) : c.rarity)}</small>
        <span class="st-nums"><span>🎴 ${fmtN(x.pulls)}× gezogen</span><span>🌍 ${fmtN(x.circ)} im Umlauf</span></span>
        <span class="st-first">${x.first ? `🥇 Zuerst: <b>${esc(x.first)}</b>` : '🥇 Noch von niemandem gezogen'}${fe && x.fe && x.fe !== x.first ? ` · 1st Edition: <b>${esc(x.fe)}</b>` : ''}${fe ? '<i class="st-fe">1ST ED.</i>' : ''}</span></span></button>`; }).join('');
  }
  function draw() {
    const sh = $('#stSheet'); if (!sh || sh.hidden) return;
    const body = sh.querySelector('.st-list');
    if (!D) { body.innerHTML = '<p class="loading">Lädt …</p>'; return; }
    if (D.error) { body.innerHTML = `<p class="empty-note">${esc(D.error)}</p>`; return; }
    body.innerHTML = rows();
    sh.querySelector('.st-at').textContent = `Stand ${new Date(D.at).toLocaleTimeString('de-DE')} · aktualisiert sich alle 10 s`;
  }
  function open() {
    const sh = B.sheet('stSheet');
    sh.body.innerHTML = `<h3>Karten-Statistik <span class="st-live">LIVE</span></h3><p class="cs-sub st-at">Lädt …</p>
      <div class="st-bar"><div class="seg st-sort">${[['rare', 'Seltenste'], ['pulls', 'Meist gezogen'], ['few', 'Wenigste'], ['nr', 'Nummer']].map(([k, l]) => `<button type="button" data-ss="${k}" aria-pressed="${k === sort}">${l}</button>`).join('')}</div>
      <div class="seg st-filt">${[['all', 'Alle'], ['own', 'Habe ich'], ['miss', 'Fehlen']].map(([k, l]) => `<button type="button" data-sf="${k}" aria-pressed="${k === filt}">${l}</button>`).join('')}</div></div>
      <div class="st-list"></div><p class="hint-s">Zahlen ohne Admin-Account. „Gezogen“ wird seit 14.12.2026 genau gezählt, frühere Ziehungen sind aus dem Bestand geschätzt. Für jede Karte ab ✦✦ bekommt der erste Spieler eine First-Edition-Version.</p>`;
    sh.hidden = false; sh.id = sh.id || 'stSheet';
    sh.body.onclick = e => {
      const s = e.target.closest('[data-ss]'), f = e.target.closest('[data-sf]'), r = e.target.closest('[data-sid]');
      if (s) { sort = s.dataset.ss; sh.querySelectorAll('[data-ss]').forEach(b => b.setAttribute('aria-pressed', b === s)); draw(); }
      else if (f) { filt = f.dataset.sf; sh.querySelectorAll('[data-sf]').forEach(b => b.setAttribute('aria-pressed', b === f)); draw(); }
      else if (r) G.openViewer(+r.dataset.sid);
    };
    draw(); load(); clearInterval(tm);
    tm = setInterval(() => { if (sh.hidden || document.hidden) { if (sh.hidden) clearInterval(tm); return; } load(); }, 10000);
  }
  document.addEventListener('click', e => { if (e.target.closest('#stOpen')) { SFX.play('tap'); open(); } });
  /* Nach dem Öffnen: neue First-Edition-Karte groß zeigen */
  function feShow(ids) {
    regFE(); const c = G.byId.get(ids[0]); if (!c) return;
    const sh = B.sheet('feSheet');
    sh.body.innerHTML = `<div class="fe-win"><h3>FIRST EDITION!</h3><p>Du hast ${ids.length > 1 ? `${ids.length} Karten` : 'diese Karte'} als Erster gezogen – dafür gibt es die First-Edition-Version, die nur du hast.</p>
      <div class="fe-show">${G.draw(c, 'big')}</div><button type="button" class="btn prime wide" data-close>Wow</button></div>`;
    sh.hidden = false; SFX.play('god'); FX.rain && FX.rain('rainbow', 160);
    const p = sh.body.querySelector('.card'); if (p && window.TCG) TCG.tilt(p, { idle: true });
  }
  const op = G.onPack; G.onPack = (res, src) => { op && op(res, src); if (res && res.fe && res.fe.length) setTimeout(() => feShow(res.fe), 2600); };
  B.feShow = feShow;
})();
