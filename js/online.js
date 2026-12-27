/* Online-Bereiche: Profil mit Vitrine (3×3), Freunde, Chats, Tausch, Clan (bald).
   Braucht js/net.js (API) und js/game.js (window.G). */
{
const $ = s => document.querySelector(s);
const T = window.TCG;
const esc = T.esc;
const sym = r => { const R = T.RAR[r]; return (R.lad === 'p' ? '◆' : R.lad === 's' ? '★' : '✦').repeat(R.n); };
const date = t => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const clock = t => { const d = new Date(t), now = new Date(); return d.toDateString() === now.toDateString() ? d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); };
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : `vor ${Math.round(m / 1440)} Tg.`; };
const avatar = (name, cls = '') => (window.BETA && BETA.av && BETA.av(name, cls)) || `<span class="av ${cls}">${esc([...name][0].toUpperCase())}</span>`;
const card = id => G.byId.get(id) || { id, rarity: 'p1', name: '', img: {} };
const mini = (id, extra = '') => `<span class="tm">${G.draw(card(id), 'mini')}${extra}</span>`;
const busy = (btn, on) => { if (btn) { btn.disabled = on; btn.classList.toggle('busy', on); } };
async function act(btn, fn) { busy(btn, true); try { return await fn(); } catch (e) { G.toast(e.message); return null; } finally { busy(btn, false); } }
const open = id => { $(id).hidden = false; };
const close = id => { $(id).hidden = true; };

