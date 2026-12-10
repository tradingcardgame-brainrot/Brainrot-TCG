/* Gen 1 – Spiel-Logik: Speicherstand, Pack-Timer, Ziehchancen, Pack Opening, Album */
{
const $ = s => document.querySelector(s);
const T = window.TCG;
const PERIOD = 6 * 3600 * 1000, MAXP = 4, GIFT = 20; // alle 6 h ein Pack, max. 4 gespeichert = 4 Packs pro Tag; 20 Willkommens-Packs
const ROOT = 'tcg.g1.v2', UKEY = n => `${ROOT}.u.${n.toLowerCase()}`;
const TEST_HASH = '54799d91afdc3aa2ff493dd515003fe3baa85e787138ec1bd90fc890f4024450'; // SHA-256 des Testmodus-Passworts

/* ---------- Ziehchancen laut GDD (in %) ---------- */
const RATES = {
  s13: [['p1', 75], ['p2', 25]],
  s4: [['p1', 20], ['p2', 25.66], ['p3', 33.47], ['p4', 10], ['s1', 5], ['s2', 2], ['s3', 1], ['s4', .27], ['s5', .1], ['x1', 2], ['x2', .4], ['x3', .1]],
  s5: [['p3', 16.53], ['p4', 40], ['s1', 20], ['s2', 8], ['s3', 4], ['s4', 1.07], ['s5', .4], ['x1', 8], ['x2', 1.6], ['x3', .4]],
  g15: [['s1', 55], ['s2', 20], ['s3', 8], ['s4', 2], ['s5', .5], ['x1', 11], ['x2', 3], ['x3', .5]],
  g69: [['s2', 40], ['s3', 25], ['s4', 10], ['s5', 2], ['x1', 15], ['x2', 6], ['x3', 2]],
  g10: [['s3', 25], ['s4', 20], ['s5', 19], ['x1', 10], ['x2', 7], ['x3', 19]]
};
const GOD_CHANCE = .002;
const ORDER = ['p1', 'p2', 'p3', 'p4', 's1', 's2', 's3', 's4', 's5', 'x1', 'x2', 'x3'];
const TIER = { p1: 0, p2: 0, p3: 1, p4: 1, s1: 2, s2: 2, s3: 2, x1: 2, s4: 3, x2: 3, s5: 4, x3: 4 };
const GLOW = { p3: '#69bcff', p4: '#c6ccff', s1: '#ffd66b', s2: '#ffd66b', s3: '#ffd66b', s4: '#ffcf5a', s5: '#ffc93d', x1: 'rb', x2: 'rb', x3: 'rb' };

/* ---------- Spieler & Speicherstand (pro Benutzername, auf diesem Gerät) ---------- */
const ls = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { toast('Speichern nicht möglich'); return false; } }
};
try { localStorage.removeItem('tcg.g1.save'); } catch { /* alter Spielstand (vor Benutzernamen) wird verworfen */ }
const meta = () => ({ cur: null, users: [], ...(ls.get(ROOT) || {}) });
const fresh = (name, gift) => ({ v: 2, name, col: {}, packs: { n: MAXP, t: Date.now() }, bonus: gift ? GIFT : 0, opened: 0, god: 0, set: { sfx: true, test: false, demo: null } });
let S = null;
const save = () => { if (S) ls.set(UKEY(S.name), S); };
function login(name) {
  const m = meta(), known = m.users.find(u => u.toLowerCase() === name.toLowerCase());
  let isNew = false;
  S = known ? ls.get(UKEY(known)) : null;
  if (!S) { S = fresh(known || name, !known); isNew = true; }
  S.set = { sfx: true, test: false, demo: null, ...S.set }; S.bonus = S.bonus || 0;
  if (!known) m.users.push(name);
  m.cur = S.name; ls.set(ROOT, m); save();
  SFX.on = S.set.sfx;
  return isNew;
}
let cards = [], byRar = {};
let PACK = { name: 'GEN 1', subtitle: 'Booster · 5 Karten', cover: null, back: null };
const demoOn = () => S.set.demo === null ? !cards.some(T.hasOwn) : S.set.demo;

