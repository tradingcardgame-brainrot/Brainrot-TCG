/* Karten-Editor – läuft komplett lokal, ohne KI. Speichern geht an den lokalen Server (tools/editor/server.py). */
{
const $ = s => document.querySelector(s);
const T = window.TCG;
const SLOT_NAME = { art: 'Bild', cut: 'Freisteller', cutL: 'Freisteller links', cutR: 'Freisteller rechts', bg: 'Hintergrund' };
const isCut = s => s === 'cut' || s === 'cutL' || s === 'cutR'; // 15.12.2026: Trilogie hat 3 Freisteller
const SLOTS = ['art', 'cut', 'cutL', 'cutR', 'bg'];
const SLOTS_FOR = { base: ['art'], holo: ['art'], reverse: ['art'], shiny1: ['art', 'cut'], alt: ['art'],
  ex: ['bg', 'cut'], fullex: ['bg', 'cut'], altex: ['bg', 'cut'], allmacht: ['bg', 'cut'], trio: ['bg', 'cut', 'cutL', 'cutR'], ring: ['bg', 'cut'], riss: ['bg', 'cut'], zeit: ['bg', 'cut'], hoelle: ['bg', 'cut'], meer: ['bg', 'cut'], erde: ['bg', 'cut'], wind: ['bg', 'cut'], elemente: ['bg', 'cut'], usa: ['bg', 'cut'], turbo: ['bg', 'cut'], shiny3: ['bg', 'cut'], rainbow: ['cut'], gold: ['cut'], shiny2: ['cut'] };
const FX0 = () => JSON.parse(JSON.stringify(T.FX0));
let cards = [], cur = -1, draft = null, pend = {}, slot = 'art', dirty = false, filt = 'all', ver = Date.now();
let GENS = [], gen1 = [], curGen = 1; // Gens (15.12.2026): Gen 1 = data/cards.json, ab Gen 2 = data/gens.json

const toast = (m, err) => {
  const t = $('#toast'), dlg = document.querySelector('dialog[open]');
  (dlg || document.body).appendChild(t); // in offenen Fenstern sonst unsichtbar
  t.textContent = m; t.classList.toggle('err', !!err); t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), err ? 4000 : 1800); };
const clone = o => JSON.parse(JSON.stringify(o));
const slotsOf = c => { const s = SLOTS_FOR[T.design(c)] || ['art']; return c.img && c.img.art && !s.includes('art') ? ['art', ...s] : s; };
const formatHint = (c, s) => {
  const L = T.LAYOUT[T.design(c)];
  if (isCut(s)) return s === 'cut' && T.design(c) === 'trio' ? 'Mitte · PNG mit transparentem Hintergrund' : s === 'cut' ? 'PNG mit transparentem Hintergrund' : `${s === 'cutL' ? 'Ansicht nach links gekippt' : 'Ansicht nach rechts gekippt'} · PNG mit Transparenz (leer = Mitte)`;
  if (s === 'bg') return 'Hochformat 1260 × 1760';
  return L === 'win' ? 'Querformat 1500 × 1000' : 'Hochformat 1260 × 1760';
};
const srcOf = (c, s) => pend[s] !== undefined ? pend[s] : (c.img && c.img[s] ? (BE.fresh[c.img[s]] || `${c.img[s]}?v=${ver}`) : null);
const status = c => { const hasImg = c.img && slotsOf(c).some(s => c.img[s]); return hasImg && c.name ? 'done' : (hasImg || c.name) ? 'part' : ''; };
const setDirty = v => { dirty = v; $('#dirty').textContent = v ? '● Nicht gespeichert' : ''; };

/* ---------- Liste ---------- */
const FILT = [['all', 'Alle'], ['empty', 'Leer'], ['done', 'Fertig'], ['p', '◆'], ['s', '★'], ['x', '✦']];
function renderList() {
  $('#chips').innerHTML = FILT.map(([k, l]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${k === filt}">${l}</button>`).join('');
  const sym = r => { const R = T.RAR[r]; return (R.lad === 'p' ? '◆' : R.lad === 's' ? '★' : '✦').repeat(R.n); };
  $('#items').innerHTML = cards.map((c, i) => {
    const st = status(c);
    if (filt === 'empty' && st) return ''; if (filt === 'done' && st !== 'done') return '';
    if ('psx'.includes(filt) && c.rarity[0] !== filt) return '';
    return `<button class="it" type="button" role="option" data-i="${i}" aria-selected="${i === cur}"><span class="no">${T.pad(c.gen ? c.no : c.id)}</span><span class="lnm ${c.name ? '' : 'e'}">${c.name ? T.esc(c.name) : T.DNAME[T.design(c)]}</span><span class="st">${sym(c.rarity)}<i class="dot ${st}"></i></span></button>`;
  }).join('');
  const done = cards.filter(c => status(c) === 'done').length;
  $('#sum').textContent = `${done} von ${cards.length} Karten fertig`;
  const sel = $('#items [aria-selected="true"]'); if (sel) sel.scrollIntoView({ block: 'nearest' });
}

/* ---------- Karte laden ---------- */
function load(i) {
  if (i < 0 || i >= cards.length) return;
  if (dirty && !confirm('Die aktuelle Karte ist nicht gespeichert. Änderungen verwerfen?')) return;
  cur = i; draft = clone(cards[i]); draft.fx = T.fxOf(draft); draft.attacks = (draft.attacks || []).slice(0, 2);
  while (draft.attacks.length < 2) draft.attacks.push({ name: '', cost: [], dmg: '' });
  pend = {}; slot = slotsOf(draft)[0]; setDirty(false);
  fillForm(); renderStage(); renderList();
}

/* ---------- Vorschau ---------- */
function imgSet() { const o = {}; SLOTS.forEach(s => o[s] = srcOf(draft, s)); return o; }
function previewCard() {
  const c = clone(draft);
  c.attacks = c.attacks.filter(a => a.name || a.dmg);
  return c;
}
function renderStage() {
  const st = $('#stage');
  st.innerHTML = T.render(previewCard(), { img: imgSet(), fx: draft.fx, cls: 'ed' });
  const card = st.querySelector('.card');
  if ($('#fxPrev').checked) T.tilt(card, { idle: true });
  else if (card && card.classList.contains('d-trio') && (slot === 'cutL' || slot === 'cutR')) { // Trilogie: beim Bearbeiten die passende Seite zeigen
    if (T.trioView) T.trioView(card, slot === 'cutL' ? -1 : 1); else { card.classList.add(slot === 'cutL' ? 'tq-l' : 'tq-r', 'tq-x'); card.style.setProperty('--px', slot === 'cutL' ? -1 : 1); }
  }
  const slots = slotsOf(draft);
  $('#layerbar').innerHTML = slots.length > 1 ? slots.map(s => `<button class="lb" type="button" data-s="${s}" aria-pressed="${s === slot}" ${srcOf(draft, s) ? '' : 'disabled'}>${SLOT_NAME[s]} bewegen</button>`).join('') : '';
}
function layerEls() {
  const st = $('#stage');
  if (T.design(draft) === 'gold') return [...st.querySelectorAll('.rel-m')];
  if (slot === 'cut') return [...st.querySelectorAll('.L-cut:not(.L-cutL):not(.L-cutR)')];
  return [...st.querySelectorAll(`.L-${slot}`)];
}
function applyFx() {
  const f = draft.fx[slot] || (draft.fx[slot] = FX0()[slot] || { z: 1, x: 0, y: 0 });
  layerEls().forEach(el => { el.style.setProperty('--z', f.z); el.style.setProperty('--ox', f.x); el.style.setProperty('--oy', f.y); });
}

/* Ziehen = verschieben, Scrollen / Trackpad = zoomen */
let drag = null;
const stage = $('#stage');
stage.addEventListener('pointerdown', e => {
  if ($('#fxPrev').checked || !srcOf(draft, slot)) return;
  const el = layerEls()[0]; if (!el) return;
  drag = { x: e.clientX, y: e.clientY, w: el.offsetWidth, h: el.offsetHeight, f: { ...draft.fx[slot] } };
  stage.setPointerCapture(e.pointerId); stage.classList.add('drag');
});
stage.addEventListener('pointermove', e => {
  if (!drag) return;
  const f = draft.fx[slot];
  f.x = Math.round((drag.f.x + (e.clientX - drag.x) / drag.w * 100) * 10) / 10;
  f.y = Math.round((drag.f.y + (e.clientY - drag.y) / drag.h * 100) * 10) / 10;
  applyFx(); setDirty(true);
});
const endDrag = () => { drag = null; stage.classList.remove('drag'); };
stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
function zoomBy(k) {
  if (!srcOf(draft, slot)) return;
  const f = draft.fx[slot]; f.z = Math.min(3, Math.max(.3, Math.round(f.z * k * 1000) / 1000)); applyFx(); setDirty(true);
}
stage.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015))); }, { passive: false });
let gz = 1;
stage.addEventListener('gesturestart', e => { e.preventDefault(); gz = 1; });
stage.addEventListener('gesturechange', e => { e.preventDefault(); zoomBy(e.scale / gz); gz = e.scale; });

