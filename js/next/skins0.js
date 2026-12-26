/* 27.12.2026: schlichte Slot-Looks für Gewöhnlich (Holz, Schultafel, Beton) und Selten (Marmor, Denim, Carbon). Absichtlich ruhig: ein Material, eine Schrift, keine Bewegung.
   Gehäuse in css/skins0.css, Technik in skins.js */
(function () {
  const X = window.SLSKIN; if (!X) return; const { T2, lin, rad, rr, cover, tx, LW, seed, rn } = X.H, isL = k => k === 'W' || k === 'S', lab = k => (k === 'W' ? 'WILD' : 'BONUS'), UI = 'Cabin,system-ui,sans-serif';
  const clip = (g, f, d) => { g.save(); f(); g.clip(); d(); g.restore(); };
  /* gemeinsamer Aufbau: Platte aus dem Material, darauf Buchstabe oder Bild mit Rahmen und Schild */
  function simple(name, o) {
    X.add(name, (g, k, S, im) => {
      seed(k.charCodeAt(0) * 331 + name.length); const p = S * .04, w = S - 2 * p, r = S * (o.r ?? .08), box = () => rr(g, p, p, w, w, r);
      g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = S * .05; g.shadowOffsetY = S * .025; box(); g.fillStyle = o.base; g.fill(); g.restore(); clip(g, box, () => o.mat(g, S, k)); if (o.rim) { rr(g, p + S * .012, p + S * .012, w - S * .024, w - S * .024, r * .9); g.strokeStyle = o.rim; g.lineWidth = S * .024; g.stroke(); }
      if (LW[k]) { o.letter(g, LW[k], S, o.col[k]); return true; }
      const b = isL(k) ? S * .2 : 0, q = S * .13, h = S - 2 * q - b * .75, c = { A: '#c07a42', B: '#c3ccd8', C: '#eab833', W: '#c9325a', S: '#2f7fc4' }[k]; if (im) clip(g, () => rr(g, q, q, S - 2 * q, h, S * .04), () => cover(g, im, q, q, S - 2 * q, h)); rr(g, q, q, S - 2 * q, h, S * .04); g.strokeStyle = c; g.lineWidth = S * .034; g.stroke();
      if (b) { rr(g, q * .7, S * .71, S - q * 1.4, b, S * .04); g.fillStyle = c; g.fill(); tx(g, lab(k), S / 2, S * .815, S * .15, '#fff', `700 ${UI}`.replace('700 ', '')); } return !!im;
    }, o.font || 'Cabin', () => '');
  }
  const F = (w, f) => (g, t, x, y, s, c) => { g.font = `${w} ${s}px ${f}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y); }, bold = F(700, UI), ser = F(900, "'Cinzel Decorative',Georgia,serif"), st = F(400, "'SK Stencil',Impact,sans-serif"), hand = F(400, "'SK Hand',cursive"), z = (t, a, b) => (t.length > 1 ? b : a);

  simple('holz', { base: '#b98550', r: .06, col: { T: '#2c5a78', J: '#3b6b2f', Q: '#6a3f86', K: '#a3301f' },
    mat: (g, S) => { for (let i = 0; i < 3; i++) { const y = S * i / 3; g.fillStyle = ['#c08c55', '#b27d47', '#bb8750'][i]; g.fillRect(0, y, S, S / 3); g.strokeStyle = 'rgba(90,52,20,.30)'; g.lineWidth = S * .007; for (let j = 0; j < 4; j++) { const q = y + S * (.05 + j * .075), a = rn(-.02, .02) * S; g.beginPath(); g.moveTo(0, q); g.bezierCurveTo(S * .3, q + a, S * .6, q - a, S, q + a * .5); g.stroke(); } g.fillStyle = 'rgba(60,32,10,.6)'; g.fillRect(0, y + S / 3 - S * .012, S, S * .012); } },
    letter: (g, t, S, c) => { bold(g, t, S / 2 + S * .012, S * .53 + S * .016, S * z(t, .7, .6), 'rgba(255,232,196,.65)'); bold(g, t, S / 2, S * .53, S * z(t, .7, .6), c); } });
  simple('tafel', { base: '#2f5a47', r: .05, rim: '#a87a48', font: 'SK Hand', col: { T: '#bfe3ff', J: '#c9f2b0', Q: '#f2c6ea', K: '#ffd9a0' },
    mat: (g, S) => { g.fillStyle = lin(g, 0, 0, S, S, [0, '#355f4c'], [1, '#264a3a']); g.fillRect(0, 0, S, S); g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = S * .06; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(rn(-.1, .3) * S, rn(0, 1) * S); g.lineTo(rn(.7, 1.1) * S, rn(0, 1) * S); g.stroke(); } },
    letter: (g, t, S, c) => { hand(g, t, S / 2, S * .54, S * z(t, .82, .7), c); g.strokeStyle = c; g.globalAlpha = .7; g.lineWidth = S * .014; g.beginPath(); g.moveTo(S * .27, S * .86); g.quadraticCurveTo(S * .5, S * .83, S * .74, S * .865); g.stroke(); } });
  simple('beton', { base: '#9a9d9f', r: .03, font: 'SK Stencil', col: { T: '#2d6ca8', J: '#3f7f46', Q: '#74518f', K: '#b83a2c' },
    mat: (g, S) => { g.fillStyle = lin(g, 0, 0, S * .4, S, [0, '#adb0b1'], [1, '#8b8e91']); g.fillRect(0, 0, S, S); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${rn(0, 1) > .5 ? '255,255,255' : '40,44,48'},${rn(.05, .16).toFixed(2)})`; g.beginPath(); g.arc(rn(0, S), rn(0, S), rn(.004, .018) * S, 0, 7); g.fill(); } g.fillStyle = 'rgba(50,54,58,.6)'; for (const [x, y] of [[.12, .12], [.88, .12], [.12, .88], [.88, .88]]) { g.beginPath(); g.arc(x * S, y * S, S * .022, 0, 7); g.fill(); } },
    letter: (g, t, S, c) => st(g, t, S / 2, S * .53, S * z(t, .72, .62), c) });
  simple('marmor', { base: '#f1f0ec', r: .07, rim: '#c9a24a', font: 'Cinzel Decorative', col: { T: '#1f5f86', J: '#2f6b4a', Q: '#5a3f7c', K: '#8f2a34' },
    mat: (g, S) => { g.fillStyle = lin(g, 0, 0, S, S, [0, '#fbfaf7'], [1, '#e3e1db']); g.fillRect(0, 0, S, S); for (let i = 0; i < 4; i++) { let x = rn(-.1, .8) * S, y = -S * .05; g.strokeStyle = `rgba(110,112,122,${rn(.14, .34).toFixed(2)})`; g.lineWidth = S * rn(.006, .02); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) { x += rn(-.02, .16) * S; y += rn(.1, .2) * S; g.lineTo(x, y); } g.stroke(); } },
    letter: (g, t, S, c) => { ser(g, t, S / 2, S * .54 + S * .014, S * z(t, .64, .5), 'rgba(201,162,74,.95)'); ser(g, t, S / 2, S * .54, S * z(t, .64, .5), c); } });
  simple('denim', { base: '#35557f', r: .09, col: { T: '#d9ecff', J: '#cdeec0', Q: '#f0d2ff', K: '#ffd0b8' },
    mat: (g, S) => { g.fillStyle = lin(g, 0, 0, 0, S, [0, '#41658f'], [1, '#2c496f']); g.fillRect(0, 0, S, S); g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = S * .008; for (let i = -20; i < 40; i++) { g.beginPath(); g.moveTo(i * S * .035, S); g.lineTo(i * S * .035 + S * .5, 0); g.stroke(); } g.strokeStyle = '#e0a33f'; g.lineWidth = S * .016; g.setLineDash([S * .05, S * .03]); rr(g, S * .095, S * .095, S * .81, S * .81, S * .06); g.stroke(); g.setLineDash([]); },
    letter: (g, t, S, c) => { bold(g, t, S / 2 + S * .012, S * .53 + S * .016, S * z(t, .62, .52), 'rgba(12,26,48,.7)'); bold(g, t, S / 2, S * .53, S * z(t, .62, .52), c); } });
  simple('karbon', { base: '#17191d', r: .07, rim: '#5b616b', col: { T: '#4fb4ff', J: '#5fdc85', Q: '#c78bff', K: '#ff5a4a' },
    mat: (g, S) => { const n = 12, q = S / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (x + y * 2) % 4 < 2; g.fillStyle = o ? lin(g, x * q, y * q, x * q, y * q + q, [0, '#363a42'], [1, '#22252b']) : lin(g, x * q, y * q, x * q + q, y * q, [0, '#191b20'], [1, '#26292f']); g.fillRect(x * q, y * q, q + 1, q + 1); } g.fillStyle = lin(g, 0, 0, S, S, [0, 'rgba(255,255,255,.16)'], [.45, 'rgba(255,255,255,0)']); g.fillRect(0, 0, S, S); },
    letter: (g, t, S, c) => { g.save(); g.transform(1, 0, -.14, 1, S * .075, 0); bold(g, t, S / 2, S * .53, S * z(t, .68, .57), c); g.restore(); } });
})();