/* ---------- Pack-Timer: alle 12 h ein Pack, max. 2 ---------- */
function tick() {
  const p = S.packs, now = Date.now();
  if (p.n >= MAXP) { p.t = now; return; }
  const gained = Math.floor((now - p.t) / PERIOD);
  if (gained > 0) { p.n = Math.min(MAXP, p.n + gained); p.t = p.n >= MAXP ? now : p.t + gained * PERIOD; save(); }
}
const avail = () => S.set.test ? Infinity : (tick(), S.packs.n + S.bonus);
function usePack() {
  if (S.set.test) return true;
  tick();
  if (S.packs.n > 0) { if (S.packs.n >= MAXP) S.packs.t = Date.now(); S.packs.n--; save(); return true; }
  if (S.bonus > 0) { S.bonus--; save(); return true; }
  return false;
}

/* ---------- Ziehen ---------- */
function pick(table) {
  let r = Math.random() * table.reduce((a, [, w]) => a + w, 0);
  for (const [k, w] of table) { if ((r -= w) <= 0) return k; }
  return table[table.length - 1][0];
}
function cardOf(rar) {
  let i = ORDER.indexOf(rar);
  for (let d = 0; d < ORDER.length; d++) for (const j of [i - d, i + d]) {
    const pool = byRar[ORDER[j]]; if (pool && pool.length) return pool[Math.floor(Math.random() * pool.length)];
  }
  return cards[0];
}
function roll() {
  const f = window.__force; // nur zum Testen
  const god = f?.god ?? Math.random() < GOD_CHANCE;
  let rars;
  if (f?.rar) rars = f.rar;
  else if (god) rars = [...Array(5)].map(() => pick(RATES.g15)).concat([...Array(4)].map(() => pick(RATES.g69)), [pick(RATES.g10)]);
  else rars = [pick(RATES.s13), pick(RATES.s13), pick(RATES.s13), pick(RATES.s4), pick(RATES.s5)];
  const pulls = rars.map(r => { const c = cardOf(r); const isNew = !(S.col[c.id] > 0); S.col[c.id] = (S.col[c.id] || 0) + 1; return { c, isNew }; });
  S.opened++; if (god) S.god++; save();
  return { god, pulls };
}

