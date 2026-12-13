/* Partikel auf einer Vollbild-Leinwand: Funken, Sterne, Goldstaub, Regenbogen-Konfetti */
(function () {
  let cv, g, W = 0, H = 0, dpr = 1, parts = [], raf = 0;
  function init() {
    cv = document.createElement('canvas'); cv.className = 'fxc'; cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv); g = cv.getContext('2d'); size(); addEventListener('resize', size);
  }
  function size() { dpr = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; }
  const rnd = (a, b) => a + Math.random() * (b - a);
  function star(x, y, r, rot) {
    g.save(); g.translate(x, y); g.rotate(rot); g.beginPath();
    for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .28 : r; const a = i * Math.PI / 4; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    g.closePath(); g.fill(); g.restore();
  }
  function loop() {
    raf = 0; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    parts = parts.filter(p => p.life > 0);
    for (const p of parts) {
      p.life -= 1 / 60; p.vx *= p.drag; p.vy = p.vy * p.drag + p.grav; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      const k = Math.max(0, p.life / p.max), a = Math.min(1, k * 1.6) * (p.twk ? .55 + .45 * Math.sin(p.life * 22 + p.seed) : 1);
      g.globalAlpha = a; g.fillStyle = p.c;
      if (p.shape === 'star') star(p.x, p.y, p.s * (.6 + k * .6), p.rot);
      else if (p.shape === 'streak') { g.strokeStyle = p.c; g.lineWidth = p.s; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 3, p.y - p.vy * 3); g.stroke(); }
      else { g.beginPath(); g.arc(p.x, p.y, p.s * (.5 + k * .5), 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
    if (parts.length) raf = requestAnimationFrame(loop);
  }
  const RAINBOW = ['#ff5fa8', '#ffd25f', '#6dffb0', '#5fd2ff', '#9b7bff', '#ff7ae6'];
  const PAL = { gold: ['#fff3c0', '#ffd66b', '#ffb83d', '#fff'], rainbow: RAINBOW, white: ['#fff', '#e8f1ff', '#ffe9fb'], blue: ['#bfe6ff', '#6fc3ff', '#fff'], silver: ['#ffffff', '#d6dcff', '#b9c4ff'] };
  function add(o) { if (!cv) init(); if (parts.length > 260) return; parts.push(o); if (!raf) raf = requestAnimationFrame(loop); }
  window.FX = {
    busy: () => parts.length > 0,
    burst(x, y, { n = 60, pal = 'white', speed = 9, grav = .12, size = [1.5, 4], life = [.6, 1.4], shape = 'mix', drag = .965 } = {}) {
      const cols = PAL[pal] || PAL.white;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = rnd(speed * .25, speed), l = rnd(life[0], life[1]);
        add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * .15, grav, drag, s: rnd(size[0], size[1]), c: cols[i % cols.length],
          life: l, max: l, rot: rnd(0, 6), vr: rnd(-.2, .2), seed: rnd(0, 9), twk: Math.random() > .5,
          shape: shape === 'mix' ? (Math.random() > .55 ? 'star' : Math.random() > .5 ? 'streak' : 'dot') : shape });
      }
    },
    sparks(x, y, n = 6) {
      for (let i = 0; i < n; i++) { const a = rnd(-2.6, -.5), v = rnd(2, 7), l = rnd(.25, .6);
        add({ x, y, vx: Math.cos(a) * v * (Math.random() > .5 ? 1 : -1), vy: Math.sin(a) * v, grav: .25, drag: .95, s: rnd(1, 2.2), c: ['#fff', '#ffe7a8', '#bfe9ff'][i % 3], life: l, max: l, rot: 0, vr: 0, seed: 0, shape: 'streak' }); }
    },
    rain(pal = 'gold', n = 90) {
      const cols = PAL[pal];
      for (let i = 0; i < n; i++) { const l = rnd(1.6, 3.2);
        add({ x: rnd(0, W), y: rnd(-H * .5, -10), vx: rnd(-.6, .6), vy: rnd(2, 5), grav: .02, drag: .995, s: rnd(2, 5), c: cols[i % cols.length], life: l, max: l, rot: rnd(0, 6), vr: rnd(-.1, .1), seed: rnd(0, 9), twk: true, shape: Math.random() > .4 ? 'star' : 'dot' }); }
    },
    clear() { parts = []; }
  };
})();
