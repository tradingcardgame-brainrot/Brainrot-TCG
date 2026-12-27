/* 24.12.2026: Slot-Chips, Items und Casino-Tree – Daten und reine Rechenfunktionen (kein Datenbank-Zugriff).
   Chips: jedes Casino-Spiel gibt Chip-EP (mehr Einsatz = mehr, Gewinn = mehr). EP_CHIP voll → 1 Chip für den Chip-Automaten. */
export const EP_CHIP = 1500; // 24.12.2026: 1.500 statt 2.000 – ein Drittel schneller
/* v = Einsatz in Bronze-Wert (1 Silber = 1 Mio usw.), win = Gewinn / Einsatz. Wächst mit den Stellen des Einsatzes, nicht mit dem Betrag. */
export const epOf = (v, win, game = 1) => Math.max(1, Math.round(20 * Math.max(1, Math.log10(Math.max(100, v)) - 1) * (win >= 15 ? 3 : win >= 1 ? 1.5 : win > 0 ? 1 : .7) * game));

/* 25.12.2026: Bonus-Kauf (n× Einsatz) = so viele Chip-EP wie n einzelne Drehs mit diesem Einsatz, dazu der gleiche Gewinn-Faktor (Gewinn / Kaufpreis).
   Items mit begrenzten Spielen („15 Spiele dreifach“) decken nur so viele der n Drehs ab, wie sie noch haben, und werden entsprechend verbraucht. */
export const epBuy = (v, win, n) => epOf(v, win) * n;
export function epItems(fx, bf, n) { let m = fx.ep; const use = {}; for (const k of fx.use) { const e = ITEMS[k].fx.ep; if (!e) { use[k] = 1; continue; } const h = Math.min(n, bf[k] || 0); use[k] = h; m = m / e * (1 + (e - 1) * h / n); } return { ep: m, use }; }

/* Packs geben auch etwas, aber deutlich weniger als der Slot; die Menge zählt nur gebremst: 1 Pack 6, 10 → 12, 100 → 24, 1.000 → 48, 20.000 → 117 */
export const epPacks = (n, gold) => Math.max(1, Math.round(6 * Math.pow(Math.max(1, n), .3) * (gold ? 1.5 : 1)));

/* ---------- Seltenheiten im Chip-Automaten (Chance in ‰) ---------- */
export const CR0 = [['c', 'Gewöhnlich', 520], ['u', 'Ungewöhnlich', 270], ['r', 'Selten', 135], ['e', 'Episch', 53], ['g', 'Legendär', 22]]; // bis zur Freigabe von 'myth' für alle anderen
export const CR = [['c', 'Gewöhnlich', 505], ['u', 'Ungewöhnlich', 268], ['r', 'Selten', 136], ['e', 'Episch', 59], ['g', 'Legendär', 30], ['m', 'Mythisch', 2]]; // 26.12.2026: Legendär öfter (22 → 30), Mythisch neu
/* Legendär (alt): Tree Shards, Skins und Hintergründe (jeweils nur, was noch fehlt), sonst ein legendäres Item */
export const GOLD_W = { shard: 46, item: 34, skin: 12, bg: 8 };
/* 26.12.2026: Inhalt je Seltenheit. split = Shard-Splitter. Looks und Hintergründe nur, was noch fehlt – sonst zählt ihr Anteil zu FILL */
export const RW = { c: { item: 96, skin: 4 }, r: { item: 84, split: 8, skin: 8 }, e: { item: 56, split: 22, skin: 13, bg: 9 }, g: { shard: 46, item: 34, skin: 12, bg: 8 }, m: { item: 60, skin: 40 } };
const FILL = { c: 'item', r: 'item', e: 'split', g: 'shard', m: 'item' }, SPLIT = [[2, 60], [3, 25], [4, 10], [5, 5]];
export const SKINS = ['holz', 'tafel', 'beton', 'marmor', 'denim', 'karbon', 'arcade', 'tempel', 'uboot', 'bonbon', 'block', 'blut', 'dom', 'seance', 'gras', 'traum', 'metall', 'monster'], BGS = ['roulette', 'lava', 'kaleido', 'blutmond'];
export const SKR = { holz: 'c', tafel: 'c', beton: 'c', marmor: 'r', denim: 'r', karbon: 'r', arcade: 'e', tempel: 'e', uboot: 'e', bonbon: 'e', block: 'e', blut: 'g', dom: 'g', seance: 'g', gras: 'g', traum: 'g', metall: 'm', monster: 'm' }, BGR = { roulette: 'e', lava: 'e', kaleido: 'g', blutmond: 'g' };
/* 27.12.2026: Skins für Rad ('wh:') und Kaugummi-Automat ('gm:'), je Seltenheit einer, mythisch keiner. Stehen mit Vorsatz in cas.own. Anteil am Chip (CSW) geht vom häufigsten Inhalt ab; hat man sie alle, fällt er zurück */
export const CSK = { 'wh:pappe': 'c', 'wh:velo': 'u', 'wh:kessel': 'r', 'wh:uhrwerk': 'e', 'wh:horizont': 'g', 'gm:dose': 'c', 'gm:fisch': 'u', 'gm:astro': 'r', 'gm:plasma': 'e', 'gm:wesen': 'g',
  'wh:monster': 'm', 'fr:tape': 'c', 'fr:lichter': 'u', 'fr:neon': 'r', 'fr:magma': 'e', 'fr:drache': 'g' }, CSW = { c: 4, u: 8, r: 8, e: 11, g: 11, m: 20 }; // fr: = Rahmen fürs Profilbild
