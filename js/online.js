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
const avatar = (name, cls = '') => `<span class="av ${cls}">${esc([...name][0].toUpperCase())}</span>`;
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
  return `<div class="vit ${editable ? 'edit' : ''}">${sc.slice(0, 9).map((id, i) => id
    ? `<button class="vs full" type="button" data-slot="${i}" data-id="${id}" aria-label="${esc(G.cname(card(id)))}">${G.draw(card(id), 'mini')}</button>`
    : `<button class="vs" type="button" data-slot="${i}" ${editable ? '' : 'disabled'} aria-label="Leerer Platz">${editable ? '<span>+</span>' : ''}</button>`).join('')}</div>`;
}
function profHead(p) {
  return `<div class="ph-head">${avatar(p.name, 'big')}<div><h2>${esc(p.name)}${p.admin ? '<span class="adm">Admin</span>' : ''}</h2>
    <p>Dabei seit ${date(p.created)}</p></div></div>
    <div class="ph-stats"><div><b>${p.own}</b><span>von ${p.total || G.cards.length} Karten</span></div><div><b>${p.opened}</b><span>Packs geöffnet</span></div><div><b>${p.god || 0}</b><span>God Packs</span></div></div>`;
}
function renderProfile() {
  const S = G.S; if (!S) return;
  const own = Object.keys(S.col).filter(k => S.col[k] > 0).length;
  $('#profBody').innerHTML = profHead({ name: S.name, admin: S.admin, created: S.created, own, opened: S.opened, god: S.god })
    + `<div class="sec-h"><h3>Vitrine</h3><span>Deine besten Karten · tippe auf einen Platz</span></div>`
    + vitrine((S.showcase || []).map(id => (id && S.col[id] > 0 ? id : null)), true)
    + `<form class="find" id="findForm"><input class="inp" id="findIn" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Spieler suchen …" aria-label="Spieler suchen"><button class="btn" type="submit">Ansehen</button></form>`;
}
$('#profBody').addEventListener('click', e => {
  const b = e.target.closest('.vs'); if (!b) return;
  pickSlot = +b.dataset.slot; openPicker();
});
$('#profBody').addEventListener('submit', e => {
  if (e.target.id !== 'findForm') return; e.preventDefault();
  const n = $('#findIn').value.trim(); if (n) showUser(n);
});
function openPicker() {
  const S = G.S, used = new Set((S.showcase || []).filter(Boolean));
  const list = G.cards.filter(c => S.col[c.id] > 0).sort((a, b) => b.id - a.id);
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
       <button class="btn" type="button" data-a="trade">Tausch anbieten</button>${rel === 'friends' ? '<button class="btn danger" type="button" data-a="remove">Entfernen</button>' : ''}</div>`;
  $('#psBody').innerHTML = profHead(p) + acts + `<div class="sec-h"><h3>Vitrine</h3></div>` + vitrine(p.showcase, false);
}
$('#psBody').addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); const v = e.target.closest('.vs.full');
  if (v) { G.openViewer(+v.dataset.id); return; }
  if (!b || !viewing) return;
  const n = viewing.name, a = b.dataset.a;
  if (a === 'chat') { close('#profSheet'); openChat(n); return; }
  if (a === 'trade') { close('#profSheet'); openTrade(n); return; }
  if (a === 'remove' && !confirm(`${n} als Freund entfernen?`)) return;
  const path = a === 'add' ? '/api/friends/add' : a === 'accept' ? '/api/friends/accept' : '/api/friends/remove';
  if (await act(b, () => API.post(path, { name: n }))) { showUser(n); refreshSocial(); }
});

/* ================= Handel: Freunde · Chats · Tausch · Clan ================= */
let seg = 'friends', FR = { friends: [], incoming: [], outgoing: [] }, TR = [];
$('#segBar').addEventListener('click', e => {
  const b = e.target.closest('[data-s]'); if (!b) return;
  seg = b.dataset.s; SFX.play('tap');
  $('#segBar').querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b));
  renderSocial(); refreshSocial();
});
async function refreshSocial() {
  if (!G.S) return;
  try {
    if (seg === 'friends' || seg === 'chats') FR = await API.get('/api/friends');
    if (seg === 'trades') TR = (await API.get('/api/trades')).trades;
  } catch (e) { if (e.status !== 401) G.toast(e.message); return; }
  if (!$('#v-social').hidden) renderSocial();
  pollSummary();
}
function renderSocial() {
  const body = $('#socBody');
  if (seg === 'friends') {
    body.innerHTML = `<form class="find" id="addForm"><input class="inp" id="addIn" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Nutzername" aria-label="Nutzername zum Hinzufügen"><button class="btn prime" type="submit">Hinzufügen</button></form>`
      + (FR.incoming.length ? `<div class="sec-h"><h3>Anfragen</h3></div>` + FR.incoming.map(n => `<div class="li">${avatar(n)}<button class="li-n" type="button" data-u="${esc(n)}">${esc(n)}</button><button class="btn small prime" type="button" data-acc="${esc(n)}">Annehmen</button><button class="btn small" type="button" data-rem="${esc(n)}">Ablehnen</button></div>`).join('') : '')
      + `<div class="sec-h"><h3>Freunde</h3><span>${FR.friends.length}</span></div>`
      + (FR.friends.length ? FR.friends.map(f => `<div class="li">${avatar(f.name)}<button class="li-n" type="button" data-u="${esc(f.name)}">${esc(f.name)}</button>
          <button class="btn small" type="button" data-chat="${esc(f.name)}">Chat${f.unread ? ` <i class="cnt">${f.unread}</i>` : ''}</button><button class="btn small" type="button" data-trade="${esc(f.name)}">Tausch</button></div>`).join('')
        : '<p class="empty-note">Noch keine Freunde. Gib oben einen Nutzernamen ein.</p>')
      + (FR.outgoing.length ? `<div class="sec-h"><h3>Gesendet</h3></div>` + FR.outgoing.map(n => `<div class="li">${avatar(n)}<button class="li-n" type="button" data-u="${esc(n)}">${esc(n)}</button><span class="muted">wartet</span><button class="btn small" type="button" data-rem="${esc(n)}">Zurückziehen</button></div>`).join('') : '');
  } else if (seg === 'chats') {
    body.innerHTML = FR.friends.length ? FR.friends.map(f => `<button class="li li-btn" type="button" data-chat="${esc(f.name)}">${avatar(f.name)}<span class="li-n">${esc(f.name)}</span>${f.unread ? `<i class="cnt">${f.unread}</i>` : '<span class="muted">Chat öffnen</span>'}</button>`).join('')
      : '<p class="empty-note">Chatten geht mit Freunden. Füge unter „Freunde“ jemanden hinzu.</p>';
  } else if (seg === 'trades') {
    const open = TR.filter(t => t.status === 'open'), inc = open.filter(t => !t.mine), out = open.filter(t => t.mine), done = TR.filter(t => t.status !== 'open');
    body.innerHTML = `<button class="cta small" type="button" id="newTrade">Neues Angebot</button>`
      + `<div class="sec-h"><h3>Für dich</h3><span>${inc.length}</span></div>` + (inc.map(tradeHTML).join('') || '<p class="empty-note">Keine offenen Angebote.</p>')
      + (out.length ? `<div class="sec-h"><h3>Von dir gesendet</h3></div>` + out.map(tradeHTML).join('') : '')
      + (done.length ? `<div class="sec-h"><h3>Verlauf</h3></div>` + done.map(tradeHTML).join('') : '');
  } else {
    body.innerHTML = `<div class="clan"><div class="clan-ic" aria-hidden="true"></div><h3>Clans kommen bald</h3><p>Hier kannst du später einem Clan beitreten oder einen gründen – mit gemeinsamer Vitrine und Clan-Chat.</p></div>`;
  }
}
const STAT = { accepted: ['Getauscht', 'ok'], declined: ['Abgelehnt', 'no'], cancelled: ['Zurückgezogen', 'no'], failed: ['Fehlgeschlagen', 'no'] };
function tradeHTML(t) {
  const other = t.mine ? t.to : t.from;
  const row = (label, items) => `<div class="tr-row"><span class="tr-l">${label}</span><div class="tminis">${items.length ? items.map(([id, n]) => mini(id, n > 1 ? `<i class="cnt">×${n}</i>` : '')).join('') : '<span class="muted">nichts</span>'}</div></div>`;
  const give = t.mine ? t.give : t.want, get = t.mine ? t.want : t.give; // aus meiner Sicht
  const st = STAT[t.status];
  return `<div class="trade ${t.status}"><div class="tr-h">${avatar(other)}<button class="li-n" type="button" data-u="${esc(other)}">${esc(other)}</button><span class="muted">${ago(t.done || t.t)}</span>${st ? `<span class="pill ${st[1]}">${st[0]}</span>` : ''}</div>
    ${row('Du gibst', give)}${row('Du bekommst', get)}${t.note ? `<p class="tr-note">„${esc(t.note)}“</p>` : ''}
    ${t.status === 'open' ? `<div class="tr-acts">${t.mine ? `<button class="btn small" type="button" data-tc="${t.id}">Zurückziehen</button>` : `<button class="btn small prime" type="button" data-ta="${t.id}">Annehmen</button><button class="btn small" type="button" data-td="${t.id}">Ablehnen</button>`}</div>` : ''}</div>`;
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
  if (d.u) return showUser(d.u);
  if (d.chat) return openChat(d.chat);
  if (d.trade) return openTrade(d.trade);
  if (t.id === 'newTrade') return openTrade('');
  if (d.acc) { if (await act(t, () => API.post('/api/friends/accept', { name: d.acc }))) refreshSocial(); return; }
  if (d.rem) { if (await act(t, () => API.post('/api/friends/remove', { name: d.rem }))) refreshSocial(); return; }
  if (d.ta) {
    const r = await act(t, () => API.post(`/api/trades/${d.ta}/accept`));
    if (r) { G.S.col = r.col; SFX.play('reveal2'); G.toast('Getauscht! Die Karten sind in deinem Album.'); }
    refreshSocial(); return;
  }
  if (d.td) { if (await act(t, () => API.post(`/api/trades/${d.td}/decline`))) refreshSocial(); return; }
  if (d.tc) { if (await act(t, () => API.post(`/api/trades/${d.tc}/cancel`))) refreshSocial(); return; }
});
$('#socBody').addEventListener('click', e => { const m = e.target.closest('.tm'); if (m && !e.target.closest('button')) G.openViewer(+m.querySelector('.card').dataset.id); });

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

