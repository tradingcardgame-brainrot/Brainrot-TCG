/* 20.12.2026 (Test: Admin + jonas) – Wirtschaft 2
   - Kontostand oben: Bronze (die bisherigen Freakcoins), Silber, Gold, Diamant
   - Home hat oben zwei Reiter: „Packs“ und „Auto-Öffner“ (Automat mit sichtbaren Packs)
   - Händler im Markt (Bild im Editor unter Einstellungen → „Händler“), Angebote passen sich dem Kontostand an
   - XP-Trees im Profil (eigener Reiter): je Stufe eine gegradete Karte einsetzen → dauerhafte Fähigkeit
   - Spieler-Level (20.12.2026 22:00): XP aus Packs, Verkäufen usw., 1 Skillpunkt pro Level, alle 10 Level Packs,
     Rahmen ums Profilbild + Level-Zahl überall, wo Profilbilder erscheinen (Rangliste, Freunde, Clan, Chat, Profil)
   Server: /api/econ (?full=1), /api/trader, /api/abox/fill, /api/abox/collect, /api/xpt, /api/levels, /api/level/claim, /api/level/frame (Schlüssel 'econ2') */
(function () {
  const B = window.BETA, $ = B.$, esc = B.esc, fmtN = B.fmtN;
  const CUR = { b: 'Bronze', s: 'Silber', g: 'Gold', d: 'Diamant' };
  const RK = ['', '◆', '◆◆', '◆◆◆', '◆◆◆◆', '★', 'Shiny ✦', '★★', '★★★', '✦✦', '★★★★', '★★★★★', '✦✦✦', 'Promo/Design', 'Krone', '1 von X'];
  const RANK = { p1: 1, p2: 2, p3: 3, p4: 4, s1: 5, x1: 6, s2: 7, s3: 8, x2: 9, s4: 10, s5: 11, x3: 12, x4: 13, x5: 13, d1: 13, k1: 14, k2: 14, u1: 15, u2: 15, c1: 8, c2: 11, c3: 12, c4: 15 };
  const baseId = id => (id > 500000 ? id - 500000 : id > 1000 && id < 10000 ? id - 1000 : id);
  const rankOf = id => RANK[B.cardOf(baseId(+id)).rarity] || 1;
  const dur = ms => { const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h} Std ${m} Min` : m ? `${m} Min` : `${x} s`; };
  const amt = (c, n) => B.cm(n, c); // Zahl + Münz-Symbol
  /* Fähigkeiten: langer Text + Kurzform für den Knoten im Baum */
  const AB = {
    coin: [v => `+${v} % Freakcoins pro Pack`, 'Coins'], qs: [v => `+${v} % beim Schnellverkauf`, 'Verkauf'], vit: [v => `+${v} % Vitrine-Einkommen`, 'Vitrine'],
    wheel: [v => `+${v} % Glücksrad-Gewinn`, 'Rad'], task: [v => `+${v} % Aufgaben-Belohnung`, 'Aufgab.'], luck: [v => `+${v} % Pack-Glück (5. Karte wird nochmal gewürfelt, die bessere zählt)`, 'Glück'],
    grade: [v => `+${v} % Chance auf einen zweiten Grading-Wurf (bessere Note zählt)`, 'Grading'], abspd: [v => `Auto-Öffner ${v} % schneller`, 'Tempo'], abq: [v => `Auto-Öffner +${v} % Qualität`, 'Qualität'],
    gluck: [v => `+${v} % Gold-Glück (Gold-Packs)`, 'Gold'], crown: [v => `+${v} % Kronen-Chance`, 'Krone'], boss: [v => `+${v} % Clan-Boss-Schaden`, 'Boss'], poker: [v => `+${v} % Poker-Gewinn`, 'Poker'],
    gmin: [v => v >= 9 ? `Perfektionist: Grading nie unter ${v}` : `Grading nie unter ${v}`, 'Note'], one: [v => `1-von-X-Chance ×${1 + v / 100}`, '1 v X'], ab: [v => `Auto-Öffner Level ${v}`, 'Öffner'],
    /* Experte: Spezial-Fähigkeiten */
    tribS: [() => 'Täglicher Tribut: jeden Tag 1 Silber geschenkt', 'Tribut'], tribK: [() => 'Königlicher Tribut: jeden Tag eine zufällige Kronen-Karte', 'Krone/Tag'],
    gpack: [v => `Goldene Hand: jedes normale Pack wird mit ${v} % Chance zum Gold-Pack`, 'Gold-Hand'], nolose: [() => 'Unantastbar: im Poker verlierst du nie eine Karte', 'Schutz'],
    instant: [() => 'Zeitdieb: einmal am Tag ist der Auto-Öffner sofort fertig', 'Zeitdieb'], clone: [() => 'Klon-Maschine: die besten 20 aus dem Auto-Öffner bekommst du doppelt', 'Klon'],
    bonus6: [v => `Zwilling: ${v} % Chance auf eine 6. Bonuskarte (★ oder besser) in jedem Pack`, 'Zwilling']
  };
  const SPECIAL = new Set(['tribS', 'tribK', 'gpack', 'nolose', 'instant', 'clone', 'bonus6']);
  const abTxt = ([k, v]) => (AB[k] ? AB[k][0](v) : k);
  const abShort = ([k, v]) => [k === 'ab' ? `Lvl ${v}` : k === 'gmin' ? `≥ ${v}` : k === 'one' ? `×${1 + v / 100}` : k === 'crown' && v >= 100 ? `×${1 + v / 100}` : k === 'gpack' || k === 'bonus6' ? `${v}%` : SPECIAL.has(k) ? '★' : `+${v}%`, AB[k] ? AB[k][1] : k];
  const TC = ['#8fd19e', '#7fb6e8', '#b59be0', '#e8a66f', '#e8707f'];
  /* wie der Server (xReq): Leicht/Mittel normale Karten, Schwer Promo, Profi Spezial/Design, Experte Kronen und höher – immer Note ab 9 */
  const isDes = id => (id >= 601 && id <= 699) || B.cardOf(id).rarity === 'd1';
  function xOk(t, lvl, g) {
    const b = baseId(+g.card), r = B.cardOf(b).rarity, need = gNeed(t, lvl); if (g.grade < need && !(need >= 11 && g.grade >= 10 && (r === 'u1' || r === 'u2'))) return false;
    if (t.req === 'promo') return (r === 'x4' || r === 'x5') && !isDes(b) && b !== 401 && b !== 402;
    if (t.req === 'special') return isDes(b) && r !== 'u2';
    if (t.req === 'crown') return ['k1', 'k2', 'u1', 'u2'].includes(r) || b === 401 || b === 402;
    const k = rankOf(b); return k >= t.rk[lvl] && k < 13;
  }
  const gNeed = (t, i) => (t.gl ? t.gl[i] : t.gmin);
  const gTxt = (t, i) => (gNeed(t, i) >= 11 ? 'nur ALL WHITE (oder eine 1-von-1-Karte mit Note 10)' : gNeed(t, i) >= 10 ? 'nur Note 10' : `Note ab ${gNeed(t, i)}`);
  const reqTxt = (t, i) => (t.req === 'promo' ? 'eine gegradete Promo-Karte' : t.req === 'special' ? 'eine gegradete Spezial- oder Design-Karte' : t.req === 'crown' ? 'eine gegradete Kronen- oder 1-von-X-Karte' : `eine gegradete Karte ab ${RK[t.rk[i]]} (unter Promo)`) + `, ${gTxt(t, i)}`;
  let E = null, busy = false, ART = null;
  fetch('data/slot.json', { cache: 'no-cache' }).then(r => r.json()).then(j => { ART = j || {}; if (TV && TV.isConnected) trRender(TV); }).catch(() => { ART = {}; });

  /* ---------- Kontostand oben ---------- */
  function pill() {
    const w = $('#coinPill .w2p'); if (!w || !E) return;
    w.innerHTML = ['s', 'g', 'd'].map(k => `<span class="cur c-${k}" title="${CUR[k]}">${B.mcoin ? B.mcoin(k, 'sm') : '<i></i>'}<b>${(B.pf || fmtN)(E.w2[k])}</b></span>`).join('');
  }
  function apply(r) {
    if (!r || !r.w2) return; if (!B._coin0) { B._coin0 = B.coin; B.coin = cls => B.mcoin('b', cls); } // Bronze-Beträge überall mit Bronze-Münze
    const kinds = E && E.abox && E.abox.kinds; E = r; if (!E.abox.kinds && kinds) E.abox.kinds = kinds;
    (r.daily || []).forEach((d, i) => setTimeout(() => { SFX.play('reveal3'); G.toast(d.k === 'zins' ? `Pfandhaus: +${fmtN(d.n)} Bronze Zinsen` : d.k === 'tribS' ? 'Täglicher Tribut: +1 Silber' : `Königlicher Tribut: ${G.cname ? G.cname(B.cardOf(d.id)) : 'Kronen-Karte'} ist in deiner Sammlung`); if (d.id && G.S.col) G.S.col[d.id] = (G.S.col[d.id] || 0) + 1; }, 800 + i * 2200));
    lvUp(); pill(); if (r.coins) B.setCoins(r.coins); homeTabs(); if (HV && !HV.hidden && !busy) abxRender();
    if (XV && !XV.hidden) xpRender(); if (TV && TV.isConnected) trRender(TV);
    B.onEcon && B.onEcon(E);
  }
  B.econE = () => E;
  async function load(full) { try { apply(await API.get('/api/econ' + (full ? '?full=1' : ''))); } catch { /* nicht freigegeben */ } }

  /* ---------- Home: Reiter „Packs“ | „Auto-Öffner“ ---------- */
  let HV = null;
  function homeTabs() {
    const hv = $('#v-home'); if (!hv || !E) return;
    if (!$('#hmSeg')) {
      hv.insertAdjacentHTML('afterbegin', '<div class="seg hm-seg" id="hmSeg"><button type="button" data-hm="p" aria-selected="true">Packs</button><button type="button" data-hm="a" aria-selected="false">Auto-Öffner<i class="dot" id="hmDot" hidden></i></button></div>');
      hv.insertAdjacentHTML('beforeend', '<div id="abxView" hidden></div>'); HV = $('#abxView');
      $('#hmSeg').addEventListener('click', e => { const b = e.target.closest('[data-hm]'); if (!b) return; SFX.play('tap'); showHome(b.dataset.hm === 'a'); });
      HV.addEventListener('click', abxClick); HV.addEventListener('input', abxInput);
    }
    const R = E.abox.run; $('#hmDot').hidden = !(R && Date.now() >= R.ends);
  }
  function showHome(a) {
    const hv = $('#v-home'); $('#hmSeg').querySelectorAll('[data-hm]').forEach(z => z.setAttribute('aria-selected', (z.dataset.hm === 'a') === a));
    HV.hidden = !a; document.documentElement.classList.toggle('hm-abx', a);
    if (a) { abxRender(); if (!E.abox.kinds) load(true); }
  }

  /* Der Automat: Glasfenster mit den eingelegten Packs, Anzeige, Ausgabe-Schacht */
  const kindOf = kd => (E.abox.kinds || []).find(x => x.kind === kd);
  function packTile(kd, i) {
    const gold = kd[0] === 'g', gid = +kd.slice(1), cov = gid === 1 ? (G.pack && G.pack.cover) : (window.GEN_PACK && window.GEN_PACK[gid]) || '';
    return `<i class="mp${gold ? ' gold' : ''}" style="--i:${i}${cov ? `;background-image:url('${esc(cov)}')` : ''}"></i>`;
  }
  function machine() {
    const A = E.abox, R = A.run, now = Date.now(), n = R ? R.n : 0;
    const left = R ? Math.max(0, R.n - Math.min(R.n, Math.floor((now - R.t0) / R.per))) : 0;
    const p = R ? Math.min(100, (now - R.t0) / (R.ends - R.t0) * 100) : 0, fin = R && now >= R.ends;
    /* 3 Fächer mit je 4 Spiralen – gefüllt, solange noch Packs drin sind */
    const shelf = row => `<div class="abm-shelf">${[0, 1, 2, 3].map(c => { const i = row * 4 + c; return `<div class="abm-cell">${R && i < left ? packTile(R.kind, i) : !R && LK && SEL && i < NUM ? packTile(SEL, i).replace('class="mp', 'class="mp gh') : ''}<i class="abm-coil"></i></div>`; }).join('')}</div>`;
    return `<div class="abm${R ? ' run' : ''}${fin ? ' fin' : ''}">
      <div class="abm-head"><div class="abm-bulbs">${'<i></i>'.repeat(14)}</div><span class="abm-name">Booster-Automat</span><span class="abm-lv">Lvl ${A.lvl}</span></div>
      <div class="abm-body">
        <div class="abm-glass">${shelf(0)}${shelf(1)}${shelf(2)}${R || LK ? '' : '<span class="abm-empty">leer</span>'}${!R && LK && NUM > 12 ? `<span class="abm-more">+${NUM - 12}</span>` : ''}${left > 12 ? `<span class="abm-more">+${left - 12}</span>` : ''}<i class="abm-shine"></i></div>
        <div class="abm-side">
          <div class="abm-led">${R ? (fin ? 'FERTIG' : dur(R.ends - now).replace(' Std ', ':').replace(' Min', '')) : '--:--'}</div>
          <div class="abm-cnt">${R ? `${n - left}/${n}` : `0/${A.cap}`}</div>
          <div class="abm-coin"><i></i></div>
          <div class="abm-keys">${'<i></i>'.repeat(6)}</div>
          <div class="abm-btn${fin ? ' go' : ''}"></div>
        </div>
      </div>
      <div class="abm-bar"><i style="width:${p}%"></i></div>
      <div class="abm-tray${fin ? ' full' : ''}"><span>${fin ? 'Abholen' : R ? 'Öffnet …' : 'Ausgabe'}</span></div>
    </div>`;
  }
  const LK = !!window.LOOK; // 23.12.2026: neues Aussehen – leerer Automat zeigt eine Vorschau der gewählten Packs
  let SEL = null, NUM = 10, ARM = 0;
  const price = K => (K.s ? B.cm(K.s * NUM, 's') : B.cm(K.price * NUM, 'b'));
  const canBuy = K => (K.s ? G.S.admin || (E.w2.s >= K.s * NUM) : B.canPay(K.price * NUM));
  function abxRender() {
    if (!HV || !E) return; const A = E.abox, R = A.run, now = Date.now();
    const info = `<p class="abx-info">Lvl ${A.lvl} · max ${A.cap} Packs · ${dur(A.per)}/Pack · ${A.lvl === 1 ? 'nur ◆' : `${Math.round(A.q * 100)} % Glück`}</p>`; // 21.12.2026: kürzer
    let ctl;
    if (R) {
      const K = kindOf(R.kind), fin = now >= R.ends;
      ctl = `<p class="abx-sum">${R.n} × ${esc(K ? K.name : R.kind)}${fin ? '' : ` · fertig um ${new Date(R.ends).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`}</p>
        <button class="cta" type="button" id="abxGet" ${fin ? '' : 'disabled'}>${fin ? 'Abholen' : 'Läuft …'}</button>${!fin && A.instant ? '<button class="btn prime" type="button" id="abxInst">Zeitdieb: jetzt sofort fertig (1× am Tag)</button>' : ''}`; // 20.12.2026 23:35: Test-Knopf „Sofort fertig“ entfernt
    } else if (!A.kinds) ctl = '<p class="empty-note">Lädt …</p>';
    else {
      const ks = A.kinds; if (!SEL || !ks.some(k => k.kind === SEL && k.ok)) SEL = (ks.find(k => k.ok) || ks[0]).kind;
      const K = kindOf(SEL); NUM = Math.max(1, Math.min(A.cap, NUM | 0));
      const q = [...new Set([1, 10, Math.round(A.cap / 4), Math.round(A.cap / 2), A.cap].filter(x => x >= 1 && x <= A.cap))].sort((a, b) => a - b);
      ctl = `<div class="abx-kinds">${ks.map(k => `<button type="button" class="abx-k${k.kind === SEL ? ' on' : ''}" data-k="${k.kind}" ${k.ok ? '' : 'disabled'}>${LK ? packTile(k.kind, 0) : ''}<b>${esc(k.name)}</b><small>${k.ok ? (k.s ? B.cm(k.s, 's') : B.cm(k.price, 'b')) : 'gesperrt'}</small></button>`).join('')}</div>
        <div class="abx-n"><input type="range" id="abxR" min="1" max="${A.cap}" value="${NUM}"><input class="inp" id="abxI" type="number" min="1" max="${A.cap}" value="${NUM}" inputmode="numeric"></div>
        <div class="abx-q">${q.map(x => `<button type="button" class="chip" data-q="${x}">${x}</button>`).join('')}</div>
        <p class="abx-sum">${NUM} Packs · ${dur(NUM * A.per)} · <b>${price(K)}</b></p>
        <button class="cta${canBuy(K) ? '' : ' poor'}${ARM ? ' armed' : ''}" type="button" id="abxBuy">${ARM ? `Sicher? ${price(K)} bezahlen` : 'Kaufen und einlegen'}</button>`;
    }
    HV.innerHTML = LK ? `<div class="lk-tile lk-abx">${info}${machine()}</div><div class="abx-ctl">${ctl}</div>` : `${machine()}<div class="abx-ctl">${ctl}</div>${info}`;
  }
  function abxInput(e) {
    if (e.target.id !== 'abxR' && e.target.id !== 'abxI') return;
    NUM = +e.target.value || 1; ARM = 0; const o = $(e.target.id === 'abxR' ? '#abxI' : '#abxR'); if (o) o.value = NUM;
    const A = E.abox, K = kindOf(SEL), s = HV.querySelector('.abx-sum'), b = $('#abxBuy'); if (!K) return;
    if (s) s.innerHTML = `${NUM} Packs · ${dur(NUM * A.per)} · <b>${price(K)}</b>`;
    if (LK) { const m = HV.querySelector('.abm'); if (m) m.outerHTML = machine(); }
    if (b) { b.textContent = 'Kaufen und einlegen'; b.classList.remove('armed'); b.classList.toggle('poor', !canBuy(K)); }
  }
  async function abxClick(e) {
    const k = e.target.closest('[data-k]'), q = e.target.closest('[data-q]');
    if (k) { SEL = k.dataset.k; ARM = 0; SFX.play('tap'); abxRender(); return; }
    if (q) { NUM = +q.dataset.q; ARM = 0; abxRender(); return; }
    const b = e.target.closest('#abxBuy');
    if (b) { const K = kindOf(SEL); if (!canBuy(K)) { G.toast(K.s ? 'Nicht genug Silber' : 'Nicht genug Bronze'); return; }
      if (!ARM) { ARM = 1; abxRender(); setTimeout(() => { if (ARM) { ARM = 0; if (!HV.hidden && !busy) abxRender(); } }, 3000); return; }
      ARM = 0; const r = await B.act(b, () => API.post('/api/abox/fill', { kind: SEL, n: NUM })); if (r) { SFX.play('reveal2'); apply(r); } return; }
    const g = e.target.closest('#abxGet, #abxInst'); if (g) collect(g, false, g.id === 'abxInst');
  }
  async function collect(btn, now, inst) {
    if (busy) return; busy = true; btn.disabled = true;
    try {
      let r;
      let first = true;
      do { r = await API.post('/api/abox/collect', { ...(now ? { now: 1 } : inst && first ? { instant: 1 } : {}), ...(B.cAuto && !B.cAuto('bulk') ? { bulk: false } : {}) }); first = false; if (!r.fin) btn.textContent = `Öffne … ${r.done} / ${r.n}`; } while (!r.fin);
      if (r.col) G.S.col = r.col; if (r.me) G.setMe(r.me); if (r.pc) G.S.pc = r.pc;
      const kd = E && E.abox.run && E.abox.run.kind, nn = r.n; busy = false; apply(r); if (B.onChip) B.onChip(r.chip); showTop(r);
      if (B.cAuto && B.cAuto('rf') && kd) { const K = kindOf(kd), pr = K && (K.s || K.price), have = K && (K.s ? E.w2.s : (B.getCoins() || {}).c || 0), m = K ? Math.min(nn, E.abox.cap, Math.floor(have / pr)) : 0; // 24.12.2026 Pfandhaus: gleich wieder auffüllen
        if (m > 0 && K.ok !== false) try { apply(await API.post('/api/abox/fill', { kind: kd, n: m })); G.toast(`Auto-Öffner nachgefüllt: ${fmtN(m)} Packs`); } catch (e2) { G.toast(e2.message); } }
    } catch (e) { G.toast(e.message); load(); } finally { busy = false; }
  }
  function showTop(r) {
    const sh = B.sheet('abxTop'); SFX.play('reveal3');
    sh.body.innerHTML = `<h3>${r.n} Packs abgeholt</h3>${r.bulk ? `<div class="abx-bulk"><small>Bulk im Premium-Rad</small><b>+${B.pf(r.bulk.win)}${B.mcoin('b', 'sm')}</b><span>Wert ${fmtN(r.bulk.sum)} × ${B.pf(r.bulk.mult)}${r.bulk.win > r.bulk.sum * r.bulk.mult ? ' · mit Bonus' : ''}</span></div>` : ''}<p class="abx-info">${fmtN(r.got)} Karten sind in deiner Sammlung${r.nw ? `, ${r.nw} davon neu` : ''}.${r.clone ? ' Klon-Maschine: die besten 20 hast du doppelt bekommen.' : ''} Die besten 20:</p>
      <div class="cs-pgrid abx-top">${r.top.map(x => `<div class="cs-pi abx-t">${G.draw(B.cardOf(x.id), 'mini')}${x.nw ? '<i class="abx-new">neu</i>' : ''}</div>`).join('')}</div>
      <button class="btn prime" type="button" data-close>${r.bulk ? 'Einsammeln' : 'Fertig'}</button>`;
    sh.hidden = false;
  }

  /* ---------- Profil: Reiter „XP-Trees“ ---------- */
  let XV = null, TSEL = 0, NSEL = -1;
  function pfTabs() {
    const pv = $('#v-profile'), body = $('#profBody'); if (!pv || !body || $('#pfSeg') || !E) return;
    pv.insertAdjacentHTML('afterbegin', '<div class="seg pf-seg" id="pfSeg"><button type="button" data-pf="p" aria-selected="true">Profil</button><button type="button" data-pf="x" aria-selected="false">XP-Trees</button></div>');
    body.insertAdjacentHTML('afterend', '<div id="xpView" hidden></div>'); XV = $('#xpView');
    $('#pfSeg').addEventListener('click', e => { const b = e.target.closest('[data-pf]'); if (!b) return; SFX.play('tap'); const x = b.dataset.pf === 'x';
      $('#pfSeg').querySelectorAll('[data-pf]').forEach(z => z.setAttribute('aria-selected', z === b)); body.hidden = x; XV.hidden = !x; if (x) { xpRender(); load(); } });
    XV.addEventListener('click', xpClick);
  }
  /* Knoten: unten Stamm, Äste abwechselnd links/rechts, Stufe 5 und 10 auf dem Stamm */
  const POS = [[150, 452], [78, 405], [222, 360], [82, 312], [150, 268], [220, 222], [80, 178], [222, 134], [96, 92], [150, 46]];
  function treeSVG(t) {
    const nx = t.lvl, topY = nx ? POS[nx - 1][1] : 492;
    const branch = (p, i) => { const [x, y] = p; if (x === 150) return ''; const by = y + 30; return `<path class="br${i < nx ? ' on' : ''}" d="M150 ${by + 12} Q ${(150 + x) / 2} ${by + 6} ${x} ${y}"/>`; };
    const node = (p, i) => { const [x, y] = p, st = i < nx ? 'on' : i === nx ? 'nx' : 'off', [v, k] = abShort(t.ab[i][0]), big = i === 4 || i === 9;
      return `<g class="nd ${st}${NSEL === i ? ' sel' : ''}" data-n="${i}" transform="translate(${x} ${y})"><circle r="${big ? 25 : 21}"/>${t.ab[i].length > 1 ? `<circle class="ring2" r="${big ? 29 : 25}"/>` : ''}<text class="v" y="-1">${esc(v)}</text><text class="k" y="10">${esc(k)}</text></g>`; };
    return `<svg class="xtree" viewBox="0 0 300 500" style="--c:${TC[t.i]}" role="img" aria-label="${esc(t.n)}-Tree">
      <path class="ground" d="M30 494 Q150 476 270 494"/>
      <path class="trunk" d="M140 494 C 143 420, 147 300, 150 46 C 153 300, 157 420, 160 494 Z"/>
      ${nx ? `<path class="sap" d="M150 494 L150 ${topY}"/>` : ''}
      ${POS.map(branch).join('')}${POS.map(node).join('')}</svg>`;
  }
  function xpRender() {
    if (!XV || !E) return; const T = E.trees, t = T[TSEL];
    if (B.lkXp) { B.lkXp(XV, { E, t, TSEL, NSEL, AB, SPECIAL, abTxt, abShort, gNeed, gTxt, RK, FRN, rewTxt, frameWrap, av0 }); return; } // 23.12.2026: neues Aussehen (js/next/look.js)
    const i = NSEL >= 0 ? NSEL : Math.min(9, t.lvl), done = i < t.lvl, next = i === t.lvl;
    const sum = Object.entries(E.abil || {}).filter(([k]) => AB[k]);
    const co = t.co ? t.co[i] : 1, pts = E.level ? E.level.pts : 99;
    const tabs = `<div class="xp-tabs">${T.map(x => `<button type="button" class="xp-t${x.i === TSEL ? ' on' : ''}${x.open === false ? ' lock' : ''}" data-t="${x.i}" style="--c:${TC[x.i]}"><b>${esc(x.n)}</b><small>${x.open === false ? '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm2.4 0h5.2V7a2.6 2.6 0 0 0-5.2 0z"/></svg>' : x.lvl + '/10'}</small></button>`).join('')}</div>`;
    if (t.open === false) { // gesperrt: Baum nicht sichtbar, nur Freischalten
      const prev = T[t.i - 1];
      XV.innerHTML = `${lvCard()}${tabs}<div class="xp-lock"><b>${esc(t.n)} ist gesperrt</b>
        ${t.canOpen ? `<p>Freischalten kostet <b>${E.openCost || 1} Skillpunkt</b> und eine gegradete Karte mit <b>PSA 10</b> (die Karte ist danach weg).</p>
          ${pts >= (E.openCost || 1) ? '<button class="btn prime" type="button" data-open>Freischalten</button>' : '<button class="btn" type="button" disabled>Kein Skillpunkt frei</button>'}`
          : `<p>Die Trees gehen nur nacheinander: erst <b>${esc(prev.n)}</b> fertig machen (${prev.open === false ? 'gesperrt' : prev.lvl + '/10'}).</p>`}</div>`;
      return;
    }
    XV.innerHTML = `${lvCard()}${tabs}
      <div class="xp-stage">${treeSVG(t)}</div>
      <div class="xp-info"><div class="xp-ih"><b>${esc(t.n)} · Stufe ${i + 1}</b><span>${done ? 'freigeschaltet' : next ? 'als Nächstes' : 'gesperrt'}</span></div>
        <p>${t.ab[i].map(abTxt).join('<br>')}</p>
        <p class="xp-req">Kosten: <b>${co} Skillpunkt${co > 1 ? 'e' : ''}</b> + ${reqTxt(t, i)}. Die Karte ist danach weg.</p>
        ${next ? (pts >= co ? '<button class="btn prime" type="button" data-use>Karte einsetzen</button>' : `<button class="btn" type="button" disabled>Noch ${co - Math.max(0, pts)} Skillpunkt${co - pts > 1 ? 'e' : ''} fehlen</button>`) : ''}</div>
      <div class="xp-sum"><h4>Deine Fähigkeiten</h4>${sum.length ? `<ul>${sum.map(a => `<li>${abTxt(a)}</li>`).join('')}</ul>` : '<p class="empty-note">Noch keine. Setz deine erste gegradete Karte im Leicht-Tree ein.</p>'}</div>`;
  }
  async function xpClick(e) {
    if (e.target.closest('[data-lvc]')) { lvClaim(e.target.closest('[data-lvc]')); return; }
    if (e.target.closest('[data-lvf]')) { SFX.play('tap'); frameSheet(); return; }
    const tb = e.target.closest('[data-t]'), nd = e.target.closest('[data-n]');
    if (tb) { TSEL = +tb.dataset.t; NSEL = -1; SFX.play('tap'); xpRender(); return; }
    if (e.target.closest('[data-open]')) { openPick(e.target.closest('[data-open]')); return; }
    if (nd) { NSEL = +nd.dataset.n; SFX.play('tap'); xpRender(); return; }
    const u = e.target.closest('[data-use]'); if (!u) return;
    const t = E.trees[TSEL];
    const L0 = await gradedList(u); if (!L0) return;
    const sc = new Set((G.S.showcase || []).map(String));
    const ok = L0.filter(g => g.status === 'done' && !sc.has('g' + g.id) && xOk(t, t.lvl, g)).sort((a, b) => rankOf(a.card) - rankOf(b.card) || a.grade - b.grade);
    const sh = B.sheet('xptPick');
    sh.body.innerHTML = `<h3>${esc(t.n)} · Stufe ${t.lvl + 1}</h3><p class="abx-info">${t.ab[t.lvl].map(abTxt).join(', ')}.<br>Kosten: ${reqTxt(t, t.lvl)}. Zweimal tippen zum Einsetzen.</p>
      ${ok.length ? '<div class="xpt-pick"></div>' : '<p class="empty-note">Keine passende gegradete Karte (nicht in der Vitrine, nicht auf dem Markt).</p>'}`;
    sh.hidden = false; if (ok.length) fillPick(sh.body.querySelector('.xpt-pick'), ok, `data-tt="${t.i}"`);
  }
  async function openPick(btn) { // PSA-10-Karte zum Freischalten wählen
    const t = E.trees[TSEL], L0 = await gradedList(btn); if (!L0) return;
    const sc = new Set((G.S.showcase || []).map(String));
    const ok = L0.filter(g => g.status === 'done' && g.grade >= 10 && !sc.has('g' + g.id)).sort((a, b) => rankOf(a.card) - rankOf(b.card) || a.grade - b.grade);
    const sh = B.sheet('xptPick');
    sh.body.innerHTML = `<h3>${esc(t.n)} freischalten</h3><p class="abx-info">Kosten: ${E.openCost || 1} Skillpunkt + eine Karte mit PSA 10. Zweimal tippen.</p>
      ${ok.length ? '<div class="xpt-pick"></div>' : '<p class="empty-note">Du hast keine freie Karte mit PSA 10 (nicht in der Vitrine, nicht auf dem Markt).</p>'}`;
    sh.hidden = false; if (ok.length) fillPick(sh.body.querySelector('.xpt-pick'), ok, `data-op="${t.i}"`);
  }
  /* 20.12.2026 22:50: Auswahl ruckelte – Hüllen jetzt in Portionen (12 pro Bild) zeichnen, Liste aus dem Speicher wenn vorhanden */
  /* 21.12.2026 (Test): Promo (Roségold) oder höher mit PSA 10 abgeben → alle Tausche wieder voll – gleiche Rangfolge wie der Server */
  const RK2 = { p1: 1, p2: 2, p3: 3, p4: 4, s1: 5, x1: 6, s2: 7, s3: 8, s4: 9, x2: 10, s5: 11, x3: 12, x5: 13, x4: 14, d1: 15, sp: 16, k1: 18, k2: 18, u1: 20, u2: 20, c1: 8, c2: 11, c3: 12, c4: 15 };
  const rk2 = id => { const c = B.cardOf(baseId(+id)) || {}; if (c.lim > 0) return 20; return c.rarity === 'd1' && +baseId(+id) > 20000 ? RK2.sp : RK2[c.rarity] || 1; };
  async function openReset(btn) {
    const L0 = await gradedList(btn); if (!L0) return;
    const sc = new Set((G.S.showcase || []).map(String));
    const ok = L0.filter(g => g.status === 'done' && g.grade >= 10 && !sc.has('g' + g.id) && rk2(g.card) >= RK2.x4).sort((a, b) => rk2(a.card) - rk2(b.card) || a.grade - b.grade);
    const sh = B.sheet('xptPick');
    sh.body.innerHTML = `<h3>Tausche zurücksetzen</h3><p class="abx-info">Gib eine Promo-Karte oder seltener mit PSA 10 ab – danach sind alle Tausche beim Händler wieder voll. Zweimal tippen.</p>
      ${ok.length ? '<div class="xpt-pick"></div>' : '<p class="empty-note">Keine passende Karte: Promo oder seltener, PSA 10, nicht in der Vitrine, nicht auf dem Markt.</p>'}`;
    sh.hidden = false; if (ok.length) fillPick(sh.body.querySelector('.xpt-pick'), ok, 'data-rs="1"');
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-trr]'); if (!TV || !b || !TV.contains(b)) return; SFX.play('tap'); openReset(b); });
  async function gradedList(btn) {
    if (B.gradedDone && B.gradedDone().length) return B.gradedDone();
    const r = await B.act(btn, () => API.get('/api/grading')); return r ? r.list.filter(g => g.status === 'done') : null;
  }
  function fillPick(box, list, attrs) {
    const run = i => { if (!box.isConnected || i >= list.length) return;
      box.insertAdjacentHTML('beforeend', list.slice(i, i + 12).map(g => `<button type="button" class="xpt-g" data-g="${g.id}" ${attrs}>${B.slab ? B.slab(g, 'mini') : G.draw(B.cardOf(g.card), 'mini')}</button>`).join(''));
      requestAnimationFrame(() => run(i + 12)); };
    run(0);
  }
  let PARM = null;
  document.addEventListener('click', async e => {
    const b = e.target.closest('#xptPick .xpt-g'); if (!b) return; // nicht [data-g]: die Hülle (slab) hat selbst data-g → sonst falscher Tree (Bug 20.12.)
    if (PARM !== b) { if (PARM) PARM.classList.remove('armed'); PARM = b; b.classList.add('armed'); setTimeout(() => { if (PARM === b) { b.classList.remove('armed'); PARM = null; } }, 3000); return; }
    PARM = null; b.disabled = true;
    try {
      if (b.dataset.rs) { const r = await API.post('/api/trader/reset', { g: +b.dataset.g }); if (B.loadGrading) B.loadGrading(); $('#xptPick').hidden = true; SFX.play('reveal3'); apply(r); G.toast('Alle Tausche sind wieder voll'); return; }
      if (b.dataset.op) { const r = await API.post('/api/xpt/unlock', { tree: +b.dataset.op, g: +b.dataset.g }); if (B.loadGrading) B.loadGrading(); $('#xptPick').hidden = true; SFX.play('reveal3'); NSEL = -1; apply(r); G.toast(`${E.trees[r.opened].n} ist frei!`); return; }
      const r = await API.post('/api/xpt', { tree: +b.dataset.tt, g: +b.dataset.g }); if (B.loadGrading) B.loadGrading();
      $('#xptPick').hidden = true; SFX.play('reveal3'); NSEL = -1; apply(r);
      G.toast(`${E.trees[r.tree].n} Stufe ${r.lvl}: ${r.got.map(abTxt).join(', ')}`);
    } catch (er) { b.disabled = false; G.toast(er.message); }
  });

  /* ---------- Spieler-Level + Rahmen ---------- */
  const LV = B.LV = {}; // Name → [Level, Rahmen]
  const FRN = { pappe: 'Pappe', holz: 'Holz', stein: 'Stein', bronze: 'Bronze', silber: 'Silber', gold: 'Gold', rose: 'Roségold', platin: 'Platin', saphir: 'Saphir', diamant: 'Diamant', galaxy: 'Galaxy', obsidian: 'Obsidian', blackhole: 'Black Hole' };
  const av0 = B.av;
  /* 27.12.2026: Rahmen aus dem Chip-Automaten ('fr:…'): Bild über dem Profilbild, Gestaltung in css/frames.css (lädt erst, wenn einer vorkommt) */
  let cfC = 0; const cfCss = () => { if (cfC) return; cfC = 1; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/frames.css' + ((document.querySelector('link[data-look]') || {}).href || '').replace(/^[^?]*/, ''); document.head.appendChild(l); };
  const chipFr = (inner, lv, k, big) => { cfCss(); return `<span class="lvw cf cf-${k}${big ? ' big' : ''}">${inner}<span class="cfi">${big && k === 'drache' ? '<s><u></u></s><b></b><b></b><b></b><b></b>' : ''}</span>${lv ? `<i class="lvb">${lv}</i>` : ''}</span>`; };
  const frN = k => FRN[k] || (B.CSN && B.CSN[k]) || 'Pappe';
  const frameWrap = (inner, lv, fr, big) => String(fr).startsWith('fr:') ? chipFr(inner, lv, fr.slice(3), big) : `<span class="lvw lf-${fr}${big ? ' big' : ''}">${inner}${lv ? `<i class="lvb">${lv}</i>` : ''}</span>`;
  B.av = (name, cls = '') => {
    const x = LV[name]; if (!x) return av0(name, cls);
    return frameWrap(av0(name, cls) || `<span class="av ${cls}">${esc([...name][0].toUpperCase())}</span>`, x[0], x[1], /big/.test(cls));
  };
  async function loadLv() {
    try { const r = await API.get('/api/levels'); Object.assign(LV, r.L);
      if (B.CATS && !B.CATS.some(c => c[0] === 'level')) B.CATS.push(['level', 'Level']);
      B.refreshAll && B.refreshAll(); } catch { /* nicht freigegeben */ }
  }
  const rewTxt = x => [`${x.p1} Packs`, x.g ? `${x.g} Gold-Packs` : '', x.p2 ? `${x.p2} Gen-2-Packs` : ''].filter(Boolean).join(' · ');
  function lvCard() {
    const L = E.level; if (!L) return '';
    const pct = L.next ? Math.min(100, (L.xp - L.cur) / (L.next - L.cur) * 100) : 100, me = G.S.name;
    const sum = L.open.reduce((a, x) => ({ p1: a.p1 + x.p1, g: a.g + x.g, p2: a.p2 + x.p2 }), { p1: 0, g: 0, p2: 0 });
    return `<div class="lv-card"><div class="lv-top">${frameWrap(av0(me, 'lvav') || `<span class="av lvav">${esc([...me][0].toUpperCase())}</span>`, 0, L.fr, true)}
        <div class="lv-t"><b>Level ${L.lv}</b><small>${fmtN(L.xp)} / ${L.next ? fmtN(L.next) : 'max'} XP</small><div class="lv-bar"><i style="width:${pct.toFixed(1)}%"></i></div></div>
        <div class="lv-pts"><b>${Math.max(0, L.pts)}</b><small>Skillpunkte</small></div></div>
      ${L.open.length ? `<button class="btn prime lv-claim" type="button" data-lvc>Level ${L.open[L.open.length - 1].L} – abholen: ${rewTxt(sum)}</button>`
        : L.nextRew ? `<p class="lv-nx">Level ${L.nextRew.L}: ${rewTxt(L.nextRew)}</p>` : ''}
      <div class="lv-row"><button class="btn small" type="button" data-lvf>Rahmen: ${frN(L.fr)}</button>
        <span class="lv-src">Pack ${L.w.opened} · God Pack ${L.w.god} · Verkauf ${L.w.sales} · Tausch ${L.w.trades} · Grading ${L.w.graded} XP</span></div></div>`;
  }
  async function lvClaim(btn) {
    const r = await B.act(btn, () => API.post('/api/level/claim', {})); if (!r) return;
    SFX.play('reveal3'); G.toast(`Level-Belohnung: ${rewTxt(r.got)}`);
    if (G.S) G.S.bonus = (G.S.bonus || 0) + r.got.p1; apply(r);
  }
  const chipRow = (L, inner) => { const S = B.chip && B.chip(), D = window.CHIPD; if (!S || !S.cs || !D) return ''; const CN = Object.fromEntries(D.cr.map(([k, n]) => [k, n])); return `<p class="abx-info">Aus dem Chip-Automaten</p><div class="fr-grid cf-grid">${Object.keys(D.csk).filter(k => k.startsWith('fr:')).map(k => { const ok = S.own.includes(k); return `<button type="button" class="fr-it${ok ? '' : ' lock'}${k === L.fr ? ' on' : ''}" data-fr="${k}" ${ok ? '' : 'disabled'}>${ok ? frameWrap(inner, 0, k, true) : '<span class="lk-q">?</span>'}<b>${ok ? esc(frN(k)) : '???'}</b><small>${ok ? (k === L.fr ? 'aktiv' : 'frei') : CN[D.csk[k]]}</small></button>`; }).join('')}</div>`; };
  /* Rahmen anlegen (auch aus der Übersicht im Reiter „Looks“) */
  B.setFrame = async k => { const r = await API.post('/api/level/frame', { fr: k }), me = G.S.name; if (E && E.level) E.level.fr = r.fr; if (LV[me]) LV[me][1] = r.fr; else if (E && E.level) LV[me] = [E.level.lv, r.fr]; xpRender(); B.refreshAll && B.refreshAll(); return r.fr; };
  B.frames = () => (E && E.level ? E.level.frames.filter(f => E.level.lv >= f[2]).map(f => [f[0], f[1]]) : []); B.framePic = k => frameWrap(av0(G.S.name, 'big') || `<span class="av big">${esc([...G.S.name][0].toUpperCase())}</span>`, 0, k, true);
  function frameSheet() {
    const L = E.level, sh = B.sheet('frSheet'), me = G.S.name, inner = av0(me, 'big') || `<span class="av big">${esc([...me][0].toUpperCase())}</span>`;
    sh.body.innerHTML = `<h3>Rahmen</h3>${chipRow(L, inner)}<p class="abx-info">Diese Rahmen gibt es mit höherem Level. Die guten sind sehr schwer.</p>
      <div class="fr-grid">${L.frames.map(([k, n, need]) => { const ok = L.lv >= need;
        return `<button type="button" class="fr-it${ok ? '' : ' lock'}${k === L.fr ? ' on' : ''}" data-fr="${k}" ${ok ? '' : 'disabled'}>${frameWrap(inner, 0, k, true)}<b>${esc(n)}</b><small>${ok ? (k === L.fr ? 'aktiv' : 'frei') : 'ab Level ' + need}</small></button>`; }).join('')}</div>`;
    sh.body.onclick = async e => { const b = e.target.closest('[data-fr]'); if (!b || b.disabled) return;
      const r = await B.act(b, () => API.post('/api/level/frame', { fr: b.dataset.fr })); if (!r) return;
      SFX.play('tap'); E.level.fr = r.fr; if (LV[me]) LV[me][1] = r.fr; else LV[me] = [E.level.lv, r.fr]; sh.hidden = true; xpRender(); B.refreshAll && B.refreshAll(); };
    sh.hidden = false;
  }
  B.frameOf = name => { const fr = (LV[name] || [0, 'pappe'])[1] || 'pappe'; return { fr, n: frN(fr), html: frameWrap(av0(name, 'big') || `<span class="av big">${esc([...name][0].toUpperCase())}</span>`, 0, fr, true) }; }; // 27.12.2026: Reiter „Looks“, auch bei anderen Spielern
  B.openFrames = () => E && E.level && frameSheet(); B.xpClick = xpClick; B.myFrame = () => (E && E.level ? { fr: E.level.fr, n: frN(E.level.fr), html: frameWrap(av0(G.S.name, 'big') || `<span class="av big">${esc([...G.S.name][0].toUpperCase())}</span>`, 0, E.level.fr, true) } : null); // 23.12.2026: für look.js
  function lvUp() {
    const L = E && E.level; if (!L || !G.S) return;
    const k = 'lvSeen:' + G.S.name; let old = 0; try { old = +localStorage.getItem(k) || 0; } catch { /* egal */ }
    if (old && L.lv > old) { SFX.play('reveal3'); G.toast(`Level ${L.lv}! +${L.lv - old} Skillpunkt${L.lv - old > 1 ? 'e' : ''}${L.open.length ? ' · Belohnung wartet im Profil' : ''}`); }
    if (old && old < 10 && L.lv >= 10 && B.xgMio) setTimeout(() => B.xgMio(), 2800); // 1 Mio Bronze aus dem Weihnachtsgeschenk
    try { localStorage.setItem(k, L.lv); } catch { /* egal */ }
    if (LV[G.S.name]) LV[G.S.name][0] = L.lv;
    const pct = L.next ? Math.round((L.xp - L.cur) / (L.next - L.cur) * 100) : 100;
    if (B.dock) B.dock('l', { ic: String(L.lv), p: pct, ready: L.open.length, name: 'Level ' + L.lv, fn: goLevel }); // Knopf unten links: Level + Fortschritt
  }
  /* 20.12.2026: Level-Knopf unten links holt offene Belohnungen direkt ab (ein Tipp statt drei) */
  const goLevel = () => { if (E && E.level && E.level.open.length) { const b = document.querySelector('.qd-l'); lvClaim(b); return; } goLevel0(); };
  const goLevel0 = () => { document.querySelector('.tabs button[data-v="profile"]').click(); setTimeout(() => { const t = document.querySelector('[data-pf="x"]'); if (t) t.click(); }, 80); };

  /* ---------- Händler ---------- */
  /* 23.12.2026: Rang/Level ganz oben, darunter der Händler hinter dem Tresen, darunter vier Münz-Kacheln.
     Eine Kachel öffnet ein ganzes Fenster mit allen Tauschen, die man mit dieser Münze bezahlt. */
  let TV = null, trC = null; const KS = ['b', 's', 'g', 'd'], UV = { b: 1, s: 1e6, g: 1e12, d: 1e18 };
  document.body.insertAdjacentHTML('beforeend', '<div id="trFull" class="lkw" data-noswipe role="dialog" aria-modal="true" aria-label="Tausche" hidden></div>');
  const TF = document.getElementById('trFull'), inTR = b => !!b && ((TV && TV.contains(b)) || TF.contains(b));
  const LKI = '<svg class="tk-lk" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="11" width="12" height="9" rx="2.500"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/></svg>';
  const AR = '<svg class="tr-ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 7l5 5-5 5"/></svg>';
  const sN = n => { const f = (v, u) => v.toLocaleString('de-DE', { maximumFractionDigits: v >= 100 ? 0 : v >= 10 ? 1 : 2 }) + ' ' + u; return n >= 1e15 ? f(n / 1e15, 'Brd') : n >= 1e12 ? f(n / 1e12, 'Bio') : n >= 1e9 ? f(n / 1e9, 'Mrd') : n >= 1e6 ? f(n / 1e6, 'Mio') : fmtN(n); };
  const need = ([r, l]) => `ab Rang ${r}${l > 1 ? ` · Level ${l}` : ''}`;
  const trBal = k => (k === 'b' ? (B.getCoins() && B.getCoins().inf ? '∞' : sN((B.getCoins() || {}).c || 0)) : sN(E.w2[k]));
  function trRender(el) {
    TV = el; if (!E) { el.innerHTML = '<p class="empty-note">Lädt …</p>'; load(); return; }
    const T = E.trader, img = ART && ART.H && ART.H.img, L = T.lvl || { r: 0, l: 0 }, RN = { b: 1, s: 1, g: 2, d: 3 };
    el.innerHTML = `<div class="tr-wrap">${trLvl(T)}
      <div class="tr-stall">${img ? `<img class="tr-man" src="${esc(img)}" alt="Händler" draggable="false">` : G.S.admin ? '<div class="tr-man tr-ph">Bild im Editor:<br>Einstellungen → Händler</div>' : ''}
        <div class="tr-side"><div class="tr-say"><span>Neue Ware in</span><b>${dur(T.ends - Date.now())}</b></div>${T.reset && L.r ? '<button class="btn tr-rst" type="button" data-trr>Jetzt auffüllen<small>Promo mit PSA 10 abgeben</small></button>' : ''}</div><div class="tr-desk"></div></div>
      <div class="tr-cs">${KS.map(k => { const O = T.offers.filter(o => o.pay.c === k), left = O.reduce((a, o) => a + Math.max(0, o.lim - o.used), 0), lock = !O.length;
        return `<button type="button" class="tr-c c-${k}${lock ? ' lock' : ''}" data-trc="${k}"${lock ? ' aria-disabled="true"' : ''}><b>${CUR[k]}</b>${lock ? `<small>${L.r ? need([RN[k], 1]) : 'Händler kaufen'}</small>${LKI}` : `<small>${trBal(k)}</small><i>${left ? `${left} Tausche` : 'leer'}</i>`}</button>`; }).join('')}</div></div>`;
    if (trC) trWin();
  }
  /* ganzes Fenster: Tausche einer Münze, nach Ziel sortiert, jeweils klein und groß */
  function trWin() {
    const T = E.trader, k = trC, L = T.lvl || { r: 0 }, O = T.offers.filter(o => o.pay.c === k), to = KS.filter(x => O.some(o => o.get.c === x)), lk = (T.locked || []).filter(x => x.pay === k && !to.includes(x.get));
    const y = TF.querySelector('.tw-s') ? TF.querySelector('.tw-s').scrollTop : 0;
    TF.innerHTML = `<div class="xf-top"><button type="button" class="lk-back" data-trx aria-label="Zurück"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><b>${CUR[k]} tauschen<small>Du hast ${trBal(k)}</small></b></div>
      <div class="tw-t">${KS.map(x => { const ok = T.offers.some(o => o.pay.c === x); return `<button type="button" class="c-${x}${x === k ? ' on' : ''}" data-trc="${x}"${ok ? '' : ' disabled'} aria-pressed="${x === k}">${CUR[x]}</button>`; }).join('')}</div>
      <div class="tw-s">${to.map(g => { const Q = O.filter(o => o.get.c === g), same = Q.length > 1 && Q[0].pay.n === Q[1].pay.n, P = same ? [Q[0].used < Q[0].lim ? Q[0] : Q[1]] : Q, o = P[0], dv = Math.round((o.get.n * UV[g] / (o.pay.n * UV[k]) - 1) * 1000) / 10; // Abweichung vom Normalkurs
        return `<section class="tw-g f-${k} t-${g}"><header><b>${CUR[k]}</b>${AR}<b>${CUR[g]}</b><em class="tr-dv ${dv >= 0 ? 'up' : 'dn'}">${dv > 0 ? '+' : dv < 0 ? '−' : '±'}${Math.abs(dv).toLocaleString('de-DE')} %</em></header>
          <div class="tw-p${P.length < 2 ? ' one' : ''}">${P.map(o => { const rest = Math.max(0, o.lim - o.used); return `<div class="tw-o"><small><b>${same ? '' : o.size === 'big' ? 'Groß' : 'Klein'}</b>${rest} von ${o.lim}</small><span class="tw-a">${B.mcoin(k, 'sm')}${sN(o.pay.n)}</span>${AR}<span class="tw-a g">${B.mcoin(g, 'sm')}${sN(o.get.n)}</span><button class="btn" type="button" data-tr="${o.k}" data-x="${o.x}" ${rest ? '' : 'disabled'}>${rest ? 'Tauschen' : 'Leer'}</button></div>`; }).join('')}</div></section>`; }).join('')}
        ${lk.map(x => `<section class="tw-g off f-${k} t-${x.get}"><header><b>${CUR[k]}</b>${AR}<b>${CUR[x.get]}</b><em>${LKI}${need(x.need)}</em></header></section>`).join('')}</div>`;
    TF.querySelector('.tw-s').scrollTop = y;
  }
  const trClose = () => { if (TF.hidden) return; trC = null; TF.hidden = true; document.documentElement.classList.remove('xf-on'); };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-trx]')) { SFX.play('tap'); trClose(); return; }
    const b = e.target.closest('[data-trc]'); if (!inTR(b) || b.disabled) return; SFX.play('tap'); const k = b.dataset.trc, T = E.trader;
    if (!T.offers.some(o => o.pay.c === k)) { G.toast(T.lvl && T.lvl.r ? `${CUR[k]} gibt es ${need([{ b: 1, s: 1, g: 2, d: 3 }[k], 1])}` : 'Kauf erst den Händler'); return; }
    if (trC !== k) TF.innerHTML = ''; trC = k; trWin(); TF.hidden = false; document.documentElement.classList.add('xf-on');
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('.sheet:not([hidden])')) trClose(); });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-tr]'); if (!inTR(b)) return;
    const of = E && E.trader.offers.find(o => o.k === +b.dataset.tr);
    if (!(of && B.small && B.small(of.pay.n, of.pay.c)) && !b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = 'Sicher?'; setTimeout(() => { if (b.isConnected) { b.classList.remove('armed'); b.textContent = 'Tauschen'; } }, 3000); return; }
    const r = await B.act(b, () => API.post('/api/trader', { k: +b.dataset.tr, x: +b.dataset.x }));
    if (r) { SFX.play('reveal2'); G.toast(`Getauscht: ${B.cmT(r.done.pay.n, r.done.pay.c)} gegen ${B.cmT(r.done.get.n, r.done.get.c)}`); apply(r); } else load();
  });
  const RKN = ['', 'Silber', 'Gold', 'Diamant'];
  function trLvl(T) { // Rang + Level des Händlers, Knopf fürs nächste Level
    const L = T.lvl || { r: 0, l: 0 }, nx = T.next;
    if (!L.r) return `<div class="tr-lv"><h3>Noch kein Händler</h3><p>Rang 1 tauscht Bronze und Silber, später kommen Gold und Diamant dazu.</p>
      <button class="btn prime" type="button" data-trl>Händler kaufen · ${amt('b', nx.n)}</button></div>`;
    const left = 5 - L.l + (L.r < 3 ? 1 : 0);
    return `<div class="tr-lv"><h3>Rang ${L.r}<i></i>Level ${L.l}</h3><p>${!nx ? 'Höchstes Level erreicht' : L.r < 3 ? `Noch <b>${left} Level</b> bis Rang ${L.r + 1} · ${RKN[L.r + 1]}` : `Noch <b>${left} Level</b> bis zum Höchstlevel`}</p>
      <div class="tr-rks">${[1, 2, 3].map(r => `<div class="tr-rk r${r}${r < L.r ? ' done' : r === L.r ? ' now' : ''}"><span>${[1, 2, 3, 4, 5].map(l => `<i class="${r < L.r || (r === L.r && l <= L.l) ? 'on' : nx && nx.to.r === r && nx.to.l === l ? 'nx' : ''}"></i>`).join('')}</span><small>Rang ${r} · ${RKN[r]}</small></div>`).join('')}</div>
      ${nx ? `<button class="btn prime" type="button" data-trl>${nx.to.r > L.r ? `Rang ${nx.to.r} freischalten` : `Auf Level ${nx.to.l}`} · ${amt(nx.c, nx.n)}</button>` : ''}</div>`;
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-trl]'); if (!inTR(b)) return;
    if (!b.classList.contains('armed')) { b.classList.add('armed'); const t = b.innerHTML; b.textContent = 'Sicher?'; setTimeout(() => { if (b.isConnected && b.classList.contains('armed')) { b.classList.remove('armed'); b.innerHTML = t; } }, 3000); return; }
    const r = await B.act(b, () => API.post('/api/trader/level', {}));
    if (r) { SFX.play('reveal3'); G.toast(r.up.l === 1 ? (r.up.r === 1 ? 'Händler gekauft!' : `Händler Rang ${r.up.r}!`) : `Händler Level ${r.up.l}`); apply(r); }
  });
  window.ECON = { trader: el => trRender(el), load };
  B.econOn = () => !!E;
  /* Kontostand oben ohne Neuladen: jede Antwort mit w2 (Silber/Gold/Diamant) oder coins aktualisiert die Anzeige – keine zusätzlichen Abfragen */
  const syncBal = r => { try { if (r && r.w2 && E && typeof r.w2.s === 'number') { E.w2 = r.w2; pill(); } if (r && r.coins && typeof r.coins === 'object' && 'c' in r.coins && B.setCoins) B.setCoins(r.coins); } catch { /* egal */ } return r; };
  const pG = API.get, pP = API.post; API.get = async (...a) => syncBal(await pG(...a)); API.post = async (...a) => { const r = await pP(...a); return /^\/api\/casino\/(wheel|slot\/|gum)/.test(a[0]) ? r : syncBal(r); }; B.syncBal = syncBal; // 24.12.2026: im Casino erst nach der Animation (sonst sieht man den Gewinn schon oben)
  B.w2 = () => (E ? E.w2 : { s: 0, g: 0, d: 0 });

  /* ---------- Übersicht beim Tippen auf den Kontostand ---------- */
  const goMarket = () => { document.querySelector('.tabs button[data-v="market"]').click(); setTimeout(() => { const t = document.querySelector('[data-top="trader"]'); if (t) t.click(); }, 60); };
  const goAbx = () => { document.querySelector('.tabs button[data-v="home"]').click(); setTimeout(() => { const t = document.querySelector('[data-hm="a"]'); if (t) t.click(); }, 60); };
  B.coinSheet = () => {
    if (!E) return false;
    const sh = B.sheet('fcSheet', ''), c = B.getCoins() || {}, v = { b: c.inf ? '∞' : fmtN(c.c), s: fmtN(E.w2.s), g: fmtN(E.w2.g), d: fmtN(E.w2.d) };
    sh.body.innerHTML = `<div class="cw-grid">${['b', 's', 'g', 'd'].map(k => `<div class="cw c-${k}">${B.mcoin(k, 'xl')}<b>${v[k]}</b><small>${CUR[k]}</small></div>`).join('')}</div>
      <p class="cw-rate">1 Silber = 1 Mio Bronze · 1 Gold = 1 Mio Silber · 1 Diamant = 1 Mio Gold</p>
      <div class="cw-go"><button class="btn" type="button" data-cw="tr">Händler</button><button class="btn" type="button" data-cw="tk">Aufgaben</button><button class="btn" type="button" data-cw="ab">Auto-Öffner</button></div>`;
    sh.body.onclick = e => { const b = e.target.closest('[data-cw]'); if (!b) return; sh.hidden = true; SFX.play('tap'); if (b.dataset.cw === 'tr') goMarket(); else if (b.dataset.cw === 'ab') goAbx(); else if (B.openTasks) B.openTasks(); };
    sh.hidden = false; return true;
  };

  (B.ready ||= []).push(() => { load(); loadLv(); });
  setInterval(() => { if (!document.hidden && E) loadLv(); }, 300000); // Level der anderen alle 5 Min.
  setTimeout(() => { if (!E) load(); }, 3000);
  /* Automat-Anzeige läuft lokal weiter (keine Server-Abfragen) */
  setInterval(() => { if (document.hidden || !E) return; homeTabs(); if (HV && !HV.hidden && E.abox.run && !busy && !ARM) { const m = HV.querySelector('.abm'); if (m) m.outerHTML = machine(); } }, 5000);
  const ov = G.onView; G.onView = v => { ov && ov(v); if (v === 'profile') pfTabs(); };
  new MutationObserver(() => { if (E && !$('#pfSeg') && $('#profBody') && $('#profBody').firstElementChild) pfTabs(); }).observe(document.getElementById('profBody'), { childList: true });
})();