export const CS2 = new Set(['monster', 'wh:monster', 'fr:tape', 'fr:lichter', 'fr:neon', 'fr:magma', 'fr:drache']); // kennt erst die App, die cs: 2 schickt
/* Rad- und Automaten-Skins verbessern die Chancen: Faktor auf alle seltenen Treffer, der Rest wird entsprechend seltener */
export const CSB = { c: 1.1, u: 1.2, r: 1.35, e: 1.6, g: 2, m: 2.5 }, skBoost = k => CSB[CSK[k]] || 1;
export function boostList(list, f, hot) { if (!(f > 1)) return list; let h = 0, r = 0; for (const x of list) hot(x[0]) ? h += x[1] : r += x[1]; const k = Math.max(0, r - h * (f - 1)) / r; return list.map(x => [x[0], x[1] * (hot(x[0]) ? f : k)]); }
export const wheelList = (WL, f) => boostList(WL, f, m => m >= WL[0][0] / 2000); // selten = ab ×500 (Premium ab ×5.000)
export const NEXT = { c: 'u', u: 'r', r: 'e', e: 'g', g: 'm' }, CRAFT = 10; // 10 gleiche → 1 Chip der nächsten Seltenheit, 10 Splitter → 1 Tree Shard

/* ---------- Items ----------
   s = Bereich, in dem es wirkt · c = wie oft es wirkt · fx = Wirkung · now = wirkt sofort beim Benutzen · h = wirkt h Stunden lang
   fx: luck × Glück, pay × Auszahlung, back = Anteil Einsatz zurück bei Niete, free = Einsatz gratis (bis freeCap), force = Ereignis sicher,
       ep × Chip-EP, dice = Auszahlung ×1–6, flip = halb/halb ×n oder nichts, nozero, extra = Zusatz-Kugeln, safe = Poker-Schutz, gmin = Mindestnote, god, dbl = Item doppelt */