/* ---------- Bilder verarbeiten (ohne KI, nur Canvas) ---------- */
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Bild konnte nicht geladen werden')); i.src = src; });
function toCanvas(img, maxSide) {
  const k = Math.min(1, maxSide / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const c = document.createElement('canvas'); c.width = Math.round((img.naturalWidth || img.width) * k); c.height = Math.round((img.naturalHeight || img.height) * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c;
}
function crop(c, x, y, w, h) { const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(c, x, y, w, h, 0, 0, w, h); return o; }
function hasAlpha(c) {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  for (let i = 3; i < d.length; i += 4 * 7) if (d[i] < 245) return true; return false;
}
function trimAlpha(c) {
  const { width: W, height: H } = c, d = c.getContext('2d').getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return c;
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * .03);
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
  return crop(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
}
/* Einfarbige Ränder (weiß, schwarz, …) an allen Seiten abschneiden */
function trimUniform(c, tol = 24) {
  const { width: W, height: H } = c, d = c.getContext('2d').getImageData(0, 0, W, H).data;
  const px = (x, y) => { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
  const near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) + Math.abs(a[3] - b[3]) <= tol * 3;
  const step = Math.max(1, Math.floor(Math.min(W, H) / 300));
  const rowSame = (y, ref) => { for (let x = 0; x < W; x += step) if (!near(px(x, y), ref)) return false; return true; };
  const colSame = (x, ref, a, b) => { for (let y = a; y < b; y += step) if (!near(px(x, y), ref)) return false; return true; };
  let t = 0, b = H - 1, l = 0, r = W - 1;
  const tl = px(0, 0), br = px(W - 1, H - 1);
  while (t < H * .35 && rowSame(t, tl)) t++;
  while (b > H * .65 && rowSame(b, br)) b--;
  while (l < W * .35 && colSame(l, tl, t, b)) l++;
  while (r > W * .65 && colSame(r, br, t, b)) r--;
  if (t === 0 && l === 0 && b === H - 1 && r === W - 1) return null;
  return crop(c, l, t, r - l + 1, b - t + 1);
}
/* Einfarbigen Hintergrund entfernen: von den Rändern aus ähnliche Farben durchsichtig machen */
function removeBg(c, tol = 34) {
  const { width: W, height: H } = c, ctx = c.getContext('2d'), im = ctx.getImageData(0, 0, W, H), d = im.data;
  const border = []; for (let x = 0; x < W; x += 4) border.push([x, 0], [x, H - 1]); for (let y = 0; y < H; y += 4) border.push([0, y], [W - 1, y]);
  const cols = border.map(([x, y]) => { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2]]; });
  const med = k => cols.map(c => c[k]).sort((a, b) => a - b)[cols.length >> 1];
  const ref = [med(0), med(1), med(2)];
  const ok = i => Math.abs(d[i] - ref[0]) + Math.abs(d[i + 1] - ref[1]) + Math.abs(d[i + 2] - ref[2]) <= tol * 3;
  const seen = new Uint8Array(W * H), q = [];
  for (let x = 0; x < W; x++) q.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) q.push(y * W, y * W + W - 1);
  while (q.length) {
    const p = q.pop(); if (seen[p]) continue; seen[p] = 1;
    if (!ok(p * 4)) continue; d[p * 4 + 3] = 0;
    const x = p % W, y = (p / W) | 0;
    if (x > 0) q.push(p - 1); if (x < W - 1) q.push(p + 1); if (y > 0) q.push(p - W); if (y < H - 1) q.push(p + W);
  }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { // weiche Kante
    const p = y * W + x; if (d[p * 4 + 3] === 0) continue;
    if (!d[(p - 1) * 4 + 3] || !d[(p + 1) * 4 + 3] || !d[(p - W) * 4 + 3] || !d[(p + W) * 4 + 3]) d[p * 4 + 3] = Math.round(d[p * 4 + 3] * .55);
  }
  ctx.putImageData(im, 0, 0); return c;
}
const encode = (c, s) => isCut(s) ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .9);

async function importFile(file, s) {
  if (!file || (file.type && !file.type.startsWith('image/'))) { toast('Bitte ein Bild verwenden (PNG, JPG, WebP, HEIC oder Sticker)', true); return; } // 15.12.2026: auch Apple-Sticker/HEIC
  const allowed = slotsOf(draft); if (!allowed.includes(s)) s = allowed.includes(slot) ? slot : allowed[0];
  const url = URL.createObjectURL(file);
  try {
    let im; try { im = await loadImg(url); } catch { throw new Error('Dieses Bildformat kann der Browser nicht öffnen – als PNG oder JPG speichern'); }
    let c = toCanvas(im, isCut(s) ? 1400 : 1800);
    if (isCut(s)) {
      if (hasAlpha(c)) c = trimAlpha(c);
      else toast('Kein transparenter Hintergrund – unten „Hintergrund entfernen“ nutzen', true);
    }
    pend[s] = encode(c, s); draft.fx[s] = FX0()[s]; slot = s;
    setDirty(true); renderSlots(); renderStage();
  } catch (e) { toast(e.message, true); } finally { URL.revokeObjectURL(url); }
}
async function tool(s, kind) {
  const src = srcOf(draft, s); if (!src) return;
  try {
    let c = toCanvas(await loadImg(src), 4000);
    if (kind === 'trim') { const t = isCut(s) && hasAlpha(c) ? trimAlpha(c) : trimUniform(c); if (!t) { toast('Keine einfarbigen Ränder gefunden'); return; } c = t; }
    if (kind === 'bg') { c = trimAlpha(removeBg(c, +($(`#tol-${s}`)?.value || 34))); }
    pend[s] = encode(c, s); setDirty(true); renderSlots(); renderStage(); toast(kind === 'bg' ? 'Hintergrund entfernt' : 'Ränder abgeschnitten');
  } catch (e) { toast(e.message, true); }
}

/* ---------- Formular ---------- */
const typeKeys = () => Object.keys(T.TYPES);
function fillForm() {
  const c = draft, d = T.design(c);
  $('#fTitle').textContent = `${c.gen ? `Gen ${c.gen} · ` : ''}Nr. ${T.pad(c.gen ? c.no : c.id)} · ${T.DNAME[d]}`;
  const des = isDesCard(c), rl = (c.rarity === 'u2' ? 'Mythisch' : T.RAR[c.rarity].label) + (c.lim ? ` · begrenzt: 1 von ${c.lim}` : '');
  $('#fSub').textContent = c.gen || des ? `${rl} · Seltenheit frei wählbar${c.src ? ` · Artwork von Nr. ${T.pad(c.src)}` : ''}` : `${rl} · Seltenheit und Design sind fest`;
  $('#genCtl').hidden = !(c.gen || des);
  if (c.gen || des) {
    $('#fRar').innerHTML = rarOpts(c); $('#fRar').value = c.rarity;
    $('#fDes').value = c.design && (window.TCG_XD || []).includes(c.design) ? c.design : ''; $('#fDes').closest('.fld').hidden = false;
    $('#fFa').checked = !!c.fa; $('#faWrap').hidden = !(c.design && (window.TCG_XD || []).includes(c.design) && c.design !== 'trio') && d !== 'gold';
    $('#fLimOn').checked = !!c.lim; $('#fLim').value = c.lim || 10; $('#fLim').disabled = !c.lim; // Häkchen = begrenzt, sonst unbegrenzt
    $('#genRow').hidden = !c.gen; // „Noch eine Karte“/„Entfernen“ gibt es nur in Gens
  }
  $('#fName').value = c.name || ''; $('#fHp').value = c.hp || ''; $('#fStage').value = c.stage || 'basis';
  $('#fIll').value = c.illustrator || ''; $('#fFlav').value = c.flavor || '';
  $('#flavorFld').hidden = T.LAYOUT[d] !== 'win';
  renderTypes(); renderAtks(); renderSlots();
  [['#fFoil', 'foil'], ['#fGlit', 'glitter'], ['#fDepth', 'depth']].forEach(([id, k]) => { $(id).value = c.fx[k]; $(id).nextElementSibling.textContent = c.fx[k]; });
  fillTint();
}
function fillTint() {
  const d = T.design(draft), rec = T.TINT_FOR[d], t = draft.fx.tint;
  $('#fTint').innerHTML = `<option value="">Kein Filter</option>` + Object.entries(T.TINTS).map(([k, v]) =>
    `<option value="${k}" ${t.f === k ? 'selected' : ''}>${v.n}${k === rec ? ' (passend)' : ''}</option>`).join('');
  $('#tintMatch').textContent = rec && T.TINTS[rec] ? `Passend: ${T.TINTS[rec].n}` : 'Passend: –'; $('#tintMatch').disabled = !(rec && T.TINTS[rec]);
  $('#fTintA').value = t.a; $('#fTintA').nextElementSibling.textContent = t.a;
  $('#fTintA').disabled = !t.f;
}
function renderTypes() {
  $('#fType').innerHTML = typeKeys().map(t => `<button class="tb" type="button" role="radio" data-t="${t}" aria-checked="${draft.type === t}">${T.ti(t)}${T.TYPES[t].n}</button>`).join('');
}
function renderAtks() {
  $('#atkGrp').innerHTML = '<h3>Attacken</h3>' + draft.attacks.map((a, i) => `<div class="eatk" data-a="${i}">
    <div class="row"><label class="fld"><span>Attacke ${i + 1}</span><input data-k="name" maxlength="32" value="${T.esc(a.name)}" autocomplete="off" placeholder="${i ? 'optional' : 'z. B. Glutstoß'}"></label>
    <label class="fld"><span>Schaden</span><input data-k="dmg" maxlength="5" value="${T.esc(a.dmg)}" autocomplete="off" placeholder="60"></label></div>
    <div class="costrow"><span>Kosten</span><span class="ecost">${a.cost.length ? a.cost.map(t => T.ti(t)).join('') : '–'}</span>
      <span class="costadd">${typeKeys().map(t => `<button type="button" data-add="${t}" title="${T.TYPES[t].n} hinzufügen" aria-label="${T.TYPES[t].n} hinzufügen">${T.ti(t)}</button>`).join('')}</span>
      <button class="btn small" type="button" data-clr>↺</button></div></div>`).join('');
}
function renderSlots() {
  const c = draft;
  $('#slots').innerHTML = slotsOf(c).map(s => {
    const src = srcOf(c, s);
    return `<div class="slot ${s === slot ? 'act' : ''}" data-s="${s}">
      <div class="thumb">${src ? `<img src="${src}" alt="">` : 'leer'}</div>
      <div><b>${SLOT_NAME[s]}</b><small>${formatHint(c, s)}</small>
        <div class="sacts"><button class="btn small" type="button" data-pick="${s}">${src ? 'Ersetzen' : 'Datei wählen'}</button><button class="btn small" type="button" data-paste="${s}" title="Apple-Sticker oder „Motiv kopieren“ einfügen">📋 Einfügen</button>
        ${src ? `<button class="btn small" type="button" data-tool="trim" data-ts="${s}">Ränder abschneiden</button>` : ''}
        ${src && isCut(s) ? `<button class="btn small" type="button" data-tool="bg" data-ts="${s}">Hintergrund entfernen</button>` : ''}
        ${src ? `<button class="btn small" type="button" data-reset="${s}">Position zurück</button><button class="btn small" type="button" data-del="${s}">Entfernen</button>` : ''}</div>
        ${src && isCut(s) ? `<label class="bgtool">Toleranz <input type="range" id="tol-${s}" min="5" max="90" value="34"></label>` : ''}
      </div></div>`;
  }).join('');
}

