/* 1.20 Beta – Clans (unter Freunde → Clan): gründen, beitreten, spenden, Clan-Packs, Inventar, Aufgaben, Trophäen. Nur Admin. */
(function () {
  const B = window.BETA, $ = B.$, esc = B.esc, fmtN = B.fmtN, T = window.TCG;
  const CLAN_PRICE = 5000;
  const left = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':'); };
  const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : `vor ${Math.round(m / 1440)} Tg.`; };
  const burst = (el, pal = 'gold') => { try { const r = el.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 60, pal, speed: 10 }); } catch { /* egal */ } };
  const avatar = (n, cls = '') => B.av(n, cls) || `<span class="av ${cls}">${esc([...n][0].toUpperCase())}</span>`;

  /* ---------- Wappen aus dem Clan-Namen ---------- */
  const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const PAL = [['#ff6fae', '#7a1d4f'], ['#5fd2ff', '#123f7a'], ['#ffd36b', '#7a4a06'], ['#6dffb0', '#0f5a3a'], ['#9b7bff', '#2e1a7a'], ['#ff8a5c', '#6e230c'], ['#e2e8f0', '#334155'], ['#ff5f5f', '#5c0f12']];
  B.crest = (name, size = '') => {
    const h = hash(name), [a, b] = PAL[h % PAL.length], ini = [...String(name).replace(/[^\p{L}\p{N}]/gu, '')].slice(0, 2).join('').toUpperCase() || '?';
    const pat = h % 3 === 0 ? `<path d="M50 6v100" stroke="${b}" stroke-opacity=".25" stroke-width="16"/>` : h % 3 === 1 ? `<path d="M6 40h88" stroke="${b}" stroke-opacity=".25" stroke-width="14"/>` : `<path d="M10 10 90 90M90 10 10 90" stroke="${b}" stroke-opacity=".2" stroke-width="10"/>`;
    return `<span class="crest ${size}"><svg viewBox="0 0 100 110" aria-hidden="true"><defs><linearGradient id="cg${h}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
      <clipPath id="cc${h}"><path d="M50 4 92 16v34c0 28-18 48-42 56C26 98 8 78 8 50V16z"/></clipPath></defs>
      <path d="M50 4 92 16v34c0 28-18 48-42 56C26 98 8 78 8 50V16z" fill="url(#cg${h})" stroke="#fff" stroke-opacity=".85" stroke-width="4"/>
      <g clip-path="url(#cc${h})">${pat}</g>
      <text x="50" y="${ini.length > 1 ? 66 : 70}" text-anchor="middle" font-family="Saira Condensed, sans-serif" font-weight="900" font-size="${ini.length > 1 ? 38 : 48}" fill="#fff" stroke="${b}" stroke-width="2" paint-order="stroke">${esc(ini)}</text></svg></span>`;
  };

  /* ---------- Clan-Trophäen: größer, mehr Tiefe, Lorbeer, Edelstein, Strahlen ---------- */
  const MAT = ['locked', 'pappe', 'bronze', 'silber', 'titan', 'gold', 'rose', 'chrom', 'rainbow', 'shiny', 'iced'];
  const TN = ['Noch keine', 'Pappe', 'Bronze', 'Silber', 'Titan', 'Gold', 'Roségold', 'Chrom', 'Rainbow', 'Shiny', 'Iced out'];
  const CINFO = { rank: 'Je höher euer Platz in der Clan-Rangliste (Rating), desto besser. Platz 1 wird erst Iced out, wenn es mindestens 10 Clans gibt.', cards: 'Steigt alle 100 Karten im Clan-Inventar.', dex: 'Steigt alle 16 verschiedenen Karten im Clan-Inventar.',
    packs: 'Steigt alle 60 geöffneten Clan-Packs.', donated: 'Steigt alle 40 Spenden der Mitglieder.' };
  const CICON = { rank: '<path d="M12 2l2.6 6.2 6.4.5-4.9 4.2 1.5 6.3L12 16l-5.6 3.2 1.5-6.3L3 8.7l6.4-.5z"/>', cards: '<path d="M6 4.5h8.5a1.5 1.5 0 0 1 1.5 1.5v12.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 6 4.5zm11.5 2.2 2 .6a1.5 1.5 0 0 1 1 1.8l-3 10.9z"/>',
    dex: '<path d="M4 4h7v16H4zm9 0h7v16h-7z"/>', packs: '<path d="M7 2.5h10l1.2 2-1.2 2v13l1.2 2-1.2 2H7l-1.2-2 1.2-2v-13l-1.2-2z"/>', donated: '<path d="M4 10h16v4H4zm1 4h14v7H5zm7-4v11M12 10c-2-4-6-5-6-2s4 2 6 2c2 0 6 1 6-2s-4-2-6 2z"/>' };
  const SHIELD = 'M50 30 78 38v22c0 18-12 31-28 36-16-5-28-18-28-36V38z';
  const LAUREL = (() => { let p = ''; const cx = 50, cy = 64, r = 40;
    for (let i = 0; i < 8; i++) { const a = (112 + i * 16) * Math.PI / 180, out = i % 2 ? 3 : -1;
      const x = cx + Math.cos(a) * (r + out), y = cy + Math.sin(a) * (r + out), rot = (a * 180 / Math.PI + 90 + (i % 2 ? 25 : -25)).toFixed(0);
      p += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6.5" ry="2.8" transform="rotate(${rot} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
      p += `<ellipse cx="${(100 - x).toFixed(1)}" cy="${y.toFixed(1)}" rx="6.5" ry="2.8" transform="rotate(${180 - rot} ${(100 - x).toFixed(1)} ${y.toFixed(1)})"/>`; }
    return p + `<path d="M35 101Q10 86 10 60M65 101Q90 86 90 60" fill="none" stroke="currentColor" stroke-width="1.6"/>`; })();
  const PED = 'M30 112h40l5 9H25zM18 121h64l4 11H14zM10 132h80v8a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z';
  const CROWN = 'M30 22l7 8 6-12 7 10 7-10 6 12 7-8-3 14H33z';
  const CMASK = `url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 146'><path d='${SHIELD}'/><path d='${PED}'/><path d='M42 94h16v18H42z'/></svg>`).replace(/'/g, '%27')}')`;
  B.clanTrophy = (t, size = 'sm') => {
    const tier = t.tier || 0, m = MAT[tier], f = `url(#m-${m})`;
    if (window.TROPHY && !document.getElementById('troDefs')) TROPHY.html({ k: 'x', n: '', tier: 0 }); // Farbverläufe sicherstellen
    const label = t.k === 'rank' ? (tier ? `Platz ${t.value}` : '—') : tier ? TN[tier] : '—';
    const depth = [6, 4.5, 3, 1.5].map(z => `<svg class="ct-d" style="--z:-${z}px" viewBox="0 0 100 146" aria-hidden="true"><path d="${PED}" fill="#000" fill-opacity=".5"/><path d="${SHIELD}" fill="#000" fill-opacity=".5"/><path d="M42 96h16v16H42z" fill="#000" fill-opacity=".5"/></svg>`).join('');
    return `<button class="ctro ctro-${size} mat-${m}" type="button" data-ct="${t.k}" aria-label="${esc(t.n)}: ${label}">
      <span class="ct-rot">
        ${tier >= 5 ? '<span class="ct-rays"></span>' : ''}<span class="ct-aura"></span>
        ${depth}
        <svg class="ct-body" viewBox="0 0 100 146" aria-hidden="true">
          <g fill="${f}" stroke="${f}" opacity="${tier ? 1 : .6}" style="color:transparent">${LAUREL.replace('currentColor', f)}</g>
          <path d="M42 94h16v18H42z" fill="${f}"/><path d="M42 94h4v18h-4z" fill="#fff" fill-opacity=".3"/>
          <path d="${PED}" fill="${f}"/><path d="M18 121h64v2.5H18zM10 132h80v2.5H10z" fill="#fff" fill-opacity=".35"/>
          <path d="${SHIELD}" fill="${f}" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>
          <path d="M50 36 72 42v18c0 14-9 25-22 29z" fill="#000" fill-opacity=".12"/>
          ${tier >= 3 ? `<path d="${CROWN}" fill="${f}" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/><circle cx="50" cy="20" r="3" fill="#fff" fill-opacity=".9"/>` : ''}
          <path d="M27 40c0 10 1 22 7 32" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" stroke-linecap="round"/>
        </svg>
        <span class="ct-shine" style="-webkit-mask-image:${CMASK};mask-image:${CMASK}"></span>
        <span class="ct-gem ${tier >= 6 ? 'on' : ''}"></span>
        <span class="ct-emb"><svg viewBox="0 0 24 24" aria-hidden="true">${tier ? (CICON[t.k] || CICON.cards) : '<path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v10h-13V10zm2 0h6V7a3 3 0 0 0-6 0z"/>'}</svg></span>
        ${tier >= 8 ? `<span class="ct-orbit">${'<i></i>'.repeat(tier >= 10 ? 10 : 6)}</span>` : ''}
      </span>
      ${size === 'sm' ? `<span class="tro-l">${label}</span><span class="tro-c">${esc(t.n)}</span>` : ''}</button>`;
  };
  function openClanTrophy(t) {
    const sh = B.sheet('ctSheet', 'tro-panel');
    const tier = t.tier || 0;
    let prog;
    if (t.k === 'rank') prog = `<p class="tro-desc">${t.value ? `Aktuell Platz ${t.value} der Clan-Rangliste` : ''}</p>`;
    else if (t.next) { const prev = t.next / (tier + 1) * tier, pct = Math.max(0, Math.min(100, (t.value - prev) / (t.next - prev) * 100)); prog = `<div class="tro-prog"><b style="width:${pct.toFixed(1)}%"></b></div><p class="tro-desc">${fmtN(t.value)} / ${fmtN(t.next)} ${t.unit} bis <strong>${TN[tier + 1]}</strong></p>`; }
    else prog = `<p class="tro-desc">Höchste Stufe erreicht · ${fmtN(t.value)} ${t.unit}</p>`;
    sh.body.innerHTML = `<div class="tro-stage ct-stage">${B.clanTrophy(t, 'lg')}</div><h3>${esc(t.n)}</h3><p class="tro-tier mat-${MAT[tier]}">Clan-Trophäe · ${t.k === 'rank' && tier ? 'Platz ' + t.value : TN[tier]}</p>${prog}<p class="tro-info">${CINFO[t.k] || ''}</p>`;
    sh.hidden = false;
    T.tilt(sh.body.querySelector('.ctro'), { idle: true, strength: 1 });
    if (tier >= 5) SFX.play('reveal2');
  }
  const mountTro = root => root.querySelectorAll('.ctro').forEach(el => { if (!el._t) T.tilt(el, { idle: false, strength: .9 }); }); // 1.21: kein Dauer-Wackeln in der Liste (spart Akku/Speicher)

  /* ---------- Daten ---------- */
  let D = null, tick = 0;
  /* Test Admin: im fremden Profil direkt zum eigenen Clan einladen */
  window.PROF_HOOK = (p, box) => {
    if (!box || !G.S.clan) return;
    box.insertAdjacentHTML('beforeend', `<button class="btn" type="button" id="psClanInv">Zum Clan einladen</button>`);
    box.querySelector('#psClanInv').addEventListener('click', async e => {
      e.stopPropagation(); const b = e.currentTarget;
      if (await B.act(b, () => API.post('/api/clan/invite', { name: p.name }))) { G.toast(`${p.name} ist in ${G.S.clan.name} eingeladen`); b.disabled = true; b.textContent = 'Eingeladen'; }
    });
  };
  /* ============ Clan 2.0 (Test Admin, 12.12.2026): Wochen-Boss + Clan-Krieg ============ */
  let C2 = null;
  const RNK = { p1: 1, p2: 2, p3: 3, p4: 4, s1: 5, x1: 6, s2: 7, s3: 8, x2: 9, s4: 10, s5: 11, x3: 12, x4: 13, x5: 13, k1: 14, k2: 14, u1: 15, u2: 15 };
  const est = id => Math.round((RNK[(B.cardOf(id) || {}).rarity] || 1) ** 1.6 * 2000);
  const tleft = ms => { const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24; return d ? `${d} T ${h} Std` : `${h} Std`; };
  async function c2load() { try { C2 = await API.get('/api/clan/boss'); } catch (e) { const el = $('#c2box'); if (el) el.innerHTML = `<p class="empty-note">${esc(e.message)}</p>`; return; } (C2.v === 3 ? c3draw : c2draw)(); }
  function c2draw() {
    const el = $('#c2box'); if (!el || !C2) return;
    const b = C2.boss, pct = Math.max(0, b.hp / b.maxhp * 100), w = C2.war;
    el.innerHTML = `<div class="c2-boss">
        <div class="c2-bh"><span class="c2-lv">Level ${b.lvl}</span><h3>${esc(b.name)}</h3><small>Wochen-Boss · noch ${tleft(C2.endsIn)}</small></div>
        <div class="c2-mon lv${Math.min(8, b.lvl)}"><i class="c2-eye l"></i><i class="c2-eye r"></i><i class="c2-mouth"></i><i class="c2-horn l"></i><i class="c2-horn r"></i></div>
        <div class="c2-hp"><i style="width:${pct}%"></i><span>${fmtN(b.hp)} / ${fmtN(b.maxhp)}</span></div>
        <button class="btn wide prime c2-atk" type="button" id="c2Atk"${C2.left > 0 ? '' : ' disabled'}>${C2.left > 0 ? `⚔️ Angreifen · noch ${C2.left}× heute` : 'Heute keine Angriffe mehr'}</button>
        <p class="c2-note">Setze eine deiner Karten ein – je seltener, desto mehr Schaden. Die Karte bleibt bei dir, ist aber diese Woche verbraucht. Besiegt ihr den Boss, kommt ein stärkerer – mit besserer Belohnung.</p>
        ${C2.rewards.map(r => `<button class="btn wide c2-rew" type="button" data-c2claim="${r.lvl}">🏆 Level ${r.lvl} besiegt! ${r.packs} Packs + ${fmtN(r.coins)} Coins abholen</button>`).join('')}
        ${C2.hits.length ? `<div class="sec-h"><h3>Schaden diese Woche</h3></div><div class="c2-list">${C2.hits.map((h, i) => `<div><span>${i + 1}. ${esc(h.name)}</span><b>${fmtN(h.dmg)}</b><small>${h.hits} Angriffe</small></div>`).join('')}</div>` : ''}
      </div>
      <div class="c2-war"><div class="sec-h"><h3>⚔️ Clan-Krieg</h3><span>noch ${tleft(w.endsIn)}</span></div>
        <p class="c2-note">Die Clans mit dem meisten Boss-Schaden der Woche gewinnen: Platz 1: 25 Packs + 250.000 · Platz 2: 15 Packs + 150.000 · Platz 3: 10 Packs + 75.000 – für jedes Mitglied, das Schaden gemacht hat.</p>
        ${w.last.prize ? `<button class="btn wide prime c2-rew" type="button" data-c2claim="war">🥇 Letzte Woche Platz ${w.last.place}! ${w.last.prize.packs} Packs + ${fmtN(w.last.prize.coins)} Coins abholen</button>` : ''}
        <div class="c2-list war">${w.top.length ? w.top.map((x, i) => `<div class="${x.name === D.clan.name ? 'me' : ''}"><span>${['🥇', '🥈', '🥉'][i] || (i + 1) + '.'} ${esc(x.name)}</span><b>${fmtN(x.pts)}</b></div>`).join('') : '<p class="empty-note">Noch kein Clan hat diese Woche angegriffen.</p>'}</div>
        ${w.rank > 10 ? `<p class="c2-note">Dein Clan: Platz ${w.rank} · ${fmtN(w.pts)}</p>` : ''}
      </div>`;
  }
  /* ============ Clan 3 (Test Admin, 15.12.2026): Ränge 1–10, Clan-Karten, gezeichneter Wochen-Boss ============ */
  const RK_COL = ['#a0703c', '#9aa1a8', '#cd7f32', '#7d8b9c', '#d9dee5', '#f1c75a', '#9ff0e6', '#7fd7ff', '#c58bff', '#ff5a7a'];
  const TIER_N = ['Common', 'Rainbow', 'Full Art', 'Ultra Rare'];
  const isCCid = id => id >= 501 && id <= 516;
  /* Zufall aus einem Text (gleiche Woche = gleicher Boss) */
  const seeded = str => { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
  function bossName(seed) {
    const R = seeded(seed + 'n'), p = a => a[Math.floor(R() * a.length)];
    const a = p(['Glotz', 'Sabber', 'Warzen', 'Knorpel', 'Schiel', 'Fratzen', 'Beulen', 'Glibber', 'Hirn', 'Grins', 'Eiter', 'Schleim', 'Zappel', 'Kau', 'Brabbel']);
    const b = p(['ogg', 'grimm', 'kopp', 'mampf', 'fratz', 'knoll', 'brumm', 'wurm', 'zahn', 'kloß', 'lump', 'schädel', 'maul']);
    return a + b + ' ' + p(['der Doppelköpfige', 'der Vieläugige', 'der Grinsende', 'aus Ohio', 'der Ewig-Hungrige', 'der Schielende', 'vom Brainrot-Berg', 'der Gehörnte', 'der Zahnige', 'der Sabbernde', 'mit dem Zweitgesicht']);
  }
  /* Glatte, geschlossene Form durch Punkte (Catmull-Rom → Bézier) */
  const smooth = P => { let d = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
    for (let i = 0; i < P.length; i++) { const p0 = P[(i - 1 + P.length) % P.length], p1 = P[i], p2 = P[(i + 1) % P.length], p3 = P[(i + 2) % P.length];
      d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`; }
    return d + 'Z'; };
  const blob = (R, cx, cy, rx, ry, n = 12, j = .22) => smooth([...Array(n)].map((_, i) => { const a = i / n * Math.PI * 2, k = 1 + (R() - .5) * j; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; }));
  /* Der Boss als Tusche-Zeichnung: weißer Körper, dicke schwarze Linien, Schraffur, Poren, Zähne, Glotzaugen, Hörner, Zweitgesicht */
  function bossArt(seed, lvl, rank) {
    const R = seeded(seed), r = (a, b) => a + R() * (b - a), ch = p => R() < p, id = 'bz' + Math.floor(R() * 1e6);
    const cx = r(190, 210), cy = r(205, 225), rx = r(104, 134), ry = r(124, 156), head = blob(R, cx, cy, rx, ry, 9 + Math.floor(R() * 4), .34);
    const inHead = (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < .78;
    let back = '', sil = '', front = '', top = '';
    /* Hirn-Schädel oben (gepunktet) */
    if (ch(.5)) { const s = blob(R, cx + r(-30, 30), cy - ry * r(.55, .8), rx * r(.8, 1.05), ry * r(.5, .7), 12, .28); sil += `<path d="${s}"/>`; back += `<path d="${s}" class="w"/>`;
      for (let i = 0; i < 70; i++) back += `<circle cx="${(cx + r(-rx, rx) * .85).toFixed(1)}" cy="${(cy - ry * r(.45, 1.25)).toFixed(1)}" r="${r(1, 3.4).toFixed(1)}" class="${ch(.5) ? 'w' : 'k'}"/>`; }
    /* Zweitgesicht am Hinterkopf */
    if (ch(.6) || lvl >= 3) { const fx = cx + rx * r(.95, 1.12) * (ch(.5) ? 1 : -1), fy = cy - ry * r(.35, .65), fr = r(46, 62), f = blob(R, fx, fy, fr, fr * r(1, 1.25), 10, .25);
      sil += `<path d="${f}"/>`; back += `<path d="${f}" class="w"/>`;
      const ne = ch(.5) ? 2 : 1; for (let i = 0; i < ne; i++) { const ex = fx + (ne === 1 ? 0 : (i ? 1 : -1) * fr * .32), ey = fy - fr * .28, er = r(9, 14);
        back += `<ellipse cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" rx="${er.toFixed(1)}" ry="${(er * 1.2).toFixed(1)}" class="w"/><circle cx="${(ex + r(-2, 2)).toFixed(1)}" cy="${(ey + 2).toFixed(1)}" r="${(er * .45).toFixed(1)}" class="k p"/>`; }
      const my = fy + fr * .35, mw = fr * .6; back += `<path d="M${fx - mw} ${my}Q${fx} ${my + fr * .55} ${fx + mw} ${my}Q${fx} ${my + fr * .2} ${fx - mw} ${my}Z" class="k"/>`;
      for (let i = 0; i < 5; i++) back += `<rect x="${(fx - mw * .8 + i * mw * .34).toFixed(1)}" y="${(my + 1).toFixed(1)}" width="${(mw * .28).toFixed(1)}" height="${r(5, 9).toFixed(1)}" rx="1.5" class="w"/>`; }
    /* Ohr(en) */
    if (ch(.65)) { const sd = ch(.5) ? 1 : -1, ox = cx + sd * rx * .95, oy = cy + r(-10, 25), o = blob(R, ox, oy, r(20, 30), r(30, 44), 8, .3);
      sil += `<path d="${o}"/>`; back += `<path d="${o}" class="w"/><path d="M${ox - sd * 6} ${oy - 18}q${sd * 16} 14 0 34" class="ln t"/>`; }
    /* Hals: wellige Stränge nach unten */
    const nk = 3 + Math.floor(R() * 3); let neck = '';
    for (let i = 0; i < nk; i++) { const x0 = cx - rx * .45 + i * rx * .9 / (nk - 1); let d = `M${x0.toFixed(1)} ${cy + ry * .7}`; for (let y = cy + ry * .7; y < 430; y += 28) d += `Q${(x0 + r(-26, 26)).toFixed(1)} ${y + 14} ${(x0 + r(-10, 10)).toFixed(1)} ${y + 28}`; neck += `<path d="${d}" class="ln"/>`; }
    const nw = `M${cx - rx * .55} ${cy + ry * .6}L${cx - rx * .62} 430L${cx + rx * .62} 430L${cx + rx * .55} ${cy + ry * .6}Z`; sil += `<path d="${nw}"/>`;
    /* Hörner */
    const nh = Math.min(4, (ch(.75) ? 1 + Math.floor(R() * 2) : 0) + (lvl >= 2 ? 1 : 0));
    for (let i = 0; i < nh; i++) { const a = -Math.PI / 2 + (i - (nh - 1) / 2) * r(.45, .7) + r(-.15, .15), bx = cx + Math.cos(a) * rx * .9, by = cy + Math.sin(a) * ry * .9, L = r(42, 78), w = r(14, 22);
      const tx = bx + Math.cos(a) * L + r(-25, 25), ty = by + Math.sin(a) * L, px = -Math.sin(a) * w, py = Math.cos(a) * w;
      const h = `M${(bx - px).toFixed(1)} ${(by - py).toFixed(1)}Q${((bx + tx) / 2 - px * .2 + r(-10, 10)).toFixed(1)} ${((by + ty) / 2).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}Q${((bx + tx) / 2 + px * .8).toFixed(1)} ${((by + ty) / 2 + py * .3).toFixed(1)} ${(bx + px).toFixed(1)} ${(by + py).toFixed(1)}Z`;
      sil += `<path d="${h}"/>`; back += `<path d="${h}" class="w"/><path d="M${(bx + px * .4).toFixed(1)} ${(by + py * .4).toFixed(1)}Q${((bx + tx) / 2 + px * .5).toFixed(1)} ${((by + ty) / 2).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}" class="ln t"/>`; }
    /* Kopf + Schatten-Schraffur + Poren + Warzen */
    sil += `<path d="${head}"/>`;
    front += `<path d="${head}" class="w"/><g clip-path="url(#${id}h)"><ellipse cx="${(cx + rx * .75).toFixed(1)}" cy="${(cy + ry * .15).toFixed(1)}" rx="${(rx * .6).toFixed(1)}" ry="${(ry * 1.1).toFixed(1)}" class="hx"/><ellipse cx="${(cx + rx * .95).toFixed(1)}" cy="${(cy + ry * .25).toFixed(1)}" rx="${(rx * .35).toFixed(1)}" ry="${(ry * .8).toFixed(1)}" class="hx2"/><ellipse cx="${(cx - rx * .2).toFixed(1)}" cy="${(cy + ry * 1.05).toFixed(1)}" rx="${(rx * 1.1).toFixed(1)}" ry="${(ry * .4).toFixed(1)}" class="hx2"/></g>`;
    for (let i = 0, nf = 2 + Math.floor(R() * 3); i < nf; i++) { const fy = cy - ry * (.58 + i * .1), fw = rx * r(.25, .45), fx = cx + r(-20, 20); front += `<path d="M${(fx - fw).toFixed(1)} ${(fy + r(-4, 4)).toFixed(1)}Q${fx.toFixed(1)} ${(fy - r(6, 14)).toFixed(1)} ${(fx + fw).toFixed(1)} ${(fy + r(-4, 4)).toFixed(1)}" class="ln t"/>`; }
    for (let i = 0, n = 0; i < 600 && n < 210; i++) { const x = cx + r(-rx, rx), y = cy + r(-ry, ry); if (inHead(x, y)) { n++; front += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r(.7, 1.7).toFixed(1)}" class="k"/>`; } }
    for (let i = 0, n = 0, nn = 3 + Math.floor(R() * 6); i < 60 && n < nn; i++) { const x = cx + r(-rx, rx), y = cy + r(-ry, ry); if (inHead(x, y)) { n++; front += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r(3, 7).toFixed(1)}" class="w ol"/>`; } }
    /* Mund: breites Grinsen mit Zähnen (oder offenes Maul mit Zunge) */
    const my = cy + ry * r(.34, .46), mw = rx * r(.7, 1.05), md = r(42, 68), open = ch(.35);
    const mo = `M${(cx - mw).toFixed(1)} ${my.toFixed(1)}Q${cx.toFixed(1)} ${(my + md * (open ? 1.6 : 1.25)).toFixed(1)} ${(cx + mw).toFixed(1)} ${(my - r(0, 12)).toFixed(1)}Q${cx.toFixed(1)} ${(my + md * .25).toFixed(1)} ${(cx - mw).toFixed(1)} ${my.toFixed(1)}Z`;
    top += `<path d="${mo}" class="k"/><g clip-path="url(#${id}m)">`;
    const nt = 5 + Math.floor(R() * 5), tw = mw * 2 / nt;
    for (let i = 0; i < nt; i++) if (!ch(.12)) top += `<rect x="${(cx - mw + i * tw + 1).toFixed(1)}" y="${(my - 6).toFixed(1)}" width="${(tw - 2.5).toFixed(1)}" height="${r(20, 36).toFixed(1)}" rx="3" class="w ol t" transform="rotate(${r(-9, 9).toFixed(1)} ${(cx - mw + (i + .5) * tw).toFixed(1)} ${my.toFixed(1)})"/>`;
    if (open) top += `<ellipse cx="${(cx + r(-10, 10)).toFixed(1)}" cy="${(my + md * 1.05).toFixed(1)}" rx="${(mw * .5).toFixed(1)}" ry="${(md * .5).toFixed(1)}" class="w ol"/><path d="M${cx} ${my + md * .75}v${md * .5}" class="ln t"/>`;
    else for (let i = 0; i < nt - 2; i++) if (ch(.7)) top += `<rect x="${(cx - mw * .8 + i * tw).toFixed(1)}" y="${(my + md * .55).toFixed(1)}" width="${(tw - 3).toFixed(1)}" height="${r(10, 18).toFixed(1)}" rx="3" class="w ol t"/>`;
    top += `</g><path d="${mo}" class="ol b"/><path d="M${(cx - mw - 6).toFixed(1)} ${(my - 22).toFixed(1)}q-14 22 4 40" class="ln"/><path d="M${(cx + mw + 6).toFixed(1)} ${(my - 30).toFixed(1)}q14 22 -4 40" class="ln"/><path d="M${(cx - 30).toFixed(1)} ${(my + md * 1.25 + 8).toFixed(1)}q30 12 60 0" class="ln t"/>`;
    /* Knollennase */
    const nx = cx + r(-22, 22), ny = cy + ry * r(.02, .14), nr = r(24, 40), nose = blob(R, nx, ny, nr * 1.1, nr, 9, .25);
    top += `<path d="${nose}" class="w ol"/><path d="M${nx - nr * .7} ${ny + nr * .2}q${nr * .7} ${nr * .9} ${nr * 1.4} 0" class="ln t"/><circle cx="${(nx - nr * .35).toFixed(1)}" cy="${(ny + nr * .45).toFixed(1)}" r="${(nr * .17).toFixed(1)}" class="k"/><circle cx="${(nx + nr * .35).toFixed(1)}" cy="${(ny + nr * .45).toFixed(1)}" r="${(nr * .17).toFixed(1)}" class="k"/>`;
    /* Glotzaugen (schielend), höhere Level = mehr Augen */
    const ne = Math.min(5, 1 + Math.floor(R() * 3) + (lvl >= 3 ? 1 : 0) + (lvl >= 5 ? 1 : 0)), ey0 = cy - ry * r(.22, .36);
    for (let i = 0; i < ne; i++) { const ex = cx + (ne === 1 ? r(-10, 10) : (i / (ne - 1) - .5) * rx * r(1, 1.25)), ey = ey0 + r(-18, 18), er = r(ne > 2 ? 14 : 20, ne > 2 ? 26 : 40), ery = er * r(.85, 1.3);
      const px = ex + r(-.45, .45) * er, py = ey + r(-.2, .45) * ery;
      top += `<ellipse cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" rx="${er.toFixed(1)}" ry="${ery.toFixed(1)}" class="w ol"/><g class="pu" style="animation-delay:${(-R() * 4).toFixed(2)}s"><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(er * r(.22, .36)).toFixed(1)}" class="k${rank >= 8 ? ' rd' : ''}"/><circle cx="${(px - 2).toFixed(1)}" cy="${(py - 2).toFixed(1)}" r="1.6" class="w"/></g>`;
      top += `<path d="M${(ex - er * .9).toFixed(1)} ${(ey + ery * .95).toFixed(1)}Q${ex.toFixed(1)} ${(ey + ery * 1.5).toFixed(1)} ${(ex + er * .9).toFixed(1)} ${(ey + ery * .95).toFixed(1)}" class="ln t"/>`;
      if (ch(.7)) top += `<path d="M${(ex - er * 1.1).toFixed(1)} ${(ey - ery * .55).toFixed(1)}Q${ex.toFixed(1)} ${(ey - ery * r(1.1, 1.6)).toFixed(1)} ${(ex + er * 1.1).toFixed(1)} ${(ey - ery * .35).toFixed(1)}" class="ln b"/>`; }
    const glow = RK_COL[rank - 1] || '#ff5a7a';
    return `<svg class="c3-art" viewBox="0 0 400 430" role="img" aria-label="Wochen-Boss"><defs>
      <pattern id="${id}x" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 0v7" stroke="#000" stroke-width="1.6"/></pattern>
      <pattern id="${id}y" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><path d="M0 0v6" stroke="#000" stroke-width="1.3"/></pattern>
      <clipPath id="${id}h"><path d="${head}"/></clipPath><clipPath id="${id}m"><path d="${mo}"/></clipPath>
      <radialGradient id="${id}g"><stop offset="0" stop-color="${glow}" stop-opacity=".55"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs>
      <style>#${id} .ol{fill:none}#${id} .w{fill:#fff}#${id} .k{fill:#000}#${id} .rd{fill:#c3122c}#${id} .ol,#${id} .w{stroke:#000;stroke-width:4.6;stroke-linejoin:round}#${id} .k{stroke:none}
      #${id} .ln{fill:none;stroke:#000;stroke-width:4;stroke-linecap:round}#${id} .t{stroke-width:2.4}#${id} .b{stroke-width:6}#${id} .hx{fill:url(#${id}x);stroke:none}#${id} .hx2{fill:url(#${id}y);stroke:none}
      #${id} .sil path{fill:#fff;stroke:#fff;stroke-width:16;stroke-linejoin:round}#${id} .sil2 path{fill:#000;stroke:#000;stroke-width:9;stroke-linejoin:round}</style>
      <rect width="400" height="430" fill="#000"/><circle cx="200" cy="210" r="210" fill="url(#${id}g)"/>
      <g id="${id}" class="c3-body"><g class="sil">${sil}</g><g class="sil2">${sil}</g><g>${neck}</g><path d="${nw}" class="w"/><g>${neck}</g>${back}${front}${top}</g></svg>`;
  }
  const rkBadge = (r, cls = '') => `<span class="c3-badge ${cls}" style="--rc:${RK_COL[r - 1]}">${r}</span>`;
  /* 19.12.2026 (Test Admin): Clan-Packs aus den Boss-Belohnungen */
  let CPK = null;
  const cpkLoad = async () => { try { CPK = await API.get('/api/clan/cpack'); } catch { CPK = null; } };
  function cpkOpen() {
    if (G.opening || !CPK || CPK.n < 1) return;
    G.startOpen({ fetch: async () => { const r = await API.post('/api/clan/cpack'); CPK = r.cpack; return r; }, sumText: k => `Clan-Pack · ${k ? `${k} neue Karte${k > 1 ? 'n' : ''}` : 'keine neuen Karten'}`,
      again: { label: 'Nächstes Clan-Pack', fn: () => { if (CPK && CPK.n > 0) cpkOpen(); else G.toast('Keine Clan-Packs mehr'); } }, done: () => { if (C2 && C2.v === 3) c3draw(); } });
  }
  document.addEventListener('click', e => { if (e.target.closest('#c3Cpk')) { e.stopPropagation(); SFX.play('tap'); cpkOpen(); } });
  function c3draw() {
    if (CPK === null) { CPK = { n: 0 }; cpkLoad().then(() => { if (C2 && C2.v === 3) c3draw(); }); }
    const el = $('#c2box'); if (!el || !C2) return;
    const b = C2.boss, k = C2.rank, pct = Math.max(0, b.hp / b.maxhp * 100), wk = C2.week, my = G.S.col || {};
    const span = k.next ? Math.max(1, k.next - k.cur) : 1, prog = k.next ? Math.min(100, (k.pts - k.cur) / span * 100) : 100;
    const [chance, w] = k.card, wsum = w.reduce((a, x) => a + x, 0);
    const odds = w.map((x, i) => x ? `${TIER_N[i]} ${Math.round(x / wsum * 100)} %` : '').filter(Boolean).join(' · ');
    const cc = (G.clanCards || []), have = cc.filter(c => (my[c.id] || 0) > 0).length;
    el.innerHTML = `${C2.test ? '<p class="c3-testnote">🧪 Test: Probe-Boss mit eigenem Rang – nur du siehst ihn. Die Spieler kämpfen weiter gegen den normalen Boss.</p>' : ''}
      <div class="c3-rank" style="--rc:${RK_COL[k.r - 1]}">
        <div class="c3-rk-top">${rkBadge(k.r, 'big')}<div><small>Clan-Rang ${k.r} von 10</small><h3>${esc(k.name)}</h3><span>${fmtN(k.pts)} Punkte${k.next ? ` · ${esc(k.names[k.r])} ab ${fmtN(k.next)}` : ' · höchster Rang!'}</span></div></div>
        <div class="c3-bar"><i style="width:${prog.toFixed(1)}%"></i></div>
        <div class="c3-steps">${k.names.map((n, i) => `<span class="${i + 1 === k.r ? 'on' : i + 1 < k.r ? 'ok' : ''}" style="--rc:${RK_COL[i]}" title="${esc(n)} ab ${fmtN(k.steps[i])}">${i + 1}</span>`).join('')}</div>
        <p class="c3-warn ${k.today > 0 ? 'ok' : ''}">${k.today > 0 ? `✅ Heute schon ${fmtN(k.today)} Schaden – eure Punkte sind sicher` : '⚠️ Heute noch kein Boss-Schaden. Macht bis Mitternacht niemand Schaden, verliert der Clan 10 % seiner Punkte.'}${k.lost > 0 ? ` <b>Zuletzt verloren: −${fmtN(k.lost)}</b>` : ''}</p>
        <p class="c2-note">Punkte gibt es nur für besiegte Boss-Level (100 × Rang × Level). Je höher der Rang, desto mehr Leben hat der Boss (×${(k.hpx ** (k.r - 1)).toFixed(1)}) – und desto besser die Belohnung (×${(1.3 ** (k.r - 1)).toFixed(1)}). Wer mehr Schaden macht, bekommt mehr.</p>
      </div>
      <div class="c2-boss c3-boss">
        <div class="c2-bh"><span class="c2-lv">Level ${b.lvl}</span><h3>${esc(bossName(C2.seed))}</h3><small>Wochen-Boss · jede Woche ein anderer · noch ${tleft(C2.endsIn)}</small></div>
        <div class="c2-mon c3-mon">${bossArt(C2.seed, b.lvl, k.r)}</div>
        <div class="c2-hp"><i style="width:${pct}%"></i><span>${fmtN(b.hp)} / ${fmtN(b.maxhp)}</span></div>
        <button class="btn wide prime c2-atk" type="button" id="c2Atk"${C2.left > 0 ? '' : ' disabled'}>${C2.left > 0 ? `⚔️ Angreifen${C2.test ? '' : ` · noch ${C2.left}× heute`}` : 'Heute keine Angriffe mehr'}</button>
        ${C2.rewards.length > 1 ? `<button class="btn wide prime c2-rew" type="button" data-c2all>🏆 Alle ${C2.rewards.length} Belohnungen abholen</button>` : ''}
        ${C2.rewards.map(r => `<button class="btn wide c2-rew" type="button" data-c2claim="${r.lvl}">🏆 Level ${r.lvl} besiegt! ${r.packs} Packs · ${B.amount(r.coins)}${r.xp ? ` · ${fmtN(r.xp)} XP` : ''} · ${Math.round(r.chance * 100)} % Clan-Karte</button>`).join('')}
        ${C2.hits.length ? `<div class="sec-h"><h3>Schaden diese Woche</h3></div><div class="c2-list">${C2.hits.map((h, i) => `<div><span>${i + 1}. ${esc(h.name)}</span><b>${fmtN(h.dmg)}</b><small>${h.hits} Angriffe</small></div>`).join('')}</div>` : ''}
      </div>
      <div class="c3-week"><div class="sec-h"><h3>🎯 Wochenziel</h3><span>noch ${tleft(C2.endsIn)}</span></div>
        <p class="c3-goal ${wk.done ? 'ok' : ''}">${wk.done ? '✅ Geschafft: Boss diese Woche besiegt!' : `Besiegt den Boss mindestens einmal (${fmtN(wk.goal)} Schaden).`}</p>
        <p class="c2-note">Geschafft? Nach der Woche bekommt jedes Mitglied, das Schaden gemacht hat, die Belohnung des besten Rangs der Woche: Packs, Coins, XP und 1 sichere Clan-Karte – je mehr Schaden du gemacht hast, desto mehr (bis zu 3×).</p>
        ${wk.last ? `<button class="btn wide prime c2-rew" type="button" data-c2claim="week">🎁 Letzte Woche geschafft (Rang ${wk.last.rank} · ${esc(wk.last.name)}): ${wk.last.packs} Packs · ${B.amount(wk.last.coins)}${wk.last.xp ? ` · ${fmtN(wk.last.xp)} XP` : ''} + Clan-Karte</button>` : ''}
      </div>
      ${true ? `<div class="c3-cpk"><div class="sec-h"><h3>📦 Clan-Packs</h3><span>${CPK ? CPK.n : 0} bereit</span></div>
        <p class="c2-note">Gibt es für jeden besiegten Boss-Level und die Wochenbelohnung. Inhalt: 4 normale Karten + 1 sichere Clan-Karte – je höher euer Rang, desto seltener die Clan-Karte.</p>
        <button class="btn wide prime" type="button" id="c3Cpk"${CPK && CPK.n > 0 ? '' : ' disabled'}>${CPK && CPK.n > 0 ? `Clan-Pack öffnen · ${CPK.n} übrig` : 'Noch keine Clan-Packs'}</button></div>` : ''}
      <div class="c3-cards"><div class="sec-h"><h3>🛡️ Clan-Karten</h3><span>${have} / 16</span></div>
        <p class="c2-note">Nur über den Boss und die Clan-Aufgaben. Auf Rang ${k.r}: ${Math.round(chance * 100)} % Chance je besiegtem Level – ${odds}.${k.r < 10 ? ' Ultra Rare gibt es nur auf Rang 10.' : ''}</p>
        <div class="c3-grid">${cc.map(c => (my[c.id] || 0) > 0 ? `<button type="button" class="c3-cc" data-ccv="${c.id}">${G.draw(c, 'mini')}${my[c.id] > 1 ? `<i class="c3-n">×${my[c.id]}</i>` : ''}</button>`
          : `<div class="c3-miss t${c.rarity[1]}"><span>?</span><small>${TIER_N[+c.rarity[1] - 1]}</small></div>`).join('') || '<p class="empty-note">Kartenliste lädt …</p>'}</div>
      </div>
      <div class="c3-ladder"><div class="sec-h"><h3>⚔️ Clan-Ränge</h3></div>
        <div class="c2-list war">${C2.ladder.length ? C2.ladder.map((x, i) => { const r = C2.rank.steps.reduce((a, p, j) => x.pts >= p ? j + 1 : a, 1); return `<div class="${x.name === D.clan.name ? 'me' : ''}"><span>${i + 1}. ${rkBadge(r)} ${esc(x.name)}</span><b>${fmtN(x.pts)}</b></div>`; }).join('') : '<p class="empty-note">Noch kein Clan hat Rang-Punkte.</p>'}</div>
      </div>
      ${C2.test ? `<div class="c3-test"><div class="sec-h"><h3>🧪 Test-Werkzeuge</h3></div><div class="c3-tb">${[1, 3, 5, 7, 9, 10].map(r => `<button class="btn" type="button" data-c3t="r${r}">Rang ${r}</button>`).join('')}
        <button class="btn" type="button" data-c3t="reset">Boss neu</button><button class="btn" type="button" data-c3t="decay">Tag ohne Schaden</button><button class="btn" type="button" data-c3t="kill">Boss fast tot</button></div></div>` : ''}`;
  }
  /* Neue Clan-Karte zeigen */
  function ccShow(ids) {
    const list = ids.map(id => B.cardOf(id)).filter(Boolean); if (!list.length) return;
    const sh = B.sheet('ccNew'), c = list[0], t = +c.rarity[1];
    sh.body.innerHTML = `<div class="ccn t${t}"><p class="ccn-k">Neue Clan-Karte · ${TIER_N[t - 1]}</p><div class="ccn-card">${G.draw(c, 'big')}</div><h3>${esc(c.name || '')}</h3><button class="btn wide prime" type="button" data-close>Stark!</button></div>`;
    sh.hidden = false; SFX.play(t >= 3 ? 'god' : 'reveal3'); if (navigator.vibrate) navigator.vibrate(t >= 3 ? [60, 40, 120] : 60);
    const rc = sh.body.querySelector('.ccn-card').getBoundingClientRect(); FX.burst(rc.left + rc.width / 2, rc.top + rc.height / 2, { n: 40 + 40 * t, pal: 'gold', speed: 10 + 2 * t });
    if (window.G && G.S && G.S.col) ids.forEach(id => { G.S.col[id] = (G.S.col[id] || 0) + 1; });
  }
  B.ccShow = ccShow;
  function c2pick() {
    const sh = B.sheet('c2Pick'), used = new Set(C2.used);
    const list = Object.entries(G.S.col).map(([id, n]) => ({ id: +id, n, c: B.cardOf(+id) })).filter(x => x.n > 0 && x.c && !used.has(x.id) && x.id < 1000 && !isCCid(x.id)).sort((a, b) => est(b.id) - est(a.id) || a.id - b.id);
    sh.body.innerHTML = `<h3>Karte für den Angriff</h3><p class="cs-sub">Zahl = ungefährer Schaden. Jede Karte einmal pro Woche.</p>
      <div class="cs-pgrid">${list.map(x => `<button type="button" class="cs-pi" data-c2card="${x.id}"><span class="cs-v c2-v">${fmtN(est(x.id))}</span><span class="cs-n">×${x.n}</span>${G.draw(x.c, 'mini')}</button>`).join('') || '<p class="empty-note">Keine Karten mehr übrig für diese Woche.</p>'}</div>`;
    sh.hidden = false;
    sh.body.onclick = async e => {
      const b = e.target.closest('[data-c2card]'); if (!b) return;
      sh.hidden = true; await c2hit(+b.dataset.c2card);
    };
  }
  async function c2hit(card) {
    const btn = $('#c2Atk'); if (btn) btn.disabled = true;
    let r; try { r = await API.post('/api/clan/boss/hit', { card }); } catch (e) { G.toast(e.message); (C2.v === 3 ? c3draw : c2draw)(); return; }
    const mon = $('#c2box .c2-mon'), rc = mon && mon.getBoundingClientRect();
    if (mon) { mon.insertAdjacentHTML('beforeend', `<b class="c2-dmg${r.crit ? ' crit' : ''}">-${fmtN(r.dmg)}${r.crit ? ' VOLLTREFFER!' : ''}</b>`); mon.classList.add('hit'); }
    SFX.play(r.crit ? 'reveal3' : 'impact'); if (navigator.vibrate) navigator.vibrate(r.crit ? [40, 30, 80] : 40);
    if (rc) FX.burst(rc.left + rc.width / 2, rc.top + rc.height / 2, { n: r.crit ? 120 : 50, pal: 'gold', speed: 12 });
    await new Promise(res => setTimeout(res, 1100));
    C2 = r;
    if (r.killed) { SFX.play('god'); FX.rain && FX.rain('gold', 160); G.toast(`Level ${r.killedLvl} besiegt! Belohnung abholen`); }
    if (r.up) setTimeout(() => { SFX.play('god'); G.toast(`⬆️ Clan-Rang ${r.up}: ${r.rank.name}! Der Boss wird stärker – die Belohnungen auch`); }, r.killed ? 1600 : 0);
    (C2.v === 3 ? c3draw : c2draw)();
  }
  document.addEventListener('click', async e => {
    if (e.target.closest('#c2Atk')) { e.stopPropagation(); if (C2 && C2.left > 0) c2pick(); return; }
    const v = e.target.closest('[data-ccv]'); if (v) { e.stopPropagation(); G.openViewer(+v.dataset.ccv); return; }
    const t = e.target.closest('[data-c3t]');
    if (t && C2 && C2.test) { e.stopPropagation(); const k = t.dataset.c3t, body = k[0] === 'r' ? { pts: C2.rank.steps[+k.slice(1) - 1] } : k === 'reset' ? { reset: 1 } : k === 'decay' ? { decay: 1 } : null;
      try { if (k === 'kill') { G.toast('Nächster Angriff besiegt den Boss'); C2.boss.hp = 1; await API.post('/api/clan/boss/test', { nearly: 1 }); } else { C2 = await API.post('/api/clan/boss/test', body); if (k === 'decay') G.toast(C2.rank.lost ? `−${fmtN(C2.rank.lost)} Punkte (10 %)` : 'Keine Punkte zum Verlieren'); }
        c3draw(); } catch (er) { G.toast(er.message); } return; }
    const ca = e.target.closest('[data-c2all]');
    if (ca) { e.stopPropagation(); ca.disabled = true; const sum = { packs: 0, coins: 0, xp: 0, cards: [] }; let r = null; // 20.12.2026: alles mit einem Tipp
      for (const rw of [...C2.rewards]) { try { r = await API.post('/api/clan/boss/claim', { k: String(rw.lvl) }); sum.packs += r.packs + (r.g2packs || 0); sum.coins += r.coins; sum.xp += r.xp || 0; sum.cards.push(...(r.cards || [])); } catch (er) { G.toast(er.message); break; } }
      if (r) { C2 = r; if (r.me) G.setMe(r.me); if (r.money) B.setCoins(r.money); SFX.play('god'); G.toast(`+${sum.packs} Packs · +${fmtN(sum.coins)} Coins${sum.xp ? ` · +${fmtN(sum.xp)} XP` : ''}${sum.cards.length ? ` · ${sum.cards.length} Clan-Karte${sum.cards.length > 1 ? 'n' : ''}!` : ''}`); cpkLoad(); if (sum.cards.length) ccShow(sum.cards); (C2.v === 3 ? c3draw : c2draw)(); }
      return; }
    const c = e.target.closest('[data-c2claim]');
    if (c) { e.stopPropagation(); c.disabled = true; try { const r = await API.post('/api/clan/boss/claim', { k: c.dataset.c2claim }); C2 = r; if (r.me) G.setMe(r.me); if (r.money) B.setCoins(r.money); SFX.play('god'); G.toast(`+${r.packs} Packs · +${fmtN(r.coins)} Coins${r.xp ? ` · +${fmtN(r.xp)} XP` : ""}${r.g2packs ? ` · ${r.g2packs} Gen-2-Packs` : ''}${r.cpacks ? ` · ${r.cpacks} Clan-Packs` : ''}${r.cards && r.cards.length ? ' · Clan-Karte!' : ''}`); if (r.cpacks) cpkLoad(); if (r.cards && r.cards.length) ccShow(r.cards); (C2.v === 3 ? c3draw : c2draw)(); } catch (er) { G.toast(er.message); c.disabled = false; } }
  }, true);

  async function refresh() {
    try { D = await API.get('/api/clan'); } catch (e) { D = { error: e.message }; }
    G.S.clan = D && D.clan ? { id: D.clan.id, name: D.clan.name } : null;
    if (D.coins) B.setCoins(D.coins);
    const body = $('#socBody'); if (body && !$('#v-social').hidden && body.dataset.clan === '1') render(body);
  }
  B.clan = body => { body.dataset.clan = '1'; if (!D) { body.innerHTML = '<p class="loading">Lädt …</p>'; refresh(); return; } render(body); refresh(); };
  B.gotoClan = () => { document.querySelector('.tabs button[data-v="social"]').click(); setTimeout(() => { const b = document.querySelector('#segBar [data-s="clan"]'); b && b.click(); }, 50); };
  // andere Segmente: Markierung entfernen
  $('#segBar').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b && b.dataset.s !== 'clan') $('#socBody').dataset.clan = ''; });

  function render(body) {
    if (D.error) { body.innerHTML = `<p class="empty-note">${esc(D.error)}</p>`; return; }
    body.innerHTML = D.clan ? inClan() : noClan();
    if (D.clan) { const bp = body.querySelector('[data-cp="boss"]'); if (bp) bp.innerHTML = '<div id="c2box" class="c2"><p class="loading">Boss lädt …</p></div>'; c2load(); } // Boss jetzt im eigenen Reiter
    mountTro(body);
    body.onclick = onClick; body.onsubmit = onSubmit;
    if (D.clan) loadClanTasks(); else loadList();
  }
  function noClan() {
    const inv = D.invites.length ? `<div class="sec-h"><h3>Einladungen</h3><span>${D.invites.length}</span></div>` + D.invites.map(i => `<div class="li cl-li">${B.crest(i.name, 'sm')}<button class="li-n" type="button" data-show="${i.cid}">${esc(i.name)}<small>${i.members}/20 Mitglieder</small></button>
      <button class="btn small prime" type="button" data-inv="${i.cid}:accept">Beitreten</button><button class="btn small" type="button" data-inv="${i.cid}:decline">Ablehnen</button></div>`).join('') : '';
    const req = D.requests.length ? `<p class="hint-s">Beitrittsanfrage gesendet an: ${D.requests.map(r => `<b>${esc(r.name)}</b> <button class="linkish" type="button" data-reqc="${r.cid}">zurückziehen</button>`).join(', ')}</p>` : '';
    return `<div class="cl-hero"><div class="cl-hero-ic">${B.crest('Clan', 'lg')}</div><h3>Werde Teil eines Clans</h3>
      <p>Sammelt gemeinsam Karten: 12 Clan-Packs am Tag, bis zu 2 Spenden pro Mitglied und Tag, Clan-Aufgaben mit Freakcoins für alle und eine eigene Rangliste.</p>
      <button class="cta" type="button" id="clCreate">Clan gründen · ${B.amount(CLAN_PRICE)}</button></div>
      ${inv}${req}
      <div class="sec-h"><h3>Clans finden</h3></div>
      <form class="find" id="clFind"><input class="inp" id="clQ" maxlength="20" autocomplete="off" spellcheck="false" placeholder="Clan-Name" aria-label="Clan suchen"><button class="btn" type="submit">Suchen</button></form>
      <div id="clList"><p class="loading">Lädt …</p></div>`;
  }
  async function loadList(q = '') {
    const el = $('#clList'); if (!el) return;
    let r; try { r = await API.get('/api/clans' + (q ? '?q=' + encodeURIComponent(q) : '')); } catch (e) { el.innerHTML = `<p class="empty-note">${esc(e.message)}</p>`; return; }
    const reqd = new Set((D.requests || []).map(x => x.cid));
    el.innerHTML = r.clans.length ? r.clans.map(c => `<div class="li cl-li">${B.crest(c.name, 'sm')}<button class="li-n" type="button" data-show="${c.id}">${esc(c.name)}<small>${c.members}/${r.max} · Rating ${fmtN(c.rating)} · ${c.open ? 'offen' : 'nur Einladung'}</small></button>
      ${c.members >= r.max ? '<span class="muted">voll</span>' : reqd.has(c.id) ? '<span class="muted">angefragt</span>' : `<button class="btn small ${c.open ? 'prime' : ''}" type="button" data-join="${c.id}">${c.open ? 'Beitreten' : 'Anfragen'}</button>`}</div>`).join('')
      : `<p class="empty-note">${q ? 'Kein Clan mit diesem Namen.' : 'Noch gibt es keine Clans – gründe den ersten!'}</p>`;
  }
  /* 20.12.2026 23:40: Clan in Reiter aufgeteilt (vorher alles auf einer Seite) */
  const CTABS = [['home', 'Übersicht'], ['boss', 'Boss'], ['tasks', 'Aufgaben'], ['mem', 'Mitglieder']];
  let CTAB = (() => { try { const v = localStorage.getItem('tcg.ctab'); return CTABS.some(x => x[0] === v) ? v : 'home'; } catch { return 'home'; } })();
  function inClan() {
    const c = D.clan, lead = D.role === 'leader', me = G.S.name, mine = c.members.find(m => m.name === me) || { donatedToday: 0 };
    const pk = c.packs, dots = [...Array(pk.total)].map((_, i) => `<i class="${i < pk.used ? 'used' : i < pk.slots ? 'ready' : ''}"></i>`).join('');
    return `<div class="cl-card">
        <div class="cl-head">${B.crest(c.name, 'lg')}<div><h2>${esc(c.name)}${lead ? ' <button class="cl-ren" type="button" id="clRename" aria-label="Clan umbenennen">✎</button>' : ''}</h2><p>${esc(c.descr || 'Keine Beschreibung')}</p>
          <span class="pill">${c.open ? 'Offen für alle' : 'Nur mit Einladung'}</span> <span class="pill">${c.members.length}/${c.max} Mitglieder</span></div></div>
        <div class="ph-stats cl-stats"><div><b>${fmtN(c.rating)}</b><span>Rating</span></div><div><b>${fmtN(c.cards)}</b><span>Karten</span></div><div><b>${c.dex}</b><span>verschieden</span></div></div>
      </div>
      <div class="seg cl-seg" id="clSeg">${CTABS.map(([k, n]) => `<button type="button" data-ctab="${k}" aria-selected="${k === CTAB}">${n}</button>`).join('')}</div>
      <div class="cl-pane" data-cp="home"${CTAB === 'home' ? '' : ' hidden'}>
      <div class="cl-packs">
        <div class="cl-pk-art">${G.packHTML('cl-mini')}</div>
        <div class="cl-pk-t"><h3>Clan-Packs</h3><p><b>${pk.avail}</b> bereit · heute ${pk.used}/${pk.total} geöffnet</p>
          <p class="muted" id="clNext">${pk.nextIn ? 'Nächstes in ' + left(pk.nextIn - (Date.now() - D._t)) : 'Morgen ab 00:00 wieder'}</p><div class="cl-dots">${dots}</div></div>
        <button class="cta" type="button" id="clPack" ${pk.avail ? '' : 'disabled'}>Öffnen</button>
      </div>
      <p class="hint-s">Clan-Packs teilen sich alle Mitglieder: alle 2 Stunden kommt eins dazu. Die Karten landen im Clan-Inventar, nicht bei dir.</p>
      <div class="cl-row2">
        <button class="cl-tile" type="button" id="clDonate"><span class="cl-tile-ic">🎁</span><b>Karte spenden</b><small>heute ${mine.donatedToday}/${D.donatePerDay}</small></button>
        <button class="cl-tile" type="button" id="clInv"><span class="cl-tile-ic">🗃</span><b>Clan-Inventar</b><small>${fmtN(c.cards)} Karten · ${c.dex}/${G.cards.length}</small></button>
      </div>
      <div class="sec-h"><h3>Clan-Trophäen</h3></div>
      <div class="tro-row ct-row">${c.trophies.map(t => B.clanTrophy(t, 'sm')).join('')}</div>
      <div class="cl-season"><span>🏆</span><div><b>Saison</b><small>${esc(c.season.text)} – je nach Platz in der Clan-Rangliste gibt es dann Freakcoins.</small></div></div>
      </div>
      <div class="cl-pane" data-cp="boss"${CTAB === 'boss' ? '' : ' hidden'}></div>
      <div class="cl-pane" data-cp="tasks"${CTAB === 'tasks' ? '' : ' hidden'}>
      <div class="sec-h"><h3>Clan-Aufgaben</h3><button class="linkish" type="button" id="clTasks">alle Aufgaben ›</button></div>
      <div id="clTaskBox"><p class="loading">Lädt …</p></div>
      </div>
      <div class="cl-pane" data-cp="mem"${CTAB === 'mem' ? '' : ' hidden'}>
      <div class="sec-h"><h3>Mitglieder</h3><span>${c.members.length}/${c.max}</span></div>
      ${lead && D.joinRequests && D.joinRequests.length ? `<div class="cl-reqs"><h4>Beitrittsanfragen</h4>${D.joinRequests.map(r => `<div class="li">${avatar(r.name)}<button class="li-n" type="button" data-u="${esc(r.name)}">${esc(r.name)}</button>
        <button class="btn small prime" type="button" data-req="${esc(r.name)}:accept">Aufnehmen</button><button class="btn small" type="button" data-req="${esc(r.name)}:decline">Ablehnen</button></div>`).join('')}</div>` : ''}
      ${c.members.map(m => `<div class="li cl-mem">${avatar(m.name)}<button class="li-n" type="button" data-u="${esc(m.name)}">${esc(m.name)}${m.role === 'leader' ? ' <span class="crown" title="Leiter">👑</span>' : ''}<small>${m.coins === null ? '∞' : fmtN(m.coins)} Freakcoins · heute ${m.donatedToday} gespendet</small></button>
        ${lead && m.name !== me ? `<button class="btn small danger" type="button" data-kick="${esc(m.name)}">Entfernen</button>` : ''}</div>`).join('')}
      ${lead ? `<form class="find" id="clInvite"><input class="inp" id="clInvIn" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Spieler einladen" aria-label="Spieler einladen"><button class="btn prime" type="submit">Einladen</button></form>
        ${D.invited && D.invited.length ? `<p class="hint-s">Eingeladen: ${D.invited.map(i => esc(i.name)).join(', ')}</p>` : ''}` : ''}
      <div class="sec-h"><h3>Aktivität</h3></div>
      <div class="cl-log">${c.log.length ? c.log.map(logRow).join('') : '<p class="empty-note">Noch nichts passiert.</p>'}</div>
      <div class="cl-foot">${lead ? '<button class="btn" type="button" id="clEdit">Clan bearbeiten</button>' : ''}<button class="btn danger" type="button" id="clLeave">Clan verlassen</button></div>
      </div>`;
  }
  function logRow(l) {
    const n = l.name ? `<b>${esc(l.name)}</b>` : 'Jemand';
    const txt = l.kind === 'donate' ? `${n} hat <button class="linkish" type="button" data-card="${l.data.card}">${esc(G.cname(B.cardOf(l.data.card)))}</button> gespendet`
      : l.kind === 'pack' ? `${n} hat ein Clan-Pack geöffnet${l.data.god ? ' – <b class="gdt">GOD PACK</b>' : ''}${(() => { const best = (l.data.ids || []).map(B.cardOf).sort((a, b) => rank(b.rarity) - rank(a.rarity))[0]; return best ? ` · bestes: <button class="linkish" type="button" data-card="${best.id}">${esc(G.cname(best))}</button> ${B.sym(best.rarity)}` : ''; })()}`
      : l.kind === 'join' ? `${n} ist beigetreten` : l.kind === 'leave' ? `${n} hat den Clan verlassen` : l.kind === 'kick' ? `${n} wurde entfernt` : l.kind === 'leader' ? `${n} ist jetzt Leiter` : l.kind === 'create' ? `${n} hat den Clan gegründet` : n;
    return `<div class="cl-lg"><span>${txt}</span><small>${ago(l.t)}</small></div>`;
  }
  const RK = ['p1', 'p2', 'p3', 'p4', 's1', 'x1', 's2', 's3', 'x2', 's4', 's5', 'x3'], rank = r => RK.indexOf(r);

  async function loadClanTasks() {
    const box = $('#clTaskBox'); if (!box) return;
    let t; try { t = await API.get('/api/tasks'); } catch { return; }
    if (!t.clan) { box.innerHTML = ''; return; }
    box.innerHTML = t.clan.list.map(x => { const pct = Math.min(100, x.have / x.goal * 100);
      return `<div class="tk ${x.claimed ? 'claimed' : x.done ? 'ready' : ''}"><span class="tk-ic">🛡</span><span class="tk-m"><b>${esc(x.n)}</b><span class="tk-bar"><i style="width:${pct}%"></i></span><small>${fmtN(x.have)} / ${fmtN(x.goal)}</small></span>
        <span class="tk-r">${B.amount(x.r)}${x.claimed ? '<span class="tk-done">✓</span>' : x.late ? '<span class="muted">zu spät</span>' : x.done ? `<button class="btn small prime" type="button" data-claim="c:${x.k}">Abholen</button>` : ''}</span></div>`; }).join('');
  }

  async function onClick(e) {
    const t = e.target.closest('button'); if (!t) return;
    const ds = t.dataset;
    if (ds.ctab) { CTAB = ds.ctab; try { localStorage.setItem('tcg.ctab', CTAB); } catch { /* egal */ } SFX.play('tap');
      t.parentNode.querySelectorAll('[data-ctab]').forEach(b => b.setAttribute('aria-selected', b === t)); document.querySelectorAll('.cl-pane').forEach(p => { p.hidden = p.dataset.cp !== CTAB; }); return; }
    if (t.id === 'clCreate') return createSheet();
    if (t.id === 'clPack') return openPack(t);
    if (t.id === 'clDonate') return donateSheet();
    if (t.id === 'clInv') return invSheet(D.clan.id, D.clan.name);
    if (t.id === 'clTasks') return B.openTasks && B.openTasks('clan');
    if (t.id === 'clEdit') return createSheet(true);
    if (t.id === 'clRename') { createSheet(true, true); return; } // 15.12.2026: Clan umbenennen (Leiter)
    if (t.id === 'clLeave') {
      const lead = D.role === 'leader', alone = D.clan.members.length === 1;
      if (!confirm(alone ? 'Du bist das letzte Mitglied – der Clan wird dabei aufgelöst und das Inventar gelöscht. Wirklich verlassen?' : lead ? 'Clan verlassen? Das älteste Mitglied wird neuer Leiter.' : 'Clan wirklich verlassen? Deine Spenden bleiben im Clan.')) return;
      if (await B.act(t, () => API.post('/api/clan/leave'))) { G.toast(alone ? 'Clan aufgelöst' : 'Du hast den Clan verlassen'); refresh(); }
      return;
    }
    if (ds.claim) { const r = await B.act(t, () => API.post('/api/tasks/claim', { k: ds.claim })); if (r) { B.setCoins(r.coins); if (r.cards && r.cards.length && B.ccShow) B.ccShow(r.cards); SFX.play('reveal2'); burst(t); loadClanTasks(); B.poll(); } return; }
    if (ds.show) return B.showClan(+ds.show);
    if (ds.card) return G.openViewer(+ds.card);
    if (ds.u) return G.showUser(ds.u);
    if (ds.ct) { const tr = D.clan.trophies.find(x => x.k === ds.ct); if (tr) openClanTrophy(tr); return; }
    if (ds.join) { const r = await B.act(t, () => API.post('/api/clan/join', { id: +ds.join })); if (r) { G.toast(r.joined ? 'Willkommen im Clan!' : 'Anfrage gesendet'); if (r.joined) SFX.play('reveal2'); refresh(); } return; }
    if (ds.reqc) { if (await B.act(t, () => API.post('/api/clan/request/cancel', { id: +ds.reqc }))) refresh(); return; }
    if (ds.inv) { const [cid, act] = ds.inv.split(':'); const r = await B.act(t, () => API.post(`/api/clan/invite/${cid}/${act}`)); if (r) { G.toast(act === 'accept' ? 'Willkommen im Clan!' : 'Einladung abgelehnt'); refresh(); B.poll(); } return; }
    if (ds.req) { const [n, act] = ds.req.split(':'); if (await B.act(t, () => API.post(`/api/clan/request/${encodeURIComponent(n)}/${act}`))) { G.toast(act === 'accept' ? `${n} ist jetzt im Clan` : 'Anfrage abgelehnt'); refresh(); B.poll(); } return; }
    if (ds.kick) { if (!confirm(`${ds.kick} aus dem Clan entfernen?`)) return; if (await B.act(t, () => API.post('/api/clan/kick', { name: ds.kick }))) { G.toast(`${ds.kick} wurde entfernt`); refresh(); } return; }
  }
  async function onSubmit(e) {
    e.preventDefault();
    if (e.target.id === 'clFind') loadList($('#clQ').value.trim());
    if (e.target.id === 'clInvite') {
      const n = $('#clInvIn').value.trim(); if (!n) return;
      if (await B.act(e.target.querySelector('button'), () => API.post('/api/clan/invite', { name: n }))) { G.toast(`${n} ist eingeladen`); refresh(); }
    }
  }

  /* Clan-Pack: gleiche Animation wie normale Packs, Karten gehen ins Clan-Inventar */
  function openPack() {
    G.startOpen({ fetch: () => API.post('/api/clan/pack'), noCol: true,
      sumText: n => `Clan-Pack · ${n ? `${n} neue Karte${n > 1 ? 'n' : ''} für das Clan-Inventar` : 'alles schon im Clan-Inventar'}`,
      done: () => { refresh(); B.loadTasks && B.loadTasks(); B.poll(); } });
  }

  /* Gründen / Bearbeiten */
  function createSheet(edit, ren) {
    const sh = B.sheet('clCreateSheet', '');
    const c = edit ? D.clan : { name: '', descr: '', open: true };
    sh.body.innerHTML = `<h3>${ren ? 'Clan umbenennen' : edit ? 'Clan bearbeiten' : 'Clan gründen'}</h3>
      <div class="cl-prev" id="ccPrev">${B.crest(c.name || 'Clan', 'lg')}</div>
      <label class="fldl" for="ccName">Clan-Name</label><input class="inp" id="ccName" maxlength="20" value="${esc(c.name)}" placeholder="3–20 Zeichen" autocomplete="off">
      <label class="fldl" for="ccDesc">Beschreibung</label><textarea class="inp" id="ccDesc" maxlength="200" rows="3" placeholder="Worum geht es in eurem Clan?">${esc(c.descr || '')}</textarea>
      <label class="fldl">Beitritt</label>
      <div class="seg sm" id="ccOpen"><button type="button" data-o="1" aria-selected="${!!c.open}">Offen für alle</button><button type="button" data-o="0" aria-selected="${!c.open}">Nur mit Einladung</button></div>
      ${edit ? '' : `<p class="hint-s">Gründen kostet ${B.amount(CLAN_PRICE)}. Bis zu 20 Spieler können beitreten.</p>`}
      <p class="err" id="ccErr"></p>
      <button class="btn wide prime" type="button" id="ccGo">${edit ? 'Speichern' : `Für ${fmtN(CLAN_PRICE)} gründen`}</button>`;
    sh.hidden = false; if (ren) setTimeout(() => { const i = $('#ccName'); i.focus(); i.select(); }, 60);
    let open = !!c.open;
    $('#ccName').oninput = e => { $('#ccPrev').innerHTML = B.crest(e.target.value.trim() || 'Clan', 'lg'); };
    $('#ccOpen').onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; open = b.dataset.o === '1'; $('#ccOpen').querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b)); };
    $('#ccGo').onclick = async () => {
      const name = $('#ccName').value.trim().replace(/\s+/g, ' ');
      if ([...name].length < 3) { $('#ccErr').textContent = 'Der Name braucht mindestens 3 Zeichen'; return; }
      if (!edit && !B.canPay(CLAN_PRICE)) { $('#ccErr').textContent = `Du brauchst ${fmtN(CLAN_PRICE)} Freakcoins`; return; }
      const r = await B.act($('#ccGo'), () => API.post(edit ? '/api/clan/edit' : '/api/clan/create', { name, descr: $('#ccDesc').value, open }));
      if (r) { sh.hidden = true; if (r.coins) B.setCoins(r.coins); G.toast(edit ? (name !== c.name ? `Clan heißt jetzt „${name}“` : 'Gespeichert') : `Clan „${name}“ gegründet!`); if (!edit) { SFX.play('reveal3'); try { FX.rain('gold', 80); } catch { /* egal */ } } refresh(); }
    };
  }

  /* Spenden */
  function donateSheet() {
    const sh = B.sheet('clDonSheet');
    const mine = D.clan.members.find(m => m.name === G.S.name) || { donatedToday: 0 }, rest = D.donatePerDay - mine.donatedToday;
    const own = G.allCards.filter(c => G.S.col[c.id] > 0).sort((a, b) => (G.S.col[b.id] > 1) - (G.S.col[a.id] > 1) || b.id - a.id);
    sh.body.innerHTML = `<h3>Karte spenden</h3><p class="hint-s">${rest > 0 ? `Heute noch <b>${rest}</b> Spende${rest > 1 ? 'n' : ''}. Die Karte geht dauerhaft ins Clan-Inventar und zählt für das Clan-Rating.` : 'Du hast heute schon 2 Karten gespendet – morgen wieder.'}</p>
      ${rest > 0 ? `<div class="alb-grid pk-grid">${own.map(c => `<button class="slotc" type="button" data-don="${c.id}" aria-label="${esc(G.cname(c))} spenden">${G.draw(c, 'mini')}<span class="cnt">×${G.S.col[c.id]}</span></button>`).join('') || '<p class="empty-note">Du hast noch keine Karten.</p>'}</div>` : ''}`;
    sh.hidden = false;
    sh.body.onclick = async e => {
      const b = e.target.closest('[data-don]'); if (!b) return;
      const id = +b.dataset.don, c = B.cardOf(id);
      if (!confirm(`${G.cname(c)} (${B.sym(c.rarity)}) an den Clan spenden?${G.S.col[id] <= 1 ? '\nDas ist deine einzige Karte davon.' : ''}`)) return;
      const r = await B.act(b, () => API.post('/api/clan/donate', { card: id }));
      if (r) { G.S.col = r.col; sh.hidden = true; G.toast('Danke für die Spende!'); SFX.play('reveal2'); burst($('#clDonate') || b); refresh(); B.loadTasks && B.loadTasks(); }
    };
  }

  /* Inventar */
  async function invSheet(cid, name) {
    const sh = B.sheet('clInvSheet');
    sh.body.innerHTML = '<p class="loading">Lädt …</p>'; sh.hidden = false;
    let r; try { r = await API.get(`/api/clans/${cid}/col`); } catch (e) { sh.body.innerHTML = `<p class="empty-note">${esc(e.message)}</p>`; return; }
    const col = r.col, got = G.cards.filter(c => G.cnt(c, col) > 0), total = Object.values(col).reduce((a, n) => a + n, 0);
    let f = 'own';
    const draw = () => {
      const list = G.cards.filter(c => f === 'all' || (f === 'own' ? G.cnt(c, col) > 0 : !(G.cnt(c, col) > 0)));
      sh.body.querySelector('#ciGrid').innerHTML = list.map(c => G.cnt(c, col) > 0
        ? `<button class="slotc" type="button" data-card="${G.face(c, col).id}">${G.draw(G.face(c, col), 'mini')}${G.cnt(c, col) > 1 ? `<span class="cnt">×${G.cnt(c, col)}</span>` : ''}</button>`
        : `<div class="slotc"><div class="miss"><span class="q">?</span><span class="mn">${T.pad(c.id)}</span><span class="mr">${B.sym(c.rarity)}</span></div></div>`).join('') || '<p class="empty-note">Noch leer.</p>';
    };
    sh.body.innerHTML = `<div class="rk-head"><h2>Clan-Inventar</h2></div><p class="hint-s">${esc(name)} · ${fmtN(total)} Karten · ${got.length} von ${G.cards.length} verschieden</p>
      <div class="chips"><button class="chip" type="button" data-cf="own" aria-pressed="true">Im Clan</button><button class="chip" type="button" data-cf="miss" aria-pressed="false">Fehlt</button><button class="chip" type="button" data-cf="all" aria-pressed="false">Alle</button></div>
      <div class="alb-grid" id="ciGrid"></div>`;
    draw();
    sh.body.onclick = e => {
      const c = e.target.closest('[data-cf]'); if (c) { f = c.dataset.cf; sh.body.querySelectorAll('[data-cf]').forEach(x => x.setAttribute('aria-pressed', x === c)); draw(); return; }
      const v = e.target.closest('[data-card]'); if (v) G.openViewer(+v.dataset.card);
    };
  }

  /* Fremden Clan ansehen (aus Rangliste / Suche) */
  B.showClan = async id => {
    const sh = B.sheet('clShowSheet');
    sh.body.innerHTML = '<p class="loading">Lädt …</p>'; sh.hidden = false;
    let r; try { r = await API.get('/api/clans/' + id); } catch (e) { sh.body.innerHTML = `<p class="empty-note">${esc(e.message)}</p>`; return; }
    const c = r.clan;
    const btn = r.member ? '<p class="hint-s">Das ist dein Clan.</p>' : r.inClan ? '<p class="hint-s">Du bist schon in einem anderen Clan.</p>'
      : r.req === 'request' ? '<p class="hint-s">Anfrage gesendet.</p>' : c.members.length >= c.max ? '<p class="hint-s">Der Clan ist voll.</p>'
      : `<button class="btn wide prime" type="button" data-join2="${c.id}">${c.open || r.req === 'invite' ? 'Beitreten' : 'Beitritt anfragen'}</button>`;
    sh.body.innerHTML = `<div class="cl-head">${B.crest(c.name, 'lg')}<div><h2>${esc(c.name)}</h2><p>${esc(c.descr || 'Keine Beschreibung')}</p>
      <span class="pill">${c.open ? 'Offen für alle' : 'Nur mit Einladung'}</span> <span class="pill">${c.members.length}/${c.max}</span></div></div>
      <div class="ph-stats cl-stats"><div><b>${fmtN(c.rating)}</b><span>Rating</span></div><div><b>${fmtN(c.cards)}</b><span>Karten</span></div><div><b>${c.dex}</b><span>verschieden</span></div></div>
      ${btn}
      <div class="sec-h"><h3>Clan-Trophäen</h3></div><div class="tro-row ct-row">${c.trophies.map(t => B.clanTrophy(t, 'sm')).join('')}</div>
      <div class="sec-h"><h3>Mitglieder</h3><span>${c.members.length}</span></div>
      ${c.members.map(m => `<div class="li">${avatar(m.name)}<button class="li-n" type="button" data-u="${esc(m.name)}">${esc(m.name)}${m.role === 'leader' ? ' <span class="crown">👑</span>' : ''}</button></div>`).join('')}
      <button class="btn wide" type="button" data-inv2="${c.id}">Clan-Inventar ansehen</button>`;
    mountTro(sh.body);
    sh.body.onclick = async e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.u) { sh.hidden = true; G.showUser(t.dataset.u); return; }
      if (t.dataset.ct) { const tr = c.trophies.find(x => x.k === t.dataset.ct); if (tr) openClanTrophy(tr); return; }
      if (t.dataset.inv2) { invSheet(c.id, c.name); return; }
      if (t.dataset.join2) { const x = await B.act(t, () => API.post('/api/clan/join', { id: c.id })); if (x) { G.toast(x.joined ? 'Willkommen im Clan!' : 'Anfrage gesendet'); sh.hidden = true; refresh(); } }
    };
  };

  /* Uhr für das nächste Clan-Pack */
  setInterval(() => {
    const el = $('#clNext'); if (!el || !D || !D.clan || !D.clan.packs.nextIn) return;
    const ms = D.clan.packs.nextIn - (Date.now() - D._t);
    if (ms <= 0) { if (++tick % 5 === 1) refresh(); return; }
    el.textContent = 'Nächstes in ' + left(ms);
  }, 1000);
  // Zeitstempel der Antwort merken
  const og = API.get;
  API.get = async p => { const r = await og(p); if (p === '/api/clan') r._t = Date.now(); return r; };
})();
