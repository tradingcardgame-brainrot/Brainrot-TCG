/* Slot (Test Admin, ab 12.12.2026) – Etappe 3+4
   Grundspiel: 5×3, 10 Linien. Walze 1 → mittlere drei gemeinsam → Walze 5. 2 Scatter → Walze 5 dreht langsam (Spannung).
   Ereignisse (komplett vom Server berechnet, hier nur abgespielt):
   - Ring: goldener Ring fällt aufs mittlere Feld → wächst aufs 3×3 → Gratis-Dreh → Anzahl Treffer = Freispiele mit festem Mittelfeld
     (Scatter im Ring: 10 Freispiele × Anzahl Scatter)
   - 3×3-Spin: Walze 1 → Walze 5 → die mittleren drei; das 3×3-Symbol landet mittig / daneben (rutscht nach) / nur teilweise
   - Spezialspiel 2: jede Zelle dreht einzeln, Wilds kleben, Streich-Zeichen streichen Symbole aus der Liste, am Ende ein Dreh
   Symbol gedrückt halten → Gewinne für den aktuellen Einsatz. Bild-Symbole A/B/C aus data/slot.json (Editor). */
(function () {
  const B = window.BETA, $ = B.$, esc = B.esc, fmtN = B.fmtN;
  const LOW = { T: ['10', '#3b82f6', '#1e3a8a'], J: ['J', '#22c55e', '#14532d'], Q: ['Q', '#a855f7', '#4c1d95'], K: ['K', '#ef4444', '#7f1d1d'] };
  const RIM = { A: 'bronze', B: 'silver', C: 'gold' };
  const ALL = ['T', 'J', 'Q', 'K', 'A', 'B', 'C', 'W', 'S'];
  let CFG = null, ART = { A: {}, B: {}, C: {}, M: {}, S: {}, W: {} }, bet = 1000, busy = false, root = null, grid = null, cyc = 0;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  if (!document.getElementById('slFont')) document.head.insertAdjacentHTML('beforeend', '<link id="slFont" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bungee&family=Lilita+One&display=swap">');
  fetch('data/slot.json', { cache: 'no-cache' }).then(r => r.json()).then(j => { ART = { ...ART, ...j }; if (root && root.isConnected && !busy) paint(); }).catch(() => {});

  function sym(k) {
    if (k === 'M' || !k) return '<span class="sy sy-m"></span>';
    if (LOW[k]) { const [t, c1, c2] = LOW[k]; return `<span class="sy sy-low" style="--c1:${c1};--c2:${c2}"><b>${t}</b></span>`; }
    if (k === 'W') { const a = ART.W || {}; return a.img ? `<span class="sy sy-w sy-wi"><img src="${esc(a.img)}" alt="" draggable="false"><b>WILD</b></span>` : '<span class="sy sy-w"><b>WILD</b></span>'; }
    if (k === 'S') { const a = ART.S || {}; return `<span class="sy sy-s"><i></i><u></u>${a.img ? `<img src="${esc(a.img)}" alt="" draggable="false">` : '<em></em>'}<b>BONUS</b></span>`; }
    if (k === 'X') return '<span class="sy sy-x"><b>✕</b></span>';
    const a = ART[k] || {};
    return `<span class="sy sy-img rim-${RIM[k]}">${a.img ? `<img src="${esc(a.img)}" alt="" draggable="false">` : `<i>${k === 'A' ? '①' : k === 'B' ? '②' : '③'}</i>`}</span>`;
  }
  const name = k => LOW[k] ? LOW[k][0] : k === 'W' ? 'Wild' : k === 'S' ? 'Scatter' : ((ART[k] || {}).name || k);
  const rnd = c => { const ks = ALL.filter(k => k !== 'S' || c % 2 === 0); return ks[Math.floor(Math.random() * ks.length)]; };
  const cellHTML = k => `<div class="sl3-cell" data-sym="${k}">${sym(k)}</div>`;
  /* Teilstück des großen 3×3-Symbols (beim Landen sieht man es hereinrollen) */
  let MOFF = 0;
  function megaCell(c, r) {
    const my = r - MOFF, mi = (ART.M || {}).img;
    if (c < 1 || c > 3 || my < 0 || my > 2) return cellHTML('M');
    const pos = `background-position:${(c - 1) * 50}% ${my * 50}%`;
    return `<div class="sl3-cell mp" data-sym="M"><span class="sy sy-mp${mi ? '' : ' np'}" style="${mi ? `background-image:url('${esc(mi)}');` : ''}${pos}">${!mi && c === 2 && my === 1 ? '<b>3×3</b>' : ''}</span></div>`;
  }

  async function load() { if (!CFG) CFG = await API.get('/api/casino/slot'); }
  function render(el) {
    root = el; root.innerHTML = '<p class="empty-note">Lädt …</p>';
    load().then(() => { if (!grid) grid = [0, 1, 2, 3, 4].map(c => [0, 1, 2].map(() => rnd(c))); paint(); }).catch(e => { root.innerHTML = `<p class="empty-note">${esc(e.message)}</p>`; });
  }
  function paint() {
    if (!CFG || !root) return;
    root.innerHTML = `<div class="sl3">
      <div class="sl3-cab" id="slCab">
        <div class="sl3-top"><div class="sl3-led"></div><h3>BRAINROT<span>SLOTS</span></h3><div class="sl3-led r"></div></div>
        <div class="sl3-pay" id="slPay">${['C', 'B', 'A', 'K', 'Q', 'J', 'T'].map(k => `<button type="button" class="sl3-pi" data-sym="${k}" data-k="${k}">${sym(k)}</button>`).join('')}</div>
        <div class="sl3-info" id="slInfo"></div>
        <div class="sl3-mach" id="slMach"><i class="sl3-glow"></i>
          <div class="sl3-reels" id="slReels">${grid.map((col, c) => `<div class="sl3-col${c >= 1 && c <= 3 ? ' mid' : ''}" data-c="${c}"><div class="sl3-strip">${col.map(cellHTML).join('')}</div></div>`).join('')}
            <div class="sl3-fx" id="slFx"></div></div>
          <svg class="sl3-lines" id="slLines" viewBox="0 0 500 300" preserveAspectRatio="none"></svg></div>
        <div class="sl3-meter"><div><small>GEWINN</small><b id="slWin">–</b></div><div><small>EINSATZ</small><b id="slBet">${fmtN(bet)}</b></div></div>
        <div class="sl3-ctl"><button class="sl3-b" type="button" data-bet="-1" aria-label="Einsatz runter">−</button>
          <button class="sl3-go" type="button" id="slGo" aria-label="Drehen"><span class="sl3-gr"></span><span class="sl3-gc"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.34-5.66" /><path d="M20 4v5h-5" /></svg><b>SPIN</b></span><span class="sl3-gs"></span></button>
          <button class="sl3-b" type="button" data-bet="1" aria-label="Einsatz hoch">+</button></div>
      </div>
      <p class="cs-note">10 Linien · ab 3 gleichen von links · Wild ersetzt alles außer Scatter · Scatter nur auf Walze 1, 3, 5 (3 = Freispiel-Rad: 4× Ring, 4× 3×3, Book-Freispiele oder Turbo-Rad mit Karten) · Ereignisse: goldener Ring, 3×3-Spin mit Spezialspiel · Symbol gedrückt halten für die Gewinne.</p></div>`;
  }
  const info = (h, cls = '') => { const el = $('#slInfo'); if (el) { el.innerHTML = h; el.className = 'sl3-info ' + cls; } };
  const winTxt = (v, cls = '') => { const el = $('#slWin'); if (el) { el.textContent = v; el.className = cls; } };

  /* gedrückt halten → Gewinntabelle */
  let holdT = 0;
  const tip = k => {
    const lb = bet / 10, p = CFG.pay[k];
    const body = k === 'W' ? 'Ersetzt jedes Symbol außer Scatter. 3–5 Wilds zahlen wie das Gold-Bild.' : k === 'S' ? 'Nur auf Walze 1, 3 und 5. 3 Scatter starten das Freispiel-Rad.'
      : !p ? '' : `${[5, 4, 3].map((n, i) => `<div><span>${n}×</span><b>${fmtN(Math.round(p[2 - i] * lb))}</b><small>(${p[2 - i] / 10}× Einsatz)</small></div>`).join('')}`;
    if (!body) return;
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
    if (b && !busy) { const L = CFG.bets, i = Math.max(0, Math.min(L.length - 1, L.indexOf(bet) + +b.dataset.bet)); bet = L[i]; SFX.play('tap'); $('#slBet').textContent = fmtN(bet); return; }
    if (e.target.closest('#slGo')) { press(); spin(); }
  });

  /* ---------- Walzen ---------- */
  let CH = 0; const cellH = () => { if (CH) return CH; const c = root.querySelector('.sl3-cell'); const h = c ? c.getBoundingClientRect().height : 60; if (c) { CH = h; setTimeout(() => { CH = 0; }, 3000); } return h; };
  const colEl = c => root.querySelector(`.sl3-col[data-c="${c}"]`);
  const cell = (c, r) => { const st = colEl(c).querySelector('.sl3-strip'); return st.children[(st._k || 0) + r]; };
  function setCol(c, html) { const st = colEl(c).querySelector('.sl3-strip'); if (st._a) { st._a.cancel(); st._a = null; } st._k = 0; st.style.transform = ''; st.innerHTML = html; }
  /* Walzen-Mechanik (Web-Animationen, feste Pixel): Anlauf (kurz hoch, dann beschleunigen) → gleichmäßiger Endlos-Lauf
     → Abbremsen mit gleicher Anfangsgeschwindigkeit, kurz übers Ziel und zurückfedern. Kurze Streifen (iOS: hohe Ebenen werden schwarz). */
  const LOOPN = 8, LOOPMS = 540; // ~15 Felder/s: kleinere Sprünge pro Bild wirken flüssiger
  const stripOf = c => colEl(c).querySelector('.sl3-strip');
  /* Flüssig: Der Streifen wird nur beim Start einmal gebaut (4 gleiche Abschnitte à 8 Felder + aktuelle Felder).
     Beim Stoppen wird nichts neu gebaut – nur die 3 Zielfelder, die gerade oben unsichtbar sind, bekommen das Ergebnis.
     Während der Bewegung ändert sich kein Stil in der Walze (sonst muss iOS die ganze Ebene neu zeichnen). */
  function prep(c, rate = 1) {
    const col = colEl(c), strip = stripOf(c), h = cellH();
    const cur = [0, 1, 2].map(r => { const el = cell(c, r); return (el && el.dataset.sym) || rnd(c); });
    const ex = Array.from({ length: LOOPN }, () => rnd(c));
    if (strip._a) strip._a.cancel();
    col.classList.add('spin'); col.classList.remove('tease', 'thud');
    strip._rate = rate; strip._k = 0;
    const bl = k => `<div class="sl3-cell bl" data-sym="${k}">${sym(k)}</div>`; // Bewegungsunschärfe fest eingebaut (kein Umschalten während der Fahrt)
    strip.innerHTML = [...ex, ...ex, ...ex, ...ex].map(bl).join('') + [...cur, rnd(c)].map(cellHTML).join('');
    const s0 = -4 * LOOPN * h; strip.style.transform = `translateY(${s0}px)`;
    const a = strip.animate([{ transform: `translateY(${s0}px)`, easing: 'cubic-bezier(.3,0,.5,1)' }, { transform: `translateY(${s0 - .32 * h}px)`, offset: .25, easing: 'cubic-bezier(.5,0,.75,.6)' }, { transform: `translateY(${-2 * LOOPN * h}px)` }], { duration: 480, fill: 'forwards' });
    strip._a = a;
    strip._p = a.finished.then(() => { if (strip._a !== a) return; const L = strip.animate([{ transform: `translateY(${-3 * LOOPN * h}px)` }, { transform: `translateY(${-2 * LOOPN * h}px)` }], { duration: LOOPMS / (strip._rate || 1), iterations: Infinity }); a.cancel(); strip._a = L; }).catch(() => {});
  }
  function slow(c, rate) { const st = stripOf(c); st._rate = rate; if (st._a && st._a.effect.getTiming().iterations === Infinity) st._a.playbackRate = (LOOPMS / st._a.effect.getTiming().duration) * rate; }
  async function land(c, final, ms, _more, ease = 'cubic-bezier(.4,.8,.45,1)') {
    const strip = stripOf(c), h = cellH();
    if (strip._p) { const p = strip._p; strip._p = null; await p; }
    if (!strip._a) { setCol(c, final.map(cellHTML).join('')); return; } // stand schon (z. B. Fehlerfall)
    const v = (strip._rate || 1) * LOOPN / LOOPMS * 1000, e = (ease.match(/[\d.]+/g) || [.4, .8]).map(Number), slope = e[1] / e[0] || 2;
    const cur = new DOMMatrixReadOnly(getComputedStyle(strip).transform).m42 || 0;
    const top = -cur / h, T = Math.max(4, Math.min(Math.floor(top) - 1, Math.round(v * ms * .86 / 1000 / slope)));
    const k = Math.max(0, Math.round(top - T));
    final.forEach((sy, r) => { const el = strip.children[k + r]; if (el) el.outerHTML = sy === 'M' ? megaCell(c, r) : cellHTML(sy); });
    strip._a.cancel();
    strip.style.transform = `translateY(${-k * h}px)`; strip._k = k;
    const a = strip.animate([{ transform: `translateY(${cur}px)`, easing: ease }, { transform: `translateY(${-k * h + .15 * h}px)`, offset: .86, easing: 'cubic-bezier(.35,0,.45,1)' }, { transform: `translateY(${-k * h}px)` }], { duration: ms });
    strip._a = a;
    setTimeout(() => { thud(c); SFX.play('tap'); if (navigator.vibrate) navigator.vibrate(8); }, ms * .86);
    await a.finished.catch(() => {});
    if (strip._a === a) strip._a = null;
    strip._rate = 0; colEl(c).classList.remove('spin', 'tease');
  }
  /* Einzelfeld als Mini-Walze (Ring, Spezialspiel) */
  function cellSpin(el, c, ms = 420) {
    const ks = Array.from({ length: 6 }, () => rnd(c)).filter(k => k !== 'S'); while (ks.length < 6) ks.push('T');
    el.classList.remove('pop', 'win', 'drop'); el.classList.add('cspin');
    el.innerHTML = `<div class="sl3-mini">${[...ks, ...ks].map(k => `<div class="sl3-mc">${sym(k)}</div>`).join('')}</div>`;
    el._a = el.firstChild.animate([{ transform: 'translateY(-50%)' }, { transform: 'translateY(0)' }], { duration: ms, iterations: Infinity });
  }
  function cellStop(el, k) {
    if (el._a) { el._a.cancel(); el._a = null; }
    el.classList.remove('cspin', 'drop'); el.dataset.sym = k || ''; el.innerHTML = sym(k); void el.offsetWidth; el.classList.add('drop');
  }
  function press() {
    const g = $('#slGo'); if (!g || busy) return;
    g.classList.remove('hit'); void g.offsetWidth; g.classList.add('hit');
    g.insertAdjacentHTML('beforeend', '<i class="sl3-rip"></i><i class="sl3-rip b"></i>'); setTimeout(() => g.querySelectorAll('.sl3-rip').forEach(x => x.remove()), 700);
    const m = g.getBoundingClientRect(); FX.burst(m.left + m.width / 2, m.top + m.height / 2, { n: 26, pal: 'gold', speed: 7 });
    if (navigator.vibrate) navigator.vibrate(18);
  }
  function thud(c) { // nur Web-Animationen (Deckkraft/Verschiebung), kein Neuzeichnen der Walzen
    const col = colEl(c); let f = col.querySelector('.sl3-fl'); if (!f) { col.insertAdjacentHTML('beforeend', '<i class="sl3-fl"></i>'); f = col.querySelector('.sl3-fl'); }
    f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out' });
    const m = $('#slMach'); if (m) m.animate([{ transform: 'none' }, { transform: 'translateY(2px)' }, { transform: 'none' }], { duration: 170 });
  }
  function winCount(n, cls) {
    const el = $('#slWin'); if (!el) return; el.className = cls + ' count'; let lt = 0; const t0 = performance.now(), d = Math.min(1600, 400 + n / bet * 60);
    const step = t => { const k = Math.min(1, (t - t0) / d), v = Math.round(n * (1 - Math.pow(1 - k, 3))); el.textContent = '+' + fmtN(v); if (t - lt > 75 && k < 1) { lt = t; SFX.play('tick', .35); } if (k < 1) requestAnimationFrame(step); else { el.classList.remove('count'); el.classList.add('done'); } };
    requestAnimationFrame(step);
  }
  const clearWins = () => { clearInterval(cyc); const L = $('#slLines'); if (L) L.innerHTML = ''; root.querySelectorAll('.sl3-cell.win').forEach(x => x.classList.remove('win')); };
  function showWins(ev) {
    clearWins();
    (ev.scat || []).length >= 3 && ev.scat.forEach(([c, r]) => cell(c, r).classList.add('win'));
    const all = ev.wins || []; if (!all.length) return;
    let i = -1;
    const step = () => {
      if (!root.isConnected) { clearInterval(cyc); return; }
      i = (i + 1) % (all.length + (all.length > 1 ? 1 : 0));
      root.querySelectorAll('.sl3-cell.win').forEach(x => x.classList.remove('win'));
      const ws = i === all.length ? all : [all[i]];
      ws.forEach(w => w.cells.forEach(([c, r]) => cell(c, r).classList.add('win')));
      $('#slLines').innerHTML = ws.map(w => `<polyline points="${CFG.lines[w.line].map((r, c) => `${50 + c * 100},${50 + r * 100}`).join(' ')}" />`).join('');
    };
    step(); if (all.length > 1) cyc = setInterval(step, 1300);
  }
  const fx = () => $('#slFx');
  const boom = (pal = 'gold', n = 120) => { const m = $('#slMach').getBoundingClientRect(); FX.burst(m.left + m.width / 2, m.top + m.height / 2, { n, pal, speed: 14 }); };

  /* normaler Dreh (auch für Scatter-Freispiele): Walze 1 → Mitte → Walze 5, bei 2 Scatter Spannung */
  async function stopNormal(g) {
    await land(0, g[0], 380);
    await Promise.all([1, 2, 3].map((c, i) => wait(i * 45).then(() => land(c, g[c], 420))));
    if ([g[0], g[2]].filter(col => col.includes('S')).length >= 2) {
      colEl(4).classList.add('tease'); $('#slMach').classList.add('tease'); SFX.play('reveal2');
      slow(4, .55); await wait(500); await land(4, g[4], 2600, 0, 'cubic-bezier(.3,.6,.25,1)'); $('#slMach').classList.remove('tease');
    } else await land(4, g[4], 380);
  }

  /* ein Dreh auf ein vorgegebenes Ergebnis (für Freispiele) */
  async function spinTo(o, mega) {
    clearWins(); fx().innerHTML = '';
    [0, 1, 2, 3, 4].forEach(prep); SFX.play('whoosh'); await wait(120);
    if (o.ring) { fx().insertAdjacentHTML('beforeend', '<i class="sl3-ring fall" style="left:50%;top:50%"></i>'); await wait(700); SFX.play('impact'); }
    const g = o.grid;
    if (mega) {
      MOFF = (o.mega && o.mega.off) || 0; await land(0, g[0], 900); await wait(250); await land(4, g[4], 900);
      [1, 2, 3].forEach(c => { colEl(c).classList.add('tease'); slow(c, .35); }); $('#slMach').classList.add('tease'); await wait(1400);
      await Promise.all([1, 2, 3].map(c => land(c, g[c], 3400, 0, 'cubic-bezier(.3,.6,.25,1)'))); $('#slMach').classList.remove('tease');
    } else await stopNormal(g);
    grid = g; if (o.base && o.base.win) { showWins(o.base); SFX.play('reveal2'); await wait(800); }
  }

  /* ---------- Freispiel-Rad ---------- */
  const FSN = { ring4: ['4× Ring', '#ffd43b'], mega4: ['4× 3×3', '#7b5cff'], book: ['Book', '#21d4fd'], turbo: ['TURBO', '#ff2bd6'] };
  async function wheel(items, pickKey, title) {
    const tot = items.reduce((a, x) => a + x[1], 0); let acc = 0, target = 0;
    const segs = items.map(([k, w]) => { const a0 = acc / tot * 360; acc += w; const a1 = acc / tot * 360; if (k === pickKey) target = a0 + (a1 - a0) * (.2 + Math.random() * .6); return [k, a0, a1]; });
    const col = k => (FSN[k] || TZ[k] || [k, '#444'])[1], lab = k => (FSN[k] || TZ[k] || [k])[0];
    fx().insertAdjacentHTML('beforeend', `<div class="sl3-wov" id="slWov"><h4>${title}</h4><div class="sl3-wh"><div class="sl3-whd" id="slWhd" style="background:conic-gradient(${segs.map(([k, a0, a1]) => `${col(k)} ${a0}deg ${a1}deg`).join(',')})">${segs.map(([k, a0, a1]) => a1 - a0 > 12 ? `<span style="--a:${(a0 + a1) / 2}deg">${lab(k)}</span>` : '').join('')}</div><i class="sl3-whp"></i></div></div>`);
    await wait(500); SFX.play('whoosh');
    const d = $('#slWhd'); d.style.transition = 'transform 4.2s cubic-bezier(.12,.75,.12,1)'; d.style.transform = `rotate(${360 * 6 - target}deg)`;
    let tk = 0; const iv = setInterval(() => { if (++tk < 36) SFX.play('tick', Math.max(.1, 1 - tk / 36)); }, 115);
    await wait(4300); clearInterval(iv); SFX.play('god'); boom('rainbow', 140);
    $('#slWov').querySelector('h4').innerHTML = `<b>${lab(pickKey)}</b>`; await wait(1400); $('#slWov').remove();
  }
  const TZ = { none: ['Nichts', '#2b2444'], promo: ['Promo', '#ff7eb3'], crown: ['Krone', '#ffd43b'] };
  async function freeSpins(fs) {
    const cab = $('#slCab'); cab.classList.add('fs');
    info('<b>FREISPIELE!</b><span>Dreh am Rad</span>', 'hot'); SFX.play('god'); boom('gold', 160); FX.rain && FX.rain('gold', 120); await wait(1500);
    await wheel(CFG.wheel, fs.type, 'FREISPIEL-RAD');
    if (fs.type === 'ring4') for (let i = 0; i < 4; i++) { info(`<b>RING-FREISPIEL ${i + 1}/4</b>`, 'hot'); await wait(800); const o = fs.seq[i]; await spinTo(o); await ring(o.ring); }
    else if (fs.type === 'mega4') for (let i = 0; i < 4; i++) { info(`<b>3×3-SPIN ${i + 1}/4</b>`, 'hot'); await wait(800); const o = fs.seq[i]; await spinTo(o, true); await megaShow(o.mega); if (o.sg2) { await sg2(o.sg2); cab.classList.remove('sg2'); cab.classList.add('fs'); } }
    else if (fs.type === 'book') await bookPlay(fs.book);
    else await turbo(fs);
    cab.classList.remove('fs');
  }
  async function bookPlay(bk) {
    let syms = [...bk.syms], sum = 0;
    const show = () => `<span class="sl3-bsym">${syms.map(sym).join('')}</span>`;
    info(`<b>BOOK-FREISPIELE</b>${show()}<span>Ab 2 Walzen klappt das Symbol auf und zahlt auf allen Linien</span>`, 'hot'); SFX.play('reveal3'); await wait(2400);
    for (let i = 0; i < bk.spins.length; i++) {
      const s = bk.spins[i], left = bk.spins.length - i;
      info(`<b>FREISPIEL ${i + 1}</b>${show()}<span>noch ${left - 1} · Gewinn ${fmtN(sum)}</span>`, 'hot');
      await spinTo(s);
      for (const e of s.exp) { // Walzen aufklappen
        for (const c of e.cols) { setCol(c, [e.sym, e.sym, e.sym].map(cellHTML).join('')); [0, 1, 2].map(r => cell(c, r)).forEach(x => x.classList.add('win', 'pop')); SFX.play('reveal2'); await wait(260); }
        sum += e.win; winCount(sum, 'plus'); info(`<b>+${fmtN(e.win)}</b>${show()}<span>${e.cols.length} Walzen</span>`, 'hot'); await wait(1300);
      }
      sum += s.base.win;
      if (s.add) { info(`<b>+${s.add} FREISPIEL${s.add > 1 ? 'E' : ''}</b>${s.newSym ? '<span>2. Symbol dazu!</span>' : ''}`, 'hot'); SFX.play('god'); await wait(1400); }
      if (s.newSym) { syms.push(s.newSym); info(`<b>NEUES SYMBOL</b>${show()}`, 'hot'); await wait(1600); }
      if (s.win) winCount(sum, 'plus');
      await wait(400);
    }
  }
  async function turbo(fs) {
    info('<b>TURBO-RAD!</b><span>Promo, Krone – oder nichts</span>', 'hot'); SFX.play('god'); await wait(1200);
    await wheel(CFG.turbo, fs.prize, 'TURBO-RAD');
    if (fs.prize === 'none' || !fs.card) { info('Diesmal nichts'); await wait(1400); return; }
    const c = B.cardOf(fs.card);
    if (fs.one && window.MYTHIC_FX) window.MYTHIC_FX(c);
    fx().insertAdjacentHTML('beforeend', `<div class="sl3-wov"><h4>${fs.one ? '1 VON 1!' : fs.prize === 'crown' ? 'KRONE!' : 'PROMO!'}</h4><div class="sl3-tcard">${G.draw(c, '')}</div></div>`);
    SFX.play('god'); boom('rainbow', 200); FX.rain && FX.rain('rainbow', 160); await wait(3200);
    const el = fx().querySelector('.sl3-wov'); if (el) el.remove();
    info(`<b>${esc(G.cname(c))}</b><span>ist jetzt in deiner Sammlung</span>`, 'hot');
  }

  /* 3×3-Symbol über den mittleren Walzen */
  async function megaShow(m) {
    if (m.pos === 'none') { info('Kein 3×3-Symbol'); await wait(1000); return; }
    const h = cellH();
    const mi = (ART.M || {}).img;
    fx().insertAdjacentHTML('beforeend', `<div class="sl3-mega in${m.pos === 'part' ? ' part' : ''}${mi ? ' pic' : ''}" id="slMega" style="transform:translateY(${(m.off || 0) * h}px)"><i></i>${mi ? `<img src="${esc(mi)}" alt="" draggable="false">` : '<b>BRAINROT</b><small>3×3</small>'}<s></s></div>`);
    const el = $('#slMega');
    if (m.pos === 'center') { SFX.play('god'); boom('rainbow', 160); $('#slMach').classList.add('bump'); await wait(1800); }
    else if (m.pos === 'off') { SFX.play('reveal3'); info('<b>Fast …</b>', 'hot'); await wait(2000); el.style.transition = 'transform .6s cubic-bezier(.3,1.5,.5,1)'; el.style.transform = 'translateY(0)'; await wait(650); SFX.play('god'); boom('rainbow', 160); await wait(900); }
    else { info('Knapp daneben!'); await wait(1200); el.style.transition = 'opacity .5s'; el.style.opacity = '0'; await wait(500); el.remove(); }
  }

  /* ---------- Spezialspiel 2 ---------- */
  async function sg2(s) {
    const cab = $('#slCab'); cab.classList.add('sg2'); SFX.play('whoosh'); boom('rainbow', 200); FX.rain && FX.rain('rainbow', 120);
    info('<b>SPEZIALSPIEL</b><span>Wilds kleben · ✕ streicht Symbole</span>', 'hot'); await wait(1200);
    const mg = $('#slMega'); if (mg) mg.remove();
    const g = [0, 1, 2, 3, 4].map(() => ['', '', '']);
    [0, 1, 2, 3, 4].forEach(c => setCol(c, g[c].map(() => cellHTML('')).join('')));
    const dots = n => `<span class="sl3-dots">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
    for (const rd of s.rounds) {
      info(`<b>SPEZIALSPIEL</b>${dots(rd.spins)}`, 'hot');
      for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) if (g[c][r] !== 'W') cellSpin(cell(c, r), c, 520);
      SFX.play('whoosh'); await wait(1100);
      const hit = new Set(rd.hits.map(([c, r]) => c * 3 + r));
      for (let c = 0; c < 5; c++) { let any = 0; for (let r = 0; r < 3; r++) if (g[c][r] !== 'W' && !hit.has(c * 3 + r)) { cellStop(cell(c, r), ''); any = 1; } if (any) { SFX.play('tap', .5); await wait(110); } }
      for (const [c, r, k, gone] of rd.hits) {
        const el = cell(c, r); await wait(350); cellStop(el, k); el.classList.add('pop');
        if (k === 'W') { g[c][r] = 'W'; SFX.play('reveal2'); }
        else { SFX.play('impact'); const pi = $(`#slPay [data-k="${gone}"]`); if (pi) pi.classList.add('gone'); }
        await wait(260);
      }
      await wait(rd.hits.length ? 450 : 300);
      for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) if (g[c][r] !== 'W') cell(c, r).innerHTML = sym('');
    }
    info(`<b>LETZTER DREH</b><span>Übrig: ${s.left.map(k => name(k)).join(', ')}</span>`, 'hot'); await wait(900);
    for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) if (g[c][r] !== 'W') cellSpin(cell(c, r), c, 480);
    SFX.play('whoosh'); await wait(1300);
    for (let c = 0; c < 5; c++) { for (let r = 0; r < 3; r++) { const el = cell(c, r); if (g[c][r] !== 'W') cellStop(el, s.final.grid[c][r]); else el.dataset.sym = 'W'; } SFX.play('tap'); thud(c); await wait(c === 3 ? 700 : 320); }
    grid = s.final.grid; showWins(s.final);
    if (s.final.win) { winCount(s.final.win, 'plus'); await wait(1600); }
    return s.final.win;
  }

  /* ---------- Ring-Event ---------- */
  async function ring(rg) {
    const X = rg.sym;
    info(`<b>GOLDENER RING</b><span>${X === 'S' ? 'Scatter im Ring!' : `${esc(name(X))} im Ring!`}</span>`, 'hot'); SFX.play('god'); boom('gold', 140); await wait(1300);
    fx().querySelectorAll('.sl3-ring').forEach(x => x.remove());
    for (let c = 1; c <= 3; c++) for (let r = 0; r < 3; r++) fx().insertAdjacentHTML('beforeend', `<i class="sl3-ring grow" style="left:${(c + .5) * 20}%;top:${(r + .5) * 33.333}%;animation-delay:${((c - 1) * 3 + r) * 60}ms"></i>`);
    SFX.play('whoosh'); await wait(900);
    info(`<b>GRATIS-DREH</b><span>So viele ${X === 'S' ? 'Scatter' : esc(name(X))} wie möglich in die Ringe!</span>`, 'hot');
    for (let c = 1; c <= 3; c++) for (let r = 0; r < 3; r++) cellSpin(cell(c, r), c, 480);
    SFX.play('whoosh'); await wait(1400);
    let n = 0;
    for (let c = 1; c <= 3; c++) for (let r = 0; r < 3; r++) {
      const k = rg.cells[c - 1][r], el = cell(c, r); cellStop(el, k);
      if (k === X) { n++; el.classList.add('win'); SFX.play('reveal2'); info(`<b>${n}</b><span>${X === 'S' ? 'Scatter' : 'Treffer'}</span>`, 'hot'); } else SFX.play('tap');
      await wait(k === X ? 520 : 340);
    }
    await wait(700);
    fx().querySelectorAll('.sl3-ring').forEach(x => x.remove());
    if (!rg.spins.length) { info('Leider kein Treffer'); await wait(1200); return 0; }
    info(X === 'S' ? `<b>${rg.spins.length} FREISPIELE ×${rg.mult}</b>` : `<b>${rg.spins.length} FREISPIEL${rg.spins.length > 1 ? 'E' : ''}</b><span>Mitte voller ${esc(name(X))}</span>`, 'hot'); SFX.play('god'); boom('gold', 120); await wait(1500);
    $('#slCab').classList.add('fs');
    let sum = 0;
    for (let i = 0; i < rg.spins.length; i++) {
      const s = rg.spins[i]; clearWins();
      info(`<b>FREISPIEL ${i + 1}/${rg.spins.length}</b><span>Gewinn bisher ${fmtN(sum)}</span>`, 'hot');
      if (X === 'S') { [0, 1, 2, 3, 4].forEach(prep); SFX.play('whoosh'); await stopNormal(s.grid); }
      else { [1, 2, 3].forEach(c => setCol(c, [X, X, X].map(cellHTML).join(''))); [0, 4].forEach(prep); SFX.play('whoosh'); await land(0, s.grid[0], 700); await land(4, s.grid[4], 760); }
      grid = s.grid; sum += s.win; showWins(s); if (s.win) { winCount(sum, 'plus'); SFX.play(s.win >= bet * 10 ? 'reveal3' : 'reveal2'); }
      await wait(s.win ? 1000 : 300);
    }
    $('#slCab').classList.remove('fs');
    return sum;
  }

  async function spin() {
    if (busy || !CFG) return;
    if (!B.canPay(bet)) { G.toast('Nicht genug Freakcoins'); return; }
    busy = true; $('#slGo').disabled = true; $('#slGo').classList.add('spinning'); clearWins(); info(''); winTxt('…');
    fx().innerHTML = ''; $('#slCab').classList.remove('mega', 'sg2', 'fs'); root.querySelectorAll('#slPay .gone').forEach(x => x.classList.remove('gone'));
    [0, 1, 2, 3, 4].forEach(prep); SFX.play('whoosh');
    let r; try { r = await API.post('/api/casino/slot/spin', { bet }); } catch (e) { r = { error: e.message }; }
    if (r.error) { G.toast(r.error); await Promise.all([0, 1, 2, 3, 4].map(c => land(c, grid[c], 300, 3))); busy = false; $('#slGo').disabled = false; $('#slGo').classList.remove('spinning'); winTxt('–'); return; }
    const g = r.grid;
    if (r.ring) { fx().insertAdjacentHTML('beforeend', '<i class="sl3-ring fall" style="left:50%;top:50%"></i>'); SFX.play('whoosh'); await wait(700); SFX.play('impact'); if (navigator.vibrate) navigator.vibrate(40); }
    if (r.mega && r.kind === 'mega') { // 3×3-Spin: Walze 1 → Walze 5 → die mittleren drei
      $('#slCab').classList.add('mega'); info('<b>SPEZIAL-SPIN!</b>', 'hot'); SFX.play('reveal2'); if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
      MOFF = r.mega.off || 0; [1, 2, 3].forEach(c => slow(c, .6)); await land(0, g[0], 1000); await wait(300); await land(4, g[4], 1000);
      [1, 2, 3].forEach(c => { colEl(c).classList.add('tease'); slow(c, .35); }); $('#slMach').classList.add('tease'); SFX.play('riser'); await wait(1600);
      await Promise.all([1, 2, 3].map(c => land(c, g[c], 3600, 0, 'cubic-bezier(.3,.6,.25,1)'))); $('#slMach').classList.remove('tease');
    } else await stopNormal(g);
    grid = g;
    if (r.base && r.base.win) { showWins(r.base); winCount(r.base.win, 'plus'); SFX.play('reveal2'); if (r.ring || r.sg2) await wait(1300); }
    if (r.mega) await megaShow(r.mega);
    if (r.sg2) await sg2(r.sg2);
    if (r.ring) await ring(r.ring);
    if (r.fs) await freeSpins(r.fs);
    if (r.col) { G.S.col = r.col; G.renderAlbum && !$('#v-album').hidden && G.renderAlbum(); }
    B.setCoins(r.coins);
    const total = r.win, x = total / bet;
    if (total) {
      winCount(total, x >= 20 ? 'big' : x >= 1 ? 'plus' : '');
      info(x >= 50 ? '<b>MEGA WIN!</b>' : x >= 20 ? '<b>BIG WIN!</b>' : x >= 1 ? `<b>${(Math.round(x * 10) / 10).toLocaleString('de-DE')}× Einsatz</b>` : 'Ein Teil zurück', x >= 20 ? 'hot' : '');
      if (x >= 20) { SFX.play('god'); boom('gold', 180); FX.rain && FX.rain('gold', 100); }
    } else { winTxt('–'); if (!r.ring && !r.sg2 && !(r.fs && r.fs.card)) info(r.fs ? 'Freispiele vorbei' : ''); }
    $('#slCab').classList.remove('mega', 'sg2', 'fs');
    busy = false; $('#slGo').disabled = false; $('#slGo').classList.remove('spinning');
  }
  window.SLOT = { render, stop: () => { clearInterval(cyc); untip(); } };
})();
