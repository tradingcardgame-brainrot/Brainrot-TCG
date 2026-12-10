/* Version 1.10 (Beta) – wird nur für den Admin geladen (siehe loadBeta in js/game.js).
   Inhalt: Hinweis „Als App installieren“, Rangliste (global + Freunde), Profilbild aus eigenen Karten. */
(function () {
  const $ = s => document.querySelector(s);
  const T = window.TCG, esc = T.esc;
  const VERSION = '1.10 Beta';
  const busy = (b, on) => { if (b) { b.disabled = on; b.classList.toggle('busy', on); } };
  async function act(btn, fn) { busy(btn, true); try { return await fn(); } catch (e) { G.toast(e.message); return null; } finally { busy(btn, false); } }

  /* ============ Profilbilder (Cache aus Server-Antworten) ============ */
  const AV = {};
  const origGet = API.get;
  API.get = async p => {
    const r = await origGet(p);
    try {
      if (p === '/api/me' && G.S) AV[G.S.name] = r.avatar || null;
      if (/^\/api\/user\/[^/]+$/.test(p) && r.name) AV[r.name] = r.avatar || null;
      if (p === '/api/friends' && r.avatars) Object.assign(AV, r.avatars);
      if (p.startsWith('/api/leaderboard')) r.rows.forEach(x => { AV[x.name] = x.avatar || null; });
    } catch { /* egal */ }
    return r;
  };
  const artOf = id => { const c = G.byId.get(id); const i = c && c.img; return i ? (i.art || i.bg || i.cut || null) : null; };
  function avImg(av, cls = '', name = '') {
    const src = av && artOf(av.card);
    if (!src) return null;
    return `<span class="av av-img ${cls}"><img src="${esc(src)}" alt="" draggable="false" style="--ax:${av.x}%;--ay:${av.y}%;--az:${av.z}"></span>`;
  }
  const BETA = window.BETA = { av: (name, cls) => avImg(AV[name], cls, name) };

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
    let flags = [];
    try { flags = (await API.get('/api/flags')).flags; } catch { return; }
    if (flags.includes('install')) return;
    if (standalone()) { API.post('/api/flags', { k: 'install' }).catch(() => {}); return; } // läuft schon als App
    setTimeout(() => { if ($('#gift') && !$('#gift').hidden) { const w = setInterval(() => { if ($('#gift').hidden) { clearInterval(w); installSheet(); } }, 500); } else installSheet(); }, 900);
  }

  /* ============ Rangliste ============ */
  const CATS = [['cards', 'Karten'], ['packs', 'Packs'], ['trades', 'Tausche'], ['rare', 'Seltenheit'], ['god', 'God Packs']];
  let rk = { cat: 'cards', scope: 'global', data: null };
  function mountRankTab() {
    if ($('#v-rank')) return;
    document.querySelector('main').insertAdjacentHTML('beforeend', `<section class="view" id="v-rank" hidden>
      <div class="rk-head"><h2>Rangliste</h2><span class="beta-tag">${VERSION}</span></div>
      <div class="seg" id="rkScope"><button type="button" data-sc="global" aria-selected="true">Global</button><button type="button" data-sc="friends" aria-selected="false">Freunde</button></div>
      <div class="chips" id="rkCats"></div><div id="rkBody"></div></section>`);
    const prof = document.querySelector('.tabs button[data-v="profile"]');
    prof.insertAdjacentHTML('beforebegin', `<button type="button" data-v="rank"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6v17H9zM2.5 10h5.5v11H2.5zM16 13h5.5v8H16z"/></svg>Rangliste</button>`);
    $('#rkScope').addEventListener('click', e => { const b = e.target.closest('[data-sc]'); if (!b) return; rk.scope = b.dataset.sc; SFX.play('tap'); loadRank(); });
    $('#rkCats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; rk.cat = b.dataset.cat; SFX.play('tap'); loadRank(); });
    $('#rkBody').addEventListener('click', async e => {
      const add = e.target.closest('[data-add]'), acc = e.target.closest('[data-acc]'), u = e.target.closest('[data-u]'), info = e.target.closest('[data-info]');
      if (add) { if (await act(add, () => API.post('/api/friends/add', { name: add.dataset.add }))) { G.toast(`Anfrage an ${add.dataset.add} gesendet`); loadRank(); } return; }
      if (acc) { if (await act(acc, () => API.post('/api/friends/accept', { name: acc.dataset.acc }))) { G.toast(`Ihr seid jetzt Freunde`); loadRank(); } return; }
      if (info) { const w = rk.data && rk.data.weights; if (w) G.toast('Punkte je Karte: ◆1 ◆◆2 ◆◆◆4 ◆◆◆◆4 ★16 ★★40 ★★★80 ★★★★300 ★★★★★800 ✦40 ✦✦200 ✦✦✦1000'); return; }
      if (u) G.showUser(u.dataset.u);
    });
  }
  async function loadRank() {
    $('#rkScope').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.sc === rk.scope));
    $('#rkCats').innerHTML = CATS.map(([k, n]) => `<button class="chip" type="button" data-cat="${k}" aria-pressed="${k === rk.cat}">${n}</button>`).join('');
    $('#rkBody').innerHTML = '<p class="loading">Lädt …</p>';
    try { rk.data = await API.get(`/api/leaderboard?cat=${rk.cat}&scope=${rk.scope}`); } catch (e) { $('#rkBody').innerHTML = `<p class="empty-note">${esc(e.message)}</p>`; return; }
    renderRank();
  }
  const fmtN = n => Number(n).toLocaleString('de-DE');
  const val = (r, cat) => cat === 'cards' ? `${fmtN(r.v)}<small>${r.sub} verschieden</small>` : cat === 'rare' ? `${fmtN(r.v)}<small>Punkte</small>`
    : cat === 'packs' ? `${fmtN(r.v)}<small>Packs</small>` : cat === 'trades' ? `${fmtN(r.v)}<small>Tausche</small>` : `${fmtN(r.v)}<small>God Packs</small>`;
  function renderRank() {
    const d = rk.data, me = G.S.name;
    const row = r => {
      const btn = r.rel === 'none' ? `<button class="btn small prime" type="button" data-add="${esc(r.name)}" aria-label="${esc(r.name)} als Freund hinzufügen">+ Freund</button>`
        : r.rel === 'incoming' ? `<button class="btn small" type="button" data-acc="${esc(r.name)}">Annehmen</button>`
        : r.rel === 'outgoing' ? '<span class="muted">gesendet</span>' : '';
      return `<div class="rk-row ${r.rel === 'me' ? 'me' : ''} ${r.rank <= 3 ? 'top' + r.rank : ''}"><span class="rk-pos">${r.rank}</span>
        <button class="rk-who" type="button" data-u="${esc(r.name)}">${(window.BETA.av(r.name, '') || `<span class="av">${esc([...r.name][0].toUpperCase())}</span>`)}<span class="rk-n">${esc(r.name)}</span></button>
        <span class="rk-v">${val(r, d.cat)}</span>${btn}</div>`;
    };
    const inList = d.rows.some(r => r.name === me);
    $('#rkBody').innerHTML = (d.cat === 'rare' ? `<button class="rk-info" type="button" data-info>Wie werden Seltenheits-Punkte berechnet?</button>` : '')
      + (d.rows.length ? d.rows.map(row).join('') : `<p class="empty-note">${d.scope === 'friends' ? 'Noch keine Freunde in der Rangliste.' : 'Noch keine Einträge.'}</p>`)
      + (!inList ? `<div class="rk-row me sticky"><span class="rk-pos">${d.me.rank}</span><span class="rk-who">${window.BETA.av(me, '') || `<span class="av">${esc([...me][0].toUpperCase())}</span>`}<span class="rk-n">Du</span></span><span class="rk-v">${val({ v: d.me.v, sub: '–' }, d.cat)}</span></div>` : '');
  }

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
    const list = G.cards.filter(c => G.S.col[c.id] > 0 && artOf(c.id)).sort((a, b) => b.id - a.id);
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
  function refreshAll() { if (!$('#v-profile').hidden) G.renderProfile(); if (!$('#v-social').hidden) G.renderSocial(); if ($('#v-rank') && !$('#v-rank').hidden && rk.data) renderRank(); }

  /* ============ Einhängen ============ */
  const origView = G.onView;
  G.onView = v => { if (v === 'rank') { loadRank(); return; } origView && origView(v); };
  $('#profBody').addEventListener('click', e => { if (e.target.closest('.ph-head .av')) { e.stopPropagation(); avatarSheet(); } }, true);
  // Einstellungen: Beta-Bereich
  const rows = $('#adminRows');
  if (rows && !$('#betaRows')) rows.insertAdjacentHTML('afterbegin', `<div id="betaRows"><h4>Neue Version ${VERSION} <small class="muted">nur für dich sichtbar</small></h4>
    <button class="row btnrow" type="button" id="bInstall">Hinweis „Als App installieren“ zeigen</button>
    <button class="row btnrow" type="button" id="bAvatar">Profilbild ändern<small>Ausschnitt aus einer deiner Karten</small></button></div>`);
  $('#bInstall').addEventListener('click', () => { $('#settings').hidden = true; installSheet(true); });
  $('#bAvatar').addEventListener('click', () => { $('#settings').hidden = true; avatarSheet(); });

  mountRankTab();
  API.get('/api/me').then(() => { refreshAll(); }).catch(() => {});
  maybeInstallHint();
})();
