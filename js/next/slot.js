/* Slot (Test Admin, ab 12.12.2026) – Etappe 3+4
   Grundspiel: 5×3, 10 Linien. Walze 1 → mittlere drei gemeinsam → Walze 5. 2 Scatter → Walze 5 dreht langsam (Spannung).
   Ereignisse (komplett vom Server berechnet, hier nur abgespielt):
   - Ring: goldener Ring fällt aufs mittlere Feld → wächst aufs 3×3 → Gratis-Dreh → Anzahl Treffer = Freispiele mit festem Mittelfeld
     (Scatter im Ring: 10 Freispiele × Anzahl Scatter)
   - 3×3-Spin: Walze 1 → Walze 5 → die mittleren drei; das 3×3-Symbol landet mittig / daneben (rutscht nach) / nur teilweise
   - Spezialspiel 2: jede Zelle dreht einzeln, Wilds kleben, Streich-Zeichen streichen Symbole aus der Liste, am Ende ein Dreh
   Symbol gedrückt halten → Gewinne für den aktuellen Einsatz. Bild-Symbole A/B/C aus data/slot.json (Editor). */
(function () {
  const B = window.BETA, esc = B.esc, fmtN0 = B.fmtN;
  /* 20.12.2026 22:30 (Wirtschaft 2): Einsatz in Bronze/Silber/Gold/Diamant. Intern bleibt „bet“ wie bisher (1.000–100.000);
     bei Silber usw. sind das Tausendstel der Münze → Anzeige ÷ 1.000 mit Münz-Symbol */
  let CUR = (() => { try { return localStorage.getItem('slCur') || 'b'; } catch { return 'b'; } })();
  /* 27.12.2026: Bronze-Träne aktiv → bis zum Dreh ist nur Bronze wählbar. LOCK hält die Münze fest, solange ein Dreh läuft */
  let LOCK = ''; const tear = () => !!(B.chip && B.chip() && B.chip().bf && B.chip().bf.tropfen > 0);
  const curOk = () => LOCK || (tear() ? 'b' : CFG && CFG.curs && CFG.curs.includes(CUR) ? CUR : 'b');
  const fmtN = (v, c = curOk()) => { if (c === 'b') return fmtN0(v); const x = v / 1000; return x.toLocaleString('de-DE', { maximumFractionDigits: x < 10 ? 3 : x < 1000 ? 2 : 0 }); };
  const ico = () => (CFG && CFG.curs && B.mcoin ? B.mcoin(curOk(), 'sm') : '');
  function curUI() {
    if (!root || !root.querySelector('.sl3') || busy) return; const c = curOk(), t = tear(), R = root.querySelector('.sl3-cur'); if (R) { R.classList.toggle('tear', t); R.querySelectorAll('[data-slc]').forEach(x => x.classList.toggle('on', x.dataset.slc === c)); }
    const b = $('#slBet'); if (b) b.innerHTML = ico() + fmtN(bet); const i = $('#slInfo'); if (t) info('<b>BRONZE-TRÄNE</b><span>Nächster Dreh mit Bronze</span>', 'hot tr'); else if (i && i.classList.contains('tr')) info('');
  }
  const curPay = n => { const c = curOk(); if (c === 'b') return B.canPay(n); const w = B.w2 ? B.w2() : {}; return G.S.admin || (w[c] || 0) >= n / 1000; };
  /* 16.12.2026: Der Automat lebt in einem eigenen, bleibenden Kasten (root). Wechselt man während eines Drehs den Tab
     (Home, Glücksrad …), läuft der Dreh im Hintergrund zu Ende; beim Zurückkommen wird derselbe Kasten wieder eingehängt –
     man ist genau da, wo man war. Vorher wurde alles neu gebaut, und der laufende Dreh fand seine Knöpfe nicht mehr → hing. */
  const $ = s => (root && root.querySelector(s)) || B.$(s);
  /* 23.12.2026: König, Dame, Bube, 10 wie echte Spielkarten – helle Karte, Buchstabe als fester Umriss, kleines Kartenzeichen in den Ecken.
     [Text, Farbe, Umriss Buchstabe, Umriss Zeichen] – derselbe Umriss wird auf der Seite (SVG) und während des Drehens (Canvas) benutzt. */
  const LOW = {
    T: ['10', '#2468c9', 'M22.7 27.9 15.1 28.8 15 27.5 30.4 25.4H36V72.7H41.3V74H15.5V72.7H22.7ZM64 74.6Q54 74.6 48.9 67.9Q43.7 61.2 43.7 49.2Q43.7 37.2 49.2 31.3Q54.8 25.4 64.4 25.4Q74 25.4 79.5 31.2Q85 37.1 85 50Q85 62.8 79.5 68.7Q73.9 74.6 64 74.6ZM57.7 47.4V53.5Q57.7 60.2 57.8 62.9Q57.9 65.6 58.5 68.6Q59.2 71.5 60.5 72.4Q61.9 73.2 63.7 73.2Q65.6 73.2 66.5 73Q67.4 72.8 68.1 72.1Q68.9 71.5 69.3 70.8Q69.8 70.2 70.1 68.8Q70.4 67.5 70.6 66.3Q70.8 65.1 70.9 62.9Q71.1 58.5 71.1 54.1V48.1Q71.1 34.7 70.1 30.7Q69.1 26.8 64.4 26.8Q59.8 26.8 58.8 30.8Q57.7 34.9 57.7 47.4Z', 'M0-6.500L4.800 0 0 6.500-4.800 0Z'],
    J: ['J', '#1f8a5b', 'M50.8 62V23.4Q50.8 22.5 50.4 22.1Q50 21.8 48.7 21.5L44.9 20.7V19H73.9V20.7L70.6 21.4Q69.3 21.7 68.9 22Q68.5 22.4 68.5 23.4V60.3Q68.5 71.2 61.5 76.1Q54.5 81 42.9 81Q39.3 81 34.5 80Q29.8 79 26.1 77.3L28.1 62H30.4Q31.5 68.8 33.2 72.4Q34.8 76 36.9 77.3Q39 78.6 42.2 78.6Q45.4 78.6 47.2 77.3Q49 75.9 49.9 72.2Q50.8 68.6 50.8 62Z', 'M0-6A2.700 2.700 0 0 1 2.200-1.700A2.700 2.700 0 1 1 .800 2.200L2 6H-2L-.800 2.200A2.700 2.700 0 1 1-2.200-1.700A2.700 2.700 0 0 1 0-6Z'],
    Q: ['Q', '#7a4fd0', 'M80.1 41Q80.1 56.4 71.9 63.3Q63.7 70.1 50 70.1Q36.3 70.1 28.1 63.3Q19.9 56.4 19.9 41Q19.9 25.6 28.1 18.8Q36.3 12 50 12Q63.7 12 71.9 18.8Q80.1 25.6 80.1 41ZM62.2 41Q62.2 30.9 61.2 25.3Q60.2 19.6 57.6 17Q54.9 14.4 50 14.4Q45.1 14.4 42.4 17Q39.8 19.6 38.8 25.3Q37.8 30.9 37.8 41Q37.8 51.2 38.8 56.8Q39.8 62.5 42.4 65.1Q45.1 67.7 50 67.7Q54.9 67.7 57.6 65.1Q60.2 62.5 61.2 56.8Q62.2 51.2 62.2 41ZM50.4 83.7Q45.8 81 42.1 79.6Q38.3 78.2 33.4 78V77.1Q36.4 73 41.2 73Q43.4 73 45.9 73.5Q48.4 74 52.7 75.3Q57 76.5 60.1 77.2Q63.2 77.9 66.1 77.9Q67.5 77.9 68.4 77.3Q69.2 76.6 70.2 75.3L70.8 74.5L72.6 74.9Q70.9 81.5 68.6 84.8Q66.3 88 62.5 88Q59.4 88 56.9 86.9Q54.3 85.9 50.4 83.7Z', 'M0 5.500C-8-1-4.500-6.500 0-2.800C4.500-6.500 8-1 0 5.500Z'],
    K: ['K', '#c8324a', 'M57.2 45.8 76.5 76.5Q77.2 77.5 77.7 77.9Q78.2 78.3 79.2 78.4L83 79V80.8H64.4Q62.1 80.8 60.7 80.1Q59.4 79.3 58.4 77.8L42 50.2L40.3 51.7V76.5Q40.3 77.5 40.7 77.8Q41.1 78.1 42.3 78.3L45.5 79V80.8H17V79L20.3 78.3Q21.6 78.1 22 77.7Q22.4 77.4 22.4 76.4V23.6Q22.4 22.6 22 22.3Q21.6 21.9 20.3 21.7L17 21V19.2H45.5V21L42.3 21.7Q41.1 21.8 40.7 22.2Q40.3 22.5 40.3 23.5V48.5L69.4 23.3Q70.1 22.7 70.1 22Q70.1 21.4 69.1 21.2L65.3 20.9V19.2H81.1V21L77.4 21.2Q75.9 21.3 75 21.8Q74.2 22.3 72.9 23.4L52.3 41.3Q53.8 41.9 54.9 43Q56 44 57.2 45.8Z', 'M0-6C7 0 4.500 4.500.800 2.200L2 6H-2L-.800 2.200C-4.500 4.500-7 0 0-6Z']
  };
  if (!document.getElementById('slDefs')) document.body.insertAdjacentHTML('beforeend', `<svg id="slDefs" width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(LOW).map(([k, [, , d, z]]) => `<symbol id="slS${k}" viewBox="0 0 100 100"><path d="${d}"/><path class="z" d="${z}" transform="translate(17 19) scale(1.250)"/><path class="z" d="${z}" transform="translate(83 81) rotate(180) scale(1.250)"/></symbol>`).join('')}</svg>`);
  const RIM = { A: 'bronze', B: 'silver', C: 'gold' };
  const ALL = ['T', 'J', 'Q', 'K', 'A', 'B', 'C', 'W', 'S'];
  let CFG = null, ART = { A: {}, B: {}, C: {}, M: {}, S: {}, W: {} }, bet = 1000, busy = false, root = null, grid = null, cyc = 0;
  /* 24.12.2026: Wer mitten in einer Animation die Seite wechselt, bricht sie sauber ab (vorher blieb der Slot bis zum Neuladen hängen) */
  const GONE = 'slot-weg', here = () => !!(root && root.isConnected && (document.hidden || root.offsetParent));
  const wait = ms => new Promise((r, no) => setTimeout(() => (busy && !here() ? no(new Error(GONE)) : r()), ms));
  addEventListener('unhandledrejection', e => { if (e.reason && e.reason.message === GONE) e.preventDefault(); });
  fetch('data/slot.json', { cache: 'no-cache' }).then(r => r.json()).then(j => { ART = { ...ART, ...j }; if (root && root.isConnected && !busy) paint(); }).catch(() => {});

  /* 24.12.2026: Slot-Skins (skins.js) – dieselbe Zeichnung wie beim Drehen, als Bild gemerkt */
  const skin = () => (window.SLSKIN ? SLSKIN.cur : ''), URI = {};
  function skSym(k) {
    let u = URI[k]; if (!u) { const c = document.createElement('canvas'); c.width = c.height = 220; const lv = SLSKIN.over && SLSKIN.over[skin()]; SLSKIN.still = !!lv; const ok = drawSym(c.getContext('2d'), k, 220); SLSKIN.still = false; u = c.toDataURL('image/webp', .9); if (ok) URI[k] = u; }
    return `<span class="sy sk" style="background-image:url(${u})">${SLSKIN.over && SLSKIN.over[skin()] ? SLSKIN.over[skin()](k) : ''}</span>`;
  }
  const reSkin = () => { if ($('#slWin') && $('#slWin').classList.contains('count')) { setTimeout(reSkin, 1700); return; } for (const k in URI) delete URI[k]; for (const k in SPR) delete SPR[k]; if (root && root.querySelector('.sl3') && !busy) { const w = $('#slWin') ? $('#slWin').textContent : ''; clearWins(); paint(); if (w) winTxt(w); } else skLate = true; };
  let skLate = false;
  function sym(k) {
    if (k === 'M' || !k) return '<span class="sy sy-m"></span>';
    if (skin() && k !== 'X') return skSym(k);
    if (LOW[k]) { return `<span class="sy sy-low" style="--c1:${LOW[k][1]}"><svg aria-hidden="true"><use href="#slS${k}"/></svg></span>`; }
    if (k === 'W') { const a = ART.W || {}; return a.img ? `<span class="sy sy-w sy-wi"><img src="${esc(a.img)}" alt="" draggable="false"><b>WILD</b></span>` : '<span class="sy sy-w"><b>WILD</b></span>'; }
    if (k === 'S') { const a = ART.S || {}; return `<span class="sy sy-s">${a.img ? `<img src="${esc(a.img)}" alt="" draggable="false">` : '<em></em>'}<b>BONUS</b></span>`; }
    if (k === 'X') return '<span class="sy sy-x"><b>✕</b></span>';
    const a = ART[k] || {};
    return `<span class="sy sy-img rim-${RIM[k]}">${a.img ? `<img src="${esc(a.img)}" alt="" draggable="false">` : `<i>${k === 'A' ? '①' : k === 'B' ? '②' : '③'}</i>`}</span>`;
  }
  const name = k => LOW[k] ? LOW[k][0] : k === 'W' ? 'Wild' : k === 'S' ? 'Scatter' : ((ART[k] || {}).name || k);
  const rndN = c => { let k; do { k = rnd(c); } while (k === 'S' || k === 'W'); return k; };
  const tier = () => (CFG && CFG.sup && window.CHIPD ? CHIPD.skr[skin()] || '' : ''), allS = () => tier() === 'g' || tier() === 'm';
  const rnd = c => { const ks = ALL.filter(k => k !== 'S' || c % 2 === 0 || allS()); return ks[Math.floor(Math.random() * ks.length)]; };
  const cellHTML = k => `<div class="sl3-cell" data-sym="${k}">${sym(k)}</div>`;
  /* Teilstück des großen 3×3-Symbols (beim Landen sieht man es hereinrollen) */
  let MOFF = 0;
  function megaCell(c, r) {
    const my = r - MOFF, mi = (ART.M || {}).img;
    if (c < 1 || c > 3 || my < 0 || my > 2) return cellHTML(rndN(c)); // 15.12.2026: über/unter dem verrutschten 3×3 stehen normale Symbole
    const pos = `background-position:${(c - 1) * 50}% ${my * 50}%`;
    return `<div class="sl3-cell mg3" data-sym="M"><span class="sy sy-mp${mi ? '' : ' np'}" style="${mi ? `background-image:url('${esc(mi)}');` : ''}${pos}">${!mi && c === 2 && my === 1 ? '<b>3×3</b>' : ''}</span></div>`;
  }

  async function load() { if (!CFG) CFG = await API.get('/api/casino/slot'); }
  function render(el) {
    if (root && root.querySelector('.sl3')) { if (root.parentNode !== el) { el.innerHTML = ''; el.appendChild(root); } fit(); requestAnimationFrame(fit); return; } // schon gebaut → nur wieder einhängen
    if (!root) { root = document.createElement('div'); root.className = 'sl3-box'; }
    el.innerHTML = ''; el.appendChild(root); root.innerHTML = '<p class="empty-note">Lädt …</p>';
    load().then(() => { if (!grid) grid = [0, 1, 2, 3, 4].map(c => [0, 1, 2].map(() => rnd(c))); paint(); }).catch(e => { root.innerHTML = `<p class="empty-note">${esc(e.message)}</p>`; });
  }
  const CN = { b: 'Bronze', s: 'Silber', g: 'Gold', d: 'Diamant' };
  const ik = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, IC = { auto: ik('<path d="M4.500 12a7.500 7.500 0 0 1 13-5.100L20 9.500M20 4.500v5h-5M19.500 12a7.500 7.500 0 0 1-13 5.100L4 14.500M4 19.500v-5h5"/>'), star: ik('<path d="M12 3.800l2.500 5.100 5.600.800-4 4 .900 5.600-5-2.600-5 2.600.900-5.600-4-4 5.600-.800z"/>'), minus: ik('<path d="M6 12h12"/>'), plus: ik('<path d="M6 12h12M12 6v12"/>') };
  /* Lichterkette um die Walzen: zwei Ebenen mit versetzten Punkten, die sich nur in der Deckkraft abwechseln (kostet kaum Leistung) */
  const LED = ['a', 'b'].map(x => `<svg class="sl3-bulb ${x}" aria-hidden="true"><rect width="100%" height="100%" rx="13" pathLength="120"/></svg>`).join('');
  function paint() {
    if (!CFG || !root) return;
    root.innerHTML = `<div class="sl3"${skin() ? ` data-sk="${skin()}"` : ''}>
      <div class="sl3-cab" id="slCab">${window.SLSKIN ? SLSKIN.deco() : ''}
        <div class="sl3-hd"><div class="sl3-pay" id="slPay">${['C', 'B', 'A', 'K', 'Q', 'J', 'T'].map(k => `<button type="button" class="sl3-pi" data-sym="${k}" data-k="${k}">${sym(k)}</button>`).join('')}</div>
        <div class="sl3-info" id="slInfo"></div></div>
        <div class="sl3-mach" id="slMach">${LED}
          <div class="sl3-reels" id="slReels">${grid.map((col, c) => `<div class="sl3-col${c >= 1 && c <= 3 ? ' mid' : ''}" data-c="${c}"><div class="sl3-strip">${tiles(c, fixM(c, col))}</div></div>`).join('')}
            <div class="sl3-fx" id="slFx"></div></div>
          <svg class="sl3-lines" id="slLines" viewBox="0 0 500 300" preserveAspectRatio="none"></svg></div>
        <div class="sl3-meter"><div><small>Gewinn</small><b id="slWin">–</b></div>
          <details class="cs-how"><summary>Regeln</summary><p class="cs-note">10 Linien · ab 3 gleichen von links · Wild ersetzt alles außer Scatter · ${allS() ? '3 Scatter = Freispiel-Rad · 4 oder 5 Scatter = Super-Freispiele' : '3 Scatter (Walze 1, 3, 5) = Freispiel-Rad'} · Symbol gedrückt halten = Gewinne</p></details>
          <div><small>Einsatz</small><b id="slBet">${ico()}${fmtN(bet)}</b></div></div>
        ${CFG.curs ? `<div class="sl3-row"><div class="sl3-cur${tear() ? ' tear' : ''}">${CFG.curs.map(c => `<button type="button" class="${c === curOk() ? 'on' : ''}" data-slc="${c}" aria-label="${CN[c]}">${B.mcoin(c, 'sm')}</button>`).join('')}</div></div>` : ''}
        <div class="sl3-ctl"><div id="slAuto">${autoHTML()}</div><button class="sl3-b" type="button" data-bet="-1" aria-label="Einsatz runter">${IC.minus}</button>
          <button class="sl3-go" type="button" id="slGo" aria-label="Drehen"><span class="sl3-gc"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.34-5.66" /><path d="M20 4v5h-5" /></svg><b>SPIN</b></span></button>
          <button class="sl3-b" type="button" data-bet="1" aria-label="Einsatz hoch">${IC.plus}</button>${CFG.buy ? `<button class="sl3-rd" type="button" id="slBuy">${IC.star}<small>Bonus</small></button>` : '<i class="sl3-rd no"></i>'}</div>
      </div></div>`;
    B.chDock && B.chDock(); fit(); curUI(); if (window.SLSKIN && SLSKIN.mount) SLSKIN.mount($('#slCab')); requestAnimationFrame(fit); setTimeout(fit, 260); setTimeout(warm, 80);
  }
  /* 24.12.2026: Der Automat füllt die Seite bis zur unteren Leiste. Gemessen statt geschätzt: Felder so breit wie möglich, die restliche Höhe geht in höhere Felder (--ch) */
  function fit() {
    if (!root || !root.isConnected) return; if (busy) { fit.late = 1; return; } fit.late = 0; const sl = root.querySelector('.sl3'), cab = $('#slCab'), re = $('#slReels'); if (!cab || !cab.offsetHeight) return;
    const set = (n, v) => sl.style.setProperty(n, v, 'important'), px = v => v.toFixed(1) + 'px', cs = getComputedStyle(re);
    set('--cw', '40px'); set('--ch', '40px'); set('--cabh', 'auto');
    const W = Math.min(cab.clientWidth, 496) - parseFloat(getComputedStyle(cab).paddingLeft) - parseFloat(getComputedStyle(cab).paddingRight) - (re.parentNode.offsetWidth - 200), free = (B.lim ? B.lim() : innerHeight - 80) - 8 - (cab.getBoundingClientRect().top + scrollY) - (cab.offsetHeight - 120);
    const wMax = Math.min(104, W / 5), ch0 = free / 3, cw = Math.max(40, Math.min(wMax, ch0)), ch = Math.max(cw, Math.min(ch0, cw * 1.32));
    set('--cw', px(cw)); set('--ch', px(ch)); CH = 0; const h = cab.offsetHeight + Math.max(0, free - 3 * ch); set('--cabh', px(Math.min(h, cab.offsetHeight + 90)));
    if (!fit.o && window.ResizeObserver) { let w = 0; fit.o = new ResizeObserver(() => { const k = innerWidth + 'x' + innerHeight; if (k !== w) { w = k; clearTimeout(fit.t); fit.t = setTimeout(() => { fit(); warm(); }, 90); } }); fit.o.observe(document.documentElement); addEventListener('resize', () => { clearTimeout(fit.t); fit.t = setTimeout(() => { fit(); warm(); }, 90); }); }
  }
  /* 19.12.2026 (Test Admin): Autospin – 10 / 25 / 50 / 100 Drehungen oder endlos, Stopp jederzeit; hört auf bei zu wenig Coins oder Fehler */
  let auto = 0;
  const autoHTML = () => auto ? `<button type="button" class="sl3-rd stop" data-auto="0" aria-label="Autospin stoppen"><b>${auto === Infinity ? '∞' : auto}</b><small>Stopp</small></button>`
    : `<button type="button" class="sl3-rd" data-asheet>${IC.auto}<small>Auto</small></button>`;
  const startAuto = v => { auto = v; autoUI(); if (auto && !busy) { if (auto !== Infinity) auto--; autoUI(); spin(null, true); } };
  function autoSheet() { // 23.12.2026: Auswahl hinter einem runden Knopf statt einer eigenen Zeile
    const sh = B.sheet('slAutoS');
    sh.body.innerHTML = `<h3>Autospin</h3><p class="cs-sub">Dreht von selbst mit ${ico()}${fmtN(bet)} pro Drehung. Stopp geht jederzeit.</p>
      <div class="sl3-ag">${[10, 25, 50, 100, Infinity].map(n => `<button type="button" data-an="${n}"><b>${n === Infinity ? '∞' : n}</b><small>${n === Infinity ? 'bis Stopp' : 'Drehungen'}</small></button>`).join('')}</div>`;
    sh.hidden = false; sh.body.onclick = e => { const b = e.target.closest('[data-an]'); if (!b) return; SFX.play('tap'); sh.hidden = true; startAuto(+b.dataset.an); };
  }
  const autoUI = () => { const el = $('#slAuto'); if (el) el.innerHTML = autoHTML(); };
  function autoNext() {
    if (!auto) return;
    if (!here() || document.hidden || !curPay(bet)) { auto = 0; autoUI(); return; }
    setTimeout(() => { if (auto && !busy && here()) { if (auto !== Infinity) auto--; autoUI(); spin(null, true); } }, 450);
  }
  const info = (h, cls = '') => { const el = $('#slInfo'); if (el) { el.innerHTML = h; el.className = 'sl3-info ' + cls; } };
  const winTxt = (v, cls = '') => { const el = $('#slWin'); if (el) { el.textContent = v; el.className = cls; } };

  /* gedrückt halten → Gewinntabelle */
  let holdT = 0;
  const tip = k => {
    const lb = bet / 10, p = CFG.pay[k];
    const body = k === 'W' ? 'Ersetzt jedes Symbol außer Scatter. 3–5 Wilds zahlen wie das Gold-Bild.' : k === 'S' ? (allS() ? 'Auf jeder Walze. 3 Scatter starten das Freispiel-Rad, 4 oder 5 die Super-Freispiele.' : 'Nur auf Walze 1, 3 und 5. 3 Scatter starten das Freispiel-Rad.')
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
    if (b && !busy) { const L = CFG.bets, i = Math.max(0, Math.min(L.length - 1, L.indexOf(bet) + +b.dataset.bet)); bet = L[i]; SFX.play('tap'); $('#slBet').innerHTML = ico() + fmtN(bet); return; }
    const cb = e.target.closest('#csView [data-slc]');
    if (cb && !busy && tear()) { SFX.play('tap'); if (cb.dataset.slc !== 'b') G.toast('Bronze-Träne aktiv: Der nächste Dreh geht nur mit Bronze'); return; }
    if (cb && !busy) { CUR = cb.dataset.slc; try { localStorage.setItem('slCur', CUR); } catch { /* egal */ } SFX.play('tap'); root.querySelectorAll('[data-slc]').forEach(x => x.classList.toggle('on', x === cb)); $('#slBet').innerHTML = ico() + fmtN(bet); return; }
    const au = e.target.closest('#csView [data-auto]');
    if (au) { SFX.play('tap'); auto = 0; autoUI(); return; }
    if (e.target.closest('#csView [data-asheet]')) { SFX.play('tap'); autoSheet(); return; }
    if (e.target.closest('#slGo')) { press(); spin(); return; }
    if (e.target.closest('#slBuy') && !busy) { SFX.play('tap'); buySheet(); }
  });

  /* ---------- Effekte für besondere Ereignisse + großer Gewinn in der Mitte ---------- */
  function shake(n = 1) { if (window.SLSKIN && SLSKIN.punch) SLSKIN.punch(Math.min(1, n)); const m = $('#slMach'); if (m) m.animate([{ transform: 'none' }, { transform: `translate(${-4 * n}px,${2 * n}px) rotate(-.6deg)` }, { transform: `translate(${5 * n}px,${-3 * n}px) rotate(.6deg)` }, { transform: `translate(${-3 * n}px,${2 * n}px)` }, { transform: 'none' }], { duration: 420 }); }
  function cellFx(el, pal = 'gold', n = 40) { if (!el) return; const r = el.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, { n, pal, speed: 9 }); }
  async function pop(t, pal = 'gold') { // kurzer Banner über den Walzen
    const f = fx(); if (!f) return; f.insertAdjacentHTML('beforeend', `<div class="sl3-pop2 hp-${pal}"><b>${t}</b></div>`); const el = f.lastElementChild;
    SFX.play('reveal2'); await wait(900); el.classList.add('out'); await wait(250); el.remove();
  }
  async function hype(title, sub = '', pal = 'gold', ms = 1500) {
    const cab = $('#slCab'); if (cab) cab.classList.add('ev');
    document.body.insertAdjacentHTML('beforeend', `<div class="sl3-hype hp-${pal}" id="slHype"><i class="hp-fl"></i><i class="hp-rays"></i><i class="hp-ring"></i><i class="hp-ring b"></i><div class="hp-t"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div></div>`);
    SFX.play('god'); SFX.play('impact'); shake(1.4); if (navigator.vibrate) navigator.vibrate([40, 30, 60]);
    FX.burst(innerWidth / 2, innerHeight * .42, { n: 160, pal, speed: 16 }); FX.rain && FX.rain(pal, 70);
    await wait(ms); const h = $('#slHype'); if (h) { h.classList.add('out'); await wait(300); h.remove(); }
  }
  /* Große Auswahl-Walze in der Mitte (Book-Symbol): Canvas, bremst langsam ab, tickt bei jedem Symbol */
  function pickRoll(target, title) {
    return new Promise(done => {
      document.body.insertAdjacentHTML('beforeend', `<div class="sl3-pick" id="slPick"><i class="pk-rays"></i><div class="pk-box"><h4>${title}</h4><div class="pk-win"><canvas id="pkCv"></canvas><i class="pk-fr"></i><i class="pk-ar l"></i><i class="pk-ar r"></i></div><p id="pkName">&nbsp;</p></div></div>`);
      const el = $('#slPick'), cv = $('#pkCv'), W = Math.round(Math.min(innerWidth * .4, 170)), S = Math.round(W * DPR);
      cv.width = S; cv.height = S * 3; cv.style.width = W + 'px'; cv.style.height = W * 3 + 'px';
      const x = cv.getContext('2d'), pool = ['T', 'J', 'Q', 'K', 'A', 'B', 'C'], N = 30, seq = {};
      const at = i => { if (!(i in seq)) { let k; do k = pool[Math.floor(Math.random() * pool.length)]; while (k === seq[i + 1] || k === seq[i - 1]); seq[i] = k; } return seq[i]; };
      seq[-N + 1] = target; seq[-N] = pool.find(k => k !== target); seq[-N + 2] = pool.filter(k => k !== target).pop();
      const e1 = bezier(.2, .55, .25, 1), ms = 3800, t0 = performance.now(); let last = 0, lastI = 1;
      const step = now => {
        const k = Math.min(1, (now - t0) / ms), pos = k < .93 ? -(N + .22) * e1(k / .93) : -(N + .22) + .22 * bezier(.35, 0, .45, 1)((k - .93) / .07);
        const sp = Math.abs(pos - last) / ((now - (step.t || now)) / 1000 || .016); step.t = now; last = pos;
        x.clearRect(0, 0, S, S * 3); const i0 = Math.floor(pos);
        for (let i = i0; i <= i0 + 3; i++) x.drawImage(sprite(at(i), sp > 5, S), 0, Math.round((i - pos) * S), S, S);
        if (Math.floor(pos) !== lastI) { lastI = Math.floor(pos); if (sp < 40) SFX.play('tick', .5); }
        if (k < 1) requestAnimationFrame(step);
        else {
          SFX.play('god'); SFX.play('impact'); shake(1); el.classList.add('hit'); if (navigator.vibrate) navigator.vibrate([40, 30, 70]);
          const r = cv.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 150, pal: 'gold', speed: 15 });
          $('#pkName').textContent = name(target);
          setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); done(); }, 300); }, 1500);
        }
      };
      SFX.play('whoosh'); requestAnimationFrame(step);
    });
  }
  const TIERS = [[15, 'BIG WIN', 'gold'], [30, 'MEGA WIN', 'gold'], [60, 'ULTRA MEGA WIN', 'rainbow'], [120, 'EPIC WIN', 'rainbow'], [300, 'LEGENDÄR', 'rainbow'], [1000, 'BRAINROT GOTT', 'rainbow'], [5000, 'UNAUFHALTSAM', 'rainbow']];
  function bigWin(total) {
    const x = total / bet; if (x < TIERS[0][0]) return Promise.resolve(false);
    return new Promise(done => {
      const pts = [0], ts = [0]; let t = 0;
      TIERS.forEach(([m], i) => { if (x > m) { pts.push(m * bet); t += i ? 1500 : 1100; ts.push(t); } });
      const lastSeg = Math.min(1500, 600 + (x - TIERS.filter(([m]) => x > m).pop()[0]) / x * 2000); pts.push(total); t += lastSeg; ts.push(t);
      document.body.insertAdjacentHTML('beforeend', `<div class="sl3-bw" id="slBw"><i class="bw-rays"></i><i class="bw-glow"></i><div class="bw-in"><b class="bw-t" id="bwT">WIN</b><b class="bw-n" id="bwN">0</b><small>Tippen zum Überspringen</small></div></div>`);
      const el = $('#slBw'), T = $('#bwT'), N = $('#bwN'); let tier = -1, t0 = performance.now(), skip = false, lt = 0, end = false;
      const setTier = i => { tier = i; const [, name, pal] = TIERS[i]; T.textContent = name; T.className = 'bw-t t' + i; T.animate([{ transform: 'scale(2.2)', opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: .7 }, { transform: 'scale(1)' }], { duration: 520, easing: 'cubic-bezier(.3,1.4,.5,1)' }); el.dataset.t = i;
        SFX.play('god'); SFX.play('impact'); if (navigator.vibrate) navigator.vibrate([50, 40, 80]); FX.burst(innerWidth / 2, innerHeight * .4, { n: 120 + i * 40, pal, speed: 14 + i * 2 }); FX.rain && FX.rain(pal, 60 + i * 30); el.animate([{ filter: 'brightness(2.2)' }, { filter: 'none' }], { duration: 400 }); };
      el.onclick = () => { if (end) close(); else skip = true; };
      const close = () => { el.classList.add('out'); setTimeout(() => { el.remove(); done(true); }, 350); };
      const step = now => {
        let e = skip ? t : now - t0; if (e > t) e = t;
        let i = 1; while (i < ts.length - 1 && e > ts[i]) i++;
        const k = (e - ts[i - 1]) / (ts[i] - ts[i - 1] || 1), v = pts[i - 1] + (pts[i] - pts[i - 1]) * (1 - Math.pow(1 - k, 2));
        N.textContent = fmtN(Math.round(v));
        let ti = -1; TIERS.forEach(([m], j) => { if (v >= m * bet) ti = j; }); if (ti > tier) setTier(ti);
        if (now - lt > 70 && e < t) { lt = now; SFX.play('tick', .3); }
        if (e < t) requestAnimationFrame(step);
        else { end = true; N.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 450, easing: 'cubic-bezier(.3,1.8,.5,1)' }); el.classList.add('fin'); setTimeout(() => { if (el.isConnected && !el.classList.contains('out')) close(); }, 2600); }
      };
      setTier(0); requestAnimationFrame(step);
    });
  }

  /* ---------- Bonus kaufen (Preis × Einsatz liegt über dem Durchschnittsgewinn) ---------- */
  const BUYS = [
    ['fs', 'FREISPIELE', '3 Scatter → Freispiel-Rad: 4× Ring, 4× 3×3, Book oder Turbo-Rad', 52],
    ['ring', 'GOLDENER RING', 'Ring-Event mit Gratis-Dreh – volle Ringe bringen Freispiele', 20],
    ['sg2', 'SPEZIALSPIEL', '3×3-Symbol landet mittig → Spezialspiel mit klebenden Wilds', 12]];
  function buySheet() {
    const sh = B.sheet('slBuyS'); let arm = '';
    const draw = () => {
      sh.body.innerHTML = `<h3>Bonus kaufen</h3><p class="cs-sub">Einsatz ${fmtN(bet)} · Preis = Faktor × Einsatz. Im Schnitt bekommt man weniger zurück, als der Kauf kostet.</p>
        <div class="sl3-bl">${BUYS.map(([k, t, d, avg]) => { const pr = buyP(k); return `<button type="button" class="sl3-bo${arm === k ? ' arm' : ''}" data-buy="${k}"${curPay(pr) ? '' : ' disabled'}>
          <span class="sl3-bi bi-${k}"${k === 'sg2' && (ART.M || {}).img ? ` style="background:url('${esc(ART.M.img)}') center/cover"` : ''}>${k === 'fs' ? sym('S') : ''}</span><span class="sl3-bt"><b>${t}</b><small>${d}</small><small class="muted">Ø Gewinn ca. ${avg}× Einsatz${CFG.bep ? ` · Chips wie ${CFG.buy[k]} Drehs` : ''}</small></span>
          <span class="sl3-bp"><b>${arm === k ? 'Sicher?' : fmtN(pr)}</b><small>${arm === k ? 'nochmal tippen' : (pr / bet).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + '× Einsatz'}</small></span></button>`; }).join('')}</div>`;
    };
    draw(); sh.hidden = false;
    sh.body.onclick = e => {
      const b = e.target.closest('[data-buy]'); if (!b || b.disabled) return; const k = b.dataset.buy;
      if (arm !== k) { arm = k; SFX.play('tap'); draw(); return; }
      sh.hidden = true; press(); spin(k);
    };
  }

  /* ---------- Walzen ---------- */
  let CH = 0; const cellH = () => { if (CH) return CH; const c = root.querySelector('.sl3-cell'); const h = c ? c.getBoundingClientRect().height : 60; if (c) { CH = h; setTimeout(() => { CH = 0; }, 3000); } return h; };
  const colEl = c => root.querySelector(`.sl3-col[data-c="${c}"]`);
  const cell = (c, r) => { const st = colEl(c).querySelector('.sl3-strip'); return st.children[(st._k || 0) + r]; };
  function setCol(c, html) { const st = colEl(c).querySelector('.sl3-strip'); if (st._a) { st._a.cancel(); st._a = null; } st._k = 0; st.style.transform = ''; st.innerHTML = html; }
  /* Walzen-Mechanik (Web-Animationen, feste Pixel): Anlauf (kurz hoch, dann beschleunigen) → gleichmäßiger Endlos-Lauf
     → Abbremsen mit gleicher Anfangsgeschwindigkeit, kurz übers Ziel und zurückfedern. Kurze Streifen (iOS: hohe Ebenen werden schwarz). */
  /* ===== Walzen auf Canvas (12.12.2026): Während der Drehung zeichnet eine Zeichenfläche pro Walze die Symbole selbst
     (vorgezeichnete Bilder, 4 Bilder pro Walze und Frame) – keine Seitenelemente bewegen sich. Nach dem Stopp übernimmt
     wieder die normale Walze (für Gewinnlinien usw.). ===== */
  const LOOPV = 16; // Felder pro Sekunde
  const DPR = Math.min(window.devicePixelRatio || 1, 3);
  const SPR = {}, IMG = {};
  const imgOf = src => { if (!src) return null; let im = IMG[src]; if (!im) { im = IMG[src] = new Image(); im.onload = () => { for (const k in SPR) delete SPR[k]; setTimeout(warm, 50); if (skin()) { clearTimeout(imgOf.t); imgOf.t = setTimeout(reSkin, 120); } }; im.src = src; } return im.complete && im.naturalWidth ? im : null; };
  if (document.fonts && document.fonts.load) Promise.all(["700 40px Cabin", "400 40px 'Bungee'"].map(f => document.fonts.load(f).catch(() => {}))).then(() => { for (const k in SPR) delete SPR[k]; setTimeout(warm, 50); });
  const mix = (hex, w) => { const n = parseInt(hex.slice(1), 16), f = x => Math.round(x + (255 - x) * w); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  function rrect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function txt(x, t, size, font, y, S, fill, stroke, wt = 400) { x.font = `${wt} ${size}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (stroke) { x.lineWidth = stroke[1]; x.strokeStyle = stroke[0]; x.lineJoin = 'round'; x.strokeText(t, S / 2, y); } x.fillStyle = fill; x.fillText(t, S / 2, y); }
  const card = (x, p, w, r, fill) => { x.save(); x.shadowColor = 'rgba(50,70,110,.28)'; x.shadowBlur = w * .05; x.shadowOffsetY = w * .02; rrect(x, p, p, w, w, r); x.fillStyle = fill; x.fill(); x.restore(); };
  const band = (x, p, w, r, t, bg, fg, S) => { x.save(); rrect(x, p, p, w, w, r); x.clip(); x.fillStyle = bg; x.fillRect(p, p + w * .74, w, w * .26); x.restore(); txt(x, t, S * .185, "Cabin,system-ui,sans-serif", p + w * .875, S, fg, null, 700); };
  const LAB = { W: ['WILD', '#fff', '#c2255c', '#e0457b'], S: ['BONUS', '#ffd23a', '#4a3400', '#f0ac00'] };
  function drawSym(x, k, S) {
    const p = S * .03, w = S - 2 * p, r = w * .07;
    if (k[0] === 'M') { // Teil des 3×3-Symbols: 'M:c:my'
      const [, c, my] = k.split(':').map(Number), im = imgOf((ART.M || {}).img);
      if (isNaN(c)) return true;
      if (im) { const iw = im.naturalWidth / 3, ih = im.naturalHeight / 3; x.drawImage(im, (c - 1) * iw, my * ih, iw, ih, 0, 0, S, S); }
      else { const g = x.createRadialGradient((1.5 - (c - 1)) * S, (1.5 - my) * S, 0, (1.5 - (c - 1)) * S, (1.5 - my) * S, 2.1 * S); g.addColorStop(0, '#ff4fd8'); g.addColorStop(.45, '#7a1cff'); g.addColorStop(1, '#1a0640'); x.fillStyle = g; x.fillRect(0, 0, S, S); if (c === 2 && my === 1) txt(x, '3×3', S * .42, "'Bungee','Arial Black',sans-serif", S / 2, S, '#ffd43b', ['#3a1080', S * .03]); }
      x.strokeStyle = 'rgba(255,212,59,.35)'; x.lineWidth = 1; x.strokeRect(.5, .5, S - 1, S - 1); return true;
    }
    if (!k) { return true; }
    if (skin() && k !== 'X') { const src = LOW[k] ? '' : (ART[k] || {}).img; return SLSKIN.draw(x, k, S, imgOf(src)) || !src; } // 24.12.2026: Skins zeichnen selbst
    if (LOW[k]) {
      const [, c, d, z] = LOW[k], q = S / 100;
      card(x, p, w, r, mix(c, .93)); rrect(x, p + S * .045, p + S * .045, w - S * .09, w - S * .09, r * .7); x.lineWidth = Math.max(1, S * .014); x.strokeStyle = mix(c, .55); x.stroke();
      x.fillStyle = c; x.save(); x.scale(q, q); x.fill(new Path2D(d)); x.save(); x.translate(17, 19); x.scale(1.25, 1.25); x.fill(new Path2D(z)); x.restore(); x.translate(83, 81); x.rotate(Math.PI); x.scale(1.25, 1.25); x.fill(new Path2D(z)); x.restore();
      return true;
    }
    if (k === 'A' || k === 'B' || k === 'C') {
      const a = ART[k] || {}, im = imgOf(a.img), rim = { A: '#cf8a4c', B: '#b3bfce', C: '#f2be2c' }[k];
      card(x, p, w, r, '#fff');
      if (im) { x.save(); rrect(x, p + w * .055, p + w * .055, w * .89, w * .89, r * .6); x.clip(); const sc = Math.max(w * .92 / im.naturalWidth, w * .92 / im.naturalHeight), dw = im.naturalWidth * sc, dh = im.naturalHeight * sc; x.drawImage(im, S / 2 - dw / 2, S / 2 - dh / 2, dw, dh); x.restore(); }
      else { txt(x, k === 'A' ? '①' : k === 'B' ? '②' : '③', S * .45, 'system-ui', S / 2, S, '#fff'); if (a.img) return false; }
      rrect(x, p + S * .018, p + S * .018, w - S * .036, w - S * .036, r); x.lineWidth = S * .036; x.strokeStyle = rim; x.stroke(); return true;
    }
    if (k === 'W') {
      const im = imgOf((ART.W || {}).img), [t, bg, fg, rim] = LAB.W; card(x, p, w, r, '#ffe3ec');
      if (im) { x.save(); rrect(x, p, p, w, w, r); x.clip(); const sc = Math.max(w / im.naturalWidth, w / im.naturalHeight), dw = im.naturalWidth * sc, dh = im.naturalHeight * sc; x.drawImage(im, S / 2 - dw / 2, S / 2 - dh / 2, dw, dh); x.restore(); }
      band(x, p, w, r, t, bg, fg, S); rrect(x, p + S * .018, p + S * .018, w - S * .036, w - S * .036, r); x.lineWidth = S * .036; x.strokeStyle = rim; x.stroke();
      return !(ART.W || {}).img || !!im;
    }
    if (k === 'S') {
      const cx = S / 2, cy = S * .4, im = imgOf((ART.S || {}).img), [t, bg, fg, rim] = LAB.S; card(x, p, w, r, '#fff4c9');
      x.save(); rrect(x, p, p, w, w, r); x.clip(); x.fillStyle = '#ffe48a'; for (let i = 0; i < 12; i++) { const a0 = i / 12 * Math.PI * 2; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, w, a0, a0 + Math.PI / 12); x.closePath(); x.fill(); } x.restore();
      band(x, p, w, r, t, bg, fg, S);
      if (im) { x.save(); x.beginPath(); x.arc(cx, cy, w * .3, 0, Math.PI * 2); x.clip(); x.drawImage(im, cx - w * .3, cy - w * .3, w * .6, w * .6); x.restore(); } else { x.beginPath(); x.arc(cx, cy, w * .28, 0, Math.PI * 2); x.fillStyle = rim; x.fill(); }
      x.beginPath(); x.arc(cx, cy, w * .3, 0, Math.PI * 2); x.lineWidth = S * .035; x.strokeStyle = '#fff'; x.stroke();
      rrect(x, p + S * .018, p + S * .018, w - S * .036, w - S * .036, r); x.lineWidth = S * .036; x.strokeStyle = rim; x.stroke();
      return !(ART.S || {}).img || !!im;
    }
    return true;
  }
  function sprite(k, blur, S) {
    const key = k + (blur ? '~' : '') + S; if (SPR[key]) return SPR[key];
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
    if (blur) { const b = sprite(k, false, S); for (let i = -3; i <= 3; i++) { x.globalAlpha = .2; x.drawImage(b, 0, i * S * .045); } x.globalAlpha = 1; SPR[key] = cv; return cv; }
    if (drawSym(x, k, S)) SPR[key] = cv; return cv;
  }
  function warm() {
    if (!here() || document.hidden || busy) return;
    const cv = canvasOf(0), S = cv.width, ks = [...ALL, '']; if (S < 8) return;
    [1, 2, 3, 4].forEach(canvasOf);
    let i = 0; const step = () => { if (i >= ks.length * 2) return; const k = ks[i >> 1]; sprite(k, i & 1, S); i++; setTimeout(step, 0); }; step();
  }
  /* Walzen-Zustand: pos = Index des obersten sichtbaren Feldes (sinkt, wenn sich die Walze nach unten dreht) */
  const RL = [];
  const bezier = (x1, y1, x2, y2) => { const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by; return t => { let u = t; for (let i = 0; i < 8; i++) { const xx = ((ax * u + bx) * u + cx) * u - t, d = (3 * ax * u + 2 * bx) * u + cx; if (Math.abs(xx) < 1e-5 || !d) break; u = Math.min(1, Math.max(0, u - xx / d)); } return ((ay * u + by) * u + cy) * u; }; };
  const symAt = (R, i) => { if (!(i in R.seq)) R.seq[i] = rnd(R.c); return R.seq[i]; };
  let rafOn = false;
  function frame(now) {
    let any = false;
    for (const R of RL) {
      if (!R || !R.on) continue; any = true;
      const dt = Math.min(.05, (now - (R.last || now)) / 1000); R.last = now; const t = Math.max(0, now - R.t0), before = R.pos; // 23.12.2026: der Bildtakt kann kurz vor t0 liegen → negative Zeit ergab NaN und leere Walzen
      if (R.mode === 'run') {
        if (t < 260) R.v = R.vt * Math.pow(t / 260, 1.4); // gleichmäßig anlaufen, ohne Zurückziehen
        else R.v += (R.vt - R.v) * Math.min(1, dt * 4);
        R.pos -= R.v * dt; if (!R.ready && t > 300) { R.ready = true; R.res && R.res(); }
      } else if (R.mode === 'slide') {
        const k = Math.max(0, Math.min(1, (now - R.l0) / R.ms)); R.pos = R.p0 + (R.pe - R.p0) * R.e1(k); if (k >= 1) { R.pos = R.pe; R.mode = 'done'; }
      } else if (R.mode === 'land') {
        const k = Math.max(0, Math.min(1, (now - R.l0) / R.ms));
        if (k < .86) R.pos = R.p0 + (R.pe - .15 - R.p0) * R.e1(k / .86);
        else R.pos = R.pe - .15 + .15 * R.e2((k - .86) / .14);
        if (!R.hit && k >= .86) { R.hit = true; R.onHit(); }
        if (k >= 1) { R.pos = R.pe; R.mode = 'done'; }
      }
      const sp = Math.abs(R.pos - before) / (dt || .016);
      draw(R, sp > 4);
      if (R.mode === 'done') { R.on = false; R.done(); }
    }
    if (any) requestAnimationFrame(frame); else rafOn = false;
  }
  function draw(R, blur) {
    const cv = R.cv, x = R.x, H = cv.height / 3, S = Math.round(H), i0 = Math.floor(R.pos);
    x.clearRect(0, 0, cv.width, cv.height);
    const W = cv.width, gy = Math.round((H - W) / 2);
    for (let i = i0; i <= i0 + 3; i++) { const k = symAt(R, i), y = Math.round((i - R.pos) * H); if (k && k[0] === 'M') x.drawImage(sprite(k, blur, S), 0, y, W, H); else x.drawImage(sprite(k, blur, W), 0, y + gy, W, W); }
  }
  function canvasOf(c) {
    const col = colEl(c); let cv = col.querySelector('.sl3-cv');
    const W = Math.round(col.clientWidth * DPR), Hh = Math.round(cellH() * 3 * DPR);
    if (!cv) { col.insertAdjacentHTML('afterbegin', '<canvas class="sl3-cv"></canvas>'); cv = col.querySelector('.sl3-cv'); }
    if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; }
    return cv;
  }
  function prep(c, rate = 1) {
    const col = colEl(c), cv = canvasOf(c);
    const cur = [0, 1, 2].map(r => { const el = cell(c, r); if (!el) return rnd(c); const k = el.dataset.sym || ''; return k === 'M' ? (c >= 1 && c <= 3 && r - MOFF >= 0 && r - MOFF <= 2 ? `M:${c}:${r - MOFF}` : 'M') : k; }); // 3×3-Kacheln beim Losdrehen weiterzeichnen
    const R = RL[c] = { c, cv, x: cv.getContext('2d'), seq: {}, pos: 0, v: 0, vt: LOOPV * rate, mode: 'run', t0: performance.now(), last: 0, on: true, ready: false };
    cur.forEach((k, i) => { R.seq[i] = k; }); R.seq[3] = rnd(c);
    R.wait = new Promise(res => { R.res = res; });
    draw(R, false); col.classList.add('spin', 'cv'); col.classList.remove('tease');
    if (!rafOn) { rafOn = true; requestAnimationFrame(frame); }
  }
  function slow(c, rate) { const R = RL[c]; if (R && R.on) R.vt = LOOPV * rate; }
  /* 27.12.2026: 3×3-Symbol – was in der Walze steht, wird einmal festgelegt (Zeichenfläche und Felder zeigen dasselbe) */
  const mIn = (c, r) => c >= 1 && c <= 3 && r - MOFF >= 0 && r - MOFF <= 2, fixM = (c, final) => final.map((k, r) => (k === 'M' && !mIn(c, r) ? rndN(c) : k)), tiles = (c, ks) => ks.map((k, r) => (k === 'M' ? megaCell(c, r) : cellHTML(k))).join('');
  async function land(c, final, ms, _more, ease = 'cubic-bezier(.4,.8,.45,1)') {
    const R = RL[c];
    final = fixM(c, final); const big = final.includes('M'); if (!R || !R.on) { setCol(c, tiles(c, final)); return; }
    await R.wait;
    const e = (ease.match(/[\d.]+/g) || [.4, .8, .45, 1]).map(Number), slope = e[1] / e[0] || 2;
    const T = Math.max(big ? 6 : 4, Math.round(R.v * ms * .86 / 1000 / slope));
    const pe = Math.round(R.pos - T);
    final.forEach((k, r) => { R.seq[pe + r] = k === 'M' ? `M:${c}:${r - MOFF}` : k; });
    if (big) for (let m = 0; m < 3; m++) { const i = pe + MOFF + m; if ((i < pe || i > pe + 2) && i < Math.floor(R.pos)) R.seq[i] = `M:${c}:${m}`; } // auch der Teil über/unter dem Fenster gehört zum großen Bild
    Object.assign(R, { mode: 'land', p0: R.pos, pe, ms, l0: performance.now(), e1: bezier(...e), e2: bezier(.35, 0, .45, 1), hit: false, onHit: () => { thud(c); SFX.play('tap'); if (navigator.vibrate) navigator.vibrate(8); } });
    await new Promise(res => { R.done = res; });
    setCol(c, tiles(c, final));
    requestAnimationFrame(() => colEl(c).classList.remove('spin', 'tease', 'cv'));
  }
  /* 27.12.2026: Walze um d Felder verschieben, bis das 3×3-Symbol genau in der Mitte liegt (vorher drehte sie leer durch und der Rahmen stand allein) */
  async function slide(c, d, ms) {
    prep(c); const R = RL[c]; for (let m = 0; m < 3; m++) R.seq[d + m] = `M:${c}:${m}`;
    Object.assign(R, { mode: 'slide', v: 0, p0: 0, pe: d, ms, l0: performance.now(), e1: bezier(.35, 0, .2, 1) });
    await new Promise(res => { R.done = res; });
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
    const el = $('#slWin'); if (!el) return; el.className = cls + ' count'; let lt = 0; const cu = curOk(), t0 = performance.now(), d = Math.min(1600, 400 + n / bet * 60);
    const step = t => { const k = Math.min(1, (t - t0) / d), v = Math.round(n * (1 - Math.pow(1 - k, 3))); el.textContent = '+' + fmtN(v, cu); if (t - lt > 75 && k < 1) { lt = t; SFX.play('tick', .35); } if (k < 1) requestAnimationFrame(step); else { el.classList.remove('count'); el.classList.add('done'); } };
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
  const buyP = k => { const f = CFG.buy[k] * (1 - (B.cBuy ? B.cBuy() : 0) / 100), v = f * bet; return curOk() === 'b' ? Math.round(v) : Math.ceil(v / 1000 - 1e-9) * 1000; }; // Casino-Tree: Bonus-Kauf günstiger
  const fx = () => $('#slFx');
  const boom = (pal = 'gold', n = 120) => { const m = $('#slMach').getBoundingClientRect(); FX.burst(m.left + m.width / 2, m.top + m.height / 2, { n, pal, speed: 14 }); };

  /* normaler Dreh (auch für Scatter-Freispiele): Walze 1 → Mitte → Walze 5, bei 2 Scatter Spannung */
  /* 15.12.2026: alle Walzen drehen gleich – auch Walze 1 –, beim normalen Dreh insgesamt ca. 5 s (total), in Freispielen kürzer */
  async function stopNormal(g, total = 1500) {
    const R0 = RL[0], t0 = R0 && R0.on ? R0.t0 : performance.now(), long = total >= 3000, stag = long ? 260 : 60, dur = long ? 700 : 420;
    await wait(Math.max(0, total - stag * 3 - dur - 600 - (performance.now() - t0)));
    await Promise.all([0, 1, 2, 3].map((c, i) => wait(i * stag).then(() => land(c, g[c], dur))));
    if (g.slice(0, 4).filter(col => col.includes('S')).length >= 2) { // mit legendärem/mythischem Look liegen Scatter auch auf Walze 2 und 4
      colEl(4).classList.add('tease'); $('#slMach').classList.add('tease'); SFX.play('reveal2');
      slow(4, .55); await wait(500); await land(4, g[4], 2600, 0, 'cubic-bezier(.3,.6,.25,1)'); $('#slMach').classList.remove('tease');
    } else await land(4, g[4], 380);
  }

  /* ein Dreh auf ein vorgegebenes Ergebnis (für Freispiele) */
  async function spinTo(o, mega) {
    clearWins(); fx().innerHTML = '';
    [0, 1, 2, 3, 4].forEach(c => prep(c)); SFX.play('whoosh'); await wait(120);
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
  const FSN = { ring4: ['4× Ring', '#ffd43b', '4× RING'], mega4: ['4× 3×3', '#7b5cff', '4× 3×3'], book: ['Book', '#21d4fd', 'BOOK'], turbo: ['TURBO', '#ff2bd6', 'TURBO'], ppack: ['PROMO-PACKS', '#ff5fa2', 'PROMO'] };
  async function wheel(items, pickKey, title) {
    const tot = items.reduce((a, x) => a + x[1], 0); let acc = 0, target = 0;
    const segs = items.map(([k, w]) => { const a0 = acc / tot * 360; acc += w; const a1 = acc / tot * 360; if (k === pickKey) target = a0 + (a1 - a0) * (.2 + Math.random() * .6); return [k, a0, a1]; });
    const col = k => (FSN[k] || TZ[k] || [k, '#444'])[1], lab = k => (FSN[k] || TZ[k] || [k])[0];
    fx().insertAdjacentHTML('beforeend', `<div class="sl3-wov" id="slWov"><h4>${title}</h4><div class="sl3-wh"><div class="sl3-whd" id="slWhd" style="background:conic-gradient(${segs.map(([k, a0, a1]) => `${col(k)} ${a0}deg ${a1}deg`).join(',')})">${segs.map(([k, a0, a1]) => a1 - a0 > 12 ? `<span style="--a:${(a0 + a1) / 2}deg">${(FSN[k] || TZ[k] || [])[2] || lab(k)}</span>` : '').join('')}</div><i class="sl3-whp"></i></div></div>`);
    await wait(500); SFX.play('whoosh');
    const d = $('#slWhd'); d.style.transition = 'transform 4.2s cubic-bezier(.12,.75,.12,1)'; d.style.transform = `rotate(${360 * 6 - target}deg)`;
    let tk = 0; const iv = setInterval(() => { if (++tk < 36) SFX.play('tick', Math.max(.1, 1 - tk / 36)); }, 115);
    await wait(4300); clearInterval(iv); SFX.play('god'); boom('rainbow', 140);
    $('#slWov').querySelector('h4').innerHTML = `<b>${lab(pickKey)}</b>`; await wait(1400); $('#slWov').remove();
  }
  const TZ = { none: ['Nichts', '#2b2444', 'NICHTS'], promo: ['Promo', '#ff7eb3', 'PROMO'], crown: ['Krone', '#ffd43b', 'KRONE'] };
  async function freeSpins(fs) {
    const cab = $('#slCab'); cab.classList.add('fs');
    info('<b>FREISPIELE!</b><span>Dreh am Rad</span>', 'hot'); await hype('FREISPIELE!', '3 Scatter · Dreh am Rad', 'gold', 1700);
    await wheel(CFG.wheel, fs.type, 'FREISPIEL-RAD');
    if (fs.type === 'ring4') for (let i = 0; i < 4; i++) { info(`<b>RING-FREISPIEL ${i + 1}/4</b>`, 'hot'); await pop(`FREISPIEL ${i + 1}/4`, 'gold'); const o = fs.seq[i]; await spinTo(o); await ring(o.ring); }
    else if (fs.type === 'mega4') for (let i = 0; i < 4; i++) { info(`<b>3×3-SPIN ${i + 1}/4</b>`, 'hot'); await pop(`3×3-SPIN ${i + 1}/4`, 'rainbow'); const o = fs.seq[i]; await spinTo(o, true); await megaShow(o.mega); if (o.sg2) { await sg2(o.sg2); cab.classList.remove('sg2'); cab.classList.add('fs'); } }
    else if (fs.type === 'book') await bookPlay(fs.book);
    else if (fs.type === 'ppack') await ppWin(fs);
    else await turbo(fs);
    cab.classList.remove('fs');
  }
  async function bookPlay(bk) {
    let syms = [...bk.syms], sum = 0;
    const show = () => `<span class="sl3-bsym">${syms.map(sym).join('')}</span>`;
    await hype('BOOK', 'Freispiele mit Aufklapp-Symbol', 'gold', 1300);
    await pickRoll(bk.syms[0], 'DEIN BOOK-SYMBOL');
    info(`<b>BOOK-FREISPIELE</b>${show()}<span>Ab 2 Walzen klappt das Symbol auf und zahlt auf allen Linien</span>`, 'hot'); await wait(700);
    for (let i = 0; i < bk.spins.length; i++) {
      const s = bk.spins[i], left = bk.spins.length - i;
      info(`<b>FREISPIEL ${i + 1}</b>${show()}<span>noch ${left - 1} · Gewinn ${fmtN(sum)}</span>`, 'hot');
      await spinTo(s);
      for (const e of s.exp) { // Walzen aufklappen
        for (const c of e.cols) { setCol(c, [e.sym, e.sym, e.sym].map(cellHTML).join('')); [0, 1, 2].map(r => cell(c, r)).forEach(x => x.classList.add('win', 'pop')); SFX.play('reveal2'); cellFx(cell(c, 1), 'gold', 60); shake(.6); thud(c); await wait(300); }
        sum += e.win; winCount(sum, 'plus'); info(`<b>+${fmtN(e.win)}</b>${show()}<span>${e.cols.length} Walzen</span>`, 'hot'); await wait(1300);
      }
      sum += s.base.win;
      if (s.add) { info(`<b>+${s.add} FREISPIEL${s.add > 1 ? 'E' : ''}</b>${s.newSym ? '<span>2. Symbol dazu!</span>' : ''}`, 'hot'); await pop(`+${s.add} FREISPIEL${s.add > 1 ? 'E' : ''}`, 'gold'); }
      if (s.newSym) { await pickRoll(s.newSym, '2. BOOK-SYMBOL'); syms.push(s.newSym); info(`<b>NEUES SYMBOL</b>${show()}`, 'hot'); await wait(900); }
      if (s.win) winCount(sum, 'plus');
      await wait(400);
    }
  }
  /* 15.12.2026: Promo-Packs gewonnen (1 je 1.000 Einsatz) – liegen danach links auf der Startseite beim Promo-Pack */
  async function ppWin(fs) {
    const n = fs.packs || 0;
    fx().insertAdjacentHTML('beforeend', `<div class="sl3-wov"><h4>${n} PROMO-PACK${n === 1 ? '' : 'S'}!</h4><div class="sl3-tcard pp-win">${G.packHTML('promo', { cover: (G.pack && G.pack.promo) || null, name: 'PROMO PACK', sub: '1 Karte' })}</div></div>`);
    SFX.play('god'); boom('rainbow', 200); FX.rain && FX.rain('rainbow', 140); await wait(3000);
    const el = fx().querySelector('.sl3-wov'); if (el) el.remove();
    info(`<b>+${n} Promo-Pack${n === 1 ? '' : 's'}</b><span>Öffnen auf der Startseite: links beim Promo-Pack</span>`, 'hot');
    if (B.promoLoad) B.promoLoad();
  }
  async function turbo(fs) {
    info('<b>TURBO-RAD!</b><span>Promo, Krone – oder nichts</span>', 'hot'); await hype('TURBO-RAD!', 'Promo, Krone – oder nichts', 'rainbow', 1500);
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
    /* 15.12.2026: das Bild liegt als 9 Kacheln in den Feldern (immer richtig angeordnet) – hier nur noch der Rahmen */
    fx().insertAdjacentHTML('beforeend', `<div class="sl3-mega tiles in${m.pos === 'part' ? ' part' : ''}" id="slMega" style="transform:translateY(${(m.off || 0) * h}px)"><s></s></div>`);
    const el = $('#slMega');
    if (m.pos === 'center') { SFX.play('god'); boom('rainbow', 160); $('#slMach').classList.add('bump'); await wait(1800); }
    else if (m.pos === 'off') {
      SFX.play('reveal3'); info('<b>Fast …</b>', 'hot'); await wait(1600);
      const d = MOFF; el.style.transition = 'transform .75s cubic-bezier(.35,0,.2,1)'; el.style.transform = 'translateY(0)'; SFX.play('whoosh'); // Rahmen und Walzen rutschen gemeinsam eine Reihe
      await Promise.all([1, 2, 3].map(c => slide(c, d, 750))); MOFF = 0; [1, 2, 3].forEach(c => { setCol(c, tiles(c, ['M', 'M', 'M'])); requestAnimationFrame(() => colEl(c).classList.remove('spin', 'tease', 'cv')); }); thud(2);
      SFX.play('god'); boom('rainbow', 160); $('#slMach').classList.add('bump'); await wait(1200);
    }
    else { info('Knapp daneben!'); await wait(1200); el.style.transition = 'opacity .5s'; el.style.opacity = '0'; await wait(500); el.remove(); }
  }

  /* ---------- Spezialspiel 2 ---------- */
  async function sg2(s) {
    const cab = $('#slCab'); cab.classList.add('sg2'); SFX.play('whoosh'); boom('rainbow', 200); FX.rain && FX.rain('rainbow', 120);
    info('<b>SPEZIALSPIEL</b><span>Wilds kleben · ✕ streicht Symbole</span>', 'hot'); await hype('SPEZIALSPIEL', 'Wilds kleben · ✕ streicht Symbole', 'rainbow', 1600);
    const mg = $('#slMega'); if (mg) mg.remove();
    const g = [0, 1, 2, 3, 4].map(() => ['', '', '']);
    [0, 1, 2, 3, 4].forEach(c => setCol(c, g[c].map(() => cellHTML('')).join('')));
    const dots = n => `<span class="sl3-dots">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
    let left3 = 3; const showDots = n => { left3 = n; info(`<b>SPEZIALSPIEL</b>${dots(n)}`, 'hot'); }; // 24.12.2026: Punkte ändern sich erst, wenn die Felder stehen
    for (const rd of s.rounds) {
      showDots(left3);
      for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) if (g[c][r] !== 'W') cellSpin(cell(c, r), c, 520);
      SFX.play('whoosh'); await wait(1100);
      const hit = new Set(rd.hits.map(([c, r]) => c * 3 + r));
      for (let c = 0; c < 5; c++) { let any = 0; for (let r = 0; r < 3; r++) if (g[c][r] !== 'W' && !hit.has(c * 3 + r)) { cellStop(cell(c, r), ''); any = 1; } if (any) { SFX.play('tap', .5); await wait(110); } }
      for (const [c, r, k, gone] of rd.hits) {
        const el = cell(c, r); await wait(350); cellStop(el, k); el.classList.add('pop');
        if (left3 !== 3) showDots(3);
        if (k === 'W') { g[c][r] = 'W'; SFX.play('reveal2'); cellFx(el, 'rainbow', 50); shake(.5); }
        else { SFX.play('impact'); cellFx(el, 'white', 50); shake(.7); const pi = $(`#slPay [data-k="${gone}"]`); if (pi) { pi.classList.add('gone'); cellFx(pi, 'white', 30); } }
        await wait(260);
      }
      if (!rd.hits.length) showDots(rd.spins);
      await wait(rd.hits.length ? 450 : 500);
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
    info(`<b>GOLDENER RING</b><span>${X === 'S' ? 'Scatter im Ring!' : `${esc(name(X))} im Ring!`}</span>`, 'hot'); await hype('GOLDENER RING', X === 'S' ? 'Scatter im Ring!' : `${esc(name(X))} im Ring!`, 'gold', 1600);
    fx().querySelectorAll('.sl3-ring').forEach(x => x.remove());
    for (let c = 1; c <= 3; c++) for (let r = 0; r < 3; r++) fx().insertAdjacentHTML('beforeend', `<i class="sl3-ring grow" style="left:${(c + .5) * 20}%;top:${(r + .5) * 33.333}%;animation-delay:${((c - 1) * 3 + r) * 60}ms"></i>`);
    SFX.play('whoosh'); await wait(900);
    info(`<b>GRATIS-DREH</b><span>So viele ${X === 'S' ? 'Scatter' : esc(name(X))} wie möglich in die Ringe!</span>`, 'hot');
    for (let c = 1; c <= 3; c++) for (let r = 0; r < 3; r++) cellSpin(cell(c, r), c, 480);
    SFX.play('whoosh'); await wait(1400);
    let n = 0;
    for (let c = 1; c <= 3; c++) for (let r = 0; r < 3; r++) {
      const k = rg.cells[c - 1][r], el = cell(c, r); cellStop(el, k);
      if (k === X) { n++; el.classList.add('win'); SFX.play('reveal2'); cellFx(el, 'gold', 45); info(`<b>${n}</b><span>${X === 'S' ? 'Scatter' : 'Treffer'}</span>`, 'hot'); } else SFX.play('tap');
      await wait(k === X ? 520 : 340);
    }
    await wait(700);
    fx().querySelectorAll('.sl3-ring').forEach(x => x.remove());
    if (rg.rings && rg.rings.length) { // 15.12.2026: Scatter im Ring → 4 Ring-Drehs extra, alle Gewinne × Anzahl Scatter
      info(`<b>4 RING-DREHS</b><span>alle Gewinne ×${rg.mult}</span>`, 'hot'); SFX.play('god'); boom('gold', 120); await hype('4 RING-DREHS', `Multiplikator ×${rg.mult}`, 'gold', 1500);
      let sum = 0;
      for (let i = 0; i < rg.rings.length; i++) {
        const o = rg.rings[i]; info(`<b>RING-DREH ${i + 1}/4 · ×${rg.mult}</b><span>Gewinn bisher ${fmtN(sum)}</span>`, 'hot');
        await pop(`RING ${i + 1}/4 · ×${rg.mult}`, 'gold'); await spinTo(o); await ring(o.ring); sum += o.win; if (sum) winCount(sum, 'plus');
      }
      return sum;
    }
    if (!rg.spins.length) { info('Leider kein Treffer'); await wait(1200); return 0; }
    info(X === 'S' ? `<b>${rg.spins.length} FREISPIELE ×${rg.mult}</b>` : `<b>${rg.spins.length} FREISPIEL${rg.spins.length > 1 ? 'E' : ''}</b><span>Mitte voller ${esc(name(X))}</span>`, 'hot'); SFX.play('god'); boom('gold', 120); await wait(1500);
    $('#slCab').classList.add('fs');
    let sum = 0;
    for (let i = 0; i < rg.spins.length; i++) {
      const s = rg.spins[i]; clearWins();
      info(`<b>FREISPIEL ${i + 1}/${rg.spins.length}</b><span>Gewinn bisher ${fmtN(sum)}</span>`, 'hot');
      if (X === 'S') { [0, 1, 2, 3, 4].forEach(c => prep(c)); SFX.play('whoosh'); await stopNormal(s.grid); }
      else { [1, 2, 3].forEach(c => setCol(c, [X, X, X].map(cellHTML).join(''))); [0, 4].forEach(c => prep(c)); SFX.play('whoosh'); await land(0, s.grid[0], 700); await land(4, s.grid[4], 760); }
      grid = s.grid; sum += s.win; showWins(s); if (s.win) { winCount(sum, 'plus'); SFX.play(s.win >= bet * 10 ? 'reveal3' : 'reveal2'); }
      await wait(s.win ? 1000 : 300);
    }
    $('#slCab').classList.remove('fs');
    return sum;
  }

  /* Dreh abgebrochen (Seite verlassen): gewonnen ist gewonnen, der Automat steht danach wieder bereit */
  function leave(r) {
    RL.forEach(R => { if (R) R.on = false; }); clearInterval(cyc); auto = 0; busy = false; skLate = false; document.documentElement.classList.remove('cs-bz');
    grid = ((r.sg2 && r.sg2.final && r.sg2.final.grid) || r.grid).map((c, i) => c.map(k => (!k || k === 'M' ? rndN(i) : k))); paint(); if (r.win) G.toast(`Slot: +${fmtN(r.win)} ${CN[curOk()]}`); LOCK = ''; curUI();
  }
  const loadSup = async () => { if (!loadSup.c) { loadSup.c = 1; const q = ((document.querySelector('link[data-look]') || {}).href || '').replace(/^[^?]*/, ''), l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `css/super.css${q}`; document.head.appendChild(l); } if (B.needSk) { await B.needSk('metall'); if (skin()) await B.needSk(skin()); } else await B.lazy(['skins', 'skins2', 'skins3']); return B.lazy(['super']); };
  async function spin(buy, fromAuto) {
    if (busy || !CFG) return;
    if (!fromAuto && auto) { auto = 0; autoUI(); }
    if (!curPay(buy ? buyP(buy) : bet)) { G.toast(curOk() === 'b' ? 'Nicht genug Freakcoins' : 'Nicht genug ' + ({ s: 'Silber', g: 'Gold', d: 'Diamant' })[curOk()]); return; }
    LOCK = curOk(); busy = true; document.documentElement.classList.add('cs-bz'); $('#slGo').disabled = true; $('#slGo').classList.add('spinning'); clearWins(); info(''); winTxt('…');
    fx().innerHTML = ''; $('#slCab').classList.remove('mega', 'sg2', 'fs'); root.querySelectorAll('#slPay .gone').forEach(x => x.classList.remove('gone'));
    [0, 1, 2, 3, 4].forEach(c => prep(c)); SFX.play('whoosh');
    if (buy) info(`<b>BONUS GEKAUFT</b><span>${BUYS.find(x => x[0] === buy)[1]}</span>`, 'hot');
    let r; try { r = await API.post(buy ? '/api/casino/slot/buy' : '/api/casino/slot/spin', { bet: curOk() === 'b' ? bet : bet / 1000, ...(curOk() !== 'b' ? { cur: curOk() } : {}), ...(buy ? { kind: buy } : {}) }); } catch (e) { r = { error: e.message }; }
    if (r.error) { G.toast(r.error); auto = 0; autoUI(); await Promise.all([0, 1, 2, 3, 4].map(c => land(c, grid[c], 300, 3))); busy = false; document.documentElement.classList.remove('cs-bz'); $('#slGo').disabled = false; $('#slGo').classList.remove('spinning'); winTxt('–'); LOCK = ''; curUI(); return; }
    const supP = r.sup ? loadSup() : null; // Super-Freispiele: Dateien laden, während die Walzen noch drehen
    let gone = false; try { const g = r.grid;
    if (r.ring) { fx().insertAdjacentHTML('beforeend', '<i class="sl3-ring fall" style="left:50%;top:50%"></i>'); SFX.play('whoosh'); await wait(700); SFX.play('impact'); if (navigator.vibrate) navigator.vibrate(40); }
    if (r.mega && r.kind === 'mega') { // 3×3-Spin: Walze 1 → Walze 5 → die mittleren drei
      $('#slCab').classList.add('mega', 'ev'); info('<b>SPEZIAL-SPIN!</b>', 'hot'); hype('SPEZIAL-SPIN!', '3×3-Symbol kommt …', 'rainbow', 1200);
      MOFF = r.mega.off || 0; [1, 2, 3].forEach(c => slow(c, .6)); await land(0, g[0], 1000); await wait(300); await land(4, g[4], 1000);
      [1, 2, 3].forEach(c => { colEl(c).classList.add('tease'); slow(c, .35); }); $('#slMach').classList.add('tease'); SFX.play('riser'); await wait(1600);
      await Promise.all([1, 2, 3].map(c => land(c, g[c], 3600, 0, 'cubic-bezier(.3,.6,.25,1)'))); $('#slMach').classList.remove('tease');
    } else { MOFF = (r.mega && r.mega.off) || 0; await stopNormal(g, 5000); }
    grid = g;
    if (r.base && r.base.win) { showWins(r.base); winCount(r.base.win, 'plus'); SFX.play('reveal2'); if (r.ring || r.sg2) await wait(1300); }
    if (r.sup) { info('<b>SUPER-FREISPIELE!</b>', 'hot'); $('#slCab').classList.add('sup'); colEl(0) && root.querySelectorAll('.sl3-cell').forEach(x => x.dataset.sym === 'S' && x.classList.add('win')); SFX.play('riser'); if (B.syncBal && !buy) shake(1); await wait(900); await supP; if (window.SUPERFS) await SUPERFS.play(r.sup, { bet: bet * (r.pay || 1), fmtN, gone: GONE, img: k => imgOf((ART[k] || {}).img) }); }
    if (r.mega) await megaShow(r.mega);
    if (r.sg2) await sg2(r.sg2);
    if (r.ring) await ring(r.ring);
    if (r.fs) await freeSpins(r.fs);
    await wait(0); } catch (e) { gone = true; if (e.message !== GONE && here()) console.error(e); }
    if (r.col) { G.S.col = r.col; G.renderAlbum && !$('#v-album').hidden && G.renderAlbum(); }
    if (B.syncBal) B.syncBal(r); B.setCoins(r.coins); if (B.onChip) B.onChip(r.chip);
    if (gone) { leave(r); return; }
    const total = r.win, x = total / bet;
    if (total) {
      const tier = TIERS.filter(([m]) => x >= m).pop();
      if (tier) try { await bigWin(total); await wait(0); } catch { leave(r); return; }
      winCount(total, x >= 15 ? 'big' : x >= 1 ? 'plus' : '');
      info(tier ? `<b>${tier[1]}!</b><span>${(Math.round(x * 10) / 10).toLocaleString('de-DE')}× Einsatz</span>` : x >= 1 ? `<b>${(Math.round(x * 10) / 10).toLocaleString('de-DE')}× Einsatz</b>` : 'Ein Teil zurück', tier ? 'hot' : '');
    } else { winTxt('–'); if (!r.ring && !r.sg2 && !(r.fs && r.fs.card)) info(r.flip === -1 ? 'Alles oder Nichts: diesmal nichts' : r.back ? `Niete, aber ${fmtN(r.back)} zurück` : r.fs ? 'Freispiele vorbei' : ''); }
    if (total && (r.dice || r.flip > 0)) G.toast(r.dice ? `Würfel: Gewinn ×${r.dice}` : `Alles oder Nichts: Gewinn ×${r.flip}!`); if (r.free) G.toast('Gratis-Dreh');
    $('#slCab').classList.remove('mega', 'sg2', 'fs', 'ev', 'sup');
    busy = false; document.documentElement.classList.remove('cs-bz'); $('#slGo').disabled = false; $('#slGo').classList.remove('spinning'); LOCK = ''; curUI(); if (skLate) { skLate = false; reSkin(); } else if (fit.late) { fit(); warm(); }
    autoNext();
  }
  window.SLOT = { cur: curUI, reSkin, render, stop: () => { clearInterval(cyc); untip(); auto = 0; }, busy: () => busy };
})();