/* ================= Profil ================= */
let pickSlot = -1;
function vitrine(ids, editable) {
  const sc = [...(ids || [])]; while (sc.length < 9) sc.push(null);
  return `<div class="vit ${editable ? 'edit' : ''}">${sc.slice(0, 9).map((id, i) => id && typeof id === 'string'
    ? `<button class="vs full vs-g" type="button" data-slot="${i}" data-id="${id}" aria-label="Gegradete Karte">${window.BETA && BETA.vitSlab ? BETA.vitSlab(id) : ''}</button>`
    : id
    ? `<button class="vs full" type="button" data-slot="${i}" data-id="${id}" aria-label="${esc(G.cname(card(id)))}">${G.draw(card(id), 'mini')}</button>`
    : `<button class="vs" type="button" data-slot="${i}" ${editable ? '' : 'disabled'} aria-label="Leerer Platz">${editable ? '<span>+</span>' : ''}</button>`).join('')}</div>`;
}
function troRow(list) {
  if (!list) return '<div class="tro-row tro-load"></div>';
  return `<div class="tro-row t8">${[...list].sort((a, b) => (b.special ? 1 : 0) - (a.special ? 1 : 0)).map(t => TROPHY.html(t, 'sm')).join('')}</div>`; // 27.12.2026: Unikat allein oben, darunter zwei Reihen mit je vier
}
function profHead(p) {
  return `<div class="ph-head">${avatar(p.name, 'big')}<div><h2>${esc(p.name)}${p.admin ? '<span class="adm">Admin</span>' : ''}</h2>
    <p>Dabei seit ${date(p.created)}</p><span class="clan-chip ${p.clan ? '' : 'none'}">${p.clan ? 'Clan: ' + esc(p.clan) : 'Kein Clan'}</span></div></div>
    ${troRow(p.trophies)}
    <div class="ph-stats"><div><b>${p.own}</b><span>von ${p.total || G.cards.length} Karten</span></div><div><b>${p.opened}</b><span>Packs geöffnet</span></div><div><b>${p.god || 0}</b><span>God Packs</span></div></div>`;
}
function renderProfile() {
  const S = G.S; if (!S) return;
  const own = G.cards.filter(c => S.col[c.id] > 0).length; // 22.12.2026: wie im Album (vorher zählten Gen-2- und Spezialkarten mit → „302 von 161“)
  $('#profBody').innerHTML = profHead({ name: S.name, admin: S.admin, created: S.created, own, opened: S.opened, god: S.god, trophies: S.trophies, clan: S.clan ? S.clan.name : null })
    + `<div class="sec-h"><h3>Vitrine</h3><span>Deine besten Karten · tippe auf einen Platz</span></div>`
    + vitrine((S.showcase || []).map(id => (typeof id === 'string' ? (window.BETA && BETA.gOwned && BETA.gOwned(id) ? id : null) : id && S.col[id] > 0 ? id : null)), true)
    + (window.BETA && BETA.profExtra ? BETA.profExtra() : '')
    + `<form class="find" id="findForm"><input class="inp" id="findIn" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Spieler suchen …" aria-label="Spieler suchen"><button class="btn" type="submit">Ansehen</button></form>`;
  TROPHY.mount($('#profBody'));
}
let troT = 0;
async function refreshTrophies(all) { // all = auch die Sammlung neu laden (nach einem Tausch, den der andere angenommen hat)
  if (!all && Date.now() - troT < 60000) return; troT = Date.now();
  try { const r = await API.get(all ? '/api/me' : '/api/trophies'); G.S.trophies = r.trophies; if (r.col) G.S.col = r.col; if (!$('#v-profile').hidden) renderProfile(); } catch { /* egal */ }
}
let troCache = {};
$('#profBody').addEventListener('click', e => {
  const tr = e.target.closest('.tro'); if (tr) { const t = (G.S.trophies || []).find(x => x.k === tr.dataset.tk); if (t) TROPHY.open(t); return; }
  const b = e.target.closest('.vs'); if (!b) return;
  pickSlot = +b.dataset.slot; openPicker();
});
$('#profBody').addEventListener('submit', e => {
  if (e.target.id !== 'findForm') return; e.preventDefault();
  const n = $('#findIn').value.trim(); if (n) showUser(n);
});
function openPicker() {
  const S = G.S, used = new Set((S.showcase || []).filter(Boolean));
  const list = (G.allCards || G.cards).filter(c => S.col[c.id] > 0).sort((a, b) => b.id - a.id);
  $('#pkGrid').innerHTML = list.length ? list.map(c => `<button class="slotc ${used.has(c.id) ? 'used' : ''}" type="button" data-id="${c.id}" aria-label="${esc(G.cname(c))}">${G.draw(c, 'mini')}</button>`).join('')
    : '<p class="empty-note">Du hast noch keine Karten – öffne erst ein paar Packs.</p>';
  open('#pickSheet');
}
async function saveShowcase(ids) {
  const r = await act(null, () => API.post('/api/showcase', { ids }));
  if (r) { G.S.showcase = r.showcase; renderProfile(); }
}
$('#pkGrid').addEventListener('click', e => {
  const b = e.target.closest('[data-id]'); if (!b) return;
  const id = +b.dataset.id, sc = [...(G.S.showcase || [])]; while (sc.length < 9) sc.push(null);
  const was = sc.indexOf(id); if (was >= 0) sc[was] = null; // Karte nur einmal ausstellen
  sc[pickSlot] = id; close('#pickSheet'); saveShowcase(sc);
});
$('#pkClear').addEventListener('click', () => {
  const sc = [...(G.S.showcase || [])]; while (sc.length < 9) sc.push(null);
  sc[pickSlot] = null; close('#pickSheet'); saveShowcase(sc);
});

