/* Karten-Editor – läuft komplett lokal, ohne KI. Speichern geht an den lokalen Server (tools/editor/server.py). */
{
const $ = s => document.querySelector(s);
const T = window.TCG;
const SLOT_NAME = { art: 'Bild', cut: 'Freisteller', bg: 'Hintergrund' };
const SLOTS_FOR = { base: ['art'], holo: ['art'], reverse: ['art'], shiny1: ['art', 'cut'], alt: ['art'],
  ex: ['bg', 'cut'], fullex: ['bg', 'cut'], altex: ['bg', 'cut'], shiny3: ['bg', 'cut'], rainbow: ['cut'], gold: ['cut'], shiny2: ['cut'] };
const FX0 = () => JSON.parse(JSON.stringify(T.FX0));
let cards = [], cur = -1, draft = null, pend = {}, slot = 'art', dirty = false, filt = 'all', ver = Date.now();

const toast = (m, err) => { const t = $('#toast'); t.textContent = m; t.classList.toggle('err', !!err); t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), err ? 4000 : 1800); };
const clone = o => JSON.parse(JSON.stringify(o));
const slotsOf = c => SLOTS_FOR[T.design(c)] || ['art'];
const formatHint = (c, s) => {
  const L = T.LAYOUT[T.design(c)];
  if (s === 'cut') return 'PNG mit transparentem Hintergrund';
  if (s === 'bg') return 'Hochformat 1260 × 1760';
  return L === 'win' ? 'Querformat 1500 × 1000' : 'Hochformat 1260 × 1760';
};
const srcOf = (c, s) => pend[s] !== undefined ? pend[s] : (c.img && c.img[s] ? `${c.img[s]}?v=${ver}` : null);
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
    return `<button class="it" type="button" role="option" data-i="${i}" aria-selected="${i === cur}"><span class="no">${T.pad(c.id)}</span><span class="lnm ${c.name ? '' : 'e'}">${c.name ? T.esc(c.name) : T.DNAME[T.design(c)]}</span><span class="st">${sym(c.rarity)}<i class="dot ${st}"></i></span></button>`;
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
function imgSet() { const o = {}; ['art', 'cut', 'bg'].forEach(s => o[s] = srcOf(draft, s)); return o; }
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
  const slots = slotsOf(draft);
  $('#layerbar').innerHTML = slots.length > 1 ? slots.map(s => `<button class="lb" type="button" data-s="${s}" aria-pressed="${s === slot}" ${srcOf(draft, s) ? '' : 'disabled'}>${SLOT_NAME[s]} bewegen</button>`).join('') : '';
}
function layerEls() {
  const st = $('#stage');
  if (T.design(draft) === 'gold') return [...st.querySelectorAll('.rel-m')];
  return [...st.querySelectorAll(`.L-${slot}`)];
}
function applyFx() {
  const f = draft.fx[slot];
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
const encode = (c, s) => s === 'cut' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .9);

