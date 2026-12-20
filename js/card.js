/* Karten-Engine: Rendern, Texturen, Kippen. Global: window.TCG */
(function () {
  const TYPES = {
    feuer:   { n: 'Feuer',   a: '#ff7a2e', b: '#8f1d12' },
    wasser:  { n: 'Wasser',  a: '#3aa0ff', b: '#0a2e6e' },
    pflanze: { n: 'Pflanze', a: '#59cf6c', b: '#0f4a24' },
    elektro: { n: 'Elektro', a: '#ffd23f', b: '#8a5a00' },
    psycho:  { n: 'Psycho',  a: '#c27bff', b: '#3d1170' },
    normal:  { n: 'Normal',  a: '#d4cdbd', b: '#4e4a42' }
  };
  const GLYPH = {
    feuer: '<path d="M12 2.2c.9 3.4 4.8 5.6 4.8 10.3a4.8 4.8 0 0 1-9.6 0c0-2.2 1-3.7 2.2-4.8 0 1.9.8 3.2 2.1 3.7C10.9 8.4 11.4 5.3 12 2.2z"/>',
    wasser: '<path d="M12 2.4C9 7 5.8 10.4 5.8 14.3a6.2 6.2 0 0 0 12.4 0C18.2 10.4 15 7 12 2.4z"/>',
    pflanze: '<path d="M4.2 19.8C4.2 10 10.2 4.2 19.8 4.2c0 9.6-5.8 15.6-15.6 15.6zm2.2-2.2 8.2-8.2-.9-.9-8.2 8.2z"/>',
    elektro: '<path d="M13.4 2 4.6 13.6h6l-1.2 8.4 9-11.8h-6.1z"/>',
    psycho: '<path d="M12 5.4c-5.8 0-9.8 6.6-9.8 6.6s4 6.6 9.8 6.6 9.8-6.6 9.8-6.6-4-6.6-9.8-6.6zm0 10.2a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"/>',
    normal: '<path d="M12 2.2l2.7 7.1 7.1 2.7-7.1 2.7L12 21.8l-2.7-7.1L2.2 12l7.1-2.7z"/>'
  };
  const BUILTIN = new Set(Object.keys(TYPES));
  /* Symbole für eigene Kartentypen (Editor → Kartentypen) */
  const GLYPHS = {
    flamme: ['Flamme', GLYPH.feuer], tropfen: ['Tropfen', GLYPH.wasser], blatt: ['Blatt', GLYPH.pflanze], blitz: ['Blitz', GLYPH.elektro],
    auge: ['Auge', GLYPH.psycho], funke: ['Funke', GLYPH.normal],
    stern: ['Stern', '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6-4.9-4.5 6.6-.8z"/>'],
    herz: ['Herz', '<path d="M12 20.5S3 15 3 8.9A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 9 2.3C21 15 12 20.5 12 20.5z"/>'],
    mond: ['Mond', '<path d="M15.5 3.2A8.8 8.8 0 1 0 20.8 15 7 7 0 0 1 15.5 3.2z"/>'],
    krone: ['Krone', '<path d="M3 17.5h18l-1.3-10-4.5 3.8L12 4.5l-3.2 6.8-4.5-3.8zM3.5 19h17v2.4h-17z"/>'],
    raute: ['Raute', '<path d="M12 2.5 21 12l-9 9.5L3 12z"/>'],
    schild: ['Schild', '<path d="M12 2.5 20 5.5v6c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10v-6z"/>'],
    schaedel: ['Schädel', '<path fill-rule="evenodd" d="M12 2.8a8 8 0 0 0-8 8c0 2.6 1.2 4.4 3 5.6v3.8h2.4v-2h1.4v2h2.4v-2h1.4v2H17v-3.8c1.8-1.2 3-3 3-5.6a8 8 0 0 0-8-8zM9 13.2a1.9 1.9 0 1 1 0-3.8 1.9 1.9 0 0 1 0 3.8zm6 0a1.9 1.9 0 1 1 0-3.8 1.9 1.9 0 0 1 0 3.8z"/>'],
    welle: ['Welle', '<path d="M2 8.5c2.5-2.5 4.5-2.5 7 0s4.5 2.5 7 0 4.5-2.5 6 0v4c-1.5-2.5-3.5-2.5-6 0s-4.5 2.5-7 0-4.5-2.5-7 0zm0 6c2.5-2.5 4.5-2.5 7 0s4.5 2.5 7 0 4.5-2.5 6 0v2.6c-1.5-2.5-3.5-2.5-6 0s-4.5 2.5-7 0-4.5-2.5-7 0z"/>'],
    kreis: ['Kreis', '<circle cx="12" cy="12" r="8"/>'],
    ring: ['Ring', '<path fill-rule="evenodd" d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4.2a4.8 4.8 0 1 1 0 9.6 4.8 4.8 0 0 1 0-9.6z"/>'],
    dreieck: ['Dreieck', '<path d="M12 3 22 20.5H2z"/>'],
    kristall: ['Kristall', '<path d="M8 2.5h8l4 6-8 13-8-13z"/>'],
    pfeil: ['Pfeil', '<path d="M12 2.5 20.5 12H15v9.5H9V12H3.5z"/>']
  };
  /* Eigene Typen aus data/types.json hinzufügen: { key: { n, a, b, g } } */
  function addTypes(defs) {
    for (const k of Object.keys(TYPES)) if (!BUILTIN.has(k)) delete TYPES[k];
    for (const [k, v] of Object.entries(defs || {})) {
      if (!v || BUILTIN.has(k) || !/^[a-z0-9_]{1,32}$/.test(k)) continue;
      TYPES[k] = { n: String(v.n || k).slice(0, 18), a: v.a || '#d4cdbd', b: v.b || '#4e4a42', g: GLYPHS[v.g] ? v.g : 'funke', own: true };
    }
  }
  async function loadTypes() {
    try { const r = await fetch('data/types.json', { cache: 'no-store' }); if (r.ok) addTypes((await r.json()).types); } catch (_) { /* keine eigenen Typen */ }
  }
  const RAR = {
    p1: { lad: 'p', n: 1, label: '1 Punkt' }, p2: { lad: 'p', n: 2, label: '2 Punkte' },
    p3: { lad: 'p', n: 3, label: '3 Punkte' }, p4: { lad: 'p', n: 4, label: '4 Punkte' },
    s1: { lad: 's', n: 1, label: '1 Stern' }, s2: { lad: 's', n: 2, label: '2 Sterne' },
    fe: { lad: 'x', n: 0, label: 'First Edition' }, // 14.12.2026: First-Edition-Versionen (ID = 1000 + Karte)
    s3: { lad: 's', n: 3, label: '3 Sterne' }, s4: { lad: 's', n: 4, label: '4 Sterne' },
    s5: { lad: 's', n: 5, label: '5 Sterne' },
    x1: { lad: 'x', n: 1, label: '1 Shiny-Stern' }, x2: { lad: 'x', n: 2, label: '2 Shiny-Sterne' },
    x3: { lad: 'x', n: 3, label: '3 Shiny-Sterne' },
    x4: { lad: 'x', n: 4, label: 'Promo · 4 Shiny-Sterne' }, x5: { lad: 'x', n: 4, label: 'Weihnachts-Promo' },
    k1: { lad: 'k', n: 1, label: 'Krone' }, k2: { lad: 'k', n: 1, label: 'Krone' },
    u1: { lad: 'u', n: 1, label: '1 von 1' }, u2: { lad: 'u', n: 1, label: '1 von 1' },
    /* 15.12.2026: Clan-Karten (Nr. 501–516), nur über Clan-Boss und Clan-Aufgaben */
    c1: { lad: 'c', n: 1, label: 'Clan · Common' }, c2: { lad: 'c', n: 2, label: 'Clan · Rainbow' }, c3: { lad: 'c', n: 3, label: 'Clan · Full Art' }, c4: { lad: 'c', n: 4, label: 'Clan · Ultra Rare' },
    d1: { lad: 'x', n: 3, label: 'Sonder-Design' } // 15.12.2026: Design-Karten 601–610 (nur Labor/Editor, nicht ziehbar)
  };
  const DESIGN = { p1: 'base', p2: 'base', p4: 'ex', s1: 'alt', s2: 'fullex', s3: 'rainbow', s4: 'altex', s5: 'gold', x1: 'shiny1', x2: 'shiny2', x3: 'shiny3', x4: 'rosegold', x5: 'xmas', k1: 'galaxy', k2: 'diamond', u1: 'hole', u2: 'icy', fe: 'first', c1: 'base', c2: 'rainbow', c3: 'fullex', c4: 'clanult' };
  const DNAME = { obsidian: 'Obsidian · 1 von 1', allmacht: 'Allmacht · Zeit & Realität', trio: '3-in-1 Wackelbild', ring: 'Goldener Runenring', riss: 'Realitätsriss', zeit: 'Zeitraffer', hoelle: 'Höllenfeuer', meer: 'Tiefsee', erde: 'Fels & Erde', wind: 'Sturmwind', elemente: 'Vier Elemente', usa: 'America', turbo: 'Turbo-Tech', clanult: 'Clan · Ultra Rare · Kriegsschmiede', first: 'First Edition · Himmel', first2: 'First Edition · Himmelsthron', base: 'Standard', holo: 'Holo', reverse: 'Reverse Holo', ex: 'EX', alt: 'Alt Art', fullex: 'Full Art EX', rainbow: 'Rainbow EX', altex: 'Alt Art EX', gold: 'Gold', shiny1: 'Shiny', shiny2: 'Shiny EX', shiny3: 'Ultra Rare Shiny EX', rosegold: 'Promo Roségold', xmas: 'Weihnachten', galaxy: 'Galaxy', diamond: 'Diamant', hole: 'Black Hole', icy: 'Gold Rainbow Galaxy Iced Out' };
  const LAYOUT = { obsidian: 'full', allmacht: 'full', trio: 'full', ring: 'full', riss: 'full', zeit: 'full', hoelle: 'full', meer: 'full', erde: 'full', wind: 'full', elemente: 'full', usa: 'full', turbo: 'full', clanult: 'full', base: 'win', holo: 'win', reverse: 'win', shiny1: 'win', ex: 'ex', alt: 'full', fullex: 'full', rainbow: 'full', altex: 'full', gold: 'full', shiny2: 'full', shiny3: 'full', rosegold: 'full', xmas: 'full', galaxy: 'full', diamond: 'full', hole: 'full', icy: 'full', first: 'full', first2: 'full' };
  const EXD = new Set(['ex', 'fullex', 'rainbow', 'altex', 'shiny2', 'shiny3']);
  const STAGE = { basis: 'Basis', entw1: '1. Entwicklung', entw2: '2. Entwicklung' };
  /* Welche Bilddateien ein Design nutzt + erwartetes Seitenverhältnis (Breite/Höhe) */
  const NEEDS = {
    win:  { art: 1.5 },               // 1500 × 1000
    ex:   { art: 63 / 88, bg: 63 / 88 },
    full: { art: 63 / 88, bg: 63 / 88 } // 1260 × 1760
  };
  const WANTS_CUT = new Set(['rainbow', 'gold', 'shiny2']);
  const FX0 = { art: { z: 1, x: 0, y: 0 }, cut: { z: 1, x: 0, y: 0 }, cutL: { z: 1, x: 0, y: 0 }, cutR: { z: 1, x: 0, y: 0 }, bg: { z: 1, x: 0, y: 0 }, foil: 1, glitter: 1, depth: 1, tint: { f: null, a: 0 } };
  /* Farbfilter fürs Artwork: f = CSS-Filter je Stärke a (0–1), o = Farbschicht [Hintergrund, Mischmodus, max. Deckkraft] */
  const TINTS = {
    klar:        { n: 'Klarheit',        f: a => `saturate(${1 + .35 * a}) contrast(${1 + .12 * a}) brightness(${1 + .03 * a})`, o: ['radial-gradient(ellipse at 50% 40%,rgba(255,255,255,.4),transparent 70%)', 'soft-light', .8] },
    holo:        { n: 'Holo-Schimmer',   f: a => `saturate(${1 + .4 * a})`, o: ['linear-gradient(115deg,#ff6fae,#ffd36b,#6dffb0,#5fd2ff,#9b7bff)', 'soft-light', .55] },
    reverse:     { n: 'Silberglanz',     f: a => `brightness(${1 + .06 * a}) contrast(${1 + .1 * a})`, o: ['linear-gradient(160deg,#c9d6ff,#ffffff 40%,#b8c4e0)', 'soft-light', .6] },
    chrom:       { n: 'Chrom',           f: a => `saturate(${1 - .35 * a}) contrast(${1 + .25 * a}) hue-rotate(${-6 * a}deg)`, o: ['linear-gradient(180deg,#9fb4d8,#20283a)', 'overlay', .45] },
    aquarell:    { n: 'Aquarell',        f: a => `saturate(${1 - .25 * a}) brightness(${1 + .1 * a}) contrast(${1 - .08 * a})`, o: ['linear-gradient(160deg,#ffe3f1,#e3f3ff 50%,#fff7d6)', 'soft-light', .7] },
    glut:        { n: 'Glut',            f: a => `saturate(${1 + .45 * a}) contrast(${1 + .12 * a})`, o: ['linear-gradient(180deg,#ff7a2e,#ff2e7a 60%,#5a1aa0)', 'soft-light', .6] },
    regenbogen:  { n: 'Regenbogen',      f: a => `saturate(${1 + .3 * a})`, o: ['linear-gradient(125deg,#ffb3cf,#fff3a3,#c7f5b6,#a9e8ff,#c8b6ff)', 'color', .35] },
    kino:        { n: 'Kinoszene',       f: a => `contrast(${1 + .18 * a}) saturate(${1 + .15 * a})`, o: ['linear-gradient(180deg,#1fb7c9 0%,transparent 45%,#ff8a3d 100%)', 'soft-light', .6] },
    goldglanz:   { n: 'Goldglanz',       f: a => `sepia(${.7 * a}) saturate(${1 + .7 * a}) hue-rotate(${-8 * a}deg) brightness(${1 + .06 * a})`, o: ['linear-gradient(135deg,#fff1b8,#d39a2c 50%,#7a520d)', 'overlay', .5] },
    sternenstaub:{ n: 'Sternenstaub',    f: a => `brightness(${1 + .08 * a}) saturate(${1 + .2 * a})`, o: ['radial-gradient(circle at 30% 20%,#ffb3e6,transparent 55%),radial-gradient(circle at 70% 80%,#9fe8ff,transparent 55%)', 'screen', .45] },
    perlmutt:    { n: 'Perlmutt',        f: a => `brightness(${1 + .06 * a}) saturate(${1 - .1 * a})`, o: ['linear-gradient(135deg,#ffd6f5,#d6f3ff 35%,#fff6d6 65%,#e2d6ff)', 'soft-light', .75] },
    polarlicht:  { n: 'Polarlicht',      f: a => `saturate(${1 + .35 * a}) contrast(${1 + .1 * a})`, o: ['linear-gradient(160deg,#3dffb5 0%,transparent 40%,#b06bff 75%,#ff6fd8 100%)', 'soft-light', .65] },
    mondlicht:   { n: 'Mondlicht',       f: a => `hue-rotate(${12 * a}deg) saturate(${1 - .2 * a}) brightness(${1 - .05 * a})`, o: ['linear-gradient(#5f7cff,#1a1f4a)', 'soft-light', .6] },
    duester:     { n: 'Düster',          f: a => `contrast(${1 + .3 * a}) brightness(${1 - .22 * a}) saturate(${1 - .15 * a})`, o: ['radial-gradient(ellipse at 50% 45%,transparent 40%,#000 100%)', 'multiply', .7] },
    sw:          { n: 'Schwarz-Weiß',    f: a => `grayscale(${a}) contrast(${1 + .2 * a})`, o: null }
  };
  /* Passender Filter je Kartendesign (Seltenheit) */
  const TINT_FOR = { base: 'klar', holo: 'holo', reverse: 'reverse', ex: 'chrom', alt: 'aquarell', fullex: 'glut', rainbow: 'regenbogen', altex: 'kino', gold: 'goldglanz', shiny1: 'sternenstaub', shiny2: 'perlmutt', shiny3: 'polarlicht' };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const attr = s => esc(s).replace(/\(/g, '%28').replace(/\)/g, '%29');
  const pad = n => String(n).padStart(3, '0');
  const SET = { total: 162 }; // Anzahl Karten im Set (aus data/cards.json, ohne entfernte Nummern)
  const design = c => c.design === 'trio' ? 'trio' : c.design && XD[c.design] ? c.design : c.rarity === 'fe' ? design({ ...c, rarity: c.baseRar || 'x2' }) : c.rarity === 'p3' ? (c.variant === 'reverse' ? 'reverse' : 'holo') : DESIGN[c.rarity];
  const fxOf = c => {
    const f = c.fx || {};
    const tri = c.design === 'trio' || f.cutL || f.cutR ? { cutL: { ...FX0.cut, ...(f.cutL || f.cut) }, cutR: { ...FX0.cut, ...(f.cutR || f.cut) } } : {}; // Trilogie: eigener Freisteller links/rechts
    return { ...tri, art: { ...FX0.art, ...f.art }, cut: { ...FX0.cut, ...f.cut }, bg: { ...FX0.bg, ...f.bg },
      foil: f.foil ?? 1, glitter: f.glitter ?? 1, depth: f.depth ?? 1, tint: { ...FX0.tint, ...f.tint } };
  };
  const ti = (type, cls = '') => {
    const t = TYPES[type] || TYPES.normal, g = t.own ? GLYPHS[t.g][1] : GLYPH[type] || GLYPH.normal;
    return `<span class="ti ${cls}" style="--ia:${t.a};--ib:${t.b}"><svg viewBox="0 0 24 24" aria-hidden="true">${g}</svg></span>`;
  };
  const rsym = r => { const R = RAR[r]; let s = ''; for (let i = 0; i < R.n; i++) s += `<i class="rs rs-${R.lad}"></i>`; return `<span class="rsy" aria-label="${R.label}">${s}</span>`; };
  const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* First Edition „Himmelskarte“: Lichtstrahlen von oben, Heiligenschein, Wolken, aufsteigende Lichtfunken, Regenbogen-Prisma,
     LED-Lauflicht; Typ 2 (Kronen, 1 von 1) zusätzlich drehendes Himmelssiegel und Blitz-Schimmer. Nur transform/opacity animiert. */
  /* First Edition (14.12.2026 v3): Karte sieht aus wie die normale Karte, dazu „heilige“ Effekte – je seltener, desto mehr.
     Stufe 1 ✦✦ · 2 ✦✦✦ · 3 Promo/Weihnachten · 4 Kronen · 5 1 von 1. Nur transform/opacity animiert. */
  const FE_T = { x2: 1, x3: 2, x4: 3, x5: 3, k1: 4, k2: 4, u1: 5, u2: 5 };
  function heaven(id, t) {
    const r = rng(id * 97 + 13); let rise = '';
    for (let i = 0; i < [0, 7, 11, 14, 18, 24][t]; i++) { const x = (4 + r() * 92).toFixed(1), s = (.5 + r() * (1 + t * .2)).toFixed(2), d = (3.5 + r() * 4).toFixed(2), dl = (-r() * 7).toFixed(2); rise += `<b style="left:${x}%;width:${s}cqw;height:${s}cqw;animation-duration:${d}s;animation-delay:${dl}s"></b>`; }
    return `<div class="c-hv"><i class="hv-glow"></i>${t >= 2 ? '<i class="hv-rays"></i>' : ''}${t >= 3 ? '<i class="hv-halo"></i>' : ''}${t >= 4 ? '<i class="hv-sigil"></i>' : ''}${t >= 5 ? '<i class="hv-bolt"></i>' : ''}${t >= 3 ? '<i class="hv-cloud a"></i>' : ''}${t >= 5 ? '<i class="hv-cloud b"></i>' : ''}<i class="hv-prism"></i><div class="hv-rise">${rise}</div></div>
      <div class="c-led"><i class="a"></i><i class="b"></i></div><i class="fe-rim"></i>${feStamp(id)}${feStamp2(id)}`;
  }
  /* 16.12.2026: zweiter kleiner Stempel – wann die Karte zuerst gezogen wurde und wie oft sie da im Umlauf war (Daten: /api/fe → window.FE_INFO) */
  function feStamp2(id) {
    const f = window.FE_INFO && window.FE_INFO[id > 500000 ? id - 500000 : id - 1000]; if (!f) return '';
    const d = new Date(f.t), dd = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
    return `<div class="fe-st2"><small>Gezogen</small><b>${dd}</b><em>${f.n}× im Umlauf</em></div>`;
  }
  /* First-Edition-Stempel: echter Stempelabdruck (Ringe, umlaufende Schrift, „1st“), Tinte mit Lücken und rauen Kanten,
     glänzend-babyblau, Glitzer + Glanzlicht darüber. SVG, einmal gezeichnet (Filter nicht animiert). */
  function feStamp(id) {
    const p = `fep${id}`, f = `fef${id}`, g = `feg${id}`;
    return `<div class="fe-stamp"><svg viewBox="0 0 200 200" aria-hidden="true"><defs>
      <linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2fbff"/><stop offset=".35" stop-color="#8fd8ff"/><stop offset=".55" stop-color="#3f9fe6"/><stop offset=".75" stop-color="#bfeaff"/><stop offset="1" stop-color="#4fb0f0"/></linearGradient>
      <filter id="${f}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="${id % 97}" result="n"/>
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.7 1.55" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in" result="c"/>
        <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="${(id * 7) % 89}" result="w"/><feDisplacementMap in="c" in2="w" scale="4"/></filter>
      <path id="${p}" d="M100,100 m-70,0 a70,70 0 1,1 140,0 a70,70 0 1,1 -140,0"/></defs>
      <g filter="url(#${f})" fill="#1a78d4" stroke="#1a78d4">
        <circle cx="100" cy="100" r="93" fill="none" stroke-width="8"/><circle cx="100" cy="100" r="82" fill="none" stroke-width="2.5"/>
        <circle cx="100" cy="100" r="54" fill="none" stroke-width="3"/><circle cx="100" cy="100" r="48" fill="none" stroke-width="1.2" stroke-dasharray="3 4"/>
        <text font-family="'Cinzel Decorative','Times New Roman',serif" font-weight="900" font-size="19" letter-spacing="2.2" stroke="none"><textPath href="#${p}" startOffset="0">★ FIRST EDITION ★ FIRST EDITION</textPath></text>
        <text x="96" y="118" text-anchor="middle" font-family="'Cinzel Decorative','Times New Roman',serif" font-weight="900" font-size="54" stroke="none">1</text>
        <text x="128" y="92" text-anchor="middle" font-family="'Cinzel Decorative','Times New Roman',serif" font-weight="900" font-size="22" stroke="none">st</text>
        <text x="100" y="140" text-anchor="middle" font-family="'Cinzel Decorative','Times New Roman',serif" font-weight="900" font-size="11" letter-spacing="2" stroke="none">EDITION</text>
      </g></svg><i class="fs-glit"></i><i class="fs-shine"></i></div>`;
  }
  const FXQ = () => (window.FXQ > 0 && window.FXQ < 3 ? window.FXQ : 3); // Effekt-Stufe je Gerät (perf.js): 3 Maximal, 2 Mittel, 1 Spar
  function sparks(id, n, region) {
    const q = FXQ(); n = q === 3 ? n : Math.round(n * (q === 2 ? .5 : .2));
    const r = rng(id * 97 + 13); let h = '';
    for (let i = 0; i < n; i++) {
      const x = region ? 6 + r() * 88 : 6 + r() * 88, y = region ? 6 + r() * 88 : 5 + r() * 90;
      const sz = (3 + r() * 7).toFixed(1), d = (-r() * 3).toFixed(2), t = (2 + r() * 1.8).toFixed(2), hu = Math.floor(r() * 360);
      // Leistung (ab 1.23, erst Admin + Tester über window.FAST_FX): feste Werte statt CSS-Variablen – sonst wird jeder Funke bei jeder Kippbewegung komplett neu berechnet
      h += FAST() ? `<i style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;width:${sz}cqw;height:${sz}cqw;animation-delay:${d}s;animation-duration:${t}s;color:hsla(${hu},100%,80%,.8)"></i>`
        : `<i style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--s:${sz};--d:${d}s;--t:${t}s;--h:${hu}"></i>`;
    }
    return `<div class="c-spark${FAST() ? ' fs' : ''}">${h}</div>`;
  }
  /* Black Hole (ab 1.23): Teilchen, die spiralförmig in die Mitte gezogen werden (feste Werte je Teilchen) */
  const FAST = () => !!window.FAST_FX;
  function fall(id, n) {
    const r = rng(id * 53 + 5); let h = '';
    for (let i = 0; i < n; i++) { const a = Math.floor(r() * 360), k = ((38 + r() * 34) / 50).toFixed(2), d = (-r() * 5).toFixed(2), t = (3.2 + r() * 2.6).toFixed(2), sz = (.5 + r() * 1.1).toFixed(2), hu = r() > .5 ? 28 : 205;
      h += `<b style="transform:rotate(${a}deg) scale(${k})"><i style="width:${sz}cqw;height:${(sz * .45).toFixed(2)}cqw;animation-delay:${d}s;animation-duration:${t}s;color:hsl(${hu},100%,72%)"></i></b>`; }
    return `<div class="bh-fall">${h}</div>`;
  }
  const BH = '<div class="bh-space"></div><div class="bh"><i class="bh-glow"></i><div class="bh-back"><div class="bh-tilt"><i class="bh-disk"></i><i class="bh-disk2"></i></div></div><i class="bh-hz"></i><i class="bh-photon"></i><div class="bh-front"><div class="bh-tilt"><i class="bh-disk"></i><i class="bh-disk2"></i></div></div></div><div class="bh-grid"></div>';
  const ICY = '<div class="c-gal ic"><i></i><b></b></div><div class="ic-rb"></div><div class="c-lat"></div><div class="ic-ice"></div><div class="ic-aice"></div><div class="ic-fl">' + [[12, 8], [86, 12], [50, 4], [8, 48], [92, 55], [18, 92], [80, 88], [62, 30], [30, 70]].map(([x, y], i) => `<i style="left:${x}%;top:${y}%;animation-delay:${(-i * .41).toFixed(2)}s"></i>`).join('') + '</div>';
  function orbs(id) {
    const r = rng(id * 31 + 7); let h = '';
    for (let i = 0; i < 10; i++) { const x = (r() * 100).toFixed(1), d = (-r() * 6).toFixed(2), t = (4 + r() * 3).toFixed(2), hu = Math.floor(r() * 360);
      h += FAST() ? `<span class="orb fs" style="left:${x}%;animation-delay:${d}s;animation-duration:${t}s;color:hsla(${hu},100%,75%,.6)"></span>` : `<span class="orb" style="--x:${x}%;--d:${d}s;--t:${t}s;--h:${hu}"></span>`; }
    return h;
  }

  /* ---------- 10 Sonder-Designs v2 (15.12.2026, Test Admin): im Editor für Gen-Karten wählbar (Feld design) ----------
     Jede Karte: Holo + Glitzer (folgt dem Kippen), Funkeln, Blitze mit Aufleuchten, drehender Regenbogen-Rand mit Zierecken, Leuchtschein.
     b = Ebene zwischen Hintergrund und Freisteller (bewegter Hintergrund), f = Ebene über dem Bild. Nur transform/opacity animiert. */
  const P = (id, n, f) => { const r = rng(id * 97 + n * 13 + 5); let h = ''; for (let i = 0; i < n; i++) h += f(r, i); return h; };
  const st = (r, i, k = 1) => `--x:${(r() * 100).toFixed(1)}%;--y:${(r() * 100).toFixed(1)}%;--d:${(-r() * 6 * k).toFixed(2)}s;--t:${(2 + r() * 3 * k).toFixed(2)}s;--s:${(.5 + r()).toFixed(2)}`;
  const RUNE2 = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  /* Texturen einmal erzeugen (SVG als Bild): Escher-Treppen und Zifferblatt */
  let dxT = false;
  function dxTex() {
    if (dxT) return; dxT = true;
    const pt = (o, x, y, z) => `${(o[0] + (x - y) * .866).toFixed(1)},${(o[1] + (x + y) * .5 - z).toFixed(1)}`;
    const poly = (ps, f) => `<polygon points="${ps.join(' ')}" fill="${f}"/>`;
    const stairs = (o, n, d, w, h) => { let s = ''; for (let k = 0; k < n; k++) { const a = k * d, b = a + d, z = (k + 1) * h;
      s += poly([pt(o, a, w, 0), pt(o, b, w, 0), pt(o, b, w, z), pt(o, a, w, z)], '#8f7ad8') + poly([pt(o, b, 0, 0), pt(o, b, w, 0), pt(o, b, w, z), pt(o, b, 0, z)], '#4b3a96')
        + poly([pt(o, a, 0, z), pt(o, b, 0, z), pt(o, b, w, z), pt(o, a, w, z)], '#f4efff');
      if (k % 3 === 2) s += poly([pt(o, a + 3, w, 0), pt(o, b - 3, w, 0), pt(o, b - 3, w, z * .5), pt(o, a + 3, w, z * .5)], '#0a0618'); } return s; };
    const block = (o, d, w, z) => poly([pt(o, 0, w, 0), pt(o, d, w, 0), pt(o, d, w, z), pt(o, 0, w, z)], '#8f7ad8') + poly([pt(o, d, 0, 0), pt(o, d, w, 0), pt(o, d, w, z), pt(o, d, 0, z)], '#4b3a96') + poly([pt(o, 0, 0, z), pt(o, d, 0, z), pt(o, d, w, z), pt(o, 0, w, z)], '#f4efff');
    const T = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" fill="#1c1240"/><g stroke="#07040f" stroke-width="1" stroke-linejoin="round">
      ${stairs([30, 130], 7, 11, 22, 9)}${block([150, 150], 30, 30, 12)}
      <g transform="rotate(180 120 120)">${stairs([30, 130], 7, 11, 22, 9)}</g><g transform="rotate(90 120 120)">${stairs([40, 120], 6, 11, 20, 9)}${block([160, 150], 26, 26, 30)}</g>
      <g transform="rotate(270 120 120)">${stairs([60, 110], 5, 11, 20, 9)}</g></g></svg>`;
    let tk = '', rn = ''; const RM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, r1 = i % 5 ? 178 : 166; tk += `<line x1="${(200 + Math.sin(a) * r1).toFixed(1)}" y1="${(200 - Math.cos(a) * r1).toFixed(1)}" x2="${(200 + Math.sin(a) * 190).toFixed(1)}" y2="${(200 - Math.cos(a) * 190).toFixed(1)}" stroke-width="${i % 5 ? 2 : 5}"/>`; }
    RM.forEach((t, i) => { const a = i * Math.PI / 6; rn += `<text x="${(200 + Math.sin(a) * 140).toFixed(1)}" y="${(210 - Math.cos(a) * 140).toFixed(1)}">${t}</text>`; });
    const D = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><g fill="none" stroke="#ffd98a"><circle cx="200" cy="200" r="194" stroke-width="4"/><circle cx="200" cy="200" r="160" stroke-width="1.5"/><circle cx="200" cy="200" r="112" stroke-width="2" stroke-dasharray="3 7"/>${tk}</g><g fill="#ffe9b0" font-family="Georgia,serif" font-size="28" font-weight="700" text-anchor="middle">${rn}</g></svg>`;
    const root = document.documentElement.style, u = s => `url("data:image/svg+xml,${encodeURIComponent(s.replace(/\s+/g, ' '))}")`;
    root.setProperty('--dxStairs', u(T)); root.setProperty('--dxDial', u(D));
    [0, 90, 180, 270].forEach((a, i) => root.setProperty(`--dxSt${i}`, u(T.replace('<rect width="240" height="240" fill="#1c1240"/>', `<rect width="240" height="240" fill="#1c1240"/><g transform="rotate(${a} 120 120)">`).replace('</g></svg>', '</g></g></svg>'))));
  }
  const gear = (cx, cy, r, n) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a0 = i * Math.PI / n, rr = i % 2 ? r * .82 : r, a1 = a0 + Math.PI / n * .55;
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a0) * rr).toFixed(1)} ${(cy + Math.sin(a0) * rr).toFixed(1)}L${(cx + Math.cos(a1) * rr).toFixed(1)} ${(cy + Math.sin(a1) * rr).toFixed(1)}`; }
    return `<path d="${d}Z"/><circle cx="${cx}" cy="${cy}" r="${(r * .32).toFixed(1)}"/>`; };
  const ringSvg = (r, w, txt, cls) => `<svg class="${cls}" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="${cls}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c8"/><stop offset=".35" stop-color="#e3a83a"/><stop offset=".6" stop-color="#7a4a0a"/><stop offset=".8" stop-color="#ffd76a"/><stop offset="1" stop-color="#a86c12"/></linearGradient><path id="${cls}p" d="M100 ${100 - r}a${r} ${r} 0 1 1 0 ${2 * r}a${r} ${r} 0 1 1 0 -${2 * r}"/></defs><circle cx="100" cy="100" r="${r}" fill="none" stroke="url(#${cls}g)" stroke-width="${w}"/><circle cx="100" cy="100" r="${r + w / 2}" fill="none" stroke="#3a2004" stroke-width=".8"/><circle cx="100" cy="100" r="${r - w / 2}" fill="none" stroke="#3a2004" stroke-width=".8"/><text dy="3.2"><textPath href="#${cls}p">${txt}</textPath></text></svg>`;
  /* Blitz: gezackte Linie mit Ästen, zufällig je Karte */
  function bolt(r, k) {
    let x = 15 + r() * 70, y = -2, d = `M${x.toFixed(1)} ${y}`, br = '';
    while (y < 60 + r() * 40) { x += (r() - .5) * 16; y += 4 + r() * 7; d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
      if (r() < .25) { let bx = x, by = y, b = `M${bx.toFixed(1)} ${by.toFixed(1)}`; for (let j = 0; j < 4; j++) { bx += (r() - .3) * 12 * (r() < .5 ? -1 : 1); by += 3 + r() * 5; b += `L${bx.toFixed(1)} ${by.toFixed(1)}`; } br += `<path d="${b}" class="br"/>`; } }
    return `<svg class="dx-bolt" viewBox="0 0 100 140" preserveAspectRatio="none" style="--d:${(-r() * 7).toFixed(2)}s;--t:${(4.5 + k * 2.3 + r() * 2).toFixed(2)}s" aria-hidden="true"><path d="${d}"/>${br}</svg>`;
  }
  let KCAP = 9; // Trilogie: höchstens 1 Blitz je Ansicht (jeder Blitz ist eine kartengroße Ebene)
  const KIT = (id, nb = 2) => { const r = rng(id * 7 + 3); let h = ''; for (let k = 0; k < Math.min(nb, KCAP, FXQ() === 3 ? 9 : FXQ() === 2 ? 1 : 0); k++) h += bolt(r, k); return h + `<i class="dx-flash" style="--d:${(-r() * 7).toFixed(2)}s"></i>`; };
  const CORN = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M2 38V14Q2 2 14 2h24M8 38V16Q8 8 16 8h22M2 26q10 0 12-12"/><circle cx="14" cy="14" r="3.4"/></svg>';
  const RIM = `<div class="dx-rim"><i class="dx-rr"></i></div><div class="dx-rim2"></div><div class="dx-cn">${CORN}${CORN}${CORN}${CORN}</div>`;
  /* Scherben (zusammen ergeben sie die ganze Fläche) – jede mit anders gedrehter Schwerkraft */
  const SH = ['0 0,55% 0,40% 38%,0 30%', '55% 0,100% 0,100% 42%,62% 50%,40% 38%', '0 30%,40% 38%,62% 50%,48% 78%,0 70%', '62% 50%,100% 42%,100% 100%,70% 100%,48% 78%', '0 70%,48% 78%,70% 100%,0 100%'];
  const SHL = 'M0 30L40 38L55 0M40 38L62 50L100 42M62 50L48 78L0 70M48 78L70 100';
  const XD = {
    ring: { b: () => `<i class="rg-rays"></i><div class="rg-wrap">${ringSvg(78, 14, (RUNE2 + ' ').repeat(2), 'rg-a')}${ringSvg(56, 8, RUNE2, 'rg-b')}${ringSvg(34, 5, RUNE2.slice(0, 14), 'rg-c')}</div><i class="rg-glow"></i>`,
      f: id => KIT(id, 2) + P(id, 14, (r, i) => `<i class="dx-tw" style="${st(r, i)}"></i>`) + P(id + 1, 8, (r, i) => `<i class="dx-up" style="${st(r, i)}"></i>`) },
    riss: { b: id => `<i class="rs-void"></i><div class="rs-spin">${SH.map((p, i) => `<div class="rs-sh s${i}" style="clip-path:polygon(${p});background-image:var(--dxSt${[0, 1, 2, 3, 1][i]})"></div>`).join('')}</div>`
        + `<svg class="rs-pen a" viewBox="0 0 100 90" aria-hidden="true"><path d="M50 4L96 84H4Z M50 22L80 74H20Z M50 4L35 30 M96 84H66 M4 84L20 56"/></svg><svg class="rs-pen b" viewBox="0 0 100 90" aria-hidden="true"><path d="M50 4L96 84H4Z M50 22L80 74H20Z M50 4L35 30 M96 84H66 M4 84L20 56"/></svg>`,
      f: id => `<svg class="rs-crack" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${SHL}"/></svg><svg class="rs-glass" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true"><path d="${P(id, 11, (r, i) => { const a = i / 11 * Math.PI * 2 + r() * .3, l = 30 + r() * 60; return `M62 44L${(62 + Math.cos(a) * l * .5).toFixed(1)} ${(44 + Math.sin(a) * l * .6).toFixed(1)}L${(62 + Math.cos(a + .1) * l).toFixed(1)} ${(44 + Math.sin(a + .1) * l * 1.2).toFixed(1)}`; })}"/><circle cx="62" cy="44" r="4"/><circle cx="62" cy="44" r="9"/></svg>`
        + P(id, 7, (r, i) => `<i class="rs-gl" style="${st(r, i, .6)};top:${(r() * 92).toFixed(1)}%"></i>`) + P(id + 2, 8, (r, i) => `<i class="rs-chip" style="${st(r, i)};--dx:${((r() - .5) * 60).toFixed(1)}cqw;--dy:${((r() - .5) * 80).toFixed(1)}cqw;--rot:${(r() * 720 - 360).toFixed(0)}deg"></i>`) + KIT(id, 3) },
    zeit: { b: () => `<i class="zt-sky"></i><i class="zt-vx"></i><div class="zt-tun">${[0, 1, 2, 3].map(k => `<i class="zt-dial" style="--d:${(-k * 1.8).toFixed(1)}s"></i>`).join('')}</div>`
        + `<svg class="zt-gear g1" viewBox="0 0 100 100" aria-hidden="true">${gear(50, 50, 46, 14)}</svg><svg class="zt-gear g2" viewBox="0 0 100 100" aria-hidden="true">${gear(50, 50, 46, 10)}</svg><svg class="zt-gear g3" viewBox="0 0 100 100" aria-hidden="true">${gear(50, 50, 46, 18)}</svg>`
        + `<svg class="zt-trail" viewBox="0 0 200 200" aria-hidden="true">${[24, 38, 52, 66, 80, 94].map((r, i) => `<circle cx="100" cy="100" r="${r}" stroke-dasharray="${6 + i * 5} ${10 + i * 4}"/>`).join('')}</svg>`,
      f: id => `<div class="zt-clock"><i class="zt-h"></i><i class="zt-m"></i><i class="zt-s"></i><b></b></div>` + P(id, 6, (r, i) => `<i class="zt-st" style="${st(r, i, .5)}"></i>`) + P(id + 4, 8, (r, i) => `<i class="zt-sand" style="${st(r, i, .4)};left:${(44 + r() * 12).toFixed(1)}%"></i>`) + KIT(id, 2) },
    hoelle: { b: () => `<i class="hl-sky"></i><i class="hl-swirl"></i><svg class="hl-cr" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true"><path d="M0 118 L18 112 L26 124 L44 114 L58 126 L74 112 L100 120 M26 124 L30 140 M58 126 L52 140 M74 112 L84 98 M18 112 L10 96"/></svg>`,
      f: id => `<i class="hl-fl a"></i><i class="hl-fl b"></i><i class="hl-fl c"></i><i class="hl-heat"></i>` + P(id, 16, (r, i) => `<i class="hl-em" style="${st(r, i)}"></i>`) + KIT(id, 2) },
    meer: { b: () => `<i class="mr-deep"></i><i class="mr-pool"></i><i class="mr-ray a"></i><i class="mr-ray b"></i><i class="mr-ray c"></i><i class="mr-caus"></i>`,
      f: id => `<svg class="mr-wave" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 20 Q25 4 50 20 T100 20 T150 20 T200 20 T250 20 T300 20 T350 20 T400 20 V0 H0Z"/></svg>` + P(id, 12, (r, i) => `<i class="mr-bb" style="${st(r, i)}"></i>`) + KIT(id, 2) },
    erde: { b: id => `<i class="er-sky"></i><i class="er-strata"></i>` + P(id, 6, (r, i) => `<i class="er-rock" style="${st(r, i)};--w:${(10 + r() * 18).toFixed(1)}cqw;clip-path:polygon(${[0, 1, 2, 3, 4, 5].map(k => `${(50 + Math.cos(k * 1.05) * (35 + r() * 15)).toFixed(0)}% ${(50 + Math.sin(k * 1.05) * (35 + r() * 15)).toFixed(0)}%`).join(',')})"></i>`)
        + P(id + 9, 5, (r, i) => `<i class="er-cry" style="${st(r, i)};--h:${(6 + r() * 10).toFixed(1)}cqw;--rot:${(r() * 40 - 20).toFixed(0)}deg"></i>`),
      f: id => `<svg class="er-vein" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100 L20 96 L32 108 L50 98 L66 112 L84 100 L100 106 M32 108 L36 126 M66 112 L70 140 M50 98 L54 84"/></svg>` + P(id, 12, (r, i) => `<i class="er-dust" style="${st(r, i)}"></i>`) + KIT(id, 1) },
    wind: { b: () => `<i class="wd-sky"></i><svg class="wd-vx" viewBox="0 0 200 200" aria-hidden="true">${[30, 48, 66, 84].map((r, i) => `<circle cx="100" cy="100" r="${r}" stroke-dasharray="${40 + i * 20} ${30 + i * 10}"/>`).join('')}</svg><div class="wd-tor">${[0, 1, 2, 3, 4, 5, 6, 7].map(k => `<i style="--k:${k}"></i>`).join('')}</div><i class="wd-cl a"></i><i class="wd-cl b"></i>`,
      f: id => P(id, 8, (r, i) => `<i class="wd-ln" style="${st(r, i, .6)}"></i>`) + P(id + 7, 5, (r, i) => `<i class="wd-lf" style="${st(r, i)}"></i>`) + KIT(id, 2) },
    elemente: { b: () => `<i class="el-vx"></i><i class="el-vx b"></i><i class="el-core"></i>`,
      f: id => `<div class="el-orbit"><i class="el-o f"></i><i class="el-o w"></i><i class="el-o e"></i><i class="el-o a"></i></div><i class="el-shock"></i><i class="el-shock b"></i>` + P(id, 12, (r, i) => `<i class="el-p k${i % 4}" style="${st(r, i)}"></i>`) + KIT(id, 3) },
    usa: { b: () => `<i class="us-rays"></i><div class="us-flag"><i class="us-stripes"></i><i class="us-canton"></i></div>`,
      f: id => `<i class="us-big"></i>` + P(id, 5, (r, i) => `<i class="us-fw" style="${st(r, i)};--h:${['#ff3b4f', '#ffffff', '#3b7bff', '#ffd76a'][i % 4]}"></i>`) + P(id + 3, 10, (r, i) => `<i class="us-star" style="${st(r, i)}"></i>`) + KIT(id, 1) },
    turbo: { b: () => `<i class="tb-grid"></i><div class="tb-floor"><i></i></div><svg class="tb-circ" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true"><path d="M0 20 H30 L40 30 H70 M100 50 H72 L62 40 M0 90 H24 L34 80 H60 L70 90 H100 M50 140 V110 L40 100 M80 140 V118 L90 108"/></svg>`,
      f: id => `<i class="tb-scan"></i><svg class="tb-hud" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="80" stroke-dasharray="30 12 6 12"/><circle cx="100" cy="100" r="64" stroke-dasharray="4 8"/><circle cx="100" cy="100" r="92" stroke-dasharray="60 30"/></svg>` + P(id, 8, (r, i) => `<i class="tb-sp" style="${st(r, i, .4)}"></i>`) + P(id + 5, 6, (r, i) => `<i class="tb-pulse" style="${st(r, i)}"></i>`) + KIT(id, 3) }
  };
  /* Allmacht: Zeit und Realität verschmelzen – Zifferblatt-Tunnel + Escher-Scherben, goldene Strahlen, Singularität mit Runenring, Zahnräder */
  XD.allmacht = {
    b: id => `<i class="am-sky"></i><i class="rg-rays"></i><i class="zt-vx"></i><div class="zt-tun">${[0, 1, 2, 3].map(k => `<i class="zt-dial" style="--d:${(-k * 1.8).toFixed(1)}s"></i>`).join('')}</div>`
      + `<div class="rs-spin am-sh">${SH.map((p, i) => `<div class="rs-sh s${i}" style="clip-path:polygon(${p});background-image:var(--dxSt${[2, 3, 0, 1, 3][i]})"></div>`).join('')}</div>`
      + `<svg class="zt-gear g1" viewBox="0 0 100 100" aria-hidden="true">${gear(50, 50, 46, 14)}</svg><svg class="zt-gear g3" viewBox="0 0 100 100" aria-hidden="true">${gear(50, 50, 46, 18)}</svg>`
      + `<svg class="rs-pen a" viewBox="0 0 100 90" aria-hidden="true"><path d="M50 4L96 84H4Z M50 22L80 74H20Z M50 4L35 30 M96 84H66 M4 84L20 56"/></svg>`
      + `<div class="am-core"><i></i><div class="rg-wrap am-ring">${ringSvg(78, 12, (RUNE2 + ' ').repeat(2), 'am-a')}</div></div>`,
    f: id => `<svg class="rs-crack" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${SHL}"/></svg><div class="zt-clock am-clock"><i class="zt-h"></i><i class="zt-m"></i><i class="zt-s"></i><b></b></div>`
      + P(id, 6, (r, i) => `<i class="rs-chip" style="${st(r, i)};--dx:${((r() - .5) * 60).toFixed(1)}cqw;--dy:${((r() - .5) * 80).toFixed(1)}cqw;--rot:${(r() * 720 - 360).toFixed(0)}deg"></i>`)
      + P(id + 2, 10, (r, i) => `<i class="dx-tw" style="${st(r, i)}"></i>`) + P(id + 4, 6, (r, i) => `<i class="zt-sand" style="${st(r, i, .4)};left:${(44 + r() * 12).toFixed(1)}%"></i>`) + KIT(id, 3)
  };
  /* Obsidian (17.12.2026, 1 von 1 der Gen 2): schwarzes Vulkanglas mit Facetten-Glanz, glühende rote Risse, rote Blitze, Rauch und Glut */
  const OBF = ['0 0,38% 0,30% 22%,0 18%', '38% 0,72% 0,64% 26%,30% 22%', '72% 0,100% 0,100% 30%,64% 26%', '0 18%,30% 22%,22% 52%,0 48%', '30% 22%,64% 26%,58% 56%,22% 52%',
    '64% 26%,100% 30%,100% 58%,58% 56%', '0 48%,22% 52%,30% 80%,0 78%', '22% 52%,58% 56%,66% 84%,30% 80%', '58% 56%,100% 58%,100% 86%,66% 84%', '0 78%,30% 80%,34% 100%,0 100%', '30% 80%,66% 84%,62% 100%,34% 100%', '66% 84%,100% 86%,100% 100%,62% 100%'];
  const OBL = 'M0 18L30 22L38 0M30 22L64 26L72 0M64 26L100 30M30 22L22 52L0 48M64 26L58 56L22 52M58 56L100 58M22 52L30 80L0 78M58 56L66 84L30 80M66 84L100 86M30 80L34 100M66 84L62 100';
  XD.obsidian = {
    b: id => `<i class="ob-void"></i><div class="ob-glass">${OBF.map((p, i) => `<i class="ob-f" style="clip-path:polygon(${p});--k:${i}"></i>`).join('')}</div>`
      + `<svg class="ob-vein" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${OBL}"/></svg><i class="ob-smoke a"></i><i class="ob-smoke b"></i><i class="ob-eye"></i>`,
    f: id => `<i class="ob-sheen"></i>` + KIT(id, 3) + P(id, 14, (r, i) => `<i class="ob-em" style="${st(r, i)}"></i>`) + `<b class="ob-one">1 OF 1</b>`
  };
  window.TCG_XD = [...Object.keys(XD), 'trio'];
  /* 3-in-1 Wackelbild (15.12.2026, Test Admin): je nach Neigung links / Mitte / rechts ein anderes Design (Feld trio: { l, c, r }, Bilder imgL / imgR optional).
     Übergang wie ein echtes Wackelbild: das nächste Design schiebt sich in feinen Streifen herein (CSS-Masken aus --px), dazu Regenbogen-Streifen. */
  /* Nur die gerade sichtbaren Ansichten bleiben eingeschaltet – die anderen werden ganz ausgeblendet (spart viel Grafikspeicher, iPhone stürzte sonst ab) */
  /* Trilogie: Ansicht je nach Neigung – nur Deckkraft/Verschiebung (GPU), Schritte auf 1/48 gerundet, damit nicht jedes Bild neu gesetzt wird */
  const ss = t => t * t * (3 - 2 * t); // weicher Ein-/Auslauf
  function trioView(el, px) {
    const ql = ss(Math.max(0, Math.min(1, (-px - .1) * 2.8))), qr = ss(Math.max(0, Math.min(1, (px - .1) * 2.8)));
    const k = Math.round(ql * 48) * 100 + Math.round(qr * 48); if (el._tq === k) return; el._tq = k;
    const P = el._tp || (el._tp = { l: el.querySelector('.tr-l'), c: el.querySelector('.tr-c'), r: el.querySelector('.tr-r'), s: el.querySelector('.tr-seam'), t: el.querySelector('.tr-tag'), g: el.querySelector('.c-glitter') });
    if (!P.l) return;
    const sm = (ql * (1 - ql) + qr * (1 - qr)) * 2.4, f = v => v.toFixed(3);
    el.classList.add('tq-on'); el.classList.toggle('tq-l', ql > 0); el.classList.toggle('tq-r', qr > 0); el.classList.toggle('tq-x', ql >= 1 || qr >= 1);
    if (window.PERF2) for (const [q, c, sd] of [[ql, 'tq-fl', 'l'], [qr, 'tq-fr', 'r']]) { // 15.12.2026: Grafikspeicher der verdeckten Seite nach kurzer Ruhe freigeben
      const tk = '_t' + c; if (q > 0) { clearTimeout(el[tk]); el[tk] = 0; el.classList.remove(c); trioBuild(el, P, sd, true); }
      else if (!el[tk] && !el.classList.contains(c)) el[tk] = setTimeout(() => { el[tk] = 0; if (!el.classList.contains(sd === 'l' ? 'tq-l' : 'tq-r')) { el.classList.add(c); trioBuild(el, P, sd, false); } }, 1200); }
    P.l.style.opacity = f(ql); P.l.style.transform = `translate3d(${f((1 - ql) * -5)}%,0,0) scale(${f(1.05 - ql * .05)})`;
    P.r.style.opacity = f(qr); P.r.style.transform = `translate3d(${f((1 - qr) * 5)}%,0,0) scale(${f(1.05 - qr * .05)})`;
    P.c.style.transform = `scale(${f(1 + Math.max(ql, qr) * .04)})`;
    if (P.s) P.s.style.opacity = f(sm);
    if (P.g) P.g.style.setProperty('--sm', f(sm / 2));
    if (P.t) { P.t.style.setProperty('--ql', f(ql)); P.t.style.setProperty('--qr', f(qr)); }
  }
  /* 15.12.2026 Leistung Trilogie: Kipp-Werte nicht an die ganze Karte (≈300 Elemente würden jedes Bild neu berechnet),
     sondern nur an die ~10 Elemente, die sie brauchen: Drehung + Schatten direkt, Holo/Glanz/Bild-Ebenen als eigene Werte */
  /* 15.12.2026 Leistung (window.PERF2): Kipp-Werte nicht mehr an die ganze Karte (alle ~100–400 Elemente wurden bei jedem Bild neu
     berechnet – vor allem First Edition), sondern nur an die Elemente, die sie wirklich benutzen. Welche das sind, wird einmal
     automatisch aus den CSS-Regeln gelesen (jede Regel mit var(--mx) usw. bzw. mit einer Animation, die solche Werte nutzt).
     Drehung + Schatten der Karte werden direkt gesetzt. Aussehen bleibt exakt gleich. */
  const TVRE = /var\(--(?:mx|my|px|py|hyp|g|lift|rx|ry)\)/;
  let VSEL = null, VSN = -1;
  const splitSel = t => { const o = []; let d = 0, cur = ''; for (const ch of t) { if (ch === '(') d++; else if (ch === ')') d--; if (ch === ',' && !d) { o.push(cur); cur = ''; } else cur += ch; } o.push(cur); return o; };
  function varSel() {
    const n = document.styleSheets.length; if (VSEL !== null && n === VSN) return VSEL; VSN = n;
    const sels = new Set(), kf = new Set(), an = [];
    const walk = rules => { for (const r of rules) { try {
      if (r.type === 7) { if (TVRE.test(r.cssText)) kf.add(r.name); }
      else if (r.type === 1) { const t = r.style.cssText; if (TVRE.test(t)) sels.add(r.selectorText); if (t.includes('animation')) an.push([t, r.selectorText]); }
      else if (r.cssRules) walk(r.cssRules);
    } catch (_) {} } };
    for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch (_) {} }
    const kre = kf.size ? new RegExp(`animation(?:-name)?\\s*:[^;]*\\b(?:${[...kf].map(x => x.replace(/[^\w-]/g, '')).join('|')})\\b`) : null; // Animationen, deren Keyframes die Werte nutzen
    if (kre) for (const [t, sel] of an) if (kre.test(t)) sels.add(sel);
    const out = new Set();
    for (const s0 of sels) for (let x of splitSel(s0)) { x = x.replace(/::?(?:before|after|-webkit-[\w-]+|placeholder|selection|marker)\b/g, '').trim(); if (!x) continue; try { document.querySelector(x); out.add(x); } catch (_) {} }
    return (VSEL = [...out].join(','));
  }
  function carriers(el) {
    const sel = varSel(), k = VSN + '|' + el.className.replace(/\btilting\b/, '');
    if (el._cvk === k) return el._cv; el._cvk = k; el._tk = '';
    if (!sel || !el.classList.contains('card') || el.matches(sel)) return (el._cv = null); // Karte selbst nutzt die Werte (z. B. Leuchten um die Karte) → wie bisher
    const all = [...el.querySelectorAll(sel)].filter(e => !e.classList.contains('c-rot')), set = new Set(all);
    const list = all.filter(e => { for (let p = e.parentElement; p && p !== el; p = p.parentElement) if (set.has(p)) return false; return true; });
    return (el._cv = { rot: el.querySelector('.c-rot'), list });
  }
  /* Drehung + Schatten: der Schatten liegt (mit PERF2) auf einer eigenen Ebene, die nur verschoben wird – vorher wurde für den
     wandernden Schatten bei jedem Bild die ganze Karte neu gemalt */
  function rotShadow(el, rot, px, py, rx, ry, lift) {
    const f = (v, n = 3) => v.toFixed(n), tr = `translate(${f(px * lift * 3)}cqw,${f(py * lift * 2)}cqw) rotateX(${f(rx, 2)}deg) rotateY(${f(ry, 2)}deg) scale(${f(1 + lift * .05)})`;
    rot.style.transform = tr;
    if (!window.PERF2) { rot.style.boxShadow = `${f(px * -3.5)}cqw ${f(2.5 - py * 3 + lift * 2)}cqw ${f(5 + lift * 3)}cqw rgba(0,0,0,.4),${f(px * -7)}cqw ${f(9 - py * 6 + lift * 5)}cqw ${f(16 + lift * 6)}cqw -5cqw rgba(0,0,0,.6)`; return; }
    let sh = el._sh; if (!sh || !sh.isConnected) { sh = el._sh = document.createElement('i'); sh.className = 'c-shd'; rot.before(sh); rot.style.boxShadow = 'none'; }
    sh.style.transform = `${tr} translate(${f(px * -4.5)}cqw,${f(py * -4 + lift * 3)}cqw) scale(${f(1 + lift * .03)})`;
  }
  function fastTilt(el, C, px, py, rx, ry, mx, my, hyp, g, lift) {
    const f = (v, n = 3) => v.toFixed(n), key = `${f(px)}|${f(py)}|${f(g, 3)}|${f(lift, 3)}`;
    if (el._tk === key) return; el._tk = key;
    if (C.rot) rotShadow(el, C.rot, px, py, rx, ry, lift);
    const v = [['--rx', f(rx, 2) + 'deg'], ['--ry', f(ry, 2) + 'deg'], ['--mx', f(mx, 1) + '%'], ['--my', f(my, 1) + '%'], ['--px', f(px)], ['--py', f(py)], ['--hyp', f(hyp)], ['--g', f(g)], ['--lift', f(lift)]];
    for (const e of C.list) { const t = e.style; if (e._spk ?? (e._spk = e.classList.contains('c-spark') && e.classList.contains('fs'))) { t.opacity = f(.75 + hyp * .25); continue; } for (const [n, x] of v) t.setProperty(n, x); } // Funken: Deckkraft direkt (sonst jedes Funken-Element neu berechnet)
  }
  function trioTilt(el, px, py, rx, ry, mx, my, hyp, g, lift) {
    const C = el._tc || (el._tc = { rot: el.querySelector('.c-rot'), fx: [...el.querySelectorAll('.c-glitter,.c-bands,.c-glare')], L: [...el.querySelectorAll('.tr-p .L-bg,.tr-p .L-cut,.tr-p .L-art')] });
    const f = (v, n = 3) => v.toFixed(n), key = `${f(px)}|${f(py)}|${f(g, 2)}|${f(lift, 2)}`;
    if (el._tk === key) return; el._tk = key;
    if (C.rot) rotShadow(el, C.rot, px, py, rx, ry, lift);
    for (const e of C.fx) { const t = e.style; t.setProperty('--mx', f(mx, 1) + '%'); t.setProperty('--my', f(my, 1) + '%'); t.setProperty('--hyp', f(hyp)); t.setProperty('--g', f(g)); }
    for (const e of C.L) { e.style.setProperty('--px', f(px)); e.style.setProperty('--py', f(py)); }
    trioView(el, px);
  }
  function trioHTML(c, img, fx) {
    dxTex();
    /* 15.12.2026: ein gemeinsamer Hintergrund, aber je Seite ein eigener Freisteller (img.cutL / img.cut / img.cutR, fehlt einer → Mitte) */
    const t = c.trio || {}, ds = [t.l, t.c, t.r].map((x, i) => XD[x] ? x : ['zeit', 'allmacht', 'riss'][i]), im = img || {}, f = fx;
    const cuts = [im.cutL ? [im.cutL, f.cutL || f.cut, 'L-cutL'] : [im.cut, f.cut, ''], [im.cut, f.cut, ''], im.cutR ? [im.cutR, f.cutR || f.cut, 'L-cutR'] : [im.cut, f.cut, '']];
    KCAP = 1;
    try { return trioP(c, ds, im, f, cuts); } finally { KCAP = 9; }
  }
  /* 15.12.2026 (window.PF3, Test Admin): Die linke/rechte Ansicht der Trilogie wird erst gebaut, wenn man kippt, und 1,2 s nachdem
     sie wieder verdeckt ist komplett entfernt (nicht nur versteckt) – so liegt fast immer nur EINE Ansicht im Grafikspeicher.
     Grund: das iPhone beendete die App bei der großen Trilogie-Karte (zu viel Grafikspeicher). */
  const TRLZ = new Map();
  function trioBuild(el, P, side, on) {
    const p = side === 'l' ? P.l : P.r; if (!p || !p.dataset.lz) return;
    if (on && !p.firstChild) { const h = TRLZ.get(p.dataset.lz); if (h) { p.innerHTML = h; el._tc = null; } }
    else if (!on && p.firstChild) { p.textContent = ''; el._tc = null; }
  }
  function trioP(c, ds, im, f, cuts) {
    return ['l', 'c', 'r'].map((k, i) => { const dd = ds[i], [cs, cf, cc] = cuts[i]; let a = '';
      if (im.bg) a += lay('bg', im.bg, f.bg); a += `<div class="L dx-back">${XD[dd].b(c.id + i * 11)}</div>`;
      if (cs) a += lay('cut', cs, cf, cc); else if (im.art) a += lay('art', im.art, f.art);
      if (!im.cut && !im.art && !im.bg) a += `<div class="ph">${ti(c.type)}<span>Artwork ${pad(c.base || c.id)}</span></div>`;
      const inner = `<div class="c-base"></div><div class="c-art">${a}</div><div class="dx-front">${XD[dd].f(c.id + i * 11)}</div>`;
      if (window.PF3 && k !== 'c') { let hh = 5381; for (let j = 0; j < inner.length; j++) hh = (hh * 33 + inner.charCodeAt(j)) | 0; const key = `${c.id}-${k}-${(hh >>> 0).toString(36)}`; TRLZ.set(key, inner); return `<div class="tr-p tr-${k} d-${dd}" data-lz="${key}"></div>`; } // Seiten erst beim Kippen bauen
      return `<div class="tr-p tr-${k} d-${dd}">${inner}</div>`; }).join('')
      + `<i class="tr-seam"></i><span class="tr-tag"><b>3 IN 1</b><i class="l"></i><i class="c"></i><i class="r"></i></span>`;
  }

  /* Clan-Karten: Wappen-Abzeichen + Ultra-Rare-Ebenen „Kriegsschmiede“ (Runenkreise, Glut, Flammen, Blitz) – nur transform/opacity animiert */
  const CREST = '<span class="clanb"><svg viewBox="0 0 40 46" aria-hidden="true"><path d="M20 1 39 7v14c0 12-8 20-19 24C9 41 1 33 1 21V7Z"/><path class="i" d="M20 9 29 13v8c0 7-4 11-9 14-5-3-9-7-9-14v-8Z"/><path class="s" d="m20 14 2.4 5 5.4.6-4 3.7 1.1 5.3-4.9-2.7-4.9 2.7 1.1-5.3-4-3.7 5.4-.6Z"/></svg></span><span class="clanr"></span>';
  const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  const runeRing = (r, k) => `<svg class="cu-ring cu-ring${k}" viewBox="0 0 200 200" aria-hidden="true"><defs><path id="cur${k}" d="M100 ${100 - r}a${r} ${r} 0 1 1 0 ${2 * r}a${r} ${r} 0 1 1 0 -${2 * r}"/></defs><circle cx="100" cy="100" r="${r + 7}"/><circle cx="100" cy="100" r="${r - 9}"/><text><textPath href="#cur${k}">${(k === 1 ? RUNES : [...RUNES].reverse().join('')).repeat(k === 1 ? 2 : 3)}</textPath></text></svg>`;
  const CULT = `<div class="cu-fx"><i class="cu-sky"></i><div class="cu-rings">${runeRing(78, 1)}${runeRing(52, 2)}</div><i class="cu-fl f1"></i><i class="cu-fl f2"></i><i class="cu-fl f3"></i><i class="cu-bolt"></i></div><div class="cu-rim"></div>`;
  function embers(id) {
    const r = rng(id * 53 + 11); let h = '<div class="cu-emb">';
    for (let i = 0; i < 26; i++) h += `<i style="left:${(r() * 100).toFixed(1)}%;--s:${(.5 + r() * 1).toFixed(2)};animation-delay:${(-r() * 4).toFixed(2)}s;animation-duration:${(2.6 + r() * 2.2).toFixed(2)}s;--dx:${(r() * 16 - 8).toFixed(1)}cqw"></i>`;
    return h + '</div>';
  }
  const tintOf = fx => { const t = fx.tint || {}, T = TINTS[t.f], a = Math.max(0, Math.min(100, +t.a || 0)) / 100; return T && a > 0 ? { T, a } : null; };
  /* o (optional, ab 1.23): { q: Mini-Vorschau als Platzhalter (Daten-URL), lazy: erst laden, wenn in der Nähe, fi: sanft einblenden } */
  const lay = (kind, src, f, cls = '', flt = '', o = null) =>
    `<div class="L L-${kind} ${cls}" style="--z:${f.z};--ox:${f.x};--oy:${f.y}${flt ? `;filter:${flt}` : ''}"><img src="${attr(src)}" alt="" draggable="false" decoding="async"${o && o.lazy ? ' loading="lazy"' : ''}${o && o.fi ? ' class="fi"' : ''}${o && o.q ? ` style="background:url('${o.q}') center/cover no-repeat"` : ''}></div>`;
  const lo = (img, kind) => img.o ? { q: img.o.q && img.o.q[kind], lazy: img.o.lazy, fi: kind === 'cut' && img.o.fi } : null;

  function artHTML(c, d, img, fx) {
    const has = img.art || img.cut || img.bg;
    if (!has) return `${d === 'rainbow' ? '<div class="rbg"></div>' : ''}<div class="ph">${ti(c.type)}<span>Artwork ${pad(c.base || c.id)}</span></div>`;
    let h = '';
    const tn = tintOf(fx), flt = tn ? tn.T.f(tn.a) : '';
    if (d === 'gold') {
      const src = img.cut || img.art, f = img.cut ? fx.cut : fx.art, u = attr(src);
      return `<div class="L L-relief"${flt ? ` style="filter:${flt}"` : ''}><div class="rel-emb"><div class="rel-m" style="--z:${f.z};--ox:${f.x};--oy:${f.y};-webkit-mask-image:url('${u}');mask-image:url('${u}')"><img src="${u}" alt="" draggable="false"></div></div></div>`;
    }
    if (d === 'rainbow') h += '<div class="rbg"></div>';
    if (d === 'shiny1' || d === 'shiny2') h += '<div class="field"></div>';
    if (img.bg && d !== 'rainbow' && d !== 'shiny2') h += lay('bg', img.bg, fx.bg, '', flt, lo(img, 'bg'));
    if (img.art && !(img.cut && (d === 'rainbow' || d === 'shiny2'))) h += lay('art', img.art, fx.art, '', flt, lo(img, 'art'));
    if (XD[d]) { dxTex(); h += `<div class="L dx-back">${XD[d].b(c.id)}</div>`; } // Sonder-Design: Ebene zwischen Hintergrund und Freisteller
    if (img.cut) {
      if (d === 'shiny2') h += lay('cut', img.cut, fx.cut, 'contour', '', lo(img, 'cut'));
      h += lay('cut', img.cut, fx.cut, '', flt, lo(img, 'cut'));
    }
    if (d === 'hole' && (img.art || img.cut)) { const k = img.art ? 'art' : 'cut', one = lay(k, img[k], fx[k], '', flt); h += `<div class="bh-lens">${[1, 2, 3].map(i => `<div class="bh-r bh-r${i}">${one}</div>`).join('')}</div>`; }
    if (tn && tn.T.o) h += `<div class="c-tint" style="background:${tn.T.o[0]};mix-blend-mode:${tn.T.o[1]};opacity:${(tn.T.o[2] * tn.a).toFixed(3)}"></div>`;
    return h;
  }

  function render(c, opt = {}) {
    const d = design(c), L = LAYOUT[d], t = TYPES[c.type] || TYPES.normal;
    const img = opt.img || c.img || {}, fx = opt.fx || fxOf(c);
    const art = `<div class="c-art">${artHTML(c, d, img, fx)}<div class="c-artfoil"></div>${d === 'shiny1' ? sparks(c.id, 11, true) : ''}</div>`;
    const nm = c.name ? esc(c.name) : '<span class="empty">Name</span>';
    /* Grobe Schätzung der Schriftgröße, damit lange Namen sofort passen; fit() misst danach genau nach */
    const nmk = c.name ? Math.min(1, (EXD.has(d) ? 12 : 14.5) / Math.max(1, [...c.name].length)).toFixed(3) : 1;
    const hp = c.hp ? esc(c.hp) : '<span class="empty">–</span>';
    const atkList = (c.attacks && c.attacks.length ? c.attacks : [null, null]).slice(0, 2);
    const crown = d === 'galaxy' || d === 'diamond' || d === 'icy', one1 = d === 'hole' || d === 'icy';
    const lby = window.LIM_BY ? window.LIM_BY(c) : ''; // 20.12.2026: 1-von-X-Karten zeigen, wer sie gezogen hat (Name bleibt beim Verkauf)
    const promo = d === 'rosegold' || d === 'xmas'; // Promo: 1. Attacke ist die Special
    const cc = !!c.rarity && c.rarity[0] === 'c'; // Clan-Karte
    const atks = atkList.map((a, i) => a
      ? `<div class="atk${promo && !i ? ' sp' : ''}"><span class="cost">${(a.cost && a.cost.length ? a.cost : [c.type]).map(x => ti(x)).join('')}</span><span class="an fit">${promo && !i ? '<i class="spt">SPECIAL</i>' : ''}${esc(a.name)}</span><span class="ad">${esc(a.dmg)}</span></div>`
      : `<div class="atk empty"><span class="cost">${ti(c.type)}</span><span class="an">Attacke</span><span class="ad">–</span></div>`).join('');
    const strip = L === 'win' ? `<div class="strip fit">${d === 'first' ? `1ST EDITION · Nr. ${pad(c.base || c.id - 1000)} · ${t.n}-Typ` : c.flavor ? esc(c.flavor) : cc ? `Clan-Karte · ${String(c.id - 500).padStart(2, '0')}/16 · ${RAR[c.rarity].label.replace('Clan · ', '')}` : `Nr. ${pad(c.gen ? c.no : c.base || c.id)} · ${t.n}-Typ · ${DNAME[d]}`}</div>` : '';
    const ui = `<div class="top">${L === 'ex' ? '<span class="chrome t" style="top:auto;bottom:0"></span>' : ''}
        <div class="hd"><span class="nm fit" style="--fk:${nmk}">${nm}</span>${EXD.has(d) ? '<span class="exb">EX</span>' : ''}<span class="hp"><small>KP</small>${hp}</span>${ti(c.type, 'big')}</div>
        <div class="sub fit">${STAGE[c.stage] || 'Basis'} · ${t.n}</div></div>
      ${L === 'win' ? art + strip : ''}
      <div class="bot">${L === 'ex' ? '<span class="chrome t"></span>' : ''}<div class="atks">${atks}</div>
        <div class="ft">${rsym(c.fe ? c.baseRar : c.rarity)}<span class="il fit${lby ? ' lby' : ''}">${lby ? `Gezogen von ${esc(lby)}` : `Illustr. ${c.illustrator ? esc(c.illustrator) : '–'}`}</span><span class="no">${c.lim > 0 ? `${c.gen ? `G${c.gen} · ${pad(c.no)}` : c.id > 600 && c.id < 700 ? `DESIGN · ${String(c.id - 600).padStart(2, '0')}` : 'GRG'} · 1/${c.lim}` : c.id > 600 && c.id < 700 && !c.gen ? `DESIGN · ${String(c.id - 600).padStart(2, '0')}` : cc ? `CLAN · ${String(c.id - 500).padStart(2, '0')}/16` : c.gen ? `G${c.gen} · ${pad(c.no)}${c.gtot ? '/' + c.gtot : ''}` : one1 ? `${d === 'hole' ? 'BH' : 'GRG'} · 1/${d === 'hole' && window.BH5 ? 5 : 1}` : crown ? `K · ${String((c.fe ? c.base : c.id) - 300).padStart(2, '0')}/20` : d === 'xmas' ? `XMAS · ${String((c.fe ? c.base : c.id) - 210).padStart(2, '0')}/05` : promo ? `P1 · ${String((c.fe ? c.base : c.id) - 200).padStart(2, '0')}/10` : c.gen ? `G${c.gen} · ${pad(c.no)}${c.gtot ? '/' + c.gtot : ''}` : `G1 · ${pad(c.base || c.id)}/${SET.total}`}</span></div></div>`;
    const spark = XD[d] || d === 'trio' ? sparks(c.id, d === 'trio' ? 22 : 20) : d === 'clanult' ? embers(c.id) : c.fe ? sparks(c.id, 18 + 10 * (FE_T[c.baseRar] || 1)) : d === 'hole' ? fall(c.id, 22) : d === 'icy' ? sparks(c.id, 44) : crown ? sparks(c.id, d === 'diamond' ? 70 : 30) : d === 'rosegold' ? sparks(c.id, 34) : d === 'xmas' ? sparks(c.id, 26) : d === 'gold' ? sparks(c.id, 12) : d === 'fullex' ? sparks(c.id, 14) : d === 'shiny2' ? sparks(c.id, 20) : d === 'shiny3' ? sparks(c.id, 28) : '';
    return `<div class="card d-${d} L-${L} ${opt.cls || ''}${c.fe ? ` fe fe-t${FE_T[c.baseRar] || 1}` : ''}${cc ? ` clan cc-${c.rarity}` : ''}${XD[d] || d === 'trio' ? ` dx${(opt.img || c.img || {}).cut ? ' has-cut' : ''}` : ''}${c.fa && (XD[d] || d === 'gold') ? ' fa' : ''}" data-id="${c.id}" style="--a:${t.a};--b:${t.b};--foil:${fx.foil};--gl:${fx.glitter};--par:${fx.depth}">
      ${d === 'shiny3' || d === 'gold' || d === 'rosegold' ? orbs(c.id) : ''}
      <div class="c-rot"><div class="c-face">
        <div class="c-base"></div><div class="c-foilframe"></div>${d === 'galaxy' ? '<div class="c-gal"><i></i><b></b></div><div class="c-lat"></div>' : d === 'diamond' ? '<div class="c-pave"></div><div class="c-lat"></div>' : d === 'xmas' ? '<div class="c-xm"><i></i><b></b></div><div class="c-cane"></div><span class="xmb"></span>' : ''}${d === 'hole' ? BH : d === 'icy' ? ICY : d === 'clanult' ? CULT : ''}${cc ? CREST : ''}${crown ? `<span class="crownb${d === 'icy' ? ' iced' : ''}"></span>` : ''}${one1 ? `<span class="oneb">1 OF ${c.lim > 0 ? c.lim : d === 'hole' && window.BH5 ? 5 : 1}</span>` : ''}
        ${L !== 'win' ? (d === 'trio' ? trioHTML(c, img, fx) : art) : ''}${d === 'altex' ? '<div class="ring"></div>' : ''}${c.fe ? heaven(c.id, Math.min(d === 'trio' ? 1 : FE_T[c.baseRar] || 1, [0, 1, 3, 5][FXQ()])) : ''}${XD[d] ? `<div class="dx-front">${/\bmini\b/.test(opt.cls || '') ? '' : XD[d].f(c.id)}</div>${RIM}` : d === 'trio' ? RIM : ''}
        <div class="c-ui">${ui}</div>
        <div class="c-glitter"></div><div class="c-bands"></div>${spark}<div class="c-glare"></div>
      </div></div></div>`;
  }

  /* ---------- Texturen (einmal erzeugt, kein Download nötig) ---------- */
  /* Leistung (ab 1.23, erst Admin + Tester): Texturen als kurze blob:-Adresse statt als riesige data:-URL in der CSS-Variable –
     sonst liest der Browser bei jeder Kippbewegung hunderte KB Text pro Ebene neu ein. Aufruf: TCG.fastTex() */
  const blobOf = d => { const m = /^data:([^;,]+)/.exec(d), b = atob(d.slice(d.indexOf(',') + 1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return URL.createObjectURL(new Blob([u], { type: m ? m[1] : 'image/png' })); };
  function fastTex() {
    const root = document.documentElement.style;
    for (const k of ['--glitter', '--noise', '--galaxy', '--xmas', '--guil', '--gframe', '--swirlP', '--swirlV']) {
      const v = root.getPropertyValue(k).trim(), m = /^url\((data:[^)]+)\)$/.exec(v);
      if (m) try { root.setProperty(k, `url(${blobOf(m[1])})`); } catch { /* bleibt data:-URL */ }
    }
  }
  /* 15.12.2026: Texturen einmal pro Gerät erzeugen und im Speicher (localStorage) merken – das Neu-Berechnen bei jedem Öffnen
     dauerte am Rechner ~0,5 s, am iPhone deutlich länger (Labor und Editor „laggten“ beim Öffnen). */
  const TEX_KEYS = ['--glitter', '--noise', '--galaxy', '--xmas', '--guil', '--gframe', '--swirlP', '--swirlV'], TEX_V = 'tcg.tex.1';
  function textures() {
    const root = document.documentElement.style;
    let cache = window.TEX_CACHE || /lab\.html|tools\/editor/.test(location.pathname); // Labor + Editor; im Spiel vorerst nur Admin/Tester (Merker tcg.texc aus js/next)
    try { cache = cache || localStorage.getItem('tcg.texc') === '1'; } catch { /* egal */ }
    if (!cache) { buildTextures(); return; }
    try { const j = JSON.parse(localStorage.getItem(TEX_V) || 'null'); if (j && TEX_KEYS.every(k => j[k])) { TEX_KEYS.forEach(k => root.setProperty(k, j[k])); return; } } catch { /* neu erzeugen */ }
    buildTextures();
    try { const o = {}; TEX_KEYS.forEach(k => { o[k] = root.getPropertyValue(k).trim(); }); if (TEX_KEYS.every(k => o[k])) localStorage.setItem(TEX_V, JSON.stringify(o)); } catch { /* Speicher voll: nächstes Mal neu */ }
  }
  function buildTextures() {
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
    /* Galaxy (Kronen-Set, ab 1.23): Nebel wie ein Camo aus Black Ops – einmal gemalt, danach nur noch verschoben/gedreht */
    const gv = document.createElement('canvas'); gv.width = gv.height = 512; const gx = gv.getContext('2d');
    gx.fillStyle = '#05010d'; gx.fillRect(0, 0, 512, 512);
    const gr = rng(777), neb = ['#6a00ff', '#ff00c8', '#0077ff', '#00e0ff', '#b300ff', '#ff3d7f', '#2b00ff'];
    gx.globalCompositeOperation = 'lighter';
    const tile = fn => { for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) fn(ox, oy); }; // kachelbar
    for (let i = 0; i < 22; i++) { // leuchtende Nebel
      const cx = gr() * 512, cy = gr() * 512, rad = 50 + gr() * 140, col = neb[Math.floor(gr() * neb.length)];
      tile((ox, oy) => { const g = gx.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, rad); g.addColorStop(0, col + 'aa'); g.addColorStop(.35, col + '44'); g.addColorStop(1, col + '00'); gx.fillStyle = g; gx.fillRect(0, 0, 512, 512); });
    }
    for (let i = 0; i < 26; i++) { // Schlieren
      const cx = gr() * 512, cy = gr() * 512, a0 = gr() * 7, len = 1 + gr() * 2.2, rad = 40 + gr() * 120, col = neb[Math.floor(gr() * neb.length)];
      gx.lineWidth = 2 + gr() * 7; gx.strokeStyle = col + '66'; gx.shadowColor = col; gx.shadowBlur = 18;
      tile((ox, oy) => { gx.beginPath(); gx.arc(cx + ox, cy + oy, rad, a0, a0 + len); gx.stroke(); });
    }
    gx.shadowBlur = 0; gx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 14; i++) { // tiefschwarze Lücken
      const cx = gr() * 512, cy = gr() * 512, rad = 30 + gr() * 90;
      tile((ox, oy) => { const g = gx.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, rad); g.addColorStop(0, 'rgba(2,0,8,.85)'); g.addColorStop(1, 'rgba(2,0,8,0)'); gx.fillStyle = g; gx.fillRect(0, 0, 512, 512); });
    }
    for (let i = 0; i < 900; i++) { const big = gr() > .97; gx.fillStyle = `rgba(255,255,255,${(.25 + gr() * .75).toFixed(2)})`; gx.beginPath(); gx.arc(gr() * 512, gr() * 512, big ? 1.2 + gr() * 1.3 : .3 + gr() * .6, 0, 7); gx.fill();
      if (big) { const cx2 = gr() * 512, cy2 = gr() * 512; gx.fillStyle = 'rgba(255,240,255,.9)'; gx.fillRect(cx2 - 6, cy2 - .4, 12, .8); gx.fillRect(cx2 - .4, cy2 - 6, .8, 12); } }
    root.setProperty('--galaxy', `url(${gv.toDataURL('image/jpeg', .9)})`);
    /* Weihnachten (ab 1.23): Zuckerstangen-Camo in Rot/Grün/Weiß – einmal gemalt (kachelbar), danach nur verschoben */
    const xv = document.createElement('canvas'); xv.width = xv.height = 512; const xx = xv.getContext('2d'), xr = rng(2412);
    xx.fillStyle = '#0d3b1e'; xx.fillRect(0, 0, 512, 512);
    const xtile = fn => { for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) fn(ox, oy); };
    const blob = (cx, cy, rad, ox, oy) => { xx.beginPath(); const n = 9; for (let i = 0; i <= n; i++) { const a = i / n * 6.283, rr2 = rad * (.62 + .38 * Math.sin(i * 2.3 + cx)); const px = cx + ox + Math.cos(a) * rr2, py = cy + oy + Math.sin(a) * rr2 * .8; i ? xx.lineTo(px, py) : xx.moveTo(px, py); } xx.closePath(); };
    const stripes = (col, w) => { xx.save(); xx.clip(); xx.translate(256, 256); xx.rotate(-.7); xx.fillStyle = col; for (let y = -760; y < 760; y += w * 2) xx.fillRect(-760, y, 1520, w); xx.restore(); };
    const layers = [['#1f6b34', 34, 70, 30], ['#0a2d17', 26, 60, 26], ['#b3122a', 20, 58, 26], ['#e8e3d8', 12, 44, 20]];
    for (const [col, n, rmax, rmin] of layers) for (let i = 0; i < n; i++) {
      const cx = xr() * 512, cy = xr() * 512, rad = rmin + xr() * (rmax - rmin), cane = col === '#e8e3d8' || (col === '#b3122a' && xr() > .55);
      xtile((ox, oy) => { blob(cx, cy, rad, ox, oy); xx.fillStyle = col; xx.fill(); if (cane) { blob(cx, cy, rad, ox, oy); stripes(col === '#e8e3d8' ? '#c8102e' : '#f4efe6', 7); } });
    }
    root.setProperty('--xmas', `url(${xv.toDataURL('image/jpeg', .9)})`);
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

  /* ---------- Kippen: Finger, Maus, Bewegungssensor ----------
     Festhalten + ziehen: Karte folgt dem Finger stark (bis ~30°), hebt sich an und federt beim Loslassen zurück.
     Maus ohne Klick: Karte neigt sich zur Mausposition. */
  const active = new Set(); let raf = 0; let gyro = null;
  /* Sparmodus (ab 1.21, zuerst nur Admin: <html class="perf">): nur sichtbare Karten bewegen, unveränderte Werte nicht neu setzen,
     unter dem Pack-Opening nichts bewegen. Sieht gleich aus, kostet aber deutlich weniger Akku. */
  const PERF = () => document.documentElement.classList.contains('perf');
  /* ab 1.23 (Test, window.TILT_SLEEP): nur das Pausieren unsichtbarer Elemente aus dem Sparmodus – ohne die flache Darstellung */
  const SLEEPY = () => PERF() || !!window.TILT_SLEEP;
  const sleeping = new Set();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    e.target._vis = e.isIntersecting;
    if (e.isIntersecting && sleeping.has(e.target)) { sleeping.delete(e.target); wake(e.target); }
  }), { rootMargin: '60px' }) : null;
  const covered = el => (document.documentElement.classList.contains('op-open') && !el.closest('#op')) || (!!window.ECO && document.documentElement.classList.contains('zz')); // ECO: im Leerlauf (html.zz) schlafen
  function resume() { for (const el of [...sleeping]) { if (!el.isConnected) { sleeping.delete(el); continue; } if (el._vis !== false && !covered(el)) { sleeping.delete(el); wake(el); } } }
  const setv = (el, st, k, v) => { const c = el._tv || (el._tv = {}); if (c[k] !== v) { c[k] = v; st.setProperty(k, v); } };
  const clamp = v => Math.min(1, Math.max(0, v));
  const MAX_X = 26, MAX_Y = 32; // Grad
  function tilt(el, o = {}) {
    const s = { x: .5, y: .5, vx: 0, vy: 0, tx: .5, ty: .5, g: 0, tg: 0, lift: 0, tl: 0, idle: !!o.idle && !(window.ECO && el.closest && el.closest('#v-home')) /* ECO: Startbildschirm-Packs ohne Dauer-Kippen (größter Dauer-Verbrauch), sie schweben weiter per CSS */, hold: false, drag: null, k: o.strength ?? 1, t: Math.random() * 6 };
    el._t = s;
    if (io) io.observe(el);
    el.addEventListener('pointerdown', e => {
      const r = el.getBoundingClientRect();
      s.drag = { x: e.clientX, y: e.clientY, w: r.width, h: r.height, ox: (e.clientX - r.left) / r.width - .5, oy: (e.clientY - r.top) / r.height - .5 };
      s.hold = true; s.tg = 1; s.tl = 1;
      s.tx = clamp(.5 + s.drag.ox * .6); s.ty = clamp(.5 + s.drag.oy * .6);
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      wake(el);
    });
    el.addEventListener('pointermove', e => {
      if (s.drag) {
        const d = s.drag;
        s.tx = clamp(.5 + d.ox * .6 + (e.clientX - d.x) / (d.w * .9));
        s.ty = clamp(.5 + d.oy * .6 + (e.clientY - d.y) / (d.h * .8));
      } else if (e.pointerType === 'mouse') {
        const r = el.getBoundingClientRect();
        s.tx = clamp((e.clientX - r.left) / r.width); s.ty = clamp((e.clientY - r.top) / r.height); s.hold = true; s.tg = 1;
      } else return;
      wake(el);
    });
    const end = () => { s.drag = null; s.hold = false; s.tx = .5; s.ty = .5; s.tg = 0; s.tl = 0; wake(el); };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('pointerleave', () => { if (!s.drag) end(); });
    if (s.idle) wake(el);
  }
  function wake(el) { active.add(el); if (!raf) raf = requestAnimationFrame(loop); }
  let fr = 0;
  function loop() {
    raf = 0; fr++;
    const perf = PERF(), sleepy = SLEEPY(), eco = !!window.ECO, zzz = eco && document.documentElement.classList.contains('zz');
    for (const el of active) {
      const s = el._t;
      if (!el.isConnected) { active.delete(el); el.classList.remove('tilting'); continue; }
      if ((sleepy || zzz) && !s.drag && (el._vis === false || covered(el) || !el.offsetParent)) { active.delete(el); sleeping.add(el); el.classList.remove('tilting'); continue; } // 21.12.2026: im Ruhemodus immer schlafen legen
      if (perf && !el.classList.contains('tilting')) el.classList.add('tilting');
      if (eco && s.idle && (el._home ?? (el._home = !!el.closest('#v-home')))) s.idle = false; // ECO: Startbildschirm-Packs ohne Dauer-Kippen
      if (eco && s.idle && !s.hold && !s.drag && !gyro && (fr & 1)) continue; // ECO: langsames Leerlauf-Wackeln mit 30 statt 60 Bildern/s
      if (!s.hold && gyro && el.classList.contains('gyro')) { s.tx = gyro.x; s.ty = gyro.y; s.tg = .8; }
      else if (s.idle && !s.hold) { s.t += .011; s.tx = .5 + Math.sin(s.t) * .24; s.ty = .5 + Math.cos(s.t * .77) * .17; s.tg = .6; }
      /* Feder: folgt zügig, schwingt beim Loslassen kurz nach */
      const k = s.drag ? .22 : .09, damp = s.drag ? .62 : .8;
      s.vx = (s.vx + (s.tx - s.x) * k) * damp; s.vy = (s.vy + (s.ty - s.y) * k) * damp;
      s.x += s.vx; s.y += s.vy;
      s.g += (s.tg - s.g) * .1; s.lift += (s.tl - s.lift) * .14;
      const px = (s.x - .5) * 2, py = (s.y - .5) * 2, st = el.style;
      if (window.PERF2 && window.FXQ > 0 && window.FXQ < 3 && !el._tri && (fr & 1) && sleepy && !carriers(el)) { setv(el, st, '--rx', (-py * MAX_X * s.k).toFixed(2) + 'deg'); setv(el, st, '--ry', (px * MAX_Y * s.k).toFixed(2) + 'deg'); continue; } // Mittel/Spar: Glanz mit halber Bildrate neu malen
      let C2;
      if (el._tri ?? (el._tri = el.classList.contains('d-trio'))) trioTilt(el, px, py, -py * MAX_X * s.k, px * MAX_Y * s.k, s.x * 100, s.y * 100, Math.min(1, Math.hypot(px, py)), s.g, s.lift);
      else if (window.PERF2 && (C2 = carriers(el))) fastTilt(el, C2, px, py, -py * MAX_X * s.k, px * MAX_Y * s.k, s.x * 100, s.y * 100, Math.min(1, Math.hypot(px, py)), s.g, s.lift);
      else if (sleepy) {
        setv(el, st, '--rx', (-py * MAX_X * s.k).toFixed(2) + 'deg'); setv(el, st, '--ry', (px * MAX_Y * s.k).toFixed(2) + 'deg');
        setv(el, st, '--mx', (s.x * 100).toFixed(1) + '%'); setv(el, st, '--my', (s.y * 100).toFixed(1) + '%');
        setv(el, st, '--px', px.toFixed(3)); setv(el, st, '--py', py.toFixed(3));
        setv(el, st, '--hyp', Math.min(1, Math.hypot(px, py)).toFixed(3)); setv(el, st, '--g', s.g.toFixed(3)); setv(el, st, '--lift', s.lift.toFixed(3));
      } else {
      st.setProperty('--rx', (-py * MAX_X * s.k).toFixed(2) + 'deg');
      st.setProperty('--ry', (px * MAX_Y * s.k).toFixed(2) + 'deg');
      st.setProperty('--mx', (s.x * 100).toFixed(1) + '%');
      st.setProperty('--my', (s.y * 100).toFixed(1) + '%');
      st.setProperty('--px', px.toFixed(3)); st.setProperty('--py', py.toFixed(3));
      st.setProperty('--hyp', Math.min(1, Math.hypot(px, py)).toFixed(3));
      st.setProperty('--g', s.g.toFixed(3));
      st.setProperty('--lift', s.lift.toFixed(3));
      }
      const still = Math.abs(s.tx - s.x) < .001 && Math.abs(s.ty - s.y) < .001 && Math.abs(s.vx) + Math.abs(s.vy) < .0008
        && Math.abs(s.tg - s.g) < .005 && Math.abs(s.tl - s.lift) < .005;
      if (!s.idle && !s.drag && !(gyro && el.classList.contains('gyro')) && still) { active.delete(el); el.classList.remove('tilting'); }
    }
    if (active.size) raf = requestAnimationFrame(loop);
  }
  async function enableGyro() {
    const D = window.DeviceOrientationEvent; if (!D) throw new Error('none');
    if (typeof D.requestPermission === 'function') { const p = await D.requestPermission(); if (p !== 'granted') throw new Error('denied'); }
    window.addEventListener('deviceorientation', e => {
      if (e.gamma == null || document.documentElement.classList.contains('zz')) return; // 21.12.2026: im Ruhemodus (15 s ohne Berührung) kein Kippen per Bewegungssensor – Handy wurde warm
      gyro = { x: clamp(.5 + e.gamma / 50), y: clamp(.5 + (e.beta - 45) / 50) };
      document.querySelectorAll('.card.gyro').forEach(el => { if (!sleeping.has(el)) wake(el); });
    });
  }


  /* ---------- Text passt sich an: nichts wird abgeschnitten ----------
     Jede Zeile mit Klasse .fit wird bei Bedarf kleiner (--fk = Faktor), bis sie in ihre Breite passt. */
  const FIT_MIN = .42;
  let fitRO = null;
  /* 19.12.2026 Leistung: erst alles zurücksetzen (nur wo nötig), dann einmal messen, dann schreiben – statt mehrfach Layout zu erzwingen */
  function fitNow(els) {
    let list = els.filter(el => el.isConnected);
    list.forEach(el => { if (el._fk || el._fw !== undefined) { el.style.setProperty('--fk', 1); el._fk = 0; } if (el._f2) { el.classList.remove('fit-2'); el._f2 = 0; } });
    const b = list.map(el => parseFloat(el.style.getPropertyValue('--fk')) || 1); // Startwert (grobe Schätzung beim Zeichnen)
    const m = list.map(el => [el.clientWidth, el.scrollWidth]);
    const k = m.map(([w, sw], i) => w > 0 && sw > w + .5 ? Math.max(FIT_MIN, b[i] * (w / sw) * .985) : b[i]);
    list.forEach((el, i) => { el._fw = m[i][0]; if (k[i] !== b[i]) { el.style.setProperty('--fk', k[i].toFixed(3)); el._fk = 1; } });
    list = list.filter((el, i) => k[i] <= FIT_MIN);
    list.forEach(el => { if (el.scrollWidth > el.clientWidth + .5) { el.classList.add('fit-2'); el._f2 = 1; } });
  }
  function fit(root = document) {
    const els = [...(root.querySelectorAll ? root.querySelectorAll('.fit') : [])];
    if (root.classList && root.classList.contains('fit')) els.push(root);
    if (!els.length) return;
    if (fitRO) els.forEach(el => fitRO.observe(el));
    fitNow(els);
  }
  if ('ResizeObserver' in window) {
    fitRO = new ResizeObserver(entries => {
      const els = entries.map(e => e.target).filter(el => el.clientWidth > 0 && el._fw !== el.clientWidth);
      if (els.length) fitNow(els);
    });
  }
  /* ---------- Diamant-Filter (Kronen-Set k2, ab 1.23): Bild aus bunten, gefassten Diamanten ---------- */
  const GEM = new Map(), GEMC = 'gen1-gem-1';
  /* 15.12.2026 Leistung: Mosaik nur einmal pro Gerät berechnen (Cache Storage), für kleine Karten kleiner, in Häppchen (kein Ruckeln),
     als Blob statt Daten-URL (toDataURL kostete am meisten), und erst wenn die Karte zu sehen ist. */
  const gemFast = () => { try { return localStorage.getItem('tcg.texc') === '1'; } catch { return false; } }; // neuer Weg vorerst nur Admin/Tester
  function gemURL(src, small) {
    const fast = gemFast(), key = src + (small ? '#s' : '');
    if (GEM.has(key)) return GEM.get(key);
    const pr = (async () => {
      const ck = `${location.origin}/__gem/${encodeURIComponent(key)}`;
      if (fast) try { const c = await caches.open(GEMC), hit = await c.match(ck); if (hit) return URL.createObjectURL(await hit.blob()); } catch { /* kein Cache */ }
      const im = new Image(); im.decoding = 'async'; im.src = src;
      try { await im.decode(); } catch { return null; }
      try {
        const per = small ? 36 : 80, W = small ? 320 : 840, H = Math.max(40, Math.round(W * im.naturalHeight / im.naturalWidth)), cell = W / per, rr = cell * .52;
        const cols = Math.ceil(W / cell) + 1, rows = Math.ceil(H / (cell * .866)) + 1;
        const sm = document.createElement('canvas'); sm.width = cols; sm.height = rows; const sx = sm.getContext('2d'); sx.drawImage(im, 0, 0, cols, rows);
        const px = sx.getImageData(0, 0, cols, rows).data;
        const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
        const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#8a919e'); bg.addColorStop(.5, '#3a3f4a'); bg.addColorStop(1, '#a4abb8'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
        let t0 = performance.now();
        for (let j = 0; j < rows; j++) {
          if (fast && performance.now() - t0 > 8) { await new Promise(r => setTimeout(r, 0)); t0 = performance.now(); } // Häppchen: nie länger als ~8 ms am Stück
          for (let i = 0; i < cols; i++) {
            const k = (j * cols + i) * 4; let r = px[k], g = px[k + 1], b = px[k + 2];
            const m = (r + g + b) / 3, sat = 1.65, con = v => Math.max(0, Math.min(255, (v - 128) * 1.18 + 128)); r = con(m + (r - m) * sat); g = con(m + (g - m) * sat); b = con(m + (b - m) * sat);
            const cx = i * cell + (j % 2 ? cell / 2 : 0), cy = j * cell * .866;
            x.fillStyle = 'rgba(30,32,38,.4)'; x.beginPath(); x.arc(cx, cy + rr * .06, rr * 1.02, 0, 7); x.fill();
            const gg = x.createRadialGradient(cx - rr * .3, cy - rr * .35, rr * .1, cx, cy, rr);
            gg.addColorStop(0, `rgb(${Math.min(255, r + 22) | 0},${Math.min(255, g + 22) | 0},${Math.min(255, b + 22) | 0})`); gg.addColorStop(.6, `rgb(${r | 0},${g | 0},${b | 0})`); gg.addColorStop(1, `rgb(${r * .62 | 0},${g * .62 | 0},${b * .62 | 0})`);
            x.fillStyle = gg; x.beginPath(); x.arc(cx, cy, rr * .9, 0, 7); x.fill();
            if (!small) { x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = .5; x.beginPath();
              for (let a = 0; a < 4; a++) { const t = a * Math.PI / 4 + Math.PI / 8; x.moveTo(cx - Math.cos(t) * rr * .8, cy - Math.sin(t) * rr * .8); x.lineTo(cx + Math.cos(t) * rr * .8, cy + Math.sin(t) * rr * .8); } x.stroke(); }
            x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(cx - rr * .3, cy - rr * .34, rr * .12, 0, 7); x.fill();
          }
        }
        if (!fast) return cv.toDataURL('image/jpeg', .88); // bisheriger Weg (alle Spieler)
        const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .88)); if (!blob) return null;
        try { const c = await caches.open(GEMC); await c.put(ck, new Response(blob, { headers: { 'Content-Type': 'image/jpeg' } })); } catch { /* egal */ }
        return URL.createObjectURL(blob);
      } catch (e) { return null; }
    })();
    GEM.set(key, pr); return pr;
  }
  const gemDo = img => { const src = img.getAttribute('src'); if (!src || src.startsWith('data:') || src.startsWith('blob:')) return;
    img.style.opacity = '0'; let sm = false; try { sm = localStorage.getItem('tcg.texc') === '1' && !!img.closest('.mini'); } catch { /* egal */ } gemURL(src, sm).then(u => { if (u) img.src = u; img.style.opacity = ''; }); };
  const gemIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { gemIO.unobserve(e.target); gemDo(e.target); } }), { rootMargin: '300px' }) : null;
  function gemify(root) {
    const imgs = root.matches && root.matches('.d-diamond') ? root.querySelectorAll('.L-art img,.L-bg img') : root.querySelectorAll ? root.querySelectorAll('.d-diamond .L-art img,.d-diamond .L-bg img') : [];
    imgs.forEach(img => { if (img.dataset.gem) return; img.dataset.gem = '1'; if (gemIO && gemFast()) gemIO.observe(img); else gemDo(img); }); // erst rechnen, wenn die Karte zu sehen ist
  }
  if ('MutationObserver' in window) {
    new MutationObserver(ms => {
      for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.classList.contains('d-diamond') || n.querySelector('.d-diamond'))) gemify(n);
    }).observe(document.documentElement, { childList: true, subtree: true });
    /* 19.12.2026 Leistung: alle neuen .fit-Zeilen eines Durchgangs gemeinsam messen (vorher je Karte einzeln = viele Layout-Berechnungen) */
    new MutationObserver(ms => {
      const els = [];
      for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.classList.contains('fit')) els.push(n); if (n.firstElementChild) els.push(...n.querySelectorAll('.fit')); }
      if (!els.length) return;
      if (fitRO) els.forEach(el => fitRO.observe(el));
      fitNow([...new Set(els)]);
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fit());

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

  // Diamant-Mosaik vorab berechnen + speichern (js/next/pre.js, nur mit Schalter tcg.texc)
  const gemWarm = async (src, small) => {
    if (!gemFast()) return false; const key = src + (small ? '#s' : ''); if (GEM.has(key)) return true;
    try { if (await (await caches.open(GEMC)).match(`${location.origin}/__gem/${encodeURIComponent(key)}`)) return true; } catch { return false; }
    const u = await gemURL(src, !!small); GEM.delete(key); if (u && u.startsWith('blob:')) URL.revokeObjectURL(u); return !!u;
  };
  window.TCG = { carriers, dxTex, trioView, gemWarm, SET, resume, TYPES, BUILTIN, GLYPHS, addTypes, loadTypes, fit, RAR, DESIGN, DNAME, LAYOUT, NEEDS, WANTS_CUT, FX0, design, fxOf, render, textures, fastTex, tilt, enableGyro, pad, esc, hasOwn, demoView, ti, TINTS, TINT_FOR };
})();