/* ---------- Hilfen ---------- */
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2400); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const draw = (c, cls = '') => { const v = T.demoView(c, demoOn()); return T.render(c, { img: v.img, fx: v.fx, cls }); };
const rarName = c => `${T.DNAME[T.design(c)]} · ${T.RAR[c.rarity].label}`;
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
function packHTML(cls = '') {
  const cov = PACK.cover ? T.esc(PACK.cover) : '';
  const parts = String(PACK.name || '').trim().split(/\s+/);
  const small = parts.length > 1 ? parts.slice(0, -1).join(' ') : '', big = parts[parts.length - 1] || '';
  const body = cov
    ? `<img class="p-cov" src="${cov}" alt="" draggable="false" style="top:-14.94%;height:114.94%"><div class="p-foil"></div><div class="p-glare"></div>`
    : `<div class="p-foil"></div><div class="p-art"><img src="demo/creature.svg" alt="" draggable="false"></div>
       <div class="p-logo">${small ? `<span class="p-gen">${T.esc(small)}</span>` : ''}<span class="p-one"${big.length > 3 ? ' style="font-size:' + Math.max(12, 34 - (big.length - 2) * 4) + 'cqw"' : ''}>${T.esc(big)}</span></div>
       <div class="p-sub">${T.esc(PACK.subtitle || '')}</div><div class="p-glare"></div>`;
  const top = cov ? `<img class="p-cov" src="${cov}" alt="" draggable="false" style="top:0;height:769.2%">` : '';
  return `<div class="pack ${cov ? 'has-cover' : ''} ${cls}"><div class="p-rot">
    <div class="p-body">${body}</div>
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
  const test = S.set.test, n = test ? MAXP : (tick(), S.packs.n), bonus = S.bonus;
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
  const own = cards.filter(c => S.col[c.id] > 0).length;
  $('#stats').textContent = `Sammlung ${own} / ${cards.length} · ${S.opened} Packs geöffnet`;
}
function mountHomePack() {
  $('#homePack').innerHTML = packHTML('idle-bob');
  const p = $('#homePack .pack'); T.tilt(p, { idle: true, strength: .6 });
  p.addEventListener('click', () => { if (!$('#openBtn').disabled) startOpen(); });
}

/* ---------- Album ---------- */
let albFilter = 'all';
const AF = [['all', 'Alle'], ['own', 'Gesammelt'], ['miss', 'Fehlt'], ['p', '◆ Punkte'], ['s', '★ Sterne'], ['x', '✦ Shiny']];
function renderAlbum() {
  const own = cards.filter(c => S.col[c.id] > 0), pct = cards.length ? Math.floor(own.length / cards.length * 100) : 0;
  $('#albRing').style.setProperty('--p', pct); $('#albPct').textContent = pct + ' %';
  $('#albSum').textContent = `${own.length} von ${cards.length} Karten gesammelt`;
  const lad = [['p', 'Punkte', 'linear-gradient(90deg,#bfc6d6,#fff)'], ['s', 'Sterne', 'linear-gradient(90deg,#e2a93a,#fff0b0)'], ['x', 'Shiny', 'linear-gradient(90deg,#ff6fae,#ffd36b,#6dffb0,#5fd2ff,#9b7bff)']];
  $('#albLad').innerHTML = lad.map(([k, l, c]) => {
    const all = cards.filter(x => x.rarity[0] === k), got = all.filter(x => S.col[x.id] > 0).length;
    return `<div class="lad"><span>${l}</span><span class="bar"><b style="--w:${all.length ? got / all.length * 100 : 0}%;--c:${c}"></b></span><span>${got}/${all.length}</span></div>`;
  }).join('');
  $('#albChips').innerHTML = AF.map(([k, l]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${k === albFilter}">${l}</button>`).join('');
  const list = cards.filter(c => albFilter === 'all' || (albFilter === 'own' ? S.col[c.id] > 0 : albFilter === 'miss' ? !(S.col[c.id] > 0) : c.rarity[0] === albFilter));
  const sym = r => { const R = T.RAR[r]; return (R.lad === 'p' ? '◆' : R.lad === 's' ? '★' : '✦').repeat(R.n); };
  $('#albGrid').innerHTML = list.map(c => S.col[c.id] > 0
    ? `<button class="slotc" type="button" data-id="${c.id}" aria-label="${T.esc(cname(c))} ansehen">${draw(c, 'mini')}${S.col[c.id] > 1 ? `<span class="cnt">×${S.col[c.id]}</span>` : ''}</button>`
    : `<div class="slotc"><div class="miss"><span class="q">?</span><span class="mn">${T.pad(c.id)}</span><span class="mr">${sym(c.rarity)}</span></div></div>`).join('')
    || '<p style="color:var(--mut)">Hier ist noch nichts.</p>';
}

/* ---------- Karte groß ---------- */
function openViewer(id) {
  const c = cards.find(x => x.id === id); if (!c) return;
  $('#vStage').innerHTML = draw(c, 'gyro'); T.tilt($('#vStage .card'), { idle: true });
  $('#vName').textContent = cname(c);
  $('#vMeta').textContent = `Nr. ${T.pad(c.id)} · ${rarName(c)} · ${S.col[c.id] || 0}× gesammelt`;
  $('#viewer').hidden = false;
}

