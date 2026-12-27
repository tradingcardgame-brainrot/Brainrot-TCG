/* 26.12.2026: Super-Freispiele (4 oder 5 Scatter mit legendärem/mythischem Look oder „Bronze-Träne“). Der Server hat alles schon gewürfelt (slot.js superGame), hier wird nur abgespielt.
   Ablauf: zwei große Walzen (Symbol, Multiplikator) → Felder drehen einzeln auf Fragezeichen → volles Feld verdoppelt → Enddrehs. Scatter-Variante: heller, langsamer, mit Leben.
   Tippen = schneller. Wird erst geladen, wenn es gebraucht wird. Aussehen: css/super.css */
(function () {
  const B = window.BETA, D = window.CHIPD, V = D.sup, DPR = Math.min(window.devicePixelRatio || 1, 2.5), H = document.documentElement, nf = (v, d = 1) => v.toLocaleString('de-DE', { maximumFractionDigits: d });
  /* Farben je Look: [Farbe 1, Farbe 2, Schrift] */
  const PAL = { monster: ['#5dff3a', '#c03aff', "'Luckiest Guy',sans-serif"], metall: ['#ff1fa8', '#1fb8ff', "'SK Metall',serif"], blut: ['#d0101e', '#5a0410', "'SK Blut',cursive"], dom: ['#f0a018', '#3a5cf0', "'SK Dom',serif"], seance: ['#e08a2a', '#6a2a8a', "'SK Seance',serif"], gras: ['#7ae03a', '#a03af0', "'SK Gras',cursive"], traum: ['#ff4fb0', '#f0d020', "'SK Traum',monospace"] };
  const mkc = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  /* ---------- Hintergrund: Strudel (ein Shader, Farben je Look) ---------- */
  const FR = `precision highp float;uniform vec2 r;uniform float t,e,k,w;uniform vec3 A,C;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h1(i),h1(i+vec2(1,0)),u.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),u.x),u.y);}
void main(){vec2 p=(gl_FragCoord.xy-.5*r)/r.y;float R=length(p),a=atan(p.y,p.x),s=log(R+.03),q=a+s*1.5-t*.18;vec2 d=vec2(cos(q),sin(q));
 float n=ns(d*2.1+vec2(s*2.2+t*.5,1.)),m=ns(d*5.+vec2(s*5.+t*.9,3.)),f=pow(n,2.1)*1.5+pow(m,4.)*1.4,o=smoothstep(.04,.85,R);
 vec3 c=mix(A,C,clamp(.5+.65*sin(a*2.+s*2.6-t*.35)+(m-.5)*.8,0.,1.))*f*o*(.85+e*.6);
 float y=pow(.5+.5*sin(a*13.+n*6.+t*.5),9.)*smoothstep(.12,.8,R);c+=y*mix(C,A,n)*(.22+e*.5);
 vec3 g=vec3(1.,.86,.52);c=mix(c,(g*f*1.15+g*y*.9+vec3(.16,.09,.02))*o,w);
 c+=exp(-abs(R-k*1.25)*20.)*(1.-k)*step(.001,k)*mix(vec3(1.),A,.35)*1.2;gl_FragColor=vec4(c,1.);}`;
  function sky(host, a, c) {
    const cv = mkc(2), st = { e: 0, w: 0, k: 0, te: 0, tw: 0 }; cv.className = 'su-bg'; host.prepend(cv); const g = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!g) { cv.remove(); return st; }
    const q = Math.min(1, Math.sqrt(230000 / (innerWidth * innerHeight))); cv.width = Math.round(innerWidth * q); cv.height = Math.round(innerHeight * q); let U;
    try { const p = g.createProgram(); for (const [ty, src] of [[g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [g.FRAGMENT_SHADER, FR]]) { const o = g.createShader(ty); g.shaderSource(o, src); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); g.attachShader(p, o); } g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); U = n => g.getUniformLocation(p, n); } catch (x) { console.warn('Super', x.message); cv.remove(); return st; }
    g.viewport(0, 0, cv.width, cv.height); g.uniform2f(U('r'), cv.width, cv.height); g.uniform3f(U('A'), ...rgb(a)); g.uniform3f(U('C'), ...rgb(c)); const ut = U('t'), ue = U('e'), uk = U('k'), uw = U('w'); let last = 0, T = 10;
    const f = now => { if (!cv.isConnected) { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); return; } requestAnimationFrame(f); if (last && now - last < 31) return; const dt = last ? Math.min(.1, (now - last) / 1000) : .03; last = now; st.e += (st.te - st.e) * Math.min(1, dt * 3); st.w += (st.tw - st.w) * Math.min(1, dt * 2.2); if (st.k) { st.k += dt * 1.1; if (st.k >= 1) st.k = 0; } T += dt * (1 + st.e * 1.6); g.uniform1f(ut, T); g.uniform1f(ue, st.e); g.uniform1f(uk, st.k); g.uniform1f(uw, st.w); g.drawArrays(g.TRIANGLES, 0, 3); };
    requestAnimationFrame(f); st.pulse = () => { st.k = .01; }; return st;
  }

  async function play(o, api) {
    const NF = "'Lilita One','Luckiest Guy',sans-serif", S = window.SLSKIN, met = o.tier === 'm', lk = met ? (S.cur === 'monster' ? 'monster' : 'metall') : S.cur, P = PAL[lk] || PAL.metall, hot = o.sym === 'S', X = hot ? 'Z' : o.sym, bet = api.bet, fmt = api.fmtN, val = V.v[X] * V[o.tier].x;
    if (document.fonts) await Promise.race([Promise.all([document.fonts.load(`40px ${P[2]}`, '0123456789×?SUPER'), document.fonts.load('700 20px Cabin'), document.fonts.load("40px 'Lilita One'", '0123×?')]), new Promise(r => setTimeout(r, 700))]).catch(() => {});
    document.body.insertAdjacentHTML('beforeend', `<div id="sup" class="su ${met ? 'm' : 'g'}" style="--a:${P[0]};--b:${P[1]};--sf:${P[2]}" role="dialog" aria-modal="true" aria-label="Super-Freispiele"><div class="su-top"></div><div class="su-mid"></div><div class="su-bot"><b class="su-win"></b><small>Tippen = schneller</small></div><i class="su-fl"></i></div>`);
    const el = document.getElementById('sup'), $ = s => el.querySelector(s), top = $('.su-top'), mid = $('.su-mid'), W = $('.su-win'), bg = sky(el, P[0], P[1]); bg.pulse ||= () => {};
    let sp = 1, pend = null, dead = false; const zz = (ms, hard) => new Promise((r, no) => { if (dead) { no(new Error(api.gone)); return; } const f = () => { pend = null; dead ? no(new Error(api.gone)) : r(); }, t = setTimeout(f, ms / sp); if (!hard) pend = () => { clearTimeout(t); f(); }; });
    el.addEventListener('pointerdown', () => { sp = 5; el.classList.add('fast'); if (pend) pend(); });
    const flash = (n = 1) => $('.su-fl').animate([{ opacity: .9 * n }, { opacity: 0 }], { duration: 520, easing: 'ease-out' }), shake = (n = 1) => { mid.animate([{ transform: 'none' }, { transform: `translate(${-6 * n}px,${4 * n}px) rotate(-.7deg)` }, { transform: `translate(${7 * n}px,${-4 * n}px) rotate(.7deg)` }, { transform: `translate(${-3 * n}px,${2 * n}px)` }, { transform: 'none' }], { duration: 380 }); if (navigator.vibrate) navigator.vibrate(Math.round(25 * n)); };
    const at = (x, n = 50, pal = 'rainbow', speed = 11) => { const r = x.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, { n, pal, speed }); };
    /* Bilder: Symbole im passenden Look, einmal gezeichnet */
    const IM = {}, CS = Math.round(92 * DPR), draw = (k, s) => { const c = mkc(s), g = c.getContext('2d'); if (k === '?' || k === 'Z') special(g, k, s); else S.as(lk, g, k, s, api.img(k)); return c; }, url = k => (IM[k] ||= `url(${draw(k, CS).toDataURL('image/webp', .9)})`);
    function special(g, k, s) {
      const im = api.img('W'), c = s / 2;
      if (k === 'Z') { // Super-Wild: weißglühend
        const q = g.createRadialGradient(c, c, 0, c, c, c); q.addColorStop(0, 'rgba(255,240,190,.95)'); q.addColorStop(.6, 'rgba(255,170,40,.5)'); q.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); if (im) { g.save(); S.mblob(g, c, s * .32, 1, .6); g.clip(); S.H.cover(g, im, s * .16, s * .16, s * .68, s * .68); g.restore(); }
        g.drawImage(S.metal(s, m => { for (let i = 0; i < 16; i++) { m.save(); m.translate(c, c); m.rotate(i / 16 * Math.PI * 2); m.beginPath(); m.moveTo(-s * .05, -s * .33); m.quadraticCurveTo(-s * .012, -s * .4, 0, -s * (i % 2 ? .5 : .455)); m.quadraticCurveTo(s * .012, -s * .4, s * .05, -s * .33); m.fill(); m.restore(); } S.mblob(m, c, s * .38, 1); m.fill(); m.save(); m.globalCompositeOperation = 'destination-out'; S.mblob(m, c, s * .31, 1, .6); m.fill(); m.restore(); }, { tint: [1, .8, .34], ir: .22, big: .03, k: 1.2 }), 0, 0); return; }
      if (met) { g.drawImage(S.metal(s, m => { S.mblob(m, c, s * .43, 2); m.fill(); }, { tint: hot ? [.42, .19, .03] : [.15, .1, .3], ir: hot ? .06 : .16, big: .07, k: 1.5, ph: 2 }), 0, 0); const q = Math.round(s * 1.3); g.drawImage(digits('?', q), (s - q) / 2, (s - q) / 2); return; }
      const q = g.createRadialGradient(c, s * .35, 0, c, c, s * .62); q.addColorStop(0, P[0]); q.addColorStop(1, '#0a0610'); S.H.rr(g, s * .06, s * .06, s * .88, s * .88, s * .16); g.fillStyle = q; g.fill(); g.lineWidth = s * .035; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); S.H.tx(g, '?', c, s * .53, s * .62, '#fff', P[2], 'rgba(0,0,0,.65)', s * .06);
    }
    /* Zahlen (27.12.2026 neu): gestochen scharfer Schriftzug mit Tiefe – Leuchten, dunkle Kontur, Seitenwand, Verlauf mit Glanzkante. Dieselbe Zeichnung beim Drehen, im Kopf und beim Verdoppeln */
    const sh = (h, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join(''), hi = (h, k) => '#' + [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16); return Math.round(v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('');
    const NS = hot ? { g: [[0, '#fffdf0'], [.42, '#fff0b0'], [.5, '#ffd45a'], [.54, '#ffb21e'], [.8, '#f07a00'], [1, '#ffcf6a']], d: '#8a3600', o: '#1a0800', w: '#ffaa20' } : met ? { g: [[0, '#ffffff'], [.4, '#e2f3ff'], [.5, '#8fd0ff'], [.535, '#5a2a9a'], [.6, '#d02a9c'], [.84, '#ff6ac6'], [1, '#ffd9f2']], d: '#5e0a5e', o: '#0d0216', w: '#ff3cb4' } : { g: [[0, '#ffffff'], [.44, hi(P[0], .82)], [.52, hi(P[0], .4)], [.8, P[0]], [1, hi(P[0], .35)]], d: sh(P[0], .42), o: '#0a0408', w: P[0] };
    const digits = (t, s) => {
      const c = mkc(s), g = c.getContext('2d'); let z = s * .62; const F = () => { g.font = `${z}px ${NF}`; }; F(); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const w = g.measureText(t).width; if (w > s * .72) { z *= s * .72 / w; F(); }
      const M = g.measureText(t), x = s / 2, y = s / 2 + (M.actualBoundingBoxAscent - M.actualBoundingBoxDescent) / 2 - z * .04, dp = Math.max(2, Math.round(z * .085));
      g.save(); g.shadowColor = NS.w; g.shadowBlur = z * .2; g.strokeStyle = NS.o; g.lineWidth = z * .18; g.strokeText(t, x, y + dp * .6); g.restore(); g.strokeStyle = NS.o; g.lineWidth = z * .16; g.strokeText(t, x, y); g.strokeText(t, x, y + dp);
      g.fillStyle = g.strokeStyle = NS.d; g.lineWidth = z * .035; for (let i = dp; i > 0; i--) { g.strokeText(t, x, y + i); g.fillText(t, x, y + i); }
      const q = g.createLinearGradient(0, y - M.actualBoundingBoxAscent, 0, y + M.actualBoundingBoxDescent); NS.g.forEach(a => q.addColorStop(...a)); g.strokeStyle = '#fff'; g.lineWidth = z * .045; g.strokeText(t, x, y); g.fillStyle = q; g.fillText(t, x, y); return c;
    };
    /* Lichtstreifen über eine Zahl, danach steht sie still (kein Dauer-Zeichnen) */
    const shine = (c, im, x, y, w, ms = 620) => { const g = c.getContext('2d'), t0 = performance.now(), y0 = Math.max(0, y), hh = Math.min(c.height, w), L = mkc(w), l = L.getContext('2d'); const f = t => { if (dead || !c.isConnected || c._run !== im) return; const k = Math.min(1, (t - t0) / ms); l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, w, w); l.drawImage(im, 0, 0, w, w); if (k < 1) { l.globalCompositeOperation = 'source-atop'; const p = (k * 1.8 - .4) * w, q = l.createLinearGradient(p - w * .22, 0, p + w * .22, w * .18); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, 'rgba(255,255,255,.92)'); q.addColorStop(1, 'rgba(255,255,255,0)'); l.fillStyle = q; l.fillRect(0, 0, w, w); } g.clearRect(x, y0, w, hh); g.drawImage(L, x, y); k < 1 && requestAnimationFrame(f); }; c._run = im; requestAnimationFrame(f); };
    const title = async (t, s, ms, pal = 'rainbow') => { const x = document.createElement('div'); x.className = 'su-ti'; x.innerHTML = `<b>${t}</b><span>${s}</span>`; el.appendChild(x); { const b = x.firstChild, q = b.scrollWidth / (innerWidth * .9); if (q > 1) b.style.fontSize = parseFloat(getComputedStyle(b).fontSize) / q + 'px'; } SFX.play('god'); SFX.play('impact'); flash(.8); bg.pulse(); FX.burst(innerWidth / 2, innerHeight * .44, { n: 170, pal, speed: 17 }); await zz(ms); x.classList.add('out'); await zz(260); x.remove(); };

    /* ---------- zwei große Walzen ---------- */
    async function bigReels() {
      const w = Math.round(Math.min((innerWidth - 62) / 2, 186, (innerHeight - 300) / 2)), s = Math.round(w * Math.min(DPR, 2)), h = Math.round(s * 1.62), N = 26, pool = V[o.tier].s.map(k => k);
      mid.innerHTML = `<div class="su-re">${[0, 1].map(i => `<div class="su-w" style="width:${w}px;height:${Math.round(w * 1.62)}px"><canvas width="${s}" height="${h}"></canvas><i></i></div>`).join('<u>×</u>')}</div><p class="su-hint">Symbol und Multiplikator</p>`;
      const cv = mid.querySelectorAll('canvas'), big = {}, sprite = k => (big[k] ||= draw(k, s)), quick = {}, num = n => (quick[n] ||= digits(String(n), s));
      pool.forEach(sprite); await zz(30, true); const seqS = [], seqN = []; for (let i = -2; i <= N + 6; i++) { let k; do k = pool[Math.floor(Math.random() * pool.length)]; while (k === seqS[i + 1]); seqS[i + 2] = k; } const TP = V[o.tier].top, near = () => 1 + Math.floor(Math.random() * TP); for (let i = 0; i < 60; i++) seqN[i] = near();
      const runs = (c, get, n, ms) => new Promise(done => { const g = c.getContext('2d'); let t0 = 0, k0 = 0, lt = 0, li = -1; const f = now => { if (dead) return done(); if (!lt) lt = now; t0 += (now - lt) * sp; lt = now; const k = Math.min(1, t0 / ms), e = 1 - Math.pow(1 - k, 3.4), back = k > .9 ? Math.sin((k - .9) / .1 * Math.PI) * .07 : 0, pos = n * e + back; g.clearRect(0, 0, s, h); const i0 = Math.floor(pos), v = Math.abs(pos - (runs.p.get(c) ?? pos)); runs.p.set(c, pos); for (let i = i0 - 1; i <= i0 + 2; i++) { const im = get(i), y = (h - s) / 2 + (pos - i) * s * 1.02; if (!im) continue; if (v > .11) { g.globalAlpha = .34; for (const q of [-.09, -.03, .03, .09]) g.drawImage(im, 0, y + q * s); g.globalAlpha = 1; } else g.drawImage(im, 0, y); } /* schnell = weich verwischt */ if (i0 !== li) { li = i0; if (k > .25) SFX.play('tick', k < .7 ? .2 : .6); } k < 1 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });
      runs.p = new Map(); const nS = N, nN = 44; seqS[nS + 2] = o.sym; if (seqS[nS + 3] === o.sym) seqS[nS + 3] = pool.find(k => k !== o.sym); seqN[nN] = o.m; const nI = i => (i < 0 ? null : num(seqN[i]));
      SFX.play('riser'); bg.te = .7; const a = runs(cv[0], i => sprite(seqS[i + 2] || pool[0]), nS, 3000), b = hot ? null : runs(cv[1], nI, nN, 4900); if (hot) cv[1].getContext('2d').drawImage(digits('?', s), 0, (h - s) / 2);
      await a; const w0 = cv[0].parentNode; w0.classList.add('hit'); SFX.play('impact'); shake(1); at(w0, 90, 'gold', 13);
      if (hot) { await zz(500); el.classList.add('hot'); bg.tw = 1; bg.te = 1; for (let i = 0; i < 3; i++) { SFX.play('impact'); flash(.5 + i * .2); shake(1 + i * .6); bg.pulse(); await zz(420 - i * 60); } FX.rain && FX.rain('gold', 160); await title('SUPER-WILDS', 'Jeder Scatter ist ein Leben', 2100, 'gold'); await runs(cv[1], nI, nN, 6200); } else await b;
      const w1 = cv[1].parentNode; w1.classList.add('hit'); shine(cv[1], num(o.m), 0, (h - s) / 2, s); SFX.play('god'); shake(1.4); flash(.6); bg.pulse(); at(w1, 130, hot ? 'gold' : 'rainbow', 15); await zz(hot ? 1300 : 900); mid.classList.add('out'); await zz(260); mid.classList.remove('out'); bg.te = .25;
    }
    /* ---------- Kopf: Symbol × Multiplikator, Wert je Feld ---------- */
    let mult = o.m; const HS = Math.round(150 * DPR); let cur = null;
    const val2 = () => { top.querySelector('.su-v').innerHTML = `Jedes Feld zahlt <b>${nf(val * mult, val * mult < 10 ? 1 : 0)}× Einsatz</b>`; };
    const head = () => { top.innerHTML = `<div class="su-h"><i class="su-sy" style="background-image:${url(X)}"></i><em>×</em><canvas class="su-mu" width="${HS}" height="${Math.round(HS * .62)}"></canvas></div><p class="su-v"></p>`; const m = top.querySelector('.su-mu'); cur = digits(nf(mult), HS); val2(); shine(m, cur, 0, (m.height - HS) / 2, HS); };
    /* Verdoppeln: alte Zahl rollt nach oben weg, die neue schlägt von unten ein und glänzt auf */
    const setM = () => { const m = top.querySelector('.su-mu'), g = m.getContext('2d'), a = cur, b = digits(nf(mult), HS), y = (m.height - HS) / 2, t0 = performance.now(), D = 430 / Math.min(sp, 2.5); cur = b; m._run = null; val2();
      const f = t => { if (dead || cur !== b) return; const k = Math.min(1, (t - t0) / D), e = 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2); g.clearRect(0, 0, m.width, m.height); if (k < .7) { g.globalAlpha = 1 - k / .7; g.drawImage(a, 0, y - e * m.height * .9); g.globalAlpha = 1; } g.drawImage(b, 0, y + (1 - e) * m.height * .95); k < 1 ? requestAnimationFrame(f) : shine(m, b, 0, y, HS); }; requestAnimationFrame(f);
      m.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.42)', offset: .45 }, { transform: 'scale(.94)', offset: .75 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' }); const x = document.createElement('u'); x.className = 'su-x2'; x.textContent = '×2'; mid.appendChild(x); const r = m.getBoundingClientRect(), q = x.getBoundingClientRect(); x.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.150)', opacity: 1, offset: .3 }, { transform: 'scale(1)', opacity: 1, offset: .6 }, { transform: `translate(${r.left + r.width / 2 - q.left - q.width / 2}px,${r.top + r.height / 2 - q.top - q.height / 2}px) scale(.25)`, opacity: .2 }], { duration: 760, easing: 'cubic-bezier(.3,1,.5,1)', fill: 'forwards' }).finished.then(() => x.remove(), () => x.remove()); };
    /* ---------- Felder ---------- */
    let cells = []; const cw = Math.floor(Math.min((innerWidth - 58) / 5, (innerHeight - 330) / 3, 96)), blank = '<i class="su-e"></i>', tile = (k, c = '', m = '') => `<i class="su-t ${c}" style="background-image:${url(k)}">${m ? `<b${m > 99999 ? ' class="l xl"' : m > 999 ? ' class="l"' : ''}>×${nf(m)}</b>` : ''}</i>`;
    const board = () => { mid.innerHTML = `<div class="su-gr" style="--cw:${cw}px">${[0, 1, 2].map(r => [0, 1, 2, 3, 4].map(c => `<div class="su-c" data-i="${c * 3 + r}">${blank}</div>`).join('')).join('')}</div><p class="su-hint"></p>`; cells = []; mid.querySelectorAll('.su-c').forEach(x => { cells[+x.dataset.i] = x; }); };
    const hint = t => { const h = mid.querySelector('.su-hint'); if (h) h.innerHTML = t; };
    const spin = (i, list, ms) => { const c = cells[i]; c.className = 'su-c sp'; c.innerHTML = `<div class="su-st">${[...list, ...list].join('')}</div>`; c._a = c.firstChild.animate([{ transform: 'translate3d(0,-50%,0)' }, { transform: 'none' }], { duration: ms * list.length, iterations: Infinity, iterationStart: Math.random() }); };
    const stop = (i, html, cl = '') => { const c = cells[i]; if (c._a) { c._a.cancel(); c._a = null; } c.innerHTML = html; c.className = 'su-c ' + cl; };
    const ALL = [...Array(15).keys()], pause = hot ? 1.45 : 1; let livesMax = 0;
    async function round(add, mask, n) { // eine Runde: alle leeren Felder drehen, dann der Reihe nach stehen bleiben
      const free = ALL.filter(i => !(mask >> i & 1)), few = free.length <= 3, L = [tile('?'), blank, tile('?'), blank], q = pause * Math.max(.5, 1 - n * .06); free.forEach(i => spin(i, L, 95)); SFX.play('whoosh', .7); if (few) { SFX.play('riser'); free.forEach(i => cells[i].classList.add('few')); }
      await zz((few ? 1250 : 620) * q); const hits = [];
      for (const i of free.sort((a, b) => a - b)) { const h = add >> i & 1; if (h) { stop(i, tile('?', 'in'), 'on'); hits.push(i); SFX.play('reveal2', .6); if (few || hot) at(cells[i], few ? 50 : 24, hot ? 'gold' : 'rainbow', 9); } else { stop(i, blank); SFX.play('tap', .35); } await zz((few ? 330 : 55) * q); }
      if (hits.length) shake(.45); await zz(260 * q);
    }
    async function lives(n, lost) { const x = top.querySelector('.su-lv') || (top.insertAdjacentHTML('beforeend', '<div class="su-lv"></div>'), top.querySelector('.su-lv')); x.innerHTML = `${[...Array(livesMax)].map((_, i) => `<i class="${i < n ? 'on' : ''}${lost && i === n ? ' go' : ''}"></i>`).join('')}`; }
    try {
      SFX.play('whoosh'); await title('SUPER-FREISPIELE', `${o.sc} Scatter · ${o.ends.length === 1 ? '1 Enddreh' : o.ends.length + ' Enddrehs'}`, 1500, met ? 'rainbow' : 'gold');
      await bigReels(); head(); board(); await zz(300); let left = 1;
      if (hot) { // jedes Feld 50:50 ein Scatter – die Anzahl sind die Leben
        hint('Wie viele Leben bekommst du?'); const L = [tile('S'), blank, tile('S'), blank]; ALL.forEach(i => spin(i, L, 120)); SFX.play('riser'); await zz(1900); let n = 0;
        for (const i of ALL) { const h = o.s0 >> i & 1; stop(i, h ? tile('S', 'in') : blank, h ? 'on' : ''); if (h) { n++; livesMax = n; lives(n); SFX.play('reveal3', .8); at(cells[i], 40, 'gold', 10); shake(.4); } else SFX.play('tap', .4); hint(`<b>${n}</b> Leben`); await zz(h ? 330 : 190); }
        left = livesMax; bg.pulse(); flash(.5); SFX.play('god'); await zz(1100); ALL.forEach(i => stop(i, blank)); hint(''); await zz(250);
      }
      let mask = 0, n = 0;
      for (const add of o.rounds) {
        hint(hot ? 'Leere Runden kosten ein Leben' : 'Kommt eins dazu, geht es weiter'); await round(add, mask, n);
        if (!add) { left--; if (hot) { lives(left, true); SFX.play('impact'); shake(.8); hint(left ? `Noch ${left} Leben` : 'Alle Leben weg'); await zz(520); } continue; }
        mask |= add;
        if (mask === 32767) { n++; mult *= 2; hint('<b>Volles Feld! Alles verdoppelt</b>'); bg.te = Math.min(1.6, .3 + n * .18); bg.pulse(); flash(.9); SFX.play('god'); SFX.play('impact'); shake(1.5); ALL.forEach(i => { cells[i].classList.add('full'); }); setM(); FX.burst(innerWidth / 2, innerHeight * .5, { n: 170, pal: hot ? 'gold' : 'rainbow', speed: 17 }); await zz(820 * Math.max(.6, 1 - n * .05)); ALL.forEach(i => stop(i, blank)); mask = 0; await zz(160); }
      }
      /* Fragezeichen werden zum Symbol */
      hint(''); await zz(250); for (const i of ALL) if (o.mask >> i & 1) { stop(i, tile(X, 'flip', mult), 'on keep'); SFX.play('reveal2', .7); await zz(70 * pause); } bg.pulse(); SFX.play('reveal3'); await zz(700);
      let sum = 0; const EN = (o.tier === 'm' ? ['A', 'B', 'C', 'W', 'K', 'Q', 'J', 'T'] : ['T', 'J', 'Q', 'K', 'A', 'B', 'C']);
      for (let e = 0; e < o.ends.length; e++) {
        const E = o.ends[e], rest = ALL.filter(i => !(o.mask >> i & 1)); hint(o.ends.length > 1 ? `Enddreh <b>${e + 1} / ${o.ends.length}</b>` : '<b>Enddreh</b>'); rest.forEach(i => { const p = [...EN].sort(() => Math.random() - .5).slice(0, 4); spin(i, p.map(k => tile(k)), 75); }); SFX.play('whoosh'); await zz(1000 * pause);
        for (const i of rest) { const k = E.g[i], h = k === X || k === 'W'; stop(i, tile(k, 'in', h ? mult : 0), h ? 'on keep new' : 'no'); SFX.play(h ? 'reveal3' : 'tap', h ? 1 : .5); if (h) at(cells[i], 60, hot ? 'gold' : 'rainbow', 11); await zz(190 * pause); }
        cells.forEach(c => c.classList.contains('keep') && c.classList.add('win')); hint(`<b>${E.n}</b> Felder × ${nf(val, 2)} × ${nf(mult)}`); SFX.play('god'); shake(1); bg.pulse(); FX.burst(innerWidth / 2, innerHeight * .5, { n: 150, pal: 'gold', speed: 15 });
        const from = sum; sum += E.win; const to = Math.min(sum, o.win); let t0 = performance.now(), lt = 0; await new Promise(r => { const f = t => { const k = Math.min(1, (t - t0) / (1100 / sp)), v = from + (to - from) * (1 - Math.pow(1 - k, 3)); W.textContent = '+' + fmt(Math.round(v)); if (t - lt > 80 && k < 1) { lt = t; SFX.play('tick', .3); } k < 1 && !dead ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); W.classList.add('on');
        await zz(o.ends.length > 1 && e < o.ends.length - 1 ? 700 : 1100); if (e < o.ends.length - 1) { cells.forEach(c => c.classList.remove('win')); rest.forEach(i => stop(i, blank)); await zz(150); }
      }
      if (o.max) await title('MAXIMALGEWINN', `${nf(V[o.tier].cap)}× Einsatz`, 1900, 'gold');
    } finally { dead = true; el.classList.add('out'); setTimeout(() => el.remove(), 320); }
  }
  window.SUPERFS = { play };
})();
