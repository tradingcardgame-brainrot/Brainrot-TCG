/* Weihnachts-Event 2026 (Test Admin, 12.12.2026) + Neuigkeiten-Meldung nach dem Update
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

  /* ---------- Neuigkeiten nach dem Update (einmal pro Gerät) ---------- */
  const NEWS = '2026-12-19a';
  const seen = () => { try { localStorage.setItem('tcg.news', NEWS); } catch { /* egal */ } };
  function news() {
    try { if (localStorage.getItem('tcg.news') === NEWS) return; } catch { return; }
    const sh = B.sheet('newsSheet');
    sh.body.innerHTML = `<div class="nw-head"><h3>Neu im Spiel</h3><p>Version 1.36 – das ist neu:</p></div><ul class="nw-list">
      <li><b>100 Packs auf einmal</b> – 100 Packs öffnen, du bekommst die besten 10 Karten daraus (geht bei allen Packs außer Promo)</li>
      <li><b>Nochmal-Knopf</b> – nach dem Pack direkt nochmal 1×, 10× oder 100× holen</li>
      <li><b>Autospin im Slot</b> – 10, 25, 50, 100 oder ∞ Spins automatisch</li>
      <li><b>Glücksrad: alle Doppelten</b> – alle doppelten 1-, 2- oder 3-Punkte-Karten in einem Spin einsetzen</li>
      <li><b>Gen 2 als Belohnung</b> – selten Gen-2-Packs im Poker und im Kaugummi-Automaten, dort auch seltene Gold-Packs</li>
      <li><b>Clan-Packs</b> – neue Belohnung vom Clan-Boss, mit Clan-Karte</li>
      <li><b>Gen 2 First Edition</b> – auch Gen-2-Karten haben jetzt eine First Edition; Filter nach Gen im Album, bei Gradings und bei der Kartenauswahl</li>
      <li><b>KP & Angriffe</b> – alle Gen-2-Karten haben Werte, Kronen- und 1-von-1-Karten sind extrem stark</li>
      <li><b>Gold-Packs günstiger</b> – Gen 1: 250.000, Gen 2: 1 Mio</li>
      <li><b>Schneller</b> – Album und Listen laufen viel flüssiger</li></ul>
      <button class="btn wide prime" type="button" id="nwOk">Los geht's</button>`;
    sh.hidden = false; seen(); // gilt als gelesen, egal ob X, Wischen oder Knopf – kommt nicht wieder
    sh.body.querySelector('#nwOk').onclick = () => { sh.hidden = true; };
  }
  // erst zeigen, wenn kein anderes Fenster (Geschenk, App-Hinweis …) offen ist
  const tryNews = (n = 0) => { const busy = [...document.querySelectorAll('.sheet')].some(x => !x.hidden) || !document.getElementById('op').hidden || !!document.getElementById('feR') /* nicht während der First-Edition-Enthüllung */; if (busy && n < 40) setTimeout(() => tryNews(n + 1), 1500); else if (!busy) news(); };
  (B.ready ||= []).push(() => setTimeout(tryNews, 2500));
})();
