/* Gen 1 – Spiel-Logik: Speicherstand, Pack-Timer, Ziehchancen, Pack Opening, Album */
{
const $ = s => document.querySelector(s);
const T = window.TCG;
/* Pack-Timer, Zieh-Chancen und Sammlung liegen jetzt auf dem Server (server/src/index.js). Hier nur Anzeige. */
const TIER = { p1: 0, p2: 0, p3: 1, p4: 1, s1: 2, s2: 2, s3: 2, x1: 2, s4: 3, x2: 3, s5: 4, x3: 4, x4: 4, x5: 4, k1: 4, k2: 4, u1: 5, u2: 5 };
const GLOW = { p3: '#69bcff', p4: '#c6ccff', s1: '#ffd66b', s2: '#ffd66b', s3: '#ffd66b', s4: '#ffcf5a', s5: '#ffc93d', x1: 'rb', x2: 'rb', x3: 'rb', x4: 'rb', x5: 'rb', k1: 'rb', k2: 'rb', u1: 'rb', u2: 'rb' };

/* ---------- Spielstand vom Server ---------- */
const ls = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* egal */ } }
};
['tcg.g1.save', 'tcg.g1.v2'].forEach(k => { try { localStorage.removeItem(k); } catch { /* alte lokale Spielstände verwerfen */ } });
const SETK = 'tcg.g1.settings';
const SET = { sfx: true, demo: null, ...(ls.get(SETK) || {}) }; // Geräte-Einstellungen
SFX.on = SET.sfx; // sofort, damit bei Ton aus nie Audio startet (Musik anderer Apps läuft weiter)
const saveSet = () => ls.set(SETK, SET);
let S = null; // { name, admin, test, packs:{n,t}, bonus, opened, god, showcase, period, max, col }
let PERIOD = 6 * 3600 * 1000, MAXP = 4;
function setMe(me, col) {
  S = { ...(S || {}), ...me, col: col || (S && S.col) || {} };
  PERIOD = me.period || PERIOD; MAXP = me.max || MAXP;
  window.G && G.onMe && G.onMe();
}
let cards = [], byRar = {}, byId = new Map(), allCards = [], PROMOS = [], CLAN = [], HIDDEN = [];
/* Sonderkarten (eigene Nummer im Spielstand, zählen im Album als Grundkarte) – derzeit keine */
const SPECIAL = {}, SP_OF = {};
const spOwned = (c, col = S.col) => SP_OF[c.id] && col[SP_OF[c.id]] > 0;
const cnt = (c, col = S.col) => (col[c.id] || 0) + (SP_OF[c.id] ? (col[SP_OF[c.id]] || 0) : 0);
const face = (c, col = S.col) => spOwned(c, col) ? byId.get(SP_OF[c.id]) : c;
let PACK = { name: 'GEN 1', subtitle: 'Booster · 5 Karten', cover: null, back: null };
const demoOn = () => SET.demo === null ? !cards.some(T.hasOwn) : SET.demo;

/* Timer nur zur Anzeige – der Server rechnet beim Öffnen selbst nach */
function tick() {
  const p = S.packs, now = Date.now();
  if (p.n >= MAXP) { p.t = now; return; }
  const gained = Math.floor((now - p.t) / PERIOD);
  if (gained > 0) { p.n = Math.min(MAXP, p.n + gained); p.t = p.n >= MAXP ? now : p.t + gained * PERIOD; }
}
const avail = () => S.test ? Infinity : (tick(), S.packs.n + S.bonus);

/* ---------- Hilfen ---------- */
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2400); };
const wait = ms => new Promise(r => setTimeout(r, ms));
/* Kleine Karten (mini) nutzen Vorschaubilder (img.t, ca. 640 px) statt der großen Artworks – spart viel Speicher auf dem iPhone.
   Version 1.21: erst nur für den Admin (THUMBS), nach Freigabe für alle. */
const THUMBS = () => !!S; // 1.21 seit 10.12.2026 für alle freigegeben
const draw = (c, cls = '') => {
  const v = T.demoView(c, demoOn());
  let img = v.img;
  if (THUMBS() && c.img && c.img.t && img === c.img && /\bmini\b/.test(cls)) img = { ...c.img, ...c.img.t };
  if (window.IMG_HOOK && v.img === c.img) img = window.IMG_HOOK(c, img, cls); // ab 1.23 (Test): kleinere Bilder + Vorschau-Platzhalter
  return T.render(c, { img, fx: v.fx, cls });
};
const rarName = c => `${T.DNAME[T.design(c)]} · ${(c.fe ? (G.byId.get(c.base) || {}).lim : c.lim) > 1 && /^u/.test(c.fe ? c.baseRar : c.rarity) ? `1 von ${c.fe ? G.byId.get(c.base).lim : c.lim}` : T.RAR[c.rarity].label}`; // 20.12.2026: z. B. Playboi Carti 1 von 2
const cname = c => c.name || `Karte ${T.pad(c.id)}`;
const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':'); };
function clipPaths() {
  const pts = (y0, y1, n, top) => { const a = []; for (let i = 0; i <= n; i++) a.push(`${(i / n * 100).toFixed(2)}% ${(i % 2 ? y1 : y0)}%`); return top ? a : a.reverse(); };
  const z = 22;
  const top = ['0% 100%', ...pts(6, 0, z, true), '100% 100%'];
  const bot = ['0% 0%', '100% 0%', ...pts(100, 97.2, z, false)];
  document.documentElement.style.setProperty('--clipT', `polygon(${top.join(',')})`);
  document.documentElement.style.setProperty('--clipB', `polygon(${bot.join(',')})`);
}
/* Gen-Name auf den Packs (15.12.2026): 1. Wort im Bogen wie das Pokémon-Logo, Rest darunter wie ein Set-Name, darunter ein Banner */
const gtArch = w => [...w].map((ch, i, a) => { const t = a.length > 1 ? i / (a.length - 1) * 2 - 1 : 0; return `<span style="--y:${(t * t).toFixed(3)};--r:${(t * 7).toFixed(1)}">${T.esc(ch)}</span>`; }).join('');
function gtHTML(title, label) {
  const ws = String(title || '').trim().split(/\s+/), a = (ws[0] || '').toUpperCase(), b = ws.slice(1).join(' ');
  return `<b><span class="w1">${gtArch(a)}</span>${b ? ` <span class="w2">${T.esc(b)}</span>` : ''}</b><i>${T.esc(label || '')}</i>`;
}
/* o (15.12.2026): eigenes Pack, z. B. Promo-Pack { cover, name, sub } – cover null = Standard-Design */
function packHTML(cls = '', o = null) {
  const P = o ? { ...PACK, cover: o.cover, name: o.name || PACK.name, subtitle: o.sub ?? PACK.subtitle } : PACK;
  const cov = P.cover ? T.esc(P.cover) : '';
  const parts = String(P.name || '').trim().split(/\s+/);
  const small = parts.length > 1 ? parts.slice(0, -1).join(' ') : '', big = parts[parts.length - 1] || '';
  const body = cov
    ? `<img class="p-cov" src="${cov}" alt="" draggable="false" style="top:-14.94%;height:114.94%"><div class="p-foil"></div><div class="p-glare"></div>`
    : `<div class="p-foil"></div><div class="p-art"><img src="demo/creature.svg" alt="" draggable="false"></div>
       <div class="p-logo">${small ? `<span class="p-gen">${T.esc(small)}</span>` : ''}<span class="p-one"${big.length > 3 ? ' style="font-size:' + Math.max(12, 34 - (big.length - 2) * 4) + 'cqw"' : ''}>${T.esc(big)}</span></div>
       <div class="p-sub">${T.esc(P.subtitle || '')}</div><div class="p-glare"></div>`;
  const top = cov ? `<img class="p-cov" src="${cov}" alt="" draggable="false" style="top:0;height:769.2%">` : '';
  return `<div class="pack ${cov ? 'has-cover' : ''} ${cls}"><div class="p-rot">
    <div class="p-body">${body}<div class="p-gt">${gtHTML(P.title || 'Brainwashed Konflicts', P.genLabel || 'Gen. 1')}</div></div>
    <div class="p-top">${top}<div class="p-foil"></div><div class="p-glare"></div></div>
    <div class="p-line"></div></div></div>`;
}
const backHTML = (c) => {
  const g = GLOW[c.rarity];
  const cls = g ? (g === 'rb' ? 'glow rb' : 'glow') : '';
  const inner = PACK.back ? `<img class="cb-img" src="${T.esc(PACK.back)}" alt="" draggable="false"><div class="cb-rays" style="opacity:.5"></div>` : `<div class="cb-rays"></div><div class="cb-ring"></div><div class="cb-star"></div><div class="cb-txt">${T.esc(PACK.name || '')}</div>`;
  return `<div class="cback ${cls}" style="--gc:${g && g !== 'rb' ? g : 'transparent'}">${inner}<div class="cb-sheen"></div></div>`;
};

