/* Weihnachts-Event 2026 (12.12.2026)
   Banner auf der Startseite → Fenster mit 8 Aufgaben (2 pro Woche), Einlösen gibt Packs mit leicht erhöhter Weihnachts-Chance,
   alle 8 → Weihnachts-Pack (garantierte Weihnachtskarte). Server: /api/xmas, /api/xmas/claim, /api/xmas/open */
(function () {
  const B = window.BETA, $ = B.$, esc = B.esc, fmtN = B.fmtN;
  let ST = null;
  const fmtD = t => new Date(t).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'Europe/Berlin' });
  const left = ms => { const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24; return d > 0 ? `${d} Tag${d > 1 ? 'e' : ''} ${h} Std` : `${h} Std`; };

  let lastX = 0;
  async function load() { lastX = Date.now(); try { ST = await API.get('/api/xmas'); } catch { ST = null; } banner(); return ST; }
  function banner() {
    if (!ST) return;
    if (B.dock) { // 20.12.2026: Events als runder Knopf unten links statt Banner auf der Startseite
      const ready = ST.tasks.filter(t => t.unlocked && !t.claimed && t.prog >= t.goal).length + (ST.xpack ? 1 : 0);
      B.dock('e', { ready, p: Math.round(ST.done / 8 * 100), fn: open, name: 'Weihnachts-Event', off: !ST.active && !ST.xpack });
      const old = $('#xmBanner'); if (old) old.remove(); return;
    }
    const anchor = $('#open10Btn') || $('#openBtn'); if (!anchor) return;
    let b = $('#xmBanner');
    if (!b) { anchor.insertAdjacentHTML('afterend', '<button type="button" class="xm-ban" id="xmBanner"></button>'); b = $('#xmBanner'); b.addEventListener('click', open); }
    const ready = ST.tasks.filter(t => t.unlocked && !t.claimed && t.prog >= t.goal).length;
    b.innerHTML = `<i class="xm-ban-bg"></i><span class="xm-ban-t"><b>Weihnachts-Event</b><small>${ST.xpack ? 'Weihnachts-Pack bereit!' : ready ? `${ready} Belohnung${ready > 1 ? 'en' : ''} abholen` : `${ST.done}/8 Aufgaben · noch ${left(ST.end - Date.now())}`}</small></span>${ready || ST.xpack ? '<i class="xm-dot"></i>' : ''}`;
    b.hidden = !ST.active && !ST.xpack;
  }
  function open() {
    if (!ST) return;
    const sh = B.sheet('xmSheet'); sh.hidden = false; SFX.play('tap');
    const draw = () => {
      const now = Date.now();
      sh.body.innerHTML = `<div class="xm-head"><i></i><h3>Weihnachts-Event</h3><p>Noch ${left(ST.end - now)} · jeden Montag 2 neue Aufgaben</p></div>
        ${ST.xpack ? `<button class="btn wide prime xm-pack" type="button" id="xmOpen">Weihnachts-Pack öffnen<small>garantierte Weihnachtskarte</small></button>` : ''}
        <div class="xm-prog"><span>${ST.done}/8 geschafft</span><i style="--p:${ST.done / 8 * 100}%"></i><small>Alle 8 → Weihnachts-Pack mit garantierter Weihnachtskarte</small></div>
        ${ST.xboost ? `<p class="hint-s">Deine nächsten ${ST.xboost} Packs haben eine erhöhte Chance auf Weihnachtskarten.</p>` : ''}
        <div class="xm-list">${ST.tasks.map(t => {
          const done = t.prog >= t.goal;
          return `<div class="xm-t${t.claimed ? ' got' : ''}${t.unlocked ? '' : ' lock'}">
            <div class="xm-tt"><b>${t.unlocked ? esc(t.name) : 'Neue Aufgabe'}</b><small>${t.unlocked ? `${fmtN(t.prog)} / ${fmtN(t.goal)}` : `ab ${fmtD(t.unlockAt)}`}</small></div>
            ${t.unlocked ? `<i class="xm-bar" style="--p:${t.prog / t.goal * 100}%"></i>` : ''}
            ${t.claimed ? '<span class="xm-ok">✓ eingelöst</span>' : t.unlocked && done ? `<button class="btn small prime" type="button" data-claim="${t.id}">${t.rew} Packs abholen</button>` : `<span class="xm-rew">${t.rew} Packs</span>`}
          </div>`; }).join('')}</div>
        <p class="cs-note">Belohnungs-Packs sind normale Packs mit leicht erhöhter Chance auf Weihnachtskarten.</p>`;
    };
    draw();
    sh.body.onclick = async e => {
      const c = e.target.closest('[data-claim]');
      if (c) { c.disabled = true; try { const r = await API.post('/api/xmas/claim', { id: +c.dataset.claim }); ST = r; if (r.me) G.setMe(r.me); SFX.play(r.allDone ? 'god' : 'reveal2'); G.toast(r.allDone ? 'Alle Aufgaben geschafft – dein Weihnachts-Pack wartet!' : `+${r.got} Packs`); G.renderHome && G.renderHome(); draw(); banner(); } catch (er) { G.toast(er.message); c.disabled = false; } return; }
      if (e.target.closest('#xmOpen')) {
        sh.hidden = true; document.documentElement.classList.add('xpk');
        G.startOpen({ fetch: () => API.post('/api/xmas/open'), sumText: n => `Weihnachts-Pack · ${n ? `${n} neue Karte${n > 1 ? 'n' : ''}` : 'keine neuen Karten'}` });
      }
    };
  }
  const op = G.onPack; G.onPack = (res, src) => { op && op(res, src); setTimeout(() => { document.documentElement.classList.remove('xpk'); if (ST && (ST.active || ST.xpack) && Date.now() - lastX > 60000) load(); }, 600); } // 20.12.2026: höchstens 1× pro Minute;
  const oh = G.onHome; G.onHome = () => { oh && oh(); banner(); };
  (B.ready ||= []).push(load); B.xmasOpen = open; B.xmasState = () => ST; B.xmasLoad = load;
  setInterval(() => { if (!document.hidden && !$('#v-home').hidden && ST && (ST.active || ST.xpack)) load(); }, 300000); // 20.12.2026: 2 → 5 Min., nur während des Events

  /* Neuigkeiten zeigt seit 24.12.2026 die Führung (tour.js) */
})();
