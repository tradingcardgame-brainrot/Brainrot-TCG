/* Online-Status in der Freundesliste (Test Admin, 15.12.2026): grüner Punkt = online, sonst „zuletzt online vor …“.
   Server: GET /api/friends/seen → { now, seen: { Name: Zeitpunkt } } (Zeitpunkt wird höchstens 1× pro Minute aktualisiert) */
(function () {
  const $ = s => document.querySelector(s);
  let S = null, at = 0, off = false, busy = false;
  const ON = 150000; // bis 2,5 Min. seit der letzten Anfrage gilt als online
  const ago = ms => { const m = Math.floor(ms / 60000); if (m < 60) return `vor ${Math.max(1, m)} Min.`; const h = Math.floor(m / 60); if (h < 24) return `vor ${h} Std.`; const d = Math.floor(h / 24); return d === 1 ? 'gestern' : `vor ${d} Tagen`; };
  const friendsOn = () => { const b = $('#segBar [data-s="friends"]'); return b && b.getAttribute('aria-selected') === 'true'; };
  function paint() {
    const body = $('#socBody'); if (!body || !S || !friendsOn()) return;
    const skew = Date.now() - S.now; let n = 0;
    body.querySelectorAll('.li .li-n[data-u]').forEach(b => {
      const name = b.dataset.u; if (!(name in S.seen)) return;
      const t = S.seen[name], on = t && Date.now() - skew - t < ON; if (on) n++;
      const li = b.closest('.li'); li.classList.toggle('sn-on', !!on);
      let dot = li.querySelector('.sn-dot'); if (on && !dot) li.firstElementChild.insertAdjacentHTML('afterend', '<i class="sn-dot" aria-hidden="true"></i>'); else if (!on && dot) dot.remove();
      let st = b.querySelector('.sn-st'); if (!st) { b.insertAdjacentHTML('beforeend', '<small class="sn-st"></small>'); st = b.querySelector('.sn-st'); }
      st.textContent = on ? 'online' : t ? `zuletzt online ${ago(Date.now() - skew - t)}` : 'noch nicht gesehen';
      st.classList.toggle('on', !!on);
    });
    let sum = $('#snSum');
    const any = [...body.querySelectorAll('.li .li-n[data-u]')].find(b => b.dataset.u in S.seen); // nur Freunde, nicht Anfragen
    if (any) { if (!sum) { any.closest('.li').insertAdjacentHTML('beforebegin', '<p class="sn-sum" id="snSum"></p>'); sum = $('#snSum'); } sum.innerHTML = n ? `<i></i>${n} Freund${n > 1 ? 'e' : ''} online` : 'Gerade ist keiner deiner Freunde online'; }
  }
  async function load(force) {
    if (off || busy || document.hidden) return;
    if (!force && S && Date.now() - at < 30000) { paint(); return; }
    busy = true;
    try { S = await API.get('/api/friends/seen'); at = Date.now(); } catch (e) { if (e.status === 403) off = true; }
    busy = false; paint();
  }
  const body = $('#socBody');
  if (body) new MutationObserver(() => { if (friendsOn() && !body.querySelector('.sn-st')) load(false); }).observe(body, { childList: true });
  setInterval(() => { if (!$('#v-social').hidden && friendsOn()) load(true); }, 45000);
})();
