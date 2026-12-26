/* Lebende Spielhintergründe v4 (15.12.2026, Test Admin) – Sturm (wind), Tiefsee (meer), Trilogie (trio).
   Leistung: Alles wird EINMAL in kleine Bild-Ebenen (canvas) gezeichnet; bewegt wird nur per CSS-Animation (Verschieben/Drehen/Deckkraft).
   Diese Animationen laufen auf dem Grafikchip – auch wenn das Spiel gerade viel rechnet, ruckelt der Hintergrund nicht und bremst nichts.
   Große Ebenen werden in niedriger Auflösung gezeichnet (weiche Wolken/Licht sehen gleich aus), das spart viel Grafikspeicher.
   Pause: beim Pack-Öffnen, bei großer Karte, im Leerlauf (ECO) und wenn die App im Hintergrund ist. Weniger Teile auf schwächeren Handys (perf.js). */
(function () {
  const H = document.documentElement, KINDS = ['wind', 'meer', 'trio'];
  const Q = () => (window.FXQ > 0 && window.FXQ < 3 ? window.FXQ : 3), N = n => Math.max(1, Math.round(n * [0, .4, .65, 1][Q()]));
  let box = null, kind = null, css = null, uid = 0, W = 0, Hh = 0;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const el = (cls, st = '') => { const e = document.createElement('div'); e.className = cls; e.style.cssText = st; return e; };
  /* Ebene zeichnen: w×h CSS-Pixel, sc = Auflösung (0,5 = halbe) */
  function cv(w, h, sc, draw, st = '') {
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc));
    c.style.cssText = `position:absolute;width:${w}px;height:${h}px;${st}`; const g = c.getContext('2d'); g.scale(sc, sc); draw(g, w, h); return c;
  }
  /* eigene Keyframes je Element (feste Zahlen → läuft sicher auf dem Grafikchip) */
  let kf = '';
  const anim = (frames, dur, opt = 'linear infinite', delay = 0) => { const n = `bx${++uid}`; kf += `@keyframes ${n}{${frames}}`; return `animation:${n} ${dur.toFixed(2)}s ${opt} ${(-delay).toFixed(2)}s;`; };
  const SP = () => (Q() === 3 ? Math.min(2, devicePixelRatio || 1) : 1); // Schärfe kleiner Figuren

  function stop() { if (box) box.remove(); if (css) css.remove(); box = css = null; kind = null; H.classList.remove('bgfx-on'); }
  function start(k) {
    stop(); const sky = document.querySelector('.sky'); if (!sky) return;
    W = (X.more && sky.clientWidth) || innerWidth; Hh = (X.more && sky.clientHeight) || innerHeight; kf = ''; kind = k;
    box = el(`bgx bgx-${k}`); SCENES[k](box);
    css = document.createElement('style'); css.textContent = kf; document.head.appendChild(css);
    sky.appendChild(box); H.classList.add('bgfx-on');
  }
  const check = () => { const k = H.dataset.bg; if (KINDS.includes(k) || (X.more && SCENES[k])) { if (kind !== k || !box || !box.isConnected) start(k); } else if (kind) stop(); };
  new MutationObserver(check).observe(H, { attributes: true, attributeFilter: ['data-bg'] });
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { const sk = X.more && document.querySelector('.sky'), nw = sk ? sk.clientWidth : innerWidth, nh = sk ? sk.clientHeight : innerHeight; if (kind && (Math.abs(nw - W) > (sk ? 4 : 40) || Math.abs(nh - Hh) > (sk ? 4 : 120))) start(kind); }, 400); });
  /* Pause, wenn der Hintergrund sowieso verdeckt ist (große Karte) */
  setInterval(() => { if (!kind) return; const v = document.getElementById('viewer'); H.classList.toggle('bgx-p', !!(v && !v.hidden) || !!document.getElementById('feR') || (X.more && !!document.querySelector('.sheet:not([hidden])'))); }, 600);

  /* ============ Sturm ============ */
  function cloud(g, x, y, w, h, tone) { // eine Wolke aus vielen weichen Kugeln, dunkle Unterseite
    for (let i = 0; i < 22; i++) {
      const u = rnd(.12, .88), cx = x + u * w, cy = y + h * (.62 - Math.sin(u * Math.PI) * .28 + rnd(-.08, .08)), r = w * rnd(.09, .17) * (1.1 - Math.abs(u - .5));
      const gr = g.createRadialGradient(cx, cy - r * .35, r * .1, cx, cy, r);
      gr.addColorStop(0, `rgba(${tone[0] + 42},${tone[1] + 46},${tone[2] + 50},.9)`); gr.addColorStop(.55, `rgba(${tone[0]},${tone[1]},${tone[2]},.8)`); gr.addColorStop(1, `rgba(${tone[0]},${tone[1]},${tone[2]},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    }
  }
  function boltPath(g, W, Hh) {
    const x0 = rnd(.2, .8) * W, y0 = Hh * rnd(.1, .2), y1 = Hh * rnd(.55, .85), seg = [[x0, y0]]; let px = x0;
    for (let i = 1; i <= 14; i++) { px += rnd(-1, 1) * W * .045; seg.push([px, y0 + (y1 - y0) * i / 14]); }
    const br = []; for (let k = 0; k < 3; k++) { const s0 = seg[Math.floor(rnd(2, 10))], d = Math.random() < .5 ? -1 : 1; let bx = s0[0], by = s0[1]; const b = [[bx, by]];
      for (let i = 0; i < 5; i++) { bx += d * rnd(.01, .05) * W; by += rnd(.02, .05) * Hh; b.push([bx, by]); } br.push(b); }
    const path = p => { g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); };
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = 'rgba(150,190,255,.16)'; g.lineWidth = 16; path(seg);
    g.strokeStyle = 'rgba(190,215,255,.45)'; g.lineWidth = 6; path(seg); br.forEach(path);
    g.strokeStyle = '#fff'; g.lineWidth = 2.2; path(seg); g.lineWidth = 1.2; br.forEach(path);
  }
  function wind(b) {
    const tones = [[46, 56, 68], [64, 76, 90], [84, 96, 112]];
    const cl = l => { // Wolkenband, nahtlos (Breite 2W, wandert um W)
      const h = Hh * [.42, .38, .34][l], n = [4, 4, 3][l], cw = W * [.95, .8, .7][l];
      return cv(W * 2, h, .5, g => { for (let i = 0; i < n; i++) { const x = i * W / n + rnd(-20, 20); for (const o of [-W, 0, W]) cloud(g, x + o, 0, cw, h, tones[l]); } },
        `left:0;top:${Hh * [-.05, .07, .2][l]}px;` + anim(`from{transform:translate3d(0,0,0)}to{transform:translate3d(${-W}px,0,0)}`, [110, 65, 38][l]));
    };
    if (!X.more) b.appendChild(cl(0));
    const T = [7.3, 10.1, 13.7].slice(0, Q() === 1 ? 1 : 3); // Blitze: eigene Zeiten, nie gleichzeitig
    T.forEach((d, i) => {
      const at = rnd(15, 80), f = `0%,${at}%{opacity:0}${at + .4}%{opacity:1}${at + 1.4}%{opacity:.25}${at + 2.2}%{opacity:1}${at + 4.5}%,100%{opacity:0}`;
      b.appendChild(cv(W, Hh, .6, boltPath, 'left:0;top:0;opacity:0;' + anim(f, d, 'linear infinite', i * 2.1)));
      b.appendChild(el('bx-flash', 'opacity:0;' + anim(f.replace(/opacity:1/g, 'opacity:.24').replace(/opacity:\.25/g, 'opacity:.08'), d, 'linear infinite', i * 2.1)));
    });
    if (!X.more) { b.appendChild(cl(1)); b.appendChild(cl(2)); }
    const rain = (n, len, a, w, dur, sc) => cv(W, Hh * 2, sc, g => {
      g.strokeStyle = `rgba(185,210,235,${a})`; g.lineWidth = w; g.beginPath();
      for (let i = 0; i < n; i++) { const x = rnd(0, W + 60), y = rnd(0, Hh), l = rnd(len * .6, len); for (const o of [0, Hh]) { g.moveTo(x, y + o); g.lineTo(x - l * .3, y + o + l); } } g.stroke(); },
      `left:0;top:0;` + anim(`from{transform:translate3d(0,${-Hh}px,0)}to{transform:translate3d(0,0,0)}`, dur));
    b.appendChild(rain(N(70), 18, .22, 1, 1.6, .5)); b.appendChild(rain(N(45), 30, .34, 1.4, .95, .5));
    for (let i = 0; i < N(4); i++) { // Windböen
      const w = rnd(.35, .6) * W, d = rnd(7, 11), y = rnd(.15, .85) * Hh;
      b.appendChild(cv(w, 30, 1, g => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(220,235,255,0)'); gr.addColorStop(.5, `rgba(220,235,255,${rnd(.12, .2).toFixed(2)})`); gr.addColorStop(1, 'rgba(220,235,255,0)');
        g.strokeStyle = gr; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 15); g.bezierCurveTo(w * .3, 2, w * .6, 28, w, 11); g.stroke(); },
        `left:0;top:${y}px;` + anim(`0%{transform:translate3d(${W + 20}px,0,0)}35%,100%{transform:translate3d(${-w - 20}px,0,0)}`, d, 'linear infinite', rnd(0, d))));
    }
    b.appendChild(el('bx-vig'));
  }

  /* ============ Tiefsee ============ */
  const FISH = [['#ffb347', '#e0662a'], ['#6fd6ff', '#2a7ac0'], ['#ff7ab8', '#b8336f'], ['#ffe66a', '#c9a21a'], ['#9dffb0', '#2f9a5a'], ['#c9a7ff', '#6a3fc0']];
  function fishBody(g, L, c, tail) { // Fisch nach rechts schauend, Ursprung = Körpermitte
    const gr = g.createLinearGradient(0, -L * .3, 0, L * .3); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr;
    if (tail) { g.beginPath(); g.moveTo(0, 0); g.lineTo(-L * .32, -L * .2); g.lineTo(-L * .26, 0); g.lineTo(-L * .32, L * .2); g.closePath(); g.fill(); return; }
    g.beginPath(); g.ellipse(0, 0, L * .5, L * .22, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(-L * .05, -L * .18); g.quadraticCurveTo(L * .08, -L * .36, L * .18, -L * .17); g.fill();
    g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(L * .05, -L * .07, L * .3, L * .06, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(L * .3, -L * .04, L * .055, 0, 7); g.fill(); g.fillStyle = '#04121c'; g.beginPath(); g.arc(L * .315, -L * .04, L * .03, 0, 7); g.fill();
  }
  function swimmer(b, inner, w, y, dir, speed, bob, alpha = 1) { // schwimmt quer über den Bildschirm (+ leichtes Auf und Ab)
    const dur = (W + w * 2) / speed, from = dir > 0 ? -w - 10 : W + 10, to = dir > 0 ? W + 10 : -w - 10;
    const wrap = el('bx-sw', `top:${y}px;opacity:${alpha};` + anim(`from{transform:translate3d(${from}px,0,0)}to{transform:translate3d(${to}px,0,0)}`, dur, 'linear infinite', rnd(0, dur)));
    const bb = el('bx-sw', anim(`from{transform:translate3d(0,${-bob}px,0)}to{transform:translate3d(0,${bob}px,0)}`, rnd(2.2, 3.8), 'ease-in-out infinite alternate', rnd(0, 3)));
    const fl = el('bx-sw', dir < 0 ? 'transform:scaleX(-1)' : ''); fl.style.width = w + 'px'; fl.appendChild(inner); bb.appendChild(fl); wrap.appendChild(bb); b.appendChild(wrap);
  }
  function meer(b) {
    const rays = (n, d, k) => cv(W * 1.6, Hh, .4, g => { for (let i = 0; i < n; i++) { const x = rnd(.25, 1.35) * W, w = rnd(40, 110), sk = rnd(-.25, .25) * Hh;
      const gr = g.createLinearGradient(0, 0, 0, Hh * .8); gr.addColorStop(0, 'rgba(190,240,255,.24)'); gr.addColorStop(1, 'rgba(190,240,255,0)'); g.fillStyle = gr;
      g.beginPath(); g.moveTo(x - w * .3, 0); g.lineTo(x + w * .3, 0); g.lineTo(x + sk + w, Hh * .8); g.lineTo(x + sk - w, Hh * .8); g.closePath(); g.fill(); } },
      `left:${-W * .3}px;top:${X.more ? -Hh * .06 : 0}px;transform-origin:50% 0;` + anim(`from{transform:rotate(${-k}deg);opacity:.45}to{transform:rotate(${k}deg);opacity:1}`, d, 'ease-in-out infinite alternate', rnd(0, d)));
    b.appendChild(rays(3, 9, 2.5)); if (Q() > 1) b.appendChild(rays(3, 12.5, -3));
    b.appendChild(cv(W, Hh * 2, .5, g => { g.fillStyle = 'rgba(200,230,240,.4)'; for (let i = 0; i < N(70); i++) { const x = rnd(0, W), y = rnd(0, Hh), r = rnd(.6, 1.6); g.fillRect(x, y, r, r); g.fillRect(x, y + Hh, r, r); } },
      'left:0;top:0;' + anim(`from{transform:translate3d(0,${-Hh}px,0)}to{transform:translate3d(0,0,0)}`, 70)));
    const sp = SP();
    for (let i = 0; i < N(8); i++) { // einzelne Fische mit wedelndem Schwanz
      const L = rnd(28, 48), c = pick(FISH), f = el('bx-fish', `width:${L * 1.3}px;height:${L * .7}px`);
      f.appendChild(cv(L * .4, L * .5, sp, g => { g.translate(L * .4, L * .25); fishBody(g, L, c, true); },
        `left:0;top:${L * .1}px;transform-origin:100% 50%;` + anim('from{transform:rotate(-22deg)}to{transform:rotate(22deg)}', rnd(.28, .45), 'ease-in-out infinite alternate', rnd(0, 1))));
      f.appendChild(cv(L, L * .7, sp, g => { g.translate(L * .5, L * .4); fishBody(g, L, c); }, `left:${L * .3}px;top:0`));
      swimmer(b, f, L * 1.3, rnd(.16, .8) * Hh, Math.random() < .5 ? 1 : -1, rnd(22, 50), rnd(4, 9));
    }
    for (let k = 0; k < (Q() === 1 ? 1 : 2); k++) { // Schwärme (ein Bild, bewegt sich als Ganzes)
      const c = pick(FISH), w = 190, h = 70;
      swimmer(b, cv(w, h, sp, g => { for (let i = 0; i < 10; i++) { g.save(); g.translate(w - 20 - i * 16 - rnd(0, 6), h / 2 + rnd(-24, 24)); fishBody(g, rnd(12, 16), c); g.translate(-7, 0); fishBody(g, 14, c, true); g.restore(); } }, 'left:0;top:0'),
        w, rnd(.25, .7) * Hh, k ? -1 : 1, 55, 10);
    }
    if (!X.more) swimmer(b, cv(170, 80, 1, g => { g.translate(95, 40); fishBody(g, 150, ['#0a2236', '#04101c']); g.translate(-66, 0); fishBody(g, 150, ['#0a2236', '#04101c'], true); }, 'left:0;top:0'), 170, Hh * .78, -1, 12, 6, .3);
    const kelp = (ofs, d) => cv(W, Hh * .32, .6, g => { for (let i = ofs; i < 8; i += 2) { const x = (i + rnd(.1, .9)) * W / 8, h = rnd(.45, .95) * Hh * .32, sw = rnd(-14, 14);
      g.strokeStyle = Math.random() < .5 ? '#0d3b2a' : '#123f35'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, Hh * .32 + 10); g.bezierCurveTo(x + sw * .4, Hh * .32 - h * .4, x - sw * .6, Hh * .32 - h * .7, x + sw, Hh * .32 - h); g.stroke(); } },
      `left:0;bottom:0;transform-origin:50% 100%;` + anim('from{transform:skewX(-5deg)}to{transform:skewX(5deg)}', d, 'ease-in-out infinite alternate', rnd(0, d)));
    if (!X.more) { b.appendChild(kelp(0, 3.8)); b.appendChild(kelp(1, 4.9)); }
    const bub = (n, rmax, dur, sc) => { const wr = el('bx-sw', 'left:0;top:0;' + anim('from{transform:translate3d(-5px,0,0)}to{transform:translate3d(5px,0,0)}', rnd(2.5, 3.5), 'ease-in-out infinite alternate'));
      wr.appendChild(cv(W, Hh * 2, sc, g => { for (let i = 0; i < n; i++) { const x = rnd(0, W), y = rnd(0, Hh), r = rnd(1.5, rmax); for (const o of [0, Hh]) {
        g.strokeStyle = 'rgba(210,245,255,.6)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y + o, r, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(x - r * .35, y + o - r * .35, r * .3, 0, 7); g.fill(); } } },
        'left:0;top:0;' + anim(`from{transform:translate3d(0,0,0)}to{transform:translate3d(0,${-Hh}px,0)}`, dur))); b.appendChild(wr); };
    bub(N(16), 3.5, 26, .7); bub(N(10), 6, 15, .7);
    b.appendChild(el('bx-vig'));
  }

  /* ============ Trilogie ============ */
  const RUNE = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  const texUrl = name => { try { if (window.TCG && TCG.dxTex) TCG.dxTex(); } catch { /* egal */ } const v = getComputedStyle(H).getPropertyValue(name).trim(), m = /^url\("?(.*?)"?\)$/.exec(v); return m ? m[1] : ''; };
  function gear(g, r, n) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a0 = i * Math.PI / n, rr = i % 2 ? r * .82 : r, a1 = a0 + Math.PI / n * .55; g.lineTo(Math.cos(a0) * rr, Math.sin(a0) * rr); g.lineTo(Math.cos(a1) * rr, Math.sin(a1) * rr); } g.closePath();
    g.moveTo(r * .32, 0); g.arc(0, 0, r * .32, 0, 7, true); g.fillStyle = 'rgba(255,210,120,.16)'; g.fill('evenodd'); g.strokeStyle = '#ffd98a'; g.lineWidth = 1.5; g.stroke(); }
  const spin = (d, dir = 1) => anim(`from{transform:rotate(0)}to{transform:rotate(${360 * dir}deg)}`, d);
  function trio(b) {
    const w3 = W / 3, sp = SP(), P = [0, 1, 2].map(i => { const p = el(`bx-p bx-p${i}`, `left:${i * w3}px;width:${w3 + 1}px`); b.appendChild(p); return p; });
    // links: Zeit
    const p0 = P[0], cx = w3 / 2, cy = Hh * .42, dial = texUrl('--dxDial'), ds = w3 * (X.more ? .96 : 1.3);
    if (dial) for (let k = 0; k < (Q() === 1 ? 2 : 3); k++) p0.appendChild(el('bx-dial', `left:${cx - ds / 2}px;top:${cy - ds / 2}px;width:${ds}px;height:${ds}px;background-image:url("${dial}");`
      + anim(`0%{transform:scale(.2) rotate(0);opacity:0}15%{opacity:.85}100%{transform:scale(${X.more ? 1 : 2.8}) rotate(${k % 2 ? 50 : -40}deg);opacity:0}`, 7.2, 'linear infinite', k * 2.4)));
    (X.more ? [[-.12, .74, .32, 14, 7], [.2, .86, .22, 10, -4.8], [0, .09, .34, 18, -10.5]] : [[-.45, .86, .38, 14, 7], [.25, .95, .26, 10, -4.8], [.5, .1, .42, 18, -10.5]]).forEach(([gx, gy, r, n, d]) => { const R = w3 * r;
      p0.appendChild(cv(R * 2 + 4, R * 2 + 4, 1, g => { g.translate(R + 2, R + 2); gear(g, R, n); }, `left:${cx + gx * w3 - R - 2}px;top:${gy * Hh - R - 2}px;` + spin(Math.abs(d), Math.sign(d)))); });
    const cr = w3 * .2, ck = el('bx-sw', `left:${cx - cr}px;top:${Hh * .22 - cr}px;width:${cr * 2}px;height:${cr * 2}px`);
    ck.appendChild(cv(cr * 2, cr * 2, sp, g => { g.strokeStyle = 'rgba(255,233,168,.85)'; g.lineWidth = 2; g.beginPath(); g.arc(cr, cr, cr - 2, 0, 7); g.stroke(); }, 'left:0;top:0'));
    [[.5, 3, '#fff', 8], [.75, 2, '#fff', 2], [.85, 1, '#ff6a6a', .5]].forEach(([l, w, c, d]) => ck.appendChild(el('bx-hand', `left:${cr - w / 2}px;top:${cr - cr * l}px;width:${w}px;height:${cr * l}px;background:${c};` + spin(d))));
    p0.appendChild(ck);
    // Mitte: Allmacht
    const p1 = P[1], R = Math.round(Hh * .62);
    p1.appendChild(cv(R * 2, R * 2, .4, g => { g.translate(R, R); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); const gr = g.createLinearGradient(0, 0, 0, -R); gr.addColorStop(0, 'rgba(255,220,140,.34)'); gr.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.lineTo(0, -R); g.fill(); } },
      `left:${w3 / 2 - R}px;top:${cy - R}px;` + spin(42)));
    const ring = (s, op, d) => cv(s, s, Math.min(1.5, 420 / s * 1.2), g => { const k = s / 420; g.scale(k, k); g.translate(210, 210); g.strokeStyle = '#ffd76a'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 190, 0, 7); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 160, 0, 7); g.stroke();
      g.fillStyle = '#ffe9a8'; g.font = '22px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const t = (RUNE + RUNE).split(''); t.forEach((ch, i) => { g.save(); g.rotate(i / t.length * Math.PI * 2); g.fillText(ch, 0, -175); g.restore(); }); },
      `left:${w3 / 2 - s / 2}px;top:${cy - s / 2}px;opacity:${op};` + spin(Math.abs(d), Math.sign(d)));
    p1.appendChild(ring(w3 * (X.more ? .96 : 1.15), .9, -18)); if (Q() > 1) p1.appendChild(ring(w3 * .74, .55, 7));
    const co = w3 * .62; p1.appendChild(el('bx-core', `left:${w3 / 2 - co / 2}px;top:${cy - co / 2}px;width:${co}px;height:${co}px;` + anim('from{transform:scale(.88);opacity:.85}to{transform:scale(1.1);opacity:1}', .8, 'ease-in-out infinite alternate')));
    // rechts: Realitätsriss
    const p2 = P[2], st = [0, 1, 2, 3].map(i => texUrl(`--dxSt${i}`)).filter(Boolean);
    for (let i = 0; i < N(7); i++) {
      const r = X.more ? Math.min(w3 * .32, rnd(26, 60)) : rnd(36, 80), n = Math.floor(rnd(3, 6)), x = X.more ? rnd(r * 1.1, w3 - r * 1.1) : rnd(0, w3), y = rnd(.05, .95) * Hh, c = cv(r * 2, r * 2, Q() === 3 ? 1.5 : 1, () => {}, `left:${x - r}px;top:${y - r}px;`
        + anim(`from{transform:translate3d(0,${rnd(-50, -15)}px,0) rotate(${rnd(-40, 0)}deg)}to{transform:translate3d(0,${rnd(15, 50)}px,0) rotate(${rnd(0, 40)}deg)}`, rnd(5, 10), 'ease-in-out infinite alternate', rnd(0, 6)));
      const g = c.getContext('2d'), poly = () => { g.beginPath(); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, rr = r * (.7 + (k % 2) * .3); g.lineTo(r + Math.cos(a) * rr, r + Math.sin(a) * rr); } g.closePath(); };
      const paint = im => { g.save(); poly(); g.clip(); if (im) g.drawImage(im, 0, 0, r * 2, r * 2); else { g.fillStyle = '#4b3a96'; g.fill(); } g.restore(); poly(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.2; g.stroke(); };
      if (st.length) { const im = new Image(); im.onload = () => paint(im); im.src = st[i % st.length]; } else paint(null);
      p2.appendChild(c);
    }
    if (!X.more) p2.appendChild(cv(w3, Hh, 1, g => { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.4; for (let k = 0; k < 4; k++) { let x = rnd(0, w3), y = rnd(0, Hh * .7); g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 6; i++) { x += rnd(-40, 40); y += rnd(20, 70); g.lineTo(x, y); } g.stroke(); } },
      'left:0;top:0;' + anim('0%,100%{opacity:.9}45%{opacity:.9}46%{opacity:.3}52%{opacity:.9}70%{opacity:.5}71%{opacity:1}', 1.4, 'steps(1) infinite')));
    if (!X.more) for (let k = 0; k < 2; k++) p2.appendChild(el('bx-glitch', `top:${rnd(.1, .9) * Hh}px;height:${rnd(6, 16)}px;background:${k ? 'rgba(0,240,255,.4)' : 'rgba(255,0,180,.4)'};`
      + anim('0%,88%,100%{opacity:0}89%,93%{opacity:1}', rnd(1.6, 2.6), 'steps(1) infinite', rnd(0, 2))));
    if (!X.more) for (const x of [w3, w3 * 2]) b.appendChild(el('bx-seam', `left:${x - 10}px;` + anim('from{opacity:.45}to{opacity:1}', 1.2, 'ease-in-out infinite alternate', rnd(0, 1))));
    if (X.more) for (const x of [w3, w3 * 2]) b.appendChild(el('', `position:absolute;top:0;bottom:0;left:${x - 30}px;width:60px;background:linear-gradient(90deg,rgba(10,4,32,0),#0a0420 50%,rgba(10,4,32,0))`)); // weiche Übergänge statt Schnittkanten
    b.appendChild(el('bx-vig t'));
  }
  const SCENES = { wind, meer, trio };
  /* 23.12.2026: Werkzeugkasten für js/next/lkbg.js (Hintergrund je Kartentyp, nur Admin) */
  /* 27.12.2026: Szene in einen eigenen Kasten zeichnen (fremdes Profil), unabhängig vom eigenen Spielhintergrund. Rückgabe: Aufräumen */
  function into(host, k) {
    if (!SCENES[k]) return null; const s0 = [W, Hh, kf], b = el(`bgx bgx-in bgx-${k}`), st = document.createElement('style'); W = host.clientWidth; Hh = host.clientHeight; kf = '';
    try { host.appendChild(b); SCENES[k](b); st.textContent = kf; b.appendChild(st); } catch (e) { console.warn('Hintergrund', e.message); b.remove(); [W, Hh, kf] = s0; return null; } [W, Hh, kf] = s0; return () => b.remove();
  }
  const X = window.BGFX = { into, cv, el, anim, N, Q, rnd, pick, spin, S: SCENES, W: () => W, H: () => Hh, more: false, check: () => { stop(); check(); } };
  check();
})();