/* ---------- Pack Opening ---------- */
let OP = null;
const op = $('#op'), stage = $('#opStage'), info = $('#opInfo');
function setInfo(html) { info.innerHTML = html; }
function flash() { const f = op.querySelector('.op-flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
function shake() { stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake'); }
function center() { const r = stage.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }

function startOpen() {
  if (OP) return;
  SFX.unlock();
  if (!usePack()) { toast('Gerade kein Pack verfügbar'); return; }
  OP = { ...roll(), i: 0, phase: 'tear' };
  op.hidden = false; op.className = 'op' + (OP.god ? ' god' : '');
  $('#opCount').textContent = ''; $('#opSkip').hidden = true;
  stage.innerHTML = packHTML();
  setInfo('<span class="hint">Zum Öffnen über die obere Kante wischen</span><br><button class="tearbtn" type="button" id="tearBtn">Aufreißen</button>');
  SFX.play('whoosh');
  const pack = stage.querySelector('.pack');
  pack.animate([{ transform: 'translateY(40vh) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.9,.3,1.15)' });
  T.tilt(pack, { idle: true, strength: .45 });
  bindTear(pack);
  $('#tearBtn').addEventListener('click', e => { e.stopPropagation(); autoTear(pack); });
  renderHome();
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
  OP.phase = 'cards'; $('#opSkip').hidden = false;
  showCard();
}
function showCard() {
  const p = OP.pulls[OP.i];
  OP.revealed = false;
  $('#opCount').textContent = `${OP.i + 1} / ${OP.pulls.length}`;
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
    else if (t === 4) { SFX.play('reveal4'); FX.burst(x, y, { n: 140, pal, speed: 18 }); setTimeout(() => FX.rain(pal, 70), 250); }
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
  op.classList.remove('dim', 'dim2', 'rays');
  const best = OP.pulls.reduce((a, p) => Math.max(a, TIER[p.c.rarity]), 0);
  const left = avail();
  stage.innerHTML = `<div class="sum ${OP.pulls.length > 5 ? 'ten' : ''}">${OP.pulls.map((p, i) =>
    `<button class="si" type="button" data-id="${p.c.id}" style="--i:${i}" aria-label="${T.esc(cname(p.c))} ansehen">${draw(p.c, 'mini')}${p.isNew ? '<span class="newb">NEU</span>' : ''}</button>`).join('')}</div>`;
  const nNew = OP.pulls.filter(p => p.isNew).length;
  setInfo(`<span class="rl">${nNew ? `${nNew} neue Karte${nNew > 1 ? 'n' : ''} im Album` : 'Keine neuen Karten diesmal'}</span>
    <div class="sumbar"><button class="btn prime" type="button" id="doneBtn">Fertig</button>${left > 0 ? '<button class="btn" type="button" id="againBtn">Nächstes Pack</button>' : ''}</div>`);
  if (best >= 2) SFX.play('reveal2');
}
function closeOpen() { op.hidden = true; stage.innerHTML = ''; OP = null; FX.clear(); renderHome(); if (!$('#v-album').hidden) renderAlbum(); }
async function skipAll() {
  if (!OP || OP.phase !== 'cards' || OP.busy) return;
  summary();
}

/* Eingaben im Opening */
let down = null;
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
  else if (e.target.closest('#opSkip')) skipAll();
  else { const si = e.target.closest('.si'); if (si) openViewer(+si.dataset.id); }
});

/* ---------- Navigation & Einstellungen ---------- */
document.querySelector('.tabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  SFX.unlock(); SFX.play('tap');
  document.querySelectorAll('.tabs button').forEach(x => x.toggleAttribute('aria-current', x === b));
  document.querySelectorAll('.tabs button[aria-current]').forEach(x => x.setAttribute('aria-current', 'page'));
  $('#v-home').hidden = b.dataset.v !== 'home'; $('#v-album').hidden = b.dataset.v !== 'album';
  if (b.dataset.v === 'album') renderAlbum(); else renderHome();
  scrollTo(0, 0);
});
$('#albChips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; albFilter = b.dataset.f; renderAlbum(); });
$('#albGrid').addEventListener('click', e => { const b = e.target.closest('button.slotc'); if (b) openViewer(+b.dataset.id); });
$('#openBtn').addEventListener('click', startOpen);
document.querySelectorAll('.sheet').forEach(sh => sh.addEventListener('click', e => { if (e.target.closest('[data-close]')) sh.hidden = true; }));
$('#setBtn').addEventListener('click', () => {
  $('#optSfx').checked = S.set.sfx; $('#optTest').checked = S.set.test; $('#optDemo').checked = demoOn();
  $('#whoName').textContent = S.name;
  $('#settings').hidden = false;
});
$('#optSfx').addEventListener('change', e => { S.set.sfx = SFX.on = e.target.checked; save(); });
$('#optTest').addEventListener('change', e => {
  if (!e.target.checked) { S.set.test = false; save(); renderHome(); return; }
  e.target.checked = false; // erst nach richtigem Passwort
  $('#pwIn').value = ''; $('#pwErr').textContent = ''; $('#pwSheet').hidden = false; setTimeout(() => $('#pwIn').focus(), 50);
});
$('#pwForm').addEventListener('submit', e => {
  e.preventDefault();
  if (sha256($('#pwIn').value) !== TEST_HASH) { $('#pwErr').textContent = 'Falsches Passwort'; $('#pwIn').select(); return; }
  S.set.test = true; save(); $('#optTest').checked = true; $('#pwSheet').hidden = true; renderHome(); toast('Testmodus an');
});
$('#optDemo').addEventListener('change', e => { S.set.demo = e.target.checked; save(); renderHome(); renderAlbum(); });
$('#optGyro').addEventListener('click', async () => {
  try { await T.enableGyro(); toast('Bewegungssensor aktiv'); } catch { toast('Nicht verfügbar – in der Web-App auf dem iPhone erlauben'); }
});
$('#expBtn').addEventListener('click', async () => {
  const txt = JSON.stringify(S); $('#saveTxt').value = txt;
  try { await navigator.clipboard.writeText(txt); toast('Spielstand kopiert'); } catch { $('#saveTxt').select(); toast('Text markiert – jetzt kopieren'); }
});
$('#impBtn').addEventListener('click', () => {
  try { const v = JSON.parse($('#saveTxt').value); if (!v || typeof v.col !== 'object') throw 0; S = { ...fresh(S.name, false), ...v, name: S.name, set: { ...S.set, test: false } }; save(); renderHome(); renderAlbum(); toast('Spielstand geladen'); }
  catch { toast('Das ist kein gültiger Spielstand'); }
});
let resArm = 0;
$('#resBtn').addEventListener('click', e => {
  if (Date.now() - resArm > 3000) { resArm = Date.now(); e.target.textContent = 'Wirklich? Nochmal tippen'; setTimeout(() => e.target.textContent = 'Zurücksetzen', 3000); return; }
  S = fresh(S.name, false); save(); renderHome(); renderAlbum(); e.target.textContent = 'Zurücksetzen'; toast('Spielstand zurückgesetzt');
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.sheet').forEach(s => s.hidden = true); });

/* ---------- Anmelden mit Benutzernamen ---------- */
let started = false;
function startGame() {
  $('#login').hidden = true;
  if (!started) { started = true; mountHomePack(); setInterval(() => { if (S && !$('#v-home').hidden && !OP) renderHome(); }, 1000); }
  renderHome(); if (!$('#v-album').hidden) renderAlbum();
}
function showLogin(first) {
  const m = meta();
  $('#lgUsers').innerHTML = m.users.length ? `<p class="lg-h">Auf diesem Gerät</p>` + m.users.map(u =>
    `<button class="lg-u" type="button" data-u="${T.esc(u)}"><span class="av">${T.esc([...u][0].toUpperCase())}</span><span>${T.esc(u)}</span>${S && S.name === u ? '<small>aktiv</small>' : ''}</button>`).join('') : '';
  $('#lgBack').hidden = first || !S;
  $('#lgIn').value = ''; $('#lgErr').textContent = '';
  $('#login').hidden = false; $('#settings').hidden = true;
  if (!m.users.length) setTimeout(() => $('#lgIn').focus(), 300);
}
function enter(name) {
  name = name.trim().replace(/\s+/g, ' ');
  if ([...name].length < 2 || [...name].length > 16) { $('#lgErr').textContent = 'Der Name muss 2 bis 16 Zeichen haben'; return; }
  if (!/^[\p{L}\p{N} _.\-]+$/u.test(name)) { $('#lgErr').textContent = 'Bitte nur Buchstaben, Zahlen, Leerzeichen, _ . -'; return; }
  SFX.unlock(); SFX.play('tap');
  const isNew = login(name);
  startGame();
  if (isNew) showGift();
}
function showGift() {
  $('#giftPack').innerHTML = packHTML('idle-bob');
  T.tilt($('#giftPack .pack'), { idle: true, strength: .5 });
  $('#giftName').textContent = S.name;
  $('#gift').hidden = false; SFX.play('reveal3');
  const r = $('#giftPack').getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, { n: 90, pal: 'gold', speed: 12 });
}
$('#lgForm').addEventListener('submit', e => { e.preventDefault(); enter($('#lgIn').value); });
$('#lgUsers').addEventListener('click', e => { const b = e.target.closest('[data-u]'); if (b) enter(b.dataset.u); });
$('#lgBack').addEventListener('click', () => { $('#login').hidden = true; });
$('#switchBtn').addEventListener('click', () => showLogin(false));
$('#giftBtn').addEventListener('click', () => { $('#gift').hidden = true; $('#giftPack').innerHTML = ''; FX.clear(); renderHome(); });

/* SHA-256 (für das Testmodus-Passwort, ohne Internet) */
function sha256(str) {
  const K = [], H = [], isP = n => { for (let f = 2; f * f <= n; f++) if (n % f === 0) return false; return true; };
  for (let n = 2, i = 0; i < 64; n++) if (isP(n)) { if (i < 8) H[i] = (Math.pow(n, 1 / 2) * 2 ** 32) | 0; K[i++] = (Math.pow(n, 1 / 3) * 2 ** 32) | 0; }
  const b = new TextEncoder().encode(str), l = b.length, w = new Uint8Array(((l + 9 + 63) >> 6) << 6);
  w.set(b); w[l] = 0x80; const dv = new DataView(w.buffer); dv.setUint32(w.length - 4, l * 8);
  const W = new Int32Array(64), rr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < w.length; o += 64) {
    for (let i = 0; i < 16; i++) W[i] = dv.getInt32(o + i * 4);
    for (let i = 16; i < 64; i++) { const a = W[i - 15], c = W[i - 2]; W[i] = (W[i - 16] + (rr(a, 7) ^ rr(a, 18) ^ (a >>> 3)) + W[i - 7] + (rr(c, 17) ^ rr(c, 19) ^ (c >>> 10))) | 0; }
    let [a, bb, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
      const t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
    }
    [a, bb, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
  }
  return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

/* ---------- Start ---------- */
(async () => {
  T.textures(); clipPaths();
  await T.loadTypes();
  try { cards = (await (await fetch('data/cards.json', { cache: 'no-store' })).json()).cards; }
  catch { toast('Kartendaten konnten nicht geladen werden'); return; }
  try { const r = await fetch('data/pack.json', { cache: 'no-store' }); if (r.ok) PACK = { ...PACK, ...(await r.json()) }; } catch { /* Standard-Pack */ }
  byRar = {}; cards.forEach(c => (byRar[c.rarity] ||= []).push(c));
  const m = meta(), last = m.cur && m.users.includes(m.cur) ? m.cur : null;
  if (last) { login(last); startGame(); } else showLogin(true);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
}