export const ITEMS = {
  // Gewöhnlich
  klee: { r: 'c', s: 'slot', c: 5, fx: { luck: 1.5 }, n: 'Welkes Kleeblatt', d: 'Slot: ×1,5 Glück für 5 Drehs' },
  pommes: { r: 'c', s: 'slot', c: 10, fx: { pay: 1.1 }, n: 'Kalte Pommes', d: 'Slot: +10 % Gewinn für 10 Drehs' },
  pflaster: { r: 'c', s: 'slot', c: 5, fx: { back: .25 }, n: 'Pflaster', d: 'Slot: bei einer Niete kommen 25 % vom Einsatz zurück, 5 Drehs' },
  wuerfel: { r: 'c', s: 'slot', c: 1, fx: { dice: 1 }, n: 'Krummer Würfel', d: 'Slot: nächster Gewinn wird mit einem Würfel malgenommen (×1 bis ×6)' },
  kaffee: { r: 'c', s: 'any', c: 5, fx: { ep: 2 }, n: 'Kalter Kaffee', d: 'Doppelte Chip-EP für 5 Casino-Spiele' },
  staub: { r: 'c', now: 'ep', v: 500, n: 'Chip-Staub', d: 'Sofort 500 Chip-EP' },
  kaugummi: { r: 'c', s: 'gum', c: 1, fx: { extra: 2 }, n: 'Gebrauchter Kaugummi', d: 'Automat: 2 Kugeln gratis dazu' },
  radfett: { r: 'c', s: 'wheel', c: 1, fx: { pay: 1.25 }, n: 'Radfett', d: 'Glücksrad: +25 % Gewinn beim nächsten Dreh' },
  spickzettel: { r: 'c', s: 'poker', c: 1, fx: { pay: 1.25 }, n: 'Spickzettel', d: 'Poker: +25 % beim nächsten Sieg' },
  lupe: { r: 'c', s: 'grade', c: 2, fx: { luck: 2 }, n: 'Verschmierte Lupe', d: 'Einzel-Grading: 2 Karten werden zweimal bewertet, die bessere Note zählt' },
  flohmarkt: { r: 'c', s: 'qs', c: 3, fx: { pay: 3 }, n: 'Flohmarkt-Schild', d: 'Schnellverkauf: 3-facher Preis für 3 Verkäufe' },
  kleingeld: { r: 'c', now: 'coins', v: [20000, 90000], n: 'Klimpergeld', d: 'Ein paar Bronze. Wird mit jedem Casino-Level mehr' },
  knitterpack: { r: 'c', now: 'packs', v: 5, n: 'Zerknitterte Packs', d: '5 normale Packs' },
  socke: { r: 'c', now: 'sock', n: 'Einzelne Socke', d: 'Kann nichts. Ganz selten findet sie ihre Partnerin …' },
  // Ungewöhnlich
  hufeisen: { r: 'u', s: 'slot', c: 10, fx: { luck: 2 }, n: 'Rostiges Hufeisen', d: 'Slot: doppeltes Glück für 10 Drehs' },
  magnet: { r: 'u', s: 'slot', c: 5, fx: { pay: 1.5 }, n: 'Münzmagnet', d: 'Slot: +50 % Gewinn für 5 Drehs' },
  boden: { r: 'u', s: 'slot', c: 10, fx: { back: .5 }, n: 'Doppelter Boden', d: 'Slot: bei einer Niete kommt der halbe Einsatz zurück, 10 Drehs' },
  gutschein: { r: 'u', s: 'slot', c: 3, fx: { free: 1 }, n: 'Freidreh-Gutschein', d: 'Slot: 3 Drehs gratis' },
  schaltplan: { r: 'u', s: 'wheel', c: 1, fx: { luck: 3 }, n: 'Geheimer Schaltplan', d: 'Glücksrad: dreht heimlich 3-mal, das beste Feld zählt' },
  kleber: { r: 'u', s: 'wheel', c: 2, fx: { nozero: 1 }, n: 'Nullkleber', d: 'Glücksrad: 2 Drehs ohne ×0' },
  magnetkugel: { r: 'u', s: 'gum', c: 1, fx: { luck: 3 }, n: 'Magnetische Kugel', d: 'Automat: jede Kugel wird 3-mal gezogen, die beste zählt' },
  stempel: { r: 'u', s: 'grade', c: 3, fx: { gmin: 7 }, n: 'Geklauter Prüfstempel', d: 'Einzel-Grading: 3 Karten bekommen mindestens eine 7' },
  folie: { r: 'u', s: 'pack', c: 10, fx: { luck: 2 }, n: 'Knisterfolie', d: 'Normale Gen-1-Packs: bei 10 Packs wird die beste Karte zweimal gezogen' },
  poster: { r: 'u', s: 'vit', c: 1, fx: { pay: 2 }, n: 'Vollmond-Poster', d: 'Vitrine: nächstes Abholen bringt doppelt' },
  megafon: { r: 'u', s: 'qs', c: 3, fx: { pay: 8 }, n: 'Marktschreier', d: 'Schnellverkauf: 8-facher Preis für 3 Verkäufe' },
  trinkgeld: { r: 'u', now: 'silver', v: [1, 4], n: 'Trinkgeld', d: 'Etwas Silber. Wird mit jedem Casino-Level mehr' },
  // Selten
  schatulle: { r: 'r', s: 'slot', c: 1, fx: { force: 'ring' }, n: 'Ringschatulle', d: 'Slot: nächster Dreh ist sicher ein Goldener Ring' },
  rahmen: { r: 'r', s: 'slot', c: 1, fx: { force: 'sg2' }, n: '3x3-Magnet', d: 'Slot: nächster Dreh ist sicher ein 3x3-Spezialspiel' },
  energy: { r: 'r', s: 'any', c: 15, fx: { ep: 3 }, n: 'Energydrink', d: 'Dreifache Chip-EP für 15 Casino-Spiele' },
  ass: { r: 'r', s: 'poker', c: 1, fx: { safe: 1, pay: 1.5 }, n: 'Ass im Ärmel', d: 'Poker: +50 % beim Sieg. Bei einer Niederlage bekommst du Einsatz und Karte zurück' },
  zeitmaschine: { r: 'r', now: 'abox', n: 'Taschen-Zeitmaschine', d: 'Auto-Öffner: ist sofort fertig' },
  schwarzmarkt: { r: 'r', now: 'trader', n: 'Schwarzmarkt-Pass', d: 'Händler: alle Tausche sind wieder voll' },
  echo: { r: 'r', now: 'echo', n: 'Echo', d: 'Zahlt deinen letzten Slot-Gewinn noch einmal aus (höchstens 200× Einsatz)' },
  ueberstunden: { r: 'r', now: 'poker', v: 5, n: 'Überstunden', d: 'Poker: heute 5 Spiele mehr' },
  huetchen: { r: 'r', now: 'cups', n: 'Hütchenspiel', d: 'Drei Hütchen: nichts, 3 Chips oder ein episches Item' },
  spiegel: { r: 'r', s: 'case', c: 1, fx: { dbl: 1 }, n: 'Zauberspiegel', d: 'Chip-Automat: das nächste Item bekommst du doppelt' },
  schmiergeld: { r: 'r', s: 'grade', c: 1, fx: { gmin: 9 }, n: 'Schmiergeld', d: 'Einzel-Grading: nächste Karte bekommt mindestens eine 9' },
  umschlag: { r: 'r', now: 'promo', v: 3, n: 'Rosa Umschlag', d: '3 Promo-Packs' },
  // Episch
  schluessel: { r: 'e', s: 'slot', c: 1, fx: { force: 'fs' }, n: 'Generalschlüssel', d: 'Slot: nächster Dreh gibt sicher Freispiele' },
  puppe: { r: 'e', s: 'slot', c: 10, fx: { luck: 10, pay: .5 }, n: 'Verfluchte Puppe', d: 'Slot: 10-faches Glück, aber nur halber Gewinn, 10 Drehs' },
  revolver: { r: 'e', s: 'slot', c: 1, fx: { flip: 6 }, n: 'Alles oder Nichts', d: 'Slot: nächster Gewinn zählt 6-fach oder gar nicht (50 : 50)' },
  handschuhe: { r: 'e', s: 'slot', c: 10, fx: { pay: 3 }, n: 'Midas-Handschuhe', d: 'Slot: dreifacher Gewinn für 10 Drehs' },
  faden: { r: 'e', s: 'wheel', c: 1, fx: { luck: 20 }, n: 'Schicksalsfaden', d: 'Glücksrad: das beste Feld aus 20 Drehs zählt' },
  blitz: { r: 'e', s: 'pack', c: 1, fx: { god: 1 }, n: 'Götterfunke', d: 'Packs: dein nächstes normales Gen-1-Pack ist ein God Pack' },
  koffer: { r: 'e', now: 'case', v: 3, n: 'Zwielichtiger Koffer', d: '3 zufällige Items, mindestens ungewöhnlich' },
  goldumschlag: { r: 'e', now: 'gold', v: 2, n: 'Goldener Umschlag', d: '2 Gold-Packs (Gen 1)' },
  loch: { r: 'e', now: 'hole', n: 'Taschen-Loch', d: 'Verschluckt 3 deiner gewöhnlichen Items und spuckt ein episches oder besseres aus' },
  kapsel: { r: 'e', h: 24, now: 'capsule', n: 'Zeitkapsel', d: 'Vergraben und 24 Stunden warten: wird zu 2 epischen Items, mit Glück zu einem legendären' },
  // Legendär
  hebel: { r: 'g', s: 'slot', c: 3, fx: { luck: 50, pay: 5 }, n: 'Jackpot-Hebel', d: 'Slot: 50-faches Glück und 5-facher Gewinn für 3 Drehs' },
  stunde: { r: 'g', s: 'any', h: 1, fx: { ep: 3, pay: 2 }, n: 'Goldene Stunde', d: '60 Minuten: doppelter Gewinn im ganzen Casino und dreifache Chip-EP' },
  goldregen: { r: 'g', s: 'slot', c: 15, fx: { free: 1, pay: 2 }, n: 'Goldregen', d: 'Slot: 15 Drehs gratis, jeder mit doppeltem Gewinn' },
  zepter: { r: 'g', now: 'crown', n: 'Königszepter', d: 'Eine zufällige Kronen-Karte' },
  weiss: { r: 'g', s: 'grade', c: 1, fx: { gmin: 11 }, n: 'Weißer Handschuh', d: 'Einzel-Grading: nächste Karte wird sicher ALL WHITE' },
  wurmloch: { r: 'g', now: 'chips', v: 12, n: 'Wurmloch', d: 'Spuckt 12 Slot-Chips aus' },
  // Mythisch
  tropfen: { r: 'm', s: 'slot', c: 1, fx: { force: 'sup' }, n: 'Bronze-Träne', d: 'Slot: sperrt den nächsten Dreh auf Bronze-Einsatz und startet sicher die mythischen Super-Freispiele, mit jedem Look. Sehr selten, also mit Bedacht einsetzen' },
  // nx = kommt nicht als Zufalls-Item und lässt sich nicht vercraften
  splitter: { r: 'e', nx: 1, n: 'Shard-Splitter', d: '10 Splitter ergeben einen Tree Shard' },
  chip_u: { r: 'u', nx: 1, chip: 'u', n: 'Ungewöhnlicher Chip', d: 'Chip-Automat: ein Zug, der sicher ungewöhnlich ist' },
  chip_r: { r: 'r', nx: 1, chip: 'r', n: 'Seltener Chip', d: 'Chip-Automat: ein Zug, der sicher selten ist' },
  chip_e: { r: 'e', nx: 1, chip: 'e', n: 'Epischer Chip', d: 'Chip-Automat: ein Zug, der sicher episch ist' },
  chip_g: { r: 'g', nx: 1, chip: 'g', n: 'Legendärer Chip', d: 'Chip-Automat: ein Zug, der sicher legendär ist' },
  chip_m: { r: 'm', nx: 1, chip: 'm', n: 'Mythischer Chip', d: 'Chip-Automat: ein Zug, der sicher mythisch ist' }
};
export const IK = Object.fromEntries(CR.map(([r]) => [r, Object.keys(ITEMS).filter(k => ITEMS[k].r === r && !ITEMS[k].nx)]));
export const pickR = (R, odds = CR) => { let x = R() * odds.reduce((a, o) => a + o[2], 0); for (const o of odds) if ((x -= o[2]) < 0) return o[0]; return odds[0][0]; };
const any = (l, R) => l[Math.floor(R() * l.length)];
export const pickItem = (r, R = Math.random) => any(IK[r], R);
const wp = (l, R) => { let x = R() * l.reduce((a, w) => a + w[1], 0); for (const [k, w] of l) if ((x -= w) < 0) return k; return l[0][0]; };
/* 26.12.2026: Zug mit Mythisch und Splittern. fix = sichere Seltenheit (gecrafteter Chip), hi × Episch/Legendär, my × Mythisch */
export function casePull2(own, { fix = '', hi = 1, my = 1, ms = 1, cs = false } = {}, R = Math.random) {
  const r = fix || pickR(R, CR.map(x => [x[0], x[1], x[2] * (x[0] === 'm' ? my : x[0] === 'e' || x[0] === 'g' ? hi : 1)])); if (cs && R() * 100 < (CSW[r] || 0)) { const L = Object.keys(CSK).filter(k => CSK[k] === r && !own.has(k) && (cs > 1 || !CS2.has(k))); if (L.length) return { r, kind: 'cs', k: any(L, R), n: 1 }; }
  const W = RW[r]; if (!W) return { r, kind: 'item', k: pickItem(r, R), n: 1 };
  const sk = SKINS.filter(k => SKR[k] === r && !own.has(k) && (cs > 1 || !CS2.has(k))), bg = BGS.filter(k => BGR[k] === r && !own.has('bg:' + k)), w = { ...W };
  if (!sk.length && w.skin) { w[FILL[r]] += w.skin; w.skin = 0; } if (!bg.length && w.bg) { w[FILL[r]] += w.bg; w.bg = 0; }
  const kind = wp(Object.entries(w), R);
  if (kind === 'shard') return { r, kind, k: 'shard', n: Math.max(ms, 1 + Math.floor(R() * 3)) };
  if (kind === 'split') return { r, kind: 'item', k: 'splitter', n: r === 'r' ? 1 : wp(SPLIT, R) };
  if (kind === 'skin') return { r, kind, k: any(sk, R), n: 1 }; if (kind === 'bg') return { r, kind, k: any(bg, R), n: 1 };
  return { r, kind: 'item', k: pickItem(r, R), n: 1 };
}
/* bis zur Freigabe: ein Zug am Chip-Automaten: { r, kind: item|shard|skin|bg, k, n } – own = Set der Skins/Hintergründe, die man schon hat */
export function casePull(own, R = Math.random, hi = 1, ms = 1) {
  const r = pickR(R, hi > 1 ? CR0.map(x => (x[0] === 'e' || x[0] === 'g' ? [x[0], x[1], x[2] * hi] : x)) : CR0); if (r !== 'g') return { r, kind: 'item', k: pickItem(r, R), n: 1 };
  const sk = SKINS.filter(k => 'eg'.includes(SKR[k]) && !own.has(k)), bg = BGS.filter(k => !own.has('bg:' + k)), W = [['shard', GOLD_W.shard + (sk.length ? 0 : GOLD_W.skin) + (bg.length ? 0 : GOLD_W.bg)], ['item', GOLD_W.item], ...(sk.length ? [['skin', GOLD_W.skin]] : []), ...(bg.length ? [['bg', GOLD_W.bg]] : [])];
  let x = R() * W.reduce((a, w) => a + w[1], 0), kind = 'shard'; for (const [k, w] of W) if ((x -= w) < 0) { kind = k; break; }
  if (kind === 'shard') return { r, kind, k: 'shard', n: Math.max(ms, 1 + Math.floor(R() * 3)) }; // 1–3 Shards
  if (kind === 'skin') return { r, kind, k: any(sk, R), n: 1 }; if (kind === 'bg') return { r, kind, k: any(bg, R), n: 1 };
  return { r, kind, k: pickItem('g', R), n: 1 };
}

