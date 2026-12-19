/* Globaler Chat (für alle seit 15.12.2026): alle Spieler schreiben und lesen in einem Raum.
   Eintrag oben im Tab „Chats“ (Social). Server: GET /api/gchat(?after=, ?peek=1), POST /api/gchat, POST /api/gchat/del (Admin). */
(function () {
  const B = window.BETA, $ = s => document.querySelector(s);
  const esc = B.esc || (s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]));
  const av = n => (B.av && B.av(n, '')) || `<span class="av">${esc([...n][0].toUpperCase())}</span>`;
  const clock = t => { const d = new Date(t); return (d.toDateString() === new Date().toDateString() ? '' : d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ') + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); };
  const KEY = 'tcg.gcSeen', seen = () => { try { return +localStorage.getItem(KEY) || 0; } catch (e) { return 0; } };
  const setSeen = id => { try { if (id > seen()) localStorage.setItem(KEY, String(id)); } catch (e) { } };
  let off = false, last = 0, peekLast = 0, tm = 0, admin = false;

  /* Fenster einmal anlegen (gleiche Bausteine wie der Freundes-Chat) */
  document.body.insertAdjacentHTML('beforeend', `<div class="sheet" id="gcSheet" hidden><div class="scrim" data-close></div>
    <div class="panel tall chatpanel" role="dialog" aria-modal="true" aria-labelledby="gcTitle"><button class="x" type="button" data-close aria-label="Schließen">×</button>
    <h3 id="gcTitle"><span class="av gc-av">G</span><span>Global-Chat<small>alle Spieler lesen mit</small></span></h3>
    <div class="chat-list" id="gcList" aria-live="polite"></div>
    <form class="chat-in" id="gcForm"><input class="inp" id="gcIn" maxlength="300" autocomplete="off" placeholder="Nachricht an alle" aria-label="Nachricht an alle" enterkeyhint="send"><button class="btn prime" type="submit">Senden</button></form></div></div>`);

  const bubble = m => `<div class="msg gc ${m.me ? 'me' : ''}" data-id="${m.id}">${m.me ? '' : `<button class="gc-n" type="button" data-u="${esc(m.name)}">${esc(m.name)}${m.adm ? '<i class="gc-adm">Admin</i>' : ''}</button>`}<p>${esc(m.body)}</p><time>${clock(m.t)}${admin && !m.me ? `<button class="gc-del" type="button" data-del="${m.id}" aria-label="Nachricht löschen">löschen</button>` : ''}</time></div>`;

  async function load(first) {
    let r; try { r = await API.get('/api/gchat' + (first ? '' : '?after=' + last)); }
    catch (e) { if (e.status === 403) { off = true; close(); } else if (first) G.toast(e.message); return; }
    admin = r.admin;
    const list = $('#gcList');
    if (first) list.innerHTML = r.msgs.length ? '' : '<p class="empty-note" id="gcEmpty">Noch nichts los. Schreib die erste Nachricht an alle!</p>';
    if (r.msgs.length) { const e = $('#gcEmpty'); if (e) e.remove(); }
    const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
    list.insertAdjacentHTML('beforeend', r.msgs.filter(m => m.id > last).map(bubble).join(''));
    r.msgs.forEach(m => { if (m.id > last) last = m.id; });
    if (first || atBottom) list.scrollTop = list.scrollHeight;
    setSeen(last); badge();
  }
  function openGC() {
    if (off) return;
    last = 0; $('#gcList').innerHTML = '<p class="loading">Lädt …</p>'; $('#gcIn').value = '';
    $('#gcSheet').hidden = false;
    load(true);
    clearInterval(tm); tm = setInterval(() => { if (!document.hidden) load(false); }, 4000);
  }
  function close() { clearInterval(tm); tm = 0; $('#gcSheet').hidden = true; badge(); }
  $('#gcSheet').addEventListener('click', async e => {
    if (e.target.closest('[data-close]')) { e.stopPropagation(); close(); return; }
    const u = e.target.closest('[data-u]'); if (u && G.showUser) { G.showUser(u.dataset.u); return; }
    const d = e.target.closest('[data-del]');
    if (d) { try { await API.post('/api/gchat/del', { id: +d.dataset.del }); const m = d.closest('.msg'); if (m) m.remove(); } catch (err) { G.toast(err.message); } }
  }, true);
  $('#gcForm').addEventListener('submit', async e => {
    e.preventDefault();
    const inp = $('#gcIn'), text = inp.value.trim(); if (!text) return;
    const btn = e.target.querySelector('button'); btn.disabled = true;
    try {
      const r = await API.post('/api/gchat', { body: text });
      inp.value = ''; const em = $('#gcEmpty'); if (em) em.remove();
      if (r.msg.id > last) { $('#gcList').insertAdjacentHTML('beforeend', bubble(r.msg)); last = r.msg.id; setSeen(last); }
      $('#gcList').scrollTop = $('#gcList').scrollHeight; if (window.SFX) SFX.play('tap');
    } catch (err) { G.toast(err.message); }
    btn.disabled = false;
  });

  /* Eintrag oben im Tab „Chats“ + Punkt für neue Nachrichten */
  const chatsOn = () => { const b = $('#segBar [data-s="chats"]'); return b && b.getAttribute('aria-selected') === 'true'; };
  const ENTRY = '<button class="li li-btn gc-entry" type="button" id="gcOpen"><span class="av gc-av">G</span><span class="li-n">Global-Chat<small>alle Spieler · schreiben und lesen</small></span><i class="cnt" id="gcCnt" hidden>neu</i></button>';
  function entry() { const b = $('#socBody'); if (!off && b && chatsOn() && !b.querySelector('#gcOpen')) { b.insertAdjacentHTML('afterbegin', ENTRY); badge(); } }
  function badge() {
    const n = peekLast > seen() && $('#gcSheet').hidden;
    const c = $('#gcCnt'); if (c) c.hidden = !n;
    const seg = $('#segBar [data-s="chats"]');
    if (seg) { let d = seg.querySelector('.gc-dot'); if (!d) { seg.insertAdjacentHTML('beforeend', '<i class="dot gc-dot" hidden></i>'); d = seg.querySelector('.gc-dot'); } d.hidden = !n; }
  }
  document.addEventListener('click', e => { if (e.target.closest('#gcOpen')) { e.stopPropagation(); openGC(); } }, true);
  const sb = $('#socBody'); if (sb) new MutationObserver(entry).observe(sb, { childList: true });
  entry();
  /* Nur kurz nachsehen, ob es Neues gibt – alle 30 s und nur, solange Social offen ist */
  async function peek() {
    if (off || document.hidden || !G.S) return;
    const v = $('#v-social'); const sh = $('#gcSheet'); if (!v || v.hidden || (sh && !sh.hidden)) return;
    try { peekLast = (await API.get('/api/gchat?peek=1')).last; badge(); } catch (e) { if (e.status === 403) { off = true; const o = $('#gcOpen'); if (o) o.remove(); } }
  }
  setInterval(peek, 30000); setTimeout(peek, 3000);
  const vs = $('#v-social'); if (vs) new MutationObserver(() => { if (!vs.hidden) peek(); }).observe(vs, { attributes: true, attributeFilter: ['hidden'] });
})();