/* ================= Tausch anbieten ================= */
let TRD = null;
const FILT = [['all', 'Alle'], ['p', '◆'], ['s', '★'], ['x', '✦']];
function openTrade(name) {
  TRD = { to: name || '', col: null, give: new Map(), want: new Map(), side: 'give', filt: 'all', note: '' };
  open('#tradeSheet');
  if (name) loadPartner(name); else renderTrade();
}
async function loadPartner(name) {
  $('#trBody').innerHTML = '<p class="loading">Lädt …</p>';
  const r = await act(null, () => API.get(`/api/user/${encodeURIComponent(name)}/col`));
  if (!r) { TRD.to = ''; renderTrade(); return; }
  if (r.name.toLowerCase() === G.S.name.toLowerCase()) { G.toast('Mit dir selbst tauschen geht nicht'); TRD.to = ''; renderTrade(); return; }
  TRD.to = r.name; TRD.col = r.col; renderTrade();
}
function renderTrade() {
  const b = $('#trBody');
  if (!TRD.col) {
    $('#trTitle').textContent = 'Tausch anbieten';
    const chips = (FR.friends || []).map(f => `<button class="chip" type="button" data-pick="${esc(f.name)}">${esc(f.name)}</button>`).join('');
    b.innerHTML = `<p class="hint-s">Mit wem möchtest du tauschen? Gib einen Nutzernamen ein.</p>
      <form class="find" id="trWho"><input class="inp" id="trWhoIn" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Nutzername" value="${esc(TRD.to)}" aria-label="Nutzername"><button class="btn prime" type="submit">Weiter</button></form>
      ${chips ? `<div class="sec-h"><h3>Freunde</h3></div><div class="chips">${chips}</div>` : ''}`;
    return;
  }
  $('#trTitle').textContent = `Tausch mit ${TRD.to}`;
  const mine = G.S.col, src = TRD.side === 'give' ? mine : TRD.col, sel = TRD.side === 'give' ? TRD.give : TRD.want;
  const list = G.cards.filter(c => src[c.id] > 0 && (TRD.filt === 'all' || c.rarity[0] === TRD.filt)).sort((a, x) => x.id - a.id);
  const tray = (label, m, side) => `<div class="tr-row"><span class="tr-l">${label}</span><div class="tminis">${m.size ? [...m].map(([id, n]) => `<button class="tm" type="button" data-rm="${side}:${id}" aria-label="Entfernen">${G.draw(card(id), 'mini')}${n > 1 ? `<i class="cnt">×${n}</i>` : ''}<i class="rmx">×</i></button>`).join('') : '<span class="muted">noch nichts</span>'}</div></div>`;
  b.innerHTML = `<div class="tr-tray">${tray('Du gibst', TRD.give, 'give')}${tray('Du bekommst', TRD.want, 'want')}</div>
    <div class="seg small" id="trSide"><button type="button" data-side="give" aria-selected="${TRD.side === 'give'}">Deine Karten</button><button type="button" data-side="want" aria-selected="${TRD.side === 'want'}">Karten von ${esc(TRD.to)}</button></div>
    <div class="chips">${FILT.map(([k, l]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${k === TRD.filt}">${l}</button>`).join('')}</div>
    <div class="alb-grid pk-grid" id="trGrid">${list.length ? list.map(c => { const n = sel.get(c.id) || 0, have = src[c.id];
      return `<button class="slotc ${n ? 'sel' : ''}" type="button" data-add="${c.id}" aria-label="${esc(G.cname(c))} hinzufügen">${G.draw(c, 'mini')}<span class="cnt">${n ? `${n}/` : '×'}${have}</span></button>`; }).join('')
      : '<p class="empty-note">Keine Karten in dieser Auswahl.</p>'}</div>
    <input class="inp note" id="trNote" maxlength="140" placeholder="Nachricht zum Angebot (optional)" value="${esc(TRD.note)}" aria-label="Nachricht zum Angebot">
    <div class="tr-send"><button class="btn" type="button" id="trBack">Anderer Spieler</button><button class="btn prime" type="button" id="trSend" ${TRD.give.size || TRD.want.size ? '' : 'disabled'}>Angebot senden</button></div>`;
}
$('#trBody').addEventListener('submit', e => { if (e.target.id !== 'trWho') return; e.preventDefault(); const n = $('#trWhoIn').value.trim(); if (n) loadPartner(n); });
$('#trBody').addEventListener('input', e => { if (e.target.id === 'trNote') TRD.note = e.target.value; });
$('#trBody').addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t || !TRD) return;
  const d = t.dataset;
  if (d.pick) return loadPartner(d.pick);
  if (d.side) { TRD.side = d.side; return renderTrade(); }
  if (d.f) { TRD.filt = d.f; return renderTrade(); }
  if (d.add) {
    const id = +d.add, src = TRD.side === 'give' ? G.S.col : TRD.col, m = TRD.side === 'give' ? TRD.give : TRD.want;
    const n = (m.get(id) || 0) + 1;
    if (n > (src[id] || 0)) { G.toast('Mehr gibt es davon nicht'); return; }
    if (!m.has(id) && m.size >= 10) { G.toast('Höchstens 10 verschiedene Karten pro Seite'); return; }
    m.set(id, n); SFX.play('tick', .4); const y = $('#trGrid').scrollTop; renderTrade(); $('#trGrid').scrollTop = y; return;
  }
  if (d.rm) {
    const [side, id] = d.rm.split(':'), m = side === 'give' ? TRD.give : TRD.want, n = (m.get(+id) || 0) - 1;
    n > 0 ? m.set(+id, n) : m.delete(+id); const y = $('#trGrid') ? $('#trGrid').scrollTop : 0; renderTrade(); if ($('#trGrid')) $('#trGrid').scrollTop = y; return;
  }
  if (t.id === 'trBack') { TRD = { ...TRD, to: '', col: null, give: new Map(), want: new Map() }; return renderTrade(); }
  if (t.id === 'trSend') {
    const r = await act(t, () => API.post('/api/trades', { to: TRD.to, give: [...TRD.give], want: [...TRD.want], note: TRD.note }));
    if (r) { close('#tradeSheet'); G.toast(`Angebot an ${TRD.to} gesendet`); seg = 'trades'; selectSeg('trades'); refreshSocial(); }
  }
});
function selectSeg(s) { seg = s; $('#segBar').querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x.dataset.s === s)); }

/* ================= Rote Punkte & Aktualisieren ================= */
let sumTimer = 0;
async function pollSummary() {
  if (!G.S) return;
  let s; try { s = await API.get('/api/summary'); } catch { return; }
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

G.onStart = () => { startPolling(); if (!$('#v-profile').hidden) renderProfile(); if (!$('#v-social').hidden) { renderSocial(); refreshSocial(); } };
G.onView = v => { if (v === 'profile') renderProfile(); if (v === 'social') { renderSocial(); refreshSocial(); } };
G.onMe = () => { if (!$('#v-profile').hidden) renderProfile(); };
}
