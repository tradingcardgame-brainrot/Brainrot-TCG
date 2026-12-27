/* 27.12.2026: Weihnachtsgeschenk für alle: 1 „Bronze-Träne“ + 1 Mio Bronze + 1 zufälliger Slot-Look (95 % episch, 5 % legendär, 0,01 % mythisch). Der Server würfelt und gibt es genau einmal (/api/xgift). */
(function () {
  const B = window.BETA, D = window.CHIPD, IC = window.CHIPI, H = document.documentElement, wait = ms => new Promise(r => setTimeout(r, ms)), $ = s => document.querySelector(s), esc = B.esc, CN = Object.fromEntries(D.cr.map(([k, n]) => [k, n]));
  const free = () => !(document.hidden || [...document.querySelectorAll('.sheet,.cwin')].some(x => !x.hidden) || !$('#op').hidden || ($('#gift') && !$('#gift').hidden) || $('#feR') || ($('#login') && !$('#login').hidden) || H.dataset.view !== 'home' || $('#splash'));
  window.XGIFT = async () => {
    await wait(1200); for (let i = 0; i < 400 && !free(); i++) await wait(1000); if (!free()) return;
    document.body.insertAdjacentHTML('beforeend', `<div id="xg" class="r-g" role="dialog" aria-modal="true" aria-label="Weihnachtsgeschenk"><i class="cr-bg"></i><i class="cr-ray"></i><div class="xg-t"><h3>Frohe Weihnachten</h3><p>Ein Geschenk für dich</p></div><button type="button" class="xg-b" aria-label="Geschenk öffnen">${IC.gift('g')}</button><div class="xg-r"></div><small class="xg-h">Antippen zum Öffnen</small></div>`);
    const X = $('#xg'), b = X.querySelector('.xg-b'); SFX.play('reveal3'); FX.rain && FX.rain('white', 90);
    await new Promise(done => {
      let run = false; const close = () => { X.classList.add('out'); setTimeout(() => { X.remove(); done(); }, 320); };
      X.addEventListener('click', async e => {
        if (e.target.closest('[data-xw]')) { SFX.play('tap'); B.equipSkin(e.target.closest('[data-xw]').dataset.xw); close(); return; } if (e.target.closest('[data-xc]')) { SFX.play('tap'); close(); return; }
        if (run || !e.target.closest('.xg-b')) return; run = true; b.classList.add('sh'); SFX.play('riser'); let r; try { [r] = await Promise.all([API.post('/api/xgift'), wait(900)]); } catch (er) { G.toast(er.message); close(); return; }
        const K = r.skin ? D.skr[r.skin] : 'e'; X.className = 'open r-' + K; SFX.play('god'); SFX.play('impact'); if (r.coins && B.setCoins) B.setCoins(r.coins); if (navigator.vibrate) navigator.vibrate([50, 40, 90]); FX.burst(innerWidth / 2, innerHeight * .4, { n: 220, pal: K === 'g' ? 'gold' : 'rainbow', speed: 17 }); FX.rain && FX.rain(K === 'g' ? 'gold' : 'rainbow', 130); if (B.chipSet) B.chipSet(r.chip);
        X.querySelector('.xg-r').innerHTML = `<div class="xg-g"><div class="r-m">${IC.ico('tropfen')}${r.n > 1 ? `<em>×${r.n}</em>` : ''}<span>${CN.m}</span><b>${esc(D.items.tropfen.n)}</b></div><div class="r-${K}">${IC.ico(r.skin ? 'sk:' + r.skin : 'splitter')}${r.skin ? '' : `<em>×${r.split}</em>`}<span>${CN[K]}</span><b>${r.skin ? esc(B.SKN[r.skin]) : 'Shard-Splitter'}</b></div></div>${r.b ? `<div class="xg-c">${B.mcoin('b')}<b>${B.pf(r.b)} Bronze${r.lv ? `<small>ab Level ${r.lv}</small>` : ''}</b></div>` : ''}
          <div class="xg-i"><b>Setz die Träne mit Bedacht ein</b><p>Sie sperrt den nächsten Dreh am Slot auf Bronze und startet sicher die mythischen Super-Freispiele. Je höher dein Einsatz, desto höher der Gewinn, also lieber sparen als sofort verbrauchen. Sie liegt in deinem Inventar.</p></div><div class="cr-bt">${r.skin ? `<button type="button" class="btn" data-xw="${r.skin}">Look anlegen</button>` : ''}<button type="button" class="btn prime" data-xc>Danke</button></div>`;
      });
    });
    await wait(300);
  };
})();