$('#fName').addEventListener('input', e => { draft.name = e.target.value; setDirty(true); renderStage(); });
$('#fHp').addEventListener('input', e => { draft.hp = e.target.value.replace(/[^0-9]/g, ''); e.target.value = draft.hp; setDirty(true); renderStage(); });
$('#fStage').addEventListener('change', e => { draft.stage = e.target.value; setDirty(true); renderStage(); });
$('#fIll').addEventListener('input', e => { draft.illustrator = e.target.value; setDirty(true); renderStage(); });
$('#fFlav').addEventListener('input', e => { draft.flavor = e.target.value; setDirty(true); renderStage(); });
$('#fType').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; draft.type = b.dataset.t; setDirty(true); renderTypes(); renderStage(); });
[['#fFoil', 'foil'], ['#fGlit', 'glitter'], ['#fDepth', 'depth']].forEach(([id, k]) => $(id).addEventListener('input', e => {
  draft.fx[k] = +e.target.value; e.target.nextElementSibling.textContent = e.target.value; setDirty(true); renderStage();
}));
$('#fTint').addEventListener('change', e => {
  const t = draft.fx.tint; t.f = e.target.value || null; if (t.f && !t.a) t.a = 50; if (!t.f) t.a = 0;
  setDirty(true); fillTint(); renderStage();
});
$('#tintMatch').addEventListener('click', () => {
  const t = draft.fx.tint; t.f = T.TINT_FOR[T.design(draft)]; if (!t.a) t.a = 50;
  setDirty(true); fillTint(); renderStage();
});
$('#fTintA').addEventListener('input', e => { draft.fx.tint.a = +e.target.value; e.target.nextElementSibling.textContent = e.target.value; setDirty(true); renderStage(); });
$('#atkGrp').addEventListener('input', e => {
  const box = e.target.closest('[data-a]'), k = e.target.dataset.k; if (!box || !k) return;
  draft.attacks[+box.dataset.a][k] = e.target.value; setDirty(true); renderStage();
});
$('#atkGrp').addEventListener('click', e => {
  const box = e.target.closest('[data-a]'); if (!box) return; const a = draft.attacks[+box.dataset.a];
  const add = e.target.closest('[data-add]'); if (add) { if (a.cost.length < 5) a.cost.push(add.dataset.add); }
  else if (e.target.closest('[data-clr]')) a.cost = []; else return;
  setDirty(true); renderAtks(); renderStage();
});
let pickSlot = 'art';
$('#slots').addEventListener('click', e => {
  const t = e.target;
  if (t.dataset.pick) { pickSlot = t.dataset.pick; $('#filePick').click(); return; }
  if (t.dataset.paste) { pasteInto(t.dataset.paste); return; }
  if (t.dataset.tool) { tool(t.dataset.ts, t.dataset.tool); return; }
  if (t.dataset.reset) { draft.fx[t.dataset.reset] = FX0()[t.dataset.reset]; setDirty(true); renderStage(); return; }
  if (t.dataset.del) { pend[t.dataset.del] = null; setDirty(true); renderSlots(); renderStage(); return; }
  const sl = t.closest('.slot'); if (sl) { slot = sl.dataset.s; renderSlots(); renderStage(); }
});
$('#filePick').addEventListener('change', e => { importFile(e.target.files[0], pickSlot); e.target.value = ''; });
/* 15.12.2026: Apple-Sticker / „Motiv kopieren“ aus Fotos als Freisteller einfügen (Zwischenablage, PNG mit Transparenz) */
async function pasteInto(s) {
  pickSlot = s;
  if (navigator.clipboard && navigator.clipboard.read) {
    try {
      for (const it of await navigator.clipboard.read()) {
        const ty = it.types.find(t => t.startsWith('image/')); if (!ty) continue;
        const b = await it.getType(ty); await importFile(new File([b], 'sticker', { type: b.type || ty }), s); return;
      }
      toast('In der Zwischenablage ist kein Bild – erst Sticker bzw. Motiv kopieren', true); return;
    } catch (e) { /* kein Zugriff → Einfügefeld */ }
  }
  const box = $('#pasteBox'); box.hidden = false; const f = box.querySelector('[contenteditable]'); f.textContent = ''; f.focus();
}
document.addEventListener('paste', e => {
  const f = [...((e.clipboardData && e.clipboardData.items) || [])].find(i => i.kind === 'file' && i.type.startsWith('image/'));
  if (!f || !draft) return; e.preventDefault();
  const sl = slotsOf(draft), s = !$('#pasteBox').hidden ? pickSlot : isCut(slot) || !sl.some(isCut) ? slot : sl.find(isCut);
  $('#pasteBox').hidden = true; importFile(f.getAsFile(), s);
});
$('#pasteBox [data-x]').addEventListener('click', () => { $('#pasteBox').hidden = true; });
$('#layerbar').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; slot = b.dataset.s; renderSlots(); renderStage(); });
$('#fxPrev').addEventListener('change', () => renderStage());

/* Drag & Drop: auf die Karte oder auf einen Bild-Platz */
const wrap = $('.stagewrap');
['dragenter', 'dragover'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); }));
document.addEventListener('drop', e => e.preventDefault());
wrap.addEventListener('dragover', e => { e.preventDefault(); wrap.classList.add('over'); });
wrap.addEventListener('dragleave', () => wrap.classList.remove('over'));
wrap.addEventListener('drop', e => { e.preventDefault(); wrap.classList.remove('over'); importFile(e.dataTransfer.files[0], slot); });
$('#slots').addEventListener('dragover', e => { const sl = e.target.closest('.slot'); if (!sl) return; e.preventDefault(); sl.classList.add('over'); });
$('#slots').addEventListener('dragleave', e => { const sl = e.target.closest('.slot'); if (sl) sl.classList.remove('over'); });
$('#slots').addEventListener('drop', e => { const sl = e.target.closest('.slot'); if (!sl) return; e.preventDefault(); e.stopPropagation(); importFile(e.dataTransfer.files[0], sl.dataset.s); });

