/* 27.12.2026: Looks im Profil – welcher Spielhintergrund und Slot-Look gerade aktiv ist und welche Slot-Looks man hat (eigenes und fremdes Profil).
   Fremdes Profil: zeigt den lebenden Hintergrund, den der Spieler gerade nutzt. Eigener Hintergrund wird dafür am Server gemerkt (/api/bg, nur bei Änderung). Startet auch das Weihnachtsgeschenk. */
(function () {
  const B = window.BETA, G = window.G, IC = window.CHIPI, D = window.CHIPD; if (!B || !IC || !D || !B.SKN) return;
  const $ = s => document.querySelector(s), esc = B.esc, CN = Object.fromEntries(D.cr.map(([k, n]) => [k, n])), OR = { m: 0, g: 1, e: 2, r: 3, u: 4, c: 5 };
  const bgName = k => (B.bgName && B.bgName(k)) || 'Standard';
  /* d = { bg, skin, own: [Looks], fr: { n, html } }, mine = eigenes Profil (antippbar) */
  B.looksHTML = (d, mine) => {
    const L = D.skins.filter(k => d.own.includes(k)).sort((a, b) => OR[D.skr[a]] - OR[D.skr[b]]), t = mine ? 'button type="button"' : 'div', e = mine ? 'button' : 'div';
    return `<div class="lo-a${d.fr ? ' tri' : ''}">${d.fr ? `<${t} class="lo-t" data-lo="fr"><small>Rahmen</small><span class="lo-f">${d.fr.html}</span><b>${esc(d.fr.n)}</b></${e}>` : ''}<${t} class="lo-t" data-lo="bg"><small>Hintergrund</small><span class="bg-o" data-bg="${esc(d.bg || 'std')}"><i></i></span><b>${esc(bgName(d.bg))}</b></${e}><${t} class="lo-t${d.skin ? ' r-' + D.skr[d.skin] : ''}" data-lo="sk"><small>Slot-Look</small>${IC.ico('sk:' + (d.skin || ''))}<b>${esc(B.SKN[d.skin || ''] || 'Standard')}</b></${e}>${d.wsk === undefined ? '' : [['wh', 'Glücksrad', d.wsk], ['gm', 'Automat', d.gsk]].map(([k, n, v]) => `<${t} class="lo-t${v ? ' r-' + D.csk[v] : ''}" data-lo="${k}"><small>${n}</small>${IC.ico(v || k + ':')}<b>${esc(B.CSN[v || k + ':'])}</b></${e}>`).join('')}</div>
      <div class="lo-h"><b>Slot-Looks</b><span>${L.length} / ${D.skins.length}</span></div>${L.length ? `<div class="lo-g">${L.map(k => `<div class="r-${D.skr[k]}${k === d.skin ? ' on' : ''}">${IC.ico('sk:' + k)}<b>${esc(B.SKN[k])}</b><small>${CN[D.skr[k]]}</small></div>`).join('')}</div>` : `<p class="lo-n">${mine ? 'Noch keine. Looks gibt es im Chip-Automaten.' : 'Noch keine'}</p>`}${d.wsk === undefined ? '' : (C => `<div class="lo-h two"><b>Rad und Automat</b><span>${C.length} / ${Object.keys(D.csk).length}</span></div>${C.length ? `<div class="lo-g">${C.map(k => `<div class="r-${D.csk[k]}${k === d.wsk || k === d.gsk ? ' on' : ''}">${IC.ico(k)}<b>${esc(B.CSN[k])}</b><small>${CN[D.csk[k]]}</small></div>`).join('')}</div>` : `<p class="lo-n">Noch keine</p>`}`)(Object.keys(D.csk || {}).filter(k => d.own.includes(k)).sort((a, b) => OR[D.csk[a]] - OR[D.csk[b]]))}`;
  };

  /* ---------- eigener Reiter „Looks“ ---------- */
  const pv = $('#v-profile'); let LV = null;
  const mine = () => { const S = (B.chip && B.chip()) || { own: [], skin: '' }; return { bg: B.bgNow || 'std', skin: S.skin || '', own: S.own, fr: B.myFrame && B.myFrame(), ...(S.cs ? { wsk: S.wsk || '', gsk: S.gsk || '' } : {}) }; };
  function draw() { if (!LV || pv.dataset.pf !== 'l') return; const h = B.looksHTML(mine(), true); if (LV._h !== h) { LV._h = h; LV.innerHTML = h; } }
  function tab() {
    const s = $('#pfSeg'); if (!s || s.querySelector('[data-pf="l"]') || !s.dataset.lk) return; s.querySelector('[data-pf="s"]').insertAdjacentHTML('beforebegin', '<button type="button" data-pf="l" aria-selected="false">Looks</button>'); s.classList.add('five');
    LV = document.createElement('div'); LV.id = 'pfLooks'; pv.appendChild(LV); s.addEventListener('click', e => { if (e.target.closest('[data-pf]')) [0, 900].forEach(t => setTimeout(draw, t)); }); addEventListener('click', e => { if (e.target.closest('#frSheet [data-fr]')) [400, 1500].forEach(t => setTimeout(draw, t)); }, true);
    LV.addEventListener('click', e => { const b = e.target.closest('[data-lo]'); if (!b) return; SFX.play('tap'); if (/^(sk|wh|gm)$/.test(b.dataset.lo)) { B.openSkins(b.dataset.lo); return; } if (b.dataset.lo === 'fr') { B.openFrames(); return; } const x = $('#bgSet'), q = B.sheet('bgSheet'); if (x && x.parentNode !== q.body) q.body.appendChild(x); q.hidden = false; });
  }
  new MutationObserver(tab).observe(pv, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-lk'] }); tab();
  const c0 = B.onChipState; B.onChipState = () => { c0 && c0(); draw(); };
  /* aktiven Hintergrund merken, damit andere ihn im Profil sehen: erst wenn er 6 s gleich geblieben ist, und nur wenn er sich geändert hat */
  const BK = 'tcg.bgS'; let bt = 0; B.onBg = v => { draw(); clearTimeout(bt); bt = setTimeout(() => { const w = B.bgNow; if (!G.S || !B.chip || !B.chip()) { B.onBg(w); return; } const id = `${G.S.name}|${w}`; let o = ''; try { o = localStorage.getItem(BK) || ''; } catch { /* egal */ } if (o === id || (!o.startsWith(G.S.name + '|') && w === 'std')) return; API.post('/api/bg', { k: w }).then(() => { try { localStorage.setItem(BK, id); } catch { /* egal */ } }).catch(() => {}); }, 6000); };
  if (B.bgNow) B.onBg(B.bgNow);

  /* ---------- fremdes Profil ---------- */
  let off = null; const SH = $('#profSheet'), PN = SH && SH.querySelector('.panel'), clear = () => { if (off) { off(); off = null; } if (PN) { PN.classList.remove('has-bg'); SH.querySelectorAll('.ps-bg').forEach(x => x.remove()); } };
  window.PROF_VIEW = async (p, body) => {
    clear(); if (!p.looks) return; const rest = [...body.children].filter(x => !x.classList.contains('ph-head') && !x.classList.contains('ps-acts')), A = document.createElement('div'), L = document.createElement('div'); A.className = 'ps-a'; L.className = 'ps-l'; L.hidden = true; L.innerHTML = B.looksHTML({ ...p.looks, fr: B.frameOf && B.frameOf(p.name) });
    const sg = document.createElement('div'); sg.className = 'seg ps-seg'; sg.innerHTML = '<button type="button" data-pl="a" aria-selected="true">Profil</button><button type="button" data-pl="l" aria-selected="false">Looks</button>'; body.append(sg, A, L); A.append(...rest);
    sg.addEventListener('click', e => { const b = e.target.closest('[data-pl]'); if (!b) return; SFX.play('tap'); sg.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x === b)); A.hidden = b.dataset.pl !== 'a'; L.hidden = !A.hidden; });
    const k = p.looks.bg; if (!k || k === 'std' || !PN) return; await B.lazy(['bgfx', 'lkbg', ...(/^(roulette|lava|kaleido|blutmond)$/.test(k) ? ['chipbg'] : [])]); if (SH.hidden || !window.BGFX || !BGFX.into || !body.contains(A)) return;
    await new Promise(r => setTimeout(r, 60)); PN.getAnimations().forEach(x => { try { x.finish(); } catch { /* egal */ } }); if (SH.hidden || !body.contains(A)) return; // Fenster steht, dann ausmessen
    const w = document.createElement('div'); w.className = 'ps-bg'; w.style.cssText = `left:${PN.offsetLeft}px;top:${PN.offsetTop}px;width:${PN.offsetWidth}px;height:${PN.offsetHeight}px;border-radius:${getComputedStyle(PN).borderRadius}`; SH.insertBefore(w, PN); off = BGFX.into(w, k); if (off) PN.classList.add('has-bg'); else w.remove();
  };
  if (SH) new MutationObserver(() => { if (SH.hidden) clear(); }).observe(SH, { attributes: true, attributeFilter: ['hidden'] });

  /* ---------- Weihnachtsgeschenk (einmal je Spieler, die Führung wartet darauf) ---------- */
  B.giftP = (async () => { for (let i = 0; i < 60 && !B.flagsP; i++) await new Promise(r => setTimeout(r, 250)); const f = await (B.flagsP || Promise.resolve(null)); if (!f || !f.gift) return; await B.lazy(['xgift']); if (window.XGIFT) await XGIFT(); })().catch(() => {});
  /* 27.12.2026: die 1 Mio Bronze aus dem Geschenk kommt, sobald Level 10 erreicht ist (beim Öffnen oder beim Aufstieg, siehe econ.js lvUp) */
  let mioB = 0; B.xgMio = async () => { if (mioB) return; mioB = 1; await B.giftP; const f = await (B.flagsP || Promise.resolve(null)); if (!f || f.mio === undefined) return; const r = await API.post('/api/xgift/mio', {}).catch(() => null); if (!r) { mioB = 0; return; } B.setCoins(r.coins); SFX.play('god'); G.toast('Level 10 geschafft: 1 Mio Bronze vom Weihnachtsgeschenk'); };
  (async () => { await B.giftP; const f = await (B.flagsP || Promise.resolve(null)); if (f && f.mio) B.xgMio(); })();
  /* 27.12.2026: Starthilfe für neue Spieler – 7 Tage lang je 10 Packs, kommt beim ersten Öffnen am Tag von selbst */
  (async () => { await B.giftP; const f = await (B.flagsP || Promise.resolve(null)); if (!f || !f.start) return; const r = await API.post('/api/start', {}).catch(() => null); if (!r) return; G.setMe(r.me); G.renderHome(); B.refreshAll && B.refreshAll();
    for (let i = 0; i < 300 && (document.hidden || $('#splash') || document.documentElement.classList.contains('tour-on') || [...document.querySelectorAll('.sheet')].some(x => !x.hidden)); i++) await new Promise(q => setTimeout(q, 1000)); SFX.play('reveal3'); G.toast(`Startgeschenk ${r.day} von ${r.days}: ${r.packs} Packs`); })().catch(() => {});
})();
