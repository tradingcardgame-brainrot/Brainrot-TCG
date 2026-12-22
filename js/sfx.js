/* Sounddesign per Web Audio. Jeder Sound lässt sich durch eine Datei ersetzen:
   einfach z. B. sounds/tear.mp3 hochladen – wird automatisch statt des erzeugten Sounds genutzt.
   Namen: tap, tick, tear, whoosh, flip, reveal1 … reveal4, riser, impact, fanfare, god, swipe */
(function () {
  let ctx = null, out = null, nbuf = null, enabled = true, ecoZ = 0;
  const files = {};
  const NAMES = ['tap', 'tick', 'tear', 'whoosh', 'flip', 'swipe', 'reveal1', 'reveal2', 'reveal3', 'reveal4', 'riser', 'impact', 'fanfare', 'god'];

  function ac() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
      ctx = new A();
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      out = ctx.createGain(); out.gain.value = .8; out.connect(comp); comp.connect(ctx.destination);
      const len = ctx.sampleRate * 2; nbuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = nbuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      /* 22.12.2026: fehlende Dateien nur 1× am Tag suchen (vorher bei jedem Start ~17 vergebliche Anfragen) */
      const day = new Date().toDateString(); let miss = []; try { const m = JSON.parse(localStorage.getItem('tcg.snd') || '{}'); if (m.d === day) miss = m.miss || []; } catch { /* egal */ }
      const no = n => { if (!miss.includes(n)) { miss.push(n); try { localStorage.setItem('tcg.snd', JSON.stringify({ d: day, miss })); } catch { /* egal */ } } return null; };
      NAMES.filter(n => !miss.includes(n)).forEach(n => fetch(`sounds/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : r.status === 404 ? no(n) : null).then(b => b && ctx.decodeAudioData(b, buf => files[n] = buf, () => {})).catch(() => {}));
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const now = () => ctx.currentTime;
  function env(g, t, a, peak, rel, hold = 0) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
  }
  function tone(f, { type = 'sine', t = 0, a = .005, hold = 0, rel = .3, gain = .25, to = null, glide = .2, pan = 0 } = {}) {
    const c = ctx, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null, s = now() + t;
    o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + glide);
    env(g, s, a, gain, rel, hold); o.connect(g);
    if (p) { p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out);
    o.start(s); o.stop(s + a + hold + rel + .05);
  }
  function noise({ t = 0, a = .005, hold = 0, rel = .2, gain = .3, type = 'bandpass', f = 2000, to = null, glide = .3, q = 1 } = {}) {
    const c = ctx, src = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), s = now() + t;
    src.buffer = nbuf; src.loop = true; fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f, s); if (to) fl.frequency.exponentialRampToValueAtTime(to, s + glide);
    env(g, s, a, gain, rel, hold); src.connect(fl); fl.connect(g); g.connect(out);
    src.start(s, Math.random()); src.stop(s + a + hold + rel + .05);
  }
  const bell = (f, t, gain = .16, rel = 1.6) => { [1, 2.756, 5.404].forEach((m, i) => tone(f * m, { t, gain: gain / (i + 1), rel: rel / (i * .6 + 1), a: .004 })); };
  const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);

  const S = {
    tap() { tone(1400, { gain: .08, rel: .05, type: 'triangle' }); },
    tick(p = 0) { noise({ f: 2500 + p * 4500, q: 4, gain: .06 + Math.random() * .05, rel: .025 }); },
    tear() {
      noise({ f: 1200, to: 7000, glide: .32, q: 1.4, gain: .5, hold: .18, rel: .16, type: 'bandpass' });
      noise({ f: 5000, q: 2, gain: .18, rel: .5, t: .05, type: 'highpass' });
      tone(110, { to: 46, glide: .3, gain: .5, rel: .35, type: 'sine', t: .02 });
    },
    whoosh() { noise({ f: 300, to: 2600, glide: .28, q: .9, gain: .3, hold: .05, rel: .22, type: 'bandpass' }); },
    swipe() { noise({ f: 900, to: 4000, glide: .18, q: .8, gain: .2, rel: .18 }); },
    flip() { noise({ f: 3500, q: 1.5, gain: .14, rel: .07 }); tone(520, { to: 880, glide: .08, gain: .06, rel: .1, type: 'triangle' }); },
    reveal1() { [76, 79].forEach((n, i) => tone(NOTE(n), { t: i * .07, gain: .1, rel: .5, type: 'triangle' })); },
    reveal2() { [72, 76, 79, 84].forEach((n, i) => bell(NOTE(n), i * .07, .12, 1.4)); noise({ f: 8000, q: .7, gain: .05, rel: .9, type: 'highpass', t: .1 }); },
    reveal3() {
      [72, 76, 79, 83, 86, 91].forEach((n, i) => bell(NOTE(n), i * .06, .13, 1.8));
      [60, 64, 67].forEach(n => tone(NOTE(n), { type: 'sawtooth', gain: .025, a: .2, hold: .5, rel: 1.2 }));
      noise({ f: 9000, q: .7, gain: .07, rel: 1.4, type: 'highpass', t: .15 });
    },
    reveal4() { S.impact(); setTimeout(S.fanfare, 120); },
    riser(d = 1.5) {
      noise({ f: 300, to: 9000, glide: d, q: 1.2, gain: .32, a: d * .9, rel: .12, type: 'bandpass' });
      tone(110, { to: 880, glide: d, type: 'sawtooth', gain: .05, a: d * .9, rel: .1 });
      tone(220, { to: 1760, glide: d, type: 'sine', gain: .08, a: d * .9, rel: .1 });
    },
    impact() {
      tone(70, { to: 32, glide: .5, gain: .9, rel: .9, type: 'sine' });
      noise({ f: 180, q: .7, gain: .55, rel: .6, type: 'lowpass' });
      noise({ f: 6000, q: .6, gain: .25, rel: 1.4, type: 'highpass', t: .02 });
    },
    fanfare() {
      const ch = [[60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79], [72, 76, 79, 84, 88]];
      ch.forEach((c, i) => c.forEach(n => tone(NOTE(n), { t: i * .16, type: 'sawtooth', gain: .035, a: .02, hold: i === 3 ? .6 : .08, rel: i === 3 ? 1.6 : .2 })));
      [84, 88, 91, 96, 100, 103].forEach((n, i) => bell(NOTE(n), .5 + i * .05, .1, 2.2));
    },
    god() {
      S.impact();
      [48, 55, 60, 64, 67, 72].forEach((n, i) => tone(NOTE(n), { type: 'sawtooth', gain: .03, a: .4, hold: 1.2, rel: 2, t: i * .03 }));
      [84, 88, 91, 96, 100, 103, 108].forEach((n, i) => bell(NOTE(n), .3 + i * .08, .11, 2.6));
    }
  };


  /* iPhone: Ton bei der ersten Berührung freischalten und den Stummschalter umgehen
     (Web-Audio wäre sonst bei stummgeschaltetem iPhone komplett still) */
  let unlocked = false, keepAlive = null;
  function silentWav() {
    const n = 4410, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, t) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 44100, true); v.setUint32(28, 88200, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  }
  /* ECO: Audio-Chip (und die stille Dauerschleife älterer iPhones) nach 6 s Stille schlafen legen – spart Akku */
  function ecoNap() { if (!window.ECO) return; clearTimeout(ecoZ); ecoZ = setTimeout(() => { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); try { keepAlive && keepAlive.pause(); } catch (e) {} }, 6000); }
  function unlock() {
    if (!enabled) return; // Ton aus: Audio gar nicht starten, damit Spotify & Co. weiterlaufen (Test Admin)
    if (unlocked) { if (window.ECO) { try { keepAlive && keepAlive.paused && keepAlive.play().catch(() => {}); } catch (e) {} ecoNap(); } else if (ctx && ctx.state !== 'running') ctx.resume(); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    const c = ac(); if (!c) return;
    try { const b = c.createBuffer(1, 1, 22050), src = c.createBufferSource(); src.buffer = b; src.connect(c.destination); src.start(0); } catch (e) {}
    if (!navigator.audioSession) {
      try { keepAlive = new Audio(silentWav()); keepAlive.loop = true; keepAlive.setAttribute('playsinline', ''); keepAlive.play().catch(() => {}); } catch (e) {}
    }
    c.resume && c.resume().then(() => { unlocked = c.state === 'running'; }).catch(() => {});
  }
  ['touchend', 'pointerdown', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, unlock, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); });

  window.SFX = {
    unlock() { unlock(); },
    set on(v) { enabled = v;
      if (!v) { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {} if (keepAlive) { keepAlive.pause(); keepAlive = null; } if (ctx) ctx.suspend().catch(() => {}); unlocked = false; }
      else unlock(); }, get on() { return enabled; },
    play(name, ...args) {
      if (!enabled) return; if (!ac()) return; if (ctx.state !== 'running') ctx.resume().catch(() => {});
      ecoNap();
      if (files[name]) { const s = ctx.createBufferSource(); s.buffer = files[name]; s.connect(out); s.start(); return; }
      try { S[name] && S[name](...args); } catch (e) { /* Ton darf das Spiel nie stoppen */ }
    }
  };
})();
