/* Slot-Logik (ab 12.12.2026). Reine Funktionen, vom Server komplett vorab berechnet – die App spielt nur ab.
   Symbole: T(10) J Q K = klein, A/B/C = Bild 1–3 (C Gold), W = Wild, S = Scatter (nur Walze 1, 3, 5), M = Teil des 3×3-Symbols (zahlt nichts).
   Ereignisse:
   - Ring: goldener Ring fällt auf das mittlere Feld → Symbol X darin. Ring wächst auf das mittlere 3×3-Feld, Gratis-Dreh.
     Anzahl X in den 9 Ringen = Freispiele, in denen das mittlere 3×3 ganz aus X besteht (nur Walze 1 und 5 drehen).
     Ist X ein Scatter: Gratis-Dreh mit erhöhter Scatter-Chance; ≥1 Scatter = 10 Freispiele mit Multiplikator = Anzahl Scatter.
   - 3×3-Spin: erst Walze 1, dann Walze 5, dann die mittleren drei. Das 3×3-Symbol landet 35 % mittig (Spezialspiel 2),
     10 % eine Reihe daneben und rutscht nach (Spezialspiel 2), sonst nur teilweise oder gar nicht (normaler Dreh).
   - Spezialspiel 2: leeres Feld, 3 Drehs. Jede Zelle einzeln: Wild (klebt) oder Streich-Zeichen (streicht das nächste Symbol
     der Liste 10 → J → Q → K → Bild 1 → Bild 2, mind. eins bleibt). Treffer setzt auf 3 zurück. Danach ein normaler Dreh nur mit
     den übrigen Symbolen, die Wilds bleiben kleben. */
export const SL = {
  BETS: [1000, 2000, 5000, 10000, 20000, 50000, 100000],
  W: { T: 21, J: 19, Q: 17, K: 15, A: 8.5, B: 5.6, C: 3.5, W: 2.5, S: 2.6 }, // Quote gesamt ~93–94 % inkl. Freispiele (Simulation /tmp/slot/sim3.mjs)
  PAY: { T: [5, 15, 50], J: [5, 15, 60], Q: [5, 20, 75], K: [8, 25, 100], A: [15, 60, 250], B: [25, 100, 500], C: [50, 250, 1500] },
  LINES: [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [1, 2, 2, 2, 1], [1, 0, 0, 0, 1], [2, 2, 1, 0, 0], [0, 0, 1, 2, 2], [0, 1, 1, 1, 2]],
  ORDER: ['T', 'J', 'Q', 'K', 'A', 'B', 'C'],
  SCAT: 0, MAX: 5000, // 3 Scatter = Freispiel-Rad (kein Sofortgewinn)
  P_RING: .00263, P_MEGA: 1 / 55, P_MEGA_NAT: 1 / 4000, P_FS: 0, // P_FS: zusätzliche Chance auf sichere Freispiele (Glück, Casino-Tree)
  MEGA_OUT: [['center', 35], ['off', 10], ['part', 30], ['none', 25]],
  RING_BOOST: 2, RING_SCAT: .16, SCAT_FS: 10,
  SG2_W: .017, SG2_X: .008,
  /* Freispiel-Rad bei 3+ Scattern: Ring ×4, 3×3 ×4, Book-Freispiele, Turbo-Rad (Karten) */
  FS_WHEEL: [['ring4', 36], ['mega4', 36], ['book', 17], ['turbo', 1], ['ppack', 10]], // 15.12.2026: 10 % Promo-Packs (Anzahl = Einsatz / 1.000), Rest anteilig weniger
  V3: false, // 15.12.2026 Test Admin (Server-Schlüssel slot3): Ring-Scatter → 4 Ring-Drehs ×n, mehr Wilds in 3×3-Freispielen
  FS_WILD: .08, FS_WBOOST: 2, // 3×3-Freispiele: Wild-Chance je Feld der Walzen 2–4 / Faktor für Wilds im Spezialspiel (16.12.2026: .05/1.6 → .08/2: Median 6× → 8,5× Einsatz, leer 7,9 % → 5,5 %)
  BOOK_SPINS: 10, BOOK_MAX: 60, BOOK_X: .7, BOOK_SYM: [['T', 20], ['J', 18], ['Q', 16], ['K', 14], ['A', 10], ['B', 7], ['C', 4]],
  TURBO: [['none', 50], ['promo', 20], ['crown', 30]],
  TIER: '', P_SUP: 0, P_SUPB: 0, S5: 1 / 6, MM: 0 // 26.12.2026: Super-Freispiele (nur legendäre 'g' und mythische 'm' Looks), siehe SUP
};
const wpick = (list, R) => { let r = R() * list.reduce((a, x) => a + x[1], 0); for (const x of list) if ((r -= x[1]) < 0) return x[0]; return list[list.length - 1][0]; };
const pick = (c, R, W = SL.W) => wpick(Object.keys(W).filter(k => k !== 'S' || c % 2 === 0).map(k => [k, W[k]]), R);
const grid = R => [0, 1, 2, 3, 4].map(c => [0, 1, 2].map(() => pick(c, R)));

