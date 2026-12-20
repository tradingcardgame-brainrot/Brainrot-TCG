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
  const curOk = () => (CFG && CFG.curs && CFG.curs.includes(CUR) ? CUR : 'b');
  const fmtN = v => { const c = curOk(); if (c === 'b') return fmtN0(v); const x = v / 1000; return x.toLocaleString('de-DE', { maximumFractionDigits: x < 10 ? 3 : x < 1000 ? 2 : 0 }); };
  const ico = () => (CFG && CFG.curs && B.mcoin ? B.mcoin(curOk(), 'sm') : '');
  const curPay = n => { const c = curOk(); if (c === 'b') return B.canPay(n); const w = B.w2 ? B.w2() : {}; return G.S.admin || (w[c] || 0) >= n / 1000; };
  /* 16.12.2026: Der Automat lebt in einem eigenen, bleibenden Kasten (root). Wechselt man während eines Drehs den Tab
     (Home, Glücksrad …), läuft der Dreh im Hintergrund zu Ende; beim Zurückkommen wird derselbe Kasten wieder eingehängt –
     man ist genau da, wo man war. Vorher wurde alles neu gebaut, und der laufende Dreh fand seine Knöpfe nicht mehr → hing. */
  const $ = s => (root && root.querySelector(s)) || B.$(s);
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
  const rndN = c => { let k; do { k = rnd(c); } while (k === 'S' || k === 'W'); return k; };
  const rnd = c => { const ks = ALL.filter(k => k !== 'S' || c % 2 === 0); return ks[Math.floor(Math.random() * ks.length)]; };
  const cellHTML = k => `<div class="sl3-cell" data-sym="${k}">${sym(k)}</div>`;
  /* Teilstück des großen 3×3-Symbols (beim Landen sieht man es hereinrollen) */
  let MOFF = 0;
  function megaCell(c, r) {
    const my = r - MOFF, mi = (ART.M || {}).img;
    if (c < 1 || c > 3 || my < 0 || my > 2) return cellHTML(rndN(c)); // 15.12.2026: über/unter dem verrutschten 3×3 stehen normale Symbole
    const pos = `background-position:${(c - 1) * 50}% ${my * 50}%`;
    return `<div class="sl3-cell mp" data-sym="M"><span class="sy sy-mp${mi ? '' : ' np'}" style="${mi ? `background-image:url('${esc(mi)}');` : ''}${pos}">${!mi && c === 2 && my === 1 ? '<b>3×3</b>' : ''}</span></div>`;
  }

  async function load() { if (!CFG) CFG = await API.get('/api/casino/slot'); }
  function render(el) {
    if (root && root.querySelector('.sl3')) { if (root.parentNode !== el) { el.innerHTML = ''; el.appendChild(root); } return; } // schon gebaut → nur wieder einhängen
    if (!root) { root = document.createElement('div'); root.className = 'sl3-box'; }
    el.innerHTML = ''; el.appendChild(root); root.innerHTML = '<p class="empty-note">Lädt …</p>';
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
        <div class="sl3-meter"><div><small>GEWINN</small><b id="slWin">–</b></div><div><small>EINSATZ</small><b id="slBet">${ico()}${fmtN(bet)}</b></div></div>
        ${CFG.curs ? `<div class="sl3-cur">${CFG.curs.map(c => `<button type="button" class="${c === curOk() ? 'on' : ''}" data-slc="${c}">${B.mcoin(c, 'sm')}</button>`).join('')}</div>` : ''}
        <div class="sl3-ctl"><button class="sl3-b" type="button" data-bet="-1" aria-label="Einsatz runter">−</button>
          <button class="sl3-go" type="button" id="slGo" aria-label="Drehen"><span class="sl3-gr"></span><span class="sl3-gc"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.34-5.66" /><path d="M20 4v5h-5" /></svg><b>SPIN</b></span><span class="sl3-gs"></span></button>
          <button class="sl3-b" type="button" data-bet="1" aria-label="Einsatz hoch">+</button></div>
        <div class="sl3-auto" id="slAuto">${autoHTML()}</div>
        ${CFG.buy ? '<button class="sl3-buy" type="button" id="slBuy"><b>BONUS KAUFEN</b><small>Freispiele · Goldener Ring · Spezialspiel</small></button>' : ''}
      </div>
      <p class="cs-note">10 Linien · ab 3 gleichen von links · Wild ersetzt alles außer Scatter · Scatter nur auf Walze 1, 3, 5 (3 = Freispiel-Rad: 4× Ring, 4× 3×3, Book-Freispiele oder Turbo-Rad mit Karten) · Ereignisse: goldener Ring, 3×3-Spin mit Spezialspiel · Symbol gedrückt halten für die Gewinne.</p></div>`;
    setTimeout(warm, 80);
  }
  /* 19.12.2026 (Test Admin): Autospin – 10 / 25 / 50 / 100 Drehungen oder endlos, Stopp jederzeit; hört auf bei zu wenig Coins oder Fehler */
  let auto = 0;
  const autoHTML = () => auto ? `<button type="button" class="sl3-au stop" data-auto="0">■ STOPP · ${auto === Infinity ? '∞' : auto} übrig</button>`
    : `<span>AUTO</span>${[10, 25, 50, 100].map(n => `<button type="button" class="sl3-au" data-auto="${n}">${n}</button>`).join('')}<button type="button" class="sl3-au" data-auto="inf">∞</button>`;
  const autoUI = () => { const el = $('#slAuto'); if (el) el.innerHTML = autoHTML(); };
  function autoNext() {
    if (!auto) return;
    if (!root || !root.isConnected || document.hidden || !curPay(bet)) { auto = 0; autoUI(); return; }
    setTimeout(() => { if (auto && !busy && root && root.isConnected) { if (auto !== Infinity) auto--; autoUI(); spin(null, true); } }, 450);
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
    if (b && !busy) { const L = CFG.bets, i = Math.max(0, Math.min(L.length - 1, L.indexOf(bet) + +b.dataset.bet)); bet = L[i]; SFX.play('tap'); $('#slBet').innerHTML = ico() + fmtN(bet); return; }
    const cb = e.target.closest('#csView [data-slc]');
    if (cb && !busy) { CUR = cb.dataset.slc; try { localStorage.setItem('slCur', CUR); } catch { /* egal */ } SFX.play('tap'); root.querySelectorAll('[data-slc]').forEach(x => x.classList.toggle('on', x === cb)); $('#slBet').innerHTML = ico() + fmtN(bet); return; }
    const au = e.target.closest('#csView [data-auto]');
    if (au) { SFX.play('tap'); const v = au.dataset.auto; auto = v === '0' ? 0 : v === 'inf' ? Infinity : +v; autoUI(); if (auto && !busy) { if (auto !== Infinity) auto--; autoUI(); spin(null, true); } return; }
    if (e.target.closest('#slGo')) { press(); spin(); return; }
    if (e.target.closest('#slBuy') && !busy) { SFX.play('tap'); buySheet(); }
  });

  /* ---------- Effekte für besondere Ereignisse + großer Gewinn in der Mitte ---------- */
  function shake(n = 1) { const m = $('#slMach'); if (m) m.animate([{ transform: 'none' }, { transform: `translate(${-4 * n}px,${2 * n}px) rotate(-.6deg)` }, { transform: `translate(${5 * n}px,${-3 * n}px) rotate(.6deg)` }, { transform: `translate(${-3 * n}px,${2 * n}px)` }, { transform: 'none' }], { duration: 420 }); }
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
  const TIERS = [[15, 'BIG WIN', 'gold'], [30, 'MEGA WIN', 'gold'], [60, 'ULTRA MEGA WIN', 'rainbow'], [120, 'EPIC WIN', 'rainbow'], [300, 'LEGENDÄR', 'rainbow'], [1000, 'BRAINROT GOTT', 'rainbow']];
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
        <div class="sl3-bl">${BUYS.map(([k, t, d, avg]) => { const pr = CFG.buy[k] * bet; return `<button type="button" class="sl3-bo${arm === k ? ' arm' : ''}" data-buy="${k}"${curPay(pr) ? '' : ' disabled'}>
          <span class="sl3-bi bi-${k}"></span><span class="sl3-bt"><b>${t}</b><small>${d}</small><small class="muted">Ø Gewinn ca. ${avg}× Einsatz</small></span>
          <span class="sl3-bp"><b>${arm === k ? 'Sicher?' : fmtN(pr)}</b><small>${arm === k ? 'nochmal tippen' : CFG.buy[k] + '× Einsatz'}</small></span></button>`; }).join('')}</div>`;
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
  const imgOf = src => { if (!src) return null; let im = IMG[src]; if (!im) { im = IMG[src] = new Image(); im.onload = () => { for (const k in SPR) delete SPR[k]; setTimeout(warm, 50); }; im.src = src; } return im.complete && im.naturalWidth ? im : null; };
  if (document.fonts && document.fonts.load) Promise.all(["400 40px 'Lilita One'", "400 40px 'Bungee'"].map(f => document.fonts.load(f).catch(() => {}))).then(() => { for (const k in SPR) delete SPR[k]; setTimeout(warm, 50); });
  const mix = (hex, w) => { const n = parseInt(hex.slice(1), 16), f = x => Math.round(x + (255 - x) * w); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  function rrect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function txt(x, t, size, font, y, S, fill, stroke) { x.font = `400 ${size}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (stroke) { x.lineWidth = stroke[1]; x.strokeStyle = stroke[0]; x.lineJoin = 'round'; x.strokeText(t, S / 2, y); } x.fillStyle = fill; x.fillText(t, S / 2, y); }
  function drawSym(x, k, S) {
    const p = S * .03, w = S - 2 * p, r = w * .07;
    if (k[0] === 'M') { // Teil des 3×3-Symbols: 'M:c:my'
      const [, c, my] = k.split(':').map(Number), im = imgOf((ART.M || {}).img);
      if (isNaN(c)) { x.fillStyle = '#0e0b1c'; x.fillRect(0, 0, S, S); return true; }
      if (im) { const iw = im.naturalWidth / 3, ih = im.naturalHeight / 3; x.drawImage(im, (c - 1) * iw, my * ih, iw, ih, 0, 0, S, S); }
      else { const g = x.createRadialGradient((1.5 - (c - 1)) * S, (1.5 - my) * S, 0, (1.5 - (c - 1)) * S, (1.5 - my) * S, 2.1 * S); g.addColorStop(0, '#ff4fd8'); g.addColorStop(.45, '#7a1cff'); g.addColorStop(1, '#1a0640'); x.fillStyle = g; x.fillRect(0, 0, S, S); if (c === 2 && my === 1) txt(x, '3×3', S * .42, "'Bungee','Arial Black',sans-serif", S / 2, S, '#ffd43b', ['#3a1080', S * .03]); }
      x.strokeStyle = 'rgba(255,212,59,.35)'; x.lineWidth = 1; x.strokeRect(.5, .5, S - 1, S - 1); return true;
    }
    if (!k) { return true; }
    if (LOW[k]) {
      const [t, c1, c2] = LOW[k], g = x.createRadialGradient(S / 2, S * .35, 0, S / 2, S * .35, w * .75);
      g.addColorStop(0, mix(c1, .6)); g.addColorStop(.45, c1); g.addColorStop(1, c2); rrect(x, p, p, w, w, r); x.fillStyle = g; x.fill();
      x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowOffsetY = S * .035; txt(x, t, S * (t === '10' ? .58 : .66), "'Lilita One','Arial Black',sans-serif", S * .53, S, '#fff', ['rgba(0,0,0,.4)', S * .045]); x.restore();
      return true;
    }
    if (k === 'A' || k === 'B' || k === 'C') {
      const a = ART[k] || {}, im = imgOf(a.img), rim = { A: '#cd7f32', B: '#c0c8d4', C: '#ffd43b' }[k];
      rrect(x, p, p, w, w, r); x.fillStyle = '#120e24'; x.fill();
      if (im) { x.save(); rrect(x, p + w * .04, p + w * .04, w * .92, w * .92, r * .7); x.clip(); const sc = Math.max(w * .92 / im.naturalWidth, w * .92 / im.naturalHeight), dw = im.naturalWidth * sc, dh = im.naturalHeight * sc; x.drawImage(im, S / 2 - dw / 2, S / 2 - dh / 2, dw, dh); x.restore(); }
      else { txt(x, k === 'A' ? '①' : k === 'B' ? '②' : '③', S * .45, 'system-ui', S / 2, S, '#fff'); if (a.img) return false; }
      rrect(x, p + 1.5, p + 1.5, w - 3, w - 3, r); x.lineWidth = S * .04; x.strokeStyle = rim; x.stroke(); return true;
    }
    if (k === 'W') {
      const im = imgOf((ART.W || {}).img);
      x.save(); rrect(x, p, p, w, w, r); x.clip();
      if (im) { const sc = Math.max(w / im.naturalWidth, w / im.naturalHeight), dw = im.naturalWidth * sc, dh = im.naturalHeight * sc; x.drawImage(im, S / 2 - dw / 2, S / 2 - dh / 2, dw, dh); }
      else { const g = x.createConicGradient ? x.createConicGradient(0, S / 2, S / 2) : x.createLinearGradient(0, 0, S, S); ['#ff4fd8', '#ffd84f', '#4fff9a', '#4fc8ff', '#a64fff', '#ff4fd8'].forEach((cl, i) => g.addColorStop(i / 5, cl)); x.fillStyle = g; x.fillRect(0, 0, S, S); }
      x.restore(); rrect(x, p + 1.5, p + 1.5, w - 3, w - 3, r); x.lineWidth = S * .035; x.strokeStyle = 'rgba(255,255,255,.75)'; x.stroke();
      txt(x, 'WILD', S * (im ? .2 : .25), "'Bungee','Arial Black',sans-serif", im ? S * .84 : S / 2, S, '#fff', ['#4a1060', S * .04]);
      return !(ART.W || {}).img || !!im;
    }
    if (k === 'S') {
      const cx = S / 2, cy = S * .42, im = imgOf((ART.S || {}).img);
      x.save(); rrect(x, p, p, w, w, r); x.clip();
      let g = x.createRadialGradient(cx, cy, 0, cx, cy, w * .8); g.addColorStop(0, '#5b1490'); g.addColorStop(.55, '#260645'); g.addColorStop(1, '#0c0118'); x.fillStyle = g; x.fillRect(0, 0, S, S);
      for (let i = 0; i < 16; i++) { const a0 = i / 16 * Math.PI * 2; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, w * .7, a0, a0 + Math.PI / 30); x.closePath(); x.fillStyle = i % 2 ? 'rgba(255,60,200,.3)' : 'rgba(255,225,110,.7)'; x.fill(); }
      g = x.createRadialGradient(cx, cy, w * .12, cx, cy, w * .62); g.addColorStop(0, 'rgba(38,6,69,0)'); g.addColorStop(1, 'rgba(18,2,32,1)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
      if (im) { x.save(); x.beginPath(); x.arc(cx, cy, w * .32, 0, Math.PI * 2); x.clip(); x.drawImage(im, cx - w * .32, cy - w * .32, w * .64, w * .64); x.restore(); x.beginPath(); x.arc(cx, cy, w * .32, 0, Math.PI * 2); x.lineWidth = S * .025; x.strokeStyle = '#ffd43b'; x.stroke(); }
      else {
        x.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? w * .14 : w * .34, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath();
        g = x.createLinearGradient(cx - w * .3, cy - w * .3, cx + w * .3, cy + w * .3); g.addColorStop(0, '#fffbe0'); g.addColorStop(.35, '#ffd43b'); g.addColorStop(.7, '#ff9500'); g.addColorStop(1, '#b35400');
        x.shadowColor = '#ffcc00'; x.shadowBlur = S * .08; x.fillStyle = g; x.fill(); x.shadowBlur = 0;
      }
      g = x.createLinearGradient(0, S * .74, 0, S * .94); g.addColorStop(0, '#fffbe0'); g.addColorStop(.45, '#ffd43b'); g.addColorStop(1, '#ff8a00');
      txt(x, 'BONUS', S * .19, "'Bungee','Arial Black',sans-serif", S * .84, S, g, ['#4a1a00', S * .025]);
      x.restore(); rrect(x, p + 1.5, p + 1.5, w - 3, w - 3, r); x.lineWidth = S * .035; x.strokeStyle = '#ffd43b'; x.stroke();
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
    if (!root || !root.isConnected || busy) return;
    const cv = canvasOf(0), S = Math.round(cv.height / 3), ks = [...ALL, ''];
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
      const dt = Math.min(.05, (now - (R.last || now)) / 1000); R.last = now; const t = now - R.t0, before = R.pos;
      if (R.mode === 'run') {
        if (t < 260) R.v = R.vt * Math.pow(t / 260, 1.4); // gleichmäßig anlaufen, ohne Zurückziehen
        else R.v += (R.vt - R.v) * Math.min(1, dt * 4);
        R.pos -= R.v * dt; if (!R.ready && t > 300) { R.ready = true; R.res && R.res(); }
      } else if (R.mode === 'land') {
        const k = Math.min(1, (now - R.l0) / R.ms);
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
    for (let i = i0; i <= i0 + 3; i++) x.drawImage(sprite(symAt(R, i), blur, S), 0, Math.round((i - R.pos) * H), cv.width, H);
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
  async function land(c, final, ms, _more, ease = 'cubic-bezier(.4,.8,.45,1)') {
    const R = RL[c];
    if (!R || !R.on) { setCol(c, final.map(cellHTML).join('')); return; }
    await R.wait;
    const e = (ease.match(/[\d.]+/g) || [.4, .8, .45, 1]).map(Number), slope = e[1] / e[0] || 2;
    const T = Math.max(4, Math.round(R.v * ms * .86 / 1000 / slope));
    const pe = Math.round(R.pos - T);
    final.forEach((k, r) => { R.seq[pe + r] = k === 'M' ? (c >= 1 && c <= 3 && r - MOFF >= 0 && r - MOFF <= 2 ? `M:${c}:${r - MOFF}` : rndN(c)) : k; });
    Object.assign(R, { mode: 'land', p0: R.pos, pe, ms, l0: performance.now(), e1: bezier(...e), e2: bezier(.35, 0, .45, 1), hit: false, onHit: () => { thud(c); SFX.play('tap'); if (navigator.vibrate) navigator.vibrate(8); } });
    await new Promise(res => { R.done = res; });
    setCol(c, final.map((k, r) => k === 'M' ? megaCell(c, r) : cellHTML(k)).join(''));
    requestAnimationFrame(() => colEl(c).classList.remove('spin', 'tease', 'cv'));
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
  /* 15.12.2026: alle Walzen drehen gleich – auch Walze 1 –, beim normalen Dreh insgesamt ca. 5 s (total), in Freispielen kürzer */
  async function stopNormal(g, total = 1500) {
    const R0 = RL[0], t0 = R0 && R0.on ? R0.t0 : performance.now(), long = total >= 3000, stag = long ? 260 : 60, dur = long ? 700 : 420;
    await wait(Math.max(0, total - stag * 3 - dur - 600 - (performance.now() - t0)));
    await Promise.all([0, 1, 2, 3].map((c, i) => wait(i * stag).then(() => land(c, g[c], dur))));
    if ([g[0], g[2]].filter(col => col.includes('S')).length >= 2) {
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
      [1, 2, 3].forEach(c => prep(c, .5)); MOFF = 0; // die drei Walzen rutschen eine Reihe nach, die Symbole oben/unten drehen weg
      el.style.transition = 'transform .7s cubic-bezier(.3,1.3,.5,1)'; el.style.transform = 'translateY(0)';
      await Promise.all([1, 2, 3].map(c => land(c, ['M', 'M', 'M'], 700, 0, 'cubic-bezier(.3,1.3,.5,1)')));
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
    for (const rd of s.rounds) {
      info(`<b>SPEZIALSPIEL</b>${dots(rd.spins)}`, 'hot');
      for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) if (g[c][r] !== 'W') cellSpin(cell(c, r), c, 520);
      SFX.play('whoosh'); await wait(1100);
      const hit = new Set(rd.hits.map(([c, r]) => c * 3 + r));
      for (let c = 0; c < 5; c++) { let any = 0; for (let r = 0; r < 3; r++) if (g[c][r] !== 'W' && !hit.has(c * 3 + r)) { cellStop(cell(c, r), ''); any = 1; } if (any) { SFX.play('tap', .5); await wait(110); } }
      for (const [c, r, k, gone] of rd.hits) {
        const el = cell(c, r); await wait(350); cellStop(el, k); el.classList.add('pop');
        if (k === 'W') { g[c][r] = 'W'; SFX.play('reveal2'); cellFx(el, 'rainbow', 50); shake(.5); }
        else { SFX.play('impact'); cellFx(el, 'white', 50); shake(.7); const pi = $(`#slPay [data-k="${gone}"]`); if (pi) { pi.classList.add('gone'); cellFx(pi, 'white', 30); } }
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

  async function spin(buy, fromAuto) {
    if (busy || !CFG) return;
    if (!fromAuto && auto) { auto = 0; autoUI(); }
    if (!curPay(buy ? CFG.buy[buy] * bet : bet)) { G.toast(curOk() === 'b' ? 'Nicht genug Freakcoins' : 'Nicht genug ' + ({ s: 'Silber', g: 'Gold', d: 'Diamant' })[curOk()]); return; }
    busy = true; $('#slGo').disabled = true; $('#slGo').classList.add('spinning'); clearWins(); info(''); winTxt('…');
    fx().innerHTML = ''; $('#slCab').classList.remove('mega', 'sg2', 'fs'); root.querySelectorAll('#slPay .gone').forEach(x => x.classList.remove('gone'));
    [0, 1, 2, 3, 4].forEach(c => prep(c)); SFX.play('whoosh');
    if (buy) info(`<b>BONUS GEKAUFT</b><span>${BUYS.find(x => x[0] === buy)[1]}</span>`, 'hot');
    let r; try { r = await API.post(buy ? '/api/casino/slot/buy' : '/api/casino/slot/spin', { bet: curOk() === 'b' ? bet : bet / 1000, ...(curOk() !== 'b' ? { cur: curOk() } : {}), ...(buy ? { kind: buy } : {}) }); } catch (e) { r = { error: e.message }; }
    if (r.error) { G.toast(r.error); auto = 0; autoUI(); await Promise.all([0, 1, 2, 3, 4].map(c => land(c, grid[c], 300, 3))); busy = false; $('#slGo').disabled = false; $('#slGo').classList.remove('spinning'); winTxt('–'); return; }
    const g = r.grid;
    if (r.ring) { fx().insertAdjacentHTML('beforeend', '<i class="sl3-ring fall" style="left:50%;top:50%"></i>'); SFX.play('whoosh'); await wait(700); SFX.play('impact'); if (navigator.vibrate) navigator.vibrate(40); }
    if (r.mega && r.kind === 'mega') { // 3×3-Spin: Walze 1 → Walze 5 → die mittleren drei
      $('#slCab').classList.add('mega', 'ev'); info('<b>SPEZIAL-SPIN!</b>', 'hot'); hype('SPEZIAL-SPIN!', '3×3-Symbol kommt …', 'rainbow', 1200);
      MOFF = r.mega.off || 0; [1, 2, 3].forEach(c => slow(c, .6)); await land(0, g[0], 1000); await wait(300); await land(4, g[4], 1000);
      [1, 2, 3].forEach(c => { colEl(c).classList.add('tease'); slow(c, .35); }); $('#slMach').classList.add('tease'); SFX.play('riser'); await wait(1600);
      await Promise.all([1, 2, 3].map(c => land(c, g[c], 3600, 0, 'cubic-bezier(.3,.6,.25,1)'))); $('#slMach').classList.remove('tease');
    } else await stopNormal(g, 5000);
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
      const tier = TIERS.filter(([m]) => x >= m).pop();
      if (tier) await bigWin(total);
      winCount(total, x >= 15 ? 'big' : x >= 1 ? 'plus' : '');
      info(tier ? `<b>${tier[1]}!</b><span>${(Math.round(x * 10) / 10).toLocaleString('de-DE')}× Einsatz</span>` : x >= 1 ? `<b>${(Math.round(x * 10) / 10).toLocaleString('de-DE')}× Einsatz</b>` : 'Ein Teil zurück', tier ? 'hot' : '');
    } else { winTxt('–'); if (!r.ring && !r.sg2 && !(r.fs && r.fs.card)) info(r.fs ? 'Freispiele vorbei' : ''); }
    $('#slCab').classList.remove('mega', 'sg2', 'fs', 'ev');
    busy = false; $('#slGo').disabled = false; $('#slGo').classList.remove('spinning');
    autoNext();
  }
  window.SLOT = { render, stop: () => { clearInterval(cyc); untip(); auto = 0; }, busy: () => busy };
})();
