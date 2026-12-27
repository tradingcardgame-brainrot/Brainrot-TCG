/* Beta (1.10 + 1.20) – wird nur für den Admin geladen (siehe loadBeta in js/game.js).
   1.10: Hinweis „Als App installieren“, Ranglisten, Profilbild aus eigenen Karten.
   1.20: Freakcoins + Aufgaben (coins.js), Markt (market.js), Clans (clan.js). */
(function () {
  const $ = s => document.querySelector(s);
  const T = window.TCG, esc = T.esc;
  const VERSION = '1.40';
  const SELF = (document.currentScript && document.currentScript.src) || '';
  const busy = (b, on) => { if (b) { b.disabled = on; b.classList.toggle('busy', on); } };
  async function act(btn, fn) { busy(btn, true); try { return await fn(); } catch (e) { G.toast(e.message); return null; } finally { busy(btn, false); } }

  /* ============ Profilbilder (Cache aus Server-Antworten) ============ */
  const AV = {};
  const origGet = API.get;
  function onMe(r) { if (!G.S) return; AV[G.S.name] = r.avatar || null; if ('clan' in r) G.S.clan = r.clan; if (r.limn) G.S.limn = r.limn; if (r.coins && BETA.setCoins) BETA.setCoins(r.coins); }
  API.get = async p => {
    const r = await origGet(p);
    try {
      if (p === '/api/me') onMe(r);
      if (/^\/api\/user\/[^/]+$/.test(p) && r.name) AV[r.name] = r.avatar || null;
      if (p === '/api/friends' && r.avatars) Object.assign(AV, r.avatars);
      if (p.startsWith('/api/leaderboard')) [...r.rows, ...(r.adm || [])].forEach(x => { AV[x.name] = x.avatar || null; });
      if (p === '/api/clan' && r.clan) r.clan.members.forEach(m => { AV[m.name] = m.avatar || null; });
    } catch { /* egal */ }
    return r;
  };
  const artOf = id => { const c = G.byId.get(id); const i = c && c.img; return i ? (i.art || i.bg || i.cut || null) : null; };
  function avImg(av, cls = '', name = '') {
    const src = av && artOf(av.card);
    if (!src) return null;
    return `<span class="av av-img ${cls}"><img src="${esc(src)}" alt="" draggable="false" style="--ax:${av.x}%;--ay:${av.y}%;--az:${av.z}"></span>`;
  }
  const fmtN = n => { n = Number(n || 0); const a = Math.abs(n); // ab 1 Mio abgekürzt
    if (a >= 1e9) return (n / 1e9).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' Mrd';
    if (a >= 1e6) return (n / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' Mio';
    return n.toLocaleString('de-DE'); };
  const sym = r => { const R = T.RAR[r]; return R ? (R.lad === 'p' ? '◆' : R.lad === 's' ? '★' : '✦').repeat(R.n) : ''; };
  const cardOf = id => G.byId.get(id) || { id, rarity: 'p1', name: '', img: {} };
  /* Sheet (Bottom-Panel) bei Bedarf anlegen */
  function sheet(id, cls = 'tall') {
    let sh = document.getElementById(id);
    if (!sh) {
      document.body.insertAdjacentHTML('beforeend', `<div class="sheet" id="${id}" hidden><div class="scrim" data-close></div>
        <div class="panel ${cls}" role="dialog" aria-modal="true"><button class="x" type="button" data-close aria-label="Schließen">×</button><div class="sh-body"></div></div></div>`);
      sh = document.getElementById(id);
      sh.addEventListener('click', e => { if (e.target.closest('[data-close]')) { sh.hidden = true; sh.onclose && sh.onclose(); } });
      // 1.21: Inhalt beim Schließen leeren – große Kartenbilder sonst im Speicher (iPhone stürzt sonst ab)
      new MutationObserver(() => { if (sh.hidden) { clearTimeout(sh._clr); sh._clr = setTimeout(() => { if (sh.hidden) sh.querySelector('.sh-body').innerHTML = ''; }, 400); } })
        .observe(sh, { attributes: true, attributeFilter: ['hidden'] });
    }
    sh.body = sh.querySelector('.sh-body');
    return sh;
  }
  /* 1.21: Sparmodus für Karten-Effekte (siehe css/next.css und js/card.js) */
  // document.documentElement.classList.add('perf'); // 10.12.2026: aus – Spiel rendert Karten exakt wie die (flackerfreie) Effekt-Testseite
  const opEl = document.getElementById('op');
  if (opEl) {
    let tOp = 0;
    new MutationObserver(() => {
      clearTimeout(tOp);
      if (opEl.hidden) { document.documentElement.classList.remove('op-open'); T.resume && T.resume(); }
      else tOp = setTimeout(() => { if (!opEl.hidden) document.documentElement.classList.add('op-open'); }, 450); // erst wenn das Opening ganz eingeblendet ist
    }).observe(opEl, { attributes: true, attributeFilter: ['hidden'] });
  }
  const BETA = window.BETA = { VERSION, vip: () => !!(G.S && (G.S.admin || String(G.S.name || '').toLowerCase() === 'jonas')), // 21.12.2026: Admin + Jonas
 av: (name, cls) => avImg(AV[name], cls, name), AV, act, esc, fmtN, sym, cardOf, sheet, $ };

  /* ============ Einmaliger Hinweis: Als App installieren ============ */
  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(ua);
  const isMac = /Macintosh/.test(ua) && !isIOS, isWin = /Windows/.test(ua);
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function detect() {
    if (isIOS) return { os: 'ios', br: /CriOS/.test(ua) ? 'chrome' : /FxiOS/.test(ua) ? 'firefox' : /EdgiOS/.test(ua) ? 'edge' : 'safari' };
    if (isAndroid) return { os: 'android', br: /SamsungBrowser/.test(ua) ? 'samsung' : /Firefox/.test(ua) ? 'firefox' : /EdgA/.test(ua) ? 'edge' : 'chrome' };
    if (isMac || isWin) return { os: isMac ? 'mac' : 'windows', br: /Edg\//.test(ua) ? 'edge' : /Firefox/.test(ua) ? 'firefox' : /Chrome\//.test(ua) ? 'chrome' : /Safari\//.test(ua) ? 'safari' : 'other' };
    return { os: null, br: null };
  }
  const OSN = { ios: 'iPhone / iPad', android: 'Android', mac: 'Mac', windows: 'Windows' };
  function steps(os, br) {
    if (os === 'ios') return br === 'safari'
      ? ['Unten in der Leiste auf <b>Teilen</b> tippen (Quadrat mit Pfeil nach oben).', 'Nach unten scrollen und <b>„Zum Home-Bildschirm“</b> wählen.', 'Oben rechts auf <b>„Hinzufügen“</b> tippen.']
      : ['Auf das <b>Teilen-Symbol</b> tippen (Quadrat mit Pfeil nach oben).', '<b>„Zum Home-Bildschirm“</b> wählen und bestätigen.', 'Fehlt der Punkt: die Seite in <b>Safari</b> öffnen und dort hinzufügen.'];
    if (os === 'android') return br === 'chrome'
      ? ['Oben rechts auf <b>⋮</b> tippen.', '<b>„Zum Startbildschirm hinzufügen“</b> wählen.', '<b>„Installieren“</b> bestätigen.']
      : ['Das <b>Browser-Menü</b> öffnen.', '<b>„Zum Startbildschirm hinzufügen“</b> oder <b>„App installieren“</b> wählen.', 'Klappt es nicht: die Seite in <b>Chrome</b> öffnen und dort hinzufügen.'];
    if (os === 'mac' && br === 'safari') return ['In der Menüleiste <b>Ablage → Zum Dock hinzufügen</b> wählen (ab macOS Sonoma).', 'Auf <b>„Hinzufügen“</b> klicken.', 'Die App liegt jetzt im Dock.'];
    if (br === 'chrome' || br === 'edge') return ['In der Adressleiste rechts auf das <b>Installieren-Symbol</b> klicken.', 'Oder im Menü <b>⋮ / …</b>: <b>„Speichern und teilen“ → „Seite als App installieren“</b> bzw. <b>„Apps“ → „Als App installieren“</b>.', '<b>„Installieren“</b> bestätigen.'];
    return ['In diesem Browser geht das meist nicht.', `Öffne die Seite in <b>${os === 'mac' ? 'Safari' : 'Chrome oder Edge'}</b> und installiere sie dort.`];
  }
  function installSheet(force) {
    let sh = $('#instSheet');
    if (!sh) {
      document.body.insertAdjacentHTML('beforeend', `<div class="sheet" id="instSheet" hidden><div class="scrim"></div>
        <div class="panel" role="dialog" aria-modal="true" aria-labelledby="instTitle"><div id="instBody"></div></div></div>`);
      sh = $('#instSheet');
    }
    const d = detect();
    const body = (os, br) => {
      if (!os) return `<h3 id="instTitle">Als App installieren</h3><p class="hint-s">Welches Gerät benutzt du gerade?</p>
        <div class="inst-os">${Object.entries(OSN).map(([k, n]) => `<button class="btn" type="button" data-os="${k}">${n}</button>`).join('')}</div>`;
      return `<div class="inst-head"><span class="inst-ic" aria-hidden="true"></span><div><h3 id="instTitle">Gen 1 als App</h3><p>${OSN[os]}${br && br !== 'other' ? ' · ' + br[0].toUpperCase() + br.slice(1) : ''}</p></div></div>
        <p class="hint-s">So startet das Spiel im Vollbild wie eine richtige App – mit eigenem Symbol auf dem ${os === 'mac' || os === 'windows' ? 'Computer' : 'Home-Bildschirm'}.</p>
        <ol class="inst-steps">${steps(os, br).map(s => `<li>${s}</li>`).join('')}</ol>
        <p class="inst-note">Danach die App öffnen und dich <b>einmal neu anmelden</b> – die App hat einen eigenen Speicher.</p>
        <div class="inst-acts"><button class="btn" type="button" data-other>Anderes Gerät</button><button class="btn prime" type="button" data-ok>Verstanden</button></div>`;
    };
    const show = (os, br) => { $('#instBody').innerHTML = body(os, br); };
    show(d.os, d.br);
    sh.hidden = false;
    sh.onclick = e => {
      const o = e.target.closest('[data-os]');
      if (o) { const os = o.dataset.os; show(os, os === 'ios' ? 'safari' : os === 'mac' ? 'safari' : 'chrome'); return; }
      if (e.target.closest('[data-other]')) { show(null); return; }
      if (e.target.closest('[data-ok]')) { sh.hidden = true; API.post('/api/flags', { k: 'install' }).catch(() => {}); }
    };
  }
  async function maybeInstallHint() {
    const fl = await (BETA.flagsP = API.get('/api/flags').catch(() => null)); if (!fl) return; const flags = fl.flags; // auch für die Führung (tour.js)
    if (flags.includes('install')) return;
    if (standalone()) { API.post('/api/flags', { k: 'install' }).catch(() => {}); return; } // läuft schon als App
    setTimeout(() => { if ($('#gift') && !$('#gift').hidden) { const w = setInterval(() => { if ($('#gift').hidden) { clearInterval(w); installSheet(); } }, 500); } else installSheet(); }, 900);
  }

  /* ============ Ranglisten (im Profil) ============ */
  const CATS = [['cards', 'Karten'], ['coins', 'Freakcoins'], ['packs', 'Packs'], ['trades', 'Tausche'], ['rare', 'Seltenheit'], ['god', 'God Packs']];
  BETA.CATS = CATS; // 20.12.2026: econ.js hängt für Tester „Level“ an
  const CCATS = [['rating', 'Clan-Rating'], ['cards', 'Karten'], ['coins', 'Freakcoins']];
  let rk = { who: 'players', cat: 'cards', ccat: 'rating', scope: 'global', coin: 'all', data: null };
  const RKC = [['all', 'Gesamt'], ['b', 'Bronze'], ['s', 'Silber'], ['g', 'Gold'], ['d', 'Diamant']], rkCat = () => (rk.cat === 'coins' && rk.coin !== 'b' ? 'coins_' + rk.coin : rk.cat); // 27.12.2026: Freakcoins je Münze + gesamt
  function openRank(who) {
    const sh = sheet('rkSheet');
    if (who) rk.who = who;
    sh.body.innerHTML = `<div class="rk-head"><h2>Ranglisten</h2></div>
      <div class="seg" id="rkWho"><button type="button" data-who="players">Spieler</button><button type="button" data-who="clans">Clans</button></div>
      <div class="seg sm" id="rkScope"><button type="button" data-sc="global">Global</button><button type="button" data-sc="friends">Freunde</button></div>
      <div class="chips" id="rkCats"></div><div class="seg sm" id="rkCoin" hidden></div><div id="rkBody"></div>`;
    sh.hidden = false;
    sh.body.onclick = async e => {
      const w = e.target.closest('[data-who]'); if (w) { rk.who = w.dataset.who; SFX.play('tap'); loadRank(); return; }
      const sc = e.target.closest('[data-sc]'); if (sc) { rk.scope = sc.dataset.sc; SFX.play('tap'); loadRank(); return; }
      const c = e.target.closest('[data-cat]'); if (c) { if (rk.who === 'clans') rk.ccat = c.dataset.cat; else rk.cat = c.dataset.cat; SFX.play('tap'); loadRank(); return; }
      const co = e.target.closest('[data-rkc]'); if (co) { rk.coin = co.dataset.rkc; SFX.play('tap'); loadRank(); return; }
      const add = e.target.closest('[data-add]'), acc = e.target.closest('[data-acc]'), u = e.target.closest('[data-u]'), info = e.target.closest('[data-info]'), cl = e.target.closest('[data-clan]');
      if (add) { if (await act(add, () => API.post('/api/friends/add', { name: add.dataset.add }))) { G.toast(`Anfrage an ${add.dataset.add} gesendet`); loadRank(); } return; }
      if (acc) { if (await act(acc, () => API.post('/api/friends/accept', { name: acc.dataset.acc }))) { G.toast('Ihr seid jetzt Freunde'); loadRank(); } return; }
      if (info) { G.toast('Punkte je Karte: ◆1 ◆◆2 ◆◆◆4 ◆◆◆◆4 ★16 ★★40 ★★★80 ★★★★300 ★★★★★800 ✦40 ✦✦200 ✦✦✦1000'); return; }
      if (cl) { BETA.showClan && BETA.showClan(+cl.dataset.clan); return; }
      if (u) G.showUser(u.dataset.u);
    };
    loadRank();
  }
  async function loadRank() {
    const sh = $('#rkSheet'); if (!sh) return;
    const pl = rk.who === 'players';
    sh.querySelectorAll('#rkWho button').forEach(b => b.setAttribute('aria-selected', b.dataset.who === rk.who));
    sh.querySelectorAll('#rkScope button').forEach(b => b.setAttribute('aria-selected', b.dataset.sc === rk.scope));
    $('#rkScope').hidden = !pl;
    $('#rkCats').innerHTML = (pl ? CATS : CCATS).map(([k, n]) => `<button class="chip" type="button" data-cat="${k}" aria-pressed="${k === (pl ? rk.cat : rk.ccat)}">${n}</button>`).join('');
    const cs = $('#rkCoin'); cs.hidden = !(pl && rk.cat === 'coins'); cs.innerHTML = RKC.map(([k, n]) => `<button type="button" data-rkc="${k}" aria-selected="${k === rk.coin}">${n}</button>`).join('');
    $('#rkBody').innerHTML = '<p class="loading">Lädt …</p>';
    try { rk.data = await API.get(pl ? `/api/leaderboard?cat=${rkCat()}&scope=${rk.scope}` : `/api/clans/leaderboard/${rk.ccat}`); rk.data.who = rk.who; }
    catch (e) { $('#rkBody').innerHTML = `<p class="empty-note">${esc(e.message)}</p>`; return; }
    renderRank();
  }
  const coinV = n => `<span class="fcv">${BETA.coin ? BETA.coin('sm') : ''}${fmtN(n)}</span>`;
  const val = (r, cat) => /^coins/.test(cat) ? (cat === 'coins_all' ? `${BETA.pf(r.v)}<small>in Bronze</small>` : `<span class="fcv">${BETA.mcoin((cat.split('_')[1] || 'b'), 'sm')}${fmtN(r.v)}</span><small>${RKC.find(c => c[0] === (cat.split('_')[1] || 'b'))[1]}</small>`) : cat === 'level' ? `Lvl ${((BETA.LV || {})[r.name] || [1])[0]}<small>${fmtN(r.v)} XP</small>` : cat === 'cards' ? `${fmtN(r.v)}<small>${r.sub} verschieden</small>` : cat === 'rare' ? `${fmtN(r.v)}<small>Punkte</small>`
    : cat === 'packs' ? `${fmtN(r.v)}<small>Packs</small>` : cat === 'trades' ? `${fmtN(r.v)}<small>Tausche</small>` : cat === 'coins' ? `${coinV(r.v)}<small>Freakcoins</small>` : `${fmtN(r.v)}<small>God Packs</small>`;
  const cval = (r, cat) => cat === 'rating' ? `${fmtN(r.v)}<small>Rating</small>` : cat === 'cards' ? `${fmtN(r.v)}<small>Karten</small>` : `${coinV(r.v)}<small>Freakcoins</small>`;
  function renderRank() {
    const d = rk.data, me = G.S.name;
    if (d.who === 'clans') {
      $('#rkBody').innerHTML = (d.cat === 'rating' ? '<button class="rk-info" type="button" data-info>Wie wird das Clan-Rating berechnet?</button>' : '')
        + (d.rows.length ? d.rows.map(r => `<div class="rk-row ${r.mine ? 'me' : ''} ${r.rank <= 3 ? 'top' + r.rank : ''}"><span class="rk-pos">${r.rank}</span>
          <button class="rk-who" type="button" data-clan="${r.id}">${BETA.crest ? BETA.crest(r.name, 'sm') : ''}<span class="rk-n">${esc(r.name)}<small>${r.members}/20 Mitglieder · ${r.open ? 'offen' : 'nur Einladung'}</small></span></button>
          <span class="rk-v">${cval(r, d.cat)}</span></div>`).join('') : '<p class="empty-note">Noch keine Clans. Gründe den ersten unter Freunde → Clan.</p>');
      return;
    }
    const row = r => {
      const btn = r.rel === 'none' ? `<button class="btn small prime" type="button" data-add="${esc(r.name)}" aria-label="${esc(r.name)} als Freund hinzufügen">+ Freund</button>`
        : r.rel === 'incoming' ? `<button class="btn small" type="button" data-acc="${esc(r.name)}">Annehmen</button>`
        : r.rel === 'outgoing' ? '<span class="muted">gesendet</span>' : '';
      return `<div class="rk-row ${r.rel === 'me' ? 'me' : ''} ${r.rank <= 3 ? 'top' + r.rank : ''}"><span class="rk-pos">${r.rank}</span>
        <button class="rk-who" type="button" data-u="${esc(r.name)}">${(BETA.av(r.name, '') || `<span class="av">${esc([...r.name][0].toUpperCase())}</span>`)}<span class="rk-n">${esc(r.name)}</span></button>
        <span class="rk-v">${val(r, d.cat)}</span>${btn}</div>`;
    };
    const inList = d.rows.some(r => r.name === me);
    $('#rkBody').innerHTML = (d.cat === 'rare' ? `<button class="rk-info" type="button" data-info>Wie werden Seltenheits-Punkte berechnet?</button>` : '')
      + (d.adm && d.adm.length ? `<div class="rk-adm"><div class="rk-adm-h">Admin-Rangliste</div>${d.adm.map(r => `<div class="rk-row ${r.rel === 'me' ? 'me' : ''}"><span class="rk-pos">${r.rank}</span><button class="rk-who" type="button" data-u="${esc(r.name)}">${(BETA.av(r.name, '') || `<span class="av">${esc([...r.name][0].toUpperCase())}</span>`)}<span class="rk-n">${esc(r.name)}</span></button><span class="rk-v">${val(r, d.cat)}</span></div>`).join('')}</div>` : '') // 21.12.2026
      + (d.rows.length ? d.rows.map(row).join('') : `<p class="empty-note">${d.scope === 'friends' ? 'Noch keine Freunde in der Rangliste.' : 'Noch keine Einträge.'}</p>`)
      + (!inList && !d.vip ? `<div class="rk-row me sticky"><span class="rk-pos">${d.me.rank}</span><span class="rk-who">${BETA.av(me, '') || `<span class="av">${esc([...me][0].toUpperCase())}</span>`}<span class="rk-n">Du</span></span><span class="rk-v">${val({ v: d.me.v, sub: '–', name: me }, d.cat)}</span></div>` : '');
  }
  BETA.openRank = openRank;
  BETA.profExtra = () => ''; // Test 12.12.2026: Ranglisten sind jetzt im Tab „Social“
  const RK_LINKS = () => `<div class="sec-h"><h3>Ranglisten</h3></div><div class="rk-links">
    <button class="rk-link" type="button" data-rank="players"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6v17H9zM2.5 10h5.5v11H2.5zM16 13h5.5v8H16z"/></svg><span>Spieler<small>Karten, Freakcoins, Packs …</small></span></button>
    <button class="rk-link" type="button" data-rank="clans"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/></svg><span>Clans<small>Rating, Karten, Freakcoins</small></span></button></div>`;

  /* ============ Profilbild wählen und zuschneiden ============ */
  let crop = null;
  function avatarSheet() {
    let sh = $('#avSheet');
    if (!sh) {
      document.body.insertAdjacentHTML('beforeend', `<div class="sheet" id="avSheet" hidden><div class="scrim" data-close></div>
        <div class="panel tall" role="dialog" aria-modal="true" aria-labelledby="avTitle"><button class="x" type="button" data-close aria-label="Schließen">×</button>
        <h3 id="avTitle">Profilbild</h3><div id="avBody"></div></div></div>`);
      sh = $('#avSheet');
      sh.addEventListener('click', e => { if (e.target.closest('[data-close]')) sh.hidden = true; });
    }
    crop = null; renderAvPick(); sh.hidden = false;
  }
  function renderAvPick() {
    const list = G.allCards.filter(c => G.S.col[c.id] > 0 && artOf(c.id)).sort((a, b) => b.id - a.id);
    $('#avBody').innerHTML = `<p class="hint-s">Wähle das Artwork einer deiner Karten. Danach kannst du den Ausschnitt verschieben und zoomen.</p>
      ${AV[G.S.name] ? '<div class="pk-acts"><button class="btn" type="button" id="avDel">Profilbild entfernen</button></div>' : ''}
      <div class="alb-grid pk-grid" id="avGrid">${list.length ? list.map(c => `<button class="slotc" type="button" data-pick="${c.id}" aria-label="${esc(G.cname(c))}">${G.draw(c, 'mini')}</button>`).join('')
        : '<p class="empty-note">Du hast noch keine Karte mit Artwork.</p>'}</div>`;
  }
  function renderCrop() {
    const c = crop, src = artOf(c.card);
    $('#avBody').innerHTML = `<p class="hint-s">Ziehen zum Verschieben, Regler oder zwei Finger zum Zoomen.</p>
      <div class="crop-wrap"><div class="crop" id="crop"><img src="${esc(src)}" alt="" draggable="false"></div></div>
      <label class="crop-z"><span>Zoom</span><input type="range" id="cropZ" min="1" max="5" step=".01" value="${c.z}"></label>
      <div class="tr-send"><button class="btn" type="button" id="avBack">Andere Karte</button><button class="btn prime" type="button" id="avSave">Speichern</button></div>`;
    applyCrop();
    const el = $('#crop');
    let drag = null, gz = 1;
    el.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, ox: c.x, oy: c.y, w: el.clientWidth }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (!drag) return; c.x = clamp(drag.ox + (e.clientX - drag.x) / drag.w * 100); c.y = clamp(drag.oy + (e.clientY - drag.y) / drag.w * 100); applyCrop(); });
    const end = () => { drag = null; }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', e => { e.preventDefault(); c.z = Math.min(5, Math.max(1, c.z * Math.exp(-e.deltaY * .002))); $('#cropZ').value = c.z; applyCrop(); }, { passive: false });
    el.addEventListener('gesturestart', e => { e.preventDefault(); gz = 1; });
    el.addEventListener('gesturechange', e => { e.preventDefault(); c.z = Math.min(5, Math.max(1, c.z * e.scale / gz)); gz = e.scale; $('#cropZ').value = c.z; applyCrop(); });
    $('#cropZ').addEventListener('input', e => { c.z = +e.target.value; applyCrop(); });
  }
  const clamp = v => Math.max(-100, Math.min(100, Math.round(v * 10) / 10));
  function applyCrop() { const img = $('#crop img'); if (!img) return; img.style.setProperty('--ax', crop.x + '%'); img.style.setProperty('--ay', crop.y + '%'); img.style.setProperty('--az', crop.z); }
  document.addEventListener('click', async e => {
    if (!$('#avSheet') || $('#avSheet').hidden) return;
    const t = e.target.closest('button'); if (!t || !$('#avSheet').contains(t)) return;
    if (t.dataset.pick) { const cur = AV[G.S.name]; crop = { card: +t.dataset.pick, x: 0, y: 0, z: 1.4 }; if (cur && cur.card === crop.card) Object.assign(crop, cur); renderCrop(); return; }
    if (t.id === 'avBack') { crop = null; renderAvPick(); return; }
    if (t.id === 'avDel') { const r = await act(t, () => API.post('/api/avatar', { card: null })); if (r) { AV[G.S.name] = null; $('#avSheet').hidden = true; refreshAll(); } return; }
    if (t.id === 'avSave') {
      const r = await act(t, () => API.post('/api/avatar', crop));
      if (r) { AV[G.S.name] = r.avatar; $('#avSheet').hidden = true; G.toast('Profilbild gespeichert'); refreshAll(); }
    }
  });
  function refreshAll() { if (!$('#v-profile').hidden) G.renderProfile(); if (!$('#v-social').hidden) G.renderSocial(); if ($('#rkSheet') && !$('#rkSheet').hidden && rk.data) renderRank(); }
  BETA.refreshAll = refreshAll;

  /* ============ Einhängen ============ */
  $('#profBody').addEventListener('click', e => {
    if (e.target.closest('.ph-head .av')) { e.stopPropagation(); avatarSheet(); return; }
    const r = e.target.closest('[data-rank]'); if (r) { e.stopPropagation(); SFX.play('tap'); openRank(r.dataset.rank); }
  }, true);
  // Navigation (nur Admin-Beta): Home · Album · Markt · Freunde · Profil
  // Test 12.12.2026: „Freunde“ heißt „Social“, Ranglisten oben im Social-Tab
  const socBtn = document.querySelector('.tabs button[data-v="social"]');
  if (socBtn) [...socBtn.childNodes].forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) n.textContent = 'Social'; });
  const socBody = $('#socBody');
  if (socBody) {
    const addRk = () => { const on = !!document.querySelector('#segBar [data-s="friends"][aria-selected="true"]'), ex = $('#socRk'); if (!on) { if (ex) ex.remove(); return; } /* 22.12.2026: nur noch unter „Freunde“ (stand vorher in allen vier Reitern oben) */ if (!ex) socBody.insertAdjacentHTML('afterbegin', `<div id="socRk">${RK_LINKS()}</div>`); };
    new MutationObserver(addRk).observe(socBody, { childList: true }); addRk();
    socBody.addEventListener('click', e => { const r = e.target.closest('[data-rank]'); if (r) { e.stopPropagation(); SFX.play('tap'); openRank(r.dataset.rank); } }, true);
  }
  const homeBtn = document.querySelector('.tabs button[data-v="home"]');
  if (homeBtn && homeBtn.lastChild.nodeType === 3) homeBtn.lastChild.textContent = 'Home';
  // Einstellungen: Beta-Bereich
  const rows = $('#adminRows');
  if (rows && !$('#betaRows')) rows.insertAdjacentHTML('afterbegin', `<div id="betaRows"><h4>Version ${VERSION} <small class="muted">nur für dich sichtbar</small></h4>
    <button class="row btnrow" type="button" id="bInstall">Hinweis „Als App installieren“ zeigen</button>
    <button class="row btnrow" type="button" id="bAvatar">Profilbild ändern<small>Ausschnitt aus einer deiner Karten</small></button></div>`);
  $('#bInstall').addEventListener('click', () => { $('#settings').hidden = true; installSheet(true); });
  $('#bAvatar').addEventListener('click', () => { $('#settings').hidden = true; avatarSheet(); });



  /* Anti-Flackern: schaltet die drei Effekte ab, die auf manchen Android-Handys flackern
     (Leuchten-Bewegung, Regenbogen-Streifen, Glitzer). Nur für ausgewählte Spieler, gilt pro Gerät. */
  const FX_USERS = ['chrisslock'];
  const AF_KEY = 'tcg.af', AF_CLS = ['x-glowanim', 'x-bands', 'x-glitter'];
  const afGet = () => { try { const v = localStorage.getItem(AF_KEY); if (v !== null) return v === '1'; const old = JSON.parse(localStorage.getItem('tcg.fxoff') || '[]'); return ['glowanim', 'bands', 'glitter'].some(k => old.includes(k)); } catch { return false; } };
  const afApply = on => AF_CLS.forEach(c => document.documentElement.classList.toggle(c, on));
  if (G.S && (G.S.admin || FX_USERS.includes(String(G.S.name).toLowerCase()))) {
    afApply(afGet());
    const anchor = $('#resetOpen');
    if (anchor && !$('#afRow')) {
      anchor.insertAdjacentHTML('beforebegin', `<label class="row" id="afRow"><span>Anti-Flackern<small>Schaltet bewegtes Leuchten, Regenbogen-Streifen und Glitzer ab – falls Karten flackern. Gilt nur auf diesem Gerät.</small></span><input type="checkbox" class="tgl" id="afTgl"></label>`);
      const t = $('#afTgl'); const sync = () => { t.checked = afGet(); };
      sync(); $('#setBtn').addEventListener('click', sync);
      t.addEventListener('change', () => { try { localStorage.setItem(AF_KEY, t.checked ? '1' : '0'); } catch { /* egal */ } afApply(t.checked); });
    }
  }

  /* Module der Version 1.20 nacheinander laden */
  const base = SELF.replace(/beta\.js(\?.*)?$/, ''), v = (SELF.split('?')[1] || '');
  const mods = ['perf', 'pre', 'ui', 'img', 'coins', 'market', 'clan', 'grading', 'casino', 'slot', 'xmas', 'gold', 'promo', 'wert', 'stats', 'gchat', 'gens', 'seen', 'econ'];
  window.CHIP_ON = true; // 24.12.2026 für alle: Slot-Chips, Items, Casino-Tree
  if (window.LOOK) mods.push('chipdata', 'chipicons', 'chip', 'look', 'looks', 'tour'); // 23.12.2026: neues Aussehen (für alle)
  /* 24.12.2026: Große Module erst laden, wenn man sie braucht (Hintergründe, Slot-Looks) – spart beim Start rund 160 KB Code */
  const LZ = {}; BETA.lazy = list => Promise.all(list.map(m => (LZ[m] ||= new Promise(ok => { const sc = document.createElement('script'); sc.src = `${base}${m}.js?${v}`; sc.async = false; sc.onload = ok; sc.onerror = () => { delete LZ[m]; ok(); }; document.body.appendChild(sc); }))));
  /* 14.12.2026: alle Module gleichzeitig laden (async=false hält die Reihenfolge beim Ausführen ein) – vorher nacheinander, je eine Netzwerk-Runde pro Modul */
  let left = mods.length;
  /* 20.12.2026 23:30: beim Start die /api/me-Antwort vom Spiel mitbenutzen statt ein zweites Mal zu laden (liest die ganze Sammlung) */
  const done = () => { if (--left) return; const m0 = window.ME0; if (m0 && Date.now() - m0.t < 60000) { onMe(m0.r); refreshAll(); } else API.get('/api/me').then(r => { window.ME0 = { t: Date.now(), r }; refreshAll(); }).catch(() => {}); maybeInstallHint(); BETA.ready && BETA.ready.forEach(f => f()); requestAnimationFrame(() => requestAnimationFrame(() => window.SPLASH_DONE && window.SPLASH_DONE())); }; // Startbildschirm weg, sobald alle Module da sind und einmal gezeichnet wurde
  for (const m of mods) { const sc = document.createElement('script'); sc.src = `${base}${m}.js?${v}`; sc.async = false; sc.onload = done; sc.onerror = done; document.body.appendChild(sc); }
})();

/* 20.12.2026 (Test Admin): 1-von-X-Karten zeigen unten „Gezogen von NAME“ – der Name bleibt, auch wenn die Karte verkauft wird.
   Server: /api/me + Pack-Antwort liefern limn = { Karte: [{ k, n: Name, o: 1 wenn es meins ist }] } */
window.LIM_BY = c => {
  if (!c || c.fe || !G.S) return '';
  const id = c.id; if (!(c.lim > 0 || id === 401 || id === 402)) return '';
  const rows = (G.S.limn || {})[id] || [], mine = rows.find(r => r.o);
  if (mine) return mine.n;
  if (rows.length === 1) return rows[0].n;
  return (G.S.col && G.S.col[id] > 0) ? G.S.name : '';
};