export function evalGrid(g, bet, mult = 1, scatPays = true) {
  const lb = bet / 10, wins = []; let win = 0;
  SL.LINES.forEach((L, li) => {
    const s = L.map((r, c) => g[c][r]); let base = s.find(x => x !== 'W'); if (base === 'S' || base === 'M') return; if (!base) base = 'C';
    let n = 0; for (const x of s) { if (x === base || x === 'W') n++; else break; }
    if (n >= 3 && SL.PAY[base]) { const w = Math.round(SL.PAY[base][n - 3] * lb * mult); win += w; wins.push({ line: li, sym: base, n, win: w, cells: L.slice(0, n).map((r, c) => [c, r]) }); }
  });
  const scat = []; g.forEach((col, c) => col.forEach((x, r) => { if (x === 'S') scat.push([c, r]); }));
  let scatWin = 0; if (scat.length >= 3 && scatPays && SL.SCAT) { scatWin = SL.SCAT * bet * mult; win += scatWin; }
  return { wins, win, scat, scatWin };
}

/* ---------- Spezialspiel 2 ---------- */
function sg2(bet, R, boost = 1) {
  const wild = new Set(), left = [...SL.ORDER], rounds = []; let spins = 3, guard = 0;
  while (spins > 0 && guard++ < 80) {
    const hits = [];
    for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) {
      if (wild.has(c * 3 + r)) continue;
      const x = R();
      const pw = SL.SG2_W * (c >= 1 && c <= 3 ? boost : 1); // in den 3×3-Freispielen mehr Wilds auf den mittleren Walzen
      if (x < pw) { wild.add(c * 3 + r); hits.push([c, r, 'W']); }
      else if (x < pw + SL.SG2_X && left.length > 1) { const k = left.shift(); hits.push([c, r, 'X', k]); }
    }
    spins = hits.length ? 3 : spins - 1;
    rounds.push({ hits, spins, left: [...left] });
  }
  const W = {}; left.forEach(k => { W[k] = SL.W[k]; });
  const g = [0, 1, 2, 3, 4].map(c => [0, 1, 2].map(r => wild.has(c * 3 + r) ? 'W' : wpick(Object.entries(W), R)));
  return { rounds, left, final: { grid: g, ...evalGrid(g, bet) } };
}

/* ---------- Ring-Freispiele ---------- */
/* 15.12.2026: Scatter im Ring → ≥1 Scatter in den Ringen = 4 Ring-Drehs extra, alle Gewinne darin × Anzahl Scatter (statt 10 normaler Freispiele) */
const ringWin = rg => rg.spins.reduce((a, x) => a + x.win, 0) + (rg.rings || []).reduce((a, x) => a + x.win, 0);
function ringFs(bet, X, R, mult = 1, deep = 0) {
  if (X === 'S') {
    const cells = [1, 2, 3].map(() => [0, 1, 2].map(() => (R() < SL.RING_SCAT ? 'S' : pick(1, R)))), n = cells.flat().filter(k => k === 'S').length;
    if (!SL.V3) { const spins = n ? Array.from({ length: SL.SCAT_FS }, () => { const g = grid(R); return { grid: g, ...evalGrid(g, bet, n) }; }) : []; return { sym: X, cells, count: n, mult: n || 0, spins }; } // bisher (alle Spieler)
    const rings = n ? Array.from({ length: 4 }, () => ringSpin(bet, R, n * mult, deep + 1)) : [];
    return { sym: X, cells, count: n, mult: n || 0, spins: [], rings };
  }
  const W = { ...SL.W }; delete W.S; W[X] *= SL.RING_BOOST;
  const cells = [1, 2, 3].map(() => [0, 1, 2].map(() => wpick(Object.entries(W), R))), n = cells.flat().filter(k => k === X).length;
  const spins = Array.from({ length: n }, () => { const g = [pick(0, R), X, X, X, pick(4, R)].map((k, c) => c === 0 || c === 4 ? [0, 1, 2].map(() => pick(c, R)) : [X, X, X]); return { grid: g, ...evalGrid(g, bet, mult) }; });
  return { sym: X, cells, count: n, mult, spins };
}