/* ---------- Speichern ---------- */
async function save(goNext) {
  if (!draft) return;
  const card = clone(draft);
  card.attacks = card.attacks.filter(a => a.name.trim()).map(a => ({ name: a.name.trim(), cost: a.cost.length ? a.cost : [card.type], dmg: a.dmg.trim() }));
  card.name = (card.name || '').trim(); delete card.img;
  const images = {}; SLOTS.forEach(s => { images[s] = pend[s] === undefined ? 'keep' : pend[s]; });
  $('#saveBtn').disabled = $('#saveNextBtn').disabled = true;
  try {
    const j = await BE.post('/api/save', { card, images, gen: curGen });
    cards[cur] = j.card; ver = Date.now(); setDirty(false);
    toast(j.queued ? `Gespeichert · Nr. ${T.pad(j.card.gen ? j.card.no : j.card.id)} · noch nicht im Spiel (${j.pending} gesammelt – oben „Ins Spiel übertragen“)` : `Gespeichert · Nr. ${T.pad(j.card.id)}${BE.mode === 'github' ? ' · in 1–10 Min. im Spiel' : ''}`);
    pushUI();
    if (goNext) load(Math.min(cards.length - 1, cur + 1)); else load(cur);
  } catch (e) {
    toast(srvErr(e), true);
  } finally { $('#saveBtn').disabled = $('#saveNextBtn').disabled = false; }
}
$('#saveBtn').addEventListener('click', () => save(false));
$('#saveNextBtn').addEventListener('click', () => save(true));
$('#prevBtn').addEventListener('click', () => load(cur - 1));
$('#nextBtn').addEventListener('click', () => load(cur + 1));
$('#emptyBtn').addEventListener('click', () => { const i = cards.findIndex((c, k) => k > cur && !status(c)); const j = i >= 0 ? i : cards.findIndex(c => !status(c)); if (j >= 0) load(j); else toast('Keine leere Karte mehr'); });
$('#chips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; filt = b.dataset.f; renderList(); });
$('#items').addEventListener('click', e => { const b = e.target.closest('.it'); if (b) load(+b.dataset.i); });
document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range';
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(false); return; }
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); save(true); return; }
  if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); load(cur - 1); return; }
  if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); load(cur + 1); return; }
  if (typing || !draft || !srcOf(draft, slot)) return;
  const st = e.shiftKey ? 5 : .5, f = draft.fx[slot];
  const mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
  if (mv) { e.preventDefault(); f.x = Math.round((f.x + mv[0]) * 10) / 10; f.y = Math.round((f.y + mv[1]) * 10) / 10; applyFx(); setDirty(true); }
  if (e.key === '+' || e.key === '=') zoomBy(1.03);
  if (e.key === '-') zoomBy(1 / 1.03);
});
addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- 16.12.2026: Gesammelte Karten auf einmal ins Spiel übertragen ---------- */
async function pushUI() {
  const b = $('#pushBtn'); if (!b || !BE.pendingCount) return;
  let n = 0; try { n = await BE.pendingCount(); } catch { /* egal */ }
  b.hidden = !n; if (!b.disabled) b.textContent = `⬆︎ ${n} Karte${n === 1 ? '' : 'n'} ins Spiel übertragen`;
}
$('#pushBtn') && $('#pushBtn').addEventListener('click', async () => {
  const b = $('#pushBtn'); if (b.disabled) return;
  if (dirty && !confirm('Die aktuelle Karte ist nicht gespeichert und wird nicht mit übertragen. Trotzdem weiter?')) return;
  b.disabled = true;
  try {
    const r = await BE.flush(t => { b.textContent = t; });
    const fix = c => { if (!c || !c.img) return; for (const k of Object.keys(c.img)) if (r.map[c.img[k]]) c.img[k] = r.map[c.img[k]]; };
    gen1.forEach(fix); GENS.forEach(g => (g.cards || []).forEach(fix)); if (draft) fix(draft);
    ver = Date.now(); renderList(); if (draft) renderStage();
    toast(`${r.n} Karte${r.n === 1 ? '' : 'n'} übertragen · in 1–10 Min. im Spiel`);
  } catch (e) { toast(srvErr(e), true); }
  finally { b.disabled = false; pushUI(); }
});
/* ---------- Fehler verständlich machen ---------- */
const OLD_SRV = 'Der Editor-Server ist noch die alte Version: Terminalfenster schließen und „Karten-Editor.command“ neu starten';
const srvErr = e => /^GitHub/.test(e.message) ? e.message : /fetch|Load failed|NetworkError/i.test(e.message) ? (BE.mode === 'github' ? 'Keine Verbindung – Internet prüfen' : 'Server läuft nicht – Editor über „Karten-Editor.command“ starten')
  : /unbekannt/.test(e.message) ? OLD_SRV : e.message;

/* ---------- Dialoge ---------- */
document.querySelectorAll('.dlg').forEach(d => {
  d.addEventListener('click', e => {
    if (e.target === d || e.target.closest('[data-close]')) {
      if (d._dirty && d._dirty() && !confirm('Nicht gespeicherte Änderungen verwerfen?')) return;
      d.close();
    }
  });
  d.addEventListener('cancel', e => { if (d._dirty && d._dirty() && !confirm('Nicht gespeicherte Änderungen verwerfen?')) e.preventDefault(); });
});
$('#typesDlg').addEventListener('close', async () => { // Verworfene Änderungen zurücknehmen
  if (!TY.dirty) return; TY.setDirty(false); await loadTypesBE(); renderTypes(); renderAtks(); renderStage();
});
$('#genDlg').addEventListener('close', () => { GEN.pend = {}; GEN.setDirty(false); });
const canvasFit = (img, W, H, bg) => { // füllt W×H, mittig zugeschnitten
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); }
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.max(W / iw, H / ih);
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, (W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k); return c;
};