/* ---------- Home ---------- */
function renderHome() {
  const test = S.test, n = test ? MAXP : (tick(), S.packs.n), bonus = S.bonus;
  $('#charges').innerHTML = [...Array(MAXP).keys()].map(i => {
    if (test || i < n) return '<i class="full"></i>';
    const f = i === n ? Math.min(100, (Date.now() - S.packs.t) / PERIOD * 100) : 0;
    return `<i><b style="--f:${f.toFixed(1)}%"></b></i>`;
  }).join('');
  $('#timer').innerHTML = test ? '<strong>Testmodus</strong> · unbegrenzte Packs'
    : n >= MAXP ? `<strong>${MAXP} Packs bereit</strong>`
    : `${n ? `<strong>${n} Pack${n > 1 ? 's' : ''} bereit</strong> · ` : ''}Nächstes Pack in <strong>${fmt(S.packs.t + PERIOD - Date.now())}</strong>`;
  $('#bonus').hidden = test || !bonus;
  $('#bonus').innerHTML = `<b>+${bonus}</b> Bonus-Pack${bonus === 1 ? '' : 's'}`;
  $('#openBtn').disabled = !(test || n > 0 || bonus > 0);
  const own = cards.filter(c => cnt(c) > 0).length;
  $('#stats').textContent = `Sammlung ${own} / ${cards.length} · ${S.pc && S.pc.n1 != null ? S.pc.n1 : S.opened} Packs geöffnet`; // 19.12.2026: nur dieses Pack zählen
  window.G && G.onHome && G.onHome();
}
function mountHomePack() {
  $('#homePack').innerHTML = packHTML('idle-bob');
  const p = $('#homePack .pack'); T.tilt(p, { idle: true, strength: .6 });
  p.addEventListener('click', () => { if (!$('#openBtn').disabled) startOpen(); });
}

