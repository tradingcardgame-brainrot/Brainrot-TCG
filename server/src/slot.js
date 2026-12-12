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
  W: { T: 21, J: 19, Q: 17, K: 15, A: 8.5, B: 5.6, C: 3.5, W: 3.0, S: 3.2 }, // Quote gesamt ~93,5 % (Simulation /tmp/slot/sim2.mjs)
  PAY: { T: [5, 15, 50], J: [5, 15, 60], Q: [5, 20, 75], K: [8, 25, 100], A: [15, 60, 250], B: [25, 100, 500], C: [50, 250, 1500] },
  LINES: [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [1, 2, 2, 2, 1], [1, 0, 0, 0, 1], [2, 2, 1, 0, 0], [0, 0, 1, 2, 2], [0, 1, 1, 1, 2]],
  ORDER: ['T', 'J', 'Q', 'K', 'A', 'B', 'C'],
  SCAT: 10, MAX: 5000,
  P_RING: .00263, P_MEGA: 1 / 55, P_MEGA_NAT: 1 / 4000,
  MEGA_OUT: [['center', 35], ['off', 10], ['part', 30], ['none', 25]],
  RING_BOOST: 2, RING_SCAT: .16, SCAT_FS: 10,
  SG2_W: .017, SG2_X: .008
};
const wpick = (list, R) => { let r = R() * list.reduce((a, x) => a + x[1], 0); for (const x of list) if ((r -= x[1]) < 0) return x[0]; return list[list.length - 1][0]; };
const pick = (c, R, W = SL.W) => wpick(Object.keys(W).filter(k => k !== 'S' || c % 2 === 0).map(k => [k, W[k]]), R);
const grid = R => [0, 1, 2, 3, 4].map(c => [0, 1, 2].map(() => pick(c, R)));

export function evalGrid(g, bet, mult = 1) {
  const lb = bet / 10, wins = []; let win = 0;
  SL.LINES.forEach((L, li) => {
    const s = L.map((r, c) => g[c][r]); let base = s.find(x => x !== 'W'); if (base === 'S' || base === 'M') return; if (!base) base = 'C';
    let n = 0; for (const x of s) { if (x === base || x === 'W') n++; else break; }
    if (n >= 3 && SL.PAY[base]) { const w = Math.round(SL.PAY[base][n - 3] * lb * mult); win += w; wins.push({ line: li, sym: base, n, win: w, cells: L.slice(0, n).map((r, c) => [c, r]) }); }
  });
  const scat = []; g.forEach((col, c) => col.forEach((x, r) => { if (x === 'S') scat.push([c, r]); }));
  let scatWin = 0; if (scat.length >= 3) { scatWin = SL.SCAT * bet * mult; win += scatWin; }
  return { wins, win, scat, scatWin };
}

/* ---------- Spezialspiel 2 ---------- */
function sg2(bet, R) {
  const wild = new Set(), left = [...SL.ORDER], rounds = []; let spins = 3, guard = 0;
  while (spins > 0 && guard++ < 80) {
    const hits = [];
    for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) {
      if (wild.has(c * 3 + r)) continue;
      const x = R();
      if (x < SL.SG2_W) { wild.add(c * 3 + r); hits.push([c, r, 'W']); }
      else if (x < SL.SG2_W + SL.SG2_X && left.length > 1) { const k = left.shift(); hits.push([c, r, 'X', k]); }
    }
    spins = hits.length ? 3 : spins - 1;
    rounds.push({ hits, spins, left: [...left] });
  }
  const W = {}; left.forEach(k => { W[k] = SL.W[k]; });
  const g = [0, 1, 2, 3, 4].map(c => [0, 1, 2].map(r => wild.has(c * 3 + r) ? 'W' : wpick(Object.entries(W), R)));
  return { rounds, left, final: { grid: g, ...evalGrid(g, bet) } };
}

/* ---------- Ring-Freispiele ---------- */
function ringFs(bet, X, R) {
  if (X === 'S') {
    const cells = [1, 2, 3].map(() => [0, 1, 2].map(() => (R() < SL.RING_SCAT ? 'S' : pick(1, R)))), n = cells.flat().filter(k => k === 'S').length;
    const spins = n ? Array.from({ length: SL.SCAT_FS }, () => { const g = grid(R); return { grid: g, ...evalGrid(g, bet, n) }; }) : [];
    return { sym: X, cells, count: n, mult: n || 0, spins };
  }
  const W = { ...SL.W }; delete W.S; W[X] *= SL.RING_BOOST;
  const cells = [1, 2, 3].map(() => [0, 1, 2].map(() => wpick(Object.entries(W), R))), n = cells.flat().filter(k => k === X).length;
  const spins = Array.from({ length: n }, () => { const g = [pick(0, R), X, X, X, pick(4, R)].map((k, c) => c === 0 || c === 4 ? [0, 1, 2].map(() => pick(c, R)) : [X, X, X]); return { grid: g, ...evalGrid(g, bet) }; });
  return { sym: X, cells, count: n, mult: 1, spins };
}

/* ---------- Ein kompletter Dreh inkl. Ereignissen ---------- */
export function play(bet, R = Math.random) {
  const out = { bet, kind: 'base', win: 0 };
  let g = grid(R);
  const r = R();
  if (r < SL.P_RING) {
    out.kind = 'ring';
    const ev = evalGrid(g, bet); Object.assign(out, { grid: g, base: ev }); out.win += ev.win;
    out.ring = ringFs(bet, g[2][1], R); out.win += out.ring.spins.reduce((a, s) => a + s.win, 0);
  } else if (r < SL.P_RING + SL.P_MEGA || R() < SL.P_MEGA_NAT) {
    const nat = r >= SL.P_RING + SL.P_MEGA;
    const pos = nat ? 'center' : wpick(SL.MEGA_OUT, R);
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
    const ev = evalGrid(g, bet); Object.assign(out, { grid: g, base: ev }); out.win += ev.win;
  }
  out.win = Math.min(Math.round(out.win), SL.MAX * bet);
  return out;
}