/* ---------- Kartentypen ---------- */
const PALETTE = [
  ['Glut', '#ff7a2e', '#8f1d12'], ['Rubin', '#ff4d6d', '#6e0b25'], ['Rosa', '#ff8ad8', '#7a1a5e'], ['Magenta', '#e04dff', '#4f0f6e'],
  ['Violett', '#a07bff', '#2e1470'], ['Indigo', '#6f7dff', '#1a1f6e'], ['Blau', '#3aa0ff', '#0a2e6e'], ['Cyan', '#3fe0ff', '#06505e'],
  ['Türkis', '#2fe0b5', '#064f40'], ['Grün', '#59cf6c', '#0f4a24'], ['Limette', '#c4f03a', '#3f5a06'], ['Gelb', '#ffd23f', '#8a5a00'],
  ['Gold', '#f2c46b', '#6b4508'], ['Braun', '#c98a52', '#4a2a10'], ['Silber', '#d7deea', '#4a5468'], ['Grau', '#a3a3ad', '#2e2e36'],
  ['Schwarz', '#6b6b78', '#0c0c12'], ['Weiß', '#ffffff', '#8c93a6']
];
const TY = {
  defs: {}, sel: null, dirty: false, fresh: new Set(),
  load() {
    this.defs = {};
    for (const [k, v] of Object.entries(T.TYPES)) if (v.own) this.defs[k] = { n: v.n, a: v.a, b: v.b, g: v.g };
  },
  usedKeys() { const u = {}; cards.forEach(c => { [c.type, ...(c.attacks || []).flatMap(a => a.cost || [])].forEach(k => { if (k) u[k] = (u[k] || 0) + 1; }); }); return u; },
  cardCount(k) { return cards.filter(c => c.type === k || (c.attacks || []).some(a => (a.cost || []).includes(k))).length; },
  setDirty(v) { this.dirty = v; $('#tyDirty').textContent = v ? '● Nicht gespeichert' : ''; },
  slug(n) {
    let k = n.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 28) || 'typ';
    let o = k, i = 2; while (T.BUILTIN.has(o) || this.defs[o]) o = `${k}_${i++}`; return o;
  },
  label: k => k.replace(/_/g, ' ').replace(/\b\p{L}/gu, m => m.toUpperCase()).slice(0, 18),
  render() {
    const used = this.usedKeys(), all = typeKeys();
    const missing = Object.keys(used).filter(k => !T.TYPES[k] && !this.defs[k]);
    const row = (k, d, own) => `<button class="tyi" type="button" data-k="${k}" aria-pressed="${k === this.sel}">${T.ti(k)}<span>${T.esc(d.n)}</span><small>${own ? (used[k] ? (n => `${n} Karte${n === 1 ? '' : 'n'}`)(this.cardCount(k)) : 'eigener Typ') : 'fest'}</small></button>`;
    $('#tyList').innerHTML = '<p class="tyh">Eigene Typen</p>' + (Object.keys(this.defs).map(k => row(k, this.defs[k], true)).join('') || '<p class="tyempty">Noch keine – unten „+ Neuer Typ“.</p>')
      + (missing.length ? '<p class="tyh">In Karten benutzt, aber nicht angelegt</p>' + missing.map(k => `<button class="tyi miss" type="button" data-make="${T.esc(k)}"><span class="ti"></span><span>${T.esc(k)}</span><small>anlegen</small></button>`).join('') : '')
      + '<p class="tyh">Feste Typen</p>' + all.filter(k => T.BUILTIN.has(k)).map(k => row(k, T.TYPES[k], false)).join('');
    const d = this.defs[this.sel];
    if (!d) { $('#tyEdit').innerHTML = '<p class="tyempty big">Links einen eigenen Typ auswählen oder einen neuen anlegen. Feste Typen kann man nicht ändern.</p>'; $('#tyPrev').innerHTML = ''; return; }
    $('#tyEdit').innerHTML = `
      <label class="fld"><span>Name</span><input id="tyName" maxlength="18" value="${T.esc(d.n)}" autocomplete="off"></label>
      <p class="tykey">Kennung: <code>${this.sel}</code> · ${this.cardCount(this.sel)} Karten nutzen diesen Typ</p>
      <div class="fld"><span>Symbol</span><div class="glyphs">${Object.entries(T.GLYPHS).map(([g, [n, p]]) => `<button type="button" data-g="${g}" title="${n}" aria-label="${n}" aria-pressed="${d.g === g}"><svg viewBox="0 0 24 24">${p}</svg></button>`).join('')}</div></div>
      <div class="fld"><span>Kartenfarbe</span><div class="swatches">${PALETTE.map(([n, a, b]) => `<button type="button" data-pa="${a}" data-pb="${b}" title="${n}" aria-label="${n}" aria-pressed="${d.a === a && d.b === b}" style="--a:${a};--b:${b}"></button>`).join('')}</div></div>
      <div class="two"><label class="fld"><span>Hauptfarbe</span><input type="color" id="tyA" value="${d.a}"></label><label class="fld"><span>Dunkelton</span><input type="color" id="tyB" value="${d.b}"></label></div>
      <button class="btn small danger" id="tyDel" type="button">Typ löschen</button>`;
    this.preview();
  },
  preview() {
    const k = this.sel; if (!this.defs[k]) return;
    T.addTypes(this.defs);
    const mk = (id, rarity, extra = {}) => ({ id, rarity, variant: null, type: k, stage: 'basis', name: this.defs[k].n, hp: '120', attacks: [{ name: 'Attacke', cost: [k, k], dmg: '60' }], illustrator: '', flavor: '', img: {}, ...extra });
    $('#tyPrev').innerHTML = `<div class="tpc">${T.render(mk(1, 'p1'))}<span>Standard</span></div><div class="tpc">${T.render(mk(91, 'p4'))}<span>EX</span></div>`;
    $('#tyPrev').querySelectorAll('.card').forEach(c => T.tilt(c, { idle: true, strength: .5 }));
  },
  change(fn) { fn(this.defs[this.sel]); this.setDirty(true); },
  open() { this.load(); this.fresh.clear(); this.setDirty(false); const own = Object.keys(this.defs); this.sel = own[0] || null; this.render(); $('#typesDlg').showModal(); },
  async save() {
    $('#tySave').disabled = true;
    try {
      const j = await BE.post('/api/types', { types: this.defs });
      T.addTypes(j.types); this.load(); this.fresh.clear(); this.setDirty(false); this.render(); renderTypes(); renderAtks(); renderStage(); renderList();
      toast('Kartentypen gespeichert');
    } catch (e) { toast(srvErr(e), true); }
    finally { $('#tySave').disabled = false; }
  }
};
$('#typesDlg')._dirty = () => TY.dirty;
$('#typesBtn').addEventListener('click', () => TY.open());
$('#tySave').addEventListener('click', () => TY.save());
$('#tyNew').addEventListener('click', () => {
  const p = PALETTE[Object.keys(TY.defs).length % PALETTE.length], k = TY.slug('Neuer Typ');
  TY.defs[k] = { n: 'Neuer Typ', a: p[1], b: p[2], g: 'stern' }; TY.fresh.add(k); TY.sel = k; TY.setDirty(true); TY.render(); setTimeout(() => $('#tyName').select(), 30);
});
$('#tyList').addEventListener('click', e => {
  const m = e.target.closest('[data-make]');
  if (m) { const k = m.dataset.make; if (/^[a-z0-9_]{1,32}$/.test(k)) { TY.defs[k] = { n: TY.label(k), a: PALETTE[6][1], b: PALETTE[6][2], g: 'funke' }; TY.sel = k; TY.setDirty(true); TY.render(); } else toast('Diese Kennung ist ungültig (nur a–z, 0–9, _)', true); return; }
  const b = e.target.closest('[data-k]'); if (!b) return;
  if (!TY.defs[b.dataset.k]) { toast('Feste Typen kann man nicht ändern'); return; }
  TY.sel = b.dataset.k; TY.render();
});
$('#tyEdit').addEventListener('input', e => {
  if (e.target.id === 'tyName') {
    TY.change(d => d.n = e.target.value || 'Typ');
    const old = TY.sel, li = $(`#tyList [data-k="${old}"]`);
    if (TY.fresh.has(old)) { // neue Typen: Kennung folgt dem Namen, bis gespeichert wird
      const d = TY.defs[old]; delete TY.defs[old]; TY.fresh.delete(old);
      const k = TY.slug(d.n); TY.defs[k] = d; TY.fresh.add(k); TY.sel = k;
      if (li) li.dataset.k = k; const kc = $('#tyEdit .tykey code'); if (kc) kc.textContent = k;
    }
    if (li) li.querySelector('span:not(.ti)').textContent = d0();
    TY.preview();
  }
  if (e.target.id === 'tyA') { TY.change(d => d.a = e.target.value); TY.preview(); }
  if (e.target.id === 'tyB') { TY.change(d => d.b = e.target.value); TY.preview(); }
});
const d0 = () => TY.defs[TY.sel].n;
$('#tyEdit').addEventListener('click', e => {
  const g = e.target.closest('[data-g]'), sw = e.target.closest('[data-pa]');
  if (g) { TY.change(d => d.g = g.dataset.g); TY.render(); }
  else if (sw) { TY.change(d => { d.a = sw.dataset.pa; d.b = sw.dataset.pb; }); TY.render(); }
  else if (e.target.id === 'tyDel') {
    const n = TY.cardCount(TY.sel);
    if (!confirm(n ? `${n} Karten nutzen diesen Typ. Sie werden dann wie „Normal“ angezeigt, bis du ihnen einen anderen Typ gibst. Löschen?` : 'Typ löschen?')) return;
    delete TY.defs[TY.sel]; TY.sel = Object.keys(TY.defs)[0] || null; TY.setDirty(true); TY.render();
  }
});