/* ---------- Freispiel-Rad ---------- */
function ringSpin(bet, R, mult = 1, deep = 0) {
  const g = grid(R); if (deep && g[2][1] === 'S') g[2][1] = 'T'; // in Extra-Ring-Drehs kein weiterer Scatter im Ring
  const base = evalGrid(g, bet, mult, false), ring = ringFs(bet, g[2][1], R, mult, deep); return { grid: g, base, ring, mult, win: base.win + ringWin(ring) };
}
function megaSpin(bet, R) {
  const g = grid(R), pos = wpick(SL.MEGA_OUT, R), o = { mega: { pos } };
  if (SL.V3) for (const c of [1, 2, 3]) for (let r = 0; r < 3; r++) if (g[c][r] !== 'S' && R() < SL.FS_WILD) g[c][r] = 'W'; // 15.12.2026: mehr Wilds auf den mittleren Walzen
  if (pos === 'center' || pos === 'off') { o.mega.off = pos === 'off' ? (R() < .5 ? -1 : 1) : 0; for (const c of [1, 2, 3]) g[c] = ['M', 'M', 'M']; }
  else if (pos === 'part') { const off = R() < .5 ? -2 : 2; o.mega.off = off; for (const c of [1, 2, 3]) g[c] = [0, 1, 2].map(rr => (rr - off >= 0 && rr - off <= 2 ? 'M' : g[c][rr])); }
  o.grid = g; o.base = evalGrid(g, bet, 1, false); o.win = o.base.win;
  if (o.mega.off === 0 || o.mega.off === 1 || o.mega.off === -1) { o.sg2 = sg2(bet, R, SL.V3 ? SL.FS_WBOOST : 1); o.win += o.sg2.final.win; }
  return o;
}
/* Book-Freispiele: Zufallssymbol; liegt es in ≥2 Walzen (egal wo), werden diese Walzen ganz damit gefüllt und zahlen auf allen
   10 Linien, egal wie weit auseinander (Gewinne × BOOK_X). Scatter: je +1 Freispiel, 3 in einem Dreh: +10 und ein 2. Symbol. */
const bookPay = (k, n) => (n < 2 ? 0 : (n === 2 ? SL.PAY[k][0] * .4 : SL.PAY[k][n - 3]) * SL.BOOK_X); // × Einsatz (10 Linien × Linieneinsatz)
function book(bet, R) {
  const syms = [wpick(SL.BOOK_SYM, R)], spins = []; let left = SL.BOOK_SPINS, n = 0;
  while (left > 0 && n < SL.BOOK_MAX) {
    left--; n++;
    const g = grid(R), base = evalGrid(g, bet, 1, false), exp = [];
    let win = base.win;
    for (const k of syms) { const cols = [0, 1, 2, 3, 4].filter(c => g[c].includes(k)); const w = Math.round(bookPay(k, cols.length) * bet); if (w) { exp.push({ sym: k, cols, win: w }); win += w; } }
    const sc = g.flat().filter(x => x === 'S').length; let add = 0, newSym = null;
    if (sc >= 3) { add = 10; const rest = SL.BOOK_SYM.filter(([k]) => !syms.includes(k)); if (rest.length && syms.length < 2) { newSym = wpick(rest, R); syms.push(newSym); } } else add = sc;
    left += add;
    spins.push({ grid: g, base, exp, add, newSym, win });
  }
  return { syms: [syms[0]], spins, win: spins.reduce((a, x) => a + x.win, 0) };
}
function freeSpins(bet, R) {
  const type = wpick(SL.FS_WHEEL, R), fs = { type };
  if (type === 'ring4') { fs.seq = Array.from({ length: 4 }, () => ringSpin(bet, R)); fs.win = fs.seq.reduce((a, x) => a + x.win, 0); }
  else if (type === 'mega4') { fs.seq = Array.from({ length: 4 }, () => megaSpin(bet, R)); fs.win = fs.seq.reduce((a, x) => a + x.win, 0); }
  else if (type === 'book') { fs.book = book(bet, R); fs.win = fs.book.win; }
  else if (type === 'ppack') { fs.prize = 'none'; fs.win = 0; } // Packs gibt der Server dazu (alte Apps zeigen „nichts“)
  else { fs.prize = wpick(SL.TURBO, R); fs.win = 0; }
  return fs;
}