/* ---------- laufende Effekte: bf = { item: Rest } bzw. { item: Endzeit } bei h ---------- */
export const buffOn = (k, v, now = Date.now()) => { const I = ITEMS[k]; return !!(I && I.fx && (I.h ? v > now : v > 0)); };
export function buffs(bf, scope, now = Date.now()) {
  const f = { use: [], luck: 1, pay: 1, back: 0, ep: 1, extra: 0, gmin: 0 };
  for (const k in bf || {}) { if (!buffOn(k, bf[k], now)) continue; const I = ITEMS[k]; if (I.s !== scope && !(I.s === 'any' && ['slot', 'wheel', 'gum', 'poker'].includes(scope))) continue;
    if (I.fx.force && f.force) continue; // zwei sichere Ereignisse nacheinander, nicht gleichzeitig
    const x = I.fx; f.luck *= x.luck || 1; f.pay *= x.pay || 1; f.ep *= x.ep || 1; f.back = Math.max(f.back, x.back || 0); f.extra += x.extra || 0; f.gmin = Math.max(f.gmin, x.gmin || 0);
    for (const q of ['force', 'free', 'dice', 'flip', 'nozero', 'safe', 'god', 'dbl']) if (x[q]) f[q] = x[q];
    if (!I.h) f.use.push(k); }
  return f;
}

