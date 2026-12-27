/* 26.12.2026: mythischer Slot-Look „Lebendes Metall“. Die Symbole sind echte Metall-Reliefs: aus der Form wird eine Höhe, daraus eine Oberfläche, die eine Chrom-Umgebung spiegelt
   (einmal je Symbol gerechnet, dann gemerkt). Das Gehäuse ist eine lebende Flüssigkeit (WebGL): sie umfließt die Walzen, reagiert auf Finger, Drehen, Spannung und Gewinne.
   Gestaltung in css/skins3.css, Technik in skins.js */
(function () {
  const X = window.SLSKIN; if (!X) return; const { T2, cover, LW, seed, rn } = X.H, PI = Math.PI, H = document.documentElement;

  /* ---------- Relief ---------- */
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
  function blur(a, w, h, r) { // zwei Durchgänge Kastenfilter je Richtung
    const b = new Float32Array(a.length), n = 2 * r + 1; let s = a, d = b;
    for (let p = 0; p < 2; p++) {
      for (let y = 0; y < h; y++) { let q = 0, o = y * w; for (let x = -r; x <= r; x++) q += x < 0 ? 0 : s[o + Math.min(w - 1, x)]; for (let x = 0; x < w; x++) { d[o + x] = q / n; q += (x + r + 1 < w ? s[o + x + r + 1] : 0) - (x - r >= 0 ? s[o + x - r] : 0); } } [s, d] = [d, s];
      for (let x = 0; x < w; x++) { let q = 0; for (let y = -r; y <= r; y++) q += y < 0 ? 0 : s[Math.min(h - 1, y) * w + x]; for (let y = 0; y < h; y++) { d[y * w + x] = q / n; q += (y + r + 1 < h ? s[(y + r + 1) * w + x] : 0) - (y - r >= 0 ? s[(y - r) * w + x] : 0); } } [s, d] = [d, s];
    } return s;
  }
  const CV = {}, hue = (t, k) => [.5 + .5 * Math.cos(T2 * (t + k[0])), .5 + .5 * Math.cos(T2 * (t + k[1])), .5 + .5 * Math.cos(T2 * (t + k[2]))];
  /* shape(g) zeichnet die Form weiß. tint = [r,g,b] 0–1, ir = wie stark der Regenbogen-Schimmer ist, big = Größe der Rundung */
  function metal(S, shape, { tint = [1, 1, 1], ir = .35, big = .05, ph = 0, k = 1 } = {}) {
    const m = mk(S), g = m.getContext('2d', { willReadFrequently: true }); g.fillStyle = g.strokeStyle = '#fff'; shape(g);
    const D = g.getImageData(0, 0, S, S), p = D.data, N = S * S, a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = p[i * 4 + 3] / 255;
    const h1 = blur(a, S, S, Math.max(1, Math.round(S * big * .35))), h2 = blur(a, S, S, Math.max(2, Math.round(S * big))), z = S * .04 * k;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x, o = i * 4; if (a[i] < .004) { p[o + 3] = 0; continue; }
      const f = q => h1[q] * .55 + h2[q] * 1.1, l = x ? i - 1 : i, r = x < S - 1 ? i + 1 : i, t = y ? i - S : i, b = y < S - 1 ? i + S : i;
      let nx = (f(l) - f(r)) * z * 2.6, ny = (f(t) - f(b)) * z * 2.6, n = 1 / Math.sqrt(nx * nx + ny * ny + 1); nx *= n; ny *= n; const nz = n;
      const u = .4 + ny * .5 + nx * .2 + (y / S - .5) * .34 + .025 * Math.sin(x / S * 7 + ph); // Blickrichtung in die Umgebung: 0 Himmel, .5 Horizont, 1 Boden
      const L = u < .44 ? 1.02 - Math.max(0, u) * .62 : u < .5 ? .75 - (u - .44) * 10.3 : u < .56 ? .13 + (u - .5) * 5 : Math.min(1.05, .43 + (u - .56) * 1.35);
      const rim = Math.pow(1 - nz, 1.4), sp = Math.pow(Math.max(0, -nx * .42 - ny * .72 + nz * .55), 30) * 1.3, C = hue(u * 1.1 + nx * .5 + ph * .13, [0, .33, .67]), q = ir * (.12 + rim * 1.1), w = Math.max(0, L - .8) * 1.6;
      for (let c = 0; c < 3; c++) p[o + c] = 255 * Math.min(1, Math.max(0, L * ((tint[c] + (1 - tint[c]) * w) * (1 - q) + C[c] * q * 1.35) + rim * tint[c] * .18 + sp));
      p[o + 3] = 255 * a[i];
    }
    g.putImageData(D, 0, 0); return m;
  }
  const blob = (g, c, r, ph, w = 1) => { g.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * T2, q = r * (1 + w * (.055 * Math.sin(a * 3 + ph) + .038 * Math.sin(a * 5 - ph * 2.1) + .022 * Math.sin(a * 9 + ph * 3))); g.lineTo(c + Math.cos(a) * q, c + Math.sin(a) * q); } g.closePath(); };
  const drop = (g, x, y, r, l) => { g.beginPath(); g.moveTo(x - r * 1.5, y); g.quadraticCurveTo(x - r * .4, y + l * .3, x - r * .62, y + l * .72); g.arc(x, y + l * .82, r * .8, PI * .95, PI * .05, true); g.quadraticCurveTo(x + r * .4, y + l * .3, x + r * 1.5, y); g.fill(); };
  const spike = (g, x, y, a, l, w) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-w, w * .5); g.quadraticCurveTo(-w * .18, -l * .3, 0, -l); g.quadraticCurveTo(w * .18, -l * .3, w, w * .5); g.fill(); g.restore(); };
  const glow = (g, S, c, r = .5, o = .5) => { const q = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * r); q.addColorStop(0, c.replace('1)', o + ')')); q.addColorStop(1, c.replace('1)', '0)')); g.fillStyle = q; g.fillRect(0, 0, S, S); };
  const F = "'SK Metall',serif", word = (g, t, c, y, z) => { g.font = `${z}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(t, c, y); g.lineWidth = z * .05; g.lineJoin = 'round'; g.strokeText(t, c, y); };
  const COL = { T: [[.45, .86, 1], 'rgba(40,190,255,1)', 1], J: [[.5, 1, .66], 'rgba(40,255,150,1)', 2.2], Q: [[.8, .58, 1], 'rgba(170,70,255,1)', 3.4], K: [[1, .5, .42], 'rgba(255,60,60,1)', 5], A: [[1, .68, .44], 'rgba(255,130,50,1)', 1.4], B: [[.92, .96, 1], 'rgba(170,205,255,1)', 2.8], C: [[1, .82, .3], 'rgba(255,190,30,1)', .6], W: [[1, .5, .85], 'rgba(255,40,170,1)', 4], S: [[.5, 1, .95], 'rgba(0,240,230,1)', 5.6] };
  X.add('metall', (g, k, S, im) => {
    const c = S / 2, [tint, gl, ph] = COL[k]; seed(k.charCodeAt(0) * 53);
    if (LW[k]) { // Buchstaben: frei schwebende Chrom-Schrift mit Dornen, keine Kachel
      glow(g, S, gl, .52, .34);
      const M = metal(S, q => { q.font = `${S * ({ T: .88, J: .98, Q: .92, K: .98 }[k])}px ${F}`; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; const y = S * { T: .8, J: .82, Q: .76, K: .83 }[k]; q.lineWidth = S * .045; q.lineJoin = 'round'; q.strokeText(LW[k], c, y); q.fillText(LW[k], c, y); }, { tint, ir: .42, big: .04, ph });
      g.save(); g.shadowColor = '#000'; g.shadowBlur = S * .05; g.shadowOffsetY = S * .025; g.drawImage(M, 0, 0); g.restore(); g.drawImage(M, 0, 0); return true;
    }
    const top = k === 'W' || k === 'S', R = S * .37, r = S * (top ? .315 : .3); glow(g, S, gl, .56, .5);
    if (im) { g.save(); blob(g, c, r * 1.06, ph, .7); g.clip(); cover(g, im, c - r * 1.12, c - r * 1.12, r * 2.24, r * 2.24); const v = g.createRadialGradient(c, c, r * .55, c, c, r * 1.1); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,8,.6)'); g.fillStyle = v; g.fillRect(0, 0, S, S); g.restore(); }
    const M = metal(S, q => {
      blob(q, c, R, ph); q.fill(); const n = top ? 12 : 9; for (let i = 0; i < n; i++) { const a = i / n * T2 + ph + rn(-.12, .12); if (top || i % 3) spike(q, c + Math.cos(a) * R * .93, c + Math.sin(a) * R * .93, a + PI / 2, S * rn(.09, top ? .17 : .13), S * .036); else { q.beginPath(); q.arc(c + Math.cos(a) * R * 1.16, c + Math.sin(a) * R * 1.16, S * rn(.016, .032), 0, 7); q.fill(); } }
      q.save(); q.globalCompositeOperation = 'destination-out'; blob(q, c, r, ph, .7); q.fill(); q.restore();
      if (!top) drop(q, c - R * .45, c + R * .82, S * .03, S * .13);
    }, { tint, ir: top ? .85 : k === 'C' ? .16 : .3, big: .032, ph, k: 1.15 }); g.drawImage(M, 0, 0);
    if (top) { const t = k === 'W' ? 'WILD' : 'BONUS', z = S * (k === 'W' ? .34 : .27), y = S * .93; g.save(); g.font = `${z}px ${F}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = '#05020c'; g.lineWidth = S * .07; g.shadowColor = gl; g.shadowBlur = S * .07; g.strokeText(t, c, y); g.restore(); g.drawImage(metal(S, q => word(q, t, c, y, z), { tint: [1, 1, 1], ir: .55, big: .02, ph: ph + 2, k: .8 }), 0, 0); }
    return !!im;
  }, 'SK Metall', () => '');
  X.metal = metal; X.mblob = blob;

  /* ---------- Gehäuse: die Flüssigkeit ----------
     m = Walzenfenster (Mitte, halbe Größe), g = Drehknopf (Mitte, Radius), f = Finger (Ort, Stärke), a = Drehen, Spannung, Gewinn-Stoß, Hitze */
  const FR = `precision highp float;uniform vec2 r;uniform float t,q,ti;uniform vec4 m,a;uniform vec3 g,f,b[6];
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h1(i),h1(i+vec2(1,0)),u.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),u.x),u.y);}
float sm(float x,float y,float k){float h=max(k-abs(x-y),0.)/k;return min(x,y)-h*h*k*.25;}
float D(vec2 p){vec2 z=abs(p-m.xy)-m.zw+13.;float bx=length(max(z,0.))+min(max(z.x,z.y),0.)-13.,ed=(abs(p.x-m.x)-m.z>abs(p.y-m.y)-m.w)?p.y:p.x;
 float wv=sin(ed*.045+t*1.3)*1.6+sin(ed*.021-t*.8)*1.8,sp=pow(abs(sin(ed*.105+sin(t*3.)*.4*a.y)),5.)*step(0.,bx)*(a.y*17.+a.z*11.+a.x*2.5)*(.65+.35*sin(ed*.4+t*9.));
 float d=abs(bx-1.)-(5.2+wv*.6+a.z*2.);d-=sp*smoothstep(26.,0.,bx);
 for(int i=0;i<6;i++)d=sm(d,length(p-b[i].xy)-b[i].z,20.);
 for(int i=0;i<4;i++){float n=float(i),x=m.x+m.z*(-.72+n*.47),L=16.+13.*sin(t*.8+n*1.9)+a.w*10.;vec2 c=p-vec2(x,m.y+m.w+4.);c.y-=clamp(c.y,0.,L);d=sm(d,length(c)-(3.+2.6*smoothstep(0.,L,p.y-m.y-m.w)),13.);}
 float rg=abs(length(p-g.xy)-g.z)-(4.4+1.3*sin(atan(p.y-g.y,p.x-g.x)*3.+t*1.6)+a.x*1.2);d=min(d,rg);
 for(int i=0;i<3;i++){float n=float(i),w=t*.7+n*2.09+ti*9.;d=sm(d,length(p-g.xy-vec2(cos(w),sin(w))*g.z)-6.8,14.);}
 for(int i=0;i<3;i++){float n=float(i);vec2 c=vec2(r.x*(.2+.3*n)+sin(t*.5+n*2.)*20.,4.);float L=5.+6.*sin(t*.6+n*2.4);vec2 u=p-c;u.y-=clamp(u.y,0.,L);d=sm(d,length(u*vec2(.42,1.))-5.,14.);}
 if(f.z>.01)d=sm(d,length(p-f.xy)-24.*f.z,30.);return d;}
void main(){vec2 p=vec2(gl_FragCoord.x,r.y*q-gl_FragCoord.y)/q;float d=D(p);
 float n1=ns(p*.012+vec2(t*.05,-t*.08)),n2=ns(p*.028+vec2(-t*.07,n1*2.));vec3 cA=mix(vec3(.10,.02,.24),vec3(.32,.05,.02),a.w),cB=mix(vec3(0.,.16,.22),vec3(.4,.2,.0),a.w);
 vec3 c=vec3(.018,.014,.035)+cA*n1*n2*1.3+cB*pow(n2,3.)*(1.-p.y/r.y)*.9;
 float gl=exp(-max(d,0.)*.075);c+=gl*(.5+.5*cos(6.283*(p.x/r.x*.6+p.y/r.y*.5+t*.05+vec3(0.,.33,.67))))*(.13+.32*a.y+.3*a.z)*mix(vec3(1.),vec3(1.7,.8,.25),a.w);
 if(d<1.2){float e=.8;vec2 G=vec2(D(p+vec2(e,0.))-d,D(p+vec2(0.,e))-d)/e;float x=clamp(1.+d/8.5,0.,1.);x*=x;vec2 N=G*x/max(length(G),.001);float z=sqrt(max(0.,1.-dot(N,N)));
  float u=.4+N.y*.5+N.x*.2+(p.y/r.y-.5)*.3+.05*sin(p.x*.035+t*1.1)+.03*sin(p.y*.05-t);
  float L=u<.44?1.02-max(0.,u)*.62:u<.5?.75-(u-.44)*10.3:u<.56?.13+(u-.5)*5.:min(1.05,.43+(u-.56)*1.35);float rm=pow(1.-z,1.4);
  vec3 I=.5+.5*cos(6.283*(u*1.1+N.x*.5+p.y*.0022+t*.06+vec3(0.,.33,.67))),T=mix(vec3(.80,.84,.95),vec3(1.,.66,.22),a.w);float ir=.55*(.3+rm*1.1);
  vec3 M=L*(T*(1.-ir)+I*ir*1.35)*.92+rm*I*.22+pow(max(0.,dot(vec3(N,z),normalize(vec3(-.42,-.72,.55)))),34.)*1.3;M+=a.w*vec3(.5,.12,0.)*(1.-L)*.7+a.z*.25*I;
  c=mix(M,c,smoothstep(-.7,.7,d));}
 gl_FragColor=vec4(c,1.);}`;
  const PZ = ['zz', 'cw-on', 'xf-on', 'q1', 'op-vis', 'op-open'], still = c => document.hidden || !c.offsetParent || PZ.some(x => H.classList.contains(x)) || !!document.getElementById('sup') || !!document.querySelector('.sheet:not([hidden])');
  let kill = null; const A = [0, 0, 0, 0]; let punch = 0;
  X.punch = v => { punch = Math.max(punch, v); };
  const disc = (S, shape, o) => metal(S, shape, o).toDataURL('image/png'); let DI = null;
  X.mount = cab => {
    if (kill) { kill(); kill = null; } if (X.cur !== 'metall' || !cab) return; const sl = cab.closest('.sl3');
    DI ||= { a: disc(150, g => { blob(g, 75, 69, 1, .45); g.fill(); }, { tint: [.3, .31, .4], ir: .5, big: .1, k: 2.2, ph: 1 }), b: disc(260, g => { blob(g, 130, 122, 2.6, .3); g.fill(); }, { tint: [.92, .94, 1], ir: .4, big: .11, k: 3.2, ph: 3 }) };
    sl.style.setProperty('--ma', `url(${DI.a})`); sl.style.setProperty('--mb', `url(${DI.b})`);
    const c = document.createElement('canvas'); c.className = 'm-cv'; c.setAttribute('aria-hidden', 'true'); cab.prepend(c);
    const g = c.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!g) { c.remove(); return; }
    const sh = (ty, src) => { const o = g.createShader(ty); g.shaderSource(o, src); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    let U; try { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, FR)); g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); U = Object.fromEntries(['r', 't', 'q', 'ti', 'm', 'a', 'g', 'f', 'b'].map(n => [n, g.getUniformLocation(p, n)])); } catch (e) { console.warn('Metall', e.message); c.remove(); return; }
    let live = true, on = false, last = 0, T = 30 + Math.random() * 60, ti = 0, W = 0, Hh = 0, Q = 1, fz = 0, fd = 0, fx = 0, fy = 0, n = 0; const px = Math.min(1.5, window.devicePixelRatio || 1);
    const size = () => { const b = cab.getBoundingClientRect(), R = cab.querySelector('.sl3-mach').getBoundingClientRect(), o = cab.querySelector('.sl3-go').getBoundingClientRect(); if (!b.width) return; const w = Math.round(b.width), h = Math.round(b.height); if (w !== W || h !== Hh) { W = w; Hh = h; Q = Math.min(px, Math.sqrt(420000 / (w * h))); c.width = Math.round(w * Q); c.height = Math.round(h * Q); g.viewport(0, 0, c.width, c.height); } g.uniform2f(U.r, W, Hh); g.uniform1f(U.q, Q); M = [R.left - b.left + R.width / 2, R.top - b.top + R.height / 2, R.width / 2, R.height / 2]; g.uniform4f(U.m, ...M); g.uniform3f(U.g, o.left - b.left + o.width / 2, o.top - b.top + o.height / 2, o.width / 2 + 1); };
    /* Die sechs Tropfen, die um den Rahmen laufen: einmal je Bild hier gerechnet statt für jeden Bildpunkt im Shader */
    let M = [0, 0, 1, 1]; const BL = new Float32Array(18), orbit = () => { const [cx, cy, hx, hy] = M; for (let n = 0; n < 6; n++) { const s = n / 6 + ti * (.6 + .18 * n) + .03 * Math.sin(T * .7 + n * 2); let d = (s - Math.floor(s)) * 4 * (hx + hy), x, y; if (d < 2 * hx) { x = -hx + d; y = -hy; } else if ((d -= 2 * hx) < 2 * hy) { x = hx; y = -hy + d; } else if ((d -= 2 * hy) < 2 * hx) { x = hx - d; y = hy; } else { x = -hx; y = hy - (d - 2 * hx); } BL[n * 3] = cx + x + Math.sin(T * .9 + n) * 3; BL[n * 3 + 1] = cy + y + Math.cos(T * 1.1 + n * 1.7) * 3; BL[n * 3 + 2] = 10.5 + 4.5 * Math.sin(n * 2.3 + T * .6); } g.uniform3fv(U.b, BL); };
    const draw = () => { orbit();  g.uniform1f(U.t, T); g.uniform1f(U.ti, ti); g.uniform4f(U.a, ...A); g.uniform3f(U.f, fx, fy, fz); g.drawArrays(g.TRIANGLES, 0, 3); };
    const ma = cab.querySelector('.sl3-mach');
    const step = now => {
      if (!live) return; if (!c.isConnected || !cab.isConnected && !document.contains(cab)) { on = false; return; } if (still(c)) { on = false; last = 0; return; } setTimeout(() => requestAnimationFrame(step), A[0] + A[1] + A[2] + A[3] + fz > .06 ? 22 : 38); /* schläft zwischen den Bildern */ const dt = last ? Math.min(.1, (now - last) / 1000) : .033; last = now;
      if (n++ % 8 === 0) size(); const go = (i, v, s) => { A[i] += (v - A[i]) * Math.min(1, dt * s); };
      go(0, H.classList.contains('cs-bz') ? 1 : 0, 3); go(1, ma.classList.contains('tease') || cab.classList.contains('sup-t') ? 1 : 0, 4); if (punch) { A[2] = Math.max(A[2], punch); punch = 0; } go(2, 0, 1.6); go(3, cab.classList.contains('fs') || cab.classList.contains('sg2') || cab.classList.contains('sup') ? 1 : 0, 1.4); fz += (fd - fz) * Math.min(1, dt * 7);
      T += dt * (1 + A[0] * .9 + A[1] * 1.4); ti += dt * (.018 + A[0] * .13 + A[1] * .16); draw();
    };
    const wake = () => { if (live && !on && c.isConnected && !still(c)) { on = true; last = 0; n = 0; requestAnimationFrame(step); } };
    const mo = new MutationObserver(wake); mo.observe(H, { attributes: true, attributeFilter: ['class', 'data-view'] }); document.addEventListener('visibilitychange', wake); const iv = setInterval(wake, 1200); // Fenster zu, Tab gewechselt …
    const pm = e => { const b = c.getBoundingClientRect(); fx = e.clientX - b.left; fy = e.clientY - b.top; if (e.type === 'pointerdown') fd = 1; wake(); }, pu = () => { fd = 0; }; cab.addEventListener('pointerdown', pm, { passive: true }); cab.addEventListener('pointermove', pm, { passive: true }); addEventListener('pointerup', pu, { passive: true }); addEventListener('pointercancel', pu, { passive: true });
    kill = () => { live = false; mo.disconnect(); clearInterval(iv); document.removeEventListener('visibilitychange', wake); removeEventListener('pointerup', pu); removeEventListener('pointercancel', pu); const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); c.remove(); };
    size(); draw(); wake();
  };
})();
