/* 27.12.2026: gemeinsamer, unsichtbarer WebGL-Zeichner für Rad-, Automaten- und Monster-Skins (ein Kontext für alles).
   paint() rechnet ein Bild einmal aus, once() merkt es sich, live() lässt ein kleines Bild laufen – gedrosselt und nur solange man es sieht. */
(function () {
  const B = window.BETA, HT = document.documentElement, T2 = Math.PI * 2, DP = Math.min(2, window.devicePixelRatio || 1);
  const mk = (w, h, k = DP) => { const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w * k)); c.height = Math.max(2, Math.round(h * k)); const g = c.getContext('2d'); g.scale(k, k); c.g = g; return c; };
  let rs = 1; const seed = n => { rs = n; }, rn = (a = 0, b = 1) => { rs = (rs * 16807) % 2147483647; return a + (b - a) * (rs / 2147483647); };
  const rg = (g, x, y, r0, r1, ...s) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); s.forEach(([p, c]) => q.addColorStop(p, c)); return q; }, lg = (g, x0, y0, x1, y1, ...s) => { const q = g.createLinearGradient(x0, y0, x1, y1); s.forEach(([p, c]) => q.addColorStop(p, c)); return q; };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); };

  /* ================= WebGL-Zeichner (einer für alles) ================= */
  const HEAD = `precision highp float;uniform vec2 r;uniform float t;uniform vec4 B;uniform vec3 m;uniform float V[21];uniform sampler2D S;
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
float fb3(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float bx(vec2 p,vec2 b,float q){vec2 d=abs(p)-b+q;return length(max(d,0.))+min(max(d.x,d.y),0.)-q;}
float dm(float d,float w){float k=clamp(-d/w,0.,1.);return w*sqrt(max(0.,1.-(1.-k)*(1.-k)));}
float smx(float a,float b,float k){float h=clamp(.5+.5*(a-b)/k,0.,1.);return mix(b,a,h)+k*h*(1.-h);}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,c=b-a;return length(q-c*clamp(dot(q,c)/dot(c,c),0.,1.));}
vec3 env(vec3 n){float y=n.y*.5+.5;vec3 c=mix(vec3(.06,.05,.07),vec3(.82,.88,.98),smoothstep(.3,.8,y));c+=1.7*exp(-pow((n.x*.75-n.y*.65+.62)*6.5,2.));c+=.5*exp(-pow((n.x-.55)*7.,2.));c+=.25*exp(-pow((n.y+.55)*8.,2.))*vec3(1.,.8,.6);return c;}
vec3 brass=vec3(1.,.72,.3),copp=vec3(1.,.5,.3),stel=vec3(.72,.78,.88);
`;
  let GL = null, PR = {};
  function gl() {
    if (GL) return GL.isContextLost() ? null : GL; const c = document.createElement('canvas'); GL = c.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false, depth: false, stencil: false }); if (!GL) return null;
    c.addEventListener('webglcontextlost', () => { GL = null; PR = {}; tex.o = null; IMG.clear(); }); GL.bindBuffer(GL.ARRAY_BUFFER, GL.createBuffer()); GL.bufferData(GL.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), GL.STATIC_DRAW); return GL;
  }
  function prog(k, src) {
    const g = gl(); if (!g) return null; if (PR[k]) return PR[k]; const sh = (y, s) => { const o = g.createShader(y); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(k + ': ' + g.getShaderInfoLog(o)); return o; };
    const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, HEAD + src)); g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(k + ' link'); const U = n => g.getUniformLocation(p, n); return (PR[k] = { p, S: U('S'), r: U('r'), t: U('t'), B: U('B'), m: U('m'), V: U('V') });
  }
  /* Höhenkarte als Textur: { d: Uint8Array RGBA, w, h } */
  function tex(g, t, loc) { const o = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, o); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, t.w, t.h, 0, g.RGBA, g.UNSIGNED_BYTE, t.d); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.NEAREST], [g.TEXTURE_MAG_FILTER, g.NEAREST], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); g.uniform1i(loc, 0); if (tex.o) g.deleteTexture(tex.o); tex.o = o; }
  /* zeichnet Programm k in das 2D-Ziel (Größe des Ziels in echten Pixeln) */
  function paint(k, src, cv, u = {}) {
    let q; try { q = prog(k, src); } catch (e) { console.warn('Skin', e.message); return false; } if (!q) return false; const g = GL, w = cv.width, h = cv.height, c = g.canvas; if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
    g.viewport(0, 0, w, h); g.useProgram(q.p); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.uniform2f(q.r, w, h); g.uniform1f(q.t, u.t || 0); if (q.B) g.uniform4fv(q.B, u.B || [0, 0, 0, 0]); if (q.m) g.uniform3fv(q.m, u.m || [0, 0, 0]); if (q.V) g.uniform1fv(q.V, u.V || new Array(21).fill(0)); if (q.S && u.tex) tex(g, u.tex, q.S);
    g.drawArrays(g.TRIANGLES, 0, 3); const x = cv.g; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); if (!u.over) x.clearRect(0, 0, w, h); x.drawImage(c, 0, c.height - h, w, h, 0, 0, w, h); x.restore(); return true;
  }
  const IMG = new Map(), once = (k, f) => { let v = IMG.get(k); if (!v) { v = f(); IMG.set(k, v); if (IMG.size > 80) IMG.delete(IMG.keys().next().value); } return v; };
  /* laufende Bilder: hält an, wenn nicht sichtbar, im Ruhemodus oder in der Übersicht */
  function live(cv, k, src, u, fps = 30) {
    if (cv.on) return cv; cv.on = 1; let last = 0, T = 20 + Math.random() * 40; const q = window.FXQ > 0 && window.FXQ < 3 ? window.FXQ : 3, gap = 1000 / (q >= 3 ? fps : 20) - 4; paint(k, src, cv, { ...u(), t: T });
    /* 27.12.2026: zwischen zwei Bildern schläft die Schleife (vorher lief sie bei jedem Bildschirm-Takt an). In Ruhe 24, beim Drehen oder Anfassen bis zu 30 Bilder/s, unsichtbar nur alle 0,4 s nachsehen */
    let busy = 0; const nx = ms => setTimeout(() => requestAnimationFrame(f), ms), f = now => { if (!cv.isConnected) { cv.on = 0; return; } if (document.hidden || !cv.offsetParent || (HT.classList.contains('zz') && !B.hold)) { last = 0; nx(400); return; } const d = last ? Math.min(.1, (now - last) / 1000) : .04; last = now; const U = u(d); T += d * (U.sp || 1); busy = (U.sp || 1) > 1.04 || U.hot; paint(k, src, cv, { ...U, t: T }); nx((busy ? gap : Math.max(gap, 41)) - 9); };
    nx(30); return cv;
  }

  window.GLK = { mk, seed, rn, rg, lg, rr, disc, paint, once, live, clear: () => IMG.clear(), ok: () => !!gl(), T2, DP };
})();
