/* 24.12.2026: Kurze Führung statt Neuigkeiten-Liste. Zeigt nur, was seit dem letzten Besuch dazukam (d = Datum), die wichtigen Sachen (core) jedem einmal.
   Stand je Spieler auf dem Server: /api/flags → tour (Zeitpunkt der letzten Führung), /api/me → last (letzter Besuch davor). Neue Station = neuer Eintrag in ST mit Datum. */
(function () {
  const B = window.BETA, G = window.G, $ = B.$, esc = B.esc, H = document.documentElement, wait = ms => new Promise(r => setTimeout(r, ms)), D = s => Date.parse(s + '+01:00');
  const q = s => document.querySelector(s), tap = s => { const e = q(s); if (e) e.click(); return !!e; }, view = v => { if (H.dataset.view !== v) tap(`.tabs button[data-v="${v}"]`); };
  const prof = t => async () => { view('profile'); await wait(120); tap(`#pfSeg [data-pf="${t}"]`); }, mark = (t, c) => async () => { view('market'); await wait(120); tap(`[data-top="${t}"]`); if (c) { await wait(80); tap(`[data-cs="${c}"]`); } };
  const home = k => async () => { view('home'); await wait(120); tap(`#hmSeg [data-hm="${k}"]`); };
  const NEU = D('2026-12-24T03:00'), REL = D('2026-12-27T00:37'); // REL = Freigabe 1.40: diese Stationen bekommt jeder einmal
  const ST = [
    { id: 'xp', core: 1, d: D('2026-12-20T22:55'), t: 'Level und XP-Tree', go: prof('x'), el: '#xpView .xp-tiers', li: ['Packs, Grading, Verkäufe und Tausche geben XP', 'Jedes Level bringt 1 Skillpunkt', 'Damit holst du Fähigkeiten: mehr Coins, mehr Glück, besserer Auto-Öffner'] },
    { id: 'vit', core: 1, d: D('2026-12-16T08:55'), t: 'Vitrine: Geld im Schlaf', go: prof('v'), el: '#vitBar', li: ['Stell bis zu 9 Karten rein, sie verdienen jeden Tag Coins', 'Je seltener die Karte und je besser die Note, desto mehr', 'Sammelt 24 Stunden lang, dann abholen'] },
    { id: 'geld', core: 1, d: NEU, t: 'So machst du Geld', go: mark('casino', 'wheel'), el: '#csView .wh-cards', li: ['Doppelte Karten ins Glücksrad werfen', 'Neu: Autofill nimmt alle Doppelten der Seltenheiten, die du antippst', 'Dazu Vitrine, Markt und der Händler'] },
    { id: 'abx', d: D('2026-12-20T22:55'), t: 'Auto-Öffner', go: home('a'), el: '#hmSeg [data-hm="a"]', li: ['Packs einlegen, er öffnet sie von selbst', 'Läuft weiter, auch wenn die App zu ist', 'Mit Skillpunkten wird er schneller und größer'] },
    { id: 'trader', d: D('2026-12-20T22:55'), t: 'Händler', go: mark('trader'), el: '#csSeg [data-top="trader"]', li: ['Tauscht Bronze, Silber, Gold und Diamant', 'Kurse und Ware wechseln, reinschauen lohnt sich', 'Der erste Rang kostet 1 Mio Bronze'] },
    { id: 'auk', d: D('2026-12-23T20:00'), t: 'Auktionen', go: mark('market'), el: '#mkKind [data-kind="1"]', li: ['Karte mit Mindestgebot und Laufzeit einstellen', 'Das höchste Gebot gewinnt', 'Überboten? Deine Coins sind sofort zurück'] },
    { id: 'gen', d: D('2026-12-17T12:00'), t: 'Neue Generationen', go: home('p'), el: '#lkGen', li: ['Hier wechselst du die Generation', 'Gen 2 ist frei mit einer Krone oder dem ganzen Album samt allen Promos', 'Eigene Karten und eigene Gold-Packs'] },
    { id: 'chip', core: 1, d: REL, t: 'Slot-Chips', go: mark('casino', 'slot'), el: '#chFab', li: ['Jedes Casino-Spiel füllt den Ring, ein voller Ring ist 1 Chip', 'Gekaufte Freispiele füllen ihn besonders schnell', 'Hier tippen und bis zu 5 Chips auf einmal einwerfen'] },
    { id: 'inv', core: 1, d: REL, t: 'Items', go: home('p'), el: '#invBtn', li: ['Alle Items liegen hier im Beutel, antippen und benutzen', '10 Items einer Seltenheit ergeben beim Craften einen besseren Chip', '10 Shard-Splitter ergeben einen Tree Shard'] },
    { id: 'look', core: 1, d: REL, t: 'Slot-Looks', go: prof('l'), el: '#pfLooks [data-lo="sk"]', li: ['Hier wechselst du das Aussehen vom Slot', 'Looks gibt es im Chip-Automaten, von gewöhnlich bis mythisch', 'Mit legendären und mythischen Looks gibt es ab 4 Scattern Super-Freispiele'] },
    { id: 'prof', core: 1, d: REL, t: 'Dein Profil-Look', go: prof('l'), el: '#pfLooks .lo-a', li: ['Dein Spielhintergrund ist auch der Hintergrund von deinem Profil', 'Andere sehen hier auch deinen Rahmen und deinen Slot-Look', 'Antippen zum Wechseln'] },
    { id: 'ziele', d: D('2026-12-27T01:40'), t: 'Neue Ziele', go: home('p'), el: '#lkFab', li: ['Hier findest du viele neue Ziele mit Belohnung', 'Tagesaufgaben geben mehr, je höher dein Level ist', 'Neue Spieler bekommen 7 Tage lang je 10 Packs geschenkt'] },
    { id: 'ctree', d: NEU, t: 'Casino-Tree', go: prof('x'), el: '#xpView [data-ctree]', li: ['Frei ab 20 Mio Bronze Einsatz am Slot', '60 Level: mehr Gewinn, mehr Glück, am Ende Freispiele bei jedem Dreh', 'Ein Level kostet Tree Shards und eine Karte mit PSA 10'] },
  ];
  const KEY = 'tcg.tour', lget = () => { try { return +localStorage.getItem(KEY) || 0; } catch { return 0; } }, lset = v => { try { localStorage.setItem(KEY, v); } catch { /* egal */ } };
  let T = null, L = [], i = -1, back = 'home';
  function build() {
    if (T) return; document.body.insertAdjacentHTML('beforeend', '<div id="tour" data-noswipe role="dialog" aria-modal="true" aria-label="Führung" hidden><i class="tu-h"></i><div class="tu-c"></div></div>'); T = $('#tour');
    T.addEventListener('click', e => { if (e.target.closest('[data-tx]')) end(); else if (e.target.closest('[data-tb]')) step(i - 1); else if (e.target.closest('[data-tn]')) step(i + 1); });
    addEventListener('keydown', e => { if (T.hidden) return; if (e.key === 'Escape') end(); if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); step(i + 1); } if (e.key === 'ArrowLeft' && i > 0) step(i - 1); });
    addEventListener('resize', () => { if (!T.hidden) place(); });
  }
  /* Lichtkegel auf das Ziel, Karte dorthin, wo mehr Platz ist */
  function place() {
    const s = L[i], h = T.querySelector('.tu-h'), c = T.querySelector('.tu-c'), e = s && s.el && q(s.el), r = e && e.offsetParent !== null || e && getComputedStyle(e).position === 'fixed' ? e.getBoundingClientRect() : null, ok = r && r.width > 4 && r.bottom > 0 && r.top < innerHeight;
    T.classList.toggle('free', !ok); if (!ok) { c.style.top = ''; c.style.bottom = ''; return; }
    const p = 7, y0 = Math.max(4, r.top - p), y1 = Math.min(innerHeight - 4, r.bottom + p), x0 = Math.max(4, r.left - p), x1 = Math.min(innerWidth - 4, r.right + p);
    h.style.cssText = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px;border-radius:${Math.min(26, (y1 - y0) / 2)}px`;
    if (innerHeight - y1 > y0) { c.style.top = Math.min(y1 + 14, innerHeight - c.offsetHeight - 12) + 'px'; c.style.bottom = 'auto'; } else { c.style.top = Math.max(12, y0 - 14 - c.offsetHeight) + 'px'; c.style.bottom = 'auto'; }
  }
  let run = 0;
  async function step(n) {
    if (n < 0) return; if (n >= L.length) { end(true); return; } i = n; const s = L[n], my = ++run, c = T.querySelector('.tu-c'); SFX.play('tap'); T.classList.add('go'); await s.go(); await wait(260); if (my !== run || T.hidden) return;
    const e = q(s.el); if (e && e.getBoundingClientRect && getComputedStyle(e).position !== 'fixed') { const r = e.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 90) { e.scrollIntoView({ block: 'center' }); await wait(60); } }
    c.innerHTML = `<div class="tu-t"><b>${s.t}</b><button type="button" data-tx>Überspringen</button></div><ul>${s.li.map(x => `<li>${x}</li>`).join('')}</ul><div class="tu-b"><span>${L.map((_, k) => `<i class="${k <= n ? 'on' : ''}"></i>`).join('')}</span>${n ? '<button type="button" class="btn" data-tb aria-label="Zurück">‹</button>' : ''}<button type="button" class="btn prime" data-tn>${n === L.length - 1 ? 'Fertig' : 'Weiter'}</button></div>`;
    T.classList.remove('go'); place(); setTimeout(() => { if (my === run) place(); }, 350); const b = c.querySelector('[data-tn]'); if (b) b.focus({ preventScroll: true });
  }
  function end(done) { run++; T.hidden = true; H.classList.remove('tour-on'); view(back); if (back === 'home') tap('#hmSeg [data-hm="p"]'); scrollTo(0, 0); mark_(); if (done) { SFX.play('reveal2'); G.toast('Viel Spaß! Die Führung findest du im Profil unter „Einstellung“'); } }
  const mark_ = () => { lset(Date.now()); API.post('/api/flags', { k: 'tour' }).catch(() => {}); };
  function open(list, title, sub) {
    build(); L = list; i = -1; T.hidden = false; H.classList.add('tour-on'); T.classList.add('free'); T.classList.remove('go'); const c = T.querySelector('.tu-c'); c.style.top = c.style.bottom = '';
    c.innerHTML = `<div class="tu-hi"><h3>${title}</h3><p>${sub}</p><ul class="tu-l">${L.map(s => `<li>${s.t}</li>`).join('')}</ul><button type="button" class="btn wide prime" data-tn>Zeig mir</button><button type="button" class="btn wide" data-tx>Überspringen</button></div>`; SFX.play('reveal2');
  }
  B.tour = () => { back = 'profile'; open(ST, 'Führung', 'Alles Wichtige einmal kurz gezeigt.'); };
  async function start() {
    const f = await (B.flagsP || Promise.resolve(null)); if (!f) return; await (B.giftP || 0); /* erst das Weihnachtsgeschenk */ const m0 = (window.ME0 || {}).r || {}, me = m0.me || {}, last = +m0.last || 0; let seen = Math.max(+f.tour || 0, lget());
    let list, title, sub; const nm = esc(G.S.name), days = last ? Math.floor((Date.now() - last) / 864e5) : 0, fresh = me.created && Date.now() - me.created < 864e5;
    if (seen) { list = ST.filter(s => s.d > seen); title = 'Neu im Spiel'; }
    else if (fresh) { list = ST.filter(s => s.core); title = `Willkommen, ${nm}`; sub = 'Kurze Führung durch das Wichtigste.'; }
    else { const base = Math.min(last || NEU, NEU) - 1; list = ST.filter(s => s.core || s.d > base); title = `Willkommen zurück, ${nm}`; }
    if (!list.length) return; if (!sub) sub = days > 0 ? `Du warst ${days} Tag${days > 1 ? 'e' : ''} nicht da. Das ist wichtig oder neu:` : 'Das ist wichtig oder neu:';
    for (let n = 0; n < 200; n++) { const busy = document.hidden || [...document.querySelectorAll('.sheet,.cwin')].some(x => !x.hidden) || !$('#op').hidden || ($('#gift') && !$('#gift').hidden) || !!$('#feR') || ($('#login') && !$('#login').hidden) || H.dataset.view !== 'home' || !!$('#splash'); if (!busy) { back = 'home'; open(list, title, sub); return; } await wait(1500); }
  }
  (B.ready ||= []).push(() => setTimeout(start, 2200));
})();