/* ---------- Casino-Tree: 60 Level. Jeder Eintrag setzt den neuen Gesamtwert ----------
   p Slot-Gewinn · l Slot-Glück · f Chance auf Freispiele je Dreh (%) · w Glücksrad-Gewinn · g Automat-Gewinn · k Poker-Gewinn
   e Chip-EP · r Einsatz zurück bei Niete (%) · b Bonus-Kauf günstiger (%) · c Item doppelt (%) · x Items halten länger (+n) · m1k = 1.000 Packs auf einmal (Level 50) */
export const CT = [
  { p: 1.05 }, { e: 1.1 }, { l: 1.1 }, { w: 1.1 }, { p: 1.1 }, { r: 3 }, { g: 1.1 }, { l: 1.2 }, { p: 1.15 }, { f: .15 },
  { k: 1.1 }, { e: 1.2 }, { p: 1.2 }, { b: 5 }, { l: 1.3 }, { w: 1.25 }, { p: 1.25 }, { c: 5 }, { r: 6 }, { f: .3 },
  { g: 1.3 }, { l: 1.45 }, { p: 1.35 }, { x: 1 }, { e: 1.3 }, { p: 1.5 }, { w: 1.6 }, { l: 1.7 }, { k: 1.3 }, { f: .6 },
  { b: 10 }, { g: 1.8 }, { l: 2.1 }, { p: 1.8 }, { c: 10 }, { e: 1.4 }, { w: 2.5 }, { p: 2.3 }, { l: 3 }, { f: 1.2 },
  { r: 10 }, { g: 3 }, { k: 1.8 }, { p: 3.5 }, { l: 5 }, { w: 6 }, { p: 6 }, { x: 2 }, { l: 10 }, { m1k: 1, f: 3 },
  { g: 10, k: 3 }, { p: 15 }, { l: 25 }, { w: 60 }, { f: 8 }, { l: 70 }, { p: 60, g: 80 }, { l: 250, k: 20 }, { p: 600, w: 800, g: 800 }, { p: 10000, w: 10000, g: 10000, k: 10000, l: 1000, f: 100 }
];
export const CT_MAX = CT.length;
export const ctOf = lvl => { const o = { p: 1, l: 1, f: 0, w: 1, g: 1, k: 1, e: 1, r: 0, b: 0, c: 0, x: 0, m1k: 0 }; for (let i = 0; i < lvl && i < CT.length; i++) Object.assign(o, CT[i]); return o; };
/* Kosten für Level n (1–60): Tree Shards + gegradete Karte mit 10, Mindest-Rang der Seltenheit (Skala RANK im Server) */
const SH = [[20, 1], [30, 2], [38, 3], [45, 4], [50, 5], [55, 7], [59, 9], [60, 15]];
const CK = [[5, 5], [10, 7], [15, 8], [20, 10], [25, 11], [30, 12], [37, 13], [44, 14], [50, 15], [55, 16], [60, 18]];
export const ctCost = n => ({ sh: SH.find(x => n <= x[0])[1], rk: CK.find(x => n <= x[0])[1], gr: n === 60 ? 11 : 10 });
/* Abzweigungen: gehen bei einem Level vom Stamm ab, kein Muss, zählen nicht zu den 60. sh = Shards je Stufe, rk = Mindest-Rang der Karte (immer Note 10)
   Kartenfabrik (Auto-Öffner): cap × Packs, spd × Tempo, q + Qualität (%), lk Glück beim letzten Slot, bulk = doppelte ◆-Karten laufen beim Abholen automatisch durchs Premium-Rad
   Chip-Schmiede: e2 × Chip-EP, c + Item doppelt (%), hi × Chance auf Episch und Legendär, ms = mindestens so viele Shards je Fund
   Schatzkammer: vit × Vitrine, qs × Schnellverkauf, gr = Grading wird so oft gewürfelt, gm = Mindestnote */