/* Fremdes Profil */
let viewing = null;
async function showUser(name) {
  $('#psBody').innerHTML = '<p class="loading">Lädt …</p>'; open('#profSheet');
  const p = await act(null, () => API.get('/api/user/' + encodeURIComponent(name)));
  if (!p) { close('#profSheet'); return; }
  viewing = p;
  const rel = p.rel;
  const acts = rel === 'me' ? '<p class="hint-s">Das bist du.</p>'
    : `<div class="ps-acts">${rel === 'friends' ? `<button class="btn prime" type="button" data-a="chat">Chat</button>` : rel === 'incoming' ? `<button class="btn prime" type="button" data-a="accept">Anfrage annehmen</button>` : rel === 'outgoing' ? `<button class="btn" type="button" disabled>Anfrage gesendet</button>` : `<button class="btn prime" type="button" data-a="add">Als Freund hinzufügen</button>`}
       ${rel === 'friends' ? '<button class="btn" type="button" data-a="trade">Tauschen</button><button class="btn danger" type="button" data-a="remove">Entfernen</button>' : ''}</div>`;
  $('#psBody').innerHTML = profHead(p) + acts + `<div class="sec-h"><h3>Vitrine</h3></div>` + vitrine(p.showcase, false);
  if (rel !== 'me' && window.PROF_HOOK) try { window.PROF_HOOK(p, $('#psBody .ps-acts')); } catch { /* egal */ }
  if (window.PROF_VIEW) try { window.PROF_VIEW(p, $('#psBody')); } catch { /* egal */ } // 27.12.2026: Reiter Looks + Hintergrund des Spielers
  TROPHY.mount($('#psBody'));
}
$('#psBody').addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); const v = e.target.closest('.vs.full');
  const tr = e.target.closest('.tro'); if (tr && viewing) { const t = (viewing.trophies || []).find(x => x.k === tr.dataset.tk); if (t) TROPHY.open(t); return; }
  if (v) { if (isNaN(+v.dataset.id)) { window.BETA && BETA.openSlab && BETA.openSlab(v.dataset.id); return; } G.openViewer(+v.dataset.id); return; }
  if (!b || !viewing) return;
  const n = viewing.name, a = b.dataset.a;
  if (a === 'chat') { close('#profSheet'); openChat(n); return; }
  if (a === 'trade') { close('#profSheet'); newSwap(n); return; }
  if (a === 'remove' && !confirm(`${n} als Freund entfernen?`)) return;
  const path = a === 'add' ? '/api/friends/add' : a === 'accept' ? '/api/friends/accept' : '/api/friends/remove';
  if (await act(b, () => API.post(path, { name: n }))) { showUser(n); refreshSocial(); }
});