/* ---------- Pack-Cover, Kartenrückseite, App-Icon ---------- */
const GEN = {
  pack: {}, pend: {}, dirty: false, g: 1, // g: welche Gen (16.12.2026: auch Gen 2+ – dort Pack-Cover und Gen-Name)
  SPEC: {
    cover: { n: 'Pack-Cover', w: 1000, h: 1667, hint: '3:5 Hochformat · obere 13 % reißen beim Öffnen ab', reset: true },
    promo: { n: 'Promo-Pack-Cover', w: 1000, h: 1667, hint: '3:5 Hochformat · das Pack links auf der Startseite (leer = pinkes Standard-Design)', reset: true },
    back: { n: 'Kartenrückseite', w: 1260, h: 1760, hint: '63:88 wie eine Karte · gilt für alle Karten', reset: true },
    icon: { n: 'App-Icon', w: 512, h: 512, hint: 'Quadratisch, mind. 512 × 512', reset: false },
    sA: { n: 'Slot-Bild 1 (Bronze)', w: 512, h: 512, hint: 'Quadratisch · kleinstes der 3 Bild-Symbole', reset: true },
    sB: { n: 'Slot-Bild 2 (Silber)', w: 512, h: 512, hint: 'Quadratisch · mittleres Bild-Symbol', reset: true },
    sC: { n: 'Slot-Bild 3 (Gold)', w: 512, h: 512, hint: 'Quadratisch · bringt am meisten', reset: true },
    sM: { n: 'Slot: großes 3×3-Symbol', w: 1024, h: 1024, hint: 'Quadratisch · füllt die mittleren 3×3 Felder', reset: true },
    sS: { n: 'Slot: Scatter-Bild', w: 512, h: 512, hint: 'Quadratisch · erscheint rund in der Mitte des Scatter-Symbols (leer = Stern)', reset: true },
    sW: { n: 'Slot: Wild-Bild', w: 512, h: 512, hint: 'Quadratisch · „WILD“ steht unten drauf (leer = Regenbogen)', reset: true },
    sH: { n: 'Händler (Markt)', w: 768, h: 768, hint: 'Quadratisch · am besten freigestellt (PNG oder Sticker) · sitzt beim Händler im Markt', reset: true }
  },
  slot: {},
  setDirty(v) { this.dirty = v; $('#gnDirty').textContent = v ? '● Nicht gespeichert' : ''; },
  src(k) {
    if (this.pend[k] !== undefined) return k === 'icon' ? this.pend.icon && this.pend.icon.i512 : this.pend[k];
    if (k === 'icon') return BE.fresh['icons/icon-512.png'] || `icons/icon-512.png?v=${ver}`;
    if (k[0] === 's' && k.length === 2) { const im = (this.slot[k[1]] || {}).img; return im ? (BE.fresh[im] || `${im}?v=${ver}`) : null; }
    if (this.g > 1) { const g = GENS.find(x => x.id === this.g), pk = g && g.pack; return k === 'cover' && pk ? (BE.fresh[pk] || `${pk}?v=${ver}`) : null; }
    return this.pack[k] ? (BE.fresh[this.pack[k]] || `${this.pack[k]}?v=${ver}`) : null;
  },
  setGen(id) {
    this.g = GENS.some(x => x.id === id) ? id : 1; this.pend = {}; this.setDirty(false);
    $('#gnFor').innerHTML = `<option value="1">Gen 1</option>` + GENS.map(g => `<option value="${g.id}">${T.esc(g.name)}</option>`).join(''); $('#gnFor').value = String(this.g);
    const G2 = this.g > 1, g = GENS.find(x => x.id === this.g);
    ['#gnName', '#gnSub', '#gnGl'].forEach(id => { $(id).closest('.fld').hidden = G2; });
    $('#gnGt').closest('.fld').querySelector('span').textContent = G2 ? 'Gen-Name (mittig auf dem Pack, normal und Gold)' : 'Gen-Name mittig auf allen Packs';
    $('#gnGt').value = G2 ? g.name : (this.pack.title || 'Brainwashed Konflicts');
    $('#gnInfo').textContent = G2 ? `Pack-Cover von ${g.name} – gilt für das normale und das Gold-Pack dieser Gen.` : 'Gilt für alle Packs und Karten von Gen 1. Bild auf ein Feld ziehen oder „Datei wählen“.';
    this.render();
  },
  async open() {
    try { this.pack = (await BE.json('data/pack.json')) || {}; } catch (e) { this.pack = {}; toast(e.message, true); }
    try { this.slot = (await BE.json('data/slot.json')) || {}; } catch { this.slot = {}; }
    this.pend = {}; this.setDirty(false);
    $('#gnName').value = this.pack.name || ''; $('#gnSub').value = this.pack.subtitle || '';
    $('#gnGt').value = this.pack.title || 'Brainwashed Konflicts'; $('#gnGl').value = this.pack.genLabel || 'Gen. 1';
    this.setGen(curGen); $('#genDlg').showModal();
  },
  render() {
    $('#gnRow').innerHTML = Object.entries(this.SPEC).filter(([k]) => this.g === 1 || k === 'cover').map(([k, sp]) => {
      const src = this.src(k);
      const inner = src ? `<img src="${T.esc(src)}" alt="">` : `<span>Standard-Design</span>`;
      return `<div class="gtile" data-k="${k}"><b>${sp.n}</b><small>${sp.hint}</small>
        <div class="gprev g-${k}">${inner}${k === 'cover' ? '<i class="tearline"></i>' : ''}</div>
        <div class="sacts"><button class="btn small" type="button" data-pick="${k}">${src && k !== 'icon' ? 'Ersetzen' : 'Datei wählen'}</button>${k[0] === 's' ? `<button class="btn small" type="button" data-gpaste="${k}">Sticker einfügen</button>` : ''}${sp.reset && src ? `<button class="btn small" type="button" data-std="${k}">Standard</button>` : ''}</div>
        <div class="gpaste" data-gpbox="${k}" contenteditable="true" hidden>Hier lange tippen → „Einfügen“</div></div>`;
    }).join('');
  },
  async take(file, k) {
    if (!file || (file.type && !/^image\//.test(file.type))) { toast('Bitte ein Bild verwenden (PNG, JPG, WebP, HEIC oder Sticker)', true); return; } // 20.12.2026: auch HEIC/Sticker
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImg(url), sp = this.SPEC[k];
      if (k === 'icon') {
        const mk = s => canvasFit(img, s, s, '#07061a').toDataURL('image/png');
        this.pend.icon = { i512: mk(512), i192: mk(192), i180: mk(180) };
      } else {
        const c = canvasFit(img, sp.w, sp.h);
        this.pend[k] = hasAlpha(c) ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .9);
      }
      if ((img.naturalWidth < sp.w * .6 || img.naturalHeight < sp.h * .6)) toast(`Hinweis: Bild ist klein (${img.naturalWidth} × ${img.naturalHeight}), kann unscharf wirken`);
      this.setDirty(true); this.render();
    } catch (e) { toast(e.message, true); } finally { URL.revokeObjectURL(url); }
  },
  async save() {
    $('#gnSave').disabled = true;
    if (this.g > 1) { const g = GENS.find(x => x.id === this.g), nm = $('#gnGt').value.trim();
      if (g && nm) g.name = nm.slice(0, 24);
      const ok = await saveGens(`${g ? g.name : 'Gen'} gespeichert`, this.pend.cover !== undefined ? { [this.g]: this.pend.cover } : null);
      if (ok) { this.pend = {}; ver = Date.now(); this.setDirty(false); this.render(); }
      $('#gnSave').disabled = false; return; }
    const images = {}; ['cover', 'promo', 'back', 'icon', 'sA', 'sB', 'sC', 'sM', 'sS', 'sW', 'sH'].forEach(k => { images[k] = this.pend[k] === undefined ? 'keep' : this.pend[k]; });
    try {
      const j = await BE.post('/api/gen', { pack: { name: $('#gnName').value, subtitle: $('#gnSub').value, title: $('#gnGt').value, genLabel: $('#gnGl').value }, images });
      this.pack = j.pack; if (j.slot) this.slot = j.slot; else try { this.slot = (await BE.json('data/slot.json')) || {}; } catch { /* egal */ } this.pend = {}; ver = Date.now(); this.setDirty(false); this.render();
      toast(images.icon !== 'keep' ? 'Gespeichert · fürs neue Icon die App auf dem iPhone neu zum Home-Bildschirm hinzufügen' : 'Gespeichert');
    } catch (e) { toast(srvErr(e), true); }
    finally { $('#gnSave').disabled = false; }
  }
};
$('#genDlg')._dirty = () => GEN.dirty;
$('#genBtn').addEventListener('click', () => GEN.open());
$('#gnSave').addEventListener('click', () => GEN.save());
$('#gnFor').addEventListener('change', e => { if (GEN.dirty && !confirm('Änderungen verwerfen?')) { e.target.value = String(GEN.g); return; } GEN.setGen(+e.target.value); });
['#gnName', '#gnSub', '#gnGt', '#gnGl'].forEach(id => $(id).addEventListener('input', () => GEN.setDirty(true)));
let genKey = 'cover';
$('#gnRow').addEventListener('click', e => {
  const p = e.target.closest('[data-pick]'), s = e.target.closest('[data-std]');
  if (p) { genKey = p.dataset.pick; $('#genPick').click(); }
  const gp = e.target.closest('[data-gpaste]'); if (gp) genPaste(gp.dataset.gpaste);
  if (s) { GEN.pend[s.dataset.std] = null; GEN.setDirty(true); GEN.render(); }
});
/* 20.12.2026 22:50: Sticker (z. B. Händler) direkt aus der Zwischenablage – im Einstellungs-Fenster, das Einfügefeld liegt in der Kachel selbst */
async function genPaste(k) {
  if (navigator.clipboard && navigator.clipboard.read) {
    try {
      for (const it of await navigator.clipboard.read()) {
        const ty = it.types.find(t => t.startsWith('image/')); if (!ty) continue;
        const b = await it.getType(ty); await GEN.take(new File([b], 'sticker', { type: b.type || ty }), k); return;
      }
      toast('In der Zwischenablage ist kein Bild – erst Sticker bzw. Motiv kopieren', true); return;
    } catch (e) { /* kein Zugriff → Einfügefeld */ }
  }
  const box = document.querySelector(`[data-gpbox="${k}"]`); if (!box) return; box.hidden = false; box.textContent = ''; box.focus();
}
$('#gnRow').addEventListener('paste', e => {
  const box = e.target.closest('[data-gpbox]'); if (!box) return;
  const f = [...((e.clipboardData && e.clipboardData.items) || [])].find(i => i.kind === 'file' && i.type.startsWith('image/'));
  e.preventDefault(); e.stopPropagation(); box.hidden = true;
  if (f) GEN.take(f.getAsFile(), box.dataset.gpbox); else toast('Kein Bild eingefügt – erst Sticker bzw. Motiv kopieren', true);
});
$('#genPick').addEventListener('change', e => { GEN.take(e.target.files[0], genKey); e.target.value = ''; });
$('#gnRow').addEventListener('dragover', e => { const t = e.target.closest('.gtile'); if (!t) return; e.preventDefault(); t.classList.add('over'); });
$('#gnRow').addEventListener('dragleave', e => { const t = e.target.closest('.gtile'); if (t) t.classList.remove('over'); });
$('#gnRow').addEventListener('drop', e => { const t = e.target.closest('.gtile'); if (!t) return; e.preventDefault(); e.stopPropagation(); t.classList.remove('over'); GEN.take(e.dataTransfer.files[0], t.dataset.k); });