async function importFile(file, s) {
  if (!file || !/^image\/(png|jpe?g|webp)$/.test(file.type)) { toast('Bitte PNG, JPG oder WebP verwenden', true); return; }
  const allowed = slotsOf(draft); if (!allowed.includes(s)) s = allowed.includes(slot) ? slot : allowed[0];
  const url = URL.createObjectURL(file);
  try {
    let c = toCanvas(await loadImg(url), s === 'cut' ? 1400 : 1800);
    if (s === 'cut') {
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
    if (kind === 'trim') { const t = s === 'cut' && hasAlpha(c) ? trimAlpha(c) : trimUniform(c); if (!t) { toast('Keine einfarbigen Ränder gefunden'); return; } c = t; }
    if (kind === 'bg') { c = trimAlpha(removeBg(c, +($(`#tol-${s}`)?.value || 34))); }
    pend[s] = encode(c, s); setDirty(true); renderSlots(); renderStage(); toast(kind === 'bg' ? 'Hintergrund entfernt' : 'Ränder abgeschnitten');
  } catch (e) { toast(e.message, true); }
}

/* ---------- Formular ---------- */
const TYPES = Object.keys(T.TYPES);
function fillForm() {
  const c = draft, d = T.design(c);
  $('#fTitle').textContent = `Nr. ${T.pad(c.id)} · ${T.DNAME[d]}`;
  $('#fSub').textContent = `${T.RAR[c.rarity].label} · Seltenheit und Design sind fest`;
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
  $('#tintMatch').textContent = `Passend: ${T.TINTS[rec].n}`;
  $('#fTintA').value = t.a; $('#fTintA').nextElementSibling.textContent = t.a;
  $('#fTintA').disabled = !t.f;
}
function renderTypes() {
  $('#fType').innerHTML = TYPES.map(t => `<button class="tb" type="button" role="radio" data-t="${t}" aria-checked="${draft.type === t}">${T.ti(t)}${T.TYPES[t].n}</button>`).join('');
}
function renderAtks() {
  $('#atkGrp').innerHTML = '<h3>Attacken</h3>' + draft.attacks.map((a, i) => `<div class="eatk" data-a="${i}">
    <div class="row"><label class="fld"><span>Attacke ${i + 1}</span><input data-k="name" maxlength="20" value="${T.esc(a.name)}" autocomplete="off" placeholder="${i ? 'optional' : 'z. B. Glutstoß'}"></label>
    <label class="fld"><span>Schaden</span><input data-k="dmg" maxlength="5" value="${T.esc(a.dmg)}" autocomplete="off" placeholder="60"></label></div>
    <div class="costrow"><span>Kosten</span><span class="ecost">${a.cost.length ? a.cost.map(t => T.ti(t)).join('') : '–'}</span>
      <span class="costadd">${TYPES.map(t => `<button type="button" data-add="${t}" title="${T.TYPES[t].n} hinzufügen" aria-label="${T.TYPES[t].n} hinzufügen">${T.ti(t)}</button>`).join('')}</span>
      <button class="btn small" type="button" data-clr>↺</button></div></div>`).join('');
}
function renderSlots() {
  const c = draft;
  $('#slots').innerHTML = slotsOf(c).map(s => {
    const src = srcOf(c, s);
    return `<div class="slot ${s === slot ? 'act' : ''}" data-s="${s}">
      <div class="thumb">${src ? `<img src="${src}" alt="">` : 'leer'}</div>
      <div><b>${SLOT_NAME[s]}</b><small>${formatHint(c, s)}</small>
        <div class="sacts"><button class="btn small" type="button" data-pick="${s}">${src ? 'Ersetzen' : 'Datei wählen'}</button>
        ${src ? `<button class="btn small" type="button" data-tool="trim" data-ts="${s}">Ränder abschneiden</button>` : ''}
        ${src && s === 'cut' ? `<button class="btn small" type="button" data-tool="bg" data-ts="${s}">Hintergrund entfernen</button>` : ''}
        ${src ? `<button class="btn small" type="button" data-reset="${s}">Position zurück</button><button class="btn small" type="button" data-del="${s}">Entfernen</button>` : ''}</div>
        ${src && s === 'cut' ? `<label class="bgtool">Toleranz <input type="range" id="tol-${s}" min="5" max="90" value="34"></label>` : ''}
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
  if (t.dataset.tool) { tool(t.dataset.ts, t.dataset.tool); return; }
  if (t.dataset.reset) { draft.fx[t.dataset.reset] = FX0()[t.dataset.reset]; setDirty(true); renderStage(); return; }
  if (t.dataset.del) { pend[t.dataset.del] = null; setDirty(true); renderSlots(); renderStage(); return; }
  const sl = t.closest('.slot'); if (sl) { slot = sl.dataset.s; renderSlots(); renderStage(); }
});
$('#filePick').addEventListener('change', e => { importFile(e.target.files[0], pickSlot); e.target.value = ''; });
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
  const images = {}; ['art', 'cut', 'bg'].forEach(s => { images[s] = pend[s] === undefined ? 'keep' : pend[s]; });
  $('#saveBtn').disabled = $('#saveNextBtn').disabled = true;
  try {
    const r = await fetch('/api/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ card, images }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Speichern fehlgeschlagen');
    cards[cur] = j.card; ver = Date.now(); setDirty(false);
    toast(`Gespeichert · Nr. ${T.pad(j.card.id)}`);
    if (goNext) load(Math.min(cards.length - 1, cur + 1)); else load(cur);
  } catch (e) {
    toast(e.message.includes('Failed to fetch') || e.message.includes('Load failed') ? 'Server läuft nicht – Editor über „Karten-Editor.command“ starten' : e.message, true);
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

/* ---------- Start ---------- */
(async () => {
  T.textures();
  try { const r = await fetch('data/cards.json', { cache: 'no-store' }); cards = (await r.json()).cards; }
  catch { toast('data/cards.json konnte nicht gelesen werden', true); return; }
  if (location.protocol === 'file:') toast('Bitte über „Karten-Editor.command“ starten, sonst kann nicht gespeichert werden', true);
  const first = cards.findIndex(c => !status(c));
  load(first >= 0 ? first : 0);
})();
}