/* Pfandhaus (Geld-Abkürzungen): gs = doppelte schlecht gegradete Karten automatisch verkaufen, Grundwert in % vom Richtwert (+0,35 % je Casino-Level, siehe pawnPct),
   vh = Vitrine sammelt so viele Tage, zi = Zinsen auf Bronze je Tag (%, gedeckelt, siehe ziCap), tr = Tausche mehr je Händler-Angebot, rf = Auto-Öffner füllt sich selbst nach */
export const CB = [
  { k: 'pf', n: 'Pfandhaus', at: 5, sh: [1, 1, 2, 2, 3, 4, 5, 8], rk: [5, 8, 10, 11, 12, 13, 14, 15], ab: [{ gs: 10 }, { vh: 2 }, { zi: .5 }, { tr: 1 }, { rf: 1 }, { vh: 3, zi: 1 }, { tr: 2 }, { gs: 14, zi: 2 }] },
  { k: 'fab', n: 'Kartenfabrik', at: 10, sh: [1, 2, 3, 4, 5, 7, 9, 14], rk: [8, 10, 11, 12, 13, 14, 15, 18], ab: [{ spd: 2 }, { cap: 2 }, { spd: 4, q: 10 }, { cap: 5 }, { lk: 3 }, { spd: 10, cap: 10 }, { q: 25, lk: 8 }, { spd: 25, bulk: 1 }] },
  { k: 'chip', n: 'Chip-Schmiede', at: 25, sh: [3, 4, 5, 6, 8, 12], rk: [11, 12, 13, 14, 15, 18], ab: [{ e2: 1.15 }, { c2: 10 }, { hi: 1.15 }, { e2: 1.35 }, { hi: 1.3 }, { ms: 2 }] },
  { k: 'tre', n: 'Schatzkammer', at: 40, sh: [4, 5, 6, 8, 10, 14], rk: [12, 13, 14, 15, 16, 18], ab: [{ vit: 3 }, { qs: 10 }, { gr: 3 }, { vit: 10 }, { qs: 100, gr: 6 }, { vit: 50, gm: 9 }] },
  /* 26.12.2026: erst offen, wenn man einen legendären oder mythischen Slot-Look besitzt (sk), unabhängig vom Level. sf × Chance auf Super-Freispiele, my × Chance auf Mythisch, s5 = Chance auf 5 statt 4 Scatter (%), mm = Mindest-Multiplikator (legendär ein Fünftel) */
  { k: 'myth', n: 'Mythenkammer', at: 14, sk: 1, sh: [2, 3, 4, 5, 6, 8, 10, 15], rk: [8, 10, 11, 12, 13, 14, 15, 18], ab: [{ sf: 1.25 }, { my: 1.25 }, { s5: 25 }, { sf: 1.6 }, { mm: 5 }, { my: 1.75 }, { s5: 40, sf: 2.2 }, { my: 3, sf: 3, mm: 10 }] }
];
export const brOf = br => { const o = { cap: 1, spd: 1, q: 0, lk: 1, bulk: 0, e2: 1, c2: 0, hi: 1, ms: 1, vit: 1, qs: 1, gr: 1, gm: 0, gs: 0, vh: 1, zi: 0, tr: 0, rf: 0, sf: 1, my: 1, s5: 0, mm: 0 }; CB.forEach(b => { const l = (br || {})[b.k] | 0; for (let i = 0; i < l && i < b.ab.length; i++) Object.assign(o, b.ab[i]); }); return o; };
/* Balance: Auto-Verkauf höchstens 35 % vom Richtwert (im Schnitt weniger, als das Grading kostet), Zinsen höchstens 50 Mio (Level 0) bis 3,65 Mrd (Level 60) am Tag */
export const pawnPct = (gs, lvl) => (gs ? gs + lvl * .35 : 0), ziCap = lvl => Math.round(5e7 * (1 + lvl * lvl / 50));
export const CT_WAG = 1e8; // so viel Bronze-Wert muss am Slot gesetzt sein (24.12.2026: 100 Mio statt 1 Mrd). Danach starten alle bei Level 0
/* Gratis-Drehs (Gutschein, Goldregen) gelten bis zu diesem Einsatz in Bronze-Wert: wächst mit dem bisher Gesetzten, sonst würden Chips aus Mini-Einsätzen Millionen-Drehs bezahlen */
export const CT_WAG2 = 2e7; // 27.12.2026 (Schlüssel 'bal'): 20 Mio
export const freeCap = wag => Math.min(1e8, Math.max(1e5, wag / 1000));

