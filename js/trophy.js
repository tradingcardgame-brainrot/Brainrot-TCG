/* Trophäen: kleine 2,5D-Pokale mit Material je Stufe, Glanz, Glitzer und Kippen (wie die Karten).
   window.TROPHY = { html(t, size), mount(root), open(t) } */
(function () {
  const T = window.TCG;
  /* Stufen 1–10 und Spezial (11) */
  const MAT = ['locked', 'pappe', 'bronze', 'silber', 'titan', 'gold', 'rose', 'chrom', 'rainbow', 'shiny', 'iced', 'freak'];
  const TNAME = ['Noch keine', 'Pappe', 'Bronze', 'Silber', 'Titan', 'Gold', 'Roségold', 'Chrom', 'Rainbow', 'Shiny', 'Iced out', 'Freakmaster'];
  const INFO = {
    age: 'Steigt alle 3 Monate, die dein Account besteht.',
    cards: 'Steigt alle 500 gezogenen Karten.',
    trades: 'Steigt alle 10 abgeschlossenen Tausche.',
slot: 'So viel hast du am Slot gesetzt.',
    ratio: 'Gewinne im Casino geteilt durch Ausgaben. Ab 100 % bist du im Plus. Sinkt der Wert, sinkt auch die Trophäe.',
    chips: 'So viele Chips hast du eingeworfen.',
    level: 'So weit bist du im XP-Tree.',
    rarity: 'So seltene Sachen hast du aus Chips gezogen.',
    freakmaster: 'Einzigartig. Nur der Admin besitzt diese Trophäe.'
  };
  const ICON = {
    age: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zm1 4v4.6l3.4 2-1 1.7L11 13.2V7.5z"/>',
    cards: '<path d="M6 4.5h8.5a1.5 1.5 0 0 1 1.5 1.5v12.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 6 4.5zm11.5 2.2 2 .6a1.5 1.5 0 0 1 1 1.8l-3 10.9z"/>',
    trades: '<path d="M7 4 2.5 8.5 7 13v-3h9V7H7zm10 7v3H8v3h9v3l4.5-4.5z"/>',
slot: '<path d="M4 4h16v16H4zm2.500 3v10h11V7zM8.500 8.500h7v1.800L12.300 16H9.900l3-5.400H8.500z" fill-rule="evenodd"/>',
    ratio: '<path d="M3 16.500 9 10l4 3.700 4.700-5.200H14V6h8v8h-2.500v-3.600L13.200 17.400 9.100 13.600 4.900 18.300z"/>',
    chips: '<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm-1.300 2.200h2.600V8h-2.600zm0 10.800h2.600v2.800h-2.600zM5.200 10.700H8v2.600H5.200zm10.800 0h2.800v2.600H16zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z" fill-rule="evenodd"/>',
    level: '<path d="M4 20v-5h4v5zm6 0V10h4v10zm6 0V4h4v16z"/>',
    rarity: '<path d="M7 4h10l4.500 6L12 21 2.500 10zm1.300 2.200L5.700 9.700H9zm2.600 0L11 9.700h2l-1.900-3.500zm4.800 0L15 9.700h3.300zM9.200 11.700H6.400l4.200 4.900zm1.900 0 .9 5 .9-5zm3.700 0-1.400 4.900 4.200-4.900z"/>',
    freakmaster: '<path d="M3 18h18l-1.6-10.5-4.7 4L12 4.5l-2.7 7-4.7-4zM3.5 19.5h17v2h-17z"/>'
  };
  /* Farbverläufe einmal ins Dokument */
  function defs() {
    if (document.getElementById('troDefs')) return;
    const g = (id, stops, x2 = 1, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
    const svg = `<svg id="troDefs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      ${g('m-locked', [[0, '#3a3a4a'], [.5, '#252533'], [1, '#14141c']])}
      ${g('m-pappe', [[0, '#d9b27c'], [.45, '#b8894f'], [.7, '#9a6d3a'], [1, '#6e4a22']])}
      ${g('m-bronze', [[0, '#ffd2a1'], [.25, '#d58a4a'], [.5, '#9a5424'], [.75, '#e0a06a'], [1, '#6a3414']])}
      ${g('m-silber', [[0, '#ffffff'], [.25, '#c9d0dc'], [.5, '#8a93a6'], [.75, '#e8edf5'], [1, '#6c7488']])}
      ${g('m-titan', [[0, '#c8d6e6'], [.3, '#6f8196'], [.55, '#3c4a5c'], [.8, '#9fb2c7'], [1, '#283444']])}
      ${g('m-gold', [[0, '#fff4c0'], [.25, '#f2c14e'], [.5, '#b07a12'], [.75, '#ffe08a'], [1, '#7a4f06']])}
      ${g('m-rose', [[0, '#ffe2dc'], [.25, '#e8a597'], [.5, '#b86d61'], [.75, '#f6c3b7'], [1, '#7f3f37']])}
      ${g('m-chrom', [[0, '#ffffff'], [.18, '#5a6170'], [.32, '#f4f7ff'], [.5, '#1d222c'], [.66, '#dfe6f5'], [.82, '#4a5160'], [1, '#ffffff']], 0, 1)}
      ${g('m-rainbow', [[0, '#ff6fae'], [.2, '#ffd36b'], [.4, '#6dffb0'], [.6, '#5fd2ff'], [.8, '#9b7bff'], [1, '#ff7ae6']])}
      ${g('m-shiny', [[0, '#fff6ff'], [.2, '#ffc3ec'], [.4, '#c9f6ff'], [.6, '#fff3b8'], [.8, '#d9c8ff'], [1, '#ffffff']])}
      ${g('m-iced', [[0, '#ffffff'], [.2, '#dff4ff'], [.4, '#a9c8e6'], [.55, '#ffffff'], [.75, '#bcd7f0'], [1, '#eaf6ff']])}
      ${g('m-freak', [[0, '#fff1a8'], [.18, '#ffb347'], [.36, '#ff6fae'], [.54, '#9b7bff'], [.72, '#5fd2ff'], [.9, '#ffe08a'], [1, '#fff6d0']])}
      ${g('m-shadow', [[0, 'rgba(0,0,0,.0)'], [1, 'rgba(0,0,0,.55)']], 0, 1)}
    </defs></svg>`;
    document.body.insertAdjacentHTML('afterbegin', svg);
  }

  /* Pokal-Form (viewBox 0 0 100 130) */
  const CUP = 'M22 8h56v32c0 15-11 26-23 27v8h-10v-8c-12-1-23-12-23-27z';
  const HANDLES = 'M22 16H11c-1 0-2 1-2 2 0 12 6 21 16 24M78 16h11c1 0 2 1 2 2 0 12-6 21-16 24';
  const BASE = 'M40 75h20l3 10H37zM30 85h40l4 14H26zM22 99h56v10a3 3 0 0 1-3 3H25a3 3 0 0 1-3-3z';
  /* Silhouette als Maske für Glanz und Glitzer */
  const SIL = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 130'><path d='${HANDLES}' fill='none' stroke='#000' stroke-width='6' stroke-linecap='round'/><path d='${CUP}'/><path d='${BASE}'/></svg>`;
  const MASK = `url('data:image/svg+xml,${encodeURIComponent(SIL).replace(/'/g, '%27')}')`;
  function html(t, size = 'sm') {
    defs();
    const tier = t.tier || 0, m = MAT[tier] || 'locked';
    const fill = `url(#m-${m})`;
    const icon = ICON[t.k] || ICON.cards;
    return `<button class="tro tro-${size} mat-${m} ${t.soon ? 'soon' : ''} ${t.special ? 'special' : ''}" type="button" data-tk="${t.k}" aria-label="${T.esc(t.n)}: ${TNAME[tier]}">
      <span class="tro-rot">
        <span class="tro-aura"></span>
        <svg class="tro-depth" viewBox="0 0 100 130" aria-hidden="true"><path d="${HANDLES}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="7" stroke-linecap="round"/><path d="${CUP}" fill="#000" fill-opacity=".55"/><path d="${BASE}" fill="#000" fill-opacity=".55"/></svg>
        <svg class="tro-body" viewBox="0 0 100 130" aria-hidden="true">
          <path d="${HANDLES}" fill="none" stroke="${fill}" stroke-width="6" stroke-linecap="round"/>
          <path d="${BASE}" fill="${fill}"/><path d="M22 99h56v4H22z" fill="#fff" fill-opacity=".25"/>
          <path d="${CUP}" fill="${fill}"/>
          <path d="M28 12c0 14 1 26 8 36" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
          <path d="M22 8h56v4H22z" fill="#fff" fill-opacity=".35"/>
        </svg>
        <span class="tro-tex" style="-webkit-mask-image:${MASK};mask-image:${MASK}"></span>
        <span class="tro-shine" style="-webkit-mask-image:${MASK};mask-image:${MASK}"></span>
        <span class="tro-emblem"><svg viewBox="0 0 24 24" aria-hidden="true">${tier ? icon : '<path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v10h-13V10zm2 0h6V7a3 3 0 0 0-6 0z"/>'}</svg></span>
        ${tier >= 9 ? `<span class="tro-stars">${stars(t.k, tier >= 10 ? 14 : 8)}</span>` : ''}
      </span>
      ${size === 'sm' ? `<span class="tro-l">${t.special ? 'Unikat' : tier ? TNAME[tier] : t.soon ? 'Bald' : '—'}</span><span class="tro-c">${T.esc(t.n)}</span>` : ''}
    </button>`;
  }
  function stars(seed, n) {
    let h = '', r = [...String(seed)].reduce((a, c) => a + c.charCodeAt(0), 7);
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) h += `<i style="left:${(14 + rnd() * 72).toFixed(1)}%;top:${(6 + rnd() * 80).toFixed(1)}%;--d:${(-rnd() * 2.4).toFixed(2)}s;--s:${(.6 + rnd() * .9).toFixed(2)}"></i>`;
    return h;
  }
  function mount(root) { root.querySelectorAll('.tro').forEach(el => { if (!el._t) T.tilt(el, { idle: !window.TILT_SLEEP, strength: .9 }); }); } // ab 1.23 (Test): in der Liste nur beim Antippen bewegen

  const num = v => (v >= 1e6 && window.BETA && BETA.pf ? BETA.pf(v) : Number(v || 0).toLocaleString('de-DE'));
  /* Groß ansehen */
  function open(t) {
    let sh = document.getElementById('troSheet');
    if (!sh) {
      document.body.insertAdjacentHTML('beforeend', `<div class="sheet" id="troSheet" hidden><div class="scrim" data-close></div>
        <div class="panel tro-panel" role="dialog" aria-modal="true" aria-labelledby="troName"><button class="x" type="button" data-close aria-label="Schließen">×</button><div id="troBody"></div></div></div>`);
      sh = document.getElementById('troSheet');
      sh.addEventListener('click', e => { if (e.target.closest('[data-close]')) sh.hidden = true; });
    }
    const tier = t.tier || 0;
    let prog = '';
    if (t.special) prog = '<p class="tro-desc">Rainbow · Gold · Iced out</p>';
    else if (t.soon) prog = '<p class="tro-desc">Noch nicht verfügbar</p>';
    else if (t.wait) prog = `<div class="tro-prog"><b style="width:${Math.min(100, t.value / t.wait * 100).toFixed(1)}%"></b></div><p class="tro-desc">Zählt ab ${num(t.wait)} Bronze Einsatz im Casino<br>${num(t.value)} / ${num(t.wait)}</p>`; // 27.12.2026: Loser-Winner braucht erst etwas Einsatz
    else if (t.next) { const prev = t.prev != null ? t.prev : t.next / (tier + 1) * tier, pct = Math.max(0, Math.min(100, (t.value - prev) / (t.next - prev) * 100));
      prog = `<div class="tro-prog"><b style="width:${pct.toFixed(1)}%"></b></div><p class="tro-desc">${num(t.value)} / ${num(t.next)} ${t.unit} bis <strong>${TNAME[tier + 1]}</strong></p>`; }
    else prog = `<p class="tro-desc">Höchste Stufe erreicht · ${num(t.value)} ${t.unit}</p>`;
    document.getElementById('troBody').innerHTML = `<div class="tro-stage">${html(t, 'lg')}</div>
      <h3 id="troName">${T.esc(t.n)}</h3><p class="tro-tier mat-${MAT[tier]}">${t.special ? 'Unikat' : TNAME[tier]}</p>${prog}<p class="tro-info">${INFO[t.k] || ''}</p>`;
    sh.hidden = false;
    const el = sh.querySelector('.tro'); T.tilt(el, { idle: true, strength: 1 });
    if (window.SFX && tier >= 5) SFX.play('reveal2');
  }
  window.TROPHY = { html, mount, open, TNAME };
})();
