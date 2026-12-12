/* Slot (Test Admin, 12.12.2026) – Etappe 3: Grundspiel
   5 Walzen × 3 Reihen, 10 Linien. Walze 1 stoppt zuerst, dann die mittleren drei gemeinsam, dann Walze 5.
   Liegen schon 2 Scatter (Walze 1 + 3), dreht Walze 5 langsam weiter (Spannung).
   Symbol gedrückt halten → Gewinne für den aktuellen Einsatz. Bild-Symbole A/B/C kommen aus data/slot.json (Editor). */
(function () {
  const B = window.BETA, $ = B.$, esc = B.esc, fmtN = B.fmtN;
  const LOW = { T: ['10', '#3b82f6', '#1e3a8a'], J: ['J', '#22c55e', '#14532d'], Q: ['Q', '#a855f7', '#4c1d95'], K: ['K', '#ef4444', '#7f1d1d'] };
  const RIM = { A: 'bronze', B: 'silver', C: 'gold' };
  const ALL = ['T', 'J', 'Q', 'K', 'A', 'B', 'C', 'W', 'S'];
  let CFG = null, ART = { A: {}, B: {}, C: {} }, bet = 1000, busy = false, root = null, grid = null, wins = [], cyc = 0;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  fetch('data/slot.json', { cache: 'no-cache' }).then(r => r.json()).then(j => { ART = { ...ART, ...j }; if (root && root.isConnected) paint(); }).catch(() => {});

  function sym(k) {
    if (LOW[k]) { const [t, c1, c2] = LOW[k]; return `<span class="sy sy-low" style="--c1:${c1};--c2:${c2}"><b>${t}</b></span>`; }
    if (k === 'W') return '<span class="sy sy-w"><b>WILD</b></span>';
    if (k === 'S') return '<span class="sy sy-s"><i></i><b>BONUS</b></span>';
    const a = ART[k] || {};
    return `<span class="sy sy-img rim-${RIM[k]}">${a.img ? `<img src="${esc(a.img)}" alt="" draggable="false">` : `<i>${k === 'A' ? '①' : k === 'B' ? '②' : '③'}</i>`}</span>`;
  }
  const name = k => LOW[k] ? LOW[k][0] : k === 'W' ? 'Wild' : k === 'S' ? 'Scatter' : ((ART[k] || {}).name || k);
  const rnd = c => { const ks = ALL.filter(k => k !== 'S' || c % 2 === 0); return ks[Math.floor(Math.random() * ks.length)]; };

  async function load() { if (!CFG) CFG = await API.get('/api/casino/slot'); }
  function render(el) {
    root = el; root.innerHTML = '<p class="empty-note">Lädt …</p>';
    load().then(() => { if (!grid) grid = [0, 1, 2, 3, 4].map(c => [0, 1, 2].map(() => rnd(c))); paint(); }).catch(e => { root.innerHTML = `<p class="empty-note">${esc(e.message)}</p>`; });
  }
  function paint() {
    if (!CFG || !root) return;
    root.innerHTML = `<div class="sl3">
      <div class="sl3-pay">${['C', 'B', 'A', 'K', 'Q', 'J', 'T'].map(k => `<button type="button" class="sl3-pi" data-sym="${k}">${sym(k)}</button>`).join('')}</div>
      <div class="sl3-mach" id="slMach"><div class="sl3-reels" id="slReels">${grid.map((col, c) => `<div class="sl3-col${c >= 1 && c <= 3 ? ' mid' : ''}" data-c="${c}"><div class="sl3-strip">${col.map(k => `<div class="sl3-cell" data-sym="${k}">${sym(k)}</div>`).join('')}</div></div>`).join('')}</div>
        <svg class="sl3-lines" id="slLines" viewBox="0 0 500 300" preserveAspectRatio="none"></svg></div>
      <div class="sl3-win" id="slWin">Viel Glück!</div>
      <div class="sl3-ctl"><button class="btn sl3-b" type="button" data-bet="-1" aria-label="Einsatz runter">−</button>
        <div class="sl3-bet"><small>Einsatz</small><b id="slBet">${B.amount(bet)}</b></div>
        <button class="btn sl3-b" type="button" data-bet="1" aria-label="Einsatz hoch">+</button></div>
      <button class="btn wide prime sl3-go" type="button" id="slGo">Drehen</button>
      <p class="cs-note">10 Linien · Gewinne von links ab 3 gleichen Symbolen · Wild ersetzt alles außer Scatter · Scatter nur auf Walze 1, 3 und 5 · 3 Scatter = ${CFG.scat}× Einsatz (Freispiele folgen) · Symbol gedrückt halten für die Gewinne.</p></div>`;
  }

  /* gedrückt halten → Gewinntabelle für das Symbol */
  let holdT = 0;
  const tip = k => {
    const lb = bet / 10, p = CFG.pay[k];
    const body = k === 'W' ? 'Ersetzt jedes Symbol außer Scatter. 3–5 Wilds zahlen wie das Gold-Bild.' : k === 'S' ? `Nur auf Walze 1, 3 und 5. 3 Scatter: ${fmtN(CFG.scat * bet)} Coins.`
      : `${[5, 4, 3].map((n, i) => `<div><span>${n}×</span><b>${fmtN(Math.round(p[2 - i] * lb))}</b><small>(${p[2 - i] / 10}× Einsatz)</small></div>`).join('')}`;
    let t = $('#slTip'); if (!t) { document.body.insertAdjacentHTML('beforeend', '<div id="slTip" class="sl3-tip" hidden></div>'); t = $('#slTip'); }
    t.innerHTML = `<div class="sl3-tsym">${sym(k)}</div><h4>${esc(name(k))}</h4><div class="sl3-tpay">${body}</div>`; t.hidden = false;
  };
  const untip = () => { clearTimeout(holdT); const t = $('#slTip'); if (t) t.hidden = true; };
  document.addEventListener('pointerdown', e => {
    const s = e.target.closest('#csView .sl3 [data-sym]'); if (!s || !CFG) return;
    clearTimeout(holdT); holdT = setTimeout(() => { tip(s.dataset.sym); if (navigator.vibrate) navigator.vibrate(12); }, 320);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => document.addEventListener(ev, untip));
  document.addEventListener('contextmenu', e => { if (e.target.closest('#csView .sl3')) e.preventDefault(); });

  document.addEventListener('click', e => {
    if (!root || !root.isConnected) return;
    const b = e.target.closest('#csView [data-bet]');
    if (b && !busy) { const L = CFG.bets, i = Math.max(0, Math.min(L.length - 1, L.indexOf(bet) + +b.dataset.bet)); bet = L[i]; SFX.play('tap'); $('#slBet').innerHTML = B.amount(bet); return; }
    if (e.target.closest('#slGo')) spin();
  });

  /* Walzen-Animation: Streifen mit Zufallssymbolen, am Ende das Ergebnis */
  const cellH = () => { const c = root.querySelector('.sl3-cell'); return c ? c.getBoundingClientRect().height : 60; };
  // Symbole laufen von oben nach unten: Streifen = [Ergebnis, Zufall …, aktuelle 3], Start unten, Ende bei 0
  function prep(c, n) {
    const col = root.querySelector(`.sl3-col[data-c="${c}"]`), strip = col.querySelector('.sl3-strip');
    const extra = Array.from({ length: n }, () => rnd(c));
    strip.innerHTML = [...extra, ...grid[c]].map(k => `<div class="sl3-cell" data-sym="${k}">${sym(k)}</div>`).join('');
    const h = cellH(); strip.style.transition = 'none'; strip.style.transform = `translateY(${-n * h}px)`;
    void strip.offsetWidth; strip.style.transition = 'transform 9s linear'; strip.style.transform = `translateY(${-n * h + h * .6}px)`; // läuft schon an
    col.classList.add('spin'); return strip;
  }
  function land(strip, c, final, ms, ease = 'cubic-bezier(.2,.7,.3,1.06)', more = 0) {
    const h = cellH(), add = Array.from({ length: more }, () => rnd(c));
    const cur = new DOMMatrixReadOnly(getComputedStyle(strip).transform).m42;
    strip.insertAdjacentHTML('afterbegin', [...final, ...add].map(k => `<div class="sl3-cell" data-sym="${k}">${sym(k)}</div>`).join(''));
    strip.style.transition = 'none'; strip.style.transform = `translateY(${cur - (3 + more) * h}px)`;
    void strip.offsetWidth;
    strip.style.transition = `transform ${ms}ms ${ease}`; strip.style.transform = 'translateY(0)';
    return wait(ms).then(() => { strip.style.transition = 'none'; strip.innerHTML = final.map(k => `<div class="sl3-cell" data-sym="${k}">${sym(k)}</div>`).join('');
      root.querySelector(`.sl3-col[data-c="${c}"]`).classList.remove('spin', 'tease'); SFX.play('tap'); });
  }
  async function spin() {
    if (busy || !CFG) return;
    if (!B.canPay(bet)) { G.toast('Nicht genug Freakcoins'); return; }
    busy = true; clearInterval(cyc); $('#slGo').disabled = true; $('#slLines').innerHTML = ''; root.querySelectorAll('.sl3-cell.win').forEach(x => x.classList.remove('win'));
    $('#slWin').textContent = 'Dreht …'; $('#slWin').className = 'sl3-win';
    const strips = [0, 1, 2, 3, 4].map(c => prep(c, 30));
    SFX.play('whoosh');
    let r; try { r = await API.post('/api/casino/slot/spin', { bet }); } catch (e) { G.toast(e.message); grid.forEach((col, c) => land(strips[c], c, col, 300)); busy = false; $('#slGo').disabled = false; $('#slWin').textContent = ''; return; }
    const g = r.grid;
    await land(strips[0], 0, g[0], 900, undefined, 8);
    await Promise.all([1, 2, 3].map(c => land(strips[c], c, g[c], 1150, undefined, 12)));
    const sc = [g[0], g[2]].filter(col => col.includes('S')).length;
    if (sc >= 2) { // Spannung: letzte Walze dreht langsam weiter
      const col4 = root.querySelector('.sl3-col[data-c="4"]'); col4.classList.add('tease'); $('#slMach').classList.add('tease'); SFX.play('reveal2');
      await land(strips[4], 4, g[4], 3600, 'cubic-bezier(.25,.1,.2,1)', 26);
      $('#slMach').classList.remove('tease');
    } else await land(strips[4], 4, g[4], 750, undefined, 10);
    grid = g; B.setCoins(r.coins); show(r); busy = false; $('#slGo').disabled = false;
  }
  function show(r) {
    const W = $('#slWin');
    if (!r.win) { W.textContent = 'Kein Gewinn'; return; }
    const x = r.win / r.bet, big = x >= 20;
    W.innerHTML = `<b>+${fmtN(r.win)}</b> <small>${x >= 1 ? `${(Math.round(x * 10) / 10).toLocaleString('de-DE')}× Einsatz` : 'zurück'}</small>`;
    W.className = 'sl3-win' + (big ? ' big' : x >= 1 ? ' plus' : '');
    SFX.play(big ? 'god' : x >= 5 ? 'reveal3' : x >= 1 ? 'reveal2' : 'tap');
    if (big) { const m = $('#slMach').getBoundingClientRect(); FX.burst(m.left + m.width / 2, m.top + m.height / 2, { n: 140, pal: 'gold', speed: 14 }); FX.rain('gold', 90); }
    const cells = (c, rr) => root.querySelector(`.sl3-col[data-c="${c}"]`).children[0].children[rr];
    r.scat.length >= 3 && r.scat.forEach(([c, rr]) => cells(c, rr).classList.add('win'));
    const all = r.wins; if (!all.length) return;
    let i = -1;
    const step = () => {
      i = (i + 1) % (all.length + (all.length > 1 ? 1 : 0));
      root.querySelectorAll('.sl3-cell.win').forEach(x => x.classList.remove('win'));
      const ws = i === all.length ? all : [all[i]];
      ws.forEach(w => w.cells.forEach(([c, rr]) => cells(c, rr).classList.add('win')));
      $('#slLines').innerHTML = ws.map(w => `<polyline points="${CFG.lines[w.line].map((rr, c) => `${50 + c * 100},${50 + rr * 100}`).join(' ')}" />`).join('');
    };
    step(); clearInterval(cyc); if (all.length > 1) cyc = setInterval(() => { if (!root.isConnected) { clearInterval(cyc); return; } step(); }, 1300);
  }
  window.SLOT = { render, stop: () => { clearInterval(cyc); untip(); } };
})();