/* ---------- Start ---------- */
async function loadTypesBE() {
  if (BE.mode === 'local') return T.loadTypes();
  try { const j = await BE.json('data/types.json'); T.addTypes(j && j.types); } catch { /* keine eigenen Typen */ }
}
function gate(html) { const g = $('#gate'); g.innerHTML = `<div class="gate-card">${html}</div>`; g.hidden = false; return g; }
async function githubGate() {
  // 1) Nur der Admin-Account des Spiels
  let me = null;
  try { me = API.base && API.token() ? (await API.get('/api/me')).me : null; } catch { me = null; }
  if (!me || !me.admin) {
    gate(`<h2>Nur für den Admin</h2><p>Der Editor ist nur mit dem Admin-Account erreichbar. Melde dich im Spiel als Admin an und öffne ihn über <b>Einstellungen → Karten-Editor</b>.</p><a class="btn prime" href="index.html">Zum Spiel</a>`);
    return false;
  }
  // 2) GitHub-Schlüssel (einmal pro Gerät)
  while (true) {
    if (BE.hasToken()) { try { await BE.checkToken(); $('#gate').hidden = true; return true; } catch (e) { toast(e.message, true); BE.setToken(''); } }
    await new Promise(res => {
      const g = gate(`<h2>Mit GitHub verbinden</h2><p>Damit der Editor direkt ins Spiel speichern kann, braucht er einmalig einen GitHub-Schlüssel (nur für dieses Gerät, wird nur hier gespeichert).</p>
        <ol><li>github.com → Profilbild → <b>Settings</b> → <b>Developer settings</b> → <b>Personal access tokens</b> → <b>Fine-grained tokens</b> → <b>Generate new token</b></li>
        <li>Name: „Karten-Editor“, Ablauf z. B. 1 Jahr</li><li>Repository access: <b>Only select repositories</b> → <b>${BE.REPO}</b></li>
        <li>Permissions → Repository permissions → <b>Contents: Read and write</b></li><li><b>Generate token</b>, kopieren und hier einfügen</li></ol>
        <form id="tokForm"><input class="tok" id="tokIn" type="password" autocomplete="off" placeholder="github_pat_…" aria-label="GitHub-Schlüssel"><button class="btn prime" type="submit">Verbinden</button></form>
        <a class="gate-back" href="index.html">Zurück zum Spiel</a>`);
      g.querySelector('#tokForm').addEventListener('submit', e => { e.preventDefault(); BE.setToken($('#tokIn').value); res(); });
    });
  }
}
(async () => {
  T.textures();
  $('#modeTag').textContent = BE.mode === 'github' ? 'Speichern sammelt · „Übertragen“ bringt alles ins Spiel' : 'Lokal (Mac)';
  if (BE.mode === 'github' && !(await githubGate())) return;
  await loadTypesBE(); TY.load();
  try { cards = (await BE.json('data/cards.json')).cards; }
  catch (e) { toast('data/cards.json konnte nicht gelesen werden' + (e.message ? ' – ' + e.message : ''), true); return; }
  if (location.protocol === 'file:') toast('Bitte über „Karten-Editor.command“ starten, sonst kann nicht gespeichert werden', true);
  else if (BE.mode === 'local') {
    let ok = false; try { const r = await fetch('/api/version', { cache: 'no-store' }); ok = r.ok && (await r.json()).v >= 4; } catch { /* alter Server */ }
    if (!ok) { const b = document.createElement('div'); b.className = 'oldsrv'; b.textContent = '⚠ ' + OLD_SRV + '. Erst dann speichern Kartentypen, Rückseite und App-Icon.'; document.body.prepend(b); }
  }
  gen1 = cards;
  try { const g = await BE.json('data/gens.json'); GENS = (g && g.gens) || []; } catch { GENS = []; }
  try { GEN.pack = (await BE.json('data/pack.json')) || {}; } catch { /* Pack-Cover von Gen 1 nur für die Vorschau */ }
  let g0 = 1; try { g0 = +sessionStorage.getItem('ed.gen') || 1; } catch { /* egal */ }
  pushUI();
  renderGenSel(); if (g0 > 1 && GENS.some(g => g.id === g0)) { switchGen(g0); return; }
  const first = cards.findIndex(c => !status(c));
  load(first >= 0 ? first : 0);
})();
$('#tokReset') && $('#tokReset').addEventListener('click', () => { if (confirm('GitHub-Schlüssel auf diesem Gerät löschen?')) { BE.setToken(''); location.reload(); } });
/* ---------- Gens (15.12.2026): neue Gens aus vorhandenen Artworks, Seltenheit frei, mehrere Karten pro Artwork ---------- */
const GEN_RAR = ['p1', 'p2', 'p3', 'p4', 's1', 's2', 's3', 's4', 's5', 'x1', 'x2', 'x3', 'x4', 'x5', 'k1', 'k2', 'u1', 'u2', 'd1']; // 16.12.2026: + Weihnachts-Promo, 1 von 1, Sonder-Design (d1, nur mit Design)
const DES_RAR = ['d1', 'x4', 'u2']; // Design-Karten 601–699: noch nicht ziehbar / Promo / mythisch (Begrenzung per Häkchen)
const isDesCard = c => !c.gen && +c.id > 600 && +c.id < 700;
const rarLabel = r => r === 'u2' ? 'Mythisch · extrem selten (1:500.000 je Pack)' : r === 'd1' ? (curGen > 1 ? 'Sonder-Design (Design unten wählen)' : 'Sonder-Design · noch nicht ziehbar') : r === 'x4' ? 'Promo · 4 Shiny-Sterne' : `${T.RAR[r].label} · ${T.DNAME[T.design({ rarity: r })]}`;
const rarOpts = c => (isDesCard(c) ? DES_RAR : GEN_RAR).map(r => `<option value="${r}">${rarLabel(r)}</option>`).join('');
$('#fRar').innerHTML = GEN_RAR.map(r => `<option value="${r}">${rarLabel(r)}</option>`).join('');
const limSet = () => { if (!draft) return; if ($('#fLimOn').checked) draft.lim = Math.max(1, Math.min(999, parseInt($('#fLim').value, 10) || 1)); else delete draft.lim;
  $('#fLim').disabled = !draft.lim; setDirty(true); renderStage(); fillForm(); };
$('#fLim').addEventListener('change', limSet); $('#fLim').addEventListener('input', () => { if ($('#fLimOn').checked) { draft.lim = Math.max(1, Math.min(999, parseInt($('#fLim').value, 10) || 1)); setDirty(true); renderStage(); } });
$('#fLimOn').addEventListener('change', limSet);
function renderGenSel() {
  $('#genSel').innerHTML = `<option value="1">Gen 1 · ${gen1.length} Karten</option>` + GENS.map(g => `<option value="${g.id}">${T.esc(g.name)} · ${g.cards.length} Karten${g.live ? '' : ' · nur Admin'}</option>`).join('');
  $('#genSel').value = String(curGen); $('#genCfg').hidden = curGen === 1;
}
function switchGen(id) {
  if (dirty && !confirm('Die aktuelle Karte ist nicht gespeichert. Änderungen verwerfen?')) { renderGenSel(); return; }
  setDirty(false); curGen = id; try { sessionStorage.setItem('ed.gen', String(id)); } catch { /* egal */ }
  cards = id === 1 ? gen1 : GENS.find(g => g.id === id).cards; cur = -1;
  renderGenSel();
  if (!cards.length) { draft = null; renderList(); $('#stage').innerHTML = '<p class="tip">Diese Gen hat noch keine Karten – über ⚙︎ Artworks hinzufügen.</p>'; return; }
  load(0);
}
$('#genSel').addEventListener('change', e => switchGen(+e.target.value));
async function saveGens(msg, packs) {
  try { const j = await BE.post('/api/gens', { gens: GENS, ...(packs ? { packs } : {}) }); const keep = curGen; GENS = j.gens; if (keep > 1) cards = GENS.find(g => g.id === keep).cards; renderGenSel(); toast(msg + (BE.mode === 'github' ? ' · in 1–10 Min. im Spiel' : '')); return true; }
  catch (e) { toast(srvErr(e), true); return false; }
}
const newCard = (gid, no, src, rar) => ({ id: gid * 10000 + no, gen: gid, no, src: src.gen ? src.src : src.id, rarity: GEN_RAR.includes(rar) ? rar : 'p1', variant: null,
  type: src.type || 'normal', stage: src.stage || 'basis', name: src.name || '', hp: src.hp || '', attacks: clone(src.attacks || []), illustrator: src.illustrator || '', flavor: src.flavor || '',
  img: clone(src.img || {}), fx: clone(src.fx || {}) });
const nextNo = g => g.cards.reduce((m, c) => Math.max(m, c.no), 0) + 1;
/* Artwork-Auswahl: alle Bilder aus Gen 1 und den Gens, jedes Bild einmal */
let gsMode = 'new', gsSel = new Set(), gsPack; // gsPack: undefined = lassen, Daten-URL = neues Bild, null = wie Gen 1
const gen1Cover = () => (GEN.pack && GEN.pack.cover) || null;
function gsPrev() { const g = GENS.find(x => x.id === curGen), cur = gsPack !== undefined ? gsPack : gsMode === 'edit' && g && g.pack ? (BE.fresh[g.pack] || g.pack) : null, u = cur || gen1Cover();
  $('#gsPrev').style.backgroundImage = u ? `url("${u}")` : ''; $('#gsPackStd').disabled = !cur; }