/* ================= Freunde: Freunde · Chats · Tausch · Clan ================= */
let seg = 'friends', FR = { friends: [], incoming: [], outgoing: [] }, SW = [];
$('#segBar').addEventListener('click', e => {
  const b = e.target.closest('[data-s]'); if (!b) return;
  seg = b.dataset.s; SFX.play('tap');
  $('#segBar').querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b));
  renderSocial(); refreshSocial();
});
async function refreshSocial() {
  if (!G.S) return;
  try {
    const [f, w] = await Promise.all([API.get('/api/friends'), API.get('/api/swaps')]);
    FR = f; SW = w.swaps;
  } catch (e) { if (e.status !== 401) G.toast(e.message); return; }
  if (!$('#v-social').hidden) renderSocial();
  pollSummary();
}
const SWTXT = {
  counter: s => `<b>${esc(s.other)}</b> möchte tauschen`,
  decide: s => `<b>${esc(s.other)}</b> hat ein Gegenangebot geschickt`,
  seen: s => s.status === 'accepted' ? `Tausch mit <b>${esc(s.other)}</b> abgeschlossen` : s.status === 'failed' ? `Tausch mit <b>${esc(s.other)}</b> fehlgeschlagen` : `<b>${esc(s.other)}</b> hat abgelehnt`
};
const STAT = { requested: ['Wartet', ''], countered: ['Gegenangebot', ''], accepted: ['Getauscht', 'ok'], declined: ['Abgelehnt', 'no'], cancelled: ['Zurückgezogen', 'no'], failed: ['Fehlgeschlagen', 'no'] };
function swapRow(s, withAct) {
  const mineCard = s.mine ? s.cardSrc : s.cardDst, theirCard = s.mine ? s.cardDst : s.cardSrc;
  const st = STAT[s.status] || ['', ''];
  const label = withAct && s.act ? SWTXT[s.act](s) : `${s.mine ? 'Du → ' : ''}<b>${esc(s.other)}</b>`;
  return `<button class="swr ${s.act ? 'hot' : ''}" type="button" data-sw="${s.id}">
    <span class="swr-cards">${mineCard ? mini(mineCard) : '<span class="tm q">?</span>'}<i class="swr-x">⇄</i>${theirCard ? mini(theirCard) : '<span class="tm q">?</span>'}</span>
    <span class="swr-t">${label}<small>${ago(s.upd)}</small></span>${s.act ? '<i class="cnt">!</i>' : `<span class="pill ${st[1]}">${st[0]}</span>`}</button>`;
}
function renderSocial() {
  const body = $('#socBody');
  const hot = SW.filter(s => s.act);
  const pendingWith = n => SW.some(s => s.other === n && s.act);
  if (seg === 'friends') {
    body.innerHTML = (hot.length ? `<div class="sec-h"><h3>Tauschanfragen</h3><span>${hot.length}</span></div>` + hot.map(s => swapRow(s, true)).join('') : '')
      + `<form class="find" id="addForm"><input class="inp" id="addIn" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Nutzername" aria-label="Nutzername zum Hinzufügen"><button class="btn prime" type="submit">Hinzufügen</button></form>`
      + (FR.incoming.length ? `<div class="sec-h"><h3>Freundschaftsanfragen</h3></div>` + FR.incoming.map(n => `<div class="li">${avatar(n)}<button class="li-n" type="button" data-u="${esc(n)}">${esc(n)}</button><button class="btn small prime" type="button" data-acc="${esc(n)}">Annehmen</button><button class="btn small" type="button" data-rem="${esc(n)}">Ablehnen</button></div>`).join('') : '')
      + `<div class="sec-h"><h3>Freunde</h3><span>${FR.friends.length}</span></div>`
      + (FR.friends.length ? FR.friends.map(f => `<div class="li">${avatar(f.name)}<button class="li-n" type="button" data-u="${esc(f.name)}">${esc(f.name)}${pendingWith(f.name) ? ' <i class="cnt">!</i>' : ''}</button>
          <button class="btn small" type="button" data-chat="${esc(f.name)}">Chat${f.unread ? ` <i class="cnt">${f.unread}</i>` : ''}</button><button class="btn small" type="button" data-trade="${esc(f.name)}">Tauschen</button></div>`).join('')
        : '<p class="empty-note">Noch keine Freunde. Gib oben einen Nutzernamen ein.</p>')
      + (FR.outgoing.length ? `<div class="sec-h"><h3>Gesendet</h3></div>` + FR.outgoing.map(n => `<div class="li">${avatar(n)}<button class="li-n" type="button" data-u="${esc(n)}">${esc(n)}</button><span class="muted">wartet</span><button class="btn small" type="button" data-rem="${esc(n)}">Zurückziehen</button></div>`).join('') : '');
  } else if (seg === 'chats') {
    body.innerHTML = FR.friends.length ? FR.friends.map(f => `<button class="li li-btn" type="button" data-chat="${esc(f.name)}">${avatar(f.name)}<span class="li-n">${esc(f.name)}</span>${f.unread ? `<i class="cnt">${f.unread}</i>` : '<span class="muted">Chat öffnen</span>'}</button>`).join('')
      : '<p class="empty-note">Chatten geht mit Freunden. Füge unter „Freunde“ jemanden hinzu.</p>';
  } else if (seg === 'trades') {
    const open = SW.filter(s => s.status === 'requested' || s.status === 'countered'), done = SW.filter(s => !(s.status === 'requested' || s.status === 'countered'));
    body.innerHTML = `<p class="hint-s">Tauschen geht mit Freunden: immer 1 Karte gegen 1 Karte derselben Seltenheit, höchstens 5 Tausche pro Tag mit derselben Person.</p>`
      + `<div class="sec-h"><h3>Offen</h3><span>${open.length}</span></div>` + (open.map(s => swapRow(s, true)).join('') || '<p class="empty-note">Keine offenen Tausche. Starte einen bei „Freunde“ → „Tauschen“.</p>')
      + (done.length ? `<div class="sec-h"><h3>Verlauf</h3></div>` + done.map(s => swapRow(s, true)).join('') : '');
  } else if (window.BETA && BETA.clan) { BETA.clan(body);
  } else {
    body.innerHTML = `<div class="clan"><div class="clan-ic" aria-hidden="true"></div><h3>Clans kommen bald</h3><p>Hier kannst du später einem Clan beitreten oder einen gründen – mit gemeinsamer Vitrine und Clan-Chat.</p></div>`;
  }
}
$('#socBody').addEventListener('submit', async e => {
  if (e.target.id !== 'addForm') return; e.preventDefault();
  const n = $('#addIn').value.trim(); if (!n) return;
  const r = await act(e.target.querySelector('button'), () => API.post('/api/friends/add', { name: n }));
  if (r) { G.toast(r.rel === 'friends' ? `Ihr seid jetzt Freunde` : `Anfrage an ${n} gesendet`); $('#addIn').value = ''; refreshSocial(); }
});
$('#socBody').addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset;
  if (d.sw) return openSwap(+d.sw);
  if (d.u) return showUser(d.u);
  if (d.chat) return openChat(d.chat);
  if (d.trade) return newSwap(d.trade);
  if (d.acc) { if (await act(t, () => API.post('/api/friends/accept', { name: d.acc }))) refreshSocial(); return; }
  if (d.rem) { if (await act(t, () => API.post('/api/friends/remove', { name: d.rem }))) refreshSocial(); return; }
});

