/* Karten-Engine: Rendern, Texturen, Kippen. Global: window.TCG */
(function () {
  const TYPES = {
    children_force:  { n: 'Children Force',  a: '#f4f7ff', b: '#315b9d' },
    adhs:            { n: 'ADHS',            a: '#ffe14a', b: '#a66a00' },
    black_power:     { n: 'Black Power',     a: '#353535', b: '#050505' },
    brainpower:      { n: 'Brainpower',      a: '#54cf73', b: '#14552a' },
    psychosis:       { n: 'Psychosis',       a: '#bd78ff', b: '#451078' },
    mass_destruction:{ n: 'Mass Destruction',a: '#ff5547', b: '#780d16' },
    baddie:          { n: 'Baddie',          a: '#ff8acb', b: '#9b286b' },
    normal:          { n: 'Neutral',         a: '#c4cad5', b: '#4b5568' }
  };
  const GLYPH = {
    children_force: '<path d="M12 2.5 14.8 8l6.1.9-4.4 4.3 1 6.1-5.5-2.9-5.5 2.9 1-6.1-4.4-4.3L9.2 8z"/>',
    adhs: '<path d="M13.4 2 4.6 13.6h6l-1.2 8.4 9-11.8h-6.1z"/>',
    black_power: '<path d="M7.2 11.2c-.8-1.2-2.6-.7-2.6.7 0 1.8 1.6 3.4 3.1 4.8l2.5 2.4c1 .9 2.5.9 3.5 0l2.5-2.4c1.5-1.4 3.1-3 3.1-4.8 0-1.4-1.8-1.9-2.6-.7l-.8 1.1V6.2a1.2 1.2 0 0 0-2.4 0v4.1-5.1a1.2 1.2 0 0 0-2.4 0v5.1-3.8a1.2 1.2 0 0 0-2.4 0v5.8z"/>',
    brainpower: '<path d="M9.2 3.2a3.1 3.1 0 0 0-5.1 2.4 3.2 3.2 0 0 0-1 5.7 3.5 3.5 0 0 0 2.7 5.2 3.2 3.2 0 0 0 4.4 3V4.5a2.8 2.8 0 0 0-1-1.3zm5.6 0a3.1 3.1 0 0 1 5.1 2.4 3.2 3.2 0 0 1 1 5.7 3.5 3.5 0 0 1-2.7 5.2 3.2 3.2 0 0 1-4.4 3V4.5a2.8 2.8 0 0 1 1-1.3z"/>',
    psychosis: '<path d="M12 5.4c-5.8 0-9.8 6.6-9.8 6.6s4 6.6 9.8 6.6 9.8-6.6 9.8-6.6-4-6.6-9.8-6.6zm0 10.2a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"/>',
    mass_destruction: '<path d="M12 2 2 20h20L12 2zm0 5.2 5.1 10H6.9L12 7.2zm-1 3.2v3.7h2v-3.7zm0 4.8v1.5h2v-1.5z"/>',
    baddie: '<path d="M12 3.2c-2.4 2.7-6.5 6.2-6.5 10.1a6.5 6.5 0 0 0 13 0c0-3.9-4.1-7.4-6.5-10.1z"/>',
    normal: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14z"/>'
  };
  const RAR = {
    p1: { lad: 'p', n: 1, label: '1 Punkt' }, p2: { lad: 'p', n: 2, label: '2 Punkte' },
    p3: { lad: 'p', n: 3, label: '3 Punkte' }, p4: { lad: 'p', n: 4, label: '4 Punkte' },
    s1: { lad: 's', n: 1, label: '1 Stern' }, s2: { lad: 's', n: 2, label: '2 Sterne' },
    s3: { lad: 's', n: 3, label: '3 Sterne' }, s4: { lad: 's', n: 4, label: '4 Sterne' },
    s5: { lad: 's', n: 5, label: '5 Sterne' },
    x1: { lad: 'x', n: 1, label: '1 Shiny-Stern' }, x2: { lad: 'x', n: 2, label: '2 Shiny-Sterne' },
    x3: { lad: 'x', n: 3, label: '3 Shiny-Sterne' }
  };
  const DESIGN = { p1: 'base', p2: 'base', p4: 'ex', s1: 'alt', s2: 'fullex', s3: 'rainbow', s4: 'altex', s5: 'gold', x1: 'shiny1', x2: 'shiny2', x3: 'shiny3' };
  const DNAME = { base: 'Standard', holo: 'Holo', reverse: 'Reverse Holo', ex: 'EX', alt: 'Alt Art', fullex: 'Full Art EX', rainbow: 'Rainbow EX', altex: 'Alt Art EX', gold: 'Gold', shiny1: 'Shiny', shiny2: 'Shiny EX', shiny3: 'Ultra Rare Shiny EX' };
  const LAYOUT = { base: 'win', holo: 'win', reverse: 'win', shiny1: 'win', ex: 'ex', alt: 'full', fullex: 'full', rainbow: 'full', altex: 'full', gold: 'full', shiny2: 'full', shiny3: 'full' };
  const EXD = new Set(['ex', 'fullex', 'rainbow', 'altex', 'shiny2', 'shiny3']);
  const STAGE = { basis: 'Basis', entw1: '1. Entwicklung', entw2: '2. Entwicklung' };
  /* Welche Bilddateien ein Design nutzt + erwartetes Seitenverhältnis (Breite/Höhe) */
  const NEEDS = {
    win:  { art: 1.5 },               // 1500 × 1000
    ex:   { art: 63 / 88, bg: 63 / 88 },
    full: { art: 63 / 88, bg: 63 / 88 } // 1260 × 1760
  };
  const WANTS_CUT = new Set(['rainbow', 'gold', 'shiny2']);
  const FX0 = { art: { z: 1, x: 0, y: 0 }, cut: { z: 1, x: 0, y: 0 }, bg: { z: 1, x: 0, y: 0 }, foil: 1, glitter: 1, depth: 1 };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const attr = s => esc(s).replace(/\(/g, '%28').replace(/\)/g, '%29');
  const pad = n => String(n).padStart(3, '0');
  const design = c => c.rarity === 'p3' ? (c.variant === 'reverse' ? 'reverse' : 'holo') : DESIGN[c.rarity];
  const fxOf = c => {
    const f = c.fx || {};
    return { art: { ...FX0.art, ...f.art }, cut: { ...FX0.cut, ...f.cut }, bg: { ...FX0.bg, ...f.bg },
      foil: f.foil ?? 1, glitter: f.glitter ?? 1, depth: f.depth ?? 1 };
  };
  const ti = (type, cls = '') => {
    const t = TYPES[type] || TYPES.normal;
    return `<span class="ti ${cls}" style="--ia:${t.a};--ib:${t.b}"><svg viewBox="0 0 24 24" aria-hidden="true">${GLYPH[type] || GLYPH.normal}</svg></span>`;
  };
  const rsym = r => { const R = RAR[r]; let s = ''; for (let i = 0; i < R.n; i++) s += `<i class="rs rs-${R.lad}"></i>`; return `<span class="rsy" aria-label="${R.label}">${s}</span>`; };
  const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function sparks(id, n, region) {
    const r = rng(id * 97 + 13); let h = '';
    for (let i = 0; i < n; i++) {
      const x = region ? 6 + r() * 88 : 6 + r() * 88, y = region ? 6 + r() * 88 : 5 + r() * 90;
      h += `<i style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--s:${(3 + r() * 7).toFixed(1)};--d:${(-r() * 3).toFixed(2)}s;--t:${(2 + r() * 1.8).toFixed(2)}s;--h:${Math.floor(r() * 360)}"></i>`;
    }
    return `<div class="c-spark">${h}</div>`;
  }
  function orbs(id) {
    const r = rng(id * 31 + 7); let h = '';
    for (let i = 0; i < 10; i++) h += `<span class="orb" style="--x:${(r() * 100).toFixed(1)}%;--d:${(-r() * 6).toFixed(2)}s;--t:${(4 + r() * 3).toFixed(2)}s;--h:${Math.floor(r() * 360)}"></span>`;
    return h;
  }
  const lay = (kind, src, f, cls = '') => {
    const fill = kind === 'art' || kind === 'bg'
      ? `<img class="art-fill" src="${attr(src)}" alt="" draggable="false" decoding="async" aria-hidden="true">`
      : '';
    return `<div class="L L-${kind} ${cls}" style="--z:${f.z};--ox:${f.x};--oy:${f.y}">${fill}<img class="art-main" src="${attr(src)}" alt="" draggable="false" decoding="async"></div>`;
  };

  function artHTML(c, d, img, fx) {
    const has = img.art || img.cut || img.bg;
    if (!has) return `${d === 'rainbow' ? '<div class="rbg"></div>' : ''}<div class="ph">${ti(c.type)}<span>Artwork ${pad(c.id)}</span></div>`;
    let h = '';
    if (d === 'gold') {
      const src = img.cut || img.art, f = img.cut ? fx.cut : fx.art, u = attr(src);
      return `<div class="L L-relief"><div class="rel-emb"><div class="rel-m" style="--z:${f.z};--ox:${f.x};--oy:${f.y};-webkit-mask-image:url('${u}');mask-image:url('${u}')"><img src="${u}" alt="" draggable="false"></div></div></div>`;
    }
    if (d === 'rainbow') h += '<div class="rbg"></div>';
    if (d === 'shiny1' || d === 'shiny2') h += '<div class="field"></div>';
    if (img.bg && d !== 'rainbow' && d !== 'shiny2') h += lay('bg', img.bg, fx.bg);
    if (img.art && !(img.cut && (d === 'rainbow' || d === 'shiny2'))) h += lay('art', img.art, fx.art);
    if (img.cut) {
      if (d === 'shiny2') h += lay('cut', img.cut, fx.cut, 'contour');
      h += lay('cut', img.cut, fx.cut);
    }
    return h;
  }

  function render(c, opt = {}) {
    const d = design(c), L = LAYOUT[d], t = TYPES[c.type] || TYPES.normal;
    const img = opt.img || c.img || {}, fx = opt.fx || fxOf(c);
    const art = `<div class="c-art">${artHTML(c, d, img, fx)}<div class="c-artfoil"></div>${d === 'shiny1' ? sparks(c.id, 11, true) : ''}</div>`;
    const nm = c.name ? esc(c.name) : '<span class="empty">Name</span>';
    const hp = c.hp ? esc(c.hp) : '<span class="empty">–</span>';
    const atkList = (c.attacks && c.attacks.length ? c.attacks : [null, null]).slice(0, 2);
    const atks = atkList.map(a => a
      ? `<div class="atk"><span class="cost">${(a.cost && a.cost.length ? a.cost : [c.type]).map(x => ti(x)).join('')}</span><span class="an">${esc(a.name)}</span><span class="ad">${esc(a.dmg)}</span></div>`
      : `<div class="atk empty"><span class="cost">${ti(c.type)}</span><span class="an">Attacke</span><span class="ad">–</span></div>`).join('');
    const strip = L === 'win' ? `<div class="strip">${c.flavor ? esc(c.flavor) : `Nr. ${pad(c.id)} · ${t.n}-Typ · ${DNAME[d]}`}</div>` : '';
    const ui = `<div class="top">${L === 'ex' ? '<span class="chrome t" style="top:auto;bottom:0"></span>' : ''}
        <div class="hd"><span class="nm">${nm}</span>${EXD.has(d) ? '<span class="exb">EX</span>' : ''}<span class="hp"><small>KP</small>${hp}</span>${ti(c.type, 'big')}</div>
        <div class="sub">${STAGE[c.stage] || 'Basis'} · ${t.n}</div></div>
      ${L === 'win' ? art + strip : ''}
      <div class="bot">${L === 'ex' ? '<span class="chrome t"></span>' : ''}<div class="atks">${atks}</div>
        <div class="ft">${rsym(c.rarity)}<span class="il">Illustr. ${c.illustrator ? esc(c.illustrator) : '–'}</span><span class="no">G1 · ${pad(c.id)}/162</span></div></div>`;
    const spark = d === 'gold' ? sparks(c.id, 12) : d === 'fullex' ? sparks(c.id, 14) : d === 'shiny2' ? sparks(c.id, 20) : d === 'shiny3' ? sparks(c.id, 28) : '';
    return `<div class="card d-${d} L-${L} ${opt.cls || ''}" data-id="${c.id}" style="--a:${t.a};--b:${t.b};--foil:${fx.foil};--gl:${fx.glitter};--par:${fx.depth}">
      ${d === 'shiny3' || d === 'gold' ? orbs(c.id) : ''}
      <div class="c-rot"><div class="c-face">
        <div class="c-base"></div><div class="c-foilframe"></div>
        ${L !== 'win' ? art : ''}${d === 'altex' ? '<div class="ring"></div>' : ''}
        <div class="c-ui">${ui}</div>
        <div class="c-glitter"></div><div class="c-bands"></div>${spark}<div class="c-glare"></div>
      </div></div></div>`;
  }

  /* ---------- Texturen (einmal erzeugt, kein Download nötig) ---------- */
  function textures() {
    const root = document.documentElement.style;
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const r = rng(4242);
    for (let i = 0; i < 1100; i++) {
      const big = r() > .93, rad = big ? 1.4 + r() * 1.4 : .45 + r() * .85;
      x.fillStyle = `hsla(${Math.floor(r() * 360)},100%,${62 + r() * 33}%,${(.35 + r() * .65).toFixed(2)})`;
      x.beginPath(); x.arc(r() * 256, r() * 256, rad, 0, 7); x.fill();
      if (big && r() > .5) { const cx = r() * 256, cy = r() * 256; x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(cx - 5, cy - .5, 10, 1); x.fillRect(cx - .5, cy - 5, 1, 10); }
    }
    root.setProperty('--glitter', `url(${c.toDataURL()})`);
    const n = document.createElement('canvas'); n.width = n.height = 160; const nx = n.getContext('2d');
    const id = nx.createImageData(160, 160);
    for (let i = 0; i < id.data.length; i += 4) { const v = 110 + r() * 145; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 46; }
    nx.putImageData(id, 0, 0);
    root.setProperty('--noise', `url(${n.toDataURL()})`);
    /* Wellenmuster für die Ränder: einmal in Kartengröße gemalt, ohne Kachel-Nähte */
    const flow = (cols, bg, lw, seed) => {
      const W = 630, H = 880, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d'), rr = rng(seed);
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.translate(W / 2, H / 2); g.rotate(-0.42); g.translate(-W, -H);
      g.lineCap = 'round'; g.lineJoin = 'round';
      const gap = lw * 1.55;
      for (let i = 0, y0 = 0; y0 < H * 2.2; i++, y0 += gap) {
        const ph = rr() * 6.28, ph2 = rr() * 6.28, a1 = 16 + rr() * 22, a2 = 6 + rr() * 10;
        g.beginPath();
        for (let x = 0; x <= W * 2.2; x += 8) {
          const y = y0 + a1 * Math.sin(x * .011 + ph) + a2 * Math.sin(x * .029 + ph2);
          x ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.strokeStyle = cols[i % cols.length]; g.lineWidth = lw * (.7 + rr() * .45); g.stroke();
      }
      return `url(${cv.toDataURL('image/jpeg', .9)})`;
    };

    /* Gold: Guilloché-Gravur (Strahlen + Ringe) und Ornamentrahmen */
    {
      const W = 630, H = 880, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
      const cx = W / 2, cy = H * .36;
      for (let i = 0; i < 180; i++) {
        const a0 = i / 180 * Math.PI * 2, a1 = a0 + Math.PI / 180;
        g.fillStyle = i % 2 ? 'rgba(90,55,5,.22)' : 'rgba(255,240,190,.10)';
        g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 900, a0, a1); g.closePath(); g.fill();
      }
      g.lineWidth = 1;
      for (let r = 14; r < 700; r += 9) {
        g.strokeStyle = `rgba(90,55,5,${r % 27 === 5 ? .3 : .12})`;
        g.beginPath();
        for (let t = 0; t <= 6.3; t += .03) { const rr = r + 3.2 * Math.sin(t * 24); const x = cx + rr * Math.cos(t), y = cy + rr * Math.sin(t); t ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      }
      root.setProperty('--guil', `url(${cv.toDataURL('image/jpeg', .85)})`);
    }
    {
      const W = 630, H = 880, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
      const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
      const emb = (fn) => { g.save(); g.translate(-1.2, -1.2); g.strokeStyle = 'rgba(255,248,215,.9)'; g.fillStyle = 'rgba(255,248,215,.9)'; fn(); g.restore();
        g.save(); g.translate(1.6, 1.8); g.strokeStyle = 'rgba(80,48,4,.75)'; g.fillStyle = 'rgba(80,48,4,.75)'; fn(); g.restore();
        g.save(); g.strokeStyle = 'rgba(190,140,40,1)'; g.fillStyle = 'rgba(190,140,40,1)'; fn(); g.restore(); };
      emb(() => { g.lineWidth = 3; rr(16, 16, W - 32, H - 32, 26); g.stroke(); g.lineWidth = 1.2; rr(27, 27, W - 54, H - 54, 18); g.stroke(); });
      const corner = () => {
        g.lineWidth = 2.2; g.beginPath(); g.moveTo(38, 96); g.lineTo(38, 54); g.quadraticCurveTo(38, 38, 54, 38); g.lineTo(96, 38); g.stroke();
        g.beginPath(); g.moveTo(48, 76); g.lineTo(48, 60); g.quadraticCurveTo(48, 48, 60, 48); g.lineTo(76, 48); g.stroke();
        g.beginPath(); g.moveTo(30, 30); g.lineTo(40, 23); g.lineTo(50, 30); g.lineTo(40, 37); g.closePath(); g.fill();
        g.beginPath(); g.arc(96, 38, 3, 0, 7); g.fill(); g.beginPath(); g.arc(38, 96, 3, 0, 7); g.fill();
      };
      for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) emb(() => { g.save(); g.translate(sx < 0 ? W : 0, sy < 0 ? H : 0); g.scale(sx, sy); corner(); g.restore(); });
      emb(() => { g.lineWidth = 1.2; [[W / 2, 608]].forEach(([x, y]) => { g.beginPath(); g.moveTo(110, y); g.lineTo(x - 22, y); g.moveTo(x + 22, y); g.lineTo(W - 110, y); g.stroke();
        g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 12, y); g.lineTo(x, y + 9); g.lineTo(x - 12, y); g.closePath(); g.fill(); }); });
      root.setProperty('--gframe', `url(${cv.toDataURL()})`);
    }
    root.setProperty('--swirlP', flow(['#ffc2e6', '#c6e8ff', '#fff3b3', '#dccbff', '#c2ffe6', '#ffd4bd', '#cbdcff'], '#eef1f7', 22, 11));
    root.setProperty('--swirlV', flow(['#ff3d9a', '#ffcf3d', '#2dff9e', '#2dc6ff', '#9a4dff', '#ff7a2d', '#3dfff0', '#ff4df0'], '#120a1b', 20, 23));
  }

  /* ---------- Kippen: Finger, Maus, Bewegungssensor ---------- */
  const active = new Set(); let raf = 0; let gyro = null;
  const clamp = v => Math.min(1, Math.max(0, v));
  function tilt(el, o = {}) {
    const s = { x: .5, y: .5, tx: .5, ty: .5, g: 0, tg: 0, idle: !!o.idle, hold: false, t: Math.random() * 6 };
    el._t = s;
    const move = e => { const r = el.getBoundingClientRect(); s.tx = clamp((e.clientX - r.left) / r.width); s.ty = clamp((e.clientY - r.top) / r.height); s.hold = true; s.tg = 1; wake(el); };
    const end = () => { s.hold = false; s.tx = .5; s.ty = .5; s.tg = 0; wake(el); };
    el.addEventListener('pointerdown', move);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') end(); });
    if (s.idle) wake(el);
  }
  function wake(el) { active.add(el); if (!raf) raf = requestAnimationFrame(loop); }
  function loop() {
    raf = 0;
    for (const el of active) {
      const s = el._t;
      if (!el.isConnected) { active.delete(el); continue; }
      if (!s.hold && gyro && el.classList.contains('gyro')) { s.tx = gyro.x; s.ty = gyro.y; s.tg = .8; }
      else if (s.idle && !s.hold) { s.t += .011; s.tx = .5 + Math.sin(s.t) * .24; s.ty = .5 + Math.cos(s.t * .77) * .17; s.tg = .6; }
      s.x += (s.tx - s.x) * .11; s.y += (s.ty - s.y) * .11; s.g += (s.tg - s.g) * .09;
      const px = (s.x - .5) * 2, py = (s.y - .5) * 2, st = el.style;
      st.setProperty('--rx', (-py * 12).toFixed(2) + 'deg');
      st.setProperty('--ry', (px * 15).toFixed(2) + 'deg');
      st.setProperty('--mx', (s.x * 100).toFixed(1) + '%');
      st.setProperty('--my', (s.y * 100).toFixed(1) + '%');
      st.setProperty('--px', px.toFixed(3)); st.setProperty('--py', py.toFixed(3));
      st.setProperty('--hyp', Math.min(1, Math.hypot(px, py)).toFixed(3));
      st.setProperty('--g', s.g.toFixed(3));
      const still = Math.abs(s.tx - s.x) < .0015 && Math.abs(s.ty - s.y) < .0015 && Math.abs(s.tg - s.g) < .005;
      if (!s.idle && !(gyro && el.classList.contains('gyro')) && still) active.delete(el);
    }
    if (active.size) raf = requestAnimationFrame(loop);
  }
  async function enableGyro() {
    const D = window.DeviceOrientationEvent; if (!D) throw new Error('none');
    if (typeof D.requestPermission === 'function') { const p = await D.requestPermission(); if (p !== 'granted') throw new Error('denied'); }
    window.addEventListener('deviceorientation', e => {
      if (e.gamma == null) return;
      gyro = { x: clamp(.5 + e.gamma / 50), y: clamp(.5 + (e.beta - 45) / 50) };
      document.querySelectorAll('.card.gyro').forEach(wake);
    });
  }


  /* Demo-Motive für Karten ohne eigene Bilder (Platzhalter-Figur „Lumora“) */
  const hasOwn = c => !!(c.img && (c.img.art || c.img.cut || c.img.bg));
  function demoView(c, on) {
    const fx = fxOf(c);
    if (!on || hasOwn(c)) return { img: c.img || {}, fx };
    const d = design(c), L = LAYOUT[d];
    let img;
    if (L === 'win') img = { art: 'demo/window.svg' };
    else if (d === 'alt') { img = { bg: 'demo/scene.svg', cut: 'demo/creature.svg' }; fx.cut = { z: .55, x: 0, y: 10 }; }
    else if (d === 'gold' || d === 'rainbow') img = { cut: 'demo/creature.svg' };
    else img = { bg: 'demo/scene.svg', cut: 'demo/creature.svg' };
    return { img, fx };
  }

  window.TCG = { TYPES, RAR, DESIGN, DNAME, LAYOUT, NEEDS, WANTS_CUT, FX0, design, fxOf, render, textures, tilt, enableGyro, pad, esc, hasOwn, demoView };
})();