/* ---------- Super-Freispiele (26.12.2026) ----------
   4 oder 5 Scatter. Zwei große Walzen: Symbol und Multiplikator. Dann dreht jedes Feld einzeln, 50:50 ein Fragezeichen (bleibt liegen).
   Kommt in einer Runde keins mehr, folgen die Enddrehs (4 Scatter: 1, 5 Scatter: 3). Ist das Feld voll: Multiplikator ×2, Feld leer, weiter.
   Symbol Scatter (nur mythisch): erst 50:50 je Feld ein Scatter, die Anzahl sind Leben für leere Runden; die Fragezeichen werden Super-Wilds ('Z').
   Bezahlt wird je Feld (nicht je Linie): Feldwert × Einsatz × Multiplikator, auch Felder, auf denen im Enddreh das Symbol oder ein Wild landet.
   Wild = 10 × bestes Bild, Super-Wild = 100 × bestes Bild. Ausgabe klein halten: Runden sind Bitmasken (Bit = Walze × 3 + Reihe). */
export const SUP = {
  VAL: { T: .1, J: .125, Q: .15, K: .2, A: .3, B: .5, C: 1.5, W: 15, Z: 150 }, // × Einsatz je Feld (legendär zahlt ×2, dafür Multiplikator nur bis 10)
  m: { x: 1, sym: [['A', 41], ['B', 33], ['C', 20], ['W', 4], ['S', .6]], top: 100, k: 5, cap: 25000, floor: 100 },
  g: { x: 2, sym: [['T', 20], ['J', 19], ['Q', 18], ['K', 16], ['A', 13], ['B', 9], ['C', 5]], top: 10, k: 2, cap: 10000, floor: 20 }
};
/* Chancen je Look: SUPER natürlich, SUPER beim Freispiel-Kauf, zusätzliche Chance auf normale Freispiele (Simulation 26.12.2026, siehe Projekt-Doku) */
export const TIERP = { g: { P_SUP: 1 / 2500, P_SUPB: 1 / 60, fs: 0 }, m: { P_SUP: 1 / 6000, P_SUPB: 1 / 500, fs: .0003 } };
const FULL = 32767, bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };
export function superGame(bet, R, tier = 'm', sc = 4, mm = 0) {
  const C = SUP[tier], one = () => {
    const sym = wpick(C.sym, R), min = Math.min(C.top, tier === 'm' ? mm : Math.ceil(mm / 5)), m = Math.max(min, 1 + Math.floor(Math.pow(R(), C.k) * C.top)), o = { tier, sc, sym, m, rounds: [], dbl: 0 };
    let mask = 0, lives = 1; if (sym === 'S') { do o.s0 = Math.floor(R() * 32768); while (bits(o.s0) < 3); lives = bits(o.s0); }
    while (lives > 0 && o.rounds.length < 200) { const add = Math.floor(R() * 32768) & ~mask & FULL; o.rounds.push(add); if (!add) { lives--; continue; } mask |= add; if (mask === FULL) { o.dbl++; mask = 0; } }
    const X = sym === 'S' ? 'Z' : sym, W = Object.entries(SL.W).filter(([k]) => k !== 'S'), v = SUP.VAL[X] * C.x * bet * m * Math.pow(2, o.dbl); o.mask = mask;
    o.ends = Array.from({ length: sc >= 5 ? 3 : 1 }, () => { let g = '', n = 0; for (let i = 0; i < 15; i++) { const k = mask >> i & 1 ? X : wpick(W, R); g += k; if (k === X || k === 'W') n++; } return { g, n, win: Math.round(n * v) }; });
    o.win = o.ends.reduce((a, e) => a + e.win, 0); return o;
  };
  let o = one(); for (let i = 0; i < 30 && o.win < C.floor * bet * (sc >= 5 ? 2 : 1); i++) o = one(); // „gönnt immer“: zu kleine Runden werden neu gezogen
  if (o.win > C.cap * bet) { o.max = 1; o.win = C.cap * bet; } return o;
}
/* Legendär/mythisch: Scatter dürfen auf jeder Walze liegen – die fünf Walzen werden zufällig vertauscht, die Chance auf 3 bleibt genau gleich */
const spread = (g, R) => { const a = [...g]; for (let i = 4; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- Ein kompletter Dreh inkl. Ereignissen ---------- */
/* 12.12.2026 (Test Admin, Schlüssel slot2): etwas bessere Chancen – Freispiele ~1:585 statt ~1:690, Spezialspiel ~1:100 statt ~1:119; Quote ~96 % statt ~94 % */
export const SL2 = { W: { ...SL.W, S: 2.75 }, P_MEGA: .02, MEGA_OUT: [['center', 37], ['off', 11], ['part', 30], ['none', 22]], BOOK_X: .6 };
export function play(bet, R = Math.random, ov, force) {
  if (!ov) return play0(bet, R, force);
  const old = {}; for (const k in ov) { old[k] = SL[k]; SL[k] = ov[k]; }
  try { return play0(bet, R, force); } finally { Object.assign(SL, old); }
}
/* force (Bonus-Kauf): 'fs' = 3 Scatter → Freispiel-Rad, 'ring' = goldener Ring, 'sg2' = 3×3 mittig → Spezialspiel */
function play0(bet, R, force) {
  if (!force && SL.P_FS && R() < SL.P_FS) force = 'fs';
  const out = { bet, kind: 'base', win: 0 };
  let g = grid(R);
  if (force === 'sup' || (SL.TIER && (!force || force === 'fs') && R() < (force ? SL.P_SUPB : SL.P_SUP))) {
    const sc = R() < SL.S5 ? 5 : 4, skip = sc === 5 ? -1 : Math.floor(R() * 5); for (let c = 0; c < 5; c++) { g[c] = g[c].map(k => (k === 'S' ? 'T' : k)); if (c !== skip) g[c][Math.floor(R() * 3)] = 'S'; }
    const ev = evalGrid(g, bet); Object.assign(out, { kind: 'super', grid: g, base: ev, sup: superGame(bet, R, force === 'sup' ? 'm' : SL.TIER, sc, SL.MM) }); out.win = Math.round(ev.win + out.sup.win); return out;
  }
  if (force === 'fs') for (const c of [0, 2, 4]) { const rr = Math.floor(R() * 3); if (!g[c].includes('S')) g[c][rr] = 'S'; }
  const r = force === 'ring' ? 0 : force === 'sg2' ? SL.P_RING : force ? 1 : R();
  if (r < SL.P_RING) {
    out.kind = 'ring';
    const ev = evalGrid(g, bet); Object.assign(out, { grid: g, base: ev }); out.win += ev.win;
    out.ring = ringFs(bet, g[2][1], R); out.win += ringWin(out.ring);
  } else if (r < SL.P_RING + SL.P_MEGA || (!force && R() < SL.P_MEGA_NAT)) {
    const nat = r >= SL.P_RING + SL.P_MEGA;
    const pos = nat || force === 'sg2' ? 'center' : wpick(SL.MEGA_OUT, R);
    out.kind = nat ? 'base' : 'mega'; out.mega = { pos };
    if (pos === 'center' || pos === 'off') {
      out.mega.off = pos === 'off' ? (R() < .5 ? -1 : 1) : 0;
      for (const c of [1, 2, 3]) g[c] = ['M', 'M', 'M'];
      const ev = evalGrid(g, bet); Object.assign(out, { grid: g, base: ev }); out.win += ev.win;
      out.sg2 = sg2(bet, R); out.win += out.sg2.final.win;
    } else {
      if (pos === 'part') { const off = R() < .5 ? -2 : 2; out.mega.off = off; for (const c of [1, 2, 3]) g[c] = [0, 1, 2].map(rr => (rr - off >= 0 && rr - off <= 2 ? 'M' : g[c][rr])); }
      const ev = evalGrid(g, bet); Object.assign(out, { grid: g, base: ev }); out.win += ev.win;
    }
  } else {
    if (SL.TIER) g = spread(g, R);
    const ev = evalGrid(g, bet); Object.assign(out, { grid: g, base: ev }); out.win += ev.win;
  }
  if (out.base && out.base.scat.length >= 3) { out.fs = freeSpins(bet, R); out.win += out.fs.win; }
  out.win = Math.min(Math.round(out.win), SL.MAX * bet);
  return out;
}
