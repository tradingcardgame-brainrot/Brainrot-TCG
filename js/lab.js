/* Karten-Labor: zeigt alle Designs und alle Karten, prüft Bilder, Regler für Einstellungen */
{
const $ = s => document.querySelector(s);
const T = window.TCG;
let cards = [], demo = true, filter = 'all', current = null;
const status = new Map(); // id -> {level, msgs}

const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2200); };
const hasOwn = T.hasOwn;

const view = c => T.demoView(c, demo);
/* Leistung (ab 1.23): unsichtbare Karten pausieren ihr Kippen; im Raster kleine Bilder (artworks/mini) und erst zeichnen, wenn in der Nähe */
window.TILT_SLEEP = true;
let MINI = new Set(); fetch('data/lqip.json').then(r => r.json()).then(d => { MINI = new Set(d.m || []); }).catch(() => {});
const miniOf = src => { const m = /([^/]+?)\.(?:webp|jpe?g|png)(?:\?.*)?$/i.exec(src || ''); return m && MINI.has(m[1]) ? `artworks/mini/${m[1]}.webp` : src; };
const draw = (c, cls) => {
  const v = view(c); let img = v.img;
  if (cls === 'mini' && img) { img = { ...img }; ['art', 'bg', 'cut'].forEach(k => { if (img[k]) img[k] = miniOf(img[k]); }); img.o = { lazy: true }; }
  /* 15.12.2026: Vorschau „Alle Designs“ mit den kleinen Bildern (640 px) statt der großen Artworks – die großen belegen je ~9 MB Speicher → iPhone-Absturz */
  if (cls === 'show' && img && c.img && c.img.t && img === c.img) img = { ...img, ...c.img.t };
  return T.render(c, { img, fx: v.fx, cls });
};
/* Raster: Karten erst bauen, wenn sie in die Nähe kommen, und weit weg wieder abbauen (15.12.2026, Speicher auf dem iPhone) */
const cellIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
  const b = e.target, has = b.querySelector('.card');
  if (!e.isIntersecting) { if (has) { has.remove(); b.classList.add('lazy'); } return; }
  const c = cards.find(x => x.id === +b.dataset.id);
  if (c && !has) { b.insertAdjacentHTML('afterbegin', draw(c, 'mini')); b.classList.remove('lazy'); }
}), { rootMargin: '900px 0px' }) : null;

/* ---------- Bildprüfung ---------- */
function loadImg(src) {
  return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}
function edgeAlpha(img) {
  const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, 48, 48);
  try {
    const d = x.getImageData(0, 0, 48, 48).data; let max = 0;
    for (let i = 0; i < 48; i++) for (const [px, py] of [[i, 0], [i, 47], [0, i], [47, i]]) max = Math.max(max, d[(py * 48 + px) * 4 + 3]);
    return max;
  } catch { return -1; }
}
async function check(c) {
  const msgs = [], d = T.design(c), L = T.LAYOUT[d], need = T.NEEDS[L];
  if (!hasOwn(c)) return { level: 'none', msgs: [['none', 'Noch kein Artwork eingesetzt.']] };
  for (const k of ['art', 'bg', 'cut']) {
    const src = c.img[k]; if (!src) continue;
    const im = await loadImg(src);
    if (!im) { msgs.push(['err', `Datei nicht gefunden: ${src}`]); continue; }
    const ratio = im.naturalWidth / im.naturalHeight, want = need[k];
    if (want && Math.abs(ratio - want) / want > .04) msgs.push(['warn', `${k}: Seitenverhältnis ${ratio.toFixed(2)}, erwartet ${want.toFixed(2)} (${im.naturalWidth}×${im.naturalHeight}).`]);
    if (Math.max(im.naturalWidth, im.naturalHeight) < 1000) msgs.push(['warn', `${k}: nur ${im.naturalWidth}×${im.naturalHeight} Pixel, mindestens 1000 an der langen Seite empfohlen.`]);
    if (k === 'cut') { const a = edgeAlpha(im); if (a > 24) msgs.push(['err', 'Freisteller hat keinen transparenten Rand – Hintergrund nicht entfernt.']); }
  }
  if (T.WANTS_CUT.has(d) && !c.img.cut) msgs.push(['warn', `${T.DNAME[d]} braucht einen Freisteller (cut) für den vollen Effekt.`]);
  if (L !== 'win' && !c.img.bg && !c.img.art && d !== 'gold' && d !== 'rainbow') msgs.push(['warn', 'Kein Hintergrundbild (bg) – die Szene bleibt leer.']);
  const level = msgs.some(m => m[0] === 'err') ? 'err' : msgs.length ? 'warn' : 'ok';
  if (level === 'ok') msgs.push(['ok', 'Alle Bilder in Ordnung.']);
  return { level, msgs };
}
async function checkAll() {
  for (const c of cards) status.set(c.id, await check(c));
  const n = { ok: 0, warn: 0, err: 0, none: 0 }; status.forEach(s => n[s.level]++);
  const withArt = 162 - n.none;
  $('#check').textContent = `${withArt} von 162 mit Artwork · ${n.ok} in Ordnung · ${n.warn} Hinweise · ${n.err} Fehler`;
  document.querySelectorAll('.cell').forEach(el => { const s = status.get(+el.dataset.id); el.querySelector('.dot').className = 'dot ' + (s ? s.level : ''); });
  if (filter === 'issues') renderGrid();
}