/* Super-Freispiele: Werte für play() je nach Look (tier 'g'/'m'), Glück und Mythenkammer. Glück wirkt gedämpft */
export const supOdds = (T, tier, L, f, base = 0) => ({ TIER: tier, P_SUP: Math.min(.2, T.P_SUP * f.sf * Math.sqrt(Math.max(1, L))), P_SUPB: Math.min(.5, T.P_SUPB * f.sf), S5: Math.max(1 / 6, f.s5 / 100), MM: f.mm, P_FS: Math.min(1, base + T.fs) });

/* ---------- Glück ---------- */
/* Glück L beim Rad/Automaten: wie das beste Ergebnis aus L Versuchen. list = [[Ergebnis, Gewicht]], aufsteigend nach Wert sortieren über val */
export function luckPick(list, L, val, R = Math.random) {
  const s = [...list].sort((a, b) => val(a[0]) - val(b[0])), tot = s.reduce((a, x) => a + x[1], 0); let x = Math.pow(R(), 1 / Math.max(1, L)) * tot;
  for (const e of s) if ((x -= e[1]) < 0) return e[0]; return s[s.length - 1][0];
}
/* Slot: Glück L macht Ring, 3x3 und Freispiele wahrscheinlicher (nie über 100 %) */
export function slotOdds(SL, L, fsPct) {
  if (L <= 1 && !(fsPct > 0)) return null;
  const pr = SL.P_RING, pm = SL.P_MEGA, all = 1 - Math.pow(1 - pr - pm, Math.max(1, L)), share = Math.min(.4, pr / (pr + pm) * Math.pow(Math.max(1, L), .17));
  return { P_RING: all * share, P_MEGA: all * (1 - share), P_FS: Math.min(1, 1 - (1 - Math.min(1, fsPct / 100)) * Math.pow(1 - 1 / 585, Math.max(0, L - 1))) };
}
