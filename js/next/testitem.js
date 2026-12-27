/* 27.12.2026: Testticket – nur für den Admin (Freakmaster), auf Zuruf wieder löschen. Kein echtes Item: steht nur in dieser App im Inventar,
   der Server weiß nichts davon. Es zeigt beim nächsten Slot-Dreh die stärksten Super-Freispiele (5 Scatter, Super-Wilds, ×100, Maximalgewinn).
   Kein Einsatz, kein Gewinn, keine Statistik. Lädt nur über ui.js, wenn G.S.admin. */
(function () {
  const B = window.BETA, G = window.G, D = window.CHIPD, IC = window.CHIPI, K = 'testsup'; if (!B || !G.S || !G.S.admin || !D || !IC || !B.chip || B._tt) return; B._tt = 1;
  D.items[K] = { r: 'm', n: 'Testticket', d: 'Nur zum Testen: Der nächste Dreh am Slot zeigt die stärksten Super-Freispiele. Kostet nichts, der Gewinn zählt nicht. Bleibt nach dem Benutzen da', nx: 1 };
  const i0 = IC.ico; IC.ico = (k, ...a) => i0(k === K ? 'tropfen' : k, ...a);
  const R = Math.random, FULL = 32767, bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; }, V = D.sup, W = 'TTTTJJJJQQQKKKAABBCW';
  /* wie superGame() am Server, nur mit festem Symbol Scatter, ×100, 5 Scattern und vielen Leben. Aus 60 Läufen der mit den meisten vollen Feldern, der nicht zu lange dauert */
  function game(bet) {
    const one = () => {
      const o = { tier: 'm', sc: 5, sym: 'S', m: V.m.top, rounds: [], dbl: 0 }; do o.s0 = Math.floor(R() * 32768); while (bits(o.s0) < 9); let mask = 0, lives = bits(o.s0);
      while (lives > 0 && o.rounds.length < 200) { const add = Math.floor(R() * 32768) & ~mask & FULL; o.rounds.push(add); if (!add) { lives--; continue; } mask |= add; if (mask === FULL) { o.dbl++; mask = 0; } } o.mask = mask; return o;
    };
    const L = Array.from({ length: 60 }, one).sort((a, b) => a.rounds.length - b.rounds.length), o = L.slice(0, 40).sort((a, b) => b.dbl - a.dbl)[0], v = V.v.Z * V.m.x * bet * o.m * 2 ** o.dbl;
    o.ends = [0, 1, 2].map(() => { let g = '', n = 0; for (let i = 0; i < 15; i++) { const k = o.mask >> i & 1 ? 'Z' : W[Math.floor(R() * W.length)]; g += k; if (k === 'Z' || k === 'W') n++; } return { g, n, win: Math.round(n * v) }; });
    o.win = V.m.cap * bet; o.max = 1; return o;
  }
  const spin = b => { const bet = b.cur ? b.bet * 1000 : b.bet, g = [0, 1, 2, 3, 4].map(c => { const a = [0, 1, 2].map(r => 'TJQKA'[(c * 2 + r + Math.floor(R() * 2)) % 5]); a[Math.floor(R() * 3)] = 'S'; return a; }), sup = game(bet); return { bet, kind: 'super', grid: g, base: { win: 0, wins: [], scat: [], scatWin: 0 }, sup, win: sup.win, ...(b.cur ? { cur: b.cur } : {}), test: 1 }; };
  let arm = false; const put = r => { if (r && r.inv) r.inv[K] = 1; return r; }, bf = on => { const S = B.chip(); if (S) { S.bf = { ...S.bf }; if (on) S.bf[K] = 1; else delete S.bf[K]; } };
  const g0 = API.get, p0 = API.post; API.get = async (...a) => { const r = await g0(...a); if (a[0] === '/api/chip') { put(r); if (arm && r.bf) r.bf[K] = 1; } return r; };
  API.post = async (...a) => {
    if (a[0] === '/api/inv/use' && a[1] && a[1].k === K) { arm = true; bf(true); return { msg: 'aktiv', chip: { ...B.chip(), now: Date.now() } }; }
    if (a[0] === '/api/casino/slot/spin' && arm) { arm = false; bf(false); await new Promise(r => setTimeout(r, 250)); setTimeout(() => G.toast('Testticket: Dieser Dreh zählt nicht'), 200); return spin(a[1]); }
    return p0(...a);
  };
  put(B.chip());
})();
