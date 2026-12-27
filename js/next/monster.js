/* 27.12.2026: mythische Monster-Looks. Slot „Die Brut“: Symbole, Gehäuse und Knöpfe sind Alien-Fleisch, überall sitzen Augen, die sich bewegen. Glücksrad „Muttertier“: großes Auge in der Mitte, das beim Drehen durchdreht.
   Alles Fleischige wird einmal als Höhenkarte gezeichnet und von einem Shader beleuchtet (js/next/glk.js), danach ist es ein Bild. Dauerhaft läuft nur das eine große Auge; die kleinen sind fertige Bilder, die per transform rutschen. */
(function () {
  if (window.MONSTER || !window.GLK) return; const K = window.GLK, { mk, seed, rn, rg, lg, disc, paint, once, live, T2, DP } = K, PI = Math.PI, HT = document.documentElement, B = window.BETA || {};

  /* ================= Shader ================= */
  const REL = `float T(vec2 u){vec4 x=texture2D(S,u);return x.r+x.g/255.;}
float HH(vec2 u){vec4 x=texture2D(S,u);float b=clamp((x.b-.5)*2.,0.,1.);vec2 p=u*r/V[12]+V[14];return (x.r+x.g/255.)*V[13]+(1.-b*.8)*V[10]*((fb(p*4.)-.5)+.45*(fb3(p*11.)-.5)+.12*ns(p*46.))+.03*smoothstep(.035,0.,abs(fb(p*2.6+8.)-.5))*(1.-b);}
void main(){vec2 u=gl_FragCoord.xy/r;vec4 x=texture2D(S,u);if(x.a<.004){gl_FragColor=vec4(0.);return;}vec2 e=vec2(1.3)/r,p=u*r/V[12]+V[14];float bo=clamp((x.b-.5)*2.,0.,1.),dk=clamp((.5-x.b)*2.,0.,1.);
vec3 n=normalize(vec3(HH(u-vec2(e.x,0.))-HH(u+vec2(e.x,0.)),HH(u-vec2(0.,e.y))-HH(u+vec2(0.,e.y)),2.6/V[12]*V[11]));vec3 L=normalize(vec3(-.45,.7,.55));float df=dot(n,L)*.5+.5;vec3 R=reflect(vec3(0.,0.,-1.),n);float sp=pow(max(0.,dot(R,L)),20.),s2=pow(max(0.,dot(R,normalize(vec3(.65,-.1,.6)))),12.);
float f=fb(p*3.),v=abs(fb(p*2.6+8.)-.5),w=abs(fb(p*3.4+21.)-.5),h=x.r+x.g/255.;vec3 c1=vec3(V[0],V[1],V[2]),c2=vec3(V[3],V[4],V[5]),gl=vec3(V[6],V[7],V[8]);
vec3 k=mix(c1,c2,smoothstep(.25,.75,f));k=mix(k,c1.brg*.7+c2*.25,smoothstep(.55,.8,fb(p*2.+40.))*.55);k=mix(k,c1*.35,smoothstep(.03,0.,w)*.7);
vec3 c=k*(.13+1.25*df*df)+sp*vec3(.85,1.,.95)*.75+s2*mix(gl,vec3(.6,.4,1.),.5)*.3+k*gl*1.1*pow(1.-max(0.,n.z),2.);
c+=gl*(smoothstep(.022,0.,v)*.95+smoothstep(.1,0.,v)*.2)*V[9]*(1.-bo);c=mix(c,k*env(n)*1.5+sp*vec3(1.,.92,.7)*.9,V[16]);c*=.38+.8*smoothstep(0.,.55,h);
vec3 iv=mix(vec3(.98,.95,.8),vec3(.66,.5,.32),.55*fb(p*vec2(9.,26.))+.35*smoothstep(.5,.0,h))*(.3+.95*df)+sp*.7;c=mix(c,iv,smoothstep(.3,.7,bo));
c=mix(c,c1*.12+gl*.05*smoothstep(.6,.9,f),smoothstep(.1,.8,dk));gl_FragColor=vec4(pow(clamp(c*V[15],0.,1.),vec3(.88)),x.a);}`;
  const FL = `vec3 fl(vec2 p){float v=fb(p*3.5),w=abs(fb(p*4.5+9.)-.5)*2.;vec3 c=mix(vec3(.17,.05,.27),vec3(.56,.2,.56),smoothstep(.25,.75,v));c=mix(c,vec3(.12,.4,.4),smoothstep(.55,.8,fb(p*2.+40.))*.5);c+=vec3(.25,1.,.35)*smoothstep(.09,.0,w)*.55;return c;}`;
  /* großes Auge: m = Blick + Lid, B = Erregung, Drehung der Iris, Weite der Pupille */
  const EYE = FL + `
void main(){vec2 p=(gl_FragCoord.xy/r-.5)*2.;float q=length(p);if(q>1.){gl_FragColor=vec4(0.);return;}float z=sqrt(1.-q*q);vec3 n=vec3(p,z);vec2 g=m.xy*.62;float cx=cos(g.x),sx=sin(g.x),cy=cos(-g.y),sy=sin(-g.y);vec3 d=n;d.xz=vec2(n.x*cx-n.z*sx,n.x*sx+n.z*cx);d.yz=vec2(d.y*cy+d.z*sy,-d.y*sy+d.z*cy);float th=acos(clamp(d.z,-1.,1.)),a=atan(d.y,d.x);
vec3 c=mix(vec3(.86,.93,.74),vec3(.5,.4,.62),smoothstep(.55,1.5,th));vec2 vp=vec2(cos(a),sin(a))*th*2.6;float rg=0.;for(int i=0;i<3;i++){float s=1.6+float(i)*1.7;float w=abs(fb3(vp*s+float(i)*13.+fb3(vp*s*1.7)*1.5)-.5);rg+=smoothstep(.055-.008*float(i),0.,w)*(1.-.24*float(i));}c=mix(c,mix(vec3(.42,.08,.55),vec3(.85,.05,.25),B.x),clamp(rg*smoothstep(.72-.12*B.x,1.25,th),0.,.95));c*=.7+.44*z;
float I=.7;if(th<I+.05){float u=th/I,b=a+B.y*(1.15-u)+B.x*2.6*(1.-u)*sin(t*2.);vec2 e=vec2(cos(b),sin(b));float f=fb(vec2(u*2.4,0.)+e*7.5),f2=fb(vec2(u*1.2,5.)+e*18.),an=ns(e*30.+u*2.);vec3 k=mix(vec3(.75,1.,.12),vec3(.02,.72,.42),smoothstep(.25,.8,u+f*.35-.15));k=mix(k,vec3(.75,.1,.95),smoothstep(.72,1.,u+f*.12-.06));k*=.35+1.2*pow(f2*.6+f*.75,1.6)*1.4;k+=vec3(.8,1.,.5)*pow(an,5.)*.6*smoothstep(1.,.5,u);float sr=sin(b*3.+u*15.-t*7.);k+=vec3(.6,1.,.3)*smoothstep(.55,1.,sr)*B.x*.7;k*=1.-.8*smoothstep(.86,1.,u);k*=.78+.7*smoothstep(-.6,.7,-d.y+d.x*.3);
float cb=cos(B.y*.6),sb=sin(B.y*.6);vec2 o=vec2(d.x*cb-d.y*sb,d.x*sb+d.y*cb);float pu=.075+.03*sin(t*.9)+.025*ns(vec2(t*1.3,2.))+B.z;float pd=length(o*vec2(1.,.32))-pu;pd=min(pd,length(vec2(abs(o.x)-.2-pu*.7,o.y))-.03-pu*.22);k+=vec3(.5,1.,.1)*.55*exp(-max(0.,pd)*15.);k*=smoothstep(-.012,.03,pd);c=mix(c,k,smoothstep(I+.03,I-.02,th));c=mix(c,vec3(.03,.0,.06),smoothstep(.06,0.,abs(th-I))*.8);}
vec3 h=normalize(vec3(-.42,.52,.74));c+=pow(max(0.,dot(n,h)),190.)*1.8+pow(max(0.,dot(n,normalize(vec3(-.36,.42,.83)))),22.)*.22;c+=pow(max(0.,dot(n,normalize(vec3(.5,-.45,.74)))),60.)*.3*vec3(.6,1.,.8);
float bl=m.z,up=mix(.55+.1*m.y+.12*B.x,-.12,bl)-.42*p.x*p.x+.012*sin(p.x*17.),lo=mix(-.66+.06*m.y-.12*B.x,-.16,bl)+.42*p.x*p.x;float du=p.y-up,dl=lo-p.y,D=max(du,dl);if(D>0.){vec2 k=p*1.6+vec2(0.,(du>0.?-1.:1.)*bl*.5);vec3 w=fl(k);float fo=sin((du>0.?du:dl)*46.+fb(k*2.)*5.),li=.55+.45*z+(du>0.?.18:-.18)*smoothstep(.12,0.,D);w*=li*(.86+.14*fo);w+=pow(max(0.,.5+.5*fo),8.)*.1*vec3(.8,1.,.95);w=mix(w,vec3(.75,.35,.8),smoothstep(.035,0.,D)*.7);w+=pow(max(0.,dot(n,h)),14.)*.4;c=w;}else c*=smoothstep(0.,-.16,D)*.62+.38;c*=smoothstep(1.02,.8,q)*.55+.45;gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.9)),smoothstep(1.,.985,q));}`;
  /* kleiner Augapfel und Iris (fertige Bilder für die vielen kleinen Augen) */
  const BALL = `void main(){vec2 p=(gl_FragCoord.xy/r-.5)*2.06;float q=length(p);if(q>1.){gl_FragColor=vec4(0.);return;}float z=sqrt(1.-q*q);float rg=0.;for(int i=0;i<3;i++){float s=1.8+float(i)*1.9;float w=abs(fb3(p*s+float(i)*9.+m.x+fb3(p*s*1.7)*1.4)-.5);rg+=smoothstep(.06,0.,w)*(1.-.25*float(i));}vec3 c=mix(vec3(.9,.95,.8),vec3(.55,.42,.66),smoothstep(.45,1.,q));c=mix(c,vec3(.55,.06,.5),clamp(rg*smoothstep(.45,.95,q),0.,.85));c*=.45+.6*z;c*=smoothstep(1.02,.72,q)*.6+.4;c*=mix(.55,1.,smoothstep(.95,.35,p.y));gl_FragColor=vec4(pow(c,vec3(.9)),smoothstep(1.,.95,q));}`;
  const IRIS = `void main(){vec2 p=(gl_FragCoord.xy/r-.5)*2.06;float u=length(p);if(u>1.){gl_FragColor=vec4(0.);return;}float a=atan(p.y,p.x);vec2 e=vec2(cos(a),sin(a));float f=fb(vec2(u*2.4,V[6])+e*6.),f2=fb(vec2(u*1.2,5.)+e*13.);vec3 A=vec3(V[0],V[1],V[2]),C=vec3(V[3],V[4],V[5]);vec3 k=mix(A,C,smoothstep(.3,.95,u+f*.3-.12));k*=.45+1.3*pow(f2*.6+f*.75,1.5)*1.3;k*=1.-.85*smoothstep(.8,1.,u);k*=.75+.5*smoothstep(.7,-.6,p.y);float pd=length(p*vec2(1.,.36))-.2;k+=A*.6*exp(-max(0.,pd)*9.);k*=smoothstep(-.03,.06,pd);k+=pow(max(0.,1.-length(p-vec2(-.36,.42))*2.9),2.)*1.9;gl_FragColor=vec4(pow(clamp(k,0.,1.),vec3(.88)),smoothstep(1.,.93,u));}`;
  /* Radfelder: gespannte Haut zwischen Rippen, die Farbe leuchtet von innen */
  const SKIN = `float sg=6.28318/21.;float H(vec2 p){float q=length(p),a=atan(p.x,p.y);if(a<0.)a+=6.28318;float lo=fract(a/sg),ed=min(lo,1.-lo)*sg*q;float rb=.016+.012*smoothstep(.45,1.,q)+.006*(ns(vec2(q*22.,floor(a/sg+.5)*7.))-.5);float h=dm(ed-rb,rb)*1.5;h+=.045*(fb(p*7.)-.5)+.012*(fb(p*19.)-.5);h+=.02*smoothstep(.03,0.,abs(fb(p*5.+floor(a/sg)*3.)-.5));h=max(h,dm(abs(q-.965)-.045,.04)*1.2+.02*(fb(p*9.)-.5));return h;}
vec3 nr(vec2 p,float k){vec2 e=vec2(.004,0.);return normalize(vec3(H(p-e.xy)-H(p+e.xy),H(p-e.yx)-H(p+e.yx),2.*e.x*k));}
void main(){vec2 p=(gl_FragCoord.xy/r-.5)*2.;float q=length(p),a=atan(p.x,p.y);if(q>1.){gl_FragColor=vec4(0.);return;}if(a<0.)a+=6.28318;float ix=floor(a/sg),lo=fract(a/sg),tv=0.;for(int i=0;i<21;i++){if(abs(float(i)-ix)<.5)tv=V[i];}float ed=min(lo,1.-lo)*sg*q;
vec3 k=vec3(.16,.13,.2);if(tv>.5)k=vec3(.1,.5,.3);if(tv>1.5)k=vec3(.12,.3,.75);if(tv>2.5)k=vec3(.05,.62,.62);if(tv>3.5)k=vec3(.45,.16,.8);if(tv>4.5)k=vec3(.9,.5,.08);if(tv>5.5)k=vec3(.95,.25,.08);if(tv>6.5)k=vec3(.95,.1,.4);if(tv>7.5)k=vec3(1.,.8,.25);if(m.x>.5)k=mix(mod(ix,2.)<.5?vec3(.85,.55,.1):vec3(.5,.22,.05),k,step(6.5,tv));
vec3 n=nr(p,.9),L=normalize(vec3(-.45,.7,.55));float df=dot(n,L)*.5+.5;vec3 R=reflect(vec3(0,0,-1),n);float sp=pow(max(0.,dot(R,L)),22.);float v=abs(fb(p*5.+floor(a/sg)*3.)-.5);
vec3 c=k*(.2+.95*df*df)*(.6+.7*fb(p*6.+ix));c+=k*1.5*pow(max(0.,1.-abs(q-.72)*2.6),2.)*.45;c=mix(c,k*k*.5,smoothstep(.03,0.,v)*.65);c+=k*smoothstep(.012,0.,v)*.5;c+=sp*.5*vec3(.8,1.,.95);
float rb=.018+.012*smoothstep(.45,1.,q);float fl=max(smoothstep(rb+.006,rb-.004,ed),smoothstep(.052,.044,abs(q-.965)));vec3 w=mix(vec3(.17,.05,.27),vec3(.56,.2,.56),smoothstep(.25,.75,fb(p*6.+3.)));w=w*(.14+1.2*df*df)+sp*.75*vec3(.85,1.,.95)+vec3(.25,1.,.35)*smoothstep(.02,0.,abs(fb(p*5.+40.)-.5))*.5;c=mix(c,w,fl);c*=smoothstep(.4,.6,q)*.6+.4;gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.88)),smoothstep(1.,.99,q));}`;

  /* ================= Höhenkarte ================= */
  function blur(a, w, h, r) { // Kastenfilter, zwei Durchgänge je Richtung
    const n = 2 * r + 1; let s = a, d = new Float32Array(a.length);
    for (let p = 0; p < 2; p++) {
      for (let y = 0; y < h; y++) { const o = y * w; let q = s[o] * (r + 1); for (let x = 1; x <= r; x++) q += s[o + Math.min(w - 1, x)]; for (let x = 0; x < w; x++) { d[o + x] = q / n; q += s[o + Math.min(w - 1, x + r + 1)] - s[o + Math.max(0, x - r)]; } } [s, d] = [d, s];
      for (let x = 0; x < w; x++) { let q = s[x] * (r + 1); for (let y = 1; y <= r; y++) q += s[Math.min(h - 1, y) * w + x]; for (let y = 0; y < h; y++) { d[y * w + x] = q / n; q += s[Math.min(h - 1, y + r + 1) * w + x] - s[Math.max(0, y - r) * w + x]; } } [s, d] = [d, s];
    } return s;
  }
  const PAL = { // Haut dunkel, Haut hell, Leuchtadern
    base: [[.15, .045, .24], [.55, .2, .56], [.25, 1, .35]], T: [[.02, .13, .25], [.16, .55, .7], [.3, .9, 1]], J: [[.03, .17, .1], [.25, .62, .26], [.75, 1, .2]], Q: [[.17, .04, .3], [.62, .26, .8], [1, .4, .95]], K: [[.26, .02, .08], [.8, .2, .22], [1, .55, .2]],
    A: [[.2, .07, .03], [.72, .38, .2], [1, .7, .25]], B: [[.06, .08, .2], [.45, .52, .75], [.5, .85, 1]], C: [[.22, .11, 0], [.85, .58, .14], [1, .95, .35]], W: [[.28, .02, .18], [.88, .18, .5], [1, .35, .75]], S: [[.02, .18, .1], [.24, .72, .34], [.75, 1, .2]]
  };
  /* w, h in CSS-Punkten, k Pixel je Punkt, u = Größe einer „Hauteinheit“ in Punkten. draw({ a: Höhe (grau), b: Knochen, d: Loch }) */
  function relief(w, h, k, draw, { pal = 'base', u = 60, sm = .012, amp = .055, z = 1, nz = .5, glow = .9, ph = 0, dim = 1, metal = 0 } = {}) {
    const L = ['a', 'b', 'd'].map(() => { const c = mk(w, h, k); return c; }), W = L[0].width, Hh = L[0].height, q = {}; ['a', 'b', 'd'].forEach((n, i) => { q[n] = L[i].g; }); draw(q);
    const [A, Bo, D] = L.map(c => c.getContext('2d').getImageData(0, 0, W, Hh).data), N = W * Hh, H0 = new Float32Array(N); for (let i = 0; i < N; i++) H0[i] = A[i * 4] / 255 * (A[i * 4 + 3] / 255); const F = blur(H0, W, Hh, Math.max(1, Math.round(u * k * sm))), X = new Uint8Array(N * 4);
    for (let i = 0; i < N; i++) { const o = i * 4, v = Math.max(0, Math.min(.999, F[i])) * 255, f = Math.floor(v); X[o] = f; X[o + 1] = (v - f) * 255; X[o + 2] = 128 + Bo[o + 3] * .5 - D[o + 3] * .5; X[o + 3] = A[o + 3]; }
    const c = mk(w, h, k), P = Array.isArray(pal) ? pal : PAL[pal]; paint('mrel', REL, c, { tex: { d: X, w: W, h: Hh }, V: [...P[0], ...P[1], ...P[2], glow, amp, nz, u * k, z, ph, dim, metal, 0, 0, 0, 0] }); return c;
  }
  const gy = v => { const x = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${x},${x},${x})`; };
  /* runder Strang entlang eines Weges: f(t) → [x, y], w(t) → halbe Breite, von Höhe z0 auf z0 + z1 */
  function tent(g, f, w, z0, z1, n = 46, st = 9) { for (let s = 0; s <= st; s++) { const q = s / st, m = Math.sqrt(1 - q * q * .985); g.fillStyle = gy(z0 + z1 * q); g.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = f(t), r = Math.max(.2, w(t) * m); g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fill(); } }
  const dome = (g, x, y, r, z0, z1, sx = 1) => { for (let s = 0; s <= 8; s++) { const q = s / 8; g.fillStyle = gy(z0 + z1 * q); g.beginPath(); g.ellipse(x, y, r * Math.sqrt(1 - q * q * .98) * sx, r * Math.sqrt(1 - q * q * .98), 0, 0, 7); g.fill(); } };
  /* Kurve durch Punkte */
  const curve = P => t => { const n = P.length - 1, x = Math.min(n - 1e-6, t * n), i = Math.floor(x), f = x - i, p = j => P[Math.max(0, Math.min(n, j))], c = k => { const a = p(i - 1)[k], b = p(i)[k], d = p(i + 1)[k], e = p(i + 2)[k]; return .5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f); }; return [c(0), c(1)]; };
  const suck = (g, d, f, w, a, b, n, z) => { for (let i = 0; i < n; i++) { const t = a + (b - a) * i / Math.max(1, n - 1), [x, y] = f(t), r = w(t) * .42; g.fillStyle = gy(z + .1); disc(g, x, y, r); g.fill(); g.fillStyle = gy(z - .22); disc(g, x, y, r * .55); g.fill(); d.fillStyle = 'rgba(255,255,255,.55)'; disc(d, x, y, r * .42); d.fill(); } };
  const tooth = (q, x, y, a, l, w, z = .55) => { for (const [g, m] of [[q.a, 1], [q.b, 0]]) for (let s = 0; s <= (m ? 6 : 0); s++) { const f = 1 - s / 8; g.fillStyle = m ? gy(z + .42 * s / 6) : '#fff'; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-w * f, 0); g.quadraticCurveTo(-w * .55 * f, l * .55, w * .12, l * (1 - s * .015)); g.quadraticCurveTo(w * .8 * f, l * .5, w * f, 0); g.closePath(); g.fill(); g.restore(); } };

  /* ================= kleine Augen ================= */
  const HUE = [[[.8, 1, .15], [.02, .6, .3]], [[1, .85, .1], [.9, .25, .02]], [[1, .5, .95], [.45, .05, .8]], [[.5, 1, 1], [.02, .35, .85]]];
  const url = c => c.toDataURL('image/webp', .92), IRC = h => once('mir' + h, () => { const c = mk(72, 72, 2); paint('mir', IRIS, c, { V: [...HUE[h][0], ...HUE[h][1], h * 3.1, ...Array(14).fill(0)] }); return c; }), BAC = s => once('mba' + s, () => { const c = mk(72, 72, 2); paint('mba', BALL, c, { m: [s * 5.3, 0, 0] }); return c; });
  let CSSV = 0; const vars = () => { if (CSSV || !K.ok()) return; CSSV = 1; const st = document.createElement('style'); st.textContent = `:root{${HUE.map((_, i) => `--mi${i}:url(${url(IRC(i))});`).join('')}${[0, 1, 2].map(i => `--mb${i}:url(${url(BAC(i))});`).join('')}}`; document.head.appendChild(st); };
  const paintEye = (g, x, y, r, h, iris = true) => { const b = BAC((h + Math.round(x)) % 3); g.fillStyle = 'rgba(8,0,14,.6)'; disc(g, x, y + r * .06, r * 1.13); g.fill(); g.drawImage(b, x - r, y - r, r * 2, r * 2); if (iris) g.drawImage(IRC(h), x - r * .6, y - r * .6, r * 1.2, r * 1.2); };
  /* x, y, d in % der Fläche */
  const eye = (x, y, d, h, u = '%') => `<i class="mo-e" style="left:${x}${u};top:${y}${u};width:${d}${u}${u === 'px' ? `;height:${d}px` : ''}"><u style="background-image:var(--mi${h})"></u><s></s></i>`;
  const ball = (x, y, d, h, u = '%') => eye(x, y, d, h, u).replace('class="mo-e"', `class="mo-e b${(h + Math.round(x)) % 3}"`);
  /* Blick: alle Augen einer Fläche schauen auf denselben Punkt. Nur ein Zeitgeber, eine Messung je Blickwechsel, gleitet per CSS-Übergang */
  const WA = new Set(); let tm = 0, nap = 0;
  const vis = el => el.isConnected && !document.hidden && !!el.offsetParent && !HT.classList.contains('zz') && !HT.classList.contains('cw-on') && !HT.classList.contains('xf-on') && !document.querySelector('.sheet:not([hidden])');
  function look(w, X, Y, sp = 1) { const E = w.el.querySelectorAll('.mo-e'), P = []; for (const e of E) { const b = e.getBoundingClientRect(); P.push(b.width ? [e, b.left + b.width / 2, b.top + b.height / 2] : null); } for (const p of P) { if (!p) continue; const dx = X - p[1], dy = Y - p[2], l = Math.hypot(dx, dy) || 1, m = Math.min(1, l / 90) * 34 * sp, u = p[0].firstChild; u.style.transform = `translate(${(dx / l * m).toFixed(1)}%,${(dy / l * m).toFixed(1)}%)`; } }
  function wink(w, n = 1) { const E = w.el.querySelectorAll('.mo-e'); for (let i = 0; i < n && E.length; i++) { const e = E[Math.floor(Math.random() * E.length)], s = e.lastChild; if (s.getAnimations && s.getAnimations().length) continue; s.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)', offset: .4 }, { transform: 'scaleY(1)', offset: .55 }, { transform: 'scaleY(0)' }], { duration: 260 }); } }
  function tick() {
    clearTimeout(tm); let any = false, fast = false; for (const w of [...WA]) { if (!w.el.isConnected) { WA.delete(w); w.off && w.off(); continue; } any = true; if (!vis(w.el)) continue; const b = w.el.getBoundingClientRect(), T = (w.aim && w.aim(b)) || null; if (T && T[3]) fast = true; const [X, Y, sp] = T || (Math.random() < .3 ? [innerWidth / 2, innerHeight * 1.6, .4] : [b.left + Math.random() * b.width, b.top + Math.random() * b.height, 1]); look(w, X, Y, sp); if (Math.random() < .75) wink(w, 1 + Math.floor(Math.random() * 3)); }
    if (any) tm = setTimeout(tick, fast ? 240 : 800 + Math.random() * 1500);
  }
  function watch(el, aim) { const w = { el, aim }; let lt = 0; const pm = e => { const n = Date.now(); if (n - lt < 90 || !vis(el)) return; lt = n; look(w, e.clientX, e.clientY, 1.05); clearTimeout(tm); tm = setTimeout(tick, 1400); }; el.addEventListener('pointerdown', pm, { passive: true }); el.addEventListener('pointermove', pm, { passive: true }); WA.add(w); clearTimeout(tm); tm = setTimeout(tick, 500); return w; }

  window.MONSTER = { relief, tent, dome, curve, suck, tooth, eye, ball, paintEye, vars, watch, look, wink, EYE, SKIN, PAL, gy, tick };

  /* ================= Slot „Die Brut“ ================= */
  const EY = { T: [[.665, .5, .125, 3]], J: [[.6, .2, .165, 0]], Q: [[.5, .45, .2, 2]], K: [[.33, .5, .125, 1]], A: [[.13, .24, .1, 1], [.87, .74, .09, 1], [.8, .13, .065, 1]], B: [[.87, .23, .1, 3], [.12, .7, .085, 3], [.23, .1, .06, 3]], C: [[.12, .2, .1, 0], [.89, .3, .085, 0], [.13, .8, .075, 0], [.86, .86, .065, 0]], W: [[.13, .2, .11, 2], [.87, .2, .11, 2]], S: [[.14, .19, .1, 0], [.5, .075, .085, 0], [.86, .19, .1, 0]] };
  const GLO = { T: '60,200,255', J: '130,255,90', Q: '210,90,255', K: '255,80,60', A: '255,150,70', B: '140,190,255', C: '255,205,60', W: '255,60,160', S: '90,255,120' };
  const FNT = "'Luckiest Guy','SK Blut',cursive";
  function symRel(k, S) {
    return once(`ms${k}${S}`, () => { seed(k.charCodeAt(0) * 37); const s = v => v * S; return relief(S, S, 1, q => {
      const g = q.a, P = (p, w, sk) => { const f = curve(p.map(([x, y]) => [s(x), s(y)])), wd = t => s(w(t)); tent(g, f, wd, .3, .6, 60); if (sk) suck(g, q.d, f, wd, ...sk, .84); };
      if (k === 'T') { P([[.12, .36], [.22, .24], [.3, .16]], t => .05 + .035 * t); P([[.3, .16], [.305, .4], [.29, .64], [.3, .84]], t => .088 + .02 * Math.abs(t - .5), [.2, .78, 5]); P([[.17, .86], [.3, .84], [.43, .87]], t => .062 - .03 * Math.abs(t - .5)); const f = t => [s(.665 + .185 * Math.cos(t * T2 - 1.6)), s(.5 + .31 * Math.sin(t * T2 - 1.6))], w = t => s(.088 + .014 * Math.sin(t * 19)); tent(g, f, w, .3, .6, 90); suck(g, q.d, f, w, .3, .7, 6, .84); q.d.fillStyle = '#fff'; }
      if (k === 'J') { dome(g, s(.6), s(.2), s(.215), .2, .3); P([[.6, .3], [.625, .46], [.61, .64], [.5, .82], [.33, .84], [.21, .72], [.25, .6], [.33, .63]], t => .1 - .068 * t * t, [.12, .66, 7]); P([[.47, .34], [.4, .3], [.34, .34]], t => .042 - .03 * t); P([[.72, .34], [.8, .29], [.86, .32]], t => .042 - .03 * t); }
      if (k === 'Q') { const f = t => [s(.5 + .3 * Math.cos(t * T2 + 1)), s(.45 + .31 * Math.sin(t * T2 + 1))], w = t => s(.105 + .014 * Math.sin(t * 25)); tent(g, f, w, .3, .6, 110); suck(g, q.d, f, w, .3, .98, 9, .84); P([[.56, .62], [.68, .74], [.74, .88], [.88, .9], [.93, .8]], t => .085 - .062 * t, [.15, .7, 4]); }
      if (k === 'K') { P([[.3, .1], [.315, .34], [.3, .62], [.31, .9]], t => .1 + .018 * Math.abs(t - .5), [.04, .24, 2]); P([[.36, .52], [.52, .38], [.66, .2], [.8, .1], [.88, .18]], t => .096 - .066 * t, [.2, .74, 4]); P([[.42, .5], [.58, .62], [.7, .8], [.84, .9], [.92, .82]], t => .1 - .07 * t, [.2, .74, 4]); dome(g, s(.33), s(.5), s(.175), .35, .3); const f = t => [s(.31), s(.72 + t * .12)], w = () => s(.1); suck(g, q.d, f, w, 0, 1, 2, .84); }
      if ('ABCWS'.includes(k)) {
        const top = k === 'W' || k === 'S', R = .385, c = .5, cy = top ? .45 : .5; const f = t => { const a = t * T2; return [s(c + (R + .012 * Math.sin(a * 5 + 1)) * Math.cos(a)), s(cy + (R + .012 * Math.sin(a * 4)) * Math.sin(a))]; }, w = t => s((top ? .078 : .07) + .012 * Math.sin(t * T2 * 7)); tent(g, f, w, .28, .6, 120);
        for (let i = 0; i < 26; i++) { const a = rn(0, T2), z = rn(R - .02, R + .05); dome(g, s(c + Math.cos(a) * z), s(cy + Math.sin(a) * z), s(rn(.018, .04)), .6, .28); }
        const n = top ? 18 : 14; for (let i = 0; i < n; i++) { const a = i / n * T2 + rn(-.06, .06), z = R - .045; tooth(q, s(c + Math.cos(a) * z), s(cy + Math.sin(a) * z), a + PI / 2, s(rn(.06, .1)), s(.027)); }
        for (const [x, y, r] of EY[k]) dome(g, s(x), s(y), s(r * 1.32), .4, .4);
        if (top) { const t = k === 'W' ? 'WILD' : 'BONUS', z = s(k === 'W' ? .34 : .28), y = s(.875); P([[.02, .86], [.25, .81], [.5, .84], [.75, .81], [.98, .86]], t => .115 - .03 * Math.abs(t - .5)); for (const G of [g, q.b]) { G.font = `${z}px ${FNT}`; G.textAlign = 'center'; G.textBaseline = 'middle'; G.lineJoin = 'round'; } for (let i = 0; i < 6; i++) { g.strokeStyle = g.fillStyle = gy(.72 + i * .05); g.lineWidth = s(.05) * (1 - i / 6); if (g.lineWidth > .5) g.strokeText(t, s(.5), y); } g.fillText(t, s(.5), y); q.b.fillStyle = q.b.strokeStyle = '#fff'; q.b.lineWidth = s(.03); q.b.strokeText(t, s(.5), y); q.b.fillText(t, s(.5), y); }
      }
    }, { pal: k, u: S * .52, amp: .05, glow: .75, ph: k.charCodeAt(0) % 9, nz: .42 }); });
  }
  let X = null;
  function slot() {
    const { cover } = X.H; vars();
    X.add('monster', (g, k, S, im) => {
      const c = S / 2, still = X.still, gl = rg(g, c, c, 0, S * .56, [0, `rgba(${GLO[k]},.42)`], [1, `rgba(${GLO[k]},0)`]); g.fillStyle = gl; g.fillRect(0, 0, S, S); const top = k === 'W' || k === 'S';
      if (im) { g.save(); disc(g, c, S * (top ? .45 : .5), S * .37); g.clip(); cover(g, im, S * .12, S * (top ? .07 : .12), S * .76, S * .76); g.fillStyle = rg(g, c, S * (top ? .45 : .5), S * .2, S * .38, [0, 'rgba(0,0,0,0)'], [1, 'rgba(12,0,20,.72)']); g.fillRect(0, 0, S, S); g.restore(); }
      const R = symRel(k, Math.max(96, S)); g.save(); g.shadowColor = 'rgba(4,0,10,.85)'; g.shadowBlur = S * .035; g.shadowOffsetY = S * .02; g.drawImage(R, 0, 0, S, S); g.restore(); for (const [x, y, r, h] of EY[k] || []) paintEye(g, x * S, y * S, r * S, h, !still); return 'ABCWS'.includes(k) ? !!im : true;
    }, 'Luckiest Guy', () => '');
    X.over = X.over || {}; X.over.monster = k => (EY[k] || []).map(([x, y, r, h]) => eye((x - r) * 100, (y - r) * 100, r * 200, h)).join('');
  }

  /* ---------- Gehäuse ---------- */
  let kill = null, old = null;
  function mount(cab) {
    if (kill) { kill(); kill = null; } if (!X || X.cur !== 'monster' || !cab || !K.ok()) return; vars(); const sl = cab.closest('.sl3'); let W0 = '', dead = false;
    const but = (n, S, o) => once('mbt' + n, () => relief(S, S, 2, q => { const c = S / 2; seed(n * 91); const f = t => { const a = t * T2; return [c + S * .37 * Math.cos(a), c + S * .37 * Math.sin(a)]; }; dome(q.a, c, c, S * .47, .12, .3); tent(q.a, f, t => S * (.085 + .016 * Math.sin(t * T2 * 6 + n)), .25, .55, 90); for (let i = 0; i < 9; i++) { const a = rn(0, T2); dome(q.a, c + S * .37 * Math.cos(a), c + S * .37 * Math.sin(a), S * rn(.03, .06), .6, .3); } q.d.fillStyle = 'rgba(255,255,255,.72)'; disc(q.d, c, c, S * .27); q.d.fill(); }, { u: S * .8, amp: .05, ph: n, glow: .7, ...o }));
    if (!slot.b) slot.b = [url(but(1, 64)), url(but(2, 64)), url(but(3, 64))]; slot.b.forEach((u, i) => sl.style.setProperty('--mb' + 'abc'[i], `url(${u})`));
    const go = cab.querySelector('.sl3-go'), gc = go.querySelector('.sl3-gc'); let EC = null, A = [0, 0], AT = [0, 0], bl = 0, bt = 0, nx = 0, ex = 0, ro = 0, ti = 0;
    const build = () => {
      if (dead || !cab.isConnected) return; const b = cab.getBoundingClientRect(); if (!b.width) return; const rc = e => { const q = e.getBoundingClientRect(); return { x: q.left - b.left, y: q.top - b.top, w: q.width, h: q.height, cx: q.left - b.left + q.width / 2, cy: q.top - b.top + q.height / 2 }; };
      const M = rc(cab.querySelector('.sl3-mach')), G = rc(go), key = [b.width, b.height, M.x, M.y, M.w, M.h, G.cx, G.cy].map(Math.round).join(); if (key === W0) return; W0 = key; cab.querySelectorAll('.mo-bk,.mo-fr').forEach(e => e.remove()); const w = b.width, h = b.height, kq = Math.min(DP, 1.5);
      const rcur = cab.querySelector('.sl3-cur'), C = rcur ? rc(rcur) : null, ME = [...cab.querySelectorAll('.sl3-meter>div')].map(rc), eyes = [];
      if (C && C.x > 58) { const y = C.cy; eyes.push([C.x * .42, y - 2, 17, 0], [C.x * .42 + 25, y + 15, 9, 2], [C.x * .42 - 20, y + 17, 7, 1]); }
      for (const s of [-1, 1]) eyes.push([G.cx + s * (G.w / 2 + 14), G.y + 5, 8, s > 0 ? 2 : 3]);
      const back = once('mcb' + key, () => relief(w, h, kq, q => {
        const g = q.a; seed(5); g.fillStyle = gy(.16); g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) dome(g, rn(0, w), rn(0, h), rn(14, 46), .14, rn(.05, .16), rn(.7, 1.6));
        for (let i = 0; i < 9; i++) { const l = i % 2, x0 = l ? w + 6 : -6, y0 = h * (.08 + i * .105), d = l ? -1 : 1, le = rn(.16, .36) * w, f = curve([[x0, y0], [x0 + d * le * .4, y0 + rn(-26, 26)], [x0 + d * le * .8, y0 + rn(-30, 30)], [x0 + d * le, y0 + rn(-44, 44)]]), r = rn(9, 15), wd = t => r * (1 - t * .84); tent(g, f, wd, .22, .46, 40); suck(g, q.d, f, wd, .1, .8, 7, .66); }
        for (let i = 0; i < 7; i++) { const x = w * (.06 + i * .147), f = curve([[x, h + 6], [x + rn(-14, 14), h - 18], [x + rn(-24, 24), h - rn(30, 52)]]); tent(g, f, t => 12 * (1 - t * .8), .22, .42, 26); }
        for (const [x, y, r] of eyes) { dome(g, x, y, r * 1.75, .3, .42); } q.d.fillStyle = 'rgba(255,255,255,.55)'; for (const m of ME) { K.rr(q.d, m.x - 1, m.y - 1, m.w + 2, m.h + 2, 20); q.d.fill(); }
        dome(g, G.cx, G.cy, G.w * .62, .2, .5);
      }, { u: 104, amp: .034, glow: .5, ph: 2, nz: .62, dim: .62 }));
      back.className = 'mo-bk'; cab.prepend(back);
      /* Maul um die Walzen: verschlungene Stränge, Zähne, Augen */
      const p = 26, FW = M.w + 2 * p, FH = M.h + 2 * p + 22, fe = [[-1, -1, 14, 1], [1, -1, 14, 0], [-1, 1, 12, 2], [1, 1, 13, 3]].map(([a, c, r, hu]) => [p + (a < 0 ? 5 : M.w - 5), p + (c < 0 ? 4 : M.h - 4), r, hu]); fe.push([p + M.w * .5, p - 3, 16, 0], [p + 2, p + M.h * .5, 9, 3], [p + M.w - 2, p + M.h * .46, 10, 1]);
      const front = once('mcf' + key, () => relief(FW, FH, kq, q => {
        const g = q.a, mw = M.w / 2 - 1, mh = M.h / 2 - 1, cx = p + M.w / 2, cy = p + M.h / 2, per = 4 * (mw + mh); seed(17);
        const rp = (t, o) => { let d = ((t % 1) + 1) % 1 * per; const r = 15; let x, y, nx0, ny0; if (d < 2 * mw) { x = -mw + d; y = -mh; nx0 = 0; ny0 = -1; } else if ((d -= 2 * mw) < 2 * mh) { x = mw; y = -mh + d; nx0 = 1; ny0 = 0; } else if ((d -= 2 * mh) < 2 * mw) { x = mw - d; y = mh; nx0 = 0; ny0 = 1; } else { d -= 2 * mw; x = -mw; y = mh - d; nx0 = -1; ny0 = 0; } const ax = Math.abs(x) - (mw - r), ay = Math.abs(y) - (mh - r); if (ax > 0 && ay > 0) { const l = Math.hypot(ax, ay) || 1; nx0 = ax / l * Math.sign(x); ny0 = ay / l * Math.sign(y); x = Math.sign(x) * (mw - r + ax / l * r); y = Math.sign(y) * (mh - r + ay / l * r); } return [cx + x + nx0 * o, cy + y + ny0 * o]; };
        const TE = (y, a, n, x0, x1) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = x0 + (x1 - x0) * t; tooth(q, x + rn(-3, 3), y, a, rn(9, 19) * (i % 3 === 1 ? 1.2 : 1), rn(4.5, 6.5), .4); } }; TE(p + 4, 0, 15, p + 20, p + M.w - 20); TE(p + M.h - 4, PI, 15, p + 20, p + M.w - 20);
        const str = (ph, wd, z, n) => { const f = t => rp(t + ph * .01, 3.5 + 4.6 * Math.sin(t * T2 * n + ph)), ww = t => wd * (1 + .16 * Math.sin(t * T2 * 23 + ph)); tent(g, f, ww, z, .5, 330, 8); return [f, ww]; }; str(0, 8.5, .22, 9); str(2.1, 7.5, .28, 9); const [f, ww] = str(4.2, 7, .34, 9); suck(g, q.d, f, ww, 0, 1, 74, .76);
        for (let i = 0; i < 6; i++) { const x = p + M.w * (.09 + i * .165), l = rn(10, 24), f2 = curve([[x, p + M.h + 4], [x + rn(-5, 5), p + M.h + l * .7], [x + rn(-9, 9), p + M.h + l + 4]]); tent(g, f2, t => 6.5 * (1 - t * .75), .3, .5, 20); }
        for (const s of [-1, 1]) { const x = s < 0 ? p - 2 : p + M.w + 2; for (const y of [.22, .74]) { const f3 = curve([[x, p + M.h * y], [x + s * 11, p + M.h * y - 12], [x + s * 18, p + M.h * y + 4], [x + s * 12, p + M.h * y + 11]]); tent(g, f3, t => 6 * (1 - t * .72), .3, .5, 24); } }
        for (const [x, y, r] of fe) dome(g, x, y, r * 1.5, .42, .5);
      }, { u: 74, amp: .036, glow: .8, ph: 6, nz: .5 }));
      const fr = document.createElement('div'); fr.className = 'mo-fr'; fr.style.cssText = `left:${M.x - p}px;top:${M.y - p}px;width:${FW}px;height:${FH}px`; front.className = ''; fr.append(front); fr.insertAdjacentHTML('beforeend', fe.map(([x, y, r, hu]) => ball(x - r, y - r, r * 2, hu, 'px')).join('')); cab.append(fr);
      const be = document.createElement('div'); be.className = 'mo-bk mo-be'; be.innerHTML = eyes.map(([x, y, r, hu]) => ball(x - r, y - r, r * 2, hu, 'px')).join(''); back.after(be);
      if (!EC || EC.w0 !== G.w) { if (EC) EC.remove(); EC = mk(G.w, G.w, Math.min(DP, 1.6)); EC.w0 = G.w; EC.className = 'mo-go'; gc.prepend(EC); live(EC, 'mgo', EYE, (d = 0) => {
        const n = Date.now(), bz = HT.classList.contains('cs-bz'), ma = cab.querySelector('.sl3-mach'), te = ma && ma.classList.contains('tease'); ex += ((bz ? te ? 1 : .55 : 0) - ex) * Math.min(1, d * 3.5); ro += d * (ex > .02 ? ex * 5 : 0); if (!bz) ro *= 1 - Math.min(1, d * 1.6);
        if (bz) AT = te ? [Math.sin(n / 45) * .12, .85 + Math.sin(n / 60) * .08] : [Math.sin(n / 170) * .5, .7 + Math.sin(n / 95) * .25]; else if (n > nx && ti < n) { nx = n + 900 + Math.random() * 2600; AT = Math.random() < .35 ? [0, 0] : [Math.random() * 1.5 - .75, Math.random() * 1.2 - .4]; if (Math.random() < .5) bt = n + 160; }
        const k = Math.min(1, d * 12); A = [A[0] + (AT[0] - A[0]) * k, A[1] + (AT[1] - A[1]) * k]; bl += ((n < bt || go.classList.contains('hit') && n < ti ? 1 : 0) - bl) * Math.min(1, d * 26); return { m: [A[0], A[1], bl], B: [ex, ro, te ? -.045 : bz ? .03 : 0, 0], sp: 1 + ex, hot: ti > n }; }, 30); }
    };
    const eyD = e => { const b = go.getBoundingClientRect(), dx = e.clientX - b.left - b.width / 2, dy = b.top + b.height / 2 - e.clientY, l = Math.max(120, Math.hypot(dx, dy)); ti = Date.now() + 1500; if (go.contains(e.target)) { bt = Date.now() + 130; AT = [0, 0]; } else AT = [dx / l, dy / l]; }; cab.addEventListener('pointerdown', eyD, { passive: true }); cab.addEventListener('pointermove', eyD, { passive: true });
    build(); requestAnimationFrame(build); setTimeout(build, 300); const obs = window.ResizeObserver ? new ResizeObserver(() => { clearTimeout(build.t); build.t = setTimeout(build, 140); }) : null; if (obs) obs.observe(cab);
    const w = watch(cab, b => { const m = cab.querySelector('.sl3-mach').getBoundingClientRect(); if (HT.classList.contains('cs-bz')) { const te = cab.querySelector('.sl3-col.tease'); if (te) { const q = te.getBoundingClientRect(); return [q.left + q.width / 2 + Math.random() * 10, q.top + q.height / 2, 1.1, 1]; } look.f = !look.f; return [m.left + m.width / 2, look.f ? m.top : m.bottom, 1, 1]; } const c = cab.querySelector('.sl3-cell.win'); if (c && Math.random() < .8) { const q = c.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2, 1]; } return null; });
    kill = () => { dead = true; obs && obs.disconnect(); WA.delete(w); if (EC) EC.remove(); };
  }

  /* ================= Glücksrad „Muttertier“ ================= */
  let WE = null;
  function wheelReg(C) {
    C.PTR.claw = '<svg viewBox="0 0 40 70"><defs><linearGradient id="moC" x1="0" x2="1"><stop offset="0" stop-color="#6d5236"/><stop offset=".38" stop-color="#fffbe0"/><stop offset=".62" stop-color="#e3cd97"/><stop offset="1" stop-color="#5a3f28"/></linearGradient><radialGradient id="moD" cx=".38" cy=".28" r=".9"><stop offset="0" stop-color="#e59af0"/><stop offset=".45" stop-color="#8a3a98"/><stop offset="1" stop-color="#2a0a3c"/></radialGradient></defs><path d="M9 24Q8 50 21 69 33 48 31 24z" fill="url(#moC)"/><path d="M14 32q0 16 6 28" stroke="#fff" stroke-width="2" opacity=".6" fill="none"/><path d="M5 20Q2 2 20 2t15 18q1 12-6 13-4-5-9-1-6-4-10 2-5-2-5-14z" fill="url(#moD)"/><ellipse cx="14" cy="10" rx="5" ry="3" fill="#fff" opacity=".6" transform="rotate(-24 14 10)"/></svg>';
    C.W.monster = (w, SEG, fmt, P) => {
      vars(); const pd = .17, o = w * (1 + 2 * pd), V = SEG.map(v => C.lvl(v, P)), kq = Math.min(DP, 1.6), RE = [], n = 9; for (let i = 0; i < n; i++) { const a = (i + .5) / n * T2 - PI / 2, r = [.052, .036, .044][i % 3]; RE.push([.5 + Math.cos(a) * .562, .5 + Math.sin(a) * .562, r, i % 4]); }
      const back = once(`wmb${w}`, () => relief(o, o, kq, q => {
        const g = q.a, c = o / 2, R = w / 2; seed(23); const ring = (z, wd, h, m, ph) => { const f = t => { const a = t * T2, x = z + R * .022 * Math.sin(a * m + ph); return [c + Math.cos(a) * x, c + Math.sin(a) * x]; }, ww = t => wd * (1 + .15 * Math.sin(t * T2 * 17 + ph)); tent(g, f, ww, h, .5, 260, 8); return [f, ww]; };
        for (let i = 0; i < 18; i++) { const a = i / 18 * T2 + rn(-.06, .06), d = i % 2 ? 1 : -1, l = rn(.2, .3) * R, p = (r, b) => [c + Math.cos(a + b) * r, c + Math.sin(a + b) * r], f = curve([p(R * 1.0, 0), p(R + l * .45, d * .05), p(R + l * .85, d * .16), p(R + l * .8, d * .28), p(R + l * .55, d * .3)]), r = rn(.05, .068) * R, wd = t => r * (1 - t * .8); tent(g, f, wd, .12, .55, 40, 8); suck(g, q.d, f, wd, .12, .85, 6, .66); }
        ring(R * 1.045, R * .062, .2, 9, 0); ring(R * 1.06, R * .055, .26, 9, 2.1); const [f, ww] = ring(R * 1.05, R * .05, .33, 9, 4.2); suck(g, q.d, f, ww, 0, 1, 54, .78);
        for (const [x, y, r] of RE) dome(g, (x + pd) * w, (y + pd) * w, r * w * 1.45, .4, .5);
      }, { u: w * .24, amp: .036, glow: .85, ph: 4, nz: .5 }));
      const disc = once(`wmd${w}${P}`, () => { const c = mk(w, w), R = w / 2; paint('wmd', SKIN, c, { V, m: [P ? 1 : 0, 0, 0] }); const g = c.g; g.save(); g.translate(R, R); C.labels(g, SEG, R, fmt, { r: .712, size: .118, font: "'Luckiest Guy','Lilita One',sans-serif", draw: (g, s, z) => { g.strokeStyle = 'rgba(16,0,26,.95)'; g.lineWidth = z * .28; g.lineJoin = 'round'; g.strokeText(s, 0, 0); g.fillStyle = '#fffbe2'; g.fillText(s, 0, 0); } }); g.restore(); return c; });
      const top = once(`wmt${w}`, () => relief(w, w, kq, q => {
        const g = q.a, c = w / 2, R = w / 2; seed(41); for (let i = 0; i < 15; i++) { const a = i / 15 * T2, d = i % 2 ? 1 : -1, p = (r, b) => [c + Math.cos(a + b) * r * R, c + Math.sin(a + b) * r * R]; if (i % 3 === 0) { const [x, y] = p(.47, 0); tooth(q, x, y, a - PI / 2, R * .115, R * .036, .4); } else { const f = curve([p(.44, 0), p(.505, d * .03), p(.55, d * .1), p(.535, d * .17)]); tent(g, f, t => R * .034 * (1 - t * .7), .2, .5, 22, 7); } }
        const rg1 = (z, wd, h, ph) => { const f = t => { const a = t * T2, x = z * R + R * .01 * Math.sin(a * 8 + ph); return [c + Math.cos(a) * x, c + Math.sin(a) * x]; }; tent(g, f, t => wd * R * (1 + .16 * Math.sin(t * T2 * 13 + ph)), h, .52, 170, 8); }; rg1(.452, .034, .25, 0); rg1(.462, .03, .33, 3);
      }, { u: w * .2, amp: .034, glow: .7, ph: 7, nz: .5 }));
      return { pad: pd, back, disc, ptr: 'claw', mount(wrap, T) {
        const W0 = w * .455; if (!WE || WE.w0 !== w) { WE = mk(W0, W0, Math.min(DP, 1.7)); WE.w0 = w; } WE.className = 'cw-l'; WE.style.cssText = 'left:27.25%;top:27.25%;width:45.500%;height:45.500%;border-radius:50%'; T.append(WE); top.className = 'cw-l'; top.style.cssText = 'inset:0;width:100%;height:100%'; T.append(top);
        const R = document.createElement('div'); R.className = 'cw-l mo-re'; R.style.cssText = 'inset:0;width:100%;height:100%'; R.innerHTML = RE.map(([x, y, r, h]) => ball((x - r) * 100, (y - r) * 100, r * 200, h)).join(''); T.append(R);
        let A = [0, 0], AT = [0, 0], bl = 0, bt = 0, nx = 0, ex = 0, ro = 0, ti = 0, was = false;
        live(WE, 'mgo', EYE, (d = 0) => {
          const n = Date.now(), sp = C.spinning(); if (was && !sp) { bt = n + 150; AT = [0, .85]; nx = n + 1700; } was = sp; ex += ((sp ? 1 : 0) - ex) * Math.min(1, d * (sp ? 3 : 1.3)); ro += d * ex * 9; if (!sp) ro *= 1 - Math.min(1, d * .9);
          if (sp) AT = [Math.cos(n / 95) * .62, Math.sin(n / 95) * .62]; else if (n > nx && ti < n) { nx = n + 900 + Math.random() * 2600; AT = Math.random() < .35 ? [0, 0] : [Math.random() * 1.5 - .75, Math.random() * 1.2 - .55]; if (Math.random() < .5) bt = n + 170; }
          const k = Math.min(1, d * (sp ? 16 : 11)); A = [A[0] + (AT[0] - A[0]) * k, A[1] + (AT[1] - A[1]) * k]; bl += ((n < bt ? 1 : 0) - bl) * Math.min(1, d * 26); return { m: [A[0], A[1], bl], B: [ex, ro, sp ? -.03 + .03 * Math.sin(n / 60) : 0, 0], sp: 1 + ex * 2, hot: ti > n }; }, 30);
        if (!wrap._mo) { wrap._mo = 1; wrap.addEventListener('pointerdown', e => { const b = wrap.getBoundingClientRect(), dx = e.clientX - b.left - b.width / 2, dy = b.top + b.height / 2 - e.clientY, l = Math.max(b.width * .5, Math.hypot(dx, dy)); ti = Date.now() + 1500; AT = [dx / l, dy / l]; if (l <= b.width * .5 && Math.hypot(dx, dy) < b.width * .2) bt = Date.now() + 200; HT.classList.remove('zz'); }, { passive: true }); }
        watch(R, b => { const cx = b.left + b.width / 2, cy = b.top + b.height / 2; if (C.spinning()) { const a = Date.now() / 260; return [cx + Math.cos(a) * b.width, cy + Math.sin(a) * b.width, 1.1, 1]; } return Math.random() < .35 ? [cx, b.top + b.height * .1, 1] : null; });
      } };
    };
  }

  /* anmelden, sobald Slot bzw. Rad geladen sind (egal in welcher Reihenfolge) */
  let rs1 = 0, rw1 = 0; const reg = MONSTER.reg = () => {
    if (!rw1 && window.CSKIN) { rw1 = 1; wheelReg(window.CSKIN); }
    if (rs1 || !window.SLSKIN) return; rs1 = 1; X = window.SLSKIN; old = X.mount; slot(); X.mount = c => { if (X.cur === 'monster') { old && old(null); mount(c); } else { if (kill) { kill(); kill = null; } old && old(c); } };
  }; reg();
})();