/* ---------- Ansicht ---------- */
const FILTERS = [['all', 'Alle'], ['issues', 'Mit Problemen'], ['p1', '◆'], ['p2', '◆◆'], ['p3', '◆◆◆'], ['p4', '◆◆◆◆'], ['s1', '★'], ['s2', '★★'], ['s3', '★★★'], ['s4', '★★★★'], ['s5', '★★★★★'], ['x1', '✦'], ['x2', '✦✦'], ['x3', '✦✦✦']];
function renderChips() {
  $('#chips').innerHTML = FILTERS.map(([k, l]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${k === filter}">${l}</button>`).join('');
}
let railIO = null;
function renderRail() {
  const seen = new Set(), picks = [];
  for (const c of cards) { const d = T.design(c); if (!seen.has(d)) { seen.add(d); picks.push(c); } }
  /* 15.12.2026: große Design-Karten erst bauen, wenn sie ins Bild kommen (vorher wurden alle ~35 auf einmal aufgebaut → Ruckeln beim Öffnen) */
  $('#rail').innerHTML = picks.map(c => {
    const d = T.design(c);
    return `<figure class="slot lazy" data-id="${c.id}" style="margin:0"><div class="slot-ph"></div><figcaption><b>${T.DNAME[d]}</b><small>${T.RAR[c.rarity].label} · Nr. ${T.pad(c.id)}</small></figcaption></figure>`;
  }).join('');
  /* 15.12.2026: Vorschau-Karten stehen still (kein Kippen, keine Animationen, siehe lab.css) und werden wieder abgebaut, sobald sie aus dem Bild sind */
  const mount = fig => {
    if (!fig.classList.contains('lazy')) return; fig.classList.remove('lazy');
    const c = cards.find(x => x.id === +fig.dataset.id); if (!c) return;
    fig.querySelector('.slot-ph').outerHTML = draw(c, 'show');
    const el = fig.querySelector('.card'); el.addEventListener('click', () => open(+el.dataset.id));
  };
  const unmount = fig => {
    if (fig.classList.contains('lazy')) return; const el = fig.querySelector('.card'); if (!el) return;
    el.outerHTML = '<div class="slot-ph"></div>'; fig.classList.add('lazy');
  };
  if ('IntersectionObserver' in window) {
    railIO && railIO.disconnect();
    railIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) mount(e.target); else unmount(e.target); }), { root: $('#rail'), rootMargin: '0px 120px' });
    $('#rail').querySelectorAll('.slot').forEach(el => railIO.observe(el));
  } else $('#rail').querySelectorAll('.slot').forEach(mount);
}
function renderGrid() {
  const list = cards.filter(c => filter === 'all' ? true : filter === 'issues' ? ['warn', 'err'].includes(status.get(c.id)?.level) : c.rarity === filter);
  $('#grid').innerHTML = list.length ? list.map(c => {
    const s = status.get(c.id);
    return `<button class="cell${cellIO ? ' lazy' : ''}" type="button" data-id="${c.id}" aria-label="Karte ${T.pad(c.id)} öffnen">${cellIO ? '' : draw(c, 'mini')}<span class="lbl"><span>${T.pad(c.id)} · ${T.DNAME[T.design(c)]}</span><i class="dot ${s ? s.level : ''}"></i></span></button>`;
  }).join('') : `<p style="color:var(--mut)">Keine Karten in diesem Filter.</p>`;
  if (cellIO) { cellIO.disconnect(); document.querySelectorAll('#grid .cell.lazy').forEach(b => cellIO.observe(b)); }
}