$('#gsPackPick').addEventListener('click', () => $('#gsPackFile').click());
$('#gsPackStd').addEventListener('click', () => { gsPack = null; gsPrev(); });
$('#gsPackFile').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const url = URL.createObjectURL(f); try { const img = await loadImg(url), c = canvasFit(img, 1000, 1667); gsPack = hasAlpha(c) ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .9); gsPrev(); } catch (er) { toast(er.message, true); } finally { URL.revokeObjectURL(url); } });
function artworks() {
  const seen = new Map();
  for (const c of [...gen1, ...GENS.flatMap(g => g.cards)]) { const im = c.img || {}, k = im.art || im.cut || im.bg; if (k && !seen.has(k)) seen.set(k, c); }
  return [...seen.entries()].map(([k, c]) => ({ k, c, th: (c.img.t && (c.img.t.art || c.img.t.cut)) || k }));
}
function renderGs() {
  const q = $('#gsFind').value.trim().toLowerCase(), list = artworks().filter(a => !q || (a.c.name || '').toLowerCase().includes(q) || String(a.c.id).includes(q));
  $('#gsGrid').innerHTML = list.map(a => `<button type="button" class="gsa" data-k="${T.esc(a.k)}" aria-pressed="${gsSel.has(a.k)}"><img src="${T.esc(BE.fresh[a.th] || a.th)}" alt="" loading="lazy"><span>${T.pad(a.c.gen ? a.c.no : a.c.id)} ${T.esc(a.c.name || '')}</span></button>`).join('') || '<p class="tip">Keine Artworks gefunden</p>';
  $('#gsCount').textContent = `${gsSel.size} ausgewählt`;
}
function openGs(mode) {
  gsMode = mode; gsSel = new Set(); gsPack = undefined; const g = GENS.find(x => x.id === curGen);
  $('#gsTitle').textContent = mode === 'new' ? 'Neue Gen' : `${g.name} bearbeiten`;
  $('#gsGo').textContent = mode === 'new' ? 'Gen erstellen' : 'Speichern';
  $('#gsName').value = mode === 'new' ? `Gen ${GENS.reduce((m, x) => Math.max(m, x.id), 1) + 1}` : g.name;
  $('#gsSubIn').value = mode === 'new' ? '' : g.sub || ''; $('#gsLive').checked = mode !== 'new' && !!g.live; $('#gsLiveRow').hidden = mode === 'new';
  $('#gsSub').textContent = mode === 'new' ? 'Name geben und die Artworks antippen, aus denen Karten werden sollen. Aus jedem Artwork entsteht erst eine Karte – weitere Karten vom selben Artwork legst du danach bei der Karte an.' : 'Ausgewählte Artworks werden als neue Karten angehängt. Bestehende Karten bleiben.';
  $('#gsFind').value = ''; renderGs(); gsPrev(); $('#gensDlg').showModal();
}
$('#genNew').addEventListener('click', () => openGs('new'));
$('#genCfg').addEventListener('click', () => openGs('edit'));
$('#gsGrid').addEventListener('click', e => { const b = e.target.closest('.gsa'); if (!b) return; const k = b.dataset.k; gsSel.has(k) ? gsSel.delete(k) : gsSel.add(k); b.setAttribute('aria-pressed', String(gsSel.has(k))); $('#gsCount').textContent = `${gsSel.size} ausgewählt`; });
$('#gsFind').addEventListener('input', renderGs);
$('#gsAll').addEventListener('click', () => { artworks().forEach(a => gsSel.add(a.k)); renderGs(); });
$('#gsNone').addEventListener('click', () => { gsSel.clear(); renderGs(); });
$('#gsGo').addEventListener('click', async () => {
  const name = $('#gsName').value.trim(); if (!name) { toast('Bitte einen Namen eingeben', true); return; }
  const arts = artworks().filter(a => gsSel.has(a.k));
  if (gsMode === 'new' && !arts.length) { toast('Bitte mindestens ein Artwork auswählen', true); return; }
  const old = clone(GENS); let g;
  if (gsMode === 'new') { const id = GENS.reduce((m, x) => Math.max(m, x.id), 1) + 1; g = { id, name, sub: $('#gsSubIn').value.trim(), live: false, cards: [] }; GENS.push(g); }
  else { g = GENS.find(x => x.id === curGen); g.name = name; g.sub = $('#gsSubIn').value.trim(); g.live = $('#gsLive').checked; }
  arts.forEach(a => { const no = nextNo(g); g.cards.push(newCard(g.id, no, a.c, a.c.rarity)); });
  $('#gsGo').disabled = true;
  const ok = await saveGens(gsMode === 'new' ? `${name} erstellt · ${arts.length} Karten` : `${name} gespeichert${arts.length ? ` · +${arts.length} Karten` : ''}`, gsPack !== undefined ? { [g.id]: gsPack } : null);
  $('#gsGo').disabled = false;
  if (!ok) { GENS = old; renderGenSel(); return; }
  $('#gensDlg').close(); switchGen(g.id);
});
$('#fDes').innerHTML = '<option value="">Nach Seltenheit</option>' + (window.TCG_XD || []).map(k => `<option value="${k}">★ ${T.DNAME[k]}</option>`).join('');
$('#fDes').addEventListener('change', e => { if (!draft) return; if (e.target.value) draft.design = e.target.value; else draft.design = null; slot = slotsOf(draft)[0]; fillForm(); renderStage(); setDirty(true); });
$('#fFa').addEventListener('change', e => { if (!draft) return; if (e.target.checked) draft.fa = true; else delete draft.fa; renderStage(); setDirty(true); });
$('#fRar').addEventListener('change', e => { if (!draft) return; draft.rarity = e.target.value; slot = slotsOf(draft)[0]; fillForm(); renderStage(); setDirty(true); });
$('#dupBtn').addEventListener('click', async () => {
  if (!draft || curGen === 1) return; if (dirty) { toast('Erst speichern', true); return; }
  const g = GENS.find(x => x.id === curGen), src = cards[cur], no = nextNo(g); g.cards.push({ ...newCard(g.id, no, src, src.rarity), src: src.src });
  if (await saveGens(`Neue Karte Nr. ${T.pad(no)} aus demselben Artwork`)) { cards = g.cards; renderList(); load(cards.length - 1); }
});
$('#delBtn').addEventListener('click', async () => {
  if (!draft || curGen === 1) return; const g = GENS.find(x => x.id === curGen), c = cards[cur];
  if (!confirm(`Karte Nr. ${T.pad(c.no)}${c.name ? ' (' + c.name + ')' : ''} aus ${g.name} entfernen?`)) return;
  const old = clone(GENS); g.cards.splice(cur, 1); setDirty(false);
  if (await saveGens('Karte entfernt')) { cards = GENS.find(x => x.id === curGen).cards; if (cards.length) load(Math.min(cur, cards.length - 1)); else switchGen(curGen); }
  else { GENS = old; cards = GENS.find(x => x.id === curGen).cards; }
});
document.querySelectorAll('#gensDlg [data-close]').forEach(b => b.addEventListener('click', () => $('#gensDlg').close()));

/* ---------- Handy (15.12.2026): Ansicht umschalten – Karten | Karte | Bearbeiten ---------- */
(function () {
  const mq = matchMedia('(max-width:860px)'), tabs = $('#mtabs');
  const setV = v => { document.body.dataset.mv = v; tabs.querySelectorAll('[data-mv]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mv === v))); try { sessionStorage.setItem('ed.mv', v); } catch { /* egal */ } };
  let v0 = 'card'; try { v0 = sessionStorage.getItem('ed.mv') || 'card'; } catch { /* egal */ }
  setV(v0);
  tabs.addEventListener('click', e => { const b = e.target.closest('[data-mv]'); if (b) { setV(b.dataset.mv); if (b.dataset.mv === 'list') { const s = $('#items [aria-selected="true"]'); if (s) s.scrollIntoView({ block: 'center' }); } } });
  /* Karte in der Liste gewählt → gleich die Karte zeigen */
  $('#items').addEventListener('click', e => { if (mq.matches && e.target.closest('.it')) setV('card'); });
  /* Zoom-Knöpfe (Finger statt Trackpad) */
  document.querySelector('.center').addEventListener('click', e => { const b = e.target.closest('[data-mz]'); if (b) zoomBy(+b.dataset.mz > 0 ? 1.06 : 1 / 1.06); });
  /* Speichern auch in der Kartenansicht */
  $('#mSaveBtn').addEventListener('click', () => $('#saveBtn').click());
  const sync = () => { const d = $('#dirty'), t = d ? d.textContent.trim() : ''; $('#mDirty').textContent = t; document.querySelector('.msave').classList.toggle('on', !!t); };
  /* kompakte Knöpfe unter der Karte: ◀ ▶ − + in einer Reihe */
  if (mq.matches) { $('#prevBtn').textContent = '◀'; $('#prevBtn').setAttribute('aria-label', 'Vorherige Karte'); $('#nextBtn').textContent = '▶'; $('#nextBtn').setAttribute('aria-label', 'Nächste Karte');
    $('#emptyBtn').textContent = 'Nächste leere'; const nav = document.querySelector('.nav'), z = document.querySelector('.mzoom');
    z.querySelectorAll('.btn').forEach(b => nav.insertBefore(b, $('#nextBtn'))); z.remove(); }
  new MutationObserver(sync).observe($('#dirty'), { childList: true, characterData: true, subtree: true }); sync();
})();
}