/* ---------- Album ---------- */
let albFilter = 'all';
const AF = [['all', 'Alle'], ['own', 'Gesammelt'], ['miss', 'Fehlt'], ['p', '◆ Punkte'], ['s', '★ Sterne'], ['x', '✦ Shiny']];
/* ALB_CACHE (Test): Album beim Tab-Wechsel nicht neu aufbauen, wenn sich nichts geändert hat (spart den großen Aufbau beim Wischen) */
let albLast = '', albAt = 0;
const albSig = () => { let n = 0, k = 0; for (const id in S.col) { n += S.col[id] | 0; k++; } return `${n}|${k}|${S.opened}|${albFilter}|${window.ALB_SIG ? ALB_SIG() : ''}`; };
/* 17.12.2026 Leistung: Album-Karten erst zeichnen, wenn sie in die Nähe des Bildschirms kommen (seit Gen 2 sind es doppelt so viele) */
/* 19.12.2026: höchstens ein paar Karten pro Bild zeichnen, damit schnelles Wischen nicht hängt */
const lzQ = []; let lzRaf = 0;
/* 19.12.2026: Effekte kleiner Karten nur laufen lassen, solange die Karte zu sehen ist (spart auf dem iPhone viel Grafik-Arbeit) */
const ACT = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off', !e.isIntersecting)), { rootMargin: '80px 0px' }) : null;
function lzRun() {
  lzRaf = 0; const t0 = performance.now();
  while (lzQ.length && performance.now() - t0 < 8) {
    const b = lzQ.shift(); if (!b.isConnected || !b.classList.contains('lz')) continue; const c = byId.get(+b.dataset.id); if (!c) continue;
    const n = +b.dataset.n || 0; b.innerHTML = draw(c, 'mini') + (n > 1 ? `<span class="cnt">×${n}</span>` : ''); b.classList.remove('lz');
    if (ACT) ACT.observe(b);
  }
  if (lzQ.length) lzRaf = requestAnimationFrame(lzRun);
}
const LZ = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting) { LZ.unobserve(e.target); lzQ.push(e.target); } });
  if (lzQ.length && !lzRaf) lzRaf = requestAnimationFrame(lzRun);
}, { rootMargin: '500px 0px' }) : null;
function lzWatch(root) { if (LZ && root) root.querySelectorAll('.slotc.lz').forEach(b => LZ.observe(b)); }
function renderAlbum() {
  if (window.ALB_CACHE) { albLast = albSig(); albAt = Date.now(); }
  const own = cards.filter(c => cnt(c) > 0), pct = cards.length ? Math.floor(own.length / cards.length * 100) : 0;
  $('#albRing').style.setProperty('--p', pct); $('#albPct').textContent = pct + ' %';
  $('#albSum').textContent = `${own.length} von ${cards.length} Karten gesammelt`;
  const lad = [['p', 'Punkte', 'linear-gradient(90deg,#bfc6d6,#fff)'], ['s', 'Sterne', 'linear-gradient(90deg,#e2a93a,#fff0b0)'], ['x', 'Shiny', 'linear-gradient(90deg,#ff6fae,#ffd36b,#6dffb0,#5fd2ff,#9b7bff)']];
  $('#albLad').innerHTML = lad.map(([k, l, c]) => {
    const all = cards.filter(x => x.rarity[0] === k), got = all.filter(x => cnt(x) > 0).length;
    return `<div class="lad"><span>${l}</span><span class="bar"><b style="--w:${all.length ? got / all.length * 100 : 0}%;--c:${c}"></b></span><span>${got}/${all.length}</span></div>`;
  }).join('');
  $('#albChips').innerHTML = AF.map(([k, l]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${k === albFilter}">${l}</button>`).join('');
  let list = cards.filter(c => albFilter === 'all' || (albFilter === 'own' ? cnt(c) > 0 : albFilter === 'miss' ? !(cnt(c) > 0) : c.rarity[0] === albFilter));
  if (window.ALB_SORT) list = window.ALB_SORT(list); // Sortierung (Beta-Modul, z. B. nach Seltenheit)
  const sym = r => { const R = T.RAR[r]; return (R.lad === 'p' ? '◆' : R.lad === 's' ? '★' : '✦').repeat(R.n); };
  $('#albGrid').innerHTML = list.map(c => cnt(c) > 0
    ? (LZ ? `<button class="slotc lz" type="button" data-id="${face(c).id}" data-n="${cnt(c)}" aria-label="${T.esc(cname(c))} ansehen"></button>`
      : `<button class="slotc" type="button" data-id="${face(c).id}" aria-label="${T.esc(cname(c))} ansehen">${draw(face(c), 'mini')}${cnt(c) > 1 ? `<span class="cnt">×${cnt(c)}</span>` : ''}</button>`)
    : `<div class="slotc"><div class="miss"><span class="q">?</span><span class="mn">${T.pad(c.id)}</span><span class="mr">${sym(c.rarity)}</span></div></div>`).join('')
    || '<p style="color:var(--mut)">Hier ist noch nichts.</p>';
  lzWatch($('#albGrid'));
  if (window.ALB_AFTER) window.ALB_AFTER(); // ab 1.23 (Test): z. B. Promo-Karten unter dem Album
}

/* ---------- Karte groß ---------- */
function openViewer(id) {
  const c = byId.get(id); if (!c) return;
  $('#vStage').innerHTML = draw(c, 'gyro'); T.tilt($('#vStage .card'), { idle: true });
  $('#vName').textContent = cname(c);
  $('#vMeta').textContent = `Nr. ${T.pad(c.base || c.id)} · ${rarName(c)}${c.base ? ' · Sonderkarte' : ''} · ${S.col[c.id] || 0}× gesammelt`;
  $('#viewer').hidden = false;
}

/* ---------- Pack Opening ---------- */
let OP = null;
const op = $('#op'), stage = $('#opStage'), info = $('#opInfo');
function setInfo(html) { info.innerHTML = html; }
function flash() { const f = op.querySelector('.op-flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
function shake() { stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake'); }
function center() { const r = stage.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }

let opening = false;
/* src (optional, ab 1.20 für Admin-Beta): { fetch: () => Antwort, noCol: Karten nicht in die eigene Sammlung, sumText(nNew), done(res) } */
async function startOpen(src) {
  if (OP || opening) return;
  if (src instanceof Event) src = null;
  if (!src && window.G && G.genOpen && G.genOpen()) return; // 19.12.2026: Gen ≥ 2 gewählt → deren Pack öffnen (egal über welchen Weg)
  SFX.unlock();
  if (!src && !(S.test || avail() > 0)) { toast('Gerade kein Pack verfügbar'); return; }
  opening = true; $('#openBtn').disabled = true;
  let res;
  try { res = src ? await src.fetch() : await API.post('/api/open'); }
  catch (e) { opening = false; renderHome(); toast(e.message); return; }
  opening = false;
  if (res.me) setMe(res.me);
  if (res.pc) S.pc = res.pc; // 19.12.2026: geöffnete Packs je Sorte
  if (res.limn) S.limn = res.limn; // 20.12.2026: wer die 1-von-X-Karten gezogen hat
  if (!src && window.G && G.onPcnt) G.onPcnt();
  /* mehrere Packs auf einmal (10er-Kauf): res.packs = [{ god, pulls }] */
  const packs = Array.isArray(res.packs) ? res.packs : [{ god: res.god, pulls: res.pulls }], multi = Array.isArray(res.packs) ? packs.length : 0;
  const pulls = packs.flatMap((pk, k) => pk.pulls.map((p, j) => ({ c: byId.get(p.id) || { id: p.id, rarity: 'p1', name: '', img: {} }, isNew: p.isNew, k, j, n: pk.pulls.length, god: !!pk.god })));
  if (!(src && src.noCol)) { if (res.add) for (const id in res.add) S.col[id] = (S.col[id] || 0) + res.add[id]; else pulls.forEach(p => { S.col[p.c.id] = (S.col[p.c.id] || 0) + 1; }); } // 21.12.2026: 1000er – alle Karten
  OP = { god: multi ? false : res.god, multi, packs, gods: packs.filter(p => p.god).length, pulls, i: 0, phase: 'tear', src, res };
  window.G && G.onPack && G.onPack(res, src);
  op.hidden = false; op.className = 'op' + (OP.god ? ' god' : '') + (multi ? ' multi' : '');
  $('#opCount').textContent = ''; $('#opSkip').hidden = true;
  if (multi && !V2()) { startMulti(); renderHome(); return; }
  if (multi) { OP.k = 0; OP.god = !!packs[0].god; op.classList.toggle('god', OP.god); }
  showPack();
  renderHome();
}
/* ab 1.23 (Test): Öffnen wie bei Pokémon – Kartenstapel nach oben wegwischen, 10er-Packs nacheinander */
const V2 = () => !!window.OPEN_V2;
function showPack() {
  OP.phase = 'tear';
  stage.innerHTML = packHTML(OP.src && OP.src.pack ? OP.src.pack.cls || '' : '', OP.src && OP.src.pack ? OP.src.pack : null);
  if (OP.multi) { $('#opCount').textContent = OP.multi > 1 ? `Pack ${OP.k + 1}/${OP.multi}` : ''; $('#opSkip').hidden = false; }
  else if (OP.res && OP.res.best10) { $('#opCount').textContent = `Beste 10 aus ${OP.res.of || 100}`; $('#opSkip').hidden = false; } // 20.12.2026: 100er-Packs gleich überspringbar
  setInfo(`<span class="hint">${OP.multi > 1 ? `${window.OPEN_ALL ? `Alle ${OP.multi} Packs auf einmal · ` : `Pack ${OP.k + 1} von ${OP.multi} · `}` : ''}Zum Öffnen über die obere Kante wischen</span><br><button class="tearbtn" type="button" id="tearBtn">Aufreißen</button>`);
  SFX.play('whoosh');
  const pack = stage.querySelector('.pack');
  /* 27.12.2026 (Test): Packs in echtem 3D (js/next/pack3.js). Übernimmt Aufreißen und Karten-Auftritt, danach geht es mit dem Kartenstapel weiter */
  const me = OP, m3 = OP.multi || (OP.res && OP.res.best10 ? 10 : 0), p3 = window.PACK3 && V2() && (!OP.multi || window.OPEN_ALL) && PACK3.open(pack, { stage, multi: m3, god: OP.god && !m3, gods: m3 && OP.gods, info: setInfo, flash, shake, fail: () => { if (OP === me && OP.phase === 'tear') old(); }, alive: () => OP === me && (OP.phase === 'tear' || OP.phase === 'torn') && !stage.querySelector('.stk'),
    godInfo: () => setInfo(OP.multi ? `<span class="rn gdt">GOD PACK${OP.gods > 1 ? ' ×' + OP.gods : ''}</span><span class="rl">${OP.gods > 1 ? 'Mehrere God Packs dabei!' : 'Ein God Pack ist dabei!'}</span>` : '<span class="rn gdt">GOD PACK</span><span class="rl">10 Karten, alle mindestens 1 Stern</span>'), done: () => { if (OP === me) startStack(); } });
  if (p3) { OP.pulls.slice(0, 4).forEach(p => Object.values(p.c.img || {}).forEach(u => { if (typeof u === 'string' && /\.(webp|jpe?g|png)/i.test(u)) new Image().src = u; })); /* Kartenbilder schon beim Aufreißen laden */ $('#tearBtn').addEventListener('click', e => { e.stopPropagation(); p3.auto(); }); return; }
  old(); function old() {
  pack.animate([{ transform: 'translateY(40vh) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.9,.3,1.15)' });
  T.tilt(pack, { idle: true, strength: .45 });
  bindTear(pack);
  $('#tearBtn').addEventListener('click', e => { e.stopPropagation(); autoTear(pack); });
}
}
function startStack() {
  OP.phase = 'stack'; OP.si = 0; OP.lite = undefined; OP.stack = OP.multi ? OP.pulls.filter(p => p.k === OP.k) : OP.pulls;
  $('#opSkip').hidden = false;
  renderStack();
}
function renderStack() {
  const L = OP.stack, i = OP.si, p = L[i], t = TIER[p.c.rarity];
  op.classList.remove('dim', 'dim2', 'rays');
  $('#opCount').textContent = OP.multi ? `Pack ${OP.k + 1}/${OP.multi} · ${i + 1}/${L.length}` : `${i + 1} / ${L.length}`;
  const behind = L.slice(i + 1, i + 3).map((q, j) => `<div class="stk-c stk-b" style="--j:${j + 1}">${draw(q.c, 'mini')}</div>`).reverse().join('');
  const quick = window.FAST_SWIPE && OP.q > 0 && t < 3; // FAST_SWIPE: beim schnellen Durchwischen die Zwischenkarten leicht zeichnen (kein Kippen, keine Effekte)
  stage.innerHTML = `<div class="stk">${behind}<div class="stk-c stk-top${quick ? '' : ' arrive'}" style="--j:0">${draw(p.c, quick ? 'mini' : 'gyro')}${p.isNew ? '<span class="newb">NEU</span>' : ''}</div></div>`;
  const top = stage.querySelector('.stk-top'), cardEl = top.querySelector('.card');
  if (cardEl && !quick) T.tilt(cardEl, { idle: t >= 1 });
  const rb = GLOW[p.c.rarity] === 'rb', gold = p.c.rarity === 's5', pal = rb ? 'rainbow' : 'gold', cls = rb ? 'rbt' : t >= 2 ? 'gdt' : '';
  setInfo(`<span class="rn ${cls}">${T.esc(cname(p.c))}</span><span class="rl">${rarName(p.c)}${p.isNew ? ' · neu im Album' : ''}</span><span class="hint" style="display:block;margin-top:8px">${i + 1 < L.length ? 'Nach oben wischen für die nächste Karte' : 'Nach oben wischen'}</span>`);
  // Seltene Karten: Effekte, sobald sie oben auf dem Stapel liegen
  op.style.setProperty('--rc', rb ? 'rgba(200,150,255,.26)' : gold ? 'rgba(255,214,110,.3)' : 'rgba(255,235,180,.2)');
  const [x, y] = center();
  if (t >= 2) op.classList.add(t >= 4 ? 'dim2' : 'dim');
  if (t >= 3) op.classList.add('rays');
  /* 19.12.2026 Leistung: viele seltene Karten hintereinander (z. B. „beste 10 aus 100 Packs“) → Partikel der vorigen Karte weg, weniger Partikel, kein Wackeln, kein Regen */
  if (OP.lite === undefined) OP.lite = L.filter(q => TIER[q.c.rarity] >= 2).length >= 4;
  const lite = OP.lite, pn = n => lite ? Math.round(n * .45) : n;
  if (lite && t >= 1) FX.clear();
  if (t === 1) { SFX.play('reveal2'); FX.burst(x, y, { n: pn(30), pal: p.c.rarity === 'p4' ? 'silver' : 'blue', speed: 8 }); }
  else if (t === 2) { flash(); SFX.play('reveal3'); FX.burst(x, y, { n: pn(70), pal, speed: 11 }); }
  else if (t === 3) { flash(); if (!lite) shake(); SFX.play('reveal3'); SFX.play('impact'); FX.burst(x, y, { n: pn(110), pal, speed: 14 }); }
  if (t >= 5 && window.MYTHIC_FX) window.MYTHIC_FX(p.c, op); // 1 von 1: eigener Auftritt (ab 1.23)
  else if (t >= 4) { flash(); if (!lite) shake(); SFX.play('reveal4'); FX.burst(x, y, { n: pn(140), pal, speed: 17 }); if (!lite) setTimeout(() => FX.rain(pal, 70), 250); }
  else SFX.play('swipe');
  OP.busy = false;
  if (OP.q > 0 && t < 3) { OP.q--; setTimeout(() => takeTop(), 40); } else OP.q = 0; // FAST_SWIPE: zu schnelle Wischer werden nachgeholt statt verschluckt (nicht bei seltenen Karten)
}
async function takeTop(dy = 0) {
  if (!OP || OP.phase !== 'stack') return;
  if (OP.busy) { if (window.FAST_SWIPE) OP.q = Math.min((OP.q || 0) + 1, 2); return; }
  OP.busy = true;
  const top = stage.querySelector('.stk-top');
  SFX.play('swipe');
  if (top) { top.classList.remove('arrive'); top.style.transition = 'transform .34s cubic-bezier(.4,0,.9,.6),opacity .34s'; top.style.transform = `translateY(calc(${Math.min(0, dy)}px - 110vh)) rotate(${(Math.random() - .5) * 14}deg)`; top.style.opacity = '0'; }
  stage.querySelectorAll('.stk-b').forEach(b => b.classList.add('up'));
  await wait(window.FAST_SWIPE ? 170 : 300);
  OP.si++;
  if (OP.si < OP.stack.length) renderStack();
  else afterPack();
}
function afterPack() {
  OP.busy = false; op.classList.remove('dim', 'dim2', 'rays');
  if (OP.multi && OP.k < OP.multi - 1) { OP.k++; OP.god = !!OP.packs[OP.k].god; op.classList.toggle('god', OP.god); if (window.OPEN_ALL) { SFX.play('whoosh'); startStack(); } else showPack(); } // OPEN_ALL (Test Admin): alle Packs auf einmal aufgerissen, dann Stapel für Stapel
  else summary();
}
/* 10er-Kauf: alle Packs auf einmal zeigen und zusammen aufreißen */
function startMulti() {
  stage.innerHTML = `<div class="mpk">${OP.packs.map((pk, i) => packHTML('mp').replace('class="pack ', `style="--r:${((i % 5) - 2) * 3};--y:${Math.abs((i % 5) - 2) * 6};--d:${-i * .37}s" class="pack `)).join('')}</div>`;
  setInfo(`<span class="hint">${OP.multi} Packs · tippen, um alle aufzureißen</span><br><button class="tearbtn" type="button" id="tearBtn">Alle aufreißen</button>`);
  SFX.play('whoosh');
  stage.querySelectorAll('.pack').forEach((p, i) => p.animate([{ transform: 'translateY(50vh) scale(.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: i * 55, easing: 'cubic-bezier(.2,.9,.3,1.15)', fill: 'backwards' }));
  setTimeout(() => { if (OP?.phase === 'tear') SFX.play('swipe'); }, 300);
  stage.querySelector('.mpk').addEventListener('click', tearAll);
  $('#tearBtn').addEventListener('click', e => { e.stopPropagation(); tearAll(); });
}
async function tearAll() {
  if (OP?.phase !== 'tear') return;
  OP.phase = 'auto'; setInfo('');
  const packs = [...stage.querySelectorAll('.pack')];
  packs.forEach(p => { p.classList.remove('idle'); p.classList.add('tearing'); p.style.setProperty('--dirx', 1); });
  for (let i = 1; i <= 12; i++) {
    packs.forEach(p => p.style.setProperty('--tear', i / 12)); SFX.play('tick', i / 12);
    if (i % 4 === 0) packs.forEach(p => { const r = p.getBoundingClientRect(); FX.sparks(r.left + r.width * i / 12, r.top + r.height * .13, 1); });
    await wait(28);
  }
  for (let k = 0; k < packs.length; k++) {
    const p = packs[k], god = OP.packs[k] && OP.packs[k].god, r = p.getBoundingClientRect();
    p.classList.remove('tearing'); p.classList.add('torn'); if (god) p.classList.add('godp');
    FX.burst(r.left + r.width / 2, r.top + r.height * .13, { n: god ? 30 : 12, pal: god ? 'gold' : 'white', speed: god ? 8 : 5, life: [.3, .8] });
    if (k % 2 === 0) SFX.play('tear');
    await wait(70);
  }
  flash(); shake();
  if (OP.gods) {
    await wait(350); SFX.play('god'); FX.rain('gold', 120);
    op.classList.add('rays'); op.style.setProperty('--rc', 'rgba(255,214,110,.3)');
    setInfo(`<span class="rn gdt">GOD PACK${OP.gods > 1 ? ' ×' + OP.gods : ''}</span><span class="rl">${OP.gods > 1 ? 'Mehrere God Packs dabei!' : 'Ein God Pack ist dabei!'}</span>`);
    await wait(1700);
  } else await wait(700);
  packs.forEach((p, i) => { p.style.animationDelay = `${i * 40}ms`; p.classList.add('out'); });
  SFX.play('whoosh');
  await wait(1000);
  op.classList.remove('rays'); setInfo('');
  OP.phase = 'cards'; $('#opSkip').hidden = false;
  showCard();
}
function bindTear(pack) {
  let st = null, lastTick = 0;
  pack.addEventListener('pointerdown', e => {
    if (OP?.phase !== 'tear') return;
    const r = pack.getBoundingClientRect();
    st = { x: e.clientX, r, dir: 0, max: 0 }; pack.setPointerCapture?.(e.pointerId);
  });
  pack.addEventListener('pointermove', e => {
    if (!st || OP?.phase !== 'tear') return;
    const dx = e.clientX - st.x; if (!st.dir && Math.abs(dx) > 8) { st.dir = Math.sign(dx); pack.classList.toggle('dir-l', st.dir < 0); pack.style.setProperty('--dirx', st.dir); }
    if (!st.dir) return;
    st.max = Math.max(st.max, Math.min(1, (dx * st.dir) / (st.r.width * .78)));
    pack.style.setProperty('--tear', st.max.toFixed(3)); pack.classList.add('tearing');
    const now = performance.now();
    if (now - lastTick > 45) { lastTick = now; SFX.play('tick', st.max); FX.sparks(e.clientX, st.r.top + st.r.height * .13, 3); }
    if (st.max >= .97) { st = null; finishTear(pack); }
  });
  const up = () => { if (!st) return; if (st.max < .97) { pack.animate([{ '--tear': st.max }, { '--tear': 0 }], { duration: 250 }); pack.style.setProperty('--tear', 0); pack.classList.remove('tearing'); } st = null; };
  pack.addEventListener('pointerup', up); pack.addEventListener('pointercancel', up);
}
async function autoTear(pack) {
  if (OP?.phase !== 'tear') return;
  OP.phase = 'auto'; pack.classList.add('tearing'); pack.style.setProperty('--dirx', 1);
  const r = pack.getBoundingClientRect();
  for (let i = 1; i <= 16; i++) { pack.style.setProperty('--tear', i / 16); SFX.play('tick', i / 16); FX.sparks(r.left + r.width * i / 16, r.top + r.height * .13, 3); await wait(22); }
  finishTear(pack);
}
async function finishTear(pack) {
  OP.phase = 'torn';
  const r = pack.getBoundingClientRect();
  pack.classList.remove('tearing'); pack.classList.add('torn');
  SFX.play('tear');
  FX.burst(r.left + r.width / 2, r.top + r.height * .13, { n: 50, pal: OP.god ? 'gold' : 'white', speed: 10, life: [.4, 1] });
  setInfo('');
  if (OP.god) {
    await wait(350); flash(); shake(); SFX.play('god'); FX.rain('gold', 120);
    op.classList.add('rays'); op.style.setProperty('--rc', 'rgba(255,214,110,.3)');
    setInfo('<span class="rn gdt">GOD PACK</span><span class="rl">10 Karten, alle mindestens 1 Stern</span>');
    await wait(1700);
  } else await wait(650);
  pack.classList.add('out'); SFX.play('whoosh');
  await wait(560);
  op.classList.remove('rays');
  if (V2()) { startStack(); return; }
  OP.phase = 'cards'; $('#opSkip').hidden = false;
  showCard();
}
function showCard() {
  const p = OP.pulls[OP.i];
  OP.revealed = false;
  $('#opCount').textContent = OP.multi ? `Pack ${p.k + 1}/${OP.multi} · ${p.j + 1}/${p.n}` : `${OP.i + 1} / ${OP.pulls.length}`;
  if (OP.multi) op.classList.toggle('god', p.god);
  stage.innerHTML = `<div class="flip enter">${backHTML(p.c)}</div>`;
  SFX.play('swipe');
  const t = TIER[p.c.rarity];
  setInfo(`<span class="hint">${t >= 2 ? 'Etwas Besonderes … tippen zum Aufdecken' : t === 1 ? 'Tippen zum Aufdecken' : 'Tippen zum Aufdecken'}</span>`);
}
/* Animation, die immer fertig wird – auch wenn der Browser sie abbricht oder nicht kann */
function anim(el, kf, o) {
  return new Promise(res => {
    const done = () => res(); const to = setTimeout(done, (o.duration || 300) + 400);
    try { const a = el.animate(kf, o); a.finished.then(() => { clearTimeout(to); done(); }, () => { clearTimeout(to); done(); }); }
    catch { clearTimeout(to); done(); }
  });
}
async function reveal() {
  if (OP.busy || OP.revealed) return;
  OP.busy = true;
  const p = OP.pulls[OP.i], c = p.c, t = TIER[c.rarity], flipEl = stage.querySelector('.flip'), back = flipEl.querySelector('.cback');
  const rb = GLOW[c.rarity] === 'rb', gold = c.rarity === 's5', pal = rb ? 'rainbow' : 'gold';
  let swapped = false, finished = false;
  const swap = () => {
    if (swapped) return; swapped = true;
    flipEl.innerHTML = draw(c, 'gyro') + (p.isNew ? '<span class="newb">NEU</span>' : '');
  };
  const finish = () => {
    if (finished) return; finished = true; swap();
    flipEl.style.transform = '';
    const cardEl = flipEl.querySelector('.card'); if (cardEl) T.tilt(cardEl, { idle: t >= 1 });
    const cls = rb ? 'rbt' : t >= 2 ? 'gdt' : '';
    setInfo(`<span class="rn ${cls}">${T.esc(cname(c))}</span><span class="rl">${rarName(c)}${p.isNew ? ' · neu im Album' : ''}</span><span class="hint" style="display:block;margin-top:8px">Wischen oder tippen für die nächste Karte</span>`);
    OP.revealed = true; OP.busy = false;
  };
  const guard = setTimeout(finish, 7000); // Notbremse: Karte wird spätestens nach 7 s gezeigt
  try {
    op.style.setProperty('--rc', rb ? 'rgba(200,150,255,.26)' : gold ? 'rgba(255,214,110,.3)' : 'rgba(255,235,180,.2)');
    if (t >= 2) op.classList.add(t >= 4 ? 'dim2' : 'dim');
    if (t >= 3) op.classList.add('rays');
    if (t >= 2) {
      const d = t === 4 ? 1.8 : t === 3 ? 1.15 : .7;
      back && back.classList.add('charge'); SFX.play('riser', d);
      let iv = 0;
      if (t >= 3) iv = setInterval(() => { const [x, y] = center(); FX.burst(x, y, { n: 5, pal, speed: 5, life: [.3, .6], size: [1, 2.5] }); }, 140);
      await wait(d * 1000); clearInterval(iv);
    }
    const dur = [300, 420, 560, 680, 820][t];
    SFX.play('flip');
    /* flacher Dreh (2D) statt 3D – läuft auf dem iPhone zuverlässig */
    await anim(flipEl, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0) scaleY(1.04)' }], { duration: dur / 2, easing: 'ease-in', fill: 'forwards' });
    swap();
    flipEl.getAnimations && flipEl.getAnimations().forEach(a => a.cancel());
    flipEl.style.transform = 'scaleX(0)';
    if (t >= 2) flipEl.classList.add('zoom');
    if (t >= 1) flash();
    if (t >= 3) { shake(); op.classList.add('rays'); }
    const [x, y] = center();
    if (t === 1) { SFX.play('reveal2'); FX.burst(x, y, { n: 36, pal: c.rarity === 'p4' ? 'silver' : 'blue', speed: 9 }); }
    else if (t === 2) { SFX.play('reveal3'); FX.burst(x, y, { n: 80, pal, speed: 12 }); op.classList.add('rays'); }
    else if (t === 3) { SFX.play('reveal3'); SFX.play('impact'); FX.burst(x, y, { n: 120, pal, speed: 15 }); }
    else if (t >= 5 && window.MYTHIC_FX) window.MYTHIC_FX(c, op);
    else if (t >= 4) { SFX.play('reveal4'); FX.burst(x, y, { n: 140, pal, speed: 18 }); setTimeout(() => FX.rain(pal, 70), 250); }
    else SFX.play('reveal1');
    await anim(flipEl, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: dur / 2 + (t >= 4 ? 450 : 0), easing: 'cubic-bezier(.2,.9,.3,1.15)', fill: 'forwards' });
    flipEl.getAnimations && flipEl.getAnimations().forEach(a => { if (!a.animationName) a.cancel(); });
  } catch (e) { /* nie hängen bleiben */ }
  clearTimeout(guard); finish();
}
async function next(dir = 1) {
  if (OP.busy) return; OP.busy = true;
  const flipEl = stage.querySelector('.flip');
  SFX.play('swipe');
  flipEl.classList.add('away'); flipEl.style.transform = `translate(${dir * 120}vw, -8vh) rotate(${dir * 18}deg)`;
  op.classList.remove('dim', 'dim2', 'rays');
  await wait(300);
  OP.busy = false; OP.i++;
  if (OP.i < OP.pulls.length) showCard(); else summary();
}
function summary() {
  OP.phase = 'sum'; $('#opSkip').hidden = true; $('#opCount').textContent = '';
  op.classList.remove('dim', 'dim2', 'rays'); if (OP.multi) op.classList.remove('god');
  const best = OP.pulls.reduce((a, p) => Math.max(a, TIER[p.c.rarity]), 0);
  const left = OP.src ? 0 : avail();
  /* beim 10er-Kauf: beste Karten zuerst */
  const list = OP.multi ? [...OP.pulls].sort((a, b) => TIER[b.c.rarity] - TIER[a.c.rarity] || b.isNew - a.isNew) : OP.pulls;
  stage.innerHTML = `<div class="sum ${OP.multi ? 'multi' : OP.pulls.length > 5 ? 'ten' : ''}">${list.map((p, i) =>
    `<button class="si" type="button" data-id="${p.c.id}" style="--i:${OP.multi ? Math.min(i, 30) * .45 : i}" aria-label="${T.esc(cname(p.c))} ansehen">${draw(p.c, 'mini')}${p.isNew ? '<span class="newb">NEU</span>' : ''}</button>`).join('')}</div>`;
  const nNew = OP.pulls.filter(p => p.isNew).length;
  setInfo(`<span class="rl">${OP.src && OP.src.sumText ? OP.src.sumText(nNew) : nNew ? `${nNew} neue Karte${nNew > 1 ? 'n' : ''} im Album` : 'Keine neuen Karten diesmal'}</span>
    <div class="sumbar"><button class="btn prime" type="button" id="doneBtn">Fertig</button>${left > 0 ? '<button class="btn" type="button" id="againBtn">Nächstes Pack</button>' : ''}${OP.src && OP.src.again ? `<button class="btn again2" type="button" id="againBtn2">${OP.src.again.html || T.esc(OP.src.again.label)}</button>` : ''}</div>`);
  if (best >= 2) SFX.play('reveal2');
}
function closeOpen() { const d = OP && OP.src && OP.src.done, r = OP && OP.res; op.hidden = true; stage.innerHTML = ''; OP = null; FX.clear(); renderHome(); if (!$('#v-album').hidden) renderAlbum(); if (d) d(r); }
async function skipAll() {
  if (!OP || OP.busy) return;
  if (OP.phase === 'cards' || (V2() && (OP.phase === 'stack' || ((OP.multi || (OP.res && OP.res.best10)) && OP.phase === 'tear')))) summary();
}

/* Eingaben im Opening */
let down = null, sdn = null;
stage.addEventListener('pointerdown', e => {
  if (OP?.phase !== 'stack' || OP.busy) return;
  const top = stage.querySelector('.stk-top'); if (!top) return;
  sdn = { x: e.clientX, y: e.clientY, t: performance.now(), top };
});
stage.addEventListener('pointermove', e => {
  if (!sdn || OP?.phase !== 'stack') return;
  const dy = Math.min(0, e.clientY - sdn.y), dx = (e.clientX - sdn.x) * .35;
  if (dy < -6) { sdn.top.classList.remove('arrive'); sdn.top.style.transition = 'none'; sdn.top.style.transform = `translate(${dx}px,${dy}px) rotate(${dx * .05}deg)`; }
});
const sup = e => {
  if (!sdn) return; const d = sdn; sdn = null;
  if (OP?.phase !== 'stack') return;
  const dy = e.clientY - d.y, dx = e.clientX - d.x, dt = performance.now() - d.t, dist = Math.hypot(dx, dy);
  if (dy < -70 || (dy < -30 && dt < 300) || dist < 12) takeTop(dy);
  else { d.top.style.transition = 'transform .3s cubic-bezier(.2,.9,.3,1.2)'; d.top.style.transform = ''; }
};
stage.addEventListener('pointerup', sup); stage.addEventListener('pointercancel', sup);
stage.addEventListener('pointerdown', e => { if (OP?.phase === 'cards') down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
stage.addEventListener('pointerup', e => {
  if (!OP || OP.phase !== 'cards' || !down) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y, dt = performance.now() - down.t, dist = Math.hypot(dx, dy); down = null;
  if (!OP.revealed) { if (dist < 30) reveal(); return; }
  if (dist < 12 || (dist > 70 && dt < 450)) next(dx < 0 ? -1 : 1);
});
op.addEventListener('click', e => {
  if (e.target.closest('#doneBtn')) closeOpen();
  else if (e.target.closest('#againBtn')) { closeOpen(); startOpen(); }
  else if (e.target.closest('#againBtn2')) { const a = OP && OP.src && OP.src.again; closeOpen(); if (a) a.fn(); } // 19.12.2026: dasselbe Pack nochmal (1× / 10× / 100×)
  else if (e.target.closest('#opSkip')) skipAll();
  else { const si = e.target.closest('.si'); if (si) openViewer(+si.dataset.id); }
});

/* ---------- Navigation & Einstellungen ---------- */
document.querySelector('.tabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  SFX.unlock(); SFX.play('tap');
  document.querySelectorAll('.tabs button').forEach(x => x.toggleAttribute('aria-current', x === b));
  document.querySelectorAll('.tabs button[aria-current]').forEach(x => x.setAttribute('aria-current', 'page'));
  document.querySelectorAll('main > .view').forEach(v => { v.hidden = v.id !== 'v-' + b.dataset.v; });
  if (b.dataset.v === 'album') { if (!(window.ALB_CACHE && albSig() === albLast && Date.now() - albAt < 60000)) renderAlbum(); } else if (b.dataset.v === 'home') renderHome();
  else window.G && G.onView && G.onView(b.dataset.v);
  scrollTo(0, 0);
});
$('#albChips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; albFilter = b.dataset.f; renderAlbum(); });
$('#albGrid').addEventListener('click', e => { const b = e.target.closest('button.slotc'); if (b) openViewer(+b.dataset.id); });
$('#openBtn').addEventListener('click', startOpen);
document.querySelectorAll('.sheet').forEach(sh => sh.addEventListener('click', e => { if (e.target.closest('[data-close]')) sh.hidden = true; }));
$('#setBtn').addEventListener('click', () => {
  $('#optSfx').checked = SET.sfx; $('#optTest').checked = !!S.test; $('#optDemo').checked = demoOn();
  $('#whoName').textContent = S.name; $('#adminRows').hidden = !S.admin;
  $('#settings').hidden = false;
});
$('#optSfx').addEventListener('change', e => { SET.sfx = SFX.on = e.target.checked; saveSet(); });
$('#optTest').addEventListener('change', async e => {
  const want = e.target.checked;
  try { setMe((await API.post('/api/settings', { test: want })).me); renderHome(); toast(want ? 'Testmodus an' : 'Testmodus aus'); }
  catch (err) { e.target.checked = !want; toast(err.message); }
});
$('#optBronze') && $('#optBronze').addEventListener('click', async e => { // 21.12.2026: Admin – kein unendliches Geld mehr
  const b = e.currentTarget; if (b.disabled) return; b.disabled = true;
  try { const r = await API.post('/api/admin/bronze', {}); if (window.BETA && BETA.setCoins) BETA.setCoins(r.coins); toast('+1.000.000.000 Bronze'); }
  catch (err) { toast(err.message); } finally { b.disabled = false; }
});
$('#optDemo').addEventListener('change', e => { SET.demo = e.target.checked; saveSet(); renderHome(); renderAlbum(); });
$('#optGyro').addEventListener('click', async () => {
  try { await T.enableGyro(); toast('Bewegungssensor aktiv'); } catch { toast('Nicht verfügbar – in der Web-App auf dem iPhone erlauben'); }
});
$('#resetOpen').addEventListener('click', () => { $('#rsPw').value = ''; $('#rsErr').textContent = ''; $('#resetSheet').hidden = false; });
$('#resetForm').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = e.target.querySelector('[type=submit]'); btn.disabled = true;
  try {
    const r = await API.post('/api/reset', { pw: $('#rsPw').value });
    setMe(r.me, r.col); S.col = {}; S.trophies = r.trophies;
    $('#resetSheet').hidden = true; $('#settings').hidden = true; renderHome(); renderAlbum(); toast('Account zurückgesetzt');
  } catch (err) { $('#rsErr').textContent = err.message; }
  finally { btn.disabled = false; }
});
$('#logoutBtn').addEventListener('click', async () => {
  try { await API.post('/api/logout'); } catch { /* egal */ }
  API.setToken(null); S = null; $('#settings').hidden = true; showLogin();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.sheet').forEach(s => s.hidden = true); });

/* ---------- Anmelden / Registrieren ---------- */
let started = false, lgMode = 'login';
function startGame() {
  $('#login').hidden = true;
  if (!started) { started = true; mountHomePack(); setInterval(() => { if (S && !$('#v-home').hidden && !OP && !document.hidden && !document.documentElement.classList.contains('zz')) renderHome(); }, 1000); } // 21.12.2026: nicht im Ruhemodus/Hintergrund
  renderHome(); if (!$('#v-album').hidden) renderAlbum();
  window.G && G.onStart && G.onStart();
  loadBeta(); // 1.10 + 1.20 seit 10.12.2026 für alle freigegeben
}
/* Version 1.10 + 1.20 (js/beta, css/beta.css) – seit 10.12.2026 für alle. Neue Beta-Funktionen künftig wieder nur für den Admin. */
let betaLoaded = false;
function loadBeta() {
  if (betaLoaded) return; betaLoaded = true;
  const TESTERS = ['chrisslock', 'jonas']; // 20.12.2026: jonas testet Auto-Öffner, Münzen, Händler, XP-Trees mit // testen die nächste Version mit (z. B. Android-Fixes)
  const dir = S.admin || TESTERS.includes(String(S.name).toLowerCase()) ? 'next' : 'beta'; // Admin + Tester bekommen js/next, alle anderen die freigegebene (js/beta)
  // 15.12.2026 (Admin/Tester): mit schnellem Service Worker (js/next/pre.js) ohne ?v= – der fragt per ETag nach, ob sich etwas geändert hat (meist „304“, kaum Daten)
  let fast = false; try { fast = localStorage.getItem('tcg.swfast') === '1' && !!(navigator.serviceWorker && navigator.serviceWorker.controller); } catch { /* egal */ }
  const v = fast ? '' : dir === 'next' ? Math.floor(Date.now() / 3e5) : Date.now();
  const q = v ? `?v=${v}` : '';
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `css/${dir}.css${q}`; document.head.appendChild(l);
  const look = window.LOOK = true; // 23.12.2026: neues Aussehen für alle
  if (look) {
    const add = f => { const k = document.createElement('link'); k.rel = 'stylesheet'; k.href = `css/${f}.css${q}`; k.dataset.look = f; document.head.appendChild(k); return k; };
    { // 23.12.2026: Dark Mode (Standard: an, für alle) – css/dark.css ersetzt look.css, siehe tools/mkdark.py. …-next nur für Admin + Tester.
      let dk = true; try { dk = localStorage.getItem('tcg.dark') !== '0'; } catch { /* egal */ }
      const put = on => { document.documentElement.classList.toggle('dk', on); try { localStorage.setItem('tcg.dark', on ? '1' : '0'); } catch { /* egal */ } return [on ? 'dark' : 'look', ...(dir === 'next' ? [on ? 'dark-next' : 'look-next'] : [])].map(add); };
      window.DARK = { get on() { return dk; }, set(on) { // erst laden, dann die alten Dateien entfernen – kein Aufblitzen ohne Gestaltung
        if (on === dk) return; dk = on; const old = [...document.querySelectorAll('link[data-look]')], neu = put(on);
        Promise.all(neu.map(l => new Promise(r => { l.onload = l.onerror = r; }))).then(() => old.forEach(l => l.remove())); } };
      put(dk);
    }
  } try { localStorage.setItem('tcg.look', look ? '1' : ''); } catch { /* egal */ } 
  const sc = document.createElement('script'); sc.src = `js/${dir}/beta.js${q}`; document.body.appendChild(sc);
}
function setLgMode(m) {
  lgMode = m;
  $('#lgTitle').textContent = m === 'login' ? 'Willkommen zurück' : 'Account erstellen';
  $('#lgSub').textContent = m === 'login' ? 'Melde dich mit deinem Namen und Passwort an – auf jedem Gerät.' : 'Wähle Name und Passwort. Neue Spieler bekommen 20 Packs geschenkt.';
  $('#lgGo').textContent = m === 'login' ? 'Anmelden' : 'Registrieren';
  $('#lgSwitch').innerHTML = m === 'login' ? 'Noch kein Account? <b>Registrieren</b>' : 'Schon einen Account? <b>Anmelden</b>';
  $('#lgPw').autocomplete = m === 'login' ? 'current-password' : 'new-password';
  $('#lgPw2Wrap').hidden = m === 'login';
  $('#lgErr').textContent = '';
}
function showLogin(msg) {
  setLgMode(API.lastName() ? 'login' : 'register');
  $('#lgIn').value = API.lastName() || ''; $('#lgPw').value = ''; $('#lgPw2').value = '';
  $('#lgErr').textContent = msg || '';
  ['#settings', '#viewer'].forEach(id => { const el = $(id); if (el) el.hidden = true; });
  $('#login').hidden = false;
}
async function enter() {
  const name = $('#lgIn').value.trim().replace(/\s+/g, ' '), pw = $('#lgPw').value;
  if ([...name].length < 2 || [...name].length > 16) { $('#lgErr').textContent = 'Der Name muss 2 bis 16 Zeichen haben'; return; }
  if (lgMode === 'register') {
    if (!/^[\p{L}\p{N} _.\-]+$/u.test(name)) { $('#lgErr').textContent = 'Bitte nur Buchstaben, Zahlen, Leerzeichen, _ . -'; return; }
    if (pw.length < 6) { $('#lgErr').textContent = 'Das Passwort braucht mindestens 6 Zeichen'; return; }
    if (pw !== $('#lgPw2').value) { $('#lgErr').textContent = 'Die Passwörter stimmen nicht überein'; return; }
  }
  SFX.unlock();
  $('#lgGo').disabled = true; $('#lgErr').textContent = '';
  try {
    const r = await API.post(lgMode === 'login' ? '/api/login' : '/api/register', { name, pw });
    API.setToken(r.token, r.me.name);
    setMe(r.me, r.col); S.trophies = r.trophies; SFX.play('tap');
    startGame();
    if (r.isNew) showGift();
  } catch (e) { $('#lgErr').textContent = e.message; }
  finally { $('#lgGo').disabled = false; }
}
function showGift() {
  $('#giftPack').innerHTML = packHTML('idle-bob');
  T.tilt($('#giftPack .pack'), { idle: true, strength: .5 });
  $('#giftName').textContent = S.name;
  $('#gift').hidden = false; SFX.play('reveal3');
  const r = $('#giftPack').getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 90, pal: 'gold', speed: 12 });
}
$('#lgForm').addEventListener('submit', e => { e.preventDefault(); enter(); });
$('#lgSwitch').addEventListener('click', () => setLgMode(lgMode === 'login' ? 'register' : 'login'));
$('#giftBtn').addEventListener('click', () => { $('#gift').hidden = true; $('#giftPack').innerHTML = ''; FX.clear(); renderHome(); });
API.onAuthLost = msg => { if (S) { S = null; showLogin(msg); } };

/* Für js/online.js (Profil, Freunde, Chats, Tausch) */
window.LZ_WATCH = lzWatch;
window.ALB_F = () => albFilter; // 19.12.2026: Album-Filter auch für die Gen-Abschnitte
window.G = {
  get S() { return S; }, get cards() { return cards; }, get allCards() { return allCards; }, get promos() { return PROMOS; }, get clanCards() { return CLAN; }, get byId() { return byId; }, face, cnt, setMe, draw, toast, openViewer, cname, rarName, demoOn,
  renderHome, renderAlbum, startOpen, packHTML, gtHTML, backHTML, get pack() { return PACK; }, avail, get opening() { return !!OP || opening; }
};

/* ---------- Start ---------- */
(async () => {
  T.textures(); clipPaths();
  await T.loadTypes();
  try { const d = await (await fetch('data/cards.json', { cache: 'no-store' })).json(); const extra = c => c.rarity === 'x4' || c.rarity === 'x5' || c.rarity[0] === 'k' || c.rarity[0] === 'u', clan = c => c.rarity[0] === 'c', ppd = c => !c.gen && +c.id > 600 && +c.id < 700 && (['wind', 'meer'].includes(c.design) || +c.id === 611), /* 15.12.2026: Design-Karten im Promo-Pack (wie PP_DESIGNS im Server) – für alle sichtbar, bei den Promos, mit First Edition */
    hide = c => !ppd(c) && (c.rarity === 'd1' || (!c.gen && +c.id > 600 && +c.id < 700)); /* übrige Design-Karten 601–699 bleiben verborgen */ d.cards.forEach(c => { if (ppd(c)) { c.excl = true; if (c.rarity === 'd1') c.rarity = 'x4'; } }); /* wie im Server: zählen als Promo (4 Shiny-Sterne) */ CLAN = d.cards.filter(clan); HIDDEN = d.cards.filter(hide); cards = d.cards.filter(c => !extra(c) && !c.excl && !clan(c) && !hide(c)); PROMOS = d.cards.filter(c => (extra(c) || c.excl) && !clan(c) && !hide(c)); T.SET.total = d.total || cards.length; }
  catch { toast('Kartendaten konnten nicht geladen werden'); return; }
  try { const r = await fetch('data/pack.json', { cache: 'no-store' }); if (r.ok) PACK = { ...PACK, ...(await r.json()) }; } catch { /* Standard-Pack */ }
  byRar = {}; byId = new Map(); cards.forEach(c => { (byRar[c.rarity] ||= []).push(c); byId.set(c.id, c); });
  PROMOS.forEach(c => byId.set(c.id, c)); // Promo-Karten (ab 1.23): nicht im Album-Set, aber überall darstellbar
  CLAN.forEach(c => byId.set(c.id, c)); HIDDEN.forEach(c => byId.set(c.id, c)); // Design-Karten 601–610: nur darstellbar, nirgends gelistet // Clan-Karten (15.12.2026): weder Album-Set noch Promo-Liste – nur darstellbar, wer sie hat
  allCards = [...cards, ...PROMOS];
  for (const [id, sp] of Object.entries(SPECIAL)) { const b = byId.get(sp.base); if (b) { const v = { ...b, id: +id, base: sp.base, rarity: sp.rarity, special: true }; byId.set(v.id, v); allCards.push(v); } }
  SFX.on = SET.sfx;
  if (!API.base) { showLogin('Server noch nicht eingerichtet (js/config.js)'); $('#lgGo').disabled = true; return; }
  if (API.token()) {
    try { const r = await API.get('/api/me'); window.ME0 = { t: Date.now(), r }; setMe(r.me, r.col); S.trophies = r.trophies; if (r.pc) S.pc = r.pc; startGame(); }
    catch (e) { showLogin(e.status === 401 ? '' : e.message); }
  } else showLogin();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
}