/* ================= Chat ================= */
let chat = null;
async function openChat(name) {
  chat = { name, last: 0, timer: 0 };
  $('#chTitle').innerHTML = `${avatar(name)} ${esc(name)}`; $('#chList').innerHTML = '<p class="loading">Lädt …</p>'; $('#chIn').value = '';
  open('#chatSheet');
  await loadChat(true);
  chat && (chat.timer = setInterval(() => loadChat(false), 4000));
}
async function loadChat(first) {
  if (!chat) return;
  const c = chat;
  let r; try { r = await API.get(`/api/chat/${encodeURIComponent(c.name)}${first ? '' : '?after=' + c.last}`); }
  catch (e) { if (first) { G.toast(e.message); closeChat(); } return; }
  if (chat !== c) return;
  const list = $('#chList');
  if (first) list.innerHTML = r.msgs.length ? '' : '<p class="empty-note" id="chEmpty">Noch keine Nachrichten. Sag Hallo!</p>';
  if (r.msgs.length) { const e = $('#chEmpty'); if (e) e.remove(); }
  const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
  r.msgs.forEach(m => { if (m.id > c.last) { list.insertAdjacentHTML('beforeend', bubble(m)); c.last = m.id; } });
  if (first || atBottom) list.scrollTop = list.scrollHeight;
  if (r.msgs.some(m => !m.me)) pollSummary();
}
const bubble = m => `<div class="msg ${m.me ? 'me' : ''}"><p>${esc(m.body)}</p><time>${clock(m.t)}</time></div>`;
function closeChat() { if (chat) clearInterval(chat.timer); chat = null; close('#chatSheet'); refreshSocial(); }
$('#chatSheet').addEventListener('click', e => { if (e.target.closest('[data-close]')) { e.stopPropagation(); closeChat(); } }, true);
$('#chForm').addEventListener('submit', async e => {
  e.preventDefault(); if (!chat) return;
  const text = $('#chIn').value.trim(); if (!text) return;
  const btn = e.target.querySelector('button');
  const r = await act(btn, () => API.post(`/api/chat/${encodeURIComponent(chat.name)}`, { body: text }));
  if (r && chat) {
    $('#chIn').value = ''; const e2 = $('#chEmpty'); if (e2) e2.remove();
    if (r.msg.id > chat.last) { $('#chList').insertAdjacentHTML('beforeend', bubble(r.msg)); chat.last = r.msg.id; }
    $('#chList').scrollTop = $('#chList').scrollHeight; SFX.play('tap');
  }
});

/* ================= Tausch: anbieten · Gegenangebot · annehmen ================= */
let SWP = null;
const FILT = [['all', 'Alle'], ['p', '◆'], ['s', '★'], ['x', '✦']];
/* 15.12.2026 (window.TRADE_ALL, Test Admin): alle eigenen Karten tauschbar – auch First Edition, Kronen, 1 von 1, Clan-Karten.
   First Edition hat beim Tausch die Seltenheit „fe“ + Grundseltenheit (nur gegen First Edition derselben Stufe). */