/* ---------- Detailblatt ---------- */
const SL = [
  ['Bild', [['art.z', 'Zoom', .4, 3, .01], ['art.x', 'Links/rechts', -60, 60, .5], ['art.y', 'Hoch/runter', -60, 60, .5]]],
  ['Freisteller', [['cut.z', 'Zoom', .3, 3, .01], ['cut.x', 'Links/rechts', -60, 60, .5], ['cut.y', 'Hoch/runter', -60, 60, .5]]],
  ['Hintergrund', [['bg.z', 'Zoom', .5, 3, .01], ['bg.x', 'Links/rechts', -60, 60, .5], ['bg.y', 'Hoch/runter', -60, 60, .5]]],
  ['Effekte', [['foil', 'Glanz', 0, 2, .05], ['glitter', 'Glitzer', 0, 2, .05], ['depth', 'Tiefe', 0, 2.5, .05]]]
];
const getP = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const setP = (o, p, v) => { const ks = p.split('.'); let a = o; ks.slice(0, -1).forEach(k => a = a[k] ??= {}); a[ks.at(-1)] = v; };
function stageDraw() {
  const c = current, st = $('#vStage');
  st.innerHTML = draw(c, 'gyro');
  T.tilt(st.querySelector('.card'), { idle: true });
  const cell = document.querySelector(`.cell[data-id="${c.id}"]`);
  if (cell && cell.querySelector('.card')) cell.querySelector('.card').outerHTML = draw(c, 'mini');
}
function open(id) {
  current = cards.find(c => c.id === id); if (!current) return;
  current.fx = T.fxOf(current);
  const c = current, d = T.design(c), s = status.get(c.id) || { msgs: [] };
  $('#vTitle').textContent = `Nr. ${T.pad(c.id)} · ${T.DNAME[d]}`;
  const L = T.LAYOUT[d], need = L === 'win' ? 'art: 1500 × 1000 (3:2)'
    : d === 'gold' ? 'cut: Kreatur als PNG mit transparentem Hintergrund (ca. 1200 × 1200)'
    : d === 'rainbow' ? 'cut: Kreatur als PNG mit transparentem Hintergrund (ca. 1200 × 1200)'
    : 'bg: Szene 1260 × 1760 (63:88) + cut: Kreatur als PNG mit Transparenz';
  $('#vMeta').innerHTML = `<dt>Seltenheit</dt><dd>${T.RAR[c.rarity].label}</dd><dt>Typ</dt><dd>${T.esc((T.TYPES[c.type] || { n: c.type || '–' }).n)}</dd>
    <dt>Bilder</dt><dd>${['art', 'cut', 'cutL', 'cutR', 'bg'].map(k => c.img[k] ? `<code>${T.esc(c.img[k])}</code>` : '').filter(Boolean).join(' ') || '–'}</dd>
    <dt>Format</dt><dd>${need}</dd>`;
  $('#vIssues').innerHTML = s.msgs.map(([l, m]) => `<div class="issue"><i class="dot ${l}"></i><span>${T.esc(m)}</span></div>`).join('');
  const v = view(c).img || {}, use = { Bild: !!v.art, Freisteller: !!v.cut, Hintergrund: !!v.bg, Effekte: true };
  $('#vTune').innerHTML = SL.filter(([h]) => use[h]).map(([h, rows]) => `<h4>${h}</h4>` + rows.map(([p, l, mn, mx, st]) => {
    const v = getP(c.fx, p);
    return `<label class="rowr"><span>${l}</span><input type="range" min="${mn}" max="${mx}" step="${st}" value="${v}" data-p="${p}"><output>${v}</output></label>`;
  }).join('')).join('');
  stageDraw();
  $('#sheet').hidden = false; document.body.style.overflow = 'hidden'; document.body.classList.add('vopen'); // Leiste dahinter anhalten
}
function close() { $('#sheet').hidden = true; document.body.style.overflow = ''; document.body.classList.remove('vopen'); current = null; }

/* ---------- Ereignisse ---------- */
$('#chips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; filter = b.dataset.f; renderChips(); renderGrid(); });
$('#grid').addEventListener('click', e => { const b = e.target.closest('.cell'); if (b) open(+b.dataset.id); });
$('#sheet').addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && current) close(); });
$('#vTune').addEventListener('input', e => {
  const r = e.target.closest('input[type=range]'); if (!r || !current) return;
  const v = Math.round(parseFloat(r.value) * 100) / 100; setP(current.fx, r.dataset.p, v); r.nextElementSibling.textContent = v;
  clearTimeout(stageDraw.h); stageDraw.h = setTimeout(stageDraw, 60);
});
$('#copyBtn').addEventListener('click', async () => {
  if (!current) return;
  const txt = JSON.stringify(current);
  try { await navigator.clipboard.writeText(txt); toast('Eintrag kopiert'); }
  catch { const ta = document.createElement('textarea'); ta.value = txt; document.body.append(ta); ta.select(); try { document.execCommand('copy'); toast('Eintrag kopiert'); } catch { toast('Kopieren nicht möglich'); } ta.remove(); }
});
$('#resetBtn').addEventListener('click', () => { if (!current) return; current.fx = JSON.parse(JSON.stringify(T.FX0)); open(current.id); });
$('#demo').addEventListener('change', e => { demo = e.target.checked; renderRail(); renderGrid(); });
$('#gyroBtn').addEventListener('click', async () => {
  try { await T.enableGyro(); toast('Bewegungssensor aktiv'); }
  catch { toast('Hier gesperrt – funktioniert in der Web-App auf dem iPhone'); }
});

/* ---------- Start ---------- */
(async () => {
  T.textures();
  await T.loadTypes();
  try {
    const r = await fetch('data/cards.json', { cache: 'no-store' });
    cards = (await r.json()).cards;
  } catch { $('#sum').textContent = 'cards.json konnte nicht geladen werden'; return; }
  const ex = cards.filter(hasOwn).length;
  $('#sum').textContent = `Gen 1 · 162 Karten · ${ex} mit Artwork`;
  renderChips(); renderRail(); renderGrid(); checkAll();
})();
}
