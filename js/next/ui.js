/* 1.23 (Test: Admin + chrisslock) – neue Oberfläche: schwarzer Look, Öffnen wie bei Pokémon (Stapel, 10er nacheinander),
   neue Angriffswerte aus dem Kampfwerte-Entwurf (data/atk.json – bei Freigabe fest in data/cards.json übernehmen) */
(function () {
  window.OPEN_V2 = true;
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = '#000000';
  fetch('data/atk.json').then(r => r.json()).then(A => {
    for (const [id, atks] of Object.entries(A)) {
      const c = G.byId.get(+id); if (!c || !Array.isArray(c.attacks)) continue;
      atks.forEach((a, i) => { if (c.attacks[i]) { c.attacks[i].dmg = a.dmg; c.attacks[i].cost = a.cost; } });
    }
    const av = document.getElementById('v-album'); if (av && !av.hidden && G.renderAlbum) G.renderAlbum();
  }).catch(() => {});
})();