const swR = c => (c.fe ? 'fe' + c.baseRar : c.rarity);
const ownList = () => (window.TRADE_ALL ? Object.keys(G.S.col).filter(k => G.S.col[k] > 0).map(k => G.byId.get(+k)).filter(Boolean) : (G.allCards || G.cards).filter(c => G.S.col[c.id] > 0));
const rarLabel = r => (/^fe/.test(r) && T.RAR[r.slice(2)] ? `First Edition · ${sym(r.slice(2))} ${T.RAR[r.slice(2)].label}` : T.RAR[r] ? `${sym(r)} ${T.RAR[r].label}` : r);
const single = id => (G.S.col[id] || 0) <= 1;
const warnSingle = id => !single(id) || confirm(`Achtung: „${G.cname(card(id))}“ hast du nur 1×. Nach dem Tausch ist sie weg. Trotzdem anbieten?`);
function grid(list, sel) {
  return `<div class="alb-grid pk-grid" id="swGrid">${list.length ? list.map(c => `<button class="slotc ${c.id === sel ? 'sel' : ''}" type="button" data-pick="${c.id}" aria-label="${esc(G.cname(c))} wählen">${G.draw(c, 'mini')}<span class="cnt ${single(c.id) ? 'one' : ''}">×${G.S.col[c.id]}</span></button>`).join('')
    : '<p class="empty-note">Keine passende Karte in deiner Sammlung.</p>'}</div>`;
}
async function newSwap(name) {
  SWP = { mode: 'new', to: name, pick: null, filt: 'all', limit: null };
  $('#trTitle').textContent = `Tausch mit ${name}`; $('#trBody').innerHTML = '<p class="loading">Lädt …</p>'; open('#tradeSheet');
  try { SWP.limit = await API.get('/api/swaps/limit/' + encodeURIComponent(name)); } catch (e) { G.toast(e.message); close('#tradeSheet'); return; }
  renderSwap();
}
function openSwap(id) {
  const s = SW.find(x => x.id === id); if (!s) return;
  if (s.act === 'seen') { // Ergebnis ansehen
    API.post(`/api/swaps/${id}/seen`).then(() => refreshSocial()).catch(() => {});
    if (s.status === 'accepted') { const mine = s.mine ? s.cardSrc : s.cardDst, theirs = s.mine ? s.cardDst : s.cardSrc; swapFx(mine, theirs, s.other); refreshTrophies(true); return; }
    G.toast(s.status === 'failed' ? `Tausch mit ${s.other} ist fehlgeschlagen – eine Karte war nicht mehr da` : `${s.other} hat den Tausch abgelehnt`); return;
  }
  SWP = { mode: s.act === 'counter' ? 'counter' : s.act === 'decide' ? 'decide' : 'view', s, pick: null };
  $('#trTitle').textContent = `Tausch mit ${s.other}`; open('#tradeSheet'); renderSwap();
}
function renderSwap() {
  const b = $('#trBody'), P = SWP;
  if (P.mode === 'new') {
    const left = P.limit.max - P.limit.used;
    const list = ownList().filter(c => P.filt === 'all' || (!c.fe && c.rarity[0] === P.filt)).sort((a, x) => x.id - a.id);
    b.innerHTML = `<p class="hint-s">Wähle die Karte, die du anbietest. ${esc(P.to)} sucht dann eine Karte <b>derselben Seltenheit</b> aus. Heute noch <b>${left}</b> von ${P.limit.max} Tauschen mit ${esc(P.to)}.</p>
      <div class="chips">${FILT.map(([k, l]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${k === P.filt}">${l}</button>`).join('')}</div>
      ${grid(list, P.pick)}
      <div class="tr-send"><span class="sw-sel">${P.pick ? `${mini(P.pick)}<span>${esc(G.cname(card(P.pick)))}<small>${rarLabel(card(P.pick).rarity)}</small></span>` : '<span class="muted">Noch keine Karte gewählt</span>'}</span>
      <button class="btn prime" type="button" id="swGo" ${P.pick && left > 0 ? '' : 'disabled'}>Anbieten</button></div>`;
    return;
  }
  const s = P.s, offered = s.mine ? s.cardSrc : s.cardSrc;
  if (P.mode === 'counter') {
    const list = ownList().filter(c => swR(c) === s.rar).sort((a, x) => x.id - a.id);
    b.innerHTML = `<div class="sw-offer">${mini(offered)}<div><b>${esc(s.other)}</b> bietet dir<br><span class="muted">${esc(G.cname(card(offered)))} · ${rarLabel(s.rar)}</span></div></div>
      <p class="hint-s">Wähle deine Karte derselben Seltenheit, die du dafür gibst:</p>${grid(list, P.pick)}
      <div class="tr-send"><button class="btn" type="button" id="swNo">Ablehnen</button><button class="btn prime" type="button" id="swGo" ${P.pick ? '' : 'disabled'}>Gegenangebot senden</button></div>`;
    return;
  }
  const give = s.mine ? s.cardSrc : s.cardDst, get = s.mine ? s.cardDst : s.cardSrc;
  const pair = `<div class="sw-pair"><div><span class="muted">Du gibst</span>${give ? `<div class="sw-big">${G.draw(card(give), 'mini')}</div>` : '<div class="sw-big q">?</div>'}</div><i class="swr-x big">⇄</i>
    <div><span class="muted">Du bekommst</span>${get ? `<div class="sw-big">${G.draw(card(get), 'mini')}</div>` : '<div class="sw-big q">?</div>'}</div></div>`;
  if (P.mode === 'decide') {
    b.innerHTML = pair + `<p class="hint-s">${esc(s.other)} hat geantwortet. Nimmst du den Tausch an?</p>
      <div class="tr-send"><button class="btn" type="button" id="swNo">Ablehnen</button><button class="btn prime" type="button" id="swYes">Tauschen</button></div>`;
  } else {
    const wait = s.status === 'requested' ? (s.mine ? `Warte auf ${esc(s.other)} – er/sie wählt eine Gegenkarte.` : '') : s.status === 'countered' ? `Warte, bis ${esc(s.other)} annimmt.` : (STAT[s.status] || [''])[0];
    b.innerHTML = pair + `<p class="hint-s">${wait}</p><div class="tr-send">${s.mine && s.status === 'requested' ? '<button class="btn" type="button" id="swCancel">Zurückziehen</button>' : ''}<button class="btn prime" type="button" data-close>OK</button></div>`;
  }
}
$('#trBody').addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t || !SWP) return;
  const P = SWP;
  if (t.dataset.f) { P.filt = t.dataset.f; return renderSwap(); }
  if (t.dataset.pick) { P.pick = +t.dataset.pick; SFX.play('tick', .4); const y = $('#swGrid').scrollTop; renderSwap(); $('#swGrid').scrollTop = y; return; }
  if (t.id === 'swGo' && P.mode === 'new') {
    if (!warnSingle(P.pick)) return;
    if (await act(t, () => API.post('/api/swaps', { to: P.to, card: P.pick }))) { close('#tradeSheet'); G.toast(`Tauschanfrage an ${P.to} gesendet`); refreshSocial(); }
    return;
  }
  if (t.id === 'swGo' && P.mode === 'counter') {
    if (!warnSingle(P.pick)) return;
    if (await act(t, () => API.post(`/api/swaps/${P.s.id}/counter`, { card: P.pick }))) { close('#tradeSheet'); G.toast(`Gegenangebot an ${P.s.other} gesendet`); refreshSocial(); }
    return;
  }
  if (t.id === 'swNo') { if (await act(t, () => API.post(`/api/swaps/${P.s.id}/decline`))) { close('#tradeSheet'); refreshSocial(); } return; }
  if (t.id === 'swCancel') { if (await act(t, () => API.post(`/api/swaps/${P.s.id}/cancel`))) { close('#tradeSheet'); refreshSocial(); } return; }
  if (t.id === 'swYes') {
    const s = P.s;
    if (!warnSingle(s.cardSrc)) return;
    const r = await act(t, () => API.post(`/api/swaps/${s.id}/accept`));
    close('#tradeSheet');
    if (r) { G.S.col = r.col; swapFx(s.cardSrc, s.cardDst, s.other); refreshTrophies(); }
    refreshSocial();
  }
});

/* Tausch-Animation: deine Karte geht, die neue kommt */
function swapFx(outId, inId, other) {
  let fx = $('#swapFx');
  if (!fx) { document.body.insertAdjacentHTML('beforeend', '<div class="swapfx" id="swapFx" hidden><div class="swapfx-bg"></div><div class="swapfx-stage"></div><div class="swapfx-info"></div></div>'); fx = $('#swapFx'); }
  const st = fx.querySelector('.swapfx-stage'), info = fx.querySelector('.swapfx-info');
  st.innerHTML = `<div class="sfx-c sfx-out">${G.draw(card(outId), '')}</div><div class="sfx-c sfx-in">${G.draw(card(inId), 'gyro')}</div><div class="sfx-ring"></div>`;
  info.innerHTML = '';
  fx.hidden = false; fx.classList.remove('done'); void fx.offsetWidth; fx.classList.add('go');
  SFX.play('whoosh');
  setTimeout(() => { SFX.play('riser', .8); }, 300);
  setTimeout(() => {
    SFX.play('reveal3');
    const r = st.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height * .45, { n: 110, pal: 'rainbow', speed: 14 });
  }, 1250);
  setTimeout(() => {
    fx.classList.add('done');
    const el = st.querySelector('.sfx-in .card'); if (el) T.tilt(el, { idle: true });
    info.innerHTML = `<span class="rn rbt">${esc(G.cname(card(inId)))}</span><span class="rl">Getauscht mit ${esc(other)} · neu in deiner Sammlung</span><button class="btn prime" type="button" id="sfxOk">Fertig</button>`;
    $('#sfxOk').addEventListener('click', () => { fx.hidden = true; fx.classList.remove('go', 'done'); st.innerHTML = ''; FX.clear(); G.renderAlbum && !$('#v-album').hidden && G.renderAlbum(); });
  }, 1900);
}

/* ================= Rote Punkte & Aktualisieren ================= */
let sumTimer = 0;
async function pollSummary() {
  if (!G.S) return;
  if (window.BETA && BETA.poll) return; // seit 24.12.2026 kommt das mit der gemeinsamen Abfrage in coins.js
  let s; try { s = await API.get('/api/summary'); } catch { return; }
  setSum(s);
}
function setSum(s) {
  const total = s.unread + s.requests + s.trades;
  const tb = $('#tabBadge'); tb.hidden = !total; tb.textContent = total > 9 ? '9+' : total;
  $('#dotFriends').hidden = !s.requests; $('#dotChats').hidden = !s.unread; $('#dotTrades').hidden = !s.trades;
}
function startPolling() {
  clearInterval(sumTimer);
  sumTimer = setInterval(() => {
    if (document.hidden || !G.S) return;
    if (!$('#v-social').hidden && $('#chatSheet').hidden && $('#tradeSheet').hidden) refreshSocial(); else pollSummary();
  }, 30000);
  pollSummary();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && G.S) pollSummary(); });

Object.assign(G, { setSum, showUser, refreshSocial, renderProfile, renderSocial });
G.onStart = () => { startPolling(); API.get('/api/swaps').then(r => { SW = r.swaps; }).catch(() => {}); if (!$('#v-profile').hidden) renderProfile(); if (!$('#v-social').hidden) { renderSocial(); refreshSocial(); } };
G.onView = v => { if (v === 'profile') { renderProfile(); refreshTrophies(); } if (v === 'social') { renderSocial(); refreshSocial(); } };
G.onMe = () => { if (!$('#v-profile').hidden) renderProfile(); };
}
