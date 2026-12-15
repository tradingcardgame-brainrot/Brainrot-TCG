/* Lebende Spielhintergründe (15.12.2026, Test Admin) für die Exklusiv-Karten – eine Zeichenfläche hinter allem (.sky):
   - Sturm (wind): dicke Gewitterwolken in drei Ebenen, Regen, Windböen, Blitze mit Verästelungen + Aufhellen des Himmels
   - Tiefsee (meer): schwankende Lichtstrahlen, Fischschwärme und große Fische, Luftblasen, Schwebeteilchen, Seetang
   - Trilogie (trio): drei Teile wie auf der Karte – links Zeit (Ziffernblatt-Tunnel, Zahnräder), Mitte Allmacht (Goldkern, Runenring),
     rechts Realitätsriss (Treppen-Scherben aus den Karten-Texturen, Risse) – getrennt durch leuchtende Nähte
   Sparsam: höchstens 30 Bilder/s, Auflösung max. 1,5×, angehalten wenn die App im Hintergrund ist oder ein Pack geöffnet wird. */
(function () {
  const H = document.documentElement, KINDS = ['wind', 'meer', 'trio'];
  let cv = null, x = null, W = 0, Hh = 0, D = 1, kind = null, raf = 0, last = 0, t0 = 0, S = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const Q = () => (window.FXQ > 0 && window.FXQ < 3 ? window.FXQ : 3), N = n => Math.max(1, Math.round(n * [0, .35, .6, 1][Q()])); // Effekt-Stufe (perf.js)
  const off = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

  function size() {
    if (!cv) return; D = Math.min(Q() === 3 ? 1.5 : 1, window.devicePixelRatio || 1); W = innerWidth; Hh = innerHeight;
    cv.width = Math.round(W * D); cv.height = Math.round(Hh * D); x.setTransform(D, 0, 0, D, 0, 0); if (kind) S = SCENES[kind].init();
  }
  function start(k) {
    const sky = document.querySelector('.sky'); if (!sky) return;
    if (!cv) { cv = document.createElement('canvas'); cv.className = 'bgfx'; x = cv.getContext('2d'); }
    if (!cv.isConnected) sky.appendChild(cv);
    kind = k; H.classList.add('bgfx-on'); size(); t0 = performance.now(); if (!raf) raf = requestAnimationFrame(loop);
  }
  function stop() { kind = null; H.classList.remove('bgfx-on'); if (cv) cv.remove(); cancelAnimationFrame(raf); raf = 0; S = null; }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (!kind || document.hidden || H.classList.contains('op-open') || (now - last) < [0, 66, 45, 33][Q()]) return; // max. 30 Bilder/s, Pause beim Pack-Öffnen
    const dt = Math.min(.1, (now - (last || now)) / 1000); last = now;
    SCENES[kind].draw((now - t0) / 1000, dt);
  }
  const check = () => { const k = H.dataset.bg; if (KINDS.includes(k)) { if (kind !== k) start(k); } else if (kind) stop(); };
  new MutationObserver(check).observe(H, { attributes: true, attributeFilter: ['data-bg'] });
  addEventListener('resize', () => { if (kind) size(); });

  /* ============ Sturm ============ */
  function cloudSprite(w, h, tone) {
    const c = off(w, h), g = c.getContext('2d');
    for (let i = 0; i < 34; i++) {
      const cx = rnd(.15, .85) * w, cy = rnd(.45, .72) * h - Math.sin((cx / w) * Math.PI) * h * .16;
      const r = Math.min(rnd(.1, .22) * w * (1.15 - Math.abs(cx / w - .5)), cy - 2, h - cy - 2, cx - 2, w - cx - 2); if (r < 8) continue; // nie über den Rand → keine harten Kanten
      const gr = g.createRadialGradient(cx, cy - r * .35, r * .1, cx, cy, r);
      gr.addColorStop(0, `rgba(${tone[0] + 40},${tone[1] + 44},${tone[2] + 48},.95)`); gr.addColorStop(.55, `rgba(${tone[0]},${tone[1]},${tone[2]},.85)`); gr.addColorStop(1, `rgba(${tone[0] - 20},${tone[1] - 18},${tone[2] - 14},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    }
    const sh = g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(5,8,14,.55)'); // dunkle Unterseite
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = sh; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in'; g.save(); g.translate(w / 2, h * .55); g.scale(1, h / w); // weiche Ränder
    const m = g.createRadialGradient(0, 0, w * .3, 0, 0, w * .5); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(-w / 2, -w / 2, w, w); g.restore();
    return c;
  }
  function bolt(x0, y0, y1) { // Blitz mit Verästelungen (Mittelpunkt-Verschiebung)
    const seg = [[x0, y0]]; let px = x0, py = y0; const n = 14;
    for (let i = 1; i <= n; i++) { py = y0 + (y1 - y0) * i / n; px += rnd(-1, 1) * W * .045; seg.push([px, py]); }
    const br = []; for (let k = 0; k < 3; k++) { const s0 = seg[Math.floor(rnd(2, n - 4))]; let bx = s0[0], by = s0[1]; const b = [[bx, by]], dir = Math.random() < .5 ? -1 : 1;
      for (let i = 0; i < 5; i++) { bx += dir * rnd(.01, .05) * W; by += rnd(.02, .05) * Hh; b.push([bx, by]); } br.push(b); }
    return { seg, br };
  }
  const SCENES = {};
  SCENES.wind = {
    init() {
      const bg = off(W, Hh), g = bg.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, Hh);
      gr.addColorStop(0, '#2a3440'); gr.addColorStop(.35, '#161d26'); gr.addColorStop(1, '#05080c'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
      const tones = [[48, 58, 70], [66, 78, 92], [86, 98, 114]];
      const layers = [0, 1, 2].map(l => ({ sp: [6, 13, 24][l], y: [-.06, .06, .2][l], cl: Array.from({ length: 4 }, (_, i) => ({ s: cloudSprite(W * [1.5, 1.25, 1.05][l], Hh * [.38, .34, .3][l], tones[l]), x: i * W * .8 + rnd(-40, 40), dy: rnd(-.03, .04) * Hh })) }));
      const rain = Array.from({ length: N(140) }, () => ({ x: rnd(0, W), y: rnd(0, Hh), l: rnd(10, 22), v: rnd(700, 1000) }));
      const gust = Array.from({ length: 6 }, () => ({ x: rnd(0, W * 2), y: rnd(.15, .9) * Hh, l: rnd(W * .3, W * .7), v: rnd(380, 620), a: rnd(.05, .12) }));
      return { bg, layers, rain, gust, flash: 0, bolt: null, boltT: 0, next: rnd(1.5, 4) };
    },
    draw(t, dt) {
      const s = S; x.drawImage(s.bg, 0, 0, W, Hh);
      if ((s.next -= dt) <= 0) { s.next = rnd(2.5, 6.5); s.bolt = bolt(rnd(.15, .85) * W, Hh * rnd(.12, .22), Hh * rnd(.6, .9)); s.boltT = .45; s.flash = 1; }
      for (const L of s.layers) for (const c of L.cl) { // Wolken ziehen nach links, wiederholen sich
        c.x -= L.sp * dt; const w = c.s.width; if (c.x < -w) c.x += W * .8 * L.cl.length;
        x.drawImage(c.s, c.x, L.y * Hh + c.dy + Math.sin(t * .2 + c.x * .002) * 6);
      }
      if (s.flash > 0) { // Himmel und Wolken hellen auf, flackert
        const f = s.flash * (s.boltT > .3 ? 1 : (Math.sin(t * 60) > 0 ? .8 : .35));
        x.fillStyle = `rgba(190,215,255,${(f * .28).toFixed(3)})`; x.fillRect(0, 0, W, Hh); s.flash = Math.max(0, s.flash - dt * 2.4);
      }
      if (s.bolt && s.boltT > 0) {
        s.boltT -= dt; const a = s.boltT > .3 ? 1 : (Math.sin(t * 70) > 0 ? .9 : .25);
        const path = pts => { x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke(); };
        x.lineJoin = 'round'; x.lineCap = 'round';
        x.strokeStyle = `rgba(150,190,255,${.18 * a})`; x.lineWidth = 14; path(s.bolt.seg);
        x.strokeStyle = `rgba(190,215,255,${.45 * a})`; x.lineWidth = 5; path(s.bolt.seg); s.bolt.br.forEach(path);
        x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = 2; path(s.bolt.seg); x.lineWidth = 1.2; s.bolt.br.forEach(path);
      }
      x.strokeStyle = 'rgba(180,205,230,.28)'; x.lineWidth = 1; x.beginPath(); // Regen, schräg vom Wind
      for (const r of s.rain) { r.y += r.v * dt; r.x -= r.v * .28 * dt; if (r.y > Hh) { r.y = -r.l; r.x = rnd(0, W * 1.3); } x.moveTo(r.x, r.y); x.lineTo(r.x + r.l * .28, r.y - r.l); }
      x.stroke();
      for (const g2 of s.gust) { // Windböen
        g2.x -= g2.v * dt; if (g2.x < -g2.l) { g2.x = W + rnd(0, W); g2.y = rnd(.15, .9) * Hh; }
        const gr = x.createLinearGradient(g2.x, 0, g2.x + g2.l, 0); gr.addColorStop(0, 'rgba(220,235,255,0)'); gr.addColorStop(.5, `rgba(220,235,255,${g2.a})`); gr.addColorStop(1, 'rgba(220,235,255,0)');
        x.strokeStyle = gr; x.lineWidth = 1.5; x.beginPath(); x.moveTo(g2.x, g2.y); x.bezierCurveTo(g2.x + g2.l * .3, g2.y - 14, g2.x + g2.l * .6, g2.y + 12, g2.x + g2.l, g2.y - 4); x.stroke();
      }
    }
  };

  /* ============ Tiefsee ============ */
  const FISH = [['#ffb347', '#e0662a'], ['#6fd6ff', '#2a7ac0'], ['#ff7ab8', '#b8336f'], ['#ffe66a', '#c9a21a'], ['#9dffb0', '#2f9a5a'], ['#c9a7ff', '#6a3fc0']];
  function drawFish(f, t) {
    const L = f.size, tail = Math.sin(t * f.wag + f.ph) * .35;
    x.save(); x.translate(f.x, f.y + Math.sin(t * .8 + f.ph) * 6); x.scale(f.dir, 1); x.globalAlpha = f.a;
    const g = x.createLinearGradient(0, -L * .3, 0, L * .3); g.addColorStop(0, f.c[0]); g.addColorStop(1, f.c[1]);
    x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, L * .5, L * .22, 0, 0, 7); x.fill(); // Körper
    x.save(); x.translate(-L * .45, 0); x.rotate(tail); x.beginPath(); x.moveTo(0, 0); x.lineTo(-L * .32, -L * .2); x.lineTo(-L * .26, 0); x.lineTo(-L * .32, L * .2); x.closePath(); x.fill(); x.restore(); // Schwanz
    x.beginPath(); x.moveTo(-L * .05, -L * .18); x.quadraticCurveTo(L * .08, -L * .36, L * .18, -L * .17); x.fill(); // Rückenflosse
    x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.ellipse(L * .05, -L * .07, L * .3, L * .06, 0, 0, 7); x.fill(); // Glanz
    x.fillStyle = '#fff'; x.beginPath(); x.arc(L * .3, -L * .04, L * .055, 0, 7); x.fill(); x.fillStyle = '#04121c'; x.beginPath(); x.arc(L * .315, -L * .04, L * .03, 0, 7); x.fill();
    x.restore();
  }
  SCENES.meer = {
    init() {
      const bg = off(W, Hh), g = bg.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, Hh);
      gr.addColorStop(0, '#1a7aa0'); gr.addColorStop(.18, '#0d4d70'); gr.addColorStop(.5, '#062a45'); gr.addColorStop(.82, '#020f1d'); gr.addColorStop(1, '#01060c'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
      const ray = off(120, Hh), rg = ray.getContext('2d'), rgr = rg.createLinearGradient(0, 0, 120, 0);
      rgr.addColorStop(0, 'rgba(170,235,255,0)'); rgr.addColorStop(.5, 'rgba(190,240,255,.22)'); rgr.addColorStop(1, 'rgba(170,235,255,0)');
      rg.fillStyle = rgr; rg.fillRect(0, 0, 120, Hh); rg.globalCompositeOperation = 'destination-in'; const fade = rg.createLinearGradient(0, 0, 0, Hh); fade.addColorStop(0, '#000'); fade.addColorStop(.75, 'rgba(0,0,0,0)'); rg.fillStyle = fade; rg.fillRect(0, 0, 120, Hh);
      const fish = [];
      const mk = (o) => ({ x: rnd(-100, W + 100), y: rnd(.18, .8) * Hh, dir: Math.random() < .5 ? 1 : -1, v: rnd(25, 55), size: rnd(26, 46), wag: rnd(8, 12), ph: rnd(0, 6), a: 1, c: FISH[Math.floor(rnd(0, FISH.length))], ...o });
      for (let i = 0; i < N(9); i++) fish.push(mk());
      for (let k = 0; k < 2; k++) { const d = k ? -1 : 1, y = rnd(.25, .7) * Hh, x0 = rnd(0, W), c = FISH[Math.floor(rnd(0, FISH.length))]; // Schwärme
        for (let i = 0; i < 9; i++) fish.push(mk({ x: x0 - d * i * 18 + rnd(-8, 8), y: y + rnd(-26, 26), dir: d, v: 62, size: rnd(12, 16), c, school: true })); }
      fish.push(mk({ size: 150, v: 14, y: Hh * .82, a: .28, c: ['#0a2236', '#04101c'], wag: 3 })); // großer Schatten in der Tiefe
      const bub = Array.from({ length: N(34) }, () => ({ x: rnd(0, W), y: rnd(0, Hh), r: rnd(1.5, 5), v: rnd(20, 55), ph: rnd(0, 6) }));
      const snow = Array.from({ length: N(60) }, () => ({ x: rnd(0, W), y: rnd(0, Hh), r: rnd(.5, 1.4), v: rnd(4, 12) }));
      const kelp = Array.from({ length: 7 }, (_, i) => ({ x: (i + rnd(.1, .9)) * W / 7, h: rnd(.12, .26) * Hh, ph: rnd(0, 6), c: Math.random() < .5 ? '#0d3b2a' : '#123f35' }));
      return { bg, ray, rays: Array.from({ length: 5 }, (_, i) => ({ x: (i + .3) * W / 5, w: rnd(60, 130), ph: rnd(0, 6) })), fish, bub, snow, kelp };
    },
    draw(t, dt) {
      const s = S; x.drawImage(s.bg, 0, 0, W, Hh);
      x.globalCompositeOperation = 'lighter';
      for (const r of s.rays) { x.save(); x.translate(r.x, -20); x.rotate(Math.sin(t * .25 + r.ph) * .12 + .08); x.globalAlpha = .55 + Math.sin(t * .5 + r.ph) * .3; x.drawImage(s.ray, -r.w / 2, 0, r.w, Hh); x.restore(); }
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
      x.fillStyle = 'rgba(200,230,240,.35)'; for (const p of s.snow) { p.y += p.v * dt; p.x += Math.sin(t + p.y * .02) * 3 * dt; if (p.y > Hh) { p.y = -2; p.x = rnd(0, W); } x.fillRect(p.x, p.y, p.r, p.r); }
      for (const f of s.fish) { f.x += f.dir * f.v * dt; const m = f.size * 2; if (f.dir > 0 && f.x > W + m) { f.x = -m; if (!f.school) f.y = rnd(.18, .8) * Hh; } if (f.dir < 0 && f.x < -m) { f.x = W + m; if (!f.school) f.y = rnd(.18, .8) * Hh; } drawFish(f, t); }
      for (const k of s.kelp) { // Seetang wiegt sich
        x.strokeStyle = k.c; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(k.x, Hh + 10);
        const sw = Math.sin(t * .7 + k.ph) * 18; x.bezierCurveTo(k.x + sw * .4, Hh - k.h * .4, k.x - sw * .6, Hh - k.h * .7, k.x + sw, Hh - k.h); x.stroke();
      }
      x.lineWidth = 1;
      for (const b of s.bub) { // Luftblasen
        b.y -= b.v * dt; if (b.y < -10) { b.y = Hh + 10; b.x = rnd(0, W); } const bx = b.x + Math.sin(t * 2 + b.ph) * 4;
        x.strokeStyle = 'rgba(210,245,255,.55)'; x.beginPath(); x.arc(bx, b.y, b.r, 0, 7); x.stroke();
        x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(bx - b.r * .35, b.y - b.r * .35, b.r * .3, 0, 7); x.fill();
      }
      const v = x.createRadialGradient(W / 2, Hh * .4, Hh * .2, W / 2, Hh * .5, Hh * .9); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,5,12,.55)'); x.fillStyle = v; x.fillRect(0, 0, W, Hh); // Vignette
    }
  };

  /* ============ Trilogie ============ */
  const loadVar = name => { try { if (window.TCG && TCG.dxTex) TCG.dxTex(); } catch (e) { /* egal */ }
    const v = getComputedStyle(H).getPropertyValue(name).trim(), m = /^url\("?(.*?)"?\)$/.exec(v); if (!m) return null; const im = new Image(); im.src = m[1]; return im; };
  const gearPath = (r, n) => { const p = new Path2D(); for (let i = 0; i < n * 2; i++) { const a0 = i * Math.PI / n, rr = i % 2 ? r * .82 : r, a1 = a0 + Math.PI / n * .55; i ? p.lineTo(Math.cos(a0) * rr, Math.sin(a0) * rr) : p.moveTo(Math.cos(a0) * rr, Math.sin(a0) * rr); p.lineTo(Math.cos(a1) * rr, Math.sin(a1) * rr); } p.closePath(); p.moveTo(r * .32, 0); p.arc(0, 0, r * .32, 0, 7, true); return p; };
  const RUNE = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  SCENES.trio = {
    init() {
      const dial = loadVar('--dxDial'), st = [0, 1, 2, 3].map(i => loadVar(`--dxSt${i}`)), w3 = W / 3;
      const ring = off(420, 420), rg = ring.getContext('2d'); rg.translate(210, 210); rg.strokeStyle = '#ffd76a'; rg.lineWidth = 3; rg.beginPath(); rg.arc(0, 0, 190, 0, 7); rg.stroke(); rg.lineWidth = 1.2; rg.beginPath(); rg.arc(0, 0, 160, 0, 7); rg.stroke();
      rg.fillStyle = '#ffe9a8'; rg.font = '22px serif'; rg.textAlign = 'center'; rg.textBaseline = 'middle'; const txt = (RUNE + RUNE).split('');
      txt.forEach((ch, i) => { rg.save(); rg.rotate(i / txt.length * Math.PI * 2); rg.fillText(ch, 0, -175); rg.restore(); });
      const shards = Array.from({ length: N(7) }, (_, i) => ({ x: w3 * 2 + rnd(0, w3), y: rnd(0, Hh), r: rnd(40, 90), rot: rnd(0, 6), vr: rnd(-.3, .3), vy: rnd(-12, 12), img: i % 4, n: Math.floor(rnd(3, 6)) }));
      const cracks = Array.from({ length: 4 }, () => { const p = [[w3 * 2 + rnd(0, w3), rnd(0, Hh)]]; for (let i = 0; i < 6; i++) { const [px, py] = p[p.length - 1]; p.push([px + rnd(-40, 40), py + rnd(20, 70)]); } return p; });
      const R = Math.round(Hh * .6), rays = off(R * 2, R * 2), ry = rays.getContext('2d'); ry.translate(R, R); ry.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) { ry.rotate(Math.PI / 8); const gg = ry.createLinearGradient(0, 0, 0, -R); gg.addColorStop(0, 'rgba(255,220,140,.3)'); gg.addColorStop(1, 'rgba(255,220,140,0)'); ry.fillStyle = gg; ry.beginPath(); ry.moveTo(-7, 0); ry.lineTo(7, 0); ry.lineTo(0, -R); ry.fill(); }
      const gears = [[-.45, .86, .38, 14, .9], [.25, .95, .26, 10, -1.3], [.5, .1, .42, 18, -.6]].map(([gx, gy, r, n, v]) => ({ gx, gy, v, p: gearPath(w3 * r, n) }));
      return { dial, st, ring, shards, cracks, w3, glitch: 0, rays, R, gears };
    },
    draw(t, dt) {
      const s = S, w3 = s.w3;
      const panel = (i, fn) => { x.save(); x.beginPath(); x.rect(i * w3, 0, w3 + (i < 2 ? 1 : 0), Hh); x.clip(); fn(i * w3 + w3 / 2); x.restore(); };
      // links: Zeit – Ziffernblatt-Tunnel + Zahnräder
      panel(0, cx => {
        const cy = Hh * .42; let g = x.createRadialGradient(cx, cy, 10, cx, cy, Hh * .7); g.addColorStop(0, '#3a2a8a'); g.addColorStop(1, '#070a22'); x.fillStyle = g; x.fillRect(0, 0, w3 + 1, Hh);
        if (s.dial && s.dial.complete) for (let k = 0; k < 4; k++) { const p = ((t / 7.2) + k / 4) % 1, sc = .2 + p * 2.6, a = p < .15 ? p / .15 : 1 - (p - .15) / .85;
          x.save(); x.translate(cx, cy); x.rotate(t * (k % 2 ? .3 : -.2)); x.globalAlpha = a * .85; const sz = w3 * 1.3 * sc; x.drawImage(s.dial, -sz / 2, -sz / 2, sz, sz); x.restore(); }
        x.globalAlpha = 1; x.fillStyle = 'rgba(255,210,120,.16)'; x.strokeStyle = '#ffd98a'; x.lineWidth = 1.5;
        for (const G of s.gears) { x.save(); x.translate(cx + G.gx * w3, G.gy * Hh); x.rotate(t * G.v); x.fill(G.p, 'evenodd'); x.stroke(G.p); x.restore(); }
        x.save(); x.translate(cx, Hh * .22); x.strokeStyle = 'rgba(255,233,168,.85)'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, w3 * .2, 0, 7); x.stroke(); // Uhr mit rasenden Zeigern
        [[t * 3, w3 * .1, 3, '#fff'], [t * 12, w3 * .15, 2, '#fff'], [t * 50, w3 * .17, 1, '#ff6a6a']].forEach(([a, l, lw, c]) => { x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.sin(a) * l, -Math.cos(a) * l); x.stroke(); }); x.restore();
      });
      // Mitte: Allmacht – Goldkern, Strahlen, Runenring
      panel(1, cx => {
        const cy = Hh * .42; let g = x.createRadialGradient(cx, cy, 5, cx, cy, Hh * .65); g.addColorStop(0, '#fff3c0'); g.addColorStop(.12, '#ffd76a'); g.addColorStop(.3, '#a04ee0'); g.addColorStop(.6, '#2a0a5a'); g.addColorStop(1, '#05010d'); x.fillStyle = g; x.fillRect(w3, 0, w3 + 1, Hh);
        x.save(); x.translate(cx, cy); x.rotate(t * .15); x.globalCompositeOperation = 'lighter'; x.drawImage(s.rays, -s.R, -s.R); x.restore(); x.globalCompositeOperation = 'source-over';
        x.save(); x.translate(cx, cy); x.rotate(-t * .35); const rs = w3 * 1.15; x.globalAlpha = .9; x.drawImage(s.ring, -rs / 2, -rs / 2, rs, rs); x.rotate(t * .9); x.globalAlpha = .55; x.drawImage(s.ring, -rs * .32, -rs * .32, rs * .64, rs * .64); x.restore();
        const pr = 1 + Math.sin(t * 3.9) * .1; g = x.createRadialGradient(cx, cy, 0, cx, cy, w3 * .3 * pr); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ffe08a'); g.addColorStop(.7, 'rgba(190,90,255,.55)'); g.addColorStop(1, 'rgba(190,90,255,0)');
        x.fillStyle = g; x.beginPath(); x.arc(cx, cy, w3 * .3 * pr, 0, 7); x.fill();
      });
      // rechts: Realitätsriss – Treppen-Scherben, Risse, Glitch
      panel(2, cx => {
        let g = x.createRadialGradient(cx, Hh * .5, 10, cx, Hh * .5, Hh * .7); g.addColorStop(0, '#ff2bd6'); g.addColorStop(.25, '#5a0aa0'); g.addColorStop(.7, '#0a0218'); g.addColorStop(1, '#030006'); x.fillStyle = g; x.fillRect(w3 * 2, 0, w3 + 1, Hh);
        for (const sh of s.shards) {
          sh.rot += sh.vr * dt; sh.y += sh.vy * dt; if (sh.y < -sh.r * 2) sh.y = Hh + sh.r; if (sh.y > Hh + sh.r * 2) sh.y = -sh.r;
          const im = s.st[sh.img]; x.save(); x.translate(sh.x, sh.y); x.rotate(sh.rot); x.beginPath();
          for (let i = 0; i < sh.n; i++) { const a = i / sh.n * Math.PI * 2, rr = sh.r * (.7 + (i % 2) * .3); i ? x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
          x.closePath(); x.save(); x.clip(); if (im && im.complete) x.drawImage(im, -sh.r, -sh.r, sh.r * 2, sh.r * 2); else { x.fillStyle = '#4b3a96'; x.fill(); } x.restore();
          x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.2; x.stroke(); x.restore();
        }
        const on = Math.sin(t * 9) > -.3; x.strokeStyle = on ? 'rgba(255,255,255,.9)' : 'rgba(0,240,255,.5)'; x.lineWidth = 1.4;
        for (const c of s.cracks) { x.beginPath(); c.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke(); }
        if ((s.glitch -= dt) < 0) s.glitch = rnd(.6, 2.2); if (s.glitch < .12) { const gy = rnd(0, Hh); x.fillStyle = 'rgba(255,0,180,.35)'; x.fillRect(w3 * 2, gy, w3, rnd(6, 18)); x.fillStyle = 'rgba(0,240,255,.35)'; x.fillRect(w3 * 2, gy + 8, w3, rnd(4, 10)); }
      });
      // Nähte: leuchtende, zitternde Trennlinien
      for (const sx of [w3, w3 * 2]) { const g = x.createLinearGradient(sx - 10, 0, sx + 10, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${(.55 + Math.sin(t * 4 + sx) * .25).toFixed(2)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(sx - 10, 0, 20, Hh); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1.5; x.beginPath(); for (let y = 0; y <= Hh; y += 24) { const xx = sx + Math.sin(y * .05 + t * 6) * 2; y ? x.lineTo(xx, y) : x.moveTo(xx, y); } x.stroke(); }
      const v = x.createLinearGradient(0, 0, 0, Hh); v.addColorStop(0, 'rgba(0,0,0,.15)'); v.addColorStop(.6, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = v; x.fillRect(0, 0, W, Hh);
    }
  };
  check();
})();
