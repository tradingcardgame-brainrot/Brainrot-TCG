/* 24.12.2026 (Test Admin + Jonas): Slot-Chips, Chip-Automat, Inventar, Casino-Tree.
   Daten: chipdata.js (aus server/src/chip.js), Symbole: chipicons.js, Aussehen: css/chip.css. Server: /api/chip…, /api/inv…, /api/ctree… */
(function () {
  const B = window.BETA, G = window.G, D = window.CHIPD, IC = window.CHIPI; if (!B || !D || !IC || !document.querySelector('.tabs')) return;
  const $ = B.$, esc = B.esc, fmtN = B.fmtN, H = document.documentElement, wait = ms => new Promise(r => setTimeout(r, ms)), pf = n => (B.pf || fmtN)(n);
  const CN = Object.fromEntries(D.cr.map(([k, n]) => [k, n])), tot = D.cr.reduce((a, x) => a + x[2], 0);
  const SKN = B.SKN = { '': 'Standard', holz: 'Holzkiste', tafel: 'Schultafel', beton: 'Beton', marmor: 'Marmor', denim: 'Denim', karbon: 'Carbon', arcade: 'Spielhalle 1984', tempel: 'Tempel der Augen', uboot: 'Tiefsee-U-Boot', bonbon: 'Bonbonfabrik', block: 'Kritzelblock', blut: 'Schlachthaus', dom: 'Kathedrale', seance: 'Séance', gras: 'Growzelt', traum: 'Fiebertraum', metall: 'Lebendes Metall', monster: 'Die Brut' }, BGN = { roulette: 'Roulette-Kosmos', lava: 'Lavalampe', kaleido: 'Kaleidoskop', blutmond: 'Blutmond' };
  const bk = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  /* 27.12.2026: Skins für Rad und Automat */
  const CSN = B.CSN = { 'wh:': 'Standard', 'gm:': 'Standard', 'wh:pappe': 'Pappteller', 'wh:velo': 'Fahrradrad', 'wh:kessel': 'Roulette', 'wh:uhrwerk': 'Uhrwerk', 'wh:horizont': 'Ereignishorizont', 'gm:dose': 'Konserve', 'gm:fisch': 'Goldfischglas', 'gm:astro': 'Astronaut', 'gm:plasma': 'Plasmalabor', 'gm:wesen': 'Das Wesen', 'wh:monster': 'Muttertier', 'fr:tape': 'Klebeband', 'fr:lichter': 'Lichterkette', 'fr:neon': 'Neonröhre', 'fr:magma': 'Magma', 'fr:drache': 'Golddrache' }, CST = { wh: 'Glücksrad', gm: 'Automat' };
  const css = f => { const k = document.createElement('link'); k.rel = 'stylesheet'; k.href = `css/${f}.css` + ((document.querySelector('link[data-look]') || {}).href || '').replace(/^[^?]*/, ''); document.head.appendChild(k); }; css('chip');
  /* Slot-Looks: nur die Datei laden, in der der angelegte Look steckt (27.12.2026, vorher immer alle) */
  const SKF = k => ({ arcade: '', tempel: '', uboot: '', bonbon: '', block: '', holz: 'skins0', tafel: 'skins0', beton: 'skins0', marmor: 'skins0', denim: 'skins0', karbon: 'skins0', metall: 'skins3', monster: 'monster' })[k] ?? 'skins2', skL = {}, cs1 = f => skL[f] || (skL[f] = 1, css(f));
  const needSk = B.needSk = async k => { const f = SKF(k); B.skCss = 1; cs1('skins'); if (f) cs1(f); await B.lazy(['skins']); if (f) await B.lazy([...(f === 'monster' ? ['glk'] : []), f]); if (window.MONSTER) MONSTER.reg(); };
  const setSk = k => { if (k) needSk(k).then(() => { if (S && (S.skin || '') === k && window.SLSKIN) SLSKIN.set(k); }); else if (window.SLSKIN) SLSKIN.set(''); };
  let csP = null; const needCs = () => (csP ||= (css('cskins'), B.lazy(['glk', 'csglsl', 'cskins']).then(() => CSKIN.fonts())));
  const setCs = () => { const w = (S && S.wsk) || '', g = (S && S.gsk) || ''; if (!w && !g) { if (window.CSKIN) { CSKIN.set('wh', ''); CSKIN.set('gm', ''); } return Promise.resolve(); } return needCs().then(async () => { if (w === 'wh:monster') { cs1('monster'); await B.lazy(['monster']); if (window.MONSTER) MONSTER.reg(); } const ch = CSKIN.cur.wh !== w || CSKIN.cur.gm !== g; CSKIN.set('wh', w); CSKIN.set('gm', g); if (ch && B.csRedraw) B.csRedraw(); }).catch(() => {}); };
  let S = null, skew = 0, tL = 0;
  const now = () => Date.now() - skew;
  const own = k => !!S && S.own.includes(k);
  B.csF = t => (S && S.cs && D.csb[D.csk[t === 'wh' ? S.wsk : S.gsk]]) || 1; B.chip = () => S; B.chipSet = st => set(st); B.k1k = () => (B.vip && B.vip()) || !!(S && S.op && D.ct.slice(0, S.lvl).some(x => x.m1k)); B.cBuy = () => (S && S.op ? D.ct.slice(0, S.lvl).reduce((a, x) => x.b || a, 0) : 0);

  /* ================= Stand vom Server ================= */
  function set(st, quiet) {
    if (!st) return; if (!st.inv) { st.inv = { ...(S ? S.inv : {}) }; for (const k in st.invd || {}) st.inv[k] = (st.inv[k] || 0) + st.invd[k]; } const k0 = B.k1k(); S = st; if (B.k1k() !== k0) setTimeout(() => { G.renderHome && G.renderHome(); B.goldRefresh && B.goldRefresh(); }, 0); // 1.000er-Knopf erscheint sofort
    skew = Date.now() - st.now;
    if (B.syncBg) B.syncBg(st.own);
    if (st.skin && !own(st.skin)) st.skin = ''; setSk(st.skin); setCs(); if (!quiet) fab(); if (window.SLOT && SLOT.cur) SLOT.cur(); if (!INV.hidden) inv(); if (!SKW.hidden) skins(); if (!TR.hidden) tree(); if (!CM.hidden) cmTop(); B.onChipState && B.onChipState();
  }
  async function load() { if (tL) return; tL = 1; load.t = Date.now(); try { set(await API.get('/api/chip')); } catch { /* nicht freigegeben */ } tL = 0; }
  /* Antwort eines Casino-Spiels: Chip-EP zählen sichtbar hoch */
  B.onChip = c => {
    if (!c || !S) return; const old = S.chips; S.ep = c.ep; S.chips = c.chips; S.wag = c.wag; if (c.bf) S.bf = c.bf; fab(c.got, c.chips > old);
  };
  (B.ready ||= []).push(() => setTimeout(load, 1200));

  /* Packs geben ein paar Chip-EP: still mitzählen, nur ein neuer Chip wird gemeldet */
  const oP = G.onPack; G.onPack = (res, src) => { oP && oP(res, src); if (res && res.chip && S) { const n = res.chip.chips - S.chips; B.onChip(res.chip); if (n > 0) setTimeout(() => G.toast(n > 1 ? `+${n} Slot-Chips` : '+1 Slot-Chip'), 1500); } };

  /* ================= Knopf unten rechts im Casino ================= */
  document.body.insertAdjacentHTML('beforeend', `<button type="button" id="chFab" class="ch-fab" aria-label="Slot-Chips" hidden><svg class="cf-r" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="27"/><circle class="v" cx="30" cy="30" r="27" pathLength="100" stroke-dasharray="0 100"/></svg>${IC.ico('chip')}<i hidden></i></button>`);
  const FB = $('#chFab');
  FB.addEventListener('click', () => { SFX.play('tap'); openCM(); });
  function fab(got, up) {
    const cs = H.classList.contains('in-cs') && !!document.querySelector('#csView .sl3, #csView .wh-wrap, #csView .gm, #csView .pw-lock, #csView [class*="pk-"]'), vis = !!S && cs && H.dataset.view === 'market' && !document.querySelector('#csSub[hidden]');
    const dk = vis && document.querySelector('#csView .sl3-row') || document.body; if (FB.parentNode !== dk) dk.appendChild(FB); FB.classList.toggle('dk', dk !== document.body); // am Slot sitzt der Knopf in der Münz-Reihe, sonst schwebt er unten rechts
    FB.hidden = !vis; H.classList.toggle('ch-on', vis); if (!S) return;
    FB.querySelector('.v').setAttribute('stroke-dasharray', `${(S.ep / D.ep * 100).toFixed(1)} 100`);
    const i = FB.querySelector('i'); i.hidden = !S.chips; i.textContent = S.chips > 99 ? '99+' : S.chips;
    if (got && vis) { const f = document.createElement('span'); f.className = 'cf-fl'; f.textContent = '+' + got.toLocaleString('de-DE'); FB.appendChild(f); setTimeout(() => f.remove(), 1300); }
    if (up && vis) { FB.classList.remove('new'); void FB.offsetWidth; FB.classList.add('new'); SFX.play('reveal2'); const r = FB.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 60, pal: 'gold', speed: 9 }); }
  }
  B.chDock = () => fab();
  const mk = $('#v-market'); new MutationObserver(() => fab()).observe(mk, { childList: true, subtree: false, attributes: true, attributeFilter: ['hidden', 'class'] });
  const cvO = new MutationObserver(() => { clearTimeout(cvO.t); cvO.t = setTimeout(fab, 60); }); const cvW = () => { const v = $('#csView'), s = $('#csSub'); if (!v) return setTimeout(cvW, 500); cvO.observe(v, { childList: true, attributes: true, attributeFilter: ['hidden'] }); if (s) cvO.observe(s, { attributes: true }); fab(); }; cvW();
  new MutationObserver(() => fab()).observe(H, { attributes: true, attributeFilter: ['data-view'] });

  /* ================= Fenster ================= */
  const win = (id, label) => { document.body.insertAdjacentHTML('beforeend', `<div id="${id}" class="cwin" data-noswipe role="dialog" aria-modal="true" aria-label="${label}" hidden></div>`); return $('#' + id); };
  const CM = win('chMach', 'Chip-Automat'), INV = win('chInv', 'Inventar'), TR = win('chTree', 'Casino-Tree'), SKW = win('chSkin', 'Slot-Looks');
  const show = w => { w.hidden = false; H.classList.add('cw-on'); }, hide = w => { w.hidden = true; if (![...document.querySelectorAll('.cwin')].some(x => !x.hidden)) H.classList.remove('cw-on'); };
  document.addEventListener('click', e => { const x = e.target.closest('[data-cwx]'); if (!x) return; if (busy) return; SFX.play('tap'); hide(x.closest('.cwin')); fab(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !busy && !document.querySelector('.sheet:not([hidden])')) [SKW, TR, INV, CM].filter(w => !w.hidden).slice(0, 1).forEach(hide); });
  const top = (t, sub, right) => `<div class="cw-top"><button type="button" class="lk-back" data-cwx aria-label="Zurück">${bk}</button><b>${t}${sub ? `<small>${sub}</small>` : ''}</b><div class="cw-r">${right}</div></div>`;

  /* ================= Chip-Automat ================= */
  let busy = false, skip = false;
  const HIT = 40; // so viele Felder läuft die Walze
  const rr = () => { let x = Math.random() * tot; for (const [k, , w] of D.cr) if ((x -= w) < 0) return k; return 'c'; };
  const inner = k => `${IC.gift(k)}<b>${CN[k]}</b>`, TL = Object.fromEntries(D.cr.map(([k]) => [k, inner(k)])), HOT = { e: 1, g: 1, m: 1 }, RO = { c: 0, u: 1, r: 2, e: 3, g: 4, m: 5 };
  /* Walze: nur die sichtbaren Felder existieren und wandern hinten wieder an (lange bewegte Ebenen lassen iOS abstürzen). pos = Feld-Nummer unter der Markierung.
     26.12.2026: bis zu 5 Walzen übereinander, jede ein eigenes Objekt – Bildtakt und Rechnung teilen sie sich */
  function mkReel(win) {
    const st = win.querySelector('.cm-strip'), vw = win.clientWidth, seq = {}; let first = null, w = 0; const at = i => seq[i] || (seq[i] = rr());
    st.innerHTML = `<div class="cm-t r-c">${TL.c}</div>`; w = st.firstChild.offsetWidth + 8; st.innerHTML = '<div class="cm-t"></div>'.repeat(Math.ceil(vw / w) + 4); const C = st.children;
    const R = { win, seq, p: 2.5, draw(pos) {
      const f = Math.floor(pos - vw / 2 / w) - 1;
      if (first !== f) { const put = (el, i) => { const k = at(i); if (el._k !== k) { el._k = k; el.innerHTML = TL[k]; } el.className = 'cm-t r-' + k; }; const d = first === null ? 99 : f - first; if (d > 0 && d < C.length) for (let j = 0; j < d; j++) { const el = C[0]; st.appendChild(el); put(el, first + C.length + j); } else for (let j = 0; j < C.length; j++) put(C[j], f + j); first = f; }
      st.style.transform = `translate3d(${(vw / 2 - (pos - f) * w).toFixed(1)}px,0,0)`; }, tile: i => C[i - first] };
    R.draw(R.p); return R;
  }
  let RS = [], NC = 1; try { NC = Math.max(1, Math.min(5, +localStorage.getItem('tcg.nchip') || 1)); } catch { /* egal */ }
  const nEff = () => Math.max(1, Math.min(NC, S.chips));
  function reels(n) { // n Walzen aufbauen
    const bx = CM.querySelector('.cm-ws'); if (RS.length === n && RS[0].win.isConnected) return; bx.className = `cm-ws n${n}`; bx.innerHTML = '<div class="cm-win"><div class="cm-strip"></div><i class="cm-mk"></i><i class="cm-gl"></i></div>'.repeat(n); RS = [...bx.children].map(mkReel);
  }
  const cmTop = () => { const n = CM.querySelector('.cm-n'); if (!n) return; n.textContent = fmtN(S.chips); const b = CM.querySelector('.cm-ep i'), t = CM.querySelector('.cm-ep small'); b.style.width = S.ep / D.ep * 100 + '%'; t.textContent = `${fmtN(S.ep)} / ${fmtN(D.ep)} EP bis zum nächsten Chip`; const go = CM.querySelector('.cm-go'); if (!busy) { go.disabled = S.chips < 1; const n = nEff(); go.querySelector('b').textContent = S.chips < 1 ? 'Kein Chip' : n > 1 ? `${n} Chips einwerfen` : 'Chip einwerfen'; CM.querySelectorAll('[data-cmn]').forEach(x => { x.classList.toggle('on', +x.dataset.cmn === n); x.disabled = +x.dataset.cmn > Math.max(1, S.chips); }); reels(n); } };
  async function openCM() {
    if (!S) { await load(); if (!S) return; }
    RS = []; CM.innerHTML = `${top('Chip-Automat', '', `<span class="cm-c">${IC.ico('chip')}<b class="cm-n">0</b></span>`)}
      <div class="cm-m"><div class="cm-sign"><i></i><b>GLÜCKSKISTE</b><i></i></div>
        <div class="cm-ws"></div>
        <div class="cm-pan"><button type="button" class="cm-q" data-cmq aria-label="Chancen">?</button>
          <div class="cm-lamps">${D.cr.map(([k, n]) => `<span class="r-${k}"><i></i>${n}</span>`).join('')}</div>
          <div class="cm-slot"><i class="cm-lip"></i><i class="cm-hole"></i><small>CHIP</small></div></div></div>
      <div class="cm-b"><div class="cm-ns" role="group" aria-label="Anzahl Chips">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-cmn="${n}">${n}</button>`).join('')}</div><button type="button" class="cta cm-go"><b>Chip einwerfen</b></button><div class="cm-ep"><span><i></i></span><small></small></div></div><div class="cm-win2" hidden></div>`;
    show(CM); cmTop();
  }
  CM.addEventListener('click', e => {
    if (e.target.closest('[data-cmq]')) { SFX.play('tap'); odds(); return; }
    const nb = e.target.closest('[data-cmn]'); if (nb && !busy) { NC = +nb.dataset.cmn; try { localStorage.setItem('tcg.nchip', NC); } catch { /* egal */ } SFX.play('tap'); cmTop(); return; }
    if (e.target.closest('.cm-go') && !busy) { play(); return; }
    if (e.target.closest('[data-cmu]')) { const k = e.target.closest('[data-cmu]').dataset.cmu; closeWin(); use(k); return; }
    if (e.target.closest('[data-cme]')) { const k = e.target.closest('[data-cme]').dataset.cme; closeWin(); equip(k); return; }
    const cb = e.target.closest('[data-cmb]'); if (cb) { closeWin(); SFX.play('reveal2'); if (B.setBg) B.setBg(cb.dataset.cmb); G.toast(`Hintergrund: ${BGN[cb.dataset.cmb]}`); return; }
    const ag = e.target.closest('[data-cma]'); if (ag) { closeWin(); play(ag.dataset.cma || ''); return; }
    if (e.target.closest('[data-cmo]')) { SFX.play('tap'); closeWin(); return; }
    if (busy) skip = true; // Tippen überspringt die Walze
  });
  const closeWin = () => { const w = CM.querySelector('.cm-win2'); w.hidden = true; w.innerHTML = ''; };
  function odds() {
    const s = B.sheet('cmOdds'), pc = x => x.toLocaleString('de-DE', { maximumFractionDigits: x < 1 ? 2 : 1 }) + ' %', NM = { item: ['stunde', 'Item'], split: ['splitter', 'Splitter'], shard: ['shard', 'Tree Shards'], skin: ['sk:arcade', 'Slot-Look'], bg: ['bg:kaleido', 'Hintergrund'], cs: ['wh:kessel', 'Rad, Automat, Rahmen'] }, EX = { c: { item: 'pommes', skin: 'sk:holz' }, r: { item: 'energy', skin: 'sk:marmor' }, e: { item: 'puppe', skin: 'sk:arcade', bg: 'bg:roulette' }, g: { skin: 'sk:dom' }, m: { item: 'tropfen', skin: 'sk:metall' } };
    s.body.innerHTML = `<h3>Chancen</h3><div class="cm-od six">${D.cr.map(([k, n, w]) => `<div class="r-${k}">${IC.gift(k)}<b>${n}</b><span>${pc(w / tot * 100)}</span></div>`).join('')}</div>
      ${['c', ...(S.cs ? ['u'] : []), 'r', 'e', 'g', 'm'].map(r => { const w0 = Object.entries(D.rw[r] || { item: 100 }), q = S.cs ? D.csw[r] || 0 : 0, s0 = w0.reduce((a, x) => a + x[1], 0), W = [...w0.map(([k, w]) => [k, w / s0 * (100 - q)]), ...(q ? [['cs', q]] : [])], g = W.reduce((a, x) => a + x[1], 0); return `<h4>${CN[r]}</h4><div class="cm-od n${W.length}">${W.map(([k, w]) => `<div class="r-${r}">${IC.ico((EX[r] || {})[k] || NM[k][0])}<b>${NM[k][1]}</b><span>${pc(w / g * 100)}</span></div>`).join('')}</div>`; }).join('')}
      <p class="cs-note">Looks und Hintergründe kommen nie doppelt.${S.op ? ' Boni aus deinem Casino-Tree sind nicht eingerechnet.' : ''}</p>`; s.hidden = false;
  }
  /* Chip fliegt vom Knopf in den Schlitz und verschwindet darin */
  async function toss(ic = 'chip', i = 0) {
    if (i) await wait(skip ? 20 : i * 130); const a = CM.querySelector('.cm-go').getBoundingClientRect(), b = CM.querySelector('.cm-hole').getBoundingClientRect(), s = 62, el = document.createElement('div'); el.className = 'cm-chip'; el.innerHTML = IC.ico(ic);
    const x0 = a.left + a.width / 2 - s / 2, y0 = a.top - 6, x1 = b.left + b.width / 2 - s / 2, y1 = b.top - s + 4; el.style.cssText = `left:0;top:0;width:${s}px;height:${s}px`; CM.appendChild(el); SFX.play('whoosh');
    const fl = el.animate([{ transform: `translate3d(${x0}px,${y0}px,0) scale(.5) rotate(-120deg)`, opacity: 0 }, { transform: `translate3d(${(x0 + x1) / 2 + 40}px,${Math.min(y0, y1) - 46}px,0) scale(1.250) rotate(150deg)`, opacity: 1, offset: .5, easing: 'cubic-bezier(.4,0,.7,.5)' }, { transform: `translate3d(${x1}px,${y1}px,0) scale(1) rotate(360deg)`, opacity: 1 }], { duration: skip ? 150 : 620, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }); await fl.finished.catch(() => {});
    el.style.clipPath = 'inset(0 0 0 0)'; SFX.play('tick'); if (navigator.vibrate) navigator.vibrate(15);
    const dn = el.animate([{ transform: `translate3d(${x1}px,${y1}px,0)`, clipPath: 'inset(0 0 0 0)' }, { transform: `translate3d(${x1}px,${y1 + s}px,0)`, clipPath: `inset(0 0 ${s}px 0)` }], { duration: skip ? 90 : 260, easing: 'ease-in', fill: 'forwards' }); await dn.finished.catch(() => {}); el.remove();
    SFX.play('coin'); SFX.play('impact'); CM.querySelector('.cm-m').classList.add('on'); if (navigator.vibrate) navigator.vibrate(30);
  }
  async function play(fix = '') {
    if (busy || !S || (fix ? !(S.inv['chip_' + fix] > 0) : S.chips < 1)) return; const n = fix ? 1 : nEff(); reels(n); busy = true; skip = false; const go = CM.querySelector('.cm-go'); go.disabled = true; go.querySelector('b').textContent = 'Viel Glück'; if (!fix) CM.querySelector('.cm-n').textContent = fmtN(S.chips - n);
    const rq = API.post('/api/chip/spin', { ...(fix ? { fix } : { n }), ...(S.cs ? { cs: 2 } : {}) }).catch(e => ({ error: e.message })), ts = Promise.all([...Array(n)].map((_, i) => toss(fix ? 'chip_' + fix : 'chip', i))); const r = await rq; await ts;
    if (r.error) { G.toast(r.error); busy = false; CM.querySelector('.cm-m').classList.remove('on'); load(); cmTop(); return; }
    const PL = r.pulls || [r.pull], RN = RS.map((R, j) => { const a = R.p, hit = Math.floor(a) + HIT + j * 2, z = hit + .12 + Math.random() * .74; R.seq[hit] = PL[j].r; return { R, a, z, hit, j, li: -1, end: false }; }); // bleibt zufällig irgendwo auf dem Feld stehen
    SFX.play('whoosh'); let ms = n > 1 ? 6000 : 7200, t0 = performance.now(), tk = 0; const ez = t => 1 - Math.pow(1 - t, 4.2), DL = .09; // jede Walze hält etwas später an
    await new Promise(done => { const f = t => { if (skip && ms > 900) { const k = Math.min(1, (t - t0) / ms); ms = 900; t0 = t - k * ms * .6; }
      let live = false; for (const q of RN) { if (q.end) continue; const k = Math.min(1, (t - t0) / ms / (1 + q.j * DL)), v = Math.max(q.R.p, q.a + (q.z - q.a) * ez(k)); q.R.p = v; q.R.draw(v); const i = Math.floor(v); if (i !== q.li) { if (q.li >= 0 && t - tk > 28) { tk = t; SFX.play('tick', k < .3 ? .25 : .55); if (k > .75 && navigator.vibrate) navigator.vibrate(5); } q.li = i; }
        if (k < 1) live = true; else { q.end = true; q.R.p = q.z; q.R.draw(q.z); const T = q.R.tile(q.hit); if (T) T.classList.add('hit'); q.R.win.classList.add('r-' + PL[q.j].r, 'lit'); SFX.play('impact', n > 1 ? .6 : 1); if (HOT[PL[q.j].r]) { SFX.play('reveal3'); const b = q.R.win.getBoundingClientRect(); FX.burst(b.left + b.width / 2, b.top + b.height / 2, { n: 50, pal: PL[q.j].r === 'g' ? 'gold' : 'rainbow', speed: 9 }); } } }
      live ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });
    await wait(skip ? 200 : 520); if (n > 1) await multi(PL, RN); else await reveal(PL[0], RN[0].R.tile(RN[0].hit) || RN[0].R.win, fix); set(r.chip); busy = false; CM.querySelector('.cm-m').classList.remove('on'); RS.forEach(R => { R.win.className = 'cm-win'; }); cmTop();
  }
  /* mehrere Geschenke: fliegen aus ihren Walzen in eine Übersicht und gehen nacheinander auf, das seltenste zuletzt */
  async function multi(PL, RN) {
    const o = CM.querySelector('.cm-win2'), best = PL.reduce((a, p) => (RO[p.r] > RO[a] ? p.r : a), 'c'); o.className = `cm-win2 multi r-${best}`;
    o.innerHTML = `<i class="cr-bg"></i><div class="cr-mg n${PL.length}">${PL.map(P => { const [n, , ic] = label(P); return `<div class="cr-mi r-${P.r}"><div class="cr-mb">${IC.gift(P.r)}</div><div class="cr-mt">${IC.ico(ic)}${P.n > 1 ? `<em>×${P.n}</em>` : ''}</div><span>${CN[P.r]}</span><b>${esc(n)}</b>${P.kind === 'skin' || P.kind === 'cs' ? `<button type="button" class="btn" data-cme="${P.k}">Anlegen</button>` : P.kind === 'bg' ? `<button type="button" class="btn" data-cmb="${P.k}">Anwenden</button>` : ''}</div>`; }).join('')}</div><div class="cr-tx"><div class="cr-bt"><button type="button" class="btn" data-cmo>Einpacken</button><button type="button" class="btn prime" data-cma>Nochmal</button></div></div>`; o.hidden = false;
    const L = [...o.querySelectorAll('.cr-mi')]; L.forEach((c, j) => { const bx = c.firstChild, g = bx.getBoundingClientRect(), T = (RN[j].R.tile(RN[j].hit) || RN[j].R.win), q = (T.querySelector('.ici') || T).getBoundingClientRect(); bx.animate([{ transform: `translate3d(${q.left + q.width / 2 - g.left - g.width / 2}px,${q.top + q.height / 2 - g.top - g.height / 2}px,0) scale(${(q.width / g.width).toFixed(3)})` }, { transform: 'none' }], { duration: skip ? 180 : 460, delay: j * 40, fill: 'backwards', easing: 'cubic-bezier(.3,1.250,.5,1)' }); });
    await wait(skip ? 230 : 640);
    for (const j of PL.map((_, j) => j).sort((a, b) => RO[PL[a].r] - RO[PL[b].r])) { const P = PL[j], hot = HOT[P.r]; if (hot && !skip) { SFX.play('riser'); for (let i = 0; i < 3; i++) { SFX.play('tick', .5); await L[j].firstChild.animate([{ transform: 'none' }, { transform: `rotate(${-6 - i}deg)` }, { transform: `rotate(${6 + i}deg)` }, { transform: 'none' }], { duration: 200 }).finished.catch(() => {}); } }
      L[j].classList.add('open'); SFX.play(P.r === 'g' || P.r === 'm' ? 'god' : P.r === 'e' ? 'reveal3' : 'reveal2'); const r = L[j].getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height * .4, { n: hot ? 110 : 30, pal: P.r === 'g' ? 'gold' : hot ? 'rainbow' : 'white', speed: hot ? 13 : 7 }); if (P.r === 'm' && FX.rain) FX.rain('rainbow', 160); await wait(skip ? 70 : hot ? 520 : 230); }
    if (S.chips <= PL.length) o.querySelector('[data-cma]').hidden = true; o.classList.add('open', 'fin'); await wait(150);
  }
  const bst = B.bst = k => (D.csb[D.csk[k]] || 1).toLocaleString('de-DE'); // Skin-Bonus auf seltene Treffer
  const label = P => P.kind === 'cs' ? [CSN[P.k], P.k[0] === 'f' ? 'Neuer Rahmen fürs Profilbild. Später wechseln: Profil, Looks' : `${P.k[0] === 'w' ? 'Glücksrad' : 'Automat'}: seltene Treffer kommen ${bst(P.k)}-mal so oft. Später wechseln: Profil, Looks`, P.k] : P.kind === 'shard' ? [`${P.n} Tree Shard${P.n > 1 ? 's' : ''}`, 'Für Level im Casino-Tree', 'shard'] : P.kind === 'skin' ? [SKN[P.k], 'Neuer Look für den Slot. Später wechseln: Profil, Looks', 'sk:' + P.k] : P.kind === 'bg' ? [BGN[P.k], 'Neuer Spielhintergrund. Später wechseln: Profil, Looks', 'bg:' + P.k] : [D.items[P.k].n, D.items[P.k].d, P.k];
  /* Geschenk kommt aus der Walze nach vorn, wackelt, Deckel fliegt weg, Item steigt heraus */
  async function reveal(P, T, fix) {
    const o = CM.querySelector('.cm-win2'), [n, d, ic] = label(P), hot = !!HOT[P.r], top = P.r === 'g' || P.r === 'm', pal = P.r === 'g' ? 'gold' : hot ? 'rainbow' : 'white', q = (T.querySelector('.ici') || T).getBoundingClientRect();
    o.className = 'cm-win2 r-' + P.r; o.innerHTML = `<i class="cr-bg"></i><i class="cr-ray"></i><div class="cr-box">${IC.gift(P.r)}</div><div class="cr-it">${IC.ico(ic)}${P.n > 1 ? `<em>×${P.n}</em>` : ''}</div><div class="cr-tx"><span>${CN[P.r]}</span><h3>${esc(n)}</h3><p>${esc(d)}</p><div class="cr-bt">${P.kind === 'item' && !D.items[P.k].nx ? `<button type="button" class="btn" data-cmu="${P.k}">Benutzen</button>` : P.kind === 'skin' || P.kind === 'cs' ? `<button type="button" class="btn" data-cme="${P.k}">Anlegen</button>` : P.kind === 'bg' ? `<button type="button" class="btn" data-cmb="${P.k}">Anwenden</button>` : ''}<button type="button" class="btn" data-cmo>Einpacken</button><button type="button" class="btn prime" data-cma="${fix || ''}">Nochmal</button></div></div>`; o.hidden = false;
    const bx = o.querySelector('.cr-box'), g = bx.getBoundingClientRect(); const c = (a, b) => a + b / 2;
    await bx.animate([{ transform: `translate3d(${c(q.left, q.width) - c(g.left, g.width)}px,${c(q.top, q.height) - c(g.top, g.height)}px,0) scale(${(q.width / g.width).toFixed(3)})` }, { transform: 'none' }], { duration: skip ? 200 : 520, easing: 'cubic-bezier(.3,1.300,.5,1)' }).finished.catch(() => {});
    if (!skip) { if (hot) SFX.play('riser'); for (let i = 0; i < (hot ? 5 : 2); i++) { SFX.play('tick', .5); if (navigator.vibrate) navigator.vibrate(12); await bx.animate([{ transform: 'none' }, { transform: `rotate(${-5 - i}deg) translateY(-5px)` }, { transform: `rotate(${5 + i}deg)` }, { transform: 'none' }], { duration: 250 - i * 16 }).finished.catch(() => {}); } }
    o.classList.add('open'); SFX.play(top ? 'god' : hot ? 'reveal3' : 'reveal2'); if (navigator.vibrate) navigator.vibrate(hot ? [50, 40, 90] : 25); FX.burst(innerWidth / 2, innerHeight * .4, { n: top ? 220 : P.r === 'e' ? 130 : 50, pal, speed: hot ? 16 : 9 }); if (top && FX.rain) FX.rain(pal, P.r === 'm' ? 240 : 120);
    await wait(skip ? 250 : 650); const nx = o.querySelector('[data-cma]'); if (fix ? (S.inv['chip_' + fix] || 0) < 2 : S.chips < 2) nx.hidden = true; o.classList.add('fin');
  }

  /* ================= Inventar (oben rechts, wo vorher das Zahnrad war) ================= */
  const sb = $('#setBtn'); sb.insertAdjacentHTML('beforebegin', `<button class="icon" id="invBtn" type="button" aria-label="Inventar">${IC.ico('bag')}<i hidden></i></button>`); sb.classList.add('gone');
  $('#invBtn').addEventListener('click', async () => { SFX.play('tap'); if (!S) await load(); if (S) { sel = null; cr = null; inv(); show(INV); if (Date.now() - (load.t || 0) > 60000) load(); } else G.toast('Das Inventar lädt noch'); });
  let sel = null; let cr = null; const OR = { m: -1, g: 0, e: 1, r: 2, u: 3, c: 4 }; // cr = Auswahl beim Craften { Item: Anzahl }
  const crSum = () => Object.values(cr || {}).reduce((a, x) => a + x, 0), crR = () => { const k = Object.keys(cr || {})[0]; return k ? D.items[k].r : ''; }, crOk = k => !D.items[k].nx && !!D.nx[D.items[k].r];
  const active = () => Object.entries(S.bf).filter(([k, v]) => D.items[k] && (D.items[k].h ? v > (k === 'kapsel' ? 0 : now()) : v > 0));
  const left = (k, v) => { if (!D.items[k].h) return `noch ${v}×`; const s = Math.max(0, v - now()) / 6e4; return s <= 0 ? 'fertig' : s >= 60 ? `${Math.floor(s / 60)} Std ${Math.floor(s % 60)} Min` : `${Math.ceil(s)} Min`; };
  function inv() {
    if (cr) { craft(); return; }
    const L = Object.entries(S.inv).filter(([k, n]) => n > 0 && D.items[k]).sort((a, b) => OR[D.items[a[0]].r] - OR[D.items[b[0]].r] || D.items[a[0]].n.localeCompare(D.items[b[0]].n)), A = active(), y = (INV.querySelector('.iv-s') || {}).scrollTop || 0; if (sel && !(S.inv[sel] > 0)) sel = null;
    const it = sel && D.items[sel];
    INV.innerHTML = `${top('Inventar', '', `<span class="iv-w">${IC.ico('chip')}<b>${fmtN(S.chips)}</b></span><span class="iv-w">${IC.ico('shard')}<b>${fmtN(S.sh)}</b></span>`)}
      ${A.length ? `<div class="iv-a" data-noswipe>${A.map(([k, v]) => `<${k === 'kapsel' && v <= now() ? 'button type="button" data-dig' : 'span'} class="r-${D.items[k].r}">${IC.ico(k)}<b>${esc(D.items[k].n)}</b><small>${k === 'kapsel' && v <= now() ? 'Ausgraben' : left(k, v)}</small></${k === 'kapsel' && v <= now() ? 'button' : 'span'}>`).join('')}</div>` : ''}
      <div class="iv-s">${L.length ? `<button type="button" class="iv-cr" data-ivk>${IC.ico('chip_g')}<span><b>Craften</b><small>10 gleiche Seltenheit = 1 besserer Chip</small></span></button><div class="iv-g">${L.map(([k, n]) => `<button type="button" class="iv-i r-${D.items[k].r}${sel === k ? ' sel' : ''}" data-iv="${k}">${IC.ico(k)}<b>${esc(D.items[k].n)}</b>${n > 1 ? `<em>${n}</em>` : ''}</button>`).join('')}</div>` : `<div class="iv-e">${IC.gift('g')}<b>Noch keine Items</b><p>Im Casino sammelst du Chips. Jeder Chip bringt am Chip-Automaten ein Geschenk.</p><button type="button" class="btn prime" data-ivc>Zum Chip-Automaten</button></div>`}</div>
      ${it ? `<div class="iv-d r-${it.r}">${IC.ico(sel)}<div><span>${CN[it.r]}</span><b>${esc(it.n)}</b><p>${esc(it.d)}${it.fr ? `. Gilt bis ${pf(Math.min(1e8, Math.max(1e5, S.wag / 1000)))} Einsatz, je mehr du insgesamt setzt, desto höher` : ''}${sel === 'echo' && S.echo ? ` Jetzt wert: ${S.echo.c === 'b' ? fmtN(S.echo.n) + ' Bronze' : fmtN(S.echo.n / 1000) + ' ' + ({ s: 'Silber', g: 'Gold', d: 'Diamant' })[S.echo.c]}.` : ''}</p></div>${sel === 'splitter' ? `<button type="button" class="cta" data-spl${S.inv.splitter >= D.cf ? '' : ' disabled'}>${S.inv.splitter >= D.cf ? (n => `${n} Tree Shard${n > 1 ? 's' : ''} craften`)(Math.floor(S.inv.splitter / D.cf)) : `${S.inv.splitter} / ${D.cf} Splitter`}</button>` : `<button type="button" class="cta" data-use>${it.chip ? 'Einwerfen' : 'Benutzen'}</button>`}</div>` : ''}`;
    INV.querySelector('.iv-s').scrollTop = y;
  }
  /* 26.12.2026: 10 Items derselben Seltenheit → 1 Chip der nächsten Seltenheit */
  function craft() {
    const R = crR(), n = crSum(), y = (INV.querySelector('.iv-s') || {}).scrollTop || 0, L = Object.entries(S.inv).filter(([k, v]) => v > 0 && D.items[k] && crOk(k)).sort((a, b) => OR[D.items[a[0]].r] - OR[D.items[b[0]].r] || D.items[a[0]].n.localeCompare(D.items[b[0]].n)), to = R && D.nx[R], have = L.filter(([k]) => D.items[k].r === R).reduce((a, x) => a + x[1], 0);
    INV.innerHTML = `${top('Craften', '', '').replace('data-cwx', 'data-crx')}<p class="iv-h">Wähle 10 Items derselben Seltenheit</p>
      <div class="iv-s">${L.length ? `<div class="iv-g">${L.map(([k, v]) => { const c = cr[k] || 0, r = D.items[k].r; return `<button type="button" class="iv-i r-${r}${c ? ' sel' : ''}${R && R !== r ? ' off' : ''}" data-ck="${k}">${IC.ico(k)}<b>${esc(D.items[k].n)}</b><em>${c ? `${c} / ${v}` : v}</em></button>`; }).join('')}</div>` : '<div class="iv-e"><b>Keine Items zum Craften</b></div>'}</div>
      <div class="iv-d cr${to ? ' r-' + to : ''}">${IC.ico(to ? 'chip_' + to : 'chip')}<div><b>${to ? esc(D.items['chip_' + to].n) : 'Tippe Items an'}</b><div class="iv-10">${[...Array(D.cf)].map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></div><div class="iv-bs">${R && n < D.cf ? `<button type="button" class="btn" data-crf${have >= D.cf ? '' : ' disabled'}>${have >= D.cf ? 'Auffüllen' : `${have} / ${D.cf} da`}</button>` : ''}<button type="button" class="cta" data-crg${n === D.cf ? '' : ' disabled'}>Vercraften</button></div></div>`;
    INV.querySelector('.iv-s').scrollTop = y;
  }
  async function doCraft(body) {
    if (ub) return; ub = true; let r; try { r = await API.post('/api/inv/craft', body); } catch (e) { G.toast(e.message); ub = false; load(); return; } ub = false; cr = null; const sh = r.made === 'shard'; sel = sh ? null : 'chip_' + r.made; set(r.chip); if (!INV.hidden) inv();
    SFX.play('god'); SFX.play('impact'); if (navigator.vibrate) navigator.vibrate([30, 30, 60]); FX.burst(innerWidth / 2, innerHeight * .5, { n: 140, pal: r.made === 'g' ? 'gold' : 'rainbow', speed: 14 }); const o = document.createElement('div'); o.className = `iv-pop r-${sh ? 'e' : r.made}`; o.innerHTML = `${IC.ico(sh ? 'shard' : 'chip_' + r.made)}<b>${sh ? `+${body.shard} Tree Shard${body.shard > 1 ? 's' : ''}` : esc(D.items['chip_' + r.made].n)}</b>`; INV.appendChild(o); setTimeout(() => { o.classList.add('out'); setTimeout(() => o.remove(), 350); }, 1300);
  }
  INV.addEventListener('click', e => {
    if (e.target.closest('[data-ivk]')) { SFX.play('tap'); cr = {}; sel = null; inv(); return; } if (e.target.closest('[data-crx]')) { SFX.play('tap'); cr = null; inv(); return; }
    const ck = e.target.closest('[data-ck]'); if (ck) { const k = ck.dataset.ck, r = D.items[k].r, R = crR(); if (R && R !== r) { G.toast('Alle Items brauchen dieselbe Seltenheit'); return; } SFX.play('tap'); const c = cr[k] || 0; if (c >= S.inv[k] || crSum() >= D.cf) delete cr[k]; else cr[k] = c + 1; craft(); return; }
    if (e.target.closest('[data-crf]')) { SFX.play('tap'); const R = crR(); for (const [k, v] of Object.entries(S.inv).filter(([k, v]) => v > 0 && D.items[k] && crOk(k) && D.items[k].r === R).sort((a, b) => b[1] - a[1])) { const f = Math.min(v - (cr[k] || 0), D.cf - crSum()); if (f > 0) cr[k] = (cr[k] || 0) + f; } craft(); return; }
    if (e.target.closest('[data-crg]')) { doCraft({ items: cr }); return; } if (e.target.closest('[data-spl]')) { doCraft({ shard: Math.floor(S.inv.splitter / D.cf) }); return; }
    const i = e.target.closest('[data-iv]'); if (i) { SFX.play('tap'); sel = sel === i.dataset.iv ? null : i.dataset.iv; inv(); return; }
    if (e.target.closest('[data-use]')) { use(sel, e.target.closest('[data-use]')); return; } if (e.target.closest('[data-dig]')) { dig(); return; } if (e.target.closest('[data-ivc]')) { hide(INV); openCM(); }
  });
  /* Slot-Looks: eigenes Fenster, geöffnet aus Profil → Looks (im Inventar stehen nur Items) */
  B.equipAny = (t, k) => (t === 'fr' ? (k.startsWith('fr:') ? equip(k) : B.setFrame(k).then(() => { SFX.play('reveal2'); B.onChipState && B.onChipState(); }).catch(e => G.toast(e.message))) : t === 'sk' ? equip(k) : equipC(t, k)); B.cwin = { win, show, hide, top };
  let skT = 'sk'; // sk = Slot, wh = Glücksrad, gm = Automat
  function skins() {
    const sl = skT === 'sk', AL = sl ? D.skins : Object.keys(D.csk).filter(k => k.startsWith(skT + ':')), RR = sl ? D.skr : D.csk, act = sl ? S.skin || '' : S[skT === 'wh' ? 'wsk' : 'gsk'] || '', NM = k => (sl ? SKN[k] : CSN[k || skT + ':']), y = (SKW.querySelector('.iv-s') || {}).scrollTop || 0, n = AL.filter(own).length;
    SKW.innerHTML = `${top(sl ? 'Slot-Looks' : skT === 'wh' ? 'Glücksrad-Skins' : 'Automaten-Skins', `${n} / ${AL.length}`, '')}<div class="iv-s"><div class="iv-g sk">${['', ...AL].map(k => { const ok = !k || own(k), on = act === k; return `<button type="button" class="iv-i r-${k ? RR[k] : 'c'}${on ? ' sel' : ''}${ok ? '' : ' off q'}" data-sk="${k}"${ok ? '' : ` data-r="${RR[k]}" aria-disabled="true"`}>${ok ? IC.ico(sl ? 'sk:' + k : k || skT + ':') : '<span class="lk-q">?</span>'}<b>${ok ? NM(k) : '???'}</b><small>${on ? 'Angelegt' : ok ? 'Anlegen' : CN[RR[k]]}</small>${sl || !k ? '' : `<small class="bst">Seltene Treffer ×${bst(k)}</small>`}</button>`; }).join('')}</div></div>`;
    SKW.querySelector('.iv-s').scrollTop = y;
  }
  SKW.addEventListener('click', e => { const s = e.target.closest('[data-sk]'); if (!s) return; if (s.classList.contains('off')) { G.toast(`Diesen Look gibt es im Chip-Automaten: ${CN[s.dataset.r]}`); return; } if (skT === 'sk') equip(s.dataset.sk); else equipC(skT, s.dataset.sk); });
  async function equipC(t, k) { try { const r = await API.post('/api/chip/skin', { t, k }); S[t === 'wh' ? 'wsk' : 'gsk'] = r.skin; await setCs(); if (!r.skin && B.csRedraw) B.csRedraw(); SFX.play('reveal2'); G.toast(`${CST[t]}: ${CSN[k || t + ':']}`); if (!SKW.hidden) skins(); B.onChipState && B.onChipState(); } catch (e) { G.toast(e.message); } }
  async function equip(k) { if (!S) return; if (k.startsWith('fr:')) { try { await B.setFrame(k); SFX.play('reveal2'); G.toast(`Rahmen: ${CSN[k]}`); B.onChipState && B.onChipState(); } catch (e) { G.toast(e.message); } return; } if (/^(wh|gm):/.test(k)) return equipC(k.slice(0, 2), k); try { const r = await API.post('/api/chip/skin', { k }); S.skin = r.skin; setSk(r.skin); SFX.play('reveal2'); G.toast(`Slot: ${SKN[k]}`); if (!SKW.hidden) skins(); B.onChipState && B.onChipState(); } catch (e) { G.toast(e.message); } }
  B.equipSkin = equip; B.openSkins = async (t = 'sk') => { if (!S) await load(); if (!S) return; skT = t; skins(); show(SKW); };
  let ub = false;
  async function use(k, btn) {
    if (ub || !k) return; if (D.items[k].chip) { if (busy) return; hide(INV); await openCM(); play(D.items[k].chip); return; } ub = true; if (btn) btn.disabled = true; let r; try { r = await API.post('/api/inv/use', { k }); } catch (e) { G.toast(e.message); ub = false; if (btn) btn.disabled = false; return; }
    ub = false; if (r.me) G.setMe(r.me); set(r.chip); if (r.cd && r.cd[r.card]) { const c = G.S.col; c[r.card] = (c[r.card] || 0) + (c === r.col ? 0 : 0); }
    done(k, r); if (k === 'umschlag' && B.promoLoad) B.promoLoad(); if (k === 'goldumschlag' && B.goldRefresh) B.goldRefresh(); if (['schwarzmarkt', 'zeitmaschine'].includes(k) && window.ECON) ECON.load(); G.renderHome && G.renderHome();
  }
  async function dig() { try { const r = await API.post('/api/inv/dig'); set(r.chip); done('kapsel', r); } catch (e) { G.toast(e.message); } }
  function done(k, r) { // was ist passiert?
    const it = D.items[k]; if (r.msg === 'aktiv') { SFX.play('reveal2'); G.toast(`${it.n} ist aktiv`); const x = INV.querySelector('.iv-a'); if (x) FX.burst(innerWidth / 2, x.getBoundingClientRect().top + 30, { n: 40, pal: 'gold', speed: 7 }); return; }
    const s = B.sheet('ivDone'), got = r.got || []; SFX.play(got.length || r.card ? 'reveal3' : 'reveal2');
    s.body.innerHTML = `<div class="iv-dn">${r.card ? `<div class="iv-cd">${G.draw(B.cardOf(r.card), '')}</div>` : got.length ? '' : IC.ico(k)}<h3>${esc(r.msg)}</h3>${got.length ? `<div class="iv-g">${got.map(g => `<div class="iv-i r-${D.items[g.k].r}">${IC.ico(g.k)}<b>${esc(D.items[g.k].n)}</b></div>`).join('')}</div>` : ''}<button type="button" class="btn wide prime" data-close>Okay</button></div>`; s.hidden = false;
    if (got.length || r.card) FX.burst(innerWidth / 2, innerHeight * .45, { n: 120, pal: 'gold', speed: 13 });
  }

  /* ================= Casino-Tree ================= */
  const RK2 = { p1: 1, p2: 2, p3: 3, p4: 4, s1: 5, x1: 6, s2: 7, s3: 8, s4: 9, x2: 10, s5: 11, x3: 12, x5: 13, x4: 14, d1: 15, k1: 18, k2: 18, u1: 20, u2: 20, c1: 8, c2: 11, c3: 12, c4: 15 }, base = id => (id > 500000 ? id - 500000 : id > 1000 && id < 10000 ? id - 1000 : id);
  const rk = id => { const b = base(+id), c = B.cardOf(b) || {}; return c.lim > 0 ? 20 : c.rarity === 'd1' && b > 20000 ? 16 : RK2[c.rarity] || 1; };
  const RN = { 5: '★', 7: '★★', 8: '★★★', 10: '✦✦', 11: 'Gold', 12: '✦✦✦', 13: 'Weihnachten', 14: 'Promo', 15: 'Design', 16: 'Spezial', 18: 'Krone' };
  const X = v => '×' + fmtN(v).replace(/(\d),(\d+)/, '$1,$2'), dec = v => '×' + v.toLocaleString('de-DE');
  const AT = { m1k: [() => '1.000 Packs auf einmal kaufen' + (B.vip && B.vip() ? ', hast du schon' : ', bei jeder Pack-Sorte'), () => '1.000 Packs', 'Packs', 'box'], p: [v => `${dec(v)} Gewinn am Slot`, dec, 'Slot', 'slot'], l: [v => `${dec(v)} Glück im Casino`, dec, 'Glück', 'luck'], f: [v => (v >= 100 ? 'Freispiele bei jedem Dreh' : `+${v.toLocaleString('de-DE')} % Chance auf Freispiele je Dreh`), v => (v >= 100 ? 'immer' : v.toLocaleString('de-DE') + ' %'), 'Freispiele', 'fs'], w: [v => `${dec(v)} Gewinn am Glücksrad`, dec, 'Rad', 'wheel'], g: [v => `${dec(v)} Gewinn am Automaten`, dec, 'Automat', 'gum'], k: [v => `${dec(v)} Gewinn beim Poker`, dec, 'Poker', 'poker'],
    e: [v => `${dec(v)} Chip-EP`, dec, 'Chip-EP', 'chip'], r: [v => `${v} % Einsatz zurück bei einer Niete`, v => v + ' %', 'Schutz', 'back'], b: [v => `Bonus-Kauf ${v} % günstiger`, v => '−' + v + ' %', 'Bonus', 'buy'], c: [v => `${v} % Chance, dass ein Item doppelt kommt`, v => v + ' %', 'Doppelt', 'dbl'], x: [v => `Items mit mehreren Anwendungen halten länger (Stufe ${v})`, v => 'Stufe ' + v, 'Haltbar', 'long'],
    cap: [v => `Auto-Öffner fasst ${v}-mal so viele Packs`, dec, 'Platz', 'box'], spd: [v => `Auto-Öffner ist ${v}-mal so schnell`, dec, 'Tempo', 'fast'], q: [v => `Auto-Öffner behält ${v} % mehr gute Karten`, v => '+' + v + ' %', 'Qualität', 'gem'], lk: [v => `Auto-Öffner zieht die beste Karte ${v}-mal, die seltenste zählt`, dec, 'Glück', 'luck'], bulk: [() => 'Doppelte ◆-Karten laufen beim Abholen automatisch durchs Premium-Rad. Du sammelst nur noch die Coins ein', () => 'Auto-Rad', 'Rad', 'wheel'],
    e2: [v => `${dec(v)} Chip-EP zusätzlich`, dec, 'Chip-EP', 'chip'], c2: [v => `+${v} % Chance auf doppelte Items`, v => '+' + v + ' %', 'Doppelt', 'dbl'], hi: [v => `${dec(v)} Chance auf epische und legendäre Geschenke`, dec, 'Geschenke', 'gift'], ms: [v => `Mindestens ${v} Tree Shards pro Fund`, v => 'min. ' + v, 'Shards', 'shard'],
    gs: [() => `Pfandhaus kauft doppelte schlecht gegradete Karten automatisch, gerade für ${pct1()} % vom Richtwert`, () => pct1() + ' %', 'Verkauf', 'tag'], vh: [v => `Vitrine sammelt bis zu ${v * 24} Stunden`, v => v * 24 + ' Std', 'Vitrine', 'vit'], zi: [v => `${v.toLocaleString('de-DE')} % Zinsen am Tag auf dein Bronze, höchstens ${pf(ziCap())}`, v => v.toLocaleString('de-DE') + ' %', 'Zinsen', 'bank'], tr: [v => `Händler: ${v} Tausch${v > 1 ? 'e' : ''} mehr je Angebot`, v => '+' + v, 'Tausche', 'swap'], rf: [() => 'Auto-Öffner füllt sich nach dem Abholen selbst wieder auf', () => 'Auto', 'Nachfüllen', 'box'],
    sf: [v => `${dec(v)} Chance auf Super-Freispiele`, dec, 'Super', 'fs'], my: [v => `${dec(v)} Chance auf mythische Geschenke`, dec, 'Mythisch', 'gift'], s5: [v => `${v} % der Super-Freispiele starten mit 5 Scattern`, v => v + ' %', '5 Scatter', 'fs'], mm: [v => `Super-Freispiele: Multiplikator mindestens ${v}`, v => 'min. ' + v, 'Multi', 'gem'],
    vit: [v => `${dec(v)} Vitrine-Einkommen`, dec, 'Vitrine', 'vit'], qs: [v => `${dec(v)} beim Schnellverkauf`, dec, 'Verkauf', 'tag'], gr: [v => `Jedes Grading wird ${v}-mal gewürfelt, die beste Note zählt`, dec, 'Grading', 'grade'], gm: [v => `Grading nie unter ${v}`, v => '≥ ' + v, 'Note', 'grade'] };
  const pfB = () => D.cb.find(b => b.k === 'pf').ab.slice(0, Math.max(1, S.br.pf | 0)).reduce((a, x) => x.gs || a, 10), pct1 = () => (pfB() + S.lvl * .35).toLocaleString('de-DE', { maximumFractionDigits: 1 }), ziCap = () => Math.round(5e7 * (1 + S.lvl * S.lvl / 50));
  const PI = { bank: '<path d="M4 9l8-5 8 5zM6 11v6M10 11v6M14 11v6M18 11v6M4 20h16"/>', swap: '<path d="M4 9h13M13 5l4 4-4 4M20 15H7M11 11l-4 4 4 4"/>', slot: '<rect x="3.500" y="6" width="17" height="12" rx="2.500"/><path d="M9.200 6v12M14.800 6v12M20.500 9.500h2"/>', luck: '<path d="M12 12c-1-5-7-6-7-2.500S9 13 12 12c-5 1-6 7-2.500 7S13 15 12 12c1 5 7 6 7 2.500S15 11 12 12c5-1 6-7 2.500-7S11 9 12 12z"/>', fs: '<path d="M12 3.500l2.500 5.200 5.700.700-4.200 3.900 1.100 5.700L12 16.200 6.900 19l1.100-5.700-4.200-3.900 5.700-.700z"/>', wheel: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17M3.500 12h17M6 6l12 12M18 6 6 18"/>', gum: '<circle cx="12" cy="9" r="6"/><path d="M8 14.500 7 20.500h10l-1-6M10.500 18h3"/>', poker: '<path d="M12 4c-4 4-7 6-7 9a3.500 3.500 0 0 0 6 2.300L10 20h4l-1-4.700A3.500 3.500 0 0 0 19 13c0-3-3-5-7-9z"/>',
    chip: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/><path d="M12 3.500V8M12 16v4.500M3.500 12H8M16 12h4.500"/>', back: '<path d="M12 3 5 6v5c0 4.500 3 8 7 10 4-2 7-5.500 7-10V6zM9 12l2.200 2.200L15.500 10"/>', buy: '<path d="M4 12V5h7l9 9-7 7z"/><path d="M8 8.500v.100"/>', dbl: '<rect x="4" y="8" width="11" height="11" rx="2"/><path d="M8.500 5H18a2 2 0 0 1 2 2v9"/>', long: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>', box: '<path d="M4 8l8-4.500L20 8v8.500L12 21l-8-4.500zM4 8l8 4.500L20 8M12 12.500V21"/>', fast: '<path d="M13 3 5 13.500h6L10 21l8-10.500h-6z"/>', gem: '<path d="M6 4h12l3 5-9 11L3 9zM3 9h18"/>', gift: '<path d="M5 11h14v9H5zM4 7.500h16V11H4zM12 7.500V20M12 7.500c-4 0-5-4-2.500-4s2.500 4 2.500 4 0-4 2.500-4 1.500 4-2.500 4z"/>', shard: '<path d="M12 2.500 17 8l-1.500 11L12 21.500 8.500 19 7 8zM12 2.500V21M7 8l5 2 5-2"/>', vit: '<path d="M4 9l8-5 8 5M6 9v9M10 9v9M14 9v9M18 9v9M4 20h16"/>', tag: '<path d="M4 12V5h7l9 9-7 7zM8 8.500v.100"/>', grade: '<rect x="5" y="3.500" width="14" height="17" rx="2"/><path d="M5 8h14M9 12h6v5H9z"/>', lock: '<rect x="6" y="11" width="12" height="9" rx="2.500"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>' };
  const LV = D.ct.length, STEP = 104, HT = LV * STEP + 250, VW = 390;
  const ZN = [['Hinterzimmer', '#241318'], ['Spielhalle', '#0f2030'], ['Salon', '#2a1036'], ['Tresorraum', '#2a2210'], ['Penthouse', '#0d2a2c'], ['Kosmos', '#12092c']];
  const xy = i => [VW / 2 + Math.sin(i * .62) * 62, HT - 130 - i * STEP]; // Stamm schlängelt sich nach oben
  const bXY = (b, j) => { const side = ['chip', 'pf', 'myth'].includes(b.k) ? 1 : -1, [, y0] = xy(b.at - 1), n = b.ab.length; return [VW / 2 + side * (128 + (j % 2) * 26), y0 - 62 - j * 78 - (n < 7 ? 6 : 0)]; };
  const brOpen = b => (b.sk ? D.skins.some(k => 'gm'.includes(D.skr[k]) && own(k)) : S.lvl >= b.at);
  let nd = null; // gewählter Knoten: ['m', i] oder [Abzweigung, j]
  const nk = (s, i) => (s === 'm' ? D.ct[i] : D.cb.find(b => b.k === s).ab[i]), nCost = (s, i) => { if (s === 'm') return D.cost[i]; const b = D.cb.find(q => q.k === s); return { sh: b.sh[i], rk: b.rk[i], gr: 10 }; }, nLvl = s => (s === 'm' ? S.lvl : S.br[s] | 0);
  let tSig = '';
  function treeSVG() {
    const pts = [...Array(LV)].map((_, i) => xy(i)), path = (P, y0) => P.reduce((a, [x, y], i) => a + (i ? ` C ${P[i - 1][0]} ${P[i - 1][1] - STEP * .5}, ${x} ${y + STEP * .5}, ${x} ${y}` : `M ${x} ${y0} C ${x} ${y0 - 40}, ${x} ${y + 50}, ${x} ${y}`), '');
    const ico = (o, cl) => { const [k, v] = Object.entries(o)[Object.keys(o).length > 3 ? 0 : 0], a = AT[k]; return [PI[a[3]], a[1](v), a[2]]; };
    const node = (s, i, x, y) => { const on = i < nLvl(s), nx = i === nLvl(s) && (s === 'm' || brOpen(D.cb.find(b => b.k === s))), big = s === 'm' ? (i + 1) % 10 === 0 || i === 59 : i === D.cb.find(b => b.k === s).ab.length - 1, r = big ? 33 : 26, [p, v] = ico(nk(s, i)), q = nd && nd[0] === s && nd[1] === i, wd = Math.max(46, v.length * 8.600 + 14);
      return `<g class="cn ${on ? 'on' : nx ? 'nx' : 'off'}${q ? ' sel' : ''}${s === 'm' ? '' : ' br'}" data-cn="${s}:${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${nx ? `<circle class="pul" r="${r + 8}"/>` : ''}<circle class="rm" r="${r}"/>${[0, 45, 90, 135].map(a => `<path class="nt" d="M0 ${-r + 1}V${-r + 6}M0 ${r - 1}V${r - 6}" transform="rotate(${a + 22.5})"/>`).join('')}<circle class="cfc" r="${r - 7}"/><g class="pi" transform="translate(${big ? -15 : -12} ${big ? -15 : -12}) scale(${big ? 1.25 : 1})">${p}</g><g transform="translate(0 ${r + 7})"><rect class="clb" x="${-wd / 2}" y="-10" width="${wd}" height="20" rx="10"/><text y="5">${v}</text></g>${s === 'm' && !on ? `<text class="cno" x="${x > VW / 2 ? -r - 8 : r + 8}" y="5" style="text-anchor:${x > VW / 2 ? 'end' : 'start'}">${i + 1}</text>` : ''}</g>`; };
    const cx = (x, y, s, a, on) => `<g class="cx${on ? ' on' : ''}" transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path class="a" d="M-13 16-22-8-18-24-9-14-6 16zM8 16 10-18 19-30 25-12 17 16z"/><path class="v" d="M-18-24-15-6-10 16M19-30 18-8 13 16"/><path class="a" d="M0-58 13-34 9 16-9 16-13-34z"/><path class="b" d="M0-58 13-34 9 16 3 16 2-28z"/><path class="v" d="M0-57 2-28 0 16M-13-34 2-28 13-34"/></g>`;
    const cr = [...Array(26)].map((_, j) => { const y = HT - 180 - j * (HT - 320) / 26, L = j % 2, i = Math.floor((HT - 130 - y) / STEP); return cx(L ? -4 : VW + 4, y, .95 + (j * 7 % 5) * .2, L ? 62 + (j * 13 % 30) : -62 - (j * 11 % 30), i < S.lvl); }).join('');
    return `<svg class="ct" viewBox="0 0 ${VW} ${HT}" role="img" aria-label="Casino-Tree"><defs><linearGradient id="ctz" x1="0" y1="1" x2="0" y2="0">${ZN.map(([, c], i) => `<stop offset="${(i + .1) / 6}" stop-color="${c}"/><stop offset="${(i + .75) / 6}" stop-color="${c}"/>`).join('')}</linearGradient></defs><rect x="-600" width="1600" height="${HT}" fill="url(#ctz)"/>
      ${ZN.map(([n], i) => { const y = HT - 130 - i * 10 * STEP + 58; return `<g class="zn">${i ? `<path d="M0 ${y}H${VW}"/>` : ''}<text x="16" y="${y + (i ? -12 : 40)}">${n}</text></g>`; }).join('')}
      ${cr}<path class="tk0" d="${path(pts, HT)}"/><path class="tk1" d="${path(pts, HT)}"/>${S.lvl ? `<path class="tk2" d="${path(pts.slice(0, S.lvl), HT)}"/><path class="tk3" d="${path(pts.slice(0, S.lvl), HT)}"/>` : ''}
      ${D.cb.map(b => { const a = xy(b.at - 1), P = b.ab.map((_, j) => bXY(b, j)), l = nLvl(b.k), dr = Q => `M${a[0]} ${a[1]} C ${a[0]} ${a[1] - 30}, ${Q[0][0]} ${Q[0][1] + 46}, ${Q[0][0]} ${Q[0][1]}` + Q.slice(1).map(q => ` L ${q[0]} ${q[1]}`).join(''), t = P[P.length - 1]; return `<path class="bk0" d="${dr(P)}"/>${l ? `<path class="bk1" d="${dr(P.slice(0, l))}"/>` : ''}<g class="bt" transform="translate(${Math.max(66, Math.min(VW - 66, t[0]))} ${t[1] - 56})"><rect x="-62" y="-14" width="124" height="28" rx="14"/><text y="5.500">${b.n}</text></g>${P.map((p, j) => node(b.k, j, ...p)).join('')}`; }).join('')}
      ${pts.map((p, i) => node('m', i, ...p)).join('')}</svg>`;
  }
  function tree(jump) {
    const lim = S.need || D.wag, nm = lim / 1e6, pct = Math.min(1, S.wag / lim); /* nicht nd nennen: das ist der gewählte Knoten */
    if (!S.op) { tSig = ''; TR.innerHTML = `${top('Casino-Tree', '', `<span class="iv-w">${IC.ico('shard')}<b>${fmtN(S.sh)}</b></span>`)}<div class="ct-lock"><div class="cl-cr">${IC.ico('shard')}</div><h3>${pct >= 1 ? 'Du bist drin' : 'Noch verschlossen'}</h3><p>${pct >= 1 ? 'Der Casino-Tree hat 60 Level und fünf Abzweigungen.' : `Setze insgesamt ${nm} Mio Bronze oder ${nm} Silber am Slot.`}</p><div class="cl-b"><i style="width:${(pct * 100).toFixed(2)}%"></i></div><small>${pf(S.wag)} / ${nm} Mio gesetzt</small><button type="button" class="cta" data-cto${pct >= 1 ? '' : ' disabled'}>Freischalten</button></div>`; return; }
    if (!nd) nd = ['m', Math.min(LV - 1, S.lvl)]; const [s, i] = nd, lv = nLvl(s), b = s === 'm' ? null : D.cb.find(q => q.k === s), done = i < lv, next = i === lv && (!b || brOpen(b)), C = nCost(s, i), o = nk(s, i), k0 = Object.keys(o)[0], sg = `${S.own.length}|${S.lvl}|${JSON.stringify(S.br)}|${nd}`;
    if (!TR.querySelector('.ct')) { jump = true; TR.innerHTML = `${top('Casino-Tree', ' ', `<span class="iv-w">${IC.ico('shard')}<b class="ct-sh"></b></span>`)}<div class="ct-s"></div><div class="ct-i"></div>`; }
    const sc = TR.querySelector('.ct-s'), y = sc.scrollTop; if (sg !== tSig) { tSig = sg; sc.innerHTML = treeSVG(); sc.scrollTop = y; } TR.querySelector('.cw-top small').textContent = `Level ${S.lvl} / ${LV}`; TR.querySelector('.ct-sh').textContent = fmtN(S.sh);
    const all = Object.keys(o).length > 4, txt = all ? ['×10.000 Gewinn in jedem Casino-Spiel', '×1.000 Glück und Freispiele bei jedem Dreh'] : Object.entries(o).map(([k, v]) => AT[k][0](v)), en = S.sh >= C.sh;
    TR.querySelector('.ct-i').innerHTML = `<div class="ci-t"><span class="ci-ic${done ? ' on' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${PI[AT[k0][3]]}</svg></span><div><b>${txt.join('<br>')}</b><small>${b ? `${b.n} · Stufe ${i + 1}` : `Level ${i + 1}`} · ${done ? 'freigeschaltet' : next ? 'als Nächstes' : b && !brOpen(b) ? (b.sk ? 'öffnet sich mit deinem ersten legendären Slot-Look' : `ab Level ${b.at}`) : 'noch gesperrt'}${b ? ' · kein Muss' : ''}</small></div></div>
      ${done ? '' : `<div class="ci-c"><span class="${en ? '' : 'no'}">${IC.ico('shard')}${C.sh} Shard${C.sh > 1 ? 's' : ''}</span><span>${C.rk >= 18 ? RN[C.rk] : 'ab ' + RN[C.rk]}</span><span>${C.gr >= 11 ? 'ALL WHITE' : 'PSA 10+'}</span></div>`}${done && b && (o.gs || o.rf || o.bulk) ? autoRow(o.gs ? 'gs' : o.rf ? 'rf' : 'bulk') : ''}${next ? `<button type="button" class="cta" data-ctu${en ? '' : ' disabled'}>${en ? 'Karte einsetzen' : `${C.sh - S.sh} Shard${C.sh - S.sh > 1 ? 's fehlen' : ' fehlt'}`}</button>` : ''}`;
    if (jump) requestAnimationFrame(() => { const q = sc.querySelector('.ct').getBoundingClientRect().width / VW; sc.scrollTop = Math.max(0, xy(Math.min(LV - 1, S.lvl))[1] * q - sc.clientHeight * .55); });
  }
  /* Automatiken: an/aus je Gerät. Der Verkauf ist aus, bis man ihn selbst einschaltet */
  const AU = { gs: false, max: 6, rf: true, bulk: true }; try { Object.assign(AU, JSON.parse(localStorage.getItem('tcg.cauto') || '{}')); } catch { /* egal */ }
  const saveAU = () => { try { localStorage.setItem('tcg.cauto', JSON.stringify(AU)); } catch { /* egal */ } };
  const has = k => !!(S && S.op && D.cb.some(b => b.ab.slice(0, S.br[b.k] | 0).some(x => x[k])));
  B.cAuto = k => has(k) && AU[k];
  const autoRow = k => `<label class="ci-a"><span>${k === 'gs' ? 'Automatisch verkaufen' : k === 'rf' ? 'Automatisch nachfüllen' : 'Bulk automatisch ins Premium-Rad'}</span><input type="checkbox" class="tgl" data-au="${k}"${AU[k] ? ' checked' : ''}></label>${k === 'gs' ? `<div class="ci-m"><span>Bis Note</span>${[4, 5, 6, 7, 8].map(n => `<button type="button" class="${AU.max === n ? 'on' : ''}" data-am="${n}">${n}</button>`).join('')}</div><small class="ci-n">Von jeder Karte bleibt das beste Exemplar. Vitrine, First Editions und 1 von X werden nie verkauft.</small>` : ''}`;
  TR.addEventListener('change', e => { const a = e.target.closest('[data-au]'); if (!a) return; AU[a.dataset.au] = a.checked; saveAU(); SFX.play('tap'); if (a.dataset.au === 'gs' && a.checked) pawn(); });
  TR.addEventListener('click', e => { const m = e.target.closest('[data-am]'); if (!m) return; AU.max = +m.dataset.am; saveAU(); SFX.play('tap'); tree(); if (AU.gs) pawn(); });
  let pw = false;
  async function pawn(list) { // nur fragen, wenn wirklich etwas zu verkaufen ist
    if (pw || !B.cAuto('gs')) return; const L = (list || (B.gradedDone && B.gradedDone()) || []).filter(g => g.status === 'done' && g.grade), sc = new Set((G.S.showcase || []).map(String)), sn = new Set();
    if (!L.sort((a, b) => b.grade - a.grade).some(g => { if (!sn.has(g.card)) { sn.add(g.card); return false; } return g.grade <= AU.max && !sc.has('g' + g.id) && base(g.card) === g.card; })) return;
    pw = true; try { const r = await API.post('/api/pawn', { max: AU.max }); if (r.n) { SFX.play('coin'); G.toast(`Pfandhaus: ${r.n} Karte${r.n > 1 ? 'n' : ''} verkauft, +${fmtN(r.sum)} Bronze`); if (B.loadGrading) B.loadGrading(); } } catch { /* nächstes Mal */ } setTimeout(() => { pw = false; }, 4000);
  }
  const pG = API.get; API.get = async (...a) => { const r = await pG(...a); if (a[0] === '/api/grading' && r && r.list) setTimeout(() => pawn([...r.list]), 700); return r; };
  B.openCTree = async () => { SFX.play('tap'); if (!S) await load(); if (!S) return; nd = null; tSig = ''; TR.innerHTML = ''; show(TR); tree(true); load(); };
  TR.addEventListener('click', async e => {
    const n = e.target.closest('[data-cn]'); if (n) { const [s, i] = n.dataset.cn.split(':'); nd = [s, +i]; SFX.play('tap'); tree(); return; }
    const o = e.target.closest('[data-cto]'); if (o) { o.disabled = true; try { const r = await API.post('/api/ctree/open'); nd = null; set(r.chip); tree(true); SFX.play('god'); FX.burst(innerWidth / 2, innerHeight * .4, { n: 200, pal: 'gold', speed: 16 }); G.toast('Der Casino-Tree ist frei'); } catch (er) { G.toast(er.message); o.disabled = false; } return; }
    const u = e.target.closest('[data-ctu]'); if (u) pick(u);
  });
  async function pick(btn) {
    const [s, i] = nd, C = nCost(s, i); let L = B.gradedDone && B.gradedDone(); if (!L || !L.length) { const r = await B.act(btn, () => API.get('/api/grading')); if (!r) return; L = r.list; }
    const sc = new Set((G.S.showcase || []).map(String)), ok = L.filter(g => g.status === 'done' && !sc.has('g' + g.id) && rk(g.card) >= C.rk && (g.grade >= C.gr || (C.gr >= 11 && g.grade >= 10 && rk(g.card) >= 20))).sort((a, b) => rk(a.card) - rk(b.card) || a.grade - b.grade);
    const sh = B.sheet('ctPick'); sh.body.innerHTML = `<h3>Karte einsetzen</h3><p class="abx-info">${C.rk >= 18 ? 'Krone oder seltener' : `Ab ${RN[C.rk]}`}, ${C.gr >= 11 ? 'ALL WHITE (oder eine 1-von-X-Karte mit PSA 10)' : 'PSA 10 oder ALL WHITE'}. Die Karte und ${C.sh} Shard${C.sh > 1 ? 's' : ''} sind danach weg. Zweimal tippen.</p>${ok.length ? '<div class="xpt-pick"></div>' : '<p class="empty-note">Keine passende Karte (nicht in der Vitrine, nicht auf dem Markt).</p>'}`; sh.hidden = false;
    const bx = sh.body.querySelector('.xpt-pick'); const run = a => { if (!bx || !bx.isConnected || a >= ok.length) return; bx.insertAdjacentHTML('beforeend', ok.slice(a, a + 12).map(g => `<button type="button" class="xpt-g" data-cg="${g.id}">${B.slab ? B.slab(g, 'mini') : G.draw(B.cardOf(g.card), 'mini')}</button>`).join('')); requestAnimationFrame(() => run(a + 12)); }; run(0);
    let arm = null; sh.body.onclick = async e => { const b = e.target.closest('[data-cg]'); if (!b || b.disabled) return; if (arm !== b) { if (arm) arm.classList.remove('armed'); arm = b; b.classList.add('armed'); SFX.play('tap'); return; } b.disabled = true;
      try { const r = await API.post('/api/ctree', { g: +b.dataset.cg, ...(s === 'm' ? {} : { br: s }) }); if (B.loadGrading) B.loadGrading(); sh.hidden = true; nd = s === 'm' ? ['m', Math.min(LV - 1, r.up)] : [s, Math.min(r.up, D.cb.find(q => q.k === s).ab.length - 1)]; set(r.chip); SFX.play('god'); SFX.play('impact'); FX.burst(innerWidth / 2, innerHeight * .45, { n: 160, pal: 'gold', speed: 15 }); if (s === 'fab' && window.ECON) ECON.load(true); G.toast(s === 'm' ? `Casino-Level ${r.up}` : `${D.cb.find(q => q.k === s).n} Stufe ${r.up}`); } catch (er) { b.disabled = false; G.toast(er.message); } };
  }
  /* Kachel im XP-Bereich neben „Experte“ */
  B.ctTile = () => { if (!S) return ''; const p = S.op ? S.lvl / LV * 100 : Math.min(100, S.wag / (S.need || D.wag) * 100); return `<button type="button" class="xp-t ct-tile${S.op ? '' : ' lock'}" data-ctree style="--c:#e0283f;--p:${p.toFixed(1)}"><span class="xr">${S.op ? `<b>${S.lvl}</b>` : `<svg class="li-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PI.lock}</svg>`}</span><b>Casino</b><small>${S.op ? `${S.lvl} / ${LV}` : p >= 100 ? 'freischaltbar' : `${pf(S.wag)} / ${(S.need || D.wag) / 1e6} Mio`}</small></button>`; };
  addEventListener('click', e => { if (e.target.closest('[data-ctree]')) { e.stopPropagation(); e.preventDefault(); B.openCTree(); } }, true);
})();
