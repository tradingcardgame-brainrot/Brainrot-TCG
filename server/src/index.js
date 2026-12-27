import { SL, SL2, TIERP, play as slotPlay } from './slot.js';
import { EP_CHIP, epOf, epBuy, epItems, epPacks, CR, ITEMS, SKINS, BGS, SKR, CSK, NEXT, CRAFT, casePull, casePull2, supOdds, pickItem, pickR, buffOn, buffs, BGR, CT, CT_MAX, ctOf, ctCost, CT_WAG, CT_WAG2, freeCap, CB, brOf, pawnPct, ziCap, luckPick, slotOdds, skBoost, CS2, boostList, wheelList } from './chip.js'; // 24.12.2026: Slot-Chips, Items, Casino-Tree
/* Brainrot-TCG – Server (Cloudflare Worker + D1)
   Accounts, Spielstand, Packs (Ziehen auf dem Server), Profil mit Vitrine, Freunde, Chats, Tausch.
   Alles über JSON unter /api/…; Anmeldung per "Authorization: Bearer <token>". */

const ADMIN_NAME = 'Freakmaster';            // reservierter Admin-Account (Passwort steht NUR als Secret bei Cloudflare)
const PERIOD = 6 * 3600 * 1000, MAXP = 4, GIFT = 20;
const PBKDF2_ITER = 20000;                   // passt in das 10-ms-Rechenlimit des Gratis-Tarifs
const SESSION_DAYS = 120;
const ORIGINS = ['https://tradingcardgame-brainrot.github.io', 'http://localhost:8777', 'http://127.0.0.1:8777'];

/* Karten-Nummern je Seltenheit (fest laut GDD, identisch mit data/cards.json) */
const RANGE = { p1: [1, 40], p2: [41, 60], p3: [61, 90], p4: [91, 105], s1: [106, 120], s2: [121, 130], s3: [131, 138], s4: [139, 143], s5: [144, 145], x1: [146, 155], x2: [156, 160], x3: [161, 162], x4: [201, 210], x5: [211, 215], k1: [301, 310], k2: [311, 320], u1: [401, 401], u2: [402, 402], c1: [501, 506], c2: [507, 510], c3: [511, 514], c4: [515, 516] }; // x4 = Promo 1, x5 = Weihnachts-Promo, k1/k2 = Kronen-Set Galaxy/Diamant, u1/u2 = 1 von 1 Black Hole / Gold Rainbow Galaxy Iced Out (ab 1.23)
const TOTAL = 162;                           // höchste Kartennummer
/* Aus dem Spiel genommene Karten: Nummer bleibt frei („Mythos“), zählt nicht zum Set. 093 entfernt am 10.12.2026 */
const EXCLUDED = new Set([93]);
const SET_TOTAL = TOTAL - EXCLUDED.size;
const RATES = {
  s13: [['p1', 75], ['p2', 25]],
  s4: [['p1', 20], ['p2', 25.66], ['p3', 33.47], ['p4', 10], ['s1', 5], ['s2', 2], ['s3', 1], ['s4', .27], ['s5', .1], ['x1', 2], ['x2', .4], ['x3', .1]],
  s5: [['p3', 16.53], ['p4', 40], ['s1', 20], ['s2', 8], ['s3', 4], ['s4', 1.07], ['s5', .4], ['x1', 8], ['x2', 1.6], ['x3', .4]],
  g15: [['s1', 55], ['s2', 20], ['s3', 8], ['s4', 2], ['s5', .5], ['x1', 11], ['x2', 3], ['x3', .5]],
  g69: [['s2', 40], ['s3', 25], ['s4', 10], ['s5', 2], ['x1', 15], ['x2', 6], ['x3', 2]],
  g10: [['s3', 25], ['s4', 20], ['s5', 19], ['x1', 10], ['x2', 7], ['x3', 19]]
};
const GOD_CHANCE = .002;
/* Gold-Pack (14.12.2026, Test Admin, Schlüssel gold): gleiches Set, 500.000 pro Pack. Keine garantierten Plätze, keine God-Packs:
   meist nur Häufige – dafür viel bessere Chancen auf Promo, Weihnachten, Krone und 1 von 1 / 1 von 5. Freischalten: ganzes Set (ohne Promos) gesammelt. */
const GOLD_PRICE = 250000; // 19.12.2026: 500.000 → 250.000
const GOLD_SLOT = [['p1', 72], ['p2', 16], ['p3', 6], ['p4', 2.4], ['s1', 1.2], ['s2', .7], ['s3', .45], ['s4', .25], ['s5', .15], ['x1', .55], ['x2', .2], ['x3', .1]];
/* Gold-Aufgaben (wöchentlich, Mo 0 Uhr Berlin): Fortschritt zählt immer, abholen erst mit vollem Set. Belohnung: Gratis-Gold-Packs */
const GTASKS = [
  { id: 1, k: 'gpack', n: 'Öffne 10 Gold-Packs', goal: 10, r: 1 },
  { id: 2, k: 'ghit', n: 'Ziehe 5 ✦✦✦-, Gold-, Weihnachts-, Promo- oder Kronenkarten aus Gold-Packs', goal: 5, r: 2 },
  { id: 3, k: 'packs', n: 'Öffne 150 Packs', goal: 150, r: 1 },
  { id: 4, k: 'grade', n: 'Grade 20 Karten', goal: 20, r: 1 },
  { id: 5, k: 'slot', n: 'Drehe 300-mal am Slot', goal: 300, r: 1 },
  { id: 6, k: 'sell', n: 'Verkaufe 10 Karten auf dem Markt', goal: 10, r: 1 }];
const GT_KEYS = new Set(GTASKS.map(t => t.k));
const GWEEK0 = Date.UTC(2026, 0, 4, 23); // Montag 5.1.2026, 0 Uhr Berlin
const gWeek = (t = Date.now()) => Math.floor((t - GWEEK0) / (7 * 864e5));
const gBump = (db, uid, k, n) => db.prepare('INSERT INTO gtask (uid, wk, k, n) VALUES (?, ?, ?, ?) ON CONFLICT (uid, wk, k) DO UPDATE SET n = n + excluded.n').bind(uid, gWeek(), k, n);
/* 16.12.2026 11:25 für alle: Promo (Rose Gold) 1:300 → 1:150, Weihnachts-Promo 1:250 → 1:125; Kronen/1 von 1 unverändert selten */
const GOLD_ODDS = { promo: 1 / 150, xmas: 1 / 125, crown: 1 / 1500, one: 1 / 15000, bh: 1 / 12000, x3: 1 / 20, gold: 1 / 20 }; // 14.12.2026 angepasst: Kronen/Promo/1-von-1 seltener, Weihnachten wie vorher Kronen, ✦✦✦ und Gold je 1:20 // je Pack (normal: Promo ~1:2.000, Weihnachten 1:500, Krone 1:10.000, 1 von 1 je 1:500.000)
/* Sonderkarten: eigene Nummer im Spielstand, zählen im Album als ihre Grundkarte (derzeit keine) */
const SPECIAL = {};
const BASE_SQL = col => Object.keys(SPECIAL).length ? `CASE ${Object.entries(SPECIAL).map(([id, v]) => `WHEN ${col} = ${id} THEN ${v.base}`).join(' ')} ELSE ${col} END` : col;
const RAR_OF = id => GEN_ID.has(id) ? GEN_ID.get(id).rar : DES.has(id) ? DES.get(id).rar : SPECIAL[id] ? SPECIAL[id].rar : Object.keys(RANGE).find(k => id >= RANGE[k][0] && id <= RANGE[k][1]);
const SWAPS_PER_DAY = 5;                     // Tausche pro Tag mit derselben Person
const TIERS = ['Pappe', 'Bronze', 'Silber', 'Titan', 'Gold', 'Roségold', 'Chrom', 'Rainbow', 'Shiny', 'Iced out'];
const QUARTER = 91.3125 * 864e5;             // 3 Monate
/* Versionen: 1.20 ist live (inkl. 1.10). Neue Funktionen gelten nur für den Admin, bis sie hier freigegeben werden. */
const RELEASED = new Set(['flags', 'avatar', 'leaderboard', 'coins', 'market', 'clans', 'grading', 'mgrade', 'casino', 'open10', 'promo', 'xmas', 'crown', 'one', 'upset', 'pfee', 'wheel3', 'mkall', 'rgum', 'bh5', 'slot', 'xev', 'clan2', 'slot2', 'sbuy', 'gold', 'cstats', 'fe', 'gchat', 'clan3', 'gens', 'online', 'uniq', 'slot3', 'wheel4', 'wheel5', 'rawval', 'vitrine', 'tradeall', 'nocrown', 'qsell', 'np2', 'pwheel', 'p100', 'wbulk', 'g2rew', 'cpack', 'lim2', 'econ2', 'g2x', 'trx', 'trreset', 'chip', 'myth', 'buyep', 'bal']); /* 27.12.2026 für alle: Super-Freispiele, Mythisch, Craften, 5 Chips, Chips beim Bonus-Kauf, Looks im Profil */ /* 24.12.2026 für alle: Slot-Chips, Items, Casino-Tree, Slot-Looks */ /* 23.12.2026 22:30 für alle: Direktkurse und „Jetzt auffüllen“ beim Händler */ /* 20.12.2026 22:55 für alle: Wirtschaft 2 (Silber/Gold/Diamant, Händler, Auto-Öffner, XP-Trees, Spieler-Level, Poker-/Slot-Münzwahl) + Gen 2 bringt mehr */ /* 19.12.2026 18:06 für alle: 100er-Packs, Rad-Bulk, Gen-2-Belohnungen, Clan-Packs */ /* 16.12.2026 16:22 für alle: Premium-Rad ab 25 Gold-Packs */ /* 16.12.2026 11:36 für alle: normale Packs nur Promo + Weihnachten */ /* 16.12.2026 11:17 für alle: Kronen nur Gold/Promo, Schnellverkauf */ /* 16.12.2026 08:55 für alle: alle Karten handelbar */ /* 16.12.2026 für alle: Markt-Richtwerte, Vitrine-Einkommen */ /* 15.12.2026 22:05 für alle: Glücksrad seltener leer */ /* 15.12.2026 18:45 für alle (1.30): Design-Karten 601–699 in normalen Packs, Slot-Fixes (Ring-Scatter, Mega-Wilds), neue Hintergründe */ /* 14.12.2026 für alle: Gold-Pack + Gold-Aufgaben, Diamant-Kronen; 22:40 Live-Statistik + First Edition */ /* 12.12.2026 für alle: neues Glücksrad, Markt ohne Grenze, seltene Kugeln, Black Hole 1 von 5, Slot, Weihnachts-Event, Clan 2.0 */ /* 11.12.2026: neue Karten für alle außer Diamant (k2) */ // 1.10 + 1.20 am 10.12.2026, 1.23 (Casino, 10 Packs öffnen) am 11.12.2026 – Promo/Krone/Weihnachten noch nur Admin
/* 20.12.2026: Tester sehen alle noch nicht freigegebenen Funktionen wie der Admin (ohne Admin-Rechte) */
const TESTERS = new Set(['jonas']);
const on = (u, f) => RELEASED.has(f) || !!u.admin || TESTERS.has(String(u.name || '').toLowerCase());
/* 21.12.2026: Admin + Jonas („VIP“) – verbrauchen keine 1-von-X-Exemplare, nehmen niemandem die Gen-2-First-Edition weg, stehen in keiner normalen Rangliste */
const VIPN = new Set(['jonas']);
const VIP = u => !!(u && (u.admin || VIPN.has(String(u.name || '').toLowerCase())));
const VIP_SQL = "(SELECT id FROM users WHERE admin = 1 OR lower(name) IN ('jonas'))";
const beta = (u, f) => { if (!on(u, f)) fail(403, 'Diese Funktion ist noch nicht freigegeben'); };
/* Gewichtung für die Seltenheits-Rangliste (grob: wie selten pro Pack) */
const RARE_W = { p1: 1, p2: 2, p3: 4, p4: 4, s1: 16, s2: 40, s3: 80, s4: 300, s5: 800, x1: 40, x2: 200, x3: 1000, x4: 5000, x5: 1500, k1: 20000, k2: 20000, u1: 250000, u2: 250000, c1: 500, c2: 3000, c3: 8000, c4: 100000 };
const RARE_SQL = 'CASE ' + Object.entries(SPECIAL).map(([id, v]) => `WHEN c.card = ${id} THEN ${RARE_W[v.rar]} `).join('') + Object.entries(RANGE).map(([k, [a, b]]) => `WHEN c.card BETWEEN ${a} AND ${b} THEN ${RARE_W[k]}`).join(' ') + ' ELSE 0 END';
/* 24.12.2026: Berliner Zeit selbst gerechnet (Sommerzeit: letzter Sonntag im März bis letzter Sonntag im Oktober, je 1 Uhr UTC). Die eingebaute Umrechnung war der größte Rechenzeit-Fresser */
const DSTC = new Map(), dstOf = y => { let d = DSTC.get(y); if (!d) { const ls = m => { const e = new Date(Date.UTC(y, m + 1, 0, 1)); return e.getTime() - e.getUTCDay() * 864e5; }; d = [ls(2), ls(9)]; DSTC.set(y, d); } return d; };
const berlinT = t => { const d = dstOf(new Date(t).getUTCFullYear()); return new Date(+t + (t >= d[0] && t < d[1] ? 72e5 : 36e5)); };
const berlinDay = (t = Date.now()) => berlinT(t).toISOString().slice(0, 10), berlinYear = t => berlinT(+t).getUTCFullYear();

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, pw TEXT NOT NULL,
    admin INTEGER NOT NULL DEFAULT 0, test INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL,
    packs_n INTEGER NOT NULL, packs_t INTEGER NOT NULL, bonus INTEGER NOT NULL DEFAULT 0,
    opened INTEGER NOT NULL DEFAULT 0, god INTEGER NOT NULL DEFAULT 0, showcase TEXT NOT NULL DEFAULT '[]',
    fails INTEGER NOT NULL DEFAULT 0, lock_until INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS sessions (th TEXT PRIMARY KEY, uid INTEGER NOT NULL, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS col (uid INTEGER NOT NULL, card INTEGER NOT NULL, n INTEGER NOT NULL CHECK (n >= 0), PRIMARY KEY (uid, card))`,
  `CREATE TABLE IF NOT EXISTS friends (a INTEGER NOT NULL, b INTEGER NOT NULL, ok INTEGER NOT NULL DEFAULT 0, t INTEGER NOT NULL, PRIMARY KEY (a, b))`,
  `CREATE TABLE IF NOT EXISTS msgs (id INTEGER PRIMARY KEY, src INTEGER NOT NULL, dst INTEGER NOT NULL, body TEXT NOT NULL, t INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS msgs_pair ON msgs (src, dst, id)`,
  `CREATE INDEX IF NOT EXISTS msgs_unseen ON msgs (dst, seen)`,
  `CREATE TABLE IF NOT EXISTS trades (id INTEGER PRIMARY KEY, src INTEGER NOT NULL, dst INTEGER NOT NULL, give TEXT NOT NULL, want TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open', note TEXT NOT NULL DEFAULT '', t INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS trades_dst ON trades (dst, status)`,
  `CREATE INDEX IF NOT EXISTS trades_src ON trades (src, status)`,
  `CREATE TABLE IF NOT EXISTS stats (uid INTEGER PRIMARY KEY, pulled INTEGER NOT NULL DEFAULT 0, trades INTEGER NOT NULL DEFAULT 0)`,
  /* 1:1-Tausch: A bietet Karte an → B wählt Gegenkarte gleicher Seltenheit → A nimmt an */
  `CREATE TABLE IF NOT EXISTS swaps (id INTEGER PRIMARY KEY, src INTEGER NOT NULL, dst INTEGER NOT NULL, card_src INTEGER NOT NULL, card_dst INTEGER,
    rar TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'requested', day TEXT NOT NULL, t INTEGER NOT NULL, upd INTEGER NOT NULL,
    seen_src INTEGER NOT NULL DEFAULT 1, seen_dst INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS swaps_dst ON swaps (dst, status)`,
  `CREATE INDEX IF NOT EXISTS swaps_src ON swaps (src, status)`,
  `CREATE TABLE IF NOT EXISTS profile (uid INTEGER PRIMARY KEY, avatar TEXT)`,
  `CREATE TABLE IF NOT EXISTS flags (uid INTEGER NOT NULL, k TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (uid, k))`,
  /* Version 1.20: Freakcoins, Aufgaben, Markt, Clans */
  `CREATE TABLE IF NOT EXISTS wallet (uid INTEGER PRIMARY KEY, c INTEGER NOT NULL CHECK (c >= 0), t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ustat (uid INTEGER PRIMARY KEY, sales INTEGER NOT NULL DEFAULT 0, buys INTEGER NOT NULL DEFAULT 0, donated INTEGER NOT NULL DEFAULT 0, cpacks INTEGER NOT NULL DEFAULT 0, bought INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS taskp (uid INTEGER NOT NULL, day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (uid, day, k))`,
  `CREATE TABLE IF NOT EXISTS claims (uid INTEGER NOT NULL, k TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (uid, k))`,
  `CREATE TABLE IF NOT EXISTS listings (id INTEGER PRIMARY KEY, seller INTEGER NOT NULL, card INTEGER NOT NULL, price INTEGER NOT NULL, t INTEGER NOT NULL, ends INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'open', buyer INTEGER, final INTEGER, upd INTEGER NOT NULL, seen_s INTEGER NOT NULL DEFAULT 1)`,
  `CREATE INDEX IF NOT EXISTS listings_st ON listings (status, ends)`,
  `CREATE INDEX IF NOT EXISTS listings_seller ON listings (seller, status)`,
  `CREATE TABLE IF NOT EXISTS offers (id INTEGER PRIMARY KEY, lid INTEGER NOT NULL, buyer INTEGER NOT NULL, amount INTEGER NOT NULL, paid INTEGER NOT NULL DEFAULT 1,
    t INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'open', upd INTEGER NOT NULL, seen_b INTEGER NOT NULL DEFAULT 1, seen_s INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS offers_lid ON offers (lid, status)`,
  `CREATE INDEX IF NOT EXISTS offers_buyer ON offers (buyer, status)`,
  `CREATE TABLE IF NOT EXISTS clans (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, descr TEXT NOT NULL DEFAULT '', open INTEGER NOT NULL DEFAULT 1,
    created INTEGER NOT NULL, pday TEXT NOT NULL DEFAULT '', pn INTEGER NOT NULL DEFAULT 0, popened INTEGER NOT NULL DEFAULT 0, donated INTEGER NOT NULL DEFAULT 0, god INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS cmembers (uid INTEGER PRIMARY KEY, cid INTEGER NOT NULL, role TEXT NOT NULL DEFAULT 'member', joined INTEGER NOT NULL, dday TEXT NOT NULL DEFAULT '', dn INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS cmembers_cid ON cmembers (cid)`,
  `CREATE TABLE IF NOT EXISTS ccol (cid INTEGER NOT NULL, card INTEGER NOT NULL, n INTEGER NOT NULL CHECK (n >= 0), PRIMARY KEY (cid, card))`,
  `CREATE TABLE IF NOT EXISTS creq (cid INTEGER NOT NULL, uid INTEGER NOT NULL, kind TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (cid, uid))`,
  `CREATE TABLE IF NOT EXISTS clog (id INTEGER PRIMARY KEY, cid INTEGER NOT NULL, uid INTEGER, kind TEXT NOT NULL, data TEXT NOT NULL DEFAULT '', t INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS clog_cid ON clog (cid, id)`,
  /* Clan 2.0 (Test Admin, Schlüssel 'clan2', 12.12.2026): Wochen-Boss, Treffer je Mitglied, benutzte Karten, Belohnungen */
  `CREATE TABLE IF NOT EXISTS cboss (cid INTEGER NOT NULL, wk TEXT NOT NULL, lvl INTEGER NOT NULL, hp INTEGER NOT NULL, maxhp INTEGER NOT NULL, PRIMARY KEY (cid, wk))`,
  `CREATE TABLE IF NOT EXISTS cbhit (cid INTEGER NOT NULL, wk TEXT NOT NULL, uid INTEGER NOT NULL, dmg INTEGER NOT NULL DEFAULT 0, hits INTEGER NOT NULL DEFAULT 0, hday TEXT NOT NULL DEFAULT '', hn INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (cid, wk, uid))`,
  `CREATE TABLE IF NOT EXISTS cbused (uid INTEGER NOT NULL, wk TEXT NOT NULL, card INTEGER NOT NULL, PRIMARY KEY (uid, wk, card))`,
  `CREATE TABLE IF NOT EXISTS cbkill (cid INTEGER NOT NULL, wk TEXT NOT NULL, lvl INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (cid, wk, lvl))`,
  `CREATE TABLE IF NOT EXISTS cbclaim (uid INTEGER NOT NULL, k TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (uid, k))`,
  `CREATE TABLE IF NOT EXISTS cweek (cid INTEGER NOT NULL, wk TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (cid, wk, k))`,
  /* 1.22: Grading (gegradete Einzelkarten in Hülle) + erstes Ziehdatum je Karte */
  `CREATE TABLE IF NOT EXISTS graded (id INTEGER PRIMARY KEY, uid INTEGER NOT NULL, card INTEGER NOT NULL, grade INTEGER NOT NULL, seed INTEGER NOT NULL,
    year INTEGER NOT NULL, t INTEGER NOT NULL, ready INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'grading', seen INTEGER NOT NULL DEFAULT 0, price INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS graded_uid ON graded (uid, status)`,
  /* 1.23: 1-von-1-Karten – wer sie als Erster zieht, hat das einzige Exemplar (Admin-Ziehungen zählen nicht) */
  `CREATE TABLE IF NOT EXISTS oneone (card INTEGER PRIMARY KEY, uid INTEGER NOT NULL, t INTEGER NOT NULL)`,
  /* Weihnachts-Event 2026 (Test Admin, Schlüssel 'xev'): Zähler je Spieler + eingelöste Aufgaben */
  `CREATE TABLE IF NOT EXISTS xev (uid INTEGER NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (uid, k))`,
  `CREATE TABLE IF NOT EXISTS xclaim (uid INTEGER NOT NULL, task INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (uid, task))`,
  `CREATE TABLE IF NOT EXISTS gtask (uid INTEGER NOT NULL, wk INTEGER NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (uid, wk, k))`,
  `CREATE TABLE IF NOT EXISTS gclaim (uid INTEGER NOT NULL, wk INTEGER NOT NULL, task INTEGER NOT NULL, PRIMARY KEY (uid, wk, task))`,
  `CREATE TABLE IF NOT EXISTS gfree (uid INTEGER PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS once (uid INTEGER NOT NULL, k TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (uid, k))`, // einmalige Geschenke (nie doppelt)
  `CREATE TABLE IF NOT EXISTS pullstat (card INTEGER PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS fe_first (card INTEGER PRIMARY KEY, uid INTEGER NOT NULL, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS fe_given (uid INTEGER NOT NULL, card INTEGER NOT NULL, PRIMARY KEY (uid, card))`,
  /* 16.12.2026: wie oft die Karte im Umlauf war, als die First Edition vergeben wurde; Vitrine-Einkommen (bank = schon verdient, rate = Coins/Tag) */
  `CREATE TABLE IF NOT EXISTS fe_info (card INTEGER PRIMARY KEY, n INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS vitrine (uid INTEGER PRIMARY KEY, t INTEGER NOT NULL, bank INTEGER NOT NULL DEFAULT 0, rate INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)`,
  `CREATE TABLE IF NOT EXISTS cfirst (card INTEGER PRIMARY KEY, uid INTEGER NOT NULL, t INTEGER NOT NULL)`,
  /* Clan 3 (15.12.2026, Test Admin, Schlüssel clan3): Clan-Ränge 1–10, Boss-Schaden je Tag, bester Rang je Woche, besiegte Level mit Rang */
  `CREATE TABLE IF NOT EXISTS crank (cid INTEGER PRIMARY KEY, pts INTEGER NOT NULL DEFAULT 0, day TEXT NOT NULL DEFAULT '', lost INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS cbday (cid INTEGER NOT NULL, day TEXT NOT NULL, dmg INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (cid, day))`,
  `CREATE TABLE IF NOT EXISTS cbest (cid INTEGER NOT NULL, wk TEXT NOT NULL, best INTEGER NOT NULL, PRIMARY KEY (cid, wk))`,
  `CREATE TABLE IF NOT EXISTS ckill (cid INTEGER NOT NULL, wk TEXT NOT NULL, lvl INTEGER NOT NULL, rank INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (cid, wk, lvl))`,
  /* Online-Status (15.12.2026): wann zuletzt aktiv – höchstens 1 Schreibzugriff pro Minute und Spieler */
  `CREATE TABLE IF NOT EXISTS seen (uid INTEGER PRIMARY KEY, t INTEGER NOT NULL)`,
  /* Gens (15.12.2026, Test Admin, Schlüssel gens): eigene Packs je Gen */
  `CREATE TABLE IF NOT EXISTS gpacks (uid INTEGER NOT NULL, gen INTEGER NOT NULL, n INTEGER NOT NULL, t INTEGER NOT NULL, bonus INTEGER NOT NULL DEFAULT 0, opened INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (uid, gen))`,
  `CREATE TABLE IF NOT EXISTS gchat (id INTEGER PRIMARY KEY, uid INTEGER NOT NULL, body TEXT NOT NULL, t INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS gchat_ut ON gchat (uid, t)`,
  /* 12.12.2026: begrenzte Exemplare je Karte (Black Hole 401 = 1 von 5), k = laufende Nummer */
  `CREATE TABLE IF NOT EXISTS limited (card INTEGER NOT NULL, k INTEGER NOT NULL, uid INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (card, k))`,
  /* 20.12.2026: 1-von-X-Exemplare mit Zieher (puller, bleibt beim Verkauf) und aktuellem Besitzer (own; NULL = zurückgegeben → wieder ziehbar) */
  /* 20.12.2026 (Test): Silber/Gold/Diamant-Freakcoins, Händler-Käufe je 6-Std-Fenster, Auto-Öffner, XP-Trees */
  `CREATE TABLE IF NOT EXISTS wallet2 (uid INTEGER PRIMARY KEY, s INTEGER NOT NULL DEFAULT 0 CHECK (s >= 0), g INTEGER NOT NULL DEFAULT 0 CHECK (g >= 0), d INTEGER NOT NULL DEFAULT 0 CHECK (d >= 0))`,
  `CREATE TABLE IF NOT EXISTS tradeuse (uid INTEGER NOT NULL, win INTEGER NOT NULL, k INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (uid, win, k))`,
  `CREATE TABLE IF NOT EXISTS abox (uid INTEGER PRIMARY KEY, kind TEXT NOT NULL, lvl INTEGER NOT NULL, n INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0, t0 INTEGER NOT NULL, per INTEGER NOT NULL, top TEXT NOT NULL DEFAULT '[]', got INTEGER NOT NULL DEFAULT 0, nw INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS pstake (gid INTEGER PRIMARY KEY, c TEXT NOT NULL, n INTEGER NOT NULL)`, // 20.12.2026: Poker-Einsatz in frei wählbarer Münze
  `CREATE TABLE IF NOT EXISTS trlvl (uid INTEGER PRIMARY KEY, r INTEGER NOT NULL, l INTEGER NOT NULL)`, // 20.12.2026: Händler-Rang (1–3) und Level (1–5)
  `CREATE TABLE IF NOT EXISTS ulim (uid INTEGER NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (uid, day))`, // 21.12.2026: Aktionen je Spieler und Tag (Schutz vor Server-Überlastung)
  `CREATE TABLE IF NOT EXISTS gcnt (uid INTEGER PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0, id INTEGER NOT NULL DEFAULT 0)`, // 22.12.2026: Zwischenstand der gegradeten Karten (n bis Nummer id) – XP zählt nur noch die neuen dazu
  `CREATE TABLE IF NOT EXISTS scd (uid INTEGER PRIMARY KEY, until INTEGER NOT NULL)`, // 21.12.2026: Slot – Sperre bis die Bonus-Animation vorbei ist
  `CREATE TABLE IF NOT EXISTS xpb (uid INTEGER PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)`, // 20.12.2026 23:10: Extra-XP (z. B. Clan-Belohnungen)
  `CREATE TABLE IF NOT EXISTS ulvl (uid INTEGER PRIMARY KEY, rl INTEGER NOT NULL DEFAULT 0, fr TEXT NOT NULL DEFAULT '')`, // 20.12.2026: Spieler-Level – abgeholte Level-Belohnung + gewählter Rahmen
  `CREATE TABLE IF NOT EXISTS xday (uid INTEGER NOT NULL, k TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY (uid, k))`,
  `CREATE TABLE IF NOT EXISTS xpt (uid INTEGER NOT NULL, tree INTEGER NOT NULL, lvl INTEGER NOT NULL, PRIMARY KEY (uid, tree))`,
  `CREATE TABLE IF NOT EXISTS lcopy (card INTEGER NOT NULL, k INTEGER NOT NULL, puller INTEGER NOT NULL, own INTEGER, t INTEGER NOT NULL, PRIMARY KEY (card, k))`,
  /* 15.12.2026: Promo-Pack – t = letztes Tages-Pack, n = geöffnete Tages-Packs (jedes 10. garantiert Promo), bonus = Promo-Packs aus dem Slot */
  `CREATE TABLE IF NOT EXISTS ppack (uid INTEGER PRIMARY KEY, t INTEGER NOT NULL DEFAULT 0, n INTEGER NOT NULL DEFAULT 0, bonus INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS firstpull (uid INTEGER NOT NULL, card INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (uid, card))`,
  /* 19.12.2026 Server-Entlastung: gezogene Karten sammeln sich je Spieler in EINER Zeile (JSON) und wandern gebündelt in col */
  `CREATE TABLE IF NOT EXISTS colbuf (uid INTEGER PRIMARY KEY, v TEXT NOT NULL, t INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS cbuf (uid INTEGER PRIMARY KEY, v TEXT NOT NULL, t INTEGER NOT NULL)`, // 21.12.2026: Zähler-Puffer (Pack-Zähler, Aufgaben, Event, Statistik) – 1 Zeile statt ~6 je Pack-Öffnen
  /* 19.12.2026: geöffnete Packs je Sorte (n1 normal Gen 1, g1 Gold Gen 1, p1 Promo, n2/g2 Gen 2 …) – eine JSON-Zeile je Spieler */
  `CREATE TABLE IF NOT EXISTS pcnt (uid INTEGER PRIMARY KEY, v TEXT NOT NULL)`,
  /* 19.12.2026 (Test Admin, Schlüssel g2rew / cpack): Gratis-Gold-Packs je Gen ab 2 und Clan-Packs */
  `CREATE TABLE IF NOT EXISTS gfreeg (uid INTEGER NOT NULL, gen INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (uid, gen))`,
  `CREATE TABLE IF NOT EXISTS cpk (uid INTEGER PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0, rk INTEGER NOT NULL DEFAULT 1)`,
  `CREATE INDEX IF NOT EXISTS listings_seen ON listings (seller, seen_s)`,
  `CREATE TABLE IF NOT EXISTS auctions (lid INTEGER PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)`, // 23.12.2026: Auktion = Zeile in listings (price = Mindestgebot) + Zeile hier; Höchstgebot = das eine offene Angebot in offers
  `CREATE INDEX IF NOT EXISTS offers_seen ON offers (buyer, seen_b)`,
  `CREATE INDEX IF NOT EXISTS friends_b ON friends (b, ok)`,
  `CREATE INDEX IF NOT EXISTS graded_uid_id ON graded (uid, id)`,
  /* 24.12.2026: Casino je Spieler – wag = am Slot gesetzt (Bronze-Wert), ep/chips, sh = Tree Shards, lvl/op = Casino-Tree, br = Abzweigungen, bf = laufende Item-Effekte,
     own/skin = Slot-Skins + Hintergründe, lw/lc/lb = letzter Slot-Gewinn (Echo), pk = Poker-Überstunden, ab = Bulk-Wert im Auto-Öffner */
  `CREATE TABLE IF NOT EXISTS cas (uid INTEGER PRIMARY KEY, wag REAL NOT NULL DEFAULT 0, ep INTEGER NOT NULL DEFAULT 0, chips INTEGER NOT NULL DEFAULT 0 CHECK (chips >= 0), sh INTEGER NOT NULL DEFAULT 0 CHECK (sh >= 0), lvl INTEGER NOT NULL DEFAULT 0, op INTEGER NOT NULL DEFAULT 0, n INTEGER NOT NULL DEFAULT 0,
    bf TEXT NOT NULL DEFAULT '{}', br TEXT NOT NULL DEFAULT '{}', own TEXT NOT NULL DEFAULT '[]', skin TEXT NOT NULL DEFAULT '', lw REAL NOT NULL DEFAULT 0, lc TEXT NOT NULL DEFAULT 'b', lb REAL NOT NULL DEFAULT 0, pk TEXT NOT NULL DEFAULT '', ab REAL NOT NULL DEFAULT 0, ci REAL NOT NULL DEFAULT 0, co REAL NOT NULL DEFAULT 0, rr TEXT NOT NULL DEFAULT '', gsk TEXT NOT NULL DEFAULT '', wsk TEXT NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS pbg (uid INTEGER PRIMARY KEY, bg TEXT NOT NULL)`, // 27.12.2026: aktiver Spielhintergrund (fremdes Profil)
  `CREATE TABLE IF NOT EXISTS inv (uid INTEGER NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL CHECK (n >= 0), PRIMARY KEY (uid, k))`,
  /* Sperre für den Tausch: Einfügen schlägt immer fehl → ganzer Tausch wird zurückgerollt */
  `CREATE TABLE IF NOT EXISTS guard (x INTEGER CHECK (x = 0))`,
  `CREATE TABLE IF NOT EXISTS poker (id INTEGER PRIMARY KEY, uid INTEGER NOT NULL, lvl INTEGER NOT NULL, b1 TEXT NOT NULL, b2 TEXT NOT NULL, p TEXT, status TEXT NOT NULL DEFAULT 'open', res TEXT, t INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS poker_ut ON poker (uid, t)`
];
let schemaReady = false;

/* ---------- Hilfen ---------- */
class Fail extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const fail = (status, msg) => { throw new Fail(status, msg); };
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const unhex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
const sha256 = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
async function hashPw(pw, saltHex) {
  const salt = saltHex ? unhex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITER }, key, 256);
  return `pbkdf2$${PBKDF2_ITER}$${hex(salt)}$${hex(bits)}`;
}
async function checkPw(pw, stored) {
  const [, it, salt, h] = stored.split('$');
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: +it }, key, 256));
  let d = bits.length ^ h.length; for (let i = 0; i < bits.length; i++) d |= bits.charCodeAt(i) ^ h.charCodeAt(i);
  return d === 0;
}
const validName = n => typeof n === 'string' && /^[\p{L}\p{N} _.\-]{2,16}$/u.test(n) && n.trim() === n && !/\s{2}/.test(n);
const cardOk = id => Number.isInteger(id) && !EXCLUDED.has(id) && ((id > 1000 && id < 10000 && (FE_SET.has(id - 1000) || PDES.has(id - 1000))) || (id > GFE_OFF && feAble(id - GFE_OFF)) || (id >= 1 && id <= TOTAL) || (id >= RANGE.x4[0] && id <= RANGE.x5[1]) || (id >= RANGE.k1[0] && id <= RANGE.k2[1]) || id === 401 || id === 402 || isCC(id) || GEN_ID.has(id) || DES.has(id) || !!SPECIAL[id]);
/* Kronen-Karten (301–320): nicht handelbar (Markt, Tausch, Clan-Spende), nicht im Glücksrad/Poker */
/* First Edition (14.12.2026): für jede Karte ab ✦✦ (✦✦, ✦✦✦, Promo, Weihnachten, Kronen, 1 von 1) bekommt der erste Spieler (ohne Admin),
   der sie gezogen hat, eine First-Edition-Version (ID = 1000 + Karte). Der Admin bekommt jede einmal. Nicht handelbar. */
const FE_OFF = 1000, FE_RAR = new Set(['x2', 'x3', 'x4', 'x5', 'k1', 'k2', 'u1', 'u2']);
const FE_IDS = Object.entries(RANGE).filter(([k]) => FE_RAR.has(k)).flatMap(([, [a, b]]) => [...Array(b - a + 1)].map((_, i) => a + i));
const FE_SET = new Set(FE_IDS);
const isCrown = id => (id >= 301 && id <= 320) || id === 401 || id === 402 || isFE(id) || isCC(id) || limOf(id) > 0 || (id > 10000 && ['k1', 'k2', 'u1', 'u2'].includes(RAR_OF(id))); // Kronen-, 1-von-1-, First-Edition- und Clan-Karten
const GFE_OFF = 500000; // 19.12.2026: First Edition von Gen-Karten = 500000 + Karte (Gen 1 bleibt 1000 + Karte)
const GEN_FE = new Set(['x3', 's5', 'd1', 'u1', 'u2']); // Gen ≥ 2: ✦✦✦, Gold, Sonder-Designs, 1 von 1 haben eine First Edition
const isFE = id => (id > 1000 && id < 10000) || (id > GFE_OFF && id < GFE_OFF + 100000);
const feBase = id => id > GFE_OFF ? id - GFE_OFF : id - FE_OFF;
const feOf = base => base > 10000 ? base + GFE_OFF : base + FE_OFF;
const feAble = id => FE_SET.has(id) || (GEN_ID.has(id) && GEN_FE.has(GEN_ID.get(id).rar));
function isCC(id) { return id >= 501 && id <= 516; } // Clan-Karten (15.12.2026, Test Admin): nur über Clan-Boss und Clan-Aufgaben // First Edition: graden, Vitrine, Profilbild ja – handeln, verkaufen, spenden, Rad, Poker, Boss nein
const noFE = id => { if (isFE(id)) fail(409, 'First-Edition-Karten kann man nicht handeln, verkaufen oder einsetzen'); if (isCC(id)) fail(409, 'Clan-Karten kann man nicht handeln, verkaufen oder einsetzen'); };
const noCrown = id => { if (isCrown(id)) fail(409, 'Kronen- und 1-von-1-Karten kann man nicht handeln oder abgeben'); };
/* 15.12.2026 (Test Admin, Schlüssel 'tradeall'): ALLE Karten handelbar (Markt + Tausch) – auch First Edition, Kronen, 1 von 1, Clan-Karten.
   Tausch „gleiche Seltenheit“: First Edition nur gegen First Edition derselben Grund-Seltenheit (Seltenheit „fe“ + Grundseltenheit). */
const swRar = id => (isFE(id) ? 'fe' + RAR_OF(feBase(id)) : RAR_OF(id));
const fmtC = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const parseItems = arr => {
  if (!Array.isArray(arr) || arr.length > 20) fail(400, 'Ungültige Kartenliste');
  const m = new Map();
  for (const it of arr) {
    const [id, n] = Array.isArray(it) ? it : [it, 1];
    if (!cardOk(id) || !Number.isInteger(n) || n < 1 || n > 99) fail(400, 'Ungültige Karte im Angebot'); noFE(id);
    m.set(id, (m.get(id) || 0) + n);
  }
  return [...m.entries()];
};

/* ---------- Packs ---------- */
function pick(table) {
  let r = Math.random() * table.reduce((a, [, w]) => a + w, 0);
  for (const [k, w] of table) if ((r -= w) <= 0) return k;
  return table[table.length - 1][0];
}
const RIDS = new Map(); const cardOf = rar => { let ids = RIDS.get(rar); if (!ids || ids.x !== EXCLUDED.size) { const [a, b] = RANGE[rar]; ids = []; for (let i = a; i <= b; i++) if (!EXCLUDED.has(i)) ids.push(i); ids.x = EXCLUDED.size; RIDS.set(rar, ids); } return ids[Math.floor(Math.random() * ids.length)]; }; // 24.12.2026: Liste je Seltenheit gemerkt
function roll(u, sure) {
  const god = !!sure || Math.random() < GOD_CHANCE;
  const rars = god
    ? [...Array(5)].map(() => pick(RATES.g15)).concat([...Array(4)].map(() => pick(RATES.g69)), [pick(RATES.g10)])
    : [pick(RATES.s13), pick(RATES.s13), pick(RATES.s13), pick(RATES.s4), pick(RATES.s5)];
  return { god, ids: rars.map(cardOf) };
}
function tick(u, now) {
  if (u.packs_n >= MAXP) { u.packs_t = now; return; }
  const gained = Math.floor((now - u.packs_t) / PERIOD);
  if (gained > 0) { u.packs_n = Math.min(MAXP, u.packs_n + gained); u.packs_t = u.packs_n >= MAXP ? now : u.packs_t + gained * PERIOD; }
}
const meOf = u => ({
  name: u.name, admin: !!u.admin, test: !!(u.admin && u.test), created: u.created,
  packs: { n: u.packs_n, t: u.packs_t }, bonus: u.bonus, opened: u.opened, god: u.god,
  showcase: JSON.parse(u.showcase || '[]'), period: PERIOD, max: MAXP
});

/* ---------- Datenbank ---------- */
const one = (db, sql, ...a) => db.prepare(sql).bind(...a).first();
const all = async (db, sql, ...a) => (await db.prepare(sql).bind(...a).all()).results || [];
const run = (db, sql, ...a) => db.prepare(sql).bind(...a).run();
async function ensureSchema(db) {
  if (schemaReady) return;
  /* 22.12.2026: Tabellen nur anlegen, wenn sich die Liste geändert hat (vorher ~130 Befehle bei jedem Kaltstart → langsamer erster Aufruf) */
  let h = 5381; for (const q of SCHEMA) for (let i = 0; i < q.length; i++) h = (h * 33 ^ q.charCodeAt(i)) >>> 0;
  const ver = `${SCHEMA.length}.${h}`;
  try { const v = await db.prepare("SELECT v FROM meta WHERE k = 'schemav'").first(); if (v && v.v === ver) { schemaReady = true; return; } } catch { /* Tabelle fehlt noch */ }
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  const fx = await db.prepare("INSERT OR IGNORE INTO meta (k, v) VALUES ('fpfill', ?)").bind(String(Date.now())).run(); // 19.12.2026: Gold-Freischaltung liest nur noch firstpull
  if (fx.meta && fx.meta.changes) await db.prepare('INSERT OR IGNORE INTO firstpull (uid, card, t) SELECT uid, card, 0 FROM col WHERE n > 0').run();
  const pc = await db.prepare("INSERT OR IGNORE INTO meta (k, v) VALUES ('pcnt1', ?)").bind(String(Date.now())).run(); // Pack-Zähler je Sorte einmalig aus dem Bisherigen schätzen
  if (pc.meta && pc.meta.changes) await db.prepare(`INSERT OR IGNORE INTO pcnt (uid, v)
    SELECT u.id, json_object('n1', MAX(0, u.opened - COALESCE(gg.g, 0) - COALESCE(p.n, 0) - COALESCE(q.opened, 0)), 'g1', COALESCE(gg.g, 0), 'p1', COALESCE(p.n, 0), 'n2', COALESCE(q.opened, 0))
    FROM users u LEFT JOIN (SELECT uid, SUM(n) AS g FROM gtask WHERE k = 'gpack' GROUP BY uid) gg ON gg.uid = u.id
    LEFT JOIN ppack p ON p.uid = u.id LEFT JOIN gpacks q ON q.uid = u.id AND q.gen = 2`).run();
  await db.prepare("INSERT INTO meta (k, v) VALUES ('schemav', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v").bind(ver).run();
  schemaReady = true;
}
async function userByName(db, name) {
  const u = await one(db, 'SELECT * FROM users WHERE name = ?', String(name || '').trim());
  if (!u) fail(404, `Spieler „${String(name || '').slice(0, 20)}“ gibt es nicht`);
  return u;
}
/* 21.12.2026: Neue Apps (?cd=1) bekommen nach Aktionen nur die Änderung der Sammlung (cd = Karte → ±Anzahl) statt der ganzen Sammlung (las jedes Mal ~350 Zeilen) */
const colRet = async (db, u, d) => { if (u._cd && d) { const o = {}; for (const [k, v] of d) if (v) o[k] = (o[k] || 0) + v; return { cd: o }; } return { col: await colOf(db, u.id) }; };
async function ownedSet(db, uid, ids) { // nur diese Karten nachsehen (inkl. Puffer)
  ids = [...new Set(ids)].filter(Number.isInteger); if (!ids.length) return new Set();
  const [rows, b] = await Promise.all([all(db, `SELECT card, n FROM col WHERE uid = ? AND card IN (${ids.join(',')}) /*nobuf*/`, uid), bufOf(db, uid)]);
  const o = new Set(rows.filter(r => r.n > 0).map(r => r.card)); for (const k in b) if (b[k] > 0) o.add(+k); return o;
}
async function colOf(db, uid) {
  const [rows, b] = await Promise.all([all(db, 'SELECT card, n FROM col WHERE uid = ? AND n > 0 /*nobuf*/', uid), bufOf(db, uid)]);
  const o = {}; rows.forEach(r => { o[r.card] = r.n; }); for (const k in b) if (b[k]) o[k] = (o[k] || 0) + b[k]; return o;
}
/* ---------- 19.12.2026 Server-Entlastung (Gratis-Limit 100.000 geschriebene Zeilen/Tag) ----------
   Pack-Ziehungen schreiben nicht mehr eine col-Zeile pro Karte, sondern EINE Zeile je Spieler (colbuf, JSON card→Anzahl).
   Vor jeder anderen Abfrage, die col benutzt, wird der Puffer des Spielers in col übertragen (colGuard); alte Puffer werden nebenbei geleert. */
const bufOf = async (db, uid) => { const r = await db.prepare('SELECT v FROM colbuf WHERE uid = ?').bind(uid).first(); try { return r ? JSON.parse(r.v) : {}; } catch { return {}; } };
/* 19.12.2026: D1 erlaubt höchstens 127 Werte pro json_set (= 63 Karten) – darum in 40er-Stücken verschachteln (vorher scheiterte das Übertragen großer Puffer → Grading & Co. mit Fehler 500) */
const jNest = (col, pairs) => { let e = col; for (let i = 0; i < pairs.length; i += 40) e = `json_set(${e}, ${pairs.slice(i, i + 40).join(', ')})`; return e; };
const jAdd = (col, m) => jNest(col, m.map(([id, k]) => `'$."${+id}"', COALESCE(json_extract(${col}, '$."${+id}"'), 0) + ${+k}`));
const bufAdd = (db, uid, m, now) => db.prepare(`INSERT INTO colbuf (uid, v, t) VALUES (?, ?, ?) ON CONFLICT (uid) DO UPDATE SET v = ${jAdd('v', m)}`).bind(uid, JSON.stringify(Object.fromEntries(m.map(([id, k]) => [String(+id), +k]))), now);
/* ===== 21.12.2026: Zähler-Puffer. Beim Pack-Öffnen landen Zähler in EINER Zeile (cbuf) statt in 5–6 Tabellen.
   Schlüssel: s = gezogene Karten (stats.pulled) · p.<Art> = Pack-Zähler (pcnt) · x.<k> = Event (xev) · g.<Woche>.<k> = Gold-Aufgaben (gtask) · t.<Tag>.<k> = Tagesaufgaben (taskp).
   Lesende Stellen rechnen den Puffer dazu (cbOf); übertragen wird nach 10 Min. bzw. von der Aufräum-Runde. */
const CB_KEY = /^[a-z0-9.\-]{1,40}$/;
const cbAdd = (db, uid, m, now, ret) => { m = m.filter(([k, n]) => CB_KEY.test(k) && n > 0); if (!m.length) return null;
  return db.prepare(`INSERT INTO cbuf (uid, v, t) VALUES (?, ?, ?) ON CONFLICT (uid) DO UPDATE SET v = ${jNest('v', m.map(([k, n]) => `'$."${k}"', COALESCE(json_extract(v, '$."${k}"'), 0) + ${+n}`))}${ret ? ' RETURNING v, t' : ''}`).bind(uid, JSON.stringify(Object.fromEntries(m.map(([k, n]) => [k, +n]))), now); };
const cbRow = async (db, uid) => { const r = await db.prepare('SELECT v, t FROM cbuf WHERE uid = ?').bind(uid).first(); if (!r) return null; try { return { v: JSON.parse(r.v), t: r.t }; } catch { return null; } };
const cbOf = async (db, uid) => ((await cbRow(db, uid)) || { v: {} }).v;
const cbPick = (v, pre) => { const o = {}; for (const k in v) if (k.startsWith(pre) && v[k] > 0) o[k.slice(pre.length)] = v[k]; return o; };
async function cbFlush(db, uid) {
  const r = await cbRow(db, uid); if (!r) return 0;
  const m = Object.entries(r.v).filter(([k, n]) => CB_KEY.test(k) && n > 0), st = [];
  for (const [k, n] of m) {
    const [a, b, c] = k.split('.');
    if (a === 's') st.push(db.prepare('UPDATE stats SET pulled = pulled + ? WHERE uid = ?').bind(n, uid));
    else if (a === 'p') st.push(db.prepare(`INSERT INTO pcnt (uid, v) VALUES (?, json_object(?, ?)) ON CONFLICT (uid) DO UPDATE SET v = json_set(v, '$.' || ?, COALESCE(json_extract(v, '$.' || ?), 0) + ?)`).bind(uid, b, n, b, b, n));
    else if (a === 'x') st.push(xBumpSt(db, uid, b, n));
    else if (a === 'g') st.push(db.prepare('INSERT INTO gtask (uid, wk, k, n) VALUES (?, ?, ?, ?) ON CONFLICT (uid, wk, k) DO UPDATE SET n = n + excluded.n').bind(uid, +b, c, n));
    else if (a === 'w') { const [, cid, wk, ck] = k.split('.'); if (CWEEK.find(x => x.k === ck)) st.push(cweekStmt(db, +cid, ck, n, wk)); }
    else if (a === 't') st.push(db.prepare('INSERT INTO taskp (uid, day, k, n) VALUES (?, ?, ?, ?) ON CONFLICT (uid, day, k) DO UPDATE SET n = n + excluded.n').bind(uid, b, c, n));
  }
  if (!m.length) { await run(db, 'DELETE FROM cbuf WHERE uid = ?', uid); return 0; }
  st.push(db.prepare(`UPDATE cbuf SET v = ${jNest('v', m.map(([k, n]) => `'$."${k}"', json_extract(v, '$."${k}"') - ${+n}`))} WHERE uid = ?`).bind(uid),
    db.prepare('DELETE FROM cbuf WHERE uid = ? AND NOT EXISTS (SELECT 1 FROM json_each(cbuf.v) WHERE value != 0)').bind(uid));
  await db.batch(st); return m.length;
}
const pcOf = async (db, uid, cb) => { const [r, b] = await Promise.all([db.prepare('SELECT v FROM pcnt WHERE uid = ?').bind(uid).first(), cb || cbOf(db, uid)]); let o = {}; try { o = r ? JSON.parse(r.v) : {}; } catch { o = {}; }
  const add = cbPick(b, 'p.'); for (const k in add) o[k] = (o[k] || 0) + add[k]; return o; };
async function colFlush(db, uid, only = null) { // only = nur diese Karten übertragen (22.12.2026)
  const r = await db.prepare('SELECT v FROM colbuf WHERE uid = ?').bind(uid).first(); if (!r) return 0;
  let m; try { m = Object.entries(JSON.parse(r.v)).filter(([id, k]) => +id > 0 && +k > 0).map(([id, k]) => [+id, +k]); } catch { m = []; }
  if (only) { m = m.filter(([id]) => only.has(id)); if (!m.length) return 0; }
  const st = [];
  for (let i = 0; i < m.length; i += 80) { const part = m.slice(i, i + 80);
    st.push(...part.map(([id, k]) => db.prepare('INSERT INTO col (uid, card, n) VALUES (?, ?, ?) ON CONFLICT (uid, card) DO UPDATE SET n = n + excluded.n').bind(uid, id, k)),
      db.prepare(`UPDATE colbuf SET v = ${jNest('v', part.map(([id, k]) => `'$."${id}"', json_extract(v, '$."${id}"') - ${k}`))} WHERE uid = ?`).bind(uid)); }
  st.push(db.prepare(`DELETE FROM colbuf WHERE uid = ? AND NOT EXISTS (SELECT 1 FROM json_each(colbuf.v) WHERE value != 0)`).bind(uid));
  await db.batch(st); return m.length;
}
let bufSweep = 0;
async function bufSweepOld(db) { // Puffer, die länger als 20 Min. liegen, in col übertragen (Bestenlisten bleiben aktuell)
  if (Date.now() - bufSweep < 300000) return; bufSweep = Date.now();
  const old = await all(db, 'SELECT uid FROM colbuf WHERE t < ? LIMIT 5', Date.now() - 7200000); // 22.12.2026: 2 Std. statt 20 Min. – mehrfach gezogene Karten werden zusammengefasst
  for (const r of old) await colFlush(db, r.uid);
  for (const r of await all(db, 'SELECT uid FROM cbuf WHERE t < ? LIMIT 5', Date.now() - 1200000)) await cbFlush(db, r.uid); // 21.12.2026: Zähler-Puffer
}
/* 22.12.2026: gegradete Karten zählen las je Aufruf alle Hüllen des Spielers (bis ~1.700 Zeilen, größter Leser am 21.12.) → Zwischenstand gcnt + nur die neueren */
const GNEW = '(SELECT COUNT(*) FROM graded g WHERE g.uid = u.id AND g.id > COALESCE((SELECT id FROM gcnt gc WHERE gc.uid = u.id), 0))';
const GCNT = `(COALESCE((SELECT n FROM gcnt gc WHERE gc.uid = u.id), 0) + ${GNEW})`;
const COL_RE = /\b(?:FROM|INTO|UPDATE|JOIN)\s+col\b/i;
/* 22.12.2026: Abfragen, die genau EINE Karte betreffen (Verkauf, Grading, Rad, Tausch …) übertragen nur noch diese Karte statt des ganzen Puffers
   (vorher schrieb jede solche Aktion bis zu ~300 Zeilen). Rückgabe: Stelle der Karten-Nummer in den gebundenen Werten. */
const COL_ONE = [[/^\s*SELECT n FROM col WHERE uid = \? AND card = \?\s*$/, 1], [/^\s*INSERT INTO guard \(x\) SELECT 1 WHERE NOT EXISTS \(SELECT 1 FROM col WHERE uid = \? AND card = \? AND n >= (?:1|\?)\)\s*$/, 1],
  [/^\s*UPDATE col SET n = n - 1 WHERE uid = \? AND card = \?\s*$/, 1], [/^\s*UPDATE col SET n = n - \? WHERE uid = \? AND card = \?\s*$/, 2], [/^\s*DELETE FROM col WHERE uid = \? AND card = \? AND n <= 0\s*$/, 1]];
const COL_IN = /^\s*UPDATE col SET n = n - CASE card (?:WHEN \d+ THEN \d+ ?)+ ?END WHERE uid = \? AND card IN \(([\d,]+)\)\s*$/;
const colCard = (sql, a) => { const m = COL_IN.exec(sql); if (m) return m[1].split(',').map(Number); for (const [re, i] of COL_ONE) if (re.test(sql)) return Number.isInteger(a[i]) ? [a[i]] : null; return null; };
function colGuard(db, uid) { // D1 hüllen: erste col-Abfrage einer Anfrage überträgt vorher den Puffer des Spielers
  let full = null; const part = new Set();
  const flush = () => full || (full = colFlush(db, uid));
  const need = sql => COL_RE.test(sql) && !sql.includes('/*nobuf*/') && !/^\s*INSERT INTO col\b/i.test(sql); // reines Hinzufügen braucht keinen Übertrag
  const pre = async l => { // l = [[sql, werte], …]
    if (full) return full; const ids = [];
    for (const [sql, a] of l) if (need(sql)) { const c = colCard(sql, a); if (c === null) { if (globalThis.COLDBG) console.log('col-Übertrag durch:', sql.slice(0, 100)); return flush(); } ids.push(...c); }
    const nw = [...new Set(ids)].filter(c => !part.has(c)); if (nw.length) { nw.forEach(c => part.add(c)); await colFlush(db, uid, new Set(nw)); }
  };
  const wrap = (st, sql, a = []) => ({ _st: st, _sql: sql, _a: a, bind: (...v) => wrap(st.bind(...v), sql, v),
    first: async c => { await pre([[sql, a]]); return st.first(c); }, all: async () => { await pre([[sql, a]]); return st.all(); },
    run: async () => { await pre([[sql, a]]); return st.run(); }, raw: async o => { await pre([[sql, a]]); return st.raw(o); } });
  return { prepare: sql => wrap(db.prepare(sql), sql), exec: q => db.exec(q), dump: () => db.dump(),
    batch: async l => { await pre(l.filter(x => x && x._sql).map(x => [x._sql, x._a])); return db.batch(l.map(x => (x && x._st) || x)); }, raw: db, flushCol: flush };
}
/* pullstat als eine JSON-Zeile (meta 'pstat') statt einer Zeile pro Karte */
let pstatSeeded = false;
const PST_ACC = new Map(); let PST_T = Date.now();
const PSTAT_SEED = "INSERT OR IGNORE INTO meta (k, v) SELECT 'pstat', COALESCE((SELECT json_group_object(card, n) FROM pullstat), '{}') WHERE NOT EXISTS (SELECT 1 FROM meta WHERE k = 'pstat')"; // die Unterabfrage läuft nur, wenn die Zeile fehlt
let cfirstSet = null; // Karten, die schon einen „zuerst gezogen“-Eintrag haben (spart 60.000 Lese-Zugriffe am Tag)
async function friendship(db, a, b) {
  const r = await one(db, 'SELECT a, b, ok FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)', a, b, b, a);
  if (!r) return 'none';
  if (r.ok) return 'friends';
  return r.a === a ? 'outgoing' : 'incoming';
}
async function newSession(db, uid) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const now = Date.now();
  await db.batch([
    db.prepare('INSERT INTO sessions (th, uid, expires) VALUES (?, ?, ?)').bind(await sha256(token), uid, now + SESSION_DAYS * 864e5),
    db.prepare('DELETE FROM sessions WHERE expires < ?').bind(now)
  ]);
  return token;
}
async function auth(db, req) {
  const m = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('Authorization') || '');
  if (!m) fail(401, 'Bitte anmelden');
  /* 24.12.2026: Sitzung, Spieler und „zuletzt online“ in EINER Abfrage (vorher zwei Runden bei jedem Aufruf) */
  const u = await one(db, 'SELECT s.expires AS sx, u.*, sn.t AS seen_t FROM sessions s LEFT JOIN users u ON u.id = s.uid LEFT JOIN seen sn ON sn.uid = s.uid WHERE s.th = ?', await sha256(m[1]));
  if (!u || u.sx < Date.now()) fail(401, 'Sitzung abgelaufen – bitte neu anmelden'); if (!u.id) fail(401, 'Account nicht gefunden'); delete u.sx;
  const now = Date.now(); u._last = u.seen_t || 0; if (!u.seen_t || now - u.seen_t > 150000) await run(db, 'INSERT INTO seen (uid, t) VALUES (?, ?) ON CONFLICT (uid) DO UPDATE SET t = excluded.t', u.id, now);
  delete u.seen_t;
  return u;
}

async function statsOf(db, uid, raw = false) {
  let s = await one(db, 'SELECT pulled, trades FROM stats WHERE uid = ?', uid);
  if (!s) { // erstmals: bisher gezogene Karten aus der Sammlung schätzen
    await run(db, 'INSERT OR IGNORE INTO stats (uid, pulled, trades) SELECT ?, COALESCE(SUM(n), 0), 0 FROM col WHERE uid = ?', uid, uid);
    s = await one(db, 'SELECT pulled, trades FROM stats WHERE uid = ?', uid);
  }
  if (!raw && s) { const b = await cbOf(db, uid); if (b.s) s = { ...s, pulled: s.pulled + b.s }; } // + Zähler-Puffer
  return s;
}
async function avatarOf(db, uid) {
  const r = await one(db, 'SELECT avatar FROM profile WHERE uid = ?', uid);
  try { return r && r.avatar ? JSON.parse(r.avatar) : null; } catch { return null; }
}
async function avatarsOf(db, ids) {
  if (!ids.length) return {};
  const rows = await all(db, `SELECT p.uid, p.avatar, u.name FROM profile p JOIN users u ON u.id = p.uid WHERE p.uid IN (${ids.map(() => '?').join(',')})`, ...ids);
  const o = {}; rows.forEach(r => { try { if (r.avatar) o[r.name] = JSON.parse(r.avatar); } catch { /* egal */ } }); return o;
}

/* Trophäen: Stufe 0 = noch keine, 1 = Pappe … 10 = Iced out. 27.12.2026: Slot statt Kämpfer, zweite Reihe mit Loser-Winner, Chips, Level und Rarity */
const TRO = { slot: [1e5, 1e6, 5e6, 2.5e7, 1e8, 1e9, 1e10, 1e11, 1e12, 1e13], ratio: [30, 50, 70, 85, 100, 115, 135, 160, 200, 300], chips: [1, 5, 15, 40, 100, 200, 400, 750, 1500, 3000],
  rar: [['c', 1, 'Item aus Chips'], ['u', 1, 'ungewöhnliches Item oder besser'], ['r', 1, 'seltenes Item oder besser'], ['r', 5, 'seltene Items oder besser'], ['e', 1, 'epischer Fund oder besser'], ['e', 5, 'epische Funde oder besser'], ['g', 1, 'legendärer Fund oder besser'], ['g', 5, 'legendäre Funde oder besser'], ['m', 1, 'mythischer Fund'], ['m', 3, 'mythische Funde']] };
const RQ = ['c', 'u', 'r', 'e', 'g', 'm'], TRO_MIN = 1e5;
/* Funde je Seltenheit; Konten von vor dem 27.12.2026 beginnen mit dem, was sie im Inventar und an Looks haben (die Träne aus dem Geschenk zählt nicht) */
const rrOf = (rr, inv, own) => { if (rr) return jp(rr, {}); const o = {}; for (const [k, n] of inv) { const I = ITEMS[k]; if (I && !I.nx && k !== 'tropfen') o[I.r] = (o[I.r] || 0) + n; } for (const k of own) { const r = SKR[k] || CSK[k] || (k.startsWith('bg:') ? BGR[k.slice(3)] : ''); if (r) o[r] = (o[r] || 0) + 1; } return o; };
async function troX(db, uid) { // eine Abfrage: Casino-Zeile, XP-Tree und (nur falls noch nicht gezählt) Inventar
  const r = await one(db, `SELECT c.wag, c.n, c.ci, c.co, c.rr, c.own, (SELECT SUM(lvl) FROM xpt WHERE uid = ?1) AS xp, CASE WHEN c.rr = '' THEN (SELECT GROUP_CONCAT(k || ':' || n) FROM inv WHERE uid = ?1 AND n > 0) END AS inv FROM (SELECT 1) LEFT JOIN cas c ON c.uid = ?1`, uid) || {};
  return { wag: r.wag || 0, n: r.n || 0, ci: r.ci || 0, co: r.co || 0, xp: r.xp || 0, rr: rrOf(r.rr, String(r.inv || '').split(',').filter(Boolean).map(x => [x.split(':')[0], +x.split(':')[1]]), jp(r.own, [])) };
}
function trophies(u, st, x = {}, now = Date.now()) {
  const mkL = (k, n, value, L, unit) => { let tier = 0; while (tier < L.length && value >= L[tier]) tier++; return { k, n, tier, name: tier ? TIERS[tier - 1] : null, value: Math.floor(value), prev: tier ? L[tier - 1] : 0, next: tier < L.length ? L[tier] : null, unit }; };
  const st10 = s => TIERS.map((_, i) => (i + 1) * s), months = (now - u.created) / QUARTER * 3, play = (x.ci || 0) >= TRO_MIN, rr = x.rr || {}, cnt = r => RQ.slice(RQ.indexOf(r)).reduce((a, k) => a + (rr[k] || 0), 0);
  let rt = 0; TRO.rar.forEach(([r, n], i) => { if (cnt(r) >= n) rt = i + 1; }); const nx = TRO.rar[rt];
  const list = [
    mkL('age', 'Treue', months, st10(3), 'Monate'), mkL('cards', 'Sammler', st.pulled, st10(500), 'Karten'), mkL('trades', 'Händler', st.trades, st10(10), 'Tausche'), mkL('slot', 'Slot', x.wag || 0, TRO.slot, 'Bronze gesetzt'),
    { ...mkL('ratio', 'Loser-Winner', play ? x.co / x.ci * 100 : 0, TRO.ratio, '% zurückgewonnen'), ...(play ? {} : { wait: TRO_MIN, value: Math.floor(x.ci || 0) }) }, mkL('chips', 'Chips', x.n || 0, TRO.chips, 'Chips eingeworfen'), mkL('level', 'Level', x.xp || 0, st10(5), 'Stufen im XP-Tree'),
    { k: 'rarity', n: 'Rarity', tier: rt, name: rt ? TIERS[rt - 1] : null, value: nx ? cnt(nx[0]) : cnt('m'), prev: 0, next: nx ? nx[1] : null, unit: nx ? nx[2] : 'mythische Funde' }
  ];
  if (u.admin) list.unshift({ k: 'freakmaster', n: 'Freakmaster', tier: 11, name: 'Freakmaster', special: true });
  return list;
}

/* ---------- Routen ---------- */
/* ===== 21.12.2026: Schutz vor Server-Überlastung (Gratis-Tarif: 5 Mio gelesene / 100.000 geschriebene Zeilen pro Tag für alle zusammen) =====
   - Tageslimit je Account: höchstens DAY_ACTIONS Aktionen (POST) pro Tag (Berliner Tag). Ein 100er-Pack zählt als eine Aktion.
   - Neustart-Bremse: höchstens 40 App-Starts (/api/me) pro Stunde und Server-Instanz – bremst Absturz-/Neulade-Schleifen. */
const DAY_ACTIONS = 1500;
const ME_HITS = new Map(), ULIM = new Map();
async function guardLimits(db, u, method, path) {
  if (method === 'POST') {
    /* 22.12.2026: im Speicher zählen, nur jede 10. Aktion schreiben (vorher 1 Schreibzugriff je Aktion) */
    const day = berlinDay(); let e = ULIM.get(u.id);
    if (!e || e.day !== day) { const r = await one(db, 'SELECT n FROM ulim WHERE uid = ? AND day = ?', u.id, day); e = { day, n: r ? r.n : 0, add: 0 }; ULIM.set(u.id, e); if (ULIM.size > 1000) ULIM.delete(ULIM.keys().next().value);
      if (!r) await run(db, 'DELETE FROM ulim WHERE uid = ? AND day < ?', u.id, day); }
    e.add++;
    if (e.n + e.add > DAY_ACTIONS) fail(429, `Tageslimit erreicht (${DAY_ACTIONS.toLocaleString('de-DE')} Aktionen) – ab Mitternacht geht es weiter. Schützt den Server für alle.`);
    if (e.add >= 10) { const k = e.add; e.add = 0; e.n += k; const r = await db.prepare('INSERT INTO ulim (uid, day, n) VALUES (?, ?, ?) ON CONFLICT (uid, day) DO UPDATE SET n = n + excluded.n RETURNING n').bind(u.id, day, k).first(); if (r) e.n = r.n; }
  } else if (path === '/api/me') {
    const h = Math.floor(Date.now() / 3600000), k = u.id, e = ME_HITS.get(k);
    if (!e || e.h !== h) ME_HITS.set(k, { h, n: 1 }); else if (++e.n > 40) fail(429, 'Zu viele Neustarts – bitte ein paar Minuten warten');
    if (ME_HITS.size > 1000) ME_HITS.clear();
  }
}
const routes = [], R_MAP = new Map(); // feste Adressen direkt nachschlagen, nur die mit :id der Reihe nach prüfen
const route = (method, path, fn, open = false) => { const r = { method, re: new RegExp('^' + path.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn, open }; if (path.includes(':')) routes.push(r); else if (!R_MAP.has(method + path)) R_MAP.set(method + path, r); };

route('POST', '/api/register', async ({ db, body, env }) => {
  const name = String(body.name || '').trim(), pw = String(body.pw || '');
  if (!validName(name)) fail(400, 'Name: 2–16 Zeichen, nur Buchstaben, Zahlen, Leerzeichen, _ . -');
  if (pw.length < 6 || pw.length > 128) fail(400, 'Passwort: mindestens 6 Zeichen');
  let admin = 0;
  if (name.toLowerCase() === ADMIN_NAME.toLowerCase()) {
    if (!env.ADMIN_PASSWORD || pw !== env.ADMIN_PASSWORD) fail(403, 'Dieser Name ist reserviert');
    admin = 1;
  }
  if (await one(db, 'SELECT id FROM users WHERE name = ?', name)) fail(409, 'Den Namen gibt es schon');
  const now = Date.now();
  const r = await run(db, 'INSERT INTO users (name, pw, admin, created, packs_n, packs_t, bonus) VALUES (?, ?, ?, ?, ?, ?, ?)',
    name, await hashPw(pw), admin, now, MAXP, now, GIFT);
  const u = await one(db, 'SELECT * FROM users WHERE id = ?', r.meta.last_row_id);
  await run(db, 'INSERT OR IGNORE INTO stats (uid, pulled, trades) VALUES (?, 0, 0)', u.id);
  return { token: await newSession(db, u.id), me: meOf(u), col: {}, isNew: true, trophies: trophies(u, { pulled: 0, trades: 0 }) };
}, true);

route('POST', '/api/login', async ({ db, body }) => {
  const name = String(body.name || '').trim(), pw = String(body.pw || '');
  const u = await one(db, 'SELECT * FROM users WHERE name = ?', name);
  const now = Date.now();
  if (!u) fail(401, 'Name oder Passwort falsch');
  if (u.lock_until > now) fail(429, `Zu viele Versuche – in ${Math.ceil((u.lock_until - now) / 60000)} Min. nochmal`);
  if (!(await checkPw(pw, u.pw))) {
    const f = u.fails + 1;
    await run(db, 'UPDATE users SET fails = ?, lock_until = ? WHERE id = ?', f >= 8 ? 0 : f, f >= 8 ? now + 10 * 60000 : 0, u.id);
    fail(401, 'Name oder Passwort falsch');
  }
  if (u.fails) await run(db, 'UPDATE users SET fails = 0 WHERE id = ?', u.id);
  tick(u, now);
  return { token: await newSession(db, u.id), me: meOf(u), col: await colOf(db, u.id), trophies: trophies(u, await statsOf(db, u.id), await troX(db, u.id)) };
}, true);

route('POST', '/api/logout', async ({ db, req }) => {
  const m = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('Authorization') || '');
  if (m) await run(db, 'DELETE FROM sessions WHERE th = ?', await sha256(m[1]));
  return { ok: true };
}, true);

route('GET', '/api/health', async ({ db }) => { await one(db, 'SELECT 1 AS x'); return { ok: true }; }, true); // 21.12.2026: für den „Server down“-Bildschirm
/* 21.12.2026: Admin hat kein unendliches Geld mehr – einmalig 100 Milliarden Bronze, dazu in den Einstellungen „+1 Mrd Bronze“ */
const ADM_START = 100e9, ADM_OK = new Set();
async function admMoney(db, u) {
  if (!u.admin) return; const r = await db.prepare("INSERT OR IGNORE INTO meta (k, v) VALUES ('adm100b_' || ?, '1')").bind(u.id).run();
  if (r.meta && r.meta.changes) await run(db, 'INSERT INTO wallet (uid, c, t) VALUES (?, ?, ?) ON CONFLICT (uid) DO UPDATE SET c = excluded.c', u.id, ADM_START, Date.now());
}
route('POST', '/api/admin/bronze', async ({ db, u }) => {
  if (!u.admin) fail(403, 'Nur Admin');
  await ensureWallet(db, u.id); await run(db, 'UPDATE wallet SET c = c + ? WHERE uid = ?', 1e9, u.id);
  return { coins: await coinsOf(db, u) };
});
route('GET', '/api/me', async ({ db, u }) => {
  tick(u, Date.now());
  if (on(u, 'fe')) await giveFE(db, u); // First-Edition-Karten nachreichen (Admin: alle einmal) – die App zeigt neue beim Start
  if (on(u, 'xev') && xActive()) { // Weihnachts-Event: Anmelde-Serie (Tage in Folge, Berliner Zeit)
    const day = Math.floor(Date.parse(berlinDay() + 'T00:00:00Z') / 864e5), x = await xGet(db, u.id);
    if (x.lday !== day) {
      const st = x.lday === day - 1 ? (x.streak || 0) + 1 : 1;
      await db.batch([['lday', day], ['streak', st], ['loginmax', Math.max(st, x.loginmax || 0)]].map(([k, v]) => db.prepare('INSERT INTO xev (uid, k, n) VALUES (?, ?, ?) ON CONFLICT (uid, k) DO UPDATE SET n = excluded.n').bind(u.id, k, v)));
    }
  }
  await settleMarket(db); // abgelaufene Markt-Angebote zurückgeben (betrifft nur, wer etwas gelistet hat)
  const out = { me: meOf(u), last: u._last, col: await colOf(db, u.id), trophies: trophies(u, await statsOf(db, u.id), await troX(db, u.id)), avatar: await avatarOf(db, u.id), pc: await pcOf(db, u.id) };
  if (on(u, 'lim2')) out.limn = await limNames(db, u); // 20.12.2026 (für alle): wer die 1-von-X-Karten gezogen hat
  if (on(u, 'coins')) { await ensureWallet(db, u.id); await run(db, `INSERT OR IGNORE INTO taskp (uid, day, k, n) VALUES (?, ?, 'login', 1)`, u.id, berlinDay()); out.coins = await coinsOf(db, u); }
  if (on(u, 'clans')) { const c = await clanOfUser(db, u.id); out.clan = c ? { id: c.id, name: c.name } : null; }
  return out;
});

route('POST', '/api/settings', async ({ db, u, body }) => {
  if ('test' in body) { if (!u.admin) fail(403, 'Nur für Admins'); u.test = body.test ? 1 : 0; await run(db, 'UPDATE users SET test = ? WHERE id = ?', u.test, u.id); }
  tick(u, Date.now()); return { me: meOf(u) };
});

route('POST', '/api/open', async ({ db, u }) => {
  const now = Date.now(); tick(u, now);
  const test = u.admin && u.test;
  if (!test) {
    if (u.packs_n > 0) { if (u.packs_n >= MAXP) u.packs_t = now; u.packs_n--; }
    else if (u.bonus > 0) u.bonus--;
    else fail(409, 'Gerade kein Pack verfügbar');
  }
  return openPack(db, u);
});
/* ab 1.23 (Test, nur Admin): gesammelte Packs in 10er-Chargen öffnen – erst Timer-Packs, dann Bonus-Packs */
route('POST', '/api/open10', async ({ db, u, body }) => {
  beta(u, 'open10');
  const h = +(body && body.n) === 100; if (h) beta(u, 'p100'); // 23.12.2026: 100 geschenkte Packs auf einmal (beste 10)
  const now = Date.now(); tick(u, now);
  const test = u.admin && u.test;
  const n = h ? 100 : test ? 10 : Math.min(10, u.packs_n + u.bonus);
  if (h && !test && u.packs_n + u.bonus < 100) fail(409, 'Dafür brauchst du 100 geschenkte Packs');
  if (n < 2) fail(409, 'Dafür brauchst du mindestens 2 Packs');
  if (!test) {
    const a = Math.min(u.packs_n, n);
    if (a > 0) { if (u.packs_n >= MAXP) u.packs_t = now; u.packs_n -= a; }
    u.bonus -= n - a;
  }
  return openPacks(db, u, n, [], h ? { best10: true } : {});
});
/* Pack ziehen und in die Sammlung legen (u ist bereits um das verbrauchte Pack verringert) */
async function openPack(db, u, extra = []) {
  const r = await openPacks(db, u, 1, extra);
  const { god, pulls } = r.packs[0]; delete r.packs;
  return { god, pulls, ...r };
}
/* ============ Weihnachts-Event 2026 (Test Admin, Schlüssel 'xev') ============
   8 Aufgaben, je 2 pro Woche freigeschaltet (Mo 7./14./21./28.12., 0 Uhr Berlin), Ende 31.12. 24 Uhr.
   Belohnung je Aufgabe: Packs mit leicht erhöhter Weihnachts-Chance (xboost). Alle 8: ein Weihnachts-Pack mit garantierter Weihnachtskarte. */
const XEV_START = Date.UTC(2026, 11, 6, 23), XEV_END = Date.UTC(2026, 11, 31, 23), WEEK = 7 * 864e5;
const XTASKS = [
  { id: 1, w: 0, k: 'loginmax', goal: 7, rew: 5, name: 'Melde dich an 7 Tagen in Folge an' },
  { id: 2, w: 0, k: 'packs', goal: 150, rew: 5, name: 'Öffne 150 Packs' },
  { id: 3, w: 1, k: 'grade', goal: 15, rew: 6, name: 'Lass 15 Karten graden' },
  { id: 4, w: 1, k: 'pokerwin', goal: 5, rew: 6, name: 'Gewinne 5 Poker-Spiele' },
  { id: 5, w: 2, k: 'slot', goal: 100, rew: 8, name: 'Drehe 100× am Slot' },
  { id: 6, w: 2, k: 'gum', goal: 30, rew: 8, name: 'Ziehe 30 Kugeln am Kaugummi-Automaten' },
  { id: 7, w: 3, k: 'rare', goal: 3, rew: 10, name: 'Ziehe 3 Karten ✦✦ oder seltener aus Packs' },
  { id: 8, w: 3, k: 'sell', goal: 5, rew: 10, name: 'Verkaufe 5 Karten auf dem Markt' }
];
const XRARE = new Set(['x2', 's4', 's5', 'x3', 'x4', 'x5', 'k1', 'k2', 'u1', 'u2']);
const xActive = (t = Date.now()) => t >= XEV_START && t < XEV_END;
const xBumpSt = (db, uid, k, n = 1) => db.prepare('INSERT INTO xev (uid, k, n) VALUES (?, ?, ?) ON CONFLICT (uid, k) DO UPDATE SET n = n + excluded.n').bind(uid, k, n);
const xRun = async (db, u, k, n = 1) => { if (n > 0 && on(u, 'xev') && xActive()) await xBumpSt(db, u.id, k, n).run(); if (n > 0 && GT_KEYS.has(k) && on(u, 'gold')) await gBump(db, u.id, k, n).run(); };
/* 24.12.2026: dieselben Zähler als EIN Befehl für den Zähler-Puffer (statt zwei einzelner Schreibvorgänge) */
const xCb = (u, k, n = 1) => [...(n > 0 && on(u, 'xev') && xActive() ? [[`x.${k}`, n]] : []), ...(n > 0 && GT_KEYS.has(k) && on(u, 'gold') ? [[`g.${gWeek()}.${k}`, n]] : [])];
const xGet = async (db, uid) => { const [rows, b] = await Promise.all([all(db, 'SELECT k, n FROM xev WHERE uid = ?', uid), cbOf(db, uid)]); const o = Object.fromEntries(rows.map(r => [r.k, r.n]));
  const add = cbPick(b, 'x.'); for (const k in add) o[k] = (o[k] || 0) + add[k]; return o; }; // + Zähler-Puffer

async function xState(db, u) {
  const now = Date.now(), x = await xGet(db, u.id), cl = new Set((await all(db, 'SELECT task FROM xclaim WHERE uid = ?', u.id)).map(r => r.task));
  const tasks = XTASKS.map(t => ({ id: t.id, name: t.name, goal: t.goal, rew: t.rew, prog: Math.min(t.goal, x[t.k] || 0), unlockAt: XEV_START + t.w * WEEK, unlocked: now >= XEV_START + t.w * WEEK, claimed: cl.has(t.id) }));
  return { start: XEV_START, end: XEV_END, active: xActive(now), now, tasks, xboost: x.xboost || 0, xpack: x.xpack || 0, streak: x.streak || 0, done: cl.size };
}
route('GET', '/api/xmas', async ({ db, u }) => { beta(u, 'xev'); return await xState(db, u); });
route('POST', '/api/xmas/claim', async ({ db, u, body }) => {
  beta(u, 'xev');
  const st = await xState(db, u), t = st.tasks.find(x => x.id === +(body && body.id));
  if (!t) fail(404, 'Aufgabe nicht gefunden');
  if (!t.unlocked) fail(409, 'Diese Aufgabe ist noch nicht freigeschaltet');
  if (t.claimed) fail(409, 'Schon eingelöst');
  if (t.prog < t.goal) fail(409, 'Noch nicht geschafft');
  if (Date.now() >= XEV_END) fail(409, 'Das Weihnachts-Event ist vorbei');
  const r = await db.prepare('INSERT INTO xclaim (uid, task, t) VALUES (?, ?, ?) ON CONFLICT (uid, task) DO NOTHING').bind(u.id, t.id, Date.now()).run();
  if (!r.meta || !r.meta.changes) fail(409, 'Schon eingelöst');
  u.bonus += t.rew;
  const stmts = [db.prepare('UPDATE users SET bonus = ? WHERE id = ?').bind(u.bonus, u.id), xBumpSt(db, u.id, 'xboost', t.rew)];
  if (st.done + 1 === XTASKS.length) stmts.push(xBumpSt(db, u.id, 'xpack', 1)); // alle 8 geschafft → Weihnachts-Pack
  await db.batch(stmts);
  return { ...(await xState(db, u)), me: meOf(u), got: t.rew, allDone: st.done + 1 === XTASKS.length };
});
route('POST', '/api/xmas/open', async ({ db, u }) => {
  beta(u, 'xev');
  const r = await db.prepare('UPDATE xev SET n = n - 1 WHERE uid = ? AND k = ? AND n > 0').bind(u.id, 'xpack').run();
  if (!r.meta || !r.meta.changes) fail(409, 'Du hast kein Weihnachts-Pack');
  return await openPacks(db, u, 1, [], { forceX5: true, noCount: true, kind: 'x1' });
});

/* n Packs auf einmal ziehen – alles in einem Datenbank-Schritt (entweder alle oder keins) */
async function openPacks(db, u, n, extra = [], opt = {}) {
  if (opt.gold) return openGold(db, u, n, extra, opt);
  const rolls = [...Array(n)].map(() => roll(u));
  { const c = await casOf(db, u); if (c) { const f = buffs(c.bf, 'pack'), use = {}; // 24.12.2026: Items Knisterfolie, Götterfunke
    if (f.god) { rolls[0] = roll(u, true); use.blitz = 1; }
    if (f.use.includes('folie')) { const k = Math.min(n, c.bf.folie); xpLuck(rolls.slice(0, k).filter(x => !x.god), 100, () => roll(u).ids[4]); use.folie = k; }
    if (Object.keys(use).length) extra = [...extra, casUse(db, u, use)]; } }
  await abil(db, u); xpLuck(rolls, abv(u, 'luck'), () => roll(u).ids[4]); // XP: Pack-Glück (5. Slot nochmal würfeln, bessere zählt)
  xpSpecial(u, rolls);
  const xev = on(u, 'xev');
  if (on(u, 'promo')) rolls.forEach(r => { if (Math.random() < (xev ? 10 / 8000 : 10 / 20000)) r.ids[r.ids.length - 1] = cardOf('x4'); }); // je Promo-Karte 1:20.000 pro Pack (Test Admin: 1:8.000)
  // Weihnachts-Event: Belohnungs-Packs (xboost) mit leicht erhöhter Weihnachts-Chance (je Karte 1:800 statt 1:2.500)
  let xb = 0; if (xev) { const r = await one(db, 'SELECT n FROM xev WHERE uid = ? AND k = ?', u.id, 'xboost'); xb = Math.min(n, r ? r.n : 0); }
  for (let i = 0; i < xb; i++) if (Math.random() < 5 / 800) rolls[i].ids[rolls[i].ids.length - 1] = cardOf('x5');
  if (xb) extra = [...extra, db.prepare('UPDATE xev SET n = n - ? WHERE uid = ? AND k = ?').bind(xb, u.id, 'xboost')];
  if (on(u, 'xmas')) rolls.forEach(r => { if (Math.random() < 5 / 2500) r.ids[r.ids.length - 1] = cardOf('x5'); }); // je Weihnachts-Karte 1:2.500 pro Pack
  /* 1 von 1: je Karte 1:500.000 pro Pack – das Exemplar wird vorab reserviert, damit es nie zweimal vergeben wird */
  const claimed = [];
  /* 16.12.2026 (Schlüssel 'np2', Test Admin): normale Packs nur noch mit Promo (Rose Gold) + Weihnachten als Besonderheit –
     1 von 1 / 1 von X und Sonder-Designs (Wind, Wasser …) nur noch aus Gold- bzw. Promo-Packs */
  const np2 = on(u, 'np2');
  if (on(u, 'one') && !np2) for (const r of rolls) for (const id of [401, 402]) if (Math.random() < 1 / 500000) {
    if (!(await claimCopy(db, u, id))) continue; claimed.push(id); // 20.12.2026: auch der Admin verbraucht ein Exemplar
    r.ids[r.ids.length - 1] = id; break; // höchstens eine 1-von-1-Karte pro Pack
  }
  /* 16.12.2026 (Schlüssel 'nocrown', Test Admin): Kronen nur noch aus Gold- und Promo-Packs */
  if (on(u, 'crown') && !on(u, 'nocrown')) rolls.forEach(r => { if (Math.random() < (u.admin ? 20 : 10) / 100000) r.ids[r.ids.length - 1] = cardOf(Math.random() < .5 ? 'k1' : 'k2'); }); // seit 14.12.2026 Diamant (k2) für alle // Diamant (k2) noch nur Admin // je Kronen-Karte 1:100.000 pro Pack
  if (on(u, 'uniq') && !np2 && DES.size) { rollUniq(u, rolls, [...DES].filter(([, v]) => v.rar === 'u2').map(([id]) => id), [...DES].filter(([, v]) => v.rar === 'x4').map(([id]) => id)); await limitRolls(db, u, rolls, claimed, () => cardOf('x4')); }
  return finishPacks(db, u, n, rolls, extra, claimed, opt);
}
/* 19.12.2026 (Test Admin, Schlüssel 'p100'): 100 Packs ziehen, nur die besten 10 Karten behalten (nach Seltenheit, dann Wert) – wie ein 10er-Pack aufdecken */
/* 20.12.2026 XP-Fähigkeit „Glück“: mit p % den letzten Slot nochmal würfeln, die seltenere Karte zählt (1 von X nie) */
function xpLuck(rolls, p, alt) {
  if (!(p > 0)) return;
  for (const r of rolls) { if (Math.random() >= p / 100) continue; const L = r.ids.length - 1, a = alt(); if (a && !limCap(a) && rankOf(a) > rankOf(r.ids[L])) r.ids[L] = a; }
}
/* Experte: „Goldene Hand“ (normales Pack wird zum Gold-Pack) und „Zwilling“ (6. Bonuskarte ★ oder besser) */
const BONUS6 = [['s1', 30], ['x1', 22], ['s2', 18], ['s3', 12], ['x2', 8], ['s4', 6], ['s5', 3], ['x3', 1]];
function xpSpecial(u, rolls) {
  const gp = abv(u, 'gpack'), b6 = abv(u, 'bonus6'); if (!gp && !b6) return;
  rolls.forEach((r, i) => { if (gp && !r.god && Math.random() < gp / 100) { rolls[i] = { ...goldRoll1(), gold: true }; } if (b6 && Math.random() < b6 / 100) rolls[i].ids.push(cardOf(weighted(BONUS6))); });
}
/* 1000er-Packs (Admin + Jonas): Karten seltener als Promo (Roségold) – Spezial, Kronen, 1 von X, Black Hole … – werden zu einer häufigen Karte derselben Gen */
function keepCap(rolls) {
  const low = id => { const b = isFE(id) ? feBase(id) : id, g = GEN_ID.get(b), l = g && GEN_BY.get(g.gen) && GEN_BY.get(g.gen).by.p1; return l && l.length ? l[Math.floor(Math.random() * l.length)] : cardOf('p1'); };
  for (const r of rolls) r.ids = r.ids.map(id => (rankOf(id) > RANK.x4 ? low(id) : id));
}
function best10(rolls) {
  const all = rolls.flatMap(r => r.ids).map((id, i) => ({ id, i, r: rankOf(id), v: cardVal(id) }));
  const top = all.sort((a, b) => b.r - a.r || b.v - a.v || a.i - b.i).slice(0, 10).sort((a, b) => a.r - b.r || a.v - b.v);
  return [{ god: false, ids: top.map(x => x.id) }];
}
const cbX = (u, n, ids) => { const out = [], rare = ids.filter(id => XRARE.has(RAR_OF(id))).length, xa = on(u, 'xev') && xActive(), ga = on(u, 'gold'), wk = gWeek();
  for (const [k, v] of [['packs', n], ['rare', rare]]) { if (v <= 0) continue; if (xa) out.push([`x.${k}`, v]); if (ga && GT_KEYS.has(k)) out.push([`g.${wk}.${k}`, v]); } return out; };
const STAT_OK = new Set();
async function finishPacks(db, u, n, rolls, extra, claimed, opt) {
  if (opt.best10) rolls = best10(rolls);
  if (opt.keep) keepCap(rolls); // 21.12.2026: 1000er nur zum Geld machen – nichts seltener als Promo (Roségold)
  const top = opt.keep ? best10(rolls)[0].ids : null; // 21.12.2026: 1000er (Admin + Jonas) – alle Karten behalten, nur die besten 10 zeigen
  if (opt.forceX5) rolls[0].ids[rolls[0].ids.length - 1] = cardOf('x5'); // Weihnachts-Pack: garantierte Weihnachtskarte
  /* 21.12.2026: nur die gezogenen Karten in der Sammlung nachsehen statt der ganzen Sammlung (las je Pack bis zu ~470 Zeilen → größter Leser) */
  const uniq = [...new Set(rolls.flatMap(r => r.ids))].filter(Number.isInteger);
  const [have, buf] = await Promise.all([uniq.length ? all(db, `SELECT card, n FROM col WHERE uid = ? AND card IN (${uniq.join(',')}) /*nobuf*/`, u.id) : [], bufOf(db, u.id)]);
  const owned = new Set(have.filter(r => r.n > 0).map(r => r.card)), ever = new Set(have.map(r => r.card));
  for (const k in buf) if (buf[k] > 0) { owned.add(+k); ever.add(+k); }
  const packs = rolls.map(({ god, ids }) => ({ god, pulls: ids.map(id => { const isNew = !owned.has(id); owned.add(id); return { id, isNew }; }) }));
  const ids = rolls.flatMap(r => r.ids), cnt = new Map();
  ids.forEach(id => cnt.set(id, (cnt.get(id) || 0) + 1));
  u.opened += n; u.god += rolls.filter(r => r.god).length;
  const now = Date.now(), pk = /^[a-z][0-9a-z]{0,3}$/.test(opt.kind || '') ? opt.kind : 'n1';
  /* Packs geben ein paar Chip-EP. Kleine Käufe nur bei jedem 4. Mal, dann vierfach: gleicher Schnitt, ein Viertel der Schreibvorgänge */
  const pc0 = opt.noEp ? null : await casOf(db, u), p4 = n < 100 ? 4 : 1, pe = pc0 && Math.random() < 1 / p4 ? Math.round(epPacks(n, !!opt.gold || pk[0] === 'g') * pc0.t.e * pc0.f.e2 * p4) : 0;
  /* 24.12.2026: Preis und Coins je Pack in einem Schreibvorgang, Clan-Woche gleich im Zähler-Puffer mit (vorher zwei Schritte mit je eigenem Schreibvorgang) */
  let earned = 0, cid = 0, iw = -1, ic = -1; if (on(u, 'coins')) { await ensureWallet(db, u.id); await abil(db, u); earned = Math.round(COIN_PER_PACK * n * (1 + abv(u, 'coin') / 100)); const m = await one(db, 'SELECT cid FROM cmembers WHERE uid = ?', u.id); cid = m ? m.cid : 0;
    const d = extra.findIndex(x => x && x._deb > 0); extra = [...extra]; if (d >= 0) extra[d] = payGet(db, u.id, extra[d]._deb, earned); else extra.push(payGet(db, u.id, 0, earned)); iw = d >= 0 ? d : extra.length - 1; }
  const cbS = cbAdd(db, u.id, [['p.' + pk, n], ['s', ids.length], ...(opt.noCount ? [] : cbX(u, n, ids)), ...(on(u, 'coins') ? [[`t.${berlinDay()}.pack`, n]] : []), ...(cid ? [[`w.${cid}.${weekKey()}.mpacks`, n]] : [])], now, true);
  let res; try { ic = extra.length + 2 + (pe ? 1 : 0); res = await db.batch([
    ...extra,
    db.prepare('UPDATE users SET packs_n = ?, packs_t = ?, bonus = ?, opened = ?, god = ? WHERE id = ?').bind(u.packs_n, u.packs_t, u.bonus, u.opened, u.god, u.id),
    ...(pe ? [casEp(db, u, pe)] : []), // Chip-EP für Packs
    bufAdd(db, u.id, [...cnt], now), // 19.12.2026: 1 Zeile statt eine pro Karte
    cbS, // Zähler-Puffer statt pcnt/stats/xev/gtask/taskp/cweek
    ...[...cnt.keys()].filter(id => !ever.has(id)).map(id => db.prepare('INSERT OR IGNORE INTO firstpull (uid, card, t) VALUES (?, ?, ?)').bind(u.id, id, now))
  ]); } catch (e) { for (const id of claimed) await unclaimCopy(db, u, Math.abs(id)); throw e; }
  if ([...cnt.keys()].some(id => id >= 20000 && !ever.has(id))) gsetDel(u.id); if ([...cnt.keys()].some(id => id >= 301 && id <= 320)) CROWN_N.delete(u.id);
  const cbR = (() => { try { const x = res[ic].results[0]; return { v: JSON.parse(x.v), t: x.t }; } catch { return null; } })() || await cbRow(db, u.id); if (!STAT_OK.has(u.id)) { await statsOf(db, u.id, true); STAT_OK.add(u.id); } // Zeile anlegen; Gezogene zählt der Puffer
  if (cbR && (Date.now() - cbR.t > 600000 || Object.keys(cbR.v).length > 40)) { await cbFlush(db.raw || db, u.id); cbR.v = {}; } // alle 10 Min. übertragen
  let feNew = [];
  if (!u.admin) { // Statistik ohne Admin-Ziehungen
    await statInit(db);
    if (!cfirstSet) cfirstSet = new Set((await all(db, 'SELECT card FROM cfirst')).map(r => r.card));
    const nf = [...cnt.keys()].filter(id => !cfirstSet.has(id)); nf.forEach(id => cfirstSet.add(id));
    if (!pstatSeeded) { await run(db, PSTAT_SEED); pstatSeeded = true; } // 20.12.2026: nur einmal pro Isolate (las sonst jedes Mal die ganze pullstat-Tabelle)
    /* 21.12.2026: Zieh-Statistik im Speicher sammeln und höchstens 1× pro Minute schreiben (vorher bei jedem Pack) */
    for (const [id, k] of cnt) PST_ACC.set(id, (PST_ACC.get(id) || 0) + k);
    const pst = Date.now() - PST_T > 60000 || PST_ACC.size > 250 ? [...PST_ACC] : null; if (pst) { PST_ACC.clear(); PST_T = Date.now(); }
    const st2 = [...(pst ? [db.prepare(`UPDATE meta SET v = ${jAdd('v', pst)} WHERE k = 'pstat'`)] : []), ...nf.map(id => db.prepare('INSERT OR IGNORE INTO cfirst (card, uid, t) VALUES (?, ?, ?)').bind(id, u.id, now))];
    if (st2.length) await db.batch(st2);
    const el = [...cnt.keys()].filter(id => (feAble(id) || PDES.has(id)) && !(VIP(u) && GEN_ID.has(id) && GEN_ID.get(id).gen >= 2)); // 21.12.2026: Jonas nimmt die Gen-2-FE nicht weg // 19.12.2026: + Gen-2-✦✦✦/Gold/Design/1 von 1 // + exklusive Design-Karten aus dem Promo-Pack
    for (const id of el) { const r = await db.prepare('INSERT OR IGNORE INTO fe_first (card, uid, t) VALUES (?, ?, ?)').bind(id, u.id, now).run(); if (r.meta && r.meta.changes) { feNew.push(id); await run(db, `INSERT OR IGNORE INTO fe_info (card, n) SELECT ?, COALESCE((SELECT json_extract(v, '$."' || ? || '"') FROM meta WHERE k = 'pstat'), (SELECT n FROM pullstat WHERE card = ?), 1)`, id, id, id); FE_CACHE.t = 0; } }
  }
  const vfe = VIP(u) ? [...cnt.keys()].filter(id => GEN_ID.has(id) && GEN_ID.get(id).gen >= 3 && feAble(id)) : []; // ab Gen 3: First Edition erst beim Ziehen
  const feGot = feNew.length || vfe.length ? await giveFE(db, u, vfe) : [];
  if (buf && Object.keys(buf).length > 1500) await colFlush(db.raw || db, u.id); // großer Puffer → gleich übertragen (1000er: im Puffer lassen, sonst ~300 Zeilen je Kauf)
  try { await bufSweepOld(db.raw || db); } catch { /* egal */ }
  // Event-/Gold-Zähler „packs“/„rare“ jetzt im Zähler-Puffer (cbX)
  const out = { packs, ...(pe ? { chip: epOut(pc0, pe) } : {}), me: meOf(u), pc: await pcOf(db, u.id, cbR && cbR.v), ...(feGot.length ? { fe: feGot } : {}), ...(opt.best10 || opt.keep ? { best10: true, of: n } : {}) };
  if (on(u, 'lim2') && ids.some(id => limCap(id) > 0)) out.limn = await limNames(db, u); // 20.12.2026: Name des Ziehers gleich beim Aufdecken
  if (on(u, 'coins')) { out.coins = backC(null, iw, res) || await coinsOf(db, u); out.earned = earned; } // +50 Freakcoins je Pack (oben mitgebucht)
  if (opt.best10) { out.god = false; out.pulls = packs[0].pulls; delete out.packs; }
  if (top) { const nw = new Map(); for (const p of packs) for (const q of p.pulls) if (!nw.has(q.id)) nw.set(q.id, q.isNew);
    out.god = false; out.pulls = top.map(id => ({ id, isNew: !!nw.get(id) })); out.all = ids.length; out.add = Object.fromEntries(cnt); delete out.packs; }
  return out;
}
/* Einmalig: Zieh-Zähler aus dem heutigen Bestand schätzen (Besitz + Gradings, ohne Admin) und „zuerst gezogen“ aus firstpull übernehmen */
let statDone = false;
async function statInit(db) {
  if (statDone) return;
  const r = await db.prepare("INSERT OR IGNORE INTO meta (k, v) VALUES ('statinit', ?)").bind(String(Date.now())).run();
  if (r.meta && r.meta.changes) {
    await run(db, `INSERT OR IGNORE INTO pullstat (card, n) SELECT card, SUM(n) FROM (SELECT c.card AS card, c.n AS n FROM col c JOIN users u ON u.id = c.uid WHERE u.admin = 0 UNION ALL SELECT g.card AS card, 1 AS n FROM graded g JOIN users u ON u.id = g.uid WHERE u.admin = 0) GROUP BY card HAVING SUM(n) > 0`);
    await run(db, `INSERT OR IGNORE INTO fe_first (card, uid, t) SELECT f.card, f.uid, f.t FROM firstpull f JOIN users u ON u.id = f.uid WHERE u.admin = 0 AND f.card IN (${FE_IDS.join(',')})
      AND f.t = (SELECT MIN(f2.t) FROM firstpull f2 JOIN users u2 ON u2.id = f2.uid WHERE u2.admin = 0 AND f2.card = f.card) ORDER BY f.t, f.uid`);
  }
  /* „Wer zuerst“ einmalig aus firstpull übernehmen – danach pflegt finishPacks die Tabelle selbst (früher: teure Abfrage bei jedem Aufruf) */
  const c = await db.prepare("INSERT OR IGNORE INTO meta (k, v) VALUES ('cfirst', ?)").bind(String(Date.now())).run();
  if (c.meta && c.meta.changes) await run(db, 'INSERT OR IGNORE INTO cfirst (card, uid, t) SELECT f.card, f.uid, MIN(f.t) FROM firstpull f JOIN users u ON u.id = f.uid WHERE u.admin = 0 GROUP BY f.card');
  statDone = true;
}
/* First-Edition-Karten vergeben (idempotent über fe_given). Nur mit Schlüssel fe (sonst nur vermerkt, wer erster war). */
let gfeDone = false;
async function gfeInit(db) { // 19.12.2026: Gen-2-First-Edition rückwirkend – wer eine ✦✦✦/Gold/Design/1-von-1-Karte als Erster gezogen hat, bekommt die FE
  if (gfeDone || !GEN_ID.size) return;
  const ids = [...GEN_ID.keys()].filter(feAble);
  if (ids.length) { const r = await db.prepare("INSERT OR IGNORE INTO meta (k, v) VALUES ('gfe1', ?)").bind(String(Date.now())).run();
    if (r.meta && r.meta.changes) await db.prepare(`INSERT OR IGNORE INTO fe_first (card, uid, t) SELECT card, uid, t FROM cfirst WHERE card IN (${ids.join(',')})`).run(); }
  gfeDone = true;
}
async function giveFE(db, u, pulled = []) {
  if (!on(u, 'fe')) return [];
  await statInit(db); await gfeInit(db);
  /* VIP (Admin + Jonas): Gen 2 = jede First Edition direkt (21.12.2026). Ab Gen 3 (23.12.2026): eigene First Edition erst, wenn sie die Karte selbst aus einem Pack ziehen (pulled, aus finishPacks) */
  const g2fe = VIP(u) ? [...[...GEN_ID.keys()].filter(id => GEN_ID.get(id).gen === 2 && feAble(id)), ...pulled] : [];
  const want = [...new Set([...(u.admin ? [...FE_IDS, ...PDES] : (await all(db, 'SELECT card FROM fe_first WHERE uid = ?', u.id)).map(r => r.card)), ...g2fe])];
  if (!want.length) return [];
  const had = new Set((await all(db, 'SELECT card FROM fe_given WHERE uid = ?', u.id)).map(r => r.card)), todo = want.filter(id => !had.has(id));
  const got = [];
  for (const id of todo) {
    const r = await db.prepare('INSERT OR IGNORE INTO fe_given (uid, card) VALUES (?, ?)').bind(u.id, id).run();
    if (r.meta && r.meta.changes) { await run(db, 'INSERT INTO col (uid, card, n) VALUES (?, ?, 1) ON CONFLICT (uid, card) DO UPDATE SET n = n + 1', u.id, feOf(id)); got.push(feOf(id)); }
  }
  return got;
}
/* Statistik je Karte (ohne Admin): wie oft gezogen, wie viele im Umlauf, wer zuerst – 60 s zwischengespeichert */
const STAT_CACHE = { t: 0, v: null };
route('GET', '/api/stats/cards', async ({ db, u }) => {
  beta(u, 'cstats');
  if (Date.now() - STAT_CACHE.t > 60000) {
    await statInit(db);
    const [ps, circ, gr, first, ff] = await Promise.all([
      one(db, "SELECT v FROM meta WHERE k = 'pstat'").then(async r => { if (!r) { await run(db, PSTAT_SEED); r = await one(db, "SELECT v FROM meta WHERE k = 'pstat'"); } return Object.entries(JSON.parse((r && r.v) || '{}')).map(([card, n]) => ({ card: +card, n })); }),
      all(db, 'SELECT c.card, SUM(c.n) AS n FROM col c JOIN users u ON u.id = c.uid WHERE u.admin = 0 GROUP BY c.card'),
      all(db, 'SELECT g.card, COUNT(*) AS n FROM graded g JOIN users u ON u.id = g.uid WHERE u.admin = 0 GROUP BY g.card'),
      all(db, 'SELECT f.card, u.name, f.t FROM cfirst f JOIN users u ON u.id = f.uid'),
      all(db, 'SELECT f.card, u.name, f.t, i.n FROM fe_first f JOIN users u ON u.id = f.uid LEFT JOIN fe_info i ON i.card = f.card')]);
    const M = new Map(), get = id => { if (!M.has(id)) M.set(id, { id, pulls: 0, circ: 0, first: null }); return M.get(id); };
    ps.forEach(r => { get(r.card).pulls = r.n; });
    circ.forEach(r => { if (!isFE(r.card)) get(r.card).circ += r.n; });
    gr.forEach(r => { get(r.card).circ += r.n; });
    first.forEach(r => { const o = get(r.card); if (!o.first) { o.first = r.name; o.ft = r.t; } });
    ff.forEach(r => { const o = get(r.card); o.fe = r.name; o.fet = r.t; o.fen = r.n || 1; });
    for (const o of M.values()) if (o.pulls < o.circ) o.pulls = o.circ; // Schätzung von früher nie kleiner als der Bestand
    STAT_CACHE.v = [...M.values()].filter(o => !isFE(o.id)); STAT_CACHE.t = Date.now();
  }
  return { cards: STAT_CACHE.v, at: STAT_CACHE.t, since: 'Zähler seit 14.12.2026 genau, davor aus dem Bestand geschätzt' };
});
/* Gold-Pack öffnen: eigene Ziehung, danach gleicher Ablauf wie normale Packs */
async function openGold(db, u, n, extra, opt0 = {}) {
  const rolls = [...Array(n)].map(() => ({ god: false, ids: [...Array(5)].map(() => cardOf(pick(GOLD_SLOT))) }));
  await abil(db, u); const kx = 1 + abv(u, 'crown') / 100, ox = 1 + abv(u, 'one') / 100; // XP: Kronen- und 1-von-X-Chance
  const claimed = [];
  for (const r of rolls) {
    const L = r.ids.length - 1, rr = Math.random();
    // höchstens ein Volltreffer pro Pack, von selten nach häufig
    if (rr < (GOLD_ODDS.one + GOLD_ODDS.bh) * ox) {
      const id = rr < GOLD_ODDS.one * ox ? 402 : 401;
      if (await claimCopy(db, u, id)) { claimed.push(id); r.ids[L] = id; continue; } // 20.12.2026: auch der Admin verbraucht ein Exemplar
    }
    if (Math.random() < GOLD_ODDS.crown * kx) { r.ids[L] = cardOf(Math.random() < .5 ? 'k1' : 'k2'); continue; } // Galaxy oder Diamant
    if (Math.random() < GOLD_ODDS.promo) { r.ids[L] = cardOf('x4'); continue; }
    if (Math.random() < GOLD_ODDS.xmas) { r.ids[L] = cardOf('x5'); continue; }
    if (Math.random() < GOLD_ODDS.x3) { r.ids[L] = cardOf('x3'); continue; }
    if (Math.random() < GOLD_ODDS.gold) r.ids[L] = cardOf('s5');
  }
  xpLuck(rolls, abv(u, 'gluck'), () => goldRoll1().ids[4]); // XP: Gold-Glück
  const hits = rolls.flatMap(r => r.ids).filter(id => ['x3', 's5', 'x4', 'x5'].includes(RAR_OF(id)) || isCrown(id)).length;
  const out = await finishPacks(db, u, n, rolls, [...extra, gBump(db, u.id, 'gpack', n), ...(hits ? [gBump(db, u.id, 'ghit', hits)] : [])], claimed, { kind: 'g1', best10: !!opt0.best10, keep: !!opt0.keep });
  out.gold = true; return out;
}
/* 23.12.2026: Chance je normalem Gen-1-Pack (mindestens eine Karte dieser Seltenheit) – aus denselben Tabellen gerechnet, mit denen gezogen wird */
const N_ODDS = u => { const at = (T, k) => (T.find(x => x[0] === k) || [0, 0])[1] / 100, two = k => 1 - (1 - at(RATES.s4, k)) * (1 - at(RATES.s5, k));
  return { s3: two('s3'), x2: two('x2'), s4: two('s4'), gold: two('s5'), x3: two('x3'), god: GOD_CHANCE, xmas: 5 / 2500, promo: (on(u, 'xev') ? 10 / 8000 : 10 / 20000) }; };
const G_ODDS = (g, E) => { const f = T => { const l = T.filter(([r]) => g.by[r] && g.by[r].length), t = l.reduce((a, x) => a + x[1], 0) || 1; return Object.fromEntries(l.filter(([r]) => r[0] !== 'p').map(([r, w]) => [r === 's5' ? 'gold' : r === 'x4' ? 'promo' : r === 'd1' ? 'des' : r, w / t])); };
  return { n: f(E.N5), g: { ...f(E.G5), ...((g.by.k1 || g.by.k2) ? { crown: E.crown } : {}) } }; };
const GOLD_UNL = new Set(); // 20.12.2026: wer das Gold-Pack einmal freigeschaltet hat, behält es – nicht jedes Mal neu zählen
async function goldState(db, u) {
  let have = SET_TOTAL;
  if (!GOLD_UNL.has(u.id)) { const r = await one(db, `SELECT COUNT(DISTINCT ${BASE_SQL('card')}) AS c FROM firstpull WHERE uid = ? AND card <= ${TOTAL} AND card NOT IN (${[...EXCLUDED].join(',') || 0})`, u.id); have = r ? r.c : 0; if (have >= SET_TOTAL) GOLD_UNL.add(u.id); }
  const wk = gWeek(), [prog, cl, fr, cb] = await Promise.all([all(db, 'SELECT k, n FROM gtask WHERE uid = ? AND wk = ?', u.id, wk), all(db, 'SELECT task FROM gclaim WHERE uid = ? AND wk = ?', u.id, wk), one(db, 'SELECT n FROM gfree WHERE uid = ?', u.id), cbOf(db, u.id)]);
  const P = Object.fromEntries(prog.map(r => [r.k, r.n])); { const add = cbPick(cb, `g.${wk}.`); for (const k in add) P[k] = (P[k] || 0) + add[k]; } const C = new Set(cl.map(r => r.task)), unlocked = !!u.admin || have >= SET_TOTAL;
  /* 16.12.2026 für alle: beim allerersten Freischalten 10 Gratis-Gold-Packs – nur einmal pro Spieler (Eintrag in „once“ bleibt für immer) */
  let gift = 0, free = fr ? fr.n : 0;
  if (unlocked) { const g = await db.prepare(`INSERT OR IGNORE INTO once (uid, k, t) VALUES (?, 'gold10', ?)`).bind(u.id, Date.now()).run();
    if (g.meta && g.meta.changes) { await run(db, 'INSERT INTO gfree (uid, n) VALUES (?, 10) ON CONFLICT (uid) DO UPDATE SET n = n + 10', u.id); gift = 10; free += 10; } }
  return { have, total: SET_TOTAL, unlocked, price: GOLD_PRICE, gift, nodds: N_ODDS(u),
    odds: { x3: GOLD_ODDS.x3, gold: GOLD_ODDS.gold, xmas: GOLD_ODDS.xmas, promo: GOLD_ODDS.promo, crown: GOLD_ODDS.crown }, // 1 von 1 / 1 von 5 bleiben geheim
    tasks: GTASKS.map(t => ({ id: t.id, n: t.n, goal: t.goal, r: t.r, have: Math.min(t.goal, P[t.k] || 0), claimed: C.has(t.id) })),
    free, endsIn: GWEEK0 + (wk + 1) * 7 * 864e5 - Date.now() };
}
route('POST', '/api/gold/claim', async ({ db, u, body }) => {
  beta(u, 'gold'); const st = await goldState(db, u);
  if (!st.unlocked) fail(403, 'Gold-Aufgaben schaltest du mit dem vollen Set frei');
  const t = st.tasks.find(x => x.id === +(body && body.task)); if (!t) fail(400, 'Unbekannte Aufgabe');
  if (t.claimed) fail(409, 'Schon abgeholt'); if (t.have < t.goal) fail(409, 'Aufgabe noch nicht geschafft');
  const r = await db.prepare('INSERT OR IGNORE INTO gclaim (uid, wk, task) VALUES (?, ?, ?)').bind(u.id, gWeek(), t.id).run();
  if (!r.meta || !r.meta.changes) fail(409, 'Schon abgeholt');
  await run(db, 'INSERT INTO gfree (uid, n) VALUES (?, ?) ON CONFLICT (uid) DO UPDATE SET n = n + excluded.n', u.id, t.r);
  return goldState(db, u);
});
route('POST', '/api/gold/free', async ({ db, u, body }) => {
  beta(u, 'gold');
  const n = [10, 100].includes(+(body && body.n)) ? +body.n : 1; // 23.12.2026: 10 oder 100 geschenkte auf einmal
  const r = await db.prepare('UPDATE gfree SET n = n - ? WHERE uid = ? AND n >= ?').bind(n, u.id, n).run();
  if (!r.meta || !r.meta.changes) fail(409, n > 1 ? `Keine ${n} Gratis-Gold-Packs übrig` : 'Kein Gratis-Gold-Pack übrig');
  try { return await openPacks(db, u, n, [], { gold: true, ...(n === 100 ? { best10: true } : {}) }); }
  catch (e) { await run(db, 'UPDATE gfree SET n = n + ? WHERE uid = ?', n, u.id); throw e; }
});
/* ============ Promo-Pack (15.12.2026, für alle) ============
   1 Karte je Pack. Ein Tages-Pack alle 24 h (nicht kaufbar), dazu Promo-Packs aus dem Slot-Freispiel-Rad (bonus).
   Jedes 10. Tages-Pack: garantiert eine Promo-Karte (Slot-Packs zählen nicht mit). Sonst meist eine 1-Punkt-Karte.
   Chancen je Pack – alle besser als im Gold-Pack (Promo 1:300, Weihnachten 1:250, Krone 1:1.500, 1 von 5 1:12.000, 1 von 1 1:15.000). */
const PP_DAY = 864e5;
const PP_ODDS = [['trio', 1 / 50000], ['one', 1 / 8000], ['bh', 1 / 6000], ['crown', 1 / 300], ['des', 1 / 150], ['xmas', 1 / 50], ['promo', 1 / 40]];
const ppKind = (guar, R = Math.random) => {
  const tot = PP_ODDS.reduce((a, [, p]) => a + p, 0); let r = guar ? R() * tot : R();
  for (const [k, p] of PP_ODDS) if ((r -= p) < 0) return k;
  return guar ? 'promo' : 'p1';
};
/* 1 von 1 (402) / 1 von 5 (401) / begrenzte Karten: Exemplar reservieren (Admin verbraucht keins) */
async function ppClaim(db, u, id) {
  return limCap(id) ? claimCopy(db, u, id) : true;
}
async function ppRoll(db, u, guar, claimed) {
  const pdes = [...PDES].filter(id => id !== PP_TRIO), any = l => l[Math.floor(Math.random() * l.length)];
  for (let tries = 0; tries < 4; tries++) {
    const k = ppKind(guar);
    let id = k === 'p1' ? cardOf('p1') : k === 'promo' ? cardOf('x4') : k === 'xmas' ? cardOf('x5') : k === 'crown' ? cardOf(Math.random() < .5 ? 'k1' : 'k2')
      : k === 'des' ? (pdes.length ? any(pdes) : cardOf('x4')) : k === 'bh' ? 401 : k === 'one' ? 402 : PDES.has(PP_TRIO) ? PP_TRIO : 402;
    if (id === 401 || id === 402 || limOf(id)) { if (!(await ppClaim(db, u, id))) continue; claimed.push(id); }
    return id;
  }
  return cardOf(guar ? 'x4' : 'p1');
}
async function ppState(db, u) {
  const r = await one(db, 'SELECT t, n, bonus FROM ppack WHERE uid = ?', u.id) || { t: 0, n: 0, bonus: 0 }, now = Date.now();
  const wait = Math.max(0, r.t + PP_DAY - now);
  return { ready: wait === 0 || !!(u.admin && u.test), wait, n: r.n, bar: r.n % 10, guar: (r.n + 1) % 10 === 0, bonus: r.bonus,
    odds: Object.fromEntries(PP_ODDS.map(([k, p]) => [k, p])), des: [...PDES] };
}
route('GET', '/api/promo', async ({ db, u }) => ppState(db, u));
route('POST', '/api/promo/open', async ({ db, u, body }) => {
  const kind = body && body.kind === 'bonus' ? 'bonus' : 'daily', now = Date.now(), test = !!(u.admin && u.test);
  await run(db, 'INSERT OR IGNORE INTO ppack (uid) VALUES (?)', u.id);
  let guar = false;
  if (kind === 'daily') {
    const st = await one(db, 'SELECT n FROM ppack WHERE uid = ?', u.id); guar = ((st ? st.n : 0) + 1) % 10 === 0;
    const r = test ? await db.prepare('UPDATE ppack SET n = n + 1 WHERE uid = ?').bind(u.id).run()
      : await db.prepare('UPDATE ppack SET t = ?, n = n + 1 WHERE uid = ? AND t <= ?').bind(now, u.id, now - PP_DAY).run();
    if (!r.meta || !r.meta.changes) fail(409, 'Das Promo-Pack gibt es erst wieder in ein paar Stunden');
  }
  let n = 1;
  if (kind === 'bonus') { // Slot-Promo-Packs: einzeln oder bis zu 10 auf einmal
    const have = (await one(db, 'SELECT bonus FROM ppack WHERE uid = ?', u.id) || { bonus: 0 }).bonus;
    n = Math.max(1, Math.min(+(body && body.n) === 10 ? 10 : 1, have));
    const r = await db.prepare('UPDATE ppack SET bonus = bonus - ? WHERE uid = ? AND bonus >= ?').bind(n, u.id, n).run();
    if (!r.meta || !r.meta.changes) fail(409, 'Du hast keine Promo-Packs aus dem Slot');
  }
  const claimed = [], rolls = [];
  for (let i = 0; i < n; i++) rolls.push({ god: false, ids: [await ppRoll(db, u, guar, claimed)] });
  const res = await finishPacks(db, u, n, rolls, [], claimed, { kind: 'p1' });
  if (n > 1) return { ...res, guar, promo: await ppState(db, u) };
  const { god, pulls } = res.packs[0]; delete res.packs;
  return { god, pulls, ...res, guar, promo: await ppState(db, u) };
});
route('GET', '/api/gold', async ({ db, u }) => { beta(u, 'gold'); return goldState(db, u); });
/* 24.12.2026: 1.000 Packs auf einmal schaltet der Casino-Tree frei (m1k), Admin und Jonas haben sie immer. Gesperrt = klare Absage, nie still nur 100 Packs verkaufen */
const M1K_AT = CT.findIndex(x => x.m1k) + 1;
async function want1k(db, u, body) { if (+(body && body.n) !== 1000) return false; if (VIP(u)) return true; const c = await casOf(db, u); if (!(c && c.t.m1k)) fail(403, `1.000 Packs auf einmal gibt es ab Casino-Level ${M1K_AT}`); return true; }
route('POST', '/api/pack/buy100', async ({ db, u, body }) => {
  beta(u, 'p100'); tick(u, Date.now());
  const k = await want1k(db, u, body); // 21.12.2026: 1000er für Admin + Jonas, alle anderen ab Casino-Level 50 – normaler Einzelpreis × 1000, alle Karten bleiben
  const N = k ? 1000 : 100, cost = k ? PACK_PRICE * 1000 : PACK10_PRICE * 10, what = `${N} Packs kosten ${cost.toLocaleString('de-DE')} Freakcoins`;
  await needCoins(db, u, cost, what);
  const extra = FREE(u) ? [] : [debit(db, u.id, cost)];
  try { return { ...(await openPacks(db, u, N, extra, k ? { keep: true } : { best10: true })), paid: cost }; }
  catch (e) { if (lowCoins(e)) fail(409, what); throw e; }
});
route('POST', '/api/gold/buy', async ({ db, u, body }) => {
  beta(u, 'gold');
  const b100 = +(body && body.n) === 100; if (b100) beta(u, 'p100');
  const k = await want1k(db, u, body);
  const n = k ? 1000 : b100 ? 100 : +(body && body.n) === 10 ? 10 : 1, cost = GOLD_PRICE * n;
  if (!(await goldState(db, u)).unlocked) fail(403, 'Das Gold-Pack schaltest du frei, wenn du das ganze Set gesammelt hast');
  const what = `${n > 1 ? `${n} Gold-Packs kosten` : 'Ein Gold-Pack kostet'} ${cost.toLocaleString('de-DE')} Freakcoins`;
  await needCoins(db, u, cost, what);
  const extra = FREE(u) ? [] : [debit(db, u.id, cost)];
  try { return { ...(await openPacks(db, u, n, extra, { gold: true, best10: b100, keep: k })), paid: cost }; }
  catch (e) { if (lowCoins(e)) fail(409, what); throw e; }
});

/* ============ 16.12.2026: Kartenwerte, Markt-Richtwert, Vitrine-Einkommen, First-Edition-Info ============
   Wert (Freakcoins) = Richtwert auf dem Markt: ungegradete Karten nur ±25 % davon, gegradete frei (Richtwert nur zur Orientierung).
   Einkommen (Freakcoins pro Tag) für Karten in der Vitrine (max. 9): Note 1–10 = × Note, All White Label = × 20. First Edition: Wert × 4, Einkommen × 3.
   Sonder-Designs (601–699, z. B. Sturm/Tiefsee) = „sp“; begrenzt auf 1 Exemplar = wie 1 von 1. */
const CVAL = { p1: 2000, p2: 4000, p3: 7000, p4: 12000, s1: 20000, s2: 30000, s3: 45000, s4: 65000, s5: 90000, x1: 25000, x2: 50000, x3: 150000,
  x4: 200000, x5: 250000, k1: 350000, k2: 350000, sp: 500000, c1: 40000, c2: 100000, c3: 200000, c4: 400000, u1: 1500000, u2: 2500000 };
/* 21.12.2026: Vitrine in der neuen Reihenfolge (★★ shiny über ★★★★, Promo Roségold über Weihnachten), Kronen und 1 von X stark erhöht */
const CINC = { p1: 20, p2: 40, p3: 60, p4: 100, s1: 150, s2: 200, s3: 300, s4: 400, s5: 600, x1: 180, x2: 450, x3: 1000,
  x4: 4000, x5: 3000, k1: 40000, k2: 40000, sp: 10000, c1: 500, c2: 1500, c3: 3000, c4: 8000, u1: 300000, u2: 300000 };
/* 27.12.2026 (Schlüssel 'bal'): Vitrine zahlt für normale Seltenheiten deutlich mehr; Promos, Kronen und 1 von X bleiben gleich, Reihenfolge bleibt erhalten */
const CINC2 = { ...CINC, p1: 100, p2: 200, p3: 300, p4: 500, s1: 750, x1: 900, s2: 1000, s3: 1500, s4: 1800, x2: 2000, s5: 2400, x3: 2800 };
const vKey = id => { const b = isFE(id) ? feBase(id) : id; if (b >= 601 && b <= 699) return limOf(b) === 1 ? 'u2' : 'sp'; const r = RAR_OF(b); return r === 'd1' ? (limOf(b) === 1 ? 'u2' : 'sp') : CVAL[r] ? r : 'p1'; };
const cardVal = id => { const b = isFE(id) ? feBase(id) : id; return CVAL[vKey(id)] * (isFE(id) ? 4 : 1) * (b > 20000 && b < 30000 ? 2 : 1); }; // 17.12.2026: Gen-2-Karten doppelt so viel wert
const gMult = g => (g >= 11 ? 20 : Math.max(1, g | 0));
const cardInc = (id, g, u = null) => Math.round((u && on(u, 'bal') ? CINC2 : CINC)[vKey(id)] * (isFE(id) ? 3 : 1) * (g ? gMult(g) : 1) * g2v(u, id));
const silverCard = id => (GRADE_PRICE[RAR_OF(isFE(id) ? feBase(id) : id)] || 0) >= 1e6; // 21.12.2026: Grading kostet Silber → Vitrine zahlt in Silber
const DAY_MS = 864e5;
async function vitRate(db, u, sc) { // aktuelles Einkommen der Vitrine (nur Karten, die man wirklich noch hat)
  sc = sc || JSON.parse(u.showcase || '[]'); const cIds = sc.filter(id => Number.isInteger(id)), col = {}; if (cIds.length) for (const id of await ownedSet(db, u.id, cIds)) col[id] = 1; // 24.12.2026: vorher die ganze Sammlung
  const gIds = sc.filter(id => typeof id === 'string' && /^g\d+$/.test(id)).map(id => +id.slice(1));
  const gr = gIds.length ? new Map((await all(db, `SELECT id, card, grade FROM graded WHERE uid = ? AND status = 'done' AND id IN (${gIds.join(',')})`, u.id)).map(r => ['g' + r.id, r])) : new Map();
  const items = sc.map(k => { if (typeof k === 'string') { const g = gr.get(k); return g ? { k, inc: cardInc(g.card, g.grade, u), s: silverCard(g.card) } : null; } return k && col[k] > 0 && cardOk(k) ? { k, inc: cardInc(k, 0, u), s: silverCard(k) } : null; });
  await abil(db, u); const vm = 1 + abv(u, 'vit') / 100; // XP: +% Vitrine
  return { rate: Math.round(items.reduce((a, x) => a + (x ? x.inc : 0), 0) * vm), rateS: Math.round(items.reduce((a, x) => a + (x && x.s ? x.inc : 0), 0) * vm), items: items.map(x => (x ? Math.round(x.inc * vm) : 0)), silver: items.map(x => !!(x && x.s)) };
}
async function vitState(db, u, now = Date.now()) {
  const cur = await vitRate(db, u);
  let row = await one(db, 'SELECT * FROM vitrine WHERE uid = ?', u.id);
  if (!row) { await run(db, 'INSERT OR IGNORE INTO vitrine (uid, t, bank, rate) VALUES (?, ?, 0, ?)', u.id, now, cur.rate); row = { t: now, bank: 0, rate: cur.rate }; }
  const vh = ((await casOf(db, u)) || { f: { vh: 1 } }).f.vh; // Pfandhaus: sammelt länger als 24 Std.
  const eff = Math.min(row.rate, cur.rate), cap = Math.max(row.rate, cur.rate) * vh; // verkauft/abgegeben = zählt nicht mehr; max. 24 Std. sammeln
  const pending = Math.min(Math.max(cap, row.bank), row.bank + Math.floor(eff * Math.min(DAY_MS * vh, now - row.t) / DAY_MS));
  return { row, cur, pending, cap, vh };
}
async function vitBank(db, u, newRate) { // vor jeder Änderung der Vitrine: bisher Verdientes sichern, ab jetzt mit neuem Einkommen
  const now = Date.now(), v = await vitState(db, u, now);
  await run(db, 'UPDATE vitrine SET t = ?, bank = ?, rate = ? WHERE uid = ?', now, v.pending, newRate, u.id);
}
/* 16.12.2026 (Test Admin, Schlüssel 'qsell'): Schnellverkauf – Karte sofort für 1 % ihres Richtwerts (ungegradet) an die Bank */
route('POST', '/api/quicksell', async ({ db, u, body }) => {
  beta(u, 'qsell');
  const card = body.card | 0, n = body.n | 0;
  if (!cardOk(card) || !intIn(n, 1, 9999)) fail(400, 'Ungültige Karte');
  const have = await one(db, 'SELECT n FROM col WHERE uid = ? AND card = ?', u.id, card);
  if (!have || have.n < n) fail(409, 'So viele hast du nicht');
  if (have.n - n < 1 && JSON.parse(u.showcase || '[]').includes(card)) fail(409, 'Die Karte liegt in deiner Vitrine – erst rausnehmen');
  await abil(db, u); const cq = await casOf(db, u), qx = cq ? buffs(cq.bf, 'qs') : { pay: 1, use: [] }, each = Math.max(1, Math.floor(cardVal(card) / 100 * (1 + abv(u, 'qs') / 100) * qx.pay)), got = each * n; // XP: +% Schnellverkauf
  await ensureWallet(db, u.id);
  await db.batch([
    db.prepare('INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM col WHERE uid = ? AND card = ? AND n >= ?)').bind(u.id, card, n),
    db.prepare('UPDATE col SET n = n - ? WHERE uid = ? AND card = ?').bind(n, u.id, card),
    db.prepare('DELETE FROM col WHERE uid = ? AND card = ? AND n <= 0').bind(u.id, card),
    credit(db, u.id, got), ...(qx.use.length ? [casUse(db, u, one1(qx.use))] : [])]);
  return { got, coins: await coinsOf(db, u), ...(await colRet(db, u, [[card, -n]])) };
});
route('GET', '/api/vitrine', async ({ db, u }) => {
  beta(u, 'vitrine'); const v = await vitState(db, u);
  return { rate: v.cur.rate, items: v.cur.items, pending: v.pending, cap: Math.max(v.cap, v.row.bank), now: Date.now() };
});
route('POST', '/api/vitrine/claim', async ({ db, u }) => {
  beta(u, 'vitrine'); const now = Date.now(), v = await vitState(db, u, now);
  await ensureWallet(db, u.id);
  /* 21.12.2026: Anteil der Silber-Karten (Kronen, 1 von X …) wird in Silber ausgezahlt (1 Silber = 1 Mio), der Rest bleibt Bronze */
  const cs = await casOf(db, u), vx = cs ? buffs(cs.bf, 'vit') : null, total = Math.round(v.pending * (vx ? vx.pay : 1)); // Item „Vollmond-Poster“
  const sh = v.cur.rate > 0 ? v.cur.rateS / v.cur.rate : 0, gotS = Math.floor(total * sh / SILVER), gotB = total - gotS * SILVER;
  if (gotS) await run(db, 'INSERT OR IGNORE INTO wallet2 (uid) VALUES (?)', u.id);
  await db.batch([db.prepare('UPDATE vitrine SET t = ?, bank = 0, rate = ? WHERE uid = ?').bind(now, v.cur.rate, u.id), ...(gotB > 0 ? [credit(db, u.id, gotB)] : []), ...(gotS ? [curGet(db, u, 's', gotS)] : []), ...(vx && vx.use.length && total > 0 ? [casUse(db, u, one1(vx.use))] : [])]);
  return { got: gotB, gotS, rate: v.cur.rate, rateS: v.cur.rateS, items: v.cur.items, silver: v.cur.silver, pending: 0, cap: v.cur.rate * v.vh, now, coins: await coinsOf(db, u) };
});
/* First Edition: wann zuerst gezogen + wie oft die Karte da schon im Umlauf war (für den 2. Stempel und die Statistik) */
const FE_CACHE = { t: 0, v: null };
route('GET', '/api/fe', async ({ db, u }) => {
  beta(u, 'fe');
  if (Date.now() - FE_CACHE.t > 300000) {
    if (!(await one(db, `SELECT v FROM meta WHERE k = 'fe_info1'`))) { // einmalig: alte Einträge aus „zuerst gezogen“ (Spieler, die sie bis dahin hatten)
      await run(db, `INSERT OR IGNORE INTO fe_info (card, n) SELECT f.card, MAX(1, (SELECT COUNT(*) FROM firstpull p JOIN users x ON x.id = p.uid WHERE x.admin = 0 AND p.card = f.card AND p.t <= f.t)) FROM fe_first f`);
      await run(db, `INSERT OR IGNORE INTO meta (k, v) VALUES ('fe_info1', '1')`);
    }
    FE_CACHE.v = (await all(db, 'SELECT f.card, f.t, COALESCE(i.n, 1) AS n, x.name FROM fe_first f JOIN users x ON x.id = f.uid LEFT JOIN fe_info i ON i.card = f.card')).map(r => [r.card, r.t, r.n, r.name]);
    FE_CACHE.t = Date.now();
  }
  return { fe: FE_CACHE.v };
});

route('POST', '/api/showcase', async ({ db, u, body }) => {
  const ids = Array.isArray(body.ids) ? body.ids.slice(0, 9) : [];
  while (ids.length < 9) ids.push(null);
  const col = await colOf(db, u.id);
  const gIds = ids.filter(id => typeof id === 'string' && /^g\d+$/.test(id)).map(id => +id.slice(1));
  if (gIds.length) await run(db, `UPDATE graded SET status = 'done' WHERE uid = ? AND status = 'grading' AND ready <= ?`, u.id, Date.now());
  const gOwn = new Set(on(u, 'grading') && gIds.length ? (await all(db, `SELECT id FROM graded WHERE uid = ? AND status = 'done' AND id IN (${gIds.join(',')})`, u.id)).map(r => 'g' + r.id) : []);
  const clean = ids.map(id => (typeof id === 'string' ? (gOwn.has(id) ? id : null) : cardOk(id) && col[id] > 0 ? id : null));
  if (on(u, 'vitrine')) await vitBank(db, u, (await vitRate(db, u, clean)).rate); // Vitrine-Einkommen: bisher Verdientes behalten
  await run(db, 'UPDATE users SET showcase = ? WHERE id = ?', JSON.stringify(clean), u.id);
  return { showcase: clean };
});

route('GET', '/api/user/:name', async ({ db, u, p }) => {
  const o = await userByName(db, decodeURIComponent(p.name));
  const col = await colOf(db, o.id);
  const raw = JSON.parse(o.showcase || '[]'), gIds = raw.filter(id => typeof id === 'string' && /^g\d+$/.test(id)).map(id => +id.slice(1));
  if (gIds.length) await run(db, `UPDATE graded SET status = 'done' WHERE uid = ? AND status = 'grading' AND ready <= ?`, o.id, Date.now());
  const gRows = on(u, 'grading') && gIds.length ? await all(db, `SELECT * FROM graded WHERE uid = ? AND status = 'done' AND id IN (${gIds.join(',')})`, o.id) : [];
  const gMap = Object.fromEntries(gRows.map(r => ['g' + r.id, gInfo(r)]));
  const sc = raw.map(id => (typeof id === 'string' ? (gMap[id] ? id : null) : id && col[id] > 0 ? id : null));
  return { name: o.name, created: o.created, opened: o.opened, god: o.god, own: new Set(Object.keys(col).map(k => (SPECIAL[k] ? SPECIAL[k].base : +k)).filter(k => !EXCLUDED.has(k) && k <= TOTAL)).size, total: SET_TOTAL,
    showcase: sc, admin: !!o.admin, rel: o.id === u.id ? 'me' : await friendship(db, u.id, o.id), trophies: trophies(o, await statsOf(db, o.id), await troX(db, o.id)), clan: on(u, 'clans') ? ((await clanOfUser(db, o.id)) || {}).name || null : null,
    ...(on(u, 'myth') ? { looks: await looksOf(db, o.id, on(u, 'cskin')) } : {}), avatar: await avatarOf(db, o.id), ...(gRows.length ? { graded: gMap } : {}) };
});

route('GET', '/api/user/:name/col', async ({ db, p }) => {
  const o = await userByName(db, decodeURIComponent(p.name));
  return { name: o.name, col: await colOf(db, o.id) };
});

/* Freunde */
route('GET', '/api/friends', async ({ db, u }) => {
  const rows = await all(db, `SELECT f.a, f.b, f.ok, ua.name AS an, ub.name AS bn FROM friends f
    JOIN users ua ON ua.id = f.a JOIN users ub ON ub.id = f.b WHERE f.a = ? OR f.b = ?`, u.id, u.id);
  const unread = await all(db, 'SELECT src, COUNT(*) AS c FROM msgs WHERE dst = ? AND seen = 0 GROUP BY src', u.id);
  const un = Object.fromEntries(unread.map(r => [r.src, r.c]));
  const friends = [], incoming = [], outgoing = [];
  for (const r of rows) {
    const other = r.a === u.id ? { id: r.b, name: r.bn } : { id: r.a, name: r.an };
    if (r.ok) friends.push({ name: other.name, unread: un[other.id] || 0 });
    else (r.a === u.id ? outgoing : incoming).push(other.name);
  }
  friends.sort((a, b) => b.unread - a.unread || a.name.localeCompare(b.name));
  const ids = rows.map(r => (r.a === u.id ? r.b : r.a));
  return { friends, incoming, outgoing, avatars: await avatarsOf(db, ids) };
});
/* Online-Status der Freunde (Test Admin, Schlüssel online): zuletzt aktiv je Freund */
route('GET', '/api/friends/seen', async ({ db, u }) => {
  beta(u, 'online');
  const rows = await all(db, `SELECT us.name, sn.t FROM friends f JOIN users us ON us.id = CASE WHEN f.a = ? THEN f.b ELSE f.a END
    LEFT JOIN seen sn ON sn.uid = us.id WHERE (f.a = ? OR f.b = ?) AND f.ok = 1`, u.id, u.id, u.id);
  return { now: Date.now(), seen: Object.fromEntries(rows.map(r => [r.name, r.t || 0])) };
});
route('POST', '/api/friends/add', async ({ db, u, body }) => {
  const o = await userByName(db, body.name);
  if (o.id === u.id) fail(400, 'Das bist du selbst');
  const rel = await friendship(db, u.id, o.id);
  if (rel === 'friends') return { rel };
  if (rel === 'outgoing') return { rel };
  if (rel === 'incoming') { await run(db, 'UPDATE friends SET ok = 1 WHERE a = ? AND b = ?', o.id, u.id); return { rel: 'friends' }; }
  await run(db, 'INSERT INTO friends (a, b, ok, t) VALUES (?, ?, 0, ?)', u.id, o.id, Date.now());
  return { rel: 'outgoing' };
});
route('POST', '/api/friends/accept', async ({ db, u, body }) => {
  const o = await userByName(db, body.name);
  const r = await run(db, 'UPDATE friends SET ok = 1 WHERE a = ? AND b = ? AND ok = 0', o.id, u.id);
  if (!r.meta.changes) fail(404, 'Keine offene Anfrage');
  return { rel: 'friends' };
});
route('POST', '/api/friends/remove', async ({ db, u, body }) => {
  const o = await userByName(db, body.name);
  await run(db, 'DELETE FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)', u.id, o.id, o.id, u.id);
  return { rel: 'none' };
});

/* Chats (nur unter Freunden) */
route('GET', '/api/chat/:name', async ({ db, u, p, url }) => {
  const o = await userByName(db, decodeURIComponent(p.name));
  if (await friendship(db, u.id, o.id) !== 'friends') fail(403, 'Chatten geht nur mit Freunden');
  const after = Math.max(0, parseInt(url.searchParams.get('after') || '0', 10) || 0);
  const rows = after
    ? await all(db, `SELECT id, src, body, t FROM msgs WHERE id > ? AND ((src = ? AND dst = ?) OR (src = ? AND dst = ?)) ORDER BY id LIMIT 100`, after, u.id, o.id, o.id, u.id)
    : (await all(db, `SELECT id, src, body, t FROM msgs WHERE (src = ? AND dst = ?) OR (src = ? AND dst = ?) ORDER BY id DESC LIMIT 60`, u.id, o.id, o.id, u.id)).reverse();
  if (rows.some(r => r.src === o.id)) await run(db, 'UPDATE msgs SET seen = 1 WHERE src = ? AND dst = ? AND seen = 0', o.id, u.id);
  return { name: o.name, msgs: rows.map(r => ({ id: r.id, me: r.src === u.id, body: r.body, t: r.t })) };
});
route('POST', '/api/chat/:name', async ({ db, u, p, body }) => {
  const o = await userByName(db, decodeURIComponent(p.name));
  if (await friendship(db, u.id, o.id) !== 'friends') fail(403, 'Chatten geht nur mit Freunden');
  const text = String(body.body || '').trim().slice(0, 500);
  if (!text) fail(400, 'Leere Nachricht');
  const now = Date.now();
  const recent = await one(db, 'SELECT COUNT(*) AS c FROM msgs WHERE src = ? AND t > ?', u.id, now - 60000);
  if (recent.c >= 30) fail(429, 'Zu viele Nachrichten – kurz warten');
  const r = await run(db, 'INSERT INTO msgs (src, dst, body, t) VALUES (?, ?, ?, ?)', u.id, o.id, text, now);
  return { msg: { id: r.meta.last_row_id, me: true, body: text, t: now } };
});

/* Globaler Chat (Test Admin 14.12.2026, Schlüssel gchat): alle schreiben und lesen. Abfragen nur über die Nummer (id) – billig auch bei vielen Spielern */
const GC_ROW = 'SELECT g.id, g.uid, g.body, g.t, us.name, us.admin FROM gchat g JOIN users us ON us.id = g.uid';
const gcOut = (r, u) => ({ id: r.id, me: r.uid === u.id, name: r.name, adm: !!r.admin, body: r.body, t: r.t });
route('GET', '/api/gchat', async ({ db, u, url }) => {
  beta(u, 'gchat');
  if (url.searchParams.get('peek')) return { last: (await one(db, 'SELECT MAX(id) AS m FROM gchat')).m || 0 };
  const after = Math.max(0, parseInt(url.searchParams.get('after') || '0', 10) || 0);
  const rows = after ? await all(db, `${GC_ROW} WHERE g.id > ? ORDER BY g.id LIMIT 100`, after)
    : (await all(db, `${GC_ROW} ORDER BY g.id DESC LIMIT 80`)).reverse();
  return { msgs: rows.map(r => gcOut(r, u)), admin: !!u.admin };
});
route('POST', '/api/gchat', async ({ db, u, body }) => {
  beta(u, 'gchat');
  const text = String(body.body || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 300);
  if (!text) fail(400, 'Leere Nachricht');
  const now = Date.now();
  const recent = await all(db, 'SELECT body, t FROM gchat WHERE uid = ? AND t > ? ORDER BY t DESC', u.id, now - 60000);
  if (!u.admin && recent.length >= 10) fail(429, 'Zu viele Nachrichten – kurz warten');
  if (!u.admin && recent.some(r => r.body === text && r.t > now - 30000)) fail(429, 'Gleiche Nachricht gerade schon gesendet');
  const r = await run(db, 'INSERT INTO gchat (uid, body, t) VALUES (?, ?, ?)', u.id, text, now);
  const id = r.meta.last_row_id;
  if (id % 200 === 0) await run(db, 'DELETE FROM gchat WHERE id <= ?', id - 3000); // nur die letzten 3.000 Nachrichten behalten
  return { msg: { id, me: true, name: u.name, adm: !!u.admin, body: text, t: now } };
});
route('POST', '/api/gchat/del', async ({ db, u, body }) => {
  beta(u, 'gchat'); if (!u.admin) fail(403, 'Nur der Admin kann Nachrichten löschen');
  await run(db, 'DELETE FROM gchat WHERE id = ?', +body.id || 0);
  return { ok: true };
});

/* Tausch (1:1, gleiche Seltenheit, nur unter Freunden) */
const swapOut = (r, uid) => {
  const mine = r.src === uid;
  const act = (r.dst === uid && r.status === 'requested') ? 'counter'       // ich soll eine Gegenkarte wählen
    : (r.src === uid && r.status === 'countered') ? 'decide'                  // ich soll annehmen/ablehnen
    : (mine ? !r.seen_src : !r.seen_dst) ? 'seen' : null;                     // Ergebnis noch nicht angesehen
  return { id: r.id, from: r.sn, to: r.dn, mine, other: mine ? r.dn : r.sn, cardSrc: r.card_src, cardDst: r.card_dst, rar: r.rar,
    status: r.status, t: r.t, upd: r.upd, act };
};
const SWAP_SQL = `SELECT s.*, us.name AS sn, ud.name AS dn FROM swaps s JOIN users us ON us.id = s.src JOIN users ud ON ud.id = s.dst`;
async function needFriend(db, u, name) {
  const o = await userByName(db, name);
  if (o.id === u.id) fail(400, 'Mit dir selbst tauschen geht nicht');
  if (await friendship(db, u.id, o.id) !== 'friends') fail(403, 'Tauschen geht nur mit Freunden');
  return o;
}
async function swapsToday(db, a, b) {
  const r = await one(db, `SELECT COUNT(*) AS c FROM swaps WHERE day = ? AND status IN ('requested', 'countered', 'accepted')
    AND ((src = ? AND dst = ?) OR (src = ? AND dst = ?))`, berlinDay(), a, b, b, a);
  return r.c;
}
route('GET', '/api/swaps', async ({ db, u }) => {
  const rows = await all(db, `${SWAP_SQL} WHERE (s.src = ? OR s.dst = ?) AND (s.status IN ('requested', 'countered') OR s.upd > ?
    OR (s.src = ? AND s.seen_src = 0) OR (s.dst = ? AND s.seen_dst = 0)) ORDER BY s.upd DESC LIMIT 80`, u.id, u.id, Date.now() - 14 * 864e5, u.id, u.id);
  return { swaps: rows.map(r => swapOut(r, u.id)), perDay: SWAPS_PER_DAY };
});
route('GET', '/api/swaps/limit/:name', async ({ db, u, p }) => {
  const o = await needFriend(db, u, decodeURIComponent(p.name));
  return { used: await swapsToday(db, u.id, o.id), max: SWAPS_PER_DAY };
});
route('POST', '/api/swaps', async ({ db, u, body }) => {
  const o = await needFriend(db, u, body.to);
  const card = body.card;
  if (!cardOk(card)) fail(400, 'Ungültige Karte');
  if (!on(u, 'tradeall')) noCrown(card);
  const have = await one(db, 'SELECT n FROM col WHERE uid = ? AND card = ?', u.id, card);
  if (!have || have.n < 1) fail(409, 'Diese Karte hast du nicht');
  if (await swapsToday(db, u.id, o.id) >= SWAPS_PER_DAY) fail(429, `Mit ${o.name} kannst du heute nicht mehr tauschen (max. ${SWAPS_PER_DAY} pro Tag)`);
  const now = Date.now();
  const r = await run(db, 'INSERT INTO swaps (src, dst, card_src, rar, day, t, upd, seen_src, seen_dst) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0)',
    u.id, o.id, card, swRar(card), berlinDay(now), now, now);
  return { id: r.meta.last_row_id };
});
route('POST', '/api/swaps/:id/:act', async ({ db, u, p, body }) => {
  const id = parseInt(p.id, 10), act = p.act, now = Date.now();
  const s = await one(db, 'SELECT * FROM swaps WHERE id = ?', id);
  if (!s || (s.src !== u.id && s.dst !== u.id)) fail(404, 'Tausch nicht gefunden');
  const setStatus = (st, extra = '') => run(db, `UPDATE swaps SET status = ?, upd = ? ${extra} WHERE id = ? AND status = ?`, st, now, id, s.status);
  if (act === 'seen') {
    await run(db, `UPDATE swaps SET ${s.src === u.id ? 'seen_src' : 'seen_dst'} = 1 WHERE id = ?`, id);
    return { ok: true };
  }
  if (act === 'counter') {
    if (s.dst !== u.id || s.status !== 'requested') fail(409, 'Diese Anfrage ist nicht mehr offen');
    const card = body.card;
    if (!cardOk(card) || (!on(u, 'tradeall') && (isFE(card) || isCC(card))) || swRar(card) !== s.rar) fail(400, 'Du kannst nur eine Karte derselben Seltenheit anbieten');
    const have = await one(db, 'SELECT n FROM col WHERE uid = ? AND card = ?', u.id, card);
    if (!have || have.n < 1) fail(409, 'Diese Karte hast du nicht');
    const r = await run(db, `UPDATE swaps SET status = 'countered', card_dst = ?, upd = ?, seen_src = 0, seen_dst = 1 WHERE id = ? AND status = 'requested'`, card, now, id);
    if (!r.meta.changes) fail(409, 'Diese Anfrage ist nicht mehr offen');
    return { status: 'countered' };
  }
  if (act === 'cancel') {
    if (s.src !== u.id || s.status !== 'requested') fail(409, 'Zurückziehen geht nur, solange noch nicht geantwortet wurde');
    await setStatus('cancelled', ', seen_dst = 1');
    return { status: 'cancelled' };
  }
  if (act === 'decline') {
    if (s.dst === u.id && s.status === 'requested') await setStatus('declined', ', seen_src = 0, seen_dst = 1');
    else if (s.src === u.id && s.status === 'countered') await setStatus('declined', ', seen_dst = 0, seen_src = 1');
    else fail(409, 'Hier gibt es nichts mehr abzulehnen');
    return { status: 'declined' };
  }
  if (act !== 'accept') fail(400, 'Unbekannte Aktion');
  if (s.src !== u.id || s.status !== 'countered') fail(409, 'Annehmen geht erst, wenn ein Gegenangebot da ist');
  const take = (uid, card) => [
    db.prepare('INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM col WHERE uid = ? AND card = ? AND n >= 1)').bind(uid, card),
    db.prepare('UPDATE col SET n = n - 1 WHERE uid = ? AND card = ?').bind(uid, card)
  ];
  const give = (uid, card) => db.prepare('INSERT INTO col (uid, card, n) VALUES (?, ?, 1) ON CONFLICT (uid, card) DO UPDATE SET n = n + 1').bind(uid, card);
  await statsOf(db, s.src); await statsOf(db, s.dst);
  await colFlush(db.raw || db, s.dst, new Set([s.card_dst])); // gepufferte Karte des Tauschpartners erst in col übertragen (22.12.2026: nur diese eine)
  try {
    await db.batch([
      db.prepare(`INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM swaps WHERE id = ? AND status = 'countered')`).bind(id),
      db.prepare(`UPDATE swaps SET status = 'accepted', upd = ?, seen_src = 1, seen_dst = 0 WHERE id = ?`).bind(now, id),
      ...take(s.src, s.card_src), ...take(s.dst, s.card_dst),
      give(s.dst, s.card_src), give(s.src, s.card_dst),
      db.prepare('UPDATE stats SET trades = trades + 1 WHERE uid IN (?, ?)').bind(s.src, s.dst),
      bumpTask(db, s.src, 'swap', 1), bumpTask(db, s.dst, 'swap', 1)
    ]);
  } catch (e) {
    await run(db, `UPDATE swaps SET status = 'failed', upd = ?, seen_dst = 0 WHERE id = ? AND status = 'countered'`, now, id);
    fail(409, 'Tausch nicht möglich – eine der Karten ist nicht mehr vorhanden');
  }
  return { status: 'accepted', col: await colOf(db, u.id) };
});

/* Account zurücksetzen (Passwort nötig). Freunde & Chats bleiben. */
route('POST', '/api/reset', async ({ db, u, body }) => {
  if (!(await checkPw(String(body.pw || ''), u.pw))) fail(401, 'Passwort falsch');
  const now = Date.now();
  await db.batch([
    db.prepare('DELETE FROM col WHERE uid = ?').bind(u.id),
    db.prepare('DELETE FROM colbuf WHERE uid = ?').bind(u.id),
    db.prepare(`UPDATE users SET packs_n = ?, packs_t = ?, bonus = 0, opened = 0, god = 0, showcase = '[]' WHERE id = ?`).bind(MAXP, now, u.id),
    db.prepare('INSERT INTO stats (uid, pulled, trades) VALUES (?, 0, 0) ON CONFLICT (uid) DO UPDATE SET pulled = 0, trades = 0').bind(u.id),
    db.prepare(`UPDATE swaps SET status = 'cancelled', upd = ?, seen_src = 1, seen_dst = 1 WHERE (src = ? OR dst = ?) AND status IN ('requested', 'countered')`).bind(now, u.id, u.id)
  ]);
  const nu = await one(db, 'SELECT * FROM users WHERE id = ?', u.id);
  return { me: meOf(nu), col: {}, trophies: trophies(nu, { pulled: 0, trades: 0 }) };
});

/* Kleine Zusammenfassung für die roten Punkte (alle ~30 s) */
async function socSum(db, u) {
  const [m, f, t] = await Promise.all([
    one(db, 'SELECT COUNT(*) AS c FROM msgs WHERE dst = ? AND seen = 0', u.id),
    one(db, 'SELECT COUNT(*) AS c FROM friends WHERE b = ? AND ok = 0', u.id),
    one(db, `SELECT COUNT(*) AS c FROM swaps WHERE (dst = ? AND status = 'requested') OR (src = ? AND status = 'countered')
      OR (src = ? AND seen_src = 0) OR (dst = ? AND seen_dst = 0)`, u.id, u.id, u.id, u.id)
  ]);
  return { unread: m.c, requests: f.c, trades: t.c };
}
route('GET', '/api/summary', async ({ db, u }) => socSum(db, u));
/* 24.12.2026: nur Trophäen – das Profil hat dafür bei jedem Öffnen den ganzen Spielstand geladen (rund 400 Zeilen) */
route('GET', '/api/trophies', async ({ db, u }) => ({ trophies: trophies(u, await statsOf(db, u.id), await troX(db, u.id)) }));

/* ---------- Ab hier: Version 1.10 (erst nur Admin) ---------- */
/* Einmalige Hinweise (z. B. „Als App installieren“) pro Account merken */
/* 27.12.2026 (Schlüssel 'bal'): Starthilfe – an 7 verschiedenen Tagen je 10 Gratis-Packs. Beginnt nur mit weniger als 300 geöffneten Packs, läuft dann aber zu Ende. Merker flags sh1 … sh7 */
const SH = { days: 7, packs: 10, max: 300 };
const shDay = (u, L) => { if (!on(u, 'bal')) return 0; const d = L.filter(r => /^sh[1-7]$/.test(r.k)); if (d.length >= SH.days || (!d.length && u.opened >= SH.max) || d.some(r => berlinDay(r.t) === berlinDay())) return 0; return d.length + 1; };
route('POST', '/api/start', async ({ db, u }) => {
  beta(u, 'bal'); const n = shDay(u, await all(db, "SELECT k, t FROM flags WHERE uid = ? AND k >= 'sh1' AND k <= 'sh7'", u.id)); if (!n) fail(409, 'Heute gibt es keine Start-Packs mehr');
  try { await db.batch([db.prepare('INSERT INTO flags (uid, k, t) VALUES (?, ?, ?)').bind(u.id, 'sh' + n, Date.now()), db.prepare('UPDATE users SET bonus = bonus + ? WHERE id = ?').bind(SH.packs, u.id)]); } catch (e) { if (/constraint/i.test(String(e && e.message))) fail(409, 'Schon abgeholt'); throw e; }
  u.bonus += SH.packs; return { day: n, days: SH.days, packs: SH.packs, me: meOf(u) };
});
route('GET', '/api/flags', async ({ db, u }) => {
  beta(u, 'flags');
  const L = await all(db, 'SELECT k, t FROM flags WHERE uid = ?', u.id), T = L.find(r => r.k === 'tour'); return { flags: L.map(r => r.k), tour: T ? T.t : 0, ...(xgOk(u) && !L.some(r => r.k === XG.k) ? { gift: 1 } : {}), ...(xgOk(u) && !L.some(r => r.k === XG.k2) ? (L.some(r => r.k === XG.k) && await xgLv(db, u) ? { mio: 1 } : { mio: 0 }) : {}), ...(shDay(u, L) ? { start: shDay(u, L) } : {}) }; // tour = wann die letzte Führung war
});
route('POST', '/api/flags', async ({ db, u, body }) => {
  beta(u, 'flags');
  const k = String(body.k || ''); if (!/^[a-z0-9_]{1,24}$/.test(k) || /^(sh\d|xgift26b?)$/.test(k)) fail(400, 'Ungültig');
  await run(db, k === 'tour' ? 'INSERT INTO flags (uid, k, t) VALUES (?, ?, ?) ON CONFLICT (uid, k) DO UPDATE SET t = excluded.t' : 'INSERT OR IGNORE INTO flags (uid, k, t) VALUES (?, ?, ?)', u.id, k, Date.now());
  return { ok: true };
});
/* Profilbild: Ausschnitt aus dem Artwork einer eigenen Karte */
route('POST', '/api/avatar', async ({ db, u, body }) => {
  beta(u, 'avatar');
  if (body.card === null) { await run(db, 'DELETE FROM profile WHERE uid = ?', u.id); return { avatar: null }; }
  const card = body.card; if (!cardOk(card)) fail(400, 'Ungültige Karte');
  const have = await one(db, 'SELECT n FROM col WHERE uid = ? AND card = ?', u.id, card);
  if (!have || have.n < 1) fail(409, 'Diese Karte hast du nicht');
  const num = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.round(Math.min(hi, Math.max(lo, v)) * 100) / 100 : d; };
  const av = { card, x: num(body.x, -100, 100, 0), y: num(body.y, -100, 100, 0), z: num(body.z, 1, 5, 1.4) };
  await run(db, 'INSERT INTO profile (uid, avatar) VALUES (?, ?) ON CONFLICT (uid) DO UPDATE SET avatar = excluded.avatar', u.id, JSON.stringify(av));
  return { avatar: av };
});
/* Ranglisten: global oder nur Freunde */
const LB = {
  cards: { n: 'Karten', sql: `SELECT u.id, u.name, COALESCE(SUM(c.n), 0) AS v, COUNT(DISTINCT ${BASE_SQL('c.card')}) AS sub FROM users u LEFT JOIN col c ON c.uid = u.id AND c.n > 0` },
  packs: { n: 'Packs', sql: `SELECT u.id, u.name, u.opened AS v, NULL AS sub FROM users u` },
  trades: { n: 'Tausche', sql: `SELECT u.id, u.name, COALESCE(s.trades, 0) AS v, NULL AS sub FROM users u LEFT JOIN stats s ON s.uid = u.id` },
  rare: { n: 'Seltenheit', sql: `SELECT u.id, u.name, COALESCE(SUM(c.n * (${RARE_SQL})), 0) AS v, NULL AS sub FROM users u LEFT JOIN col c ON c.uid = u.id AND c.n > 0` },
  god: { n: 'God Packs', sql: `SELECT u.id, u.name, u.god AS v, NULL AS sub FROM users u` },
  coins: { n: 'Freakcoins', sql: `SELECT u.id, u.name, COALESCE(w.c, 500) AS v, NULL AS sub FROM users u LEFT JOIN wallet w ON w.uid = u.id`, need: 'coins' }, // 21.12.2026: Admin hat kein unendliches Geld mehr → steht in der Admin-Rangliste
  /* 27.12.2026 (Schlüssel 'bal'): eigene Liste je Münze und eine gesamte in Bronze-Wert (1 Silber = 1 Mio, 1 Gold = 1 Bio, 1 Diamant = 1 Trillion). Münzlisten zeigen nur, wer welche hat */
  ...Object.fromEntries([['s', 'Silber'], ['g', 'Gold'], ['d', 'Diamant']].map(([k, n]) => ['coins_' + k, { n, sql: `SELECT u.id, u.name, w.${k} AS v, NULL AS sub FROM wallet2 w JOIN users u ON u.id = w.uid`, cond: `w.${k} > 0`, need: 'bal' }])),
  coins_all: { n: 'Gesamt', sql: 'SELECT u.id, u.name, COALESCE(w.c, 500) + COALESCE(x.s, 0) * 1e6 + COALESCE(x.g, 0) * 1e12 + COALESCE(x.d, 0) * 1e18 AS v, NULL AS sub FROM users u LEFT JOIN wallet w ON w.uid = u.id LEFT JOIN wallet2 x ON x.uid = u.id', need: 'bal' },
  /* 20.12.2026 (Test 'econ2'): Spieler-Level – Wert = XP (gleiche Gewichte wie XP_W weiter unten) */
  level: { n: 'Level', sql: `SELECT u.id, u.name, u.opened * 10 + u.god * 200 + COALESCE(s.sales, 0) * 30 + COALESCE(s.donated, 0) * 5 + COALESCE(t.trades, 0) * 30
    + ${GCNT} * 20 + COALESCE((SELECT n FROM xpb x WHERE x.uid = u.id), 0) AS v, NULL AS sub FROM users u LEFT JOIN ustat s ON s.uid = u.id LEFT JOIN stats t ON t.uid = u.id`, need: 'econ2' }
};
const LB_CACHE = new Map();
let VIP_L = null; const vipList = async db => { if (!VIP_L || Date.now() - VIP_L.t > 600000) VIP_L = { t: Date.now(), v: await all(db, `SELECT id, name FROM users WHERE id IN ${VIP_SQL}`) }; return VIP_L.v; };
route('GET', '/api/leaderboard', async ({ db, u, url }) => {
  beta(u, 'leaderboard');
  const cat = LB[url.searchParams.get('cat')] ? url.searchParams.get('cat') : 'cards';
  const friendsOnly = url.searchParams.get('scope') === 'friends';
  const L = LB[cat];
  const grouped = /JOIN col/.test(L.sql);
  if (L.need) beta(u, L.need);
  const conds = [L.cond, friendsOnly && `(u.id = ? OR u.id IN (SELECT CASE WHEN a = ? THEN b ELSE a END FROM friends WHERE ok = 1 AND (a = ? OR b = ?)))`].filter(Boolean);
  const where = conds.length ? ' WHERE ' + conds.join(' AND ') : '';
  const args = friendsOnly ? [u.id, u.id, u.id, u.id] : [];
  const base = `${L.sql}${where}${grouped ? ' GROUP BY u.id' : ''}`;
  let rows, myV, ahead, adm = [];
  /* 21.12.2026: Admin + Jonas stehen in keiner normalen Rangliste, sondern in einer kleinen „Admin-Rangliste“ darüber */
  const vipIds = new Set((await vipList(db)).map(r => r.id)), cut = A => { const V = A.filter(r => vipIds.has(r.id)); adm = V.map(r => ({ name: r.name, v: r.v, sub: r.sub })); return A.filter(r => !vipIds.has(r.id)); };
  if (!friendsOnly) { // 20.12.2026: globale Liste einmal rechnen und 2 Min. merken (vorher 3 große Abfragen pro Aufruf)
    const c = LB_CACHE.get(cat); let ALL = c && Date.now() - c.t < 120000 ? c.rows : null;
    if (!ALL) { ALL = await all(db, `${base} ORDER BY v DESC, u.created ASC`, ...args); LB_CACHE.set(cat, { t: Date.now(), rows: ALL }); }
    ALL = cut(ALL); rows = ALL.slice(0, 100); const mi = ALL.findIndex(r => r.id === u.id); myV = mi >= 0 ? ALL[mi].v : 0; ahead = { c: mi >= 0 ? mi : ALL.length };
  } else { // Freunde: wenige Zeilen → alle holen
    const F = cut(await all(db, `${base} ORDER BY v DESC, u.created ASC`, ...args));
    rows = F.slice(0, 100); const mi = F.findIndex(r => r.id === u.id); myV = mi >= 0 ? F[mi].v : 0; ahead = { c: mi >= 0 ? mi : F.length };
  }
  const rels = await all(db, 'SELECT a, b, ok FROM friends WHERE a = ? OR b = ?', u.id, u.id);
  const relOf = id => { if (id === u.id) return 'me'; const r = rels.find(x => x.a === id || x.b === id); return !r ? 'none' : r.ok ? 'friends' : r.a === u.id ? 'outgoing' : 'incoming'; };
  const av = await avatarsOf(db, [...rows.map(r => r.id), ...[...vipIds]]);
  /* 20.12.2026 22:50: Platz = Position in der Liste (vorher teilten sich Gleichstände einen Platz – z. B. viele „32“) */
  const out = rows.map((r, i) => { const rank = i + 1; return { rank, name: r.name, v: r.v, sub: r.sub, rel: relOf(r.id), avatar: av[r.name] || null }; });
  const admOut = adm.map((r, i) => ({ rank: i + 1, ...r, rel: r.name === u.name ? 'me' : 'vip', avatar: av[r.name] || null }));
  return { cat, scope: friendsOnly ? 'friends' : 'global', rows: out, adm: admOut, vip: VIP(u), me: { rank: VIP(u) ? 0 : ahead.c + 1, v: myV }, weights: cat === 'rare' ? RARE_W : undefined };
});

/* ---------- Ab hier: Version 1.20 (erst nur Admin) – Freakcoins, Aufgaben, Markt, Clans ---------- */
const COIN_START = 500, COIN_PER_PACK = 50, PACK_PRICE = 500, PACK10_PRICE = 4500, CLAN_PRICE = 5000, CLAN_MAX = 20, DONATE_PER_DAY = 2, CLAN_PACKS = 12;
const FEE = 0.05, MAX_LISTINGS = 10, MAX_PRICE = 1000000000, DURATIONS = [12, 24, 48, 72, 168], AUC_H = [1, 6, 12, 24, 72, 168], AUC_EXT = 300000; // Auktion: Laufzeiten in Stunden; Gebot in den letzten 5 Min. → läuft noch 5 Min.
/* Tagesaufgaben – zusammen 1.000 Freakcoins pro Tag */
const DAILY = [
  { k: 'login', ev: 'login', n: 'Einloggen', goal: 1, r: 100 },
  { k: 'pack2', ev: 'pack', n: '2 Packs öffnen', goal: 2, r: 150 },
  { k: 'pack4', ev: 'pack', n: '4 Packs öffnen', goal: 4, r: 200 },
  { k: 'swap', ev: 'swap', n: '1 Tausch abschließen', goal: 1, r: 150 },
  { k: 'list', ev: 'list', n: '1 Karte auf den Markt stellen', goal: 1, r: 100 },
  { k: 'deal', ev: 'deal', n: '1 Karte auf dem Markt kaufen oder verkaufen', goal: 1, r: 150 },
  { k: 'clan', ev: 'clan', n: '1 Karte spenden oder 1 Clan-Pack öffnen', goal: 1, r: 150 }
];
/* Meilensteine – schwer, 5.000+ */
const MILES = [
  { k: 'p100', src: 'opened', n: '100 Packs öffnen', goal: 100, r: 5000 },
  { k: 'p500', src: 'opened', n: '500 Packs öffnen', goal: 500, r: 15000 },
  { k: 'c100', src: 'dex', n: '100 verschiedene Karten sammeln', goal: 100, r: 7500 },
  { k: 'c162', src: 'dex', n: `Das ganze Album sammeln (${SET_TOTAL})`, goal: SET_TOTAL, r: 25000 },
  { k: 't50', src: 'trades', n: '50 Tausche abschließen', goal: 50, r: 7500 },
  { k: 's25', src: 'sales', n: '25 Karten auf dem Markt verkaufen', goal: 25, r: 7500 },
  { k: 'd50', src: 'donated', n: '50 Karten an deinen Clan spenden', goal: 50, r: 5000 },
  { k: 'god', src: 'god', n: 'Ein God Pack ziehen', goal: 1, r: 10000 },
  { k: 'x3', src: 'x3', n: 'Eine ✦✦✦ Karte besitzen', goal: 1, r: 10000 }
];
/* 27.12.2026 (Schlüssel 'bal'): mehr Ziele. g = Reihe (die App zeigt je Reihe nur das nächste offene Ziel); die alten Ziele oben gehören mit dazu (MG) */
const MG = { p100: 'pack', p500: 'pack', c100: 'dex', c162: 'dex', t50: 'swap', s25: 'sale', d50: 'don', god: 'god', x3: 'x3' };
const MILES2 = [
  { k: 'p50', g: 'pack', src: 'opened', n: '50 Packs öffnen', goal: 50, r: 2500 },
  { k: 'p1000', g: 'pack', src: 'opened', n: '1.000 Packs öffnen', goal: 1000, r: 40000 },
  { k: 'p5000', g: 'pack', src: 'opened', n: '5.000 Packs öffnen', goal: 5000, r: 150000 },
  { k: 'p20000', g: 'pack', src: 'opened', n: '20.000 Packs öffnen', goal: 20000, r: 500000 },
  { k: 'c50', g: 'dex', src: 'dex', n: '50 verschiedene Karten sammeln', goal: 50, r: 2500 },
  { k: 'l10', g: 'lvl', src: 'lvl', n: 'Level 10 erreichen', goal: 10, r: 5000 },
  { k: 'l25', g: 'lvl', src: 'lvl', n: 'Level 25 erreichen', goal: 25, r: 25000 },
  { k: 'l50', g: 'lvl', src: 'lvl', n: 'Level 50 erreichen', goal: 50, r: 100000 },
  { k: 'l100', g: 'lvl', src: 'lvl', n: 'Level 100 erreichen', goal: 100, r: 500000 },
  { k: 'v9', g: 'vit', src: 'vit', n: '9 Karten in die Vitrine stellen', goal: 9, r: 5000 },
  { k: 't5', g: 'swap', src: 'trades', n: '5 Tausche abschließen', goal: 5, r: 2000 },
  { k: 's5', g: 'sale', src: 'sales', n: '5 Karten auf dem Markt verkaufen', goal: 5, r: 2000 },
  { k: 's100', g: 'sale', src: 'sales', n: '100 Karten auf dem Markt verkaufen', goal: 100, r: 30000 },
  { k: 'd250', g: 'don', src: 'donated', n: '250 Karten an deinen Clan spenden', goal: 250, r: 30000 },
  { k: 'g10', g: 'grade', src: 'graded', n: '10 Karten graden lassen', goal: 10, r: 15000 },
  { k: 'g100', g: 'grade', src: 'graded', n: '100 Karten graden lassen', goal: 100, r: 100000 },
  { k: 'psa10', g: 'psa', src: 'psa', n: 'Eine PSA 10 bekommen', goal: 1, r: 25000 },
  { k: 'pr5', g: 'promo', src: 'promo', n: '5 verschiedene Promos besitzen', goal: 5, r: 25000 },
  { k: 'pr15', g: 'promo', src: 'promo', n: 'Alle 15 Promos besitzen', goal: 15, r: 150000 },
  { k: 'k1', g: 'crown', src: 'crown', n: 'Eine Kronen-Karte ziehen', goal: 1, r: 50000 },
  { k: 'k5', g: 'crown', src: 'crown', n: '5 verschiedene Kronen-Karten ziehen', goal: 5, r: 250000 },
  { k: 'go10', g: 'gold', src: 'gold', n: '10 Gold-Packs öffnen', goal: 10, r: 75000 },
  { k: 'go100', g: 'gold', src: 'gold', n: '100 Gold-Packs öffnen', goal: 100, r: 500000 },
  { k: 'n50', g: 'gen2', src: 'gen2', n: '50 verschiedene Gen-2-Karten sammeln', goal: 50, r: 50000 },
  { k: 'n150', g: 'gen2', src: 'gen2', n: '150 verschiedene Gen-2-Karten sammeln', goal: 150, r: 250000 },
  { k: 'w1', g: 'slot', src: 'wag', n: '1 Mio am Slot setzen', goal: 1e6, r: 20000 },
  { k: 'w20', g: 'slot', src: 'wag', n: '20 Mio am Slot setzen', goal: 2e7, r: 200000 }
];
const MORDER = ['pack', 'dex', 'lvl', 'vit', 'swap', 'sale', 'don', 'grade', 'psa', 'god', 'x3', 'promo', 'crown', 'gold', 'gen2', 'slot'];
const MALL = [...MILES.map(m => ({ ...m, g: MG[m.k] })), ...MILES2].sort((a, b) => MORDER.indexOf(a.g) - MORDER.indexOf(b.g) || a.goal - b.goal);
/* Tagesaufgaben wachsen mit dem Level: Level 1 ×1, 10 ×2,7, 25 ×9, 50 ×30, 100 ×109 */
const dayX = L => 1 + .1 * (L - 1) + .01 * (L - 1) * (L - 1), dayR = (r, L) => Math.round(r * dayX(L) / 10) * 10;
/* Clan-Wochenaufgaben – Belohnung für jedes Mitglied */
const CWEEK = [
  { k: 'cpacks', n: '40 Clan-Packs öffnen', goal: 40, r: 500 },
  { k: 'donate', n: '30 Karten an den Clan spenden', goal: 30, r: 500 },
  { k: 'mpacks', n: 'Gemeinsam 150 eigene Packs öffnen', goal: 150, r: 750 },
  { k: 'cboss', n: 'Gemeinsam 1.000.000 Boss-Schaden', goal: 1000000, r: 1000, c2: true } // nur Clan 2.0
];
const berlinParts = (t = Date.now()) => { const d = berlinT(t); return { day: d.toISOString().slice(0, 10), h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds(), wd: (d.getUTCDay() + 6) % 7 }; };
const weekKey = (t = Date.now()) => berlinParts(t - berlinParts(t).wd * 864e5).day; // Montag der Woche
const nextWeekIn = (t = Date.now()) => { const b = berlinParts(t); return ((7 - b.wd) * 86400 - (b.h * 3600 + b.m * 60 + b.s)) * 1000; };

/* Freakcoins */
const FREE = u => false; // 21.12.2026: Admin hat kein unendliches Geld mehr (vorher: u.admin) – Stellen bleiben markiert
const WAL_OK = new Set(), ensureWallet = async (db, uid) => { if (WAL_OK.has(uid)) return; await run(db, 'INSERT OR IGNORE INTO wallet (uid, c, t) VALUES (?, ?, ?)', uid, COIN_START, Date.now()); WAL_OK.add(uid); }; // 24.12.2026: nur einmal je Instanz (war der häufigste Befehl)
/* 24.12.2026: bezahlen und Gewinn gutschreiben in EINEM Schreibvorgang. Zu wenig Geld → −1 → CHECK (c >= 0) lässt den ganzen Schritt scheitern. Gibt den neuen Stand zurück */
const payGet = (db, uid, pay, get) => db.prepare(`UPDATE wallet SET c = CASE WHEN c >= ?1 THEN MAX(c - ?1, MIN(c - ?1 + ?2, ${TR_MAX})) ELSE -1 END WHERE uid = ?3 RETURNING c`).bind(Math.round(pay), Math.min(TR_MAX, Math.round(get)), uid);
const backC = (st, i, res) => { const x = i >= 0 && res && res[i] && res[i].results && res[i].results[0]; return x && x.c != null ? { c: x.c, inf: false } : null; };
const credit = (db, uid, n) => db.prepare('UPDATE wallet SET c = c + ? WHERE uid = ?').bind(n, uid);
const debit = (db, uid, n) => { const x = db.prepare('UPDATE wallet SET c = c - ? WHERE uid = ?').bind(n, uid); x._deb = n; return x; }; // CHECK (c >= 0) → ganzer Batch scheitert
async function coinsOf(db, u) { if (FREE(u)) return { c: null, inf: true }; const r = await one(db, 'SELECT c FROM wallet WHERE uid = ?', u.id); return { c: r ? r.c : COIN_START, inf: false }; }
const lowCoins = e => /c >= 0/.test(String(e && e.message));
async function needCoins(db, u, n, what = 'Nicht genug Freakcoins') {
  if (FREE(u)) return;
  await ensureWallet(db, u.id);
  const r = await one(db, 'SELECT c FROM wallet WHERE uid = ?', u.id); if (!r || r.c < n) fail(409, what);
}
async function pay(db, u, n, stmts, what = 'Nicht genug Freakcoins') {
  await needCoins(db, u, n, what);
  if (!FREE(u)) stmts.unshift(debit(db, u.id, n));
  try { await db.batch(stmts); } catch (e) { if (lowCoins(e)) fail(409, what); fail(409, 'Das ging gerade nicht – bitte noch mal versuchen'); }
}
/* 20.12.2026 (Schlüssel 'econ2'): Preise ab 1 Mio Bronze kosten Silber (1 Silber = 1 Mio Bronze) */
const SILVER = 1000000;
const toSilver = (u, unit) => (on(u, 'econ2') && unit >= SILVER ? Math.round(unit / SILVER) : 0);
async function silverStmt(db, u, sv, what) { // prüft das Silber und gibt die Abbuchung zurück (Admin zahlt nichts)
  if (!sv || FREE(u)) return null;
  u._w2 = true; await run(db, 'INSERT OR IGNORE INTO wallet2 (uid) VALUES (?)', u.id);
  const w = await one(db, 'SELECT s FROM wallet2 WHERE uid = ?', u.id);
  if (!w || w.s < sv) fail(409, `${what} – dafür brauchst du ${sv} Silber`);
  return db.prepare('UPDATE wallet2 SET s = s - ? WHERE uid = ?').bind(sv, u.id);
}
async function payS(db, u, b, sv, stmts, what) { // Bronze und/oder Silber
  const ss = await silverStmt(db, u, sv, what); if (ss) stmts.unshift(ss);
  if (b) return pay(db, u, b, stmts, what);
  try { await db.batch(stmts); } catch (e) { if (/CHECK/.test(String(e && e.message))) fail(409, 'Nicht genug Silber'); fail(409, 'Das ging gerade nicht – bitte noch mal versuchen'); }
}
const ustat = (db, uid, col, n = 1) => db.prepare(`INSERT INTO ustat (uid, ${col}) VALUES (?, ?) ON CONFLICT (uid) DO UPDATE SET ${col} = ${col} + excluded.${col}`).bind(uid, n);
const bumpTask = (db, uid, ev, n = 1) => db.prepare('INSERT INTO taskp (uid, day, k, n) VALUES (?, ?, ?, ?) ON CONFLICT (uid, day, k) DO UPDATE SET n = n + excluded.n').bind(uid, berlinDay(), ev, n);

route('GET', '/api/wallet', async ({ db, u }) => { beta(u, 'coins'); await ensureWallet(db, u.id); return { coins: await coinsOf(db, u), packPrice: PACK_PRICE, pack10Price: PACK10_PRICE }; });
route('POST', '/api/pack/buy', async ({ db, u }) => {
  beta(u, 'coins');
  tick(u, Date.now());
  if (!(u.admin && u.test) && (u.packs_n > 0 || u.bonus > 0)) fail(409, 'Öffne zuerst deine kostenlosen Packs');
  await needCoins(db, u, PACK_PRICE, `Ein Pack kostet ${PACK_PRICE} Freakcoins`);
  const extra = FREE(u) ? [] : [debit(db, u.id, PACK_PRICE)];
  try { return { ...(await openPack(db, u, extra)), paid: PACK_PRICE }; }
  catch (e) { if (lowCoins(e)) fail(409, `Ein Pack kostet ${PACK_PRICE} Freakcoins`); throw e; }
});

/* 10 Packs auf einmal für 4.500 (seit 10.12.2026 für alle) */
route('POST', '/api/pack/buy10', async ({ db, u }) => {
  beta(u, 'coins');
  tick(u, Date.now());
  // 23.12.2026: geht auch mit wenigen geschenkten Packs (1–9) – die bleiben dann einfach liegen
  const what = `10 Packs kosten ${PACK10_PRICE.toLocaleString('de-DE')} Freakcoins`;
  await needCoins(db, u, PACK10_PRICE, what);
  const extra = FREE(u) ? [] : [debit(db, u.id, PACK10_PRICE)];
  try { return { ...(await openPacks(db, u, 10, extra)), paid: PACK10_PRICE }; }
  catch (e) { if (lowCoins(e)) fail(409, what); throw e; }
});

/* ---------- Aufgaben ---------- */
const MV_CACHE = new Map(); // uid → { t, v }
async function milestoneValues(db, u, fresh = false) {
  const c = MV_CACHE.get(u.id); if (!fresh && c && Date.now() - c.t < 180000) return { ...c.v, opened: u.opened, god: u.god };
  const v = await milestoneValues0(db, u); MV_CACHE.set(u.id, { t: Date.now(), v }); if (MV_CACHE.size > 500) MV_CACHE.delete(MV_CACHE.keys().next().value); return v;
}
async function milestoneValues0(db, u) {
  const [st, us, dex, x3] = await Promise.all([statsOf(db, u.id), one(db, 'SELECT sales, donated FROM ustat WHERE uid = ?', u.id),
    one(db, `SELECT COUNT(DISTINCT ${BASE_SQL('card')}) AS c FROM col WHERE uid = ? AND n > 0 AND card <= ${TOTAL} /*nobuf*/`, u.id), one(db, `SELECT COUNT(*) AS c FROM col WHERE uid = ? AND n > 0 /*nobuf*/ AND (card BETWEEN ? AND ? OR card IN (${Object.keys(SPECIAL).filter(k => SPECIAL[k].rar === 'x3').join(',') || 0}))`, u.id, RANGE.x3[0], RANGE.x3[1])]);
  let more = {};
  if (on(u, 'bal')) { // eine Abfrage, nur Bereiche des Primärschlüssels
    const r = await one(db, `SELECT (SELECT COUNT(*) FROM col WHERE uid = ?1 AND card BETWEEN 201 AND 215 AND n > 0 /*nobuf*/) AS promo, (SELECT COUNT(*) FROM firstpull WHERE uid = ?1 AND card BETWEEN 301 AND 320) AS crown,
      (SELECT COUNT(*) FROM col WHERE uid = ?1 AND card BETWEEN 20001 AND 29999 AND n > 0 /*nobuf*/) AS gen2, (SELECT EXISTS (SELECT 1 FROM graded WHERE uid = ?1 AND status = 'done' AND grade >= 10)) AS psa, ${GCNT} AS graded, (SELECT wag FROM cas WHERE uid = ?1) AS wag FROM users u WHERE u.id = ?1`, u.id);
    more = { ...r, wag: Math.floor(r.wag || 0), gold: await goldOpened(db, u), vit: JSON.parse(u.showcase || '[]').filter(Boolean).length };
  }
  return { ...more, opened: u.opened, dex: dex.c, trades: st.trades, sales: us ? us.sales : 0, donated: us ? us.donated : 0, god: u.god, x3: x3.c ? 1 : 0 };
}
async function tasksOf(db, u, fresh = false) {
  const day = berlinDay();
  /* 20.12.2026: nur die heute relevanten Einlösungen lesen (heutige Tagesaufgaben, Clan, Meilensteine) statt alle seit Spielbeginn */
  const [prog, cl] = await Promise.all([all(db, 'SELECT k, n FROM taskp WHERE uid = ? AND day = ?', u.id, day),
    all(db, "SELECT k FROM claims WHERE uid = ? AND k >= ? AND k < ? UNION ALL SELECT k FROM claims WHERE uid = ? AND k >= 'c:' AND k < 'c;' UNION ALL SELECT k FROM claims WHERE uid = ? AND k >= 'm:' AND k < 'm;'", u.id, `d:${day}:`, `d:${day};`, u.id, u.id)]);
  const P = Object.fromEntries(prog.map(r => [r.k, r.n])), C = new Set(cl.map(r => r.k));
  { const add = cbPick(await cbOf(db, u.id), `t.${day}.`); for (const k in add) P[k] = (P[k] || 0) + add[k]; } // + Zähler-Puffer
  const bal = on(u, 'bal'), lvl = bal ? lvOf((await lvRowOf(db, u.id)).xp) : 1;
  const daily = DAILY.map(d => ({ k: d.k, n: d.n, goal: d.goal, have: Math.min(d.goal, P[d.ev] || 0), r: dayR(d.r, lvl), claimed: C.has(`d:${day}:${d.k}`) }));
  const mv = { ...await milestoneValues(db, u, fresh), lvl, vit: JSON.parse(u.showcase || '[]').filter(Boolean).length };
  const miles = (bal ? MALL : MILES).map(m => ({ k: m.k, ...(bal ? { g: m.g } : {}), n: m.n, goal: m.goal, have: Math.min(m.goal, mv[m.src] || 0), r: m.r, claimed: C.has(`m:${m.k}`) }));
  let clan = null;
  const mem = await one(db, 'SELECT * FROM cmembers WHERE uid = ?', u.id);
  if (mem) {
    if (Object.keys(await cbOf(db, u.id)).some(k => k.startsWith('w.'))) await cbFlush(db.raw || db, u.id); // eigener Beitrag sofort sichtbar
    const wk = weekKey(), rows = await all(db, 'SELECT k, n, done FROM cweek WHERE cid = ? AND wk = ?', mem.cid, wk);
    const W = Object.fromEntries(rows.map(r => [r.k, r]));
    const c2 = on(u, 'clan2');
    clan = { wk, endsIn: nextWeekIn(), list: CWEEK.filter(c => c2 || !c.c2).map(c => { const w = W[c.k] || { n: 0, done: 0 }; return { k: c.k, n: c.n, goal: c.goal, have: Math.min(c.goal, w.n), r: c2 ? c.r * 10 : c.r, packs: c2 ? 3 : 0, done: !!w.done,
      claimed: C.has(`c:${mem.cid}:${wk}:${c.k}`), late: !!w.done && mem.joined > w.done }; }) };
  }
  const resetIn = (() => { const b = berlinParts(); return ((24 - b.h) * 3600 - b.m * 60 - b.s) * 1000; })();
  return { day, resetIn, ...(bal ? { lvl } : {}), daily, miles, clan };
}
route('GET', '/api/tasks', async ({ db, u }) => { beta(u, 'coins'); await ensureWallet(db, u.id); return tasksOf(db, u); });
route('POST', '/api/tasks/claim', async ({ db, u, body }) => {
  beta(u, 'coins');
  const k = String(body.k || ''); const t = await tasksOf(db, u, k.startsWith('m:')); // Sammlung nur für Meilensteine frisch zählen
  let item, key;
  if (k.startsWith('d:')) { item = t.daily.find(x => x.k === k.slice(2)); key = `d:${t.day}:${k.slice(2)}`; }
  else if (k.startsWith('m:')) { item = t.miles.find(x => x.k === k.slice(2)); key = `m:${k.slice(2)}`; }
  else if (k.startsWith('c:') && t.clan) { item = t.clan.list.find(x => x.k === k.slice(2)); if (item && item.late) fail(409, 'Du bist erst nach Abschluss dieser Aufgabe beigetreten'); const mem = await one(db, 'SELECT cid FROM cmembers WHERE uid = ?', u.id); key = `c:${mem.cid}:${t.clan.wk}:${k.slice(2)}`; }
  if (!item) fail(404, 'Aufgabe nicht gefunden');
  if (item.have < item.goal) fail(409, 'Noch nicht geschafft');
  await ensureWallet(db, u.id);
  if (item.packs) u.bonus += item.packs; // Clan 2.0: Wochenaufgaben geben zusätzlich Packs
  let ccard = 0; // Clan 3: jede erledigte Clan-Wochenaufgabe – 35 % Chance auf eine Clan-Karte (Seltenheit nach Clan-Rang, nie Ultra Rare)
  if (k.startsWith('c:') && on(u, 'clan3') && Math.random() < .35) { const c = await myClan(db, u); ccard = c3Roll(c3Rank((await c3Pts(db, c3Cid(c))).pts), false); }
  try { await db.batch([db.prepare('INSERT INTO claims (uid, k, t) VALUES (?, ?, ?)').bind(u.id, key, Date.now()), credit(db, u.id, Math.round(item.r * (1 + abv(await abil(db, u) && u, 'task') / 100))), ...(item.packs ? [db.prepare('UPDATE users SET bonus = bonus + ? WHERE id = ?').bind(item.packs, u.id)] : []),
    ...(ccard ? [db.prepare('INSERT INTO col (uid, card, n) VALUES (?, ?, 1) ON CONFLICT (uid, card) DO UPDATE SET n = n + 1').bind(u.id, ccard)] : [])]); }
  catch { fail(409, 'Schon abgeholt'); }
  return { ok: true, reward: item.r, cards: ccard ? [ccard] : [], coins: await coinsOf(db, u), tasks: await tasksOf(db, u) };
});

/* ---------- Markt (nur Spieler untereinander, nur Freakcoins) ---------- */
const refundStmts = (db, lid, now) => [
  db.prepare(`UPDATE wallet SET c = c + (SELECT COALESCE(SUM(o.amount), 0) FROM offers o WHERE o.lid = ? AND o.status = 'open' AND o.paid = 1 AND o.buyer = wallet.uid)
    WHERE uid IN (SELECT buyer FROM offers WHERE lid = ? AND status = 'open' AND paid = 1)`).bind(lid, lid),
  db.prepare(`UPDATE offers SET status = 'refunded', upd = ?, seen_b = 0 WHERE lid = ? AND status = 'open'`).bind(now, lid)
];
const giveCard = (db, uid, card) => card < 0
  ? db.prepare(`UPDATE graded SET uid = ?, status = 'done', seen = 1 WHERE id = ?`).bind(uid, -card) // gegradete Karte (Markt: card = -id)
  : db.prepare('INSERT INTO col (uid, card, n) VALUES (?, ?, 1) ON CONFLICT (uid, card) DO UPDATE SET n = n + 1').bind(uid, card);
const CC = `COALESCE((SELECT g.card FROM graded g WHERE g.id = -l.card), l.card)`; // Karte hinter einem Angebot (auch gegradet)
async function attachG(db, rows, key = 'card') {
  const ids = [...new Set(rows.filter(r => r[key] < 0).map(r => -r[key]))];
  if (!ids.length) return rows;
  const G = Object.fromEntries((await all(db, `SELECT * FROM graded WHERE id IN (${ids.join(',')})`)).map(r => [r.id, gInfo(r)]));
  return rows.map(r => (r[key] < 0 ? { ...r, g: G[-r[key]] || null } : r));
}
const takeCard = (db, uid, card) => [
  db.prepare('INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM col WHERE uid = ? AND card = ? AND n >= 1)').bind(uid, card),
  db.prepare('UPDATE col SET n = n - 1 WHERE uid = ? AND card = ?').bind(uid, card)
];
const openGuard = (db, lid, now) => db.prepare(`INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM listings WHERE id = ? AND status = 'open' AND ends > ?)`).bind(lid, now);
let lastSettle = 0;
async function settleMarket(db, force = false) {
  const now = Date.now(); if (!force && now - lastSettle < 15000) return; lastSettle = now;
  const ex = await all(db, `SELECT l.id, l.seller, l.card, a.lid AS auc FROM listings l LEFT JOIN auctions a ON a.lid = l.id WHERE l.status = 'open' AND l.ends <= ? LIMIT 50`, now);
  for (const l of ex) {
    if (l.auc) { // Auktion vorbei: das höchste Gebot gewinnt automatisch (Coins sind schon reserviert)
      const o = await one(db, `SELECT id, buyer, amount FROM offers WHERE lid = ? AND status = 'open' ORDER BY amount DESC LIMIT 1`, l.id);
      if (o) { try { await closeSale(db, null, l, o.buyer, o.amount, now, [
        db.prepare(`INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM offers WHERE id = ? AND status = 'open')`).bind(o.id),
        db.prepare(`UPDATE offers SET status = 'accepted', upd = ?, seen_b = 0, seen_s = 1 WHERE id = ?`).bind(now, o.id)]); } catch { /* schon erledigt */ } continue; }
    }
    try {
      await db.batch([
        db.prepare(`INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM listings WHERE id = ? AND status = 'open')`).bind(l.id),
        ...refundStmts(db, l.id, now),
        db.prepare(`UPDATE listings SET status = 'expired', upd = ?, seen_s = 0 WHERE id = ?`).bind(now, l.id),
        giveCard(db, l.seller, l.card)
      ]);
    } catch { /* schon erledigt */ }
  }
}
const netOf = price => Math.floor(price * (1 - FEE));
const intIn = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const aucNext = (min, top) => (top ? top + Math.max(1, Math.ceil(top * .05)) : min); // nächstes Gebot: mindestens 5 % mehr
route('GET', '/api/market', async ({ db, u, url }) => {
  beta(u, 'market'); await settleMarket(db, true);
  const q = url.searchParams, now = Date.now();
  const auc = q.get('auc') === '1', where = [`l.status = 'open'`, 'l.ends > ?', `l.id ${auc ? 'IN' : 'NOT IN'} (SELECT lid FROM auctions)`], args = [now]; // Auktionen nur, wenn die App danach fragt
  const rars = (q.get('rar') || '').split(',').filter(r => RANGE[r]);
  if (!on(u, 'grading')) where.push('l.card > 0');
  if (q.get('graded') === '1') where.push('l.card < 0');
  if (rars.length) where.push('(' + rars.map(r => `${CC} BETWEEN ${RANGE[r][0]} AND ${RANGE[r][1]}` + Object.keys(SPECIAL).filter(k => SPECIAL[k].rar === r).map(k => ` OR l.card = ${k}`).join('')).join(' OR ') + ')');
  const ids = (q.get('cards') || '').split(',').map(Number).filter(cardOk).slice(0, 200);
  if (q.has('cards')) where.push(ids.length ? `${CC} IN (${ids.join(',')})` : '0');
  if (q.get('missing') === '1') { where.push(`${CC} NOT IN (SELECT card FROM col WHERE uid = ? AND n > 0)`); args.push(u.id); }
  if (q.get('max')) { const mx = parseInt(q.get('max'), 10); if (mx > 0) { where.push('l.price <= ?'); args.push(mx); } }
  const order = { cheap: auc ? 'COALESCE(best, l.price) ASC' : 'l.price ASC', exp: 'l.ends ASC', rare: `(${RARE_SQL.replace(/c\.card/g, CC)}) DESC, l.price ASC`, new: 'l.id DESC' }[q.get('sort')] || 'l.id DESC';
  const rows = await all(db, `SELECT l.id, l.card, l.price, l.t, l.ends, us.name AS seller, l.seller = ? AS mine,
      (SELECT COUNT(*) FROM offers o WHERE o.lid = l.id AND o.status = 'open') AS offers,
      (SELECT MAX(amount) FROM offers o WHERE o.lid = l.id AND o.status = 'open') AS best,
      (SELECT amount FROM offers o WHERE o.lid = l.id AND o.status = 'open' AND o.buyer = ?) AS my${auc ? ",\n      (SELECT n FROM auctions a WHERE a.lid = l.id) AS bids, (SELECT x.name FROM offers o JOIN users x ON x.id = o.buyer WHERE o.lid = l.id AND o.status = 'open') AS top" : ''}
    FROM listings l JOIN users us ON us.id = l.seller WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT 120`, u.id, u.id, ...args);
  return { now, fee: FEE, list: (await attachG(db, rows)).map(r => ({ ...r, mine: !!r.mine, ...(auc ? { auc: true, next: aucNext(r.price, r.best) } : {}) })), coins: await coinsOf(db, u) };
});
route('GET', '/api/market/mine', async ({ db, u }) => {
  beta(u, 'market'); await settleMarket(db, true);
  const lists = await all(db, `SELECT l.id, l.card, l.price, l.t, l.ends, l.status, l.final, l.upd, l.seen_s, (SELECT n FROM auctions a WHERE a.lid = l.id) AS auc, ub.name AS buyer FROM listings l LEFT JOIN users ub ON ub.id = l.buyer
    WHERE l.seller = ? AND (l.status = 'open' OR l.upd > ?) ORDER BY l.status = 'open' DESC, l.upd DESC LIMIT 60`, u.id, Date.now() - 14 * 864e5);
  const lids = lists.filter(l => l.status === 'open').map(l => l.id);
  const inc = lids.length ? await all(db, `SELECT o.id, o.lid, o.amount, o.t, o.seen_s, ub.name AS buyer FROM offers o JOIN users ub ON ub.id = o.buyer WHERE o.status = 'open' AND o.lid IN (${lids.join(',')}) ORDER BY o.amount DESC`) : [];
  const mine = await all(db, `SELECT o.id, o.lid, o.amount, o.status, o.t, o.upd, o.seen_b, l.card, l.price, l.ends, l.status AS lstatus, (SELECT n FROM auctions a WHERE a.lid = l.id) AS auc, us.name AS seller FROM offers o
    JOIN listings l ON l.id = o.lid JOIN users us ON us.id = l.seller WHERE o.buyer = ? AND (o.status = 'open' OR o.upd > ?) ORDER BY o.status = 'open' DESC, o.upd DESC LIMIT 60`, u.id, Date.now() - 14 * 864e5);
  { const seen = new Set(); for (let i = 0; i < mine.length; i++) { const o = mine[i]; if (o.auc == null) continue; if (seen.has(o.lid)) mine.splice(i--, 1); else seen.add(o.lid); } } // Auktion: nur das neueste eigene Gebot zeigen
  const bought = await all(db, `SELECT l.id, l.card, l.final, l.upd, us.name AS seller FROM listings l JOIN users us ON us.id = l.seller WHERE l.buyer = ? AND l.status = 'sold' ORDER BY l.upd DESC LIMIT 20`, u.id);
  return { now: Date.now(), fee: FEE, listings: (await attachG(db, lists)).map(l => ({ ...l, offers: inc.filter(o => o.lid === l.id) })), offers: await attachG(db, mine), bought: await attachG(db, bought), coins: await coinsOf(db, u), max: MAX_LISTINGS };
});
route('POST', '/api/market/seen', async ({ db, u }) => {
  beta(u, 'market');
  await db.batch([db.prepare('UPDATE listings SET seen_s = 1 WHERE seller = ? AND seen_s = 0').bind(u.id), db.prepare('UPDATE offers SET seen_b = 1 WHERE buyer = ? AND seen_b = 0').bind(u.id),
    db.prepare(`UPDATE offers SET seen_s = 1 WHERE seen_s = 0 AND lid IN (SELECT id FROM listings WHERE seller = ?)`).bind(u.id)]);
  return { ok: true };
});
const aucRow = (db, uid, card, yes) => (yes ? [db.prepare('INSERT INTO auctions (lid) SELECT MAX(id) FROM listings WHERE seller = ? AND card = ?').bind(uid, card)] : []); // direkt nach dem INSERT in listings
route('POST', '/api/market/list', async ({ db, u, body }) => {
  beta(u, 'market');
  if (body.graded !== undefined) return listGraded(db, u, body);
  const card = body.card, price = body.price, hours = body.hours === undefined ? 48 : body.hours;
  if (!cardOk(card)) fail(400, 'Ungültige Karte');
  if (!on(u, 'tradeall')) noFE(card); if (!on(u, 'mkall')) noCrown(card); // alle Karten auf dem Markt verkaufbar (mit 'tradeall' auch First Edition + Clan-Karten)
  if (!intIn(price, 1, on(u, 'mkall') ? 1e15 : MAX_PRICE)) fail(400, on(u, 'mkall') ? 'Ungültiger Preis' : 'Preis: 1 bis 1.000.000.000 Freakcoins');
  const auc = body.auction === true; // Auktion: Mindestgebot ist frei, die Mitbieter machen den Preis
  if (on(u, 'rawval') && !auc) { const v = cardVal(card), lo = Math.ceil(v * .75), hi = Math.floor(v * 1.25); if (price < lo || price > hi) fail(400, `Richtwert ${fmtC(v)} – erlaubt sind ${fmtC(lo)} bis ${fmtC(hi)} Freakcoins`); }
  if (!(auc ? AUC_H : DURATIONS).includes(hours)) fail(400, 'Ungültige Laufzeit');
  const cnt = await one(db, `SELECT COUNT(*) AS c FROM listings WHERE seller = ? AND status = 'open'`, u.id);
  if (cnt.c >= MAX_LISTINGS) fail(409, `Höchstens ${MAX_LISTINGS} Karten gleichzeitig auf dem Markt`);
  const now = Date.now();
  try {
    await db.batch([...takeCard(db, u.id, card),
      db.prepare('INSERT INTO listings (seller, card, price, t, ends, upd) VALUES (?, ?, ?, ?, ?, ?)').bind(u.id, card, price, now, now + hours * 3600e3, now), ...aucRow(db, u.id, card, auc),
      bumpTask(db, u.id, 'list', 1)]);
  } catch { fail(409, 'Diese Karte hast du nicht'); }
  return { ok: true, ...(await colRet(db, u, [[card, -1]])) };
});
async function listingFor(db, id) { const l = await one(db, 'SELECT l.*, a.lid AS auc, a.n AS bids FROM listings l LEFT JOIN auctions a ON a.lid = l.id WHERE l.id = ?', id); if (!l) fail(404, 'Angebot nicht gefunden'); return l; }
async function closeSale(db, u, l, buyerId, price, now, pre) {
  // pre: Prüfungen/Abbuchungen davor; danach Karte an Käufer, Coins (95 %) an Verkäufer, andere Angebote erstatten
  await ensureWallet(db, l.seller); await ensureWallet(db, buyerId);
  const stmts = [...pre, openGuard(db, l.id, l.auc ? 0 : now), // beendete Auktion: Zeit ist schon um
    db.prepare(`UPDATE listings SET status = 'sold', buyer = ?, final = ?, upd = ?, seen_s = 0 WHERE id = ?`).bind(buyerId, price, now, l.id),
    ...refundStmts(db, l.id, now),
    credit(db, l.seller, netOf(price)), giveCard(db, buyerId, l.card), ...(xActive(now) ? [xBumpSt(db, l.seller, 'sell', 1)] : []), gBump(db, l.seller, 'sell', 1),
    ustat(db, l.seller, 'sales'), ustat(db, buyerId, 'buys'), bumpTask(db, l.seller, 'deal'), bumpTask(db, buyerId, 'deal')];
  try { await db.batch(stmts); }
  catch (e) { if (lowCoins(e)) fail(409, 'Nicht genug Freakcoins'); fail(409, 'Diese Karte ist nicht mehr zu haben'); }
}
route('POST', '/api/market/:id/buy', async ({ db, u, p }) => {
  beta(u, 'market');
  const l = await listingFor(db, parseInt(p.id, 10)), now = Date.now();
  if (l.auc) fail(409, 'Das ist eine Auktion – hier kannst du nur bieten');
  if (l.seller === u.id) fail(409, 'Das ist deine eigene Karte');
  if (l.status !== 'open' || l.ends <= now) fail(409, 'Diese Karte ist nicht mehr zu haben');
  // eigenes offenes Angebot wird mit erstattet (refundStmts), daher keine Sonderbehandlung
  await needCoins(db, u, l.price);
  await closeSale(db, u, l, u.id, l.price, now, FREE(u) ? [] : [debit(db, u.id, l.price)]);
  return { ok: true, card: l.card, coins: await coinsOf(db, u), ...(await colRet(db, u, l.card > 0 ? [[l.card, 1]] : [])) };
});
route('POST', '/api/market/:id/offer', async ({ db, u, p, body }) => {
  beta(u, 'market');
  const l = await listingFor(db, parseInt(p.id, 10)), now = Date.now(), amount = body.amount;
  if (l.auc) fail(409, 'Das ist eine Auktion – hier kannst du nur bieten');
  if (l.seller === u.id) fail(409, 'Das ist deine eigene Karte');
  if (l.status !== 'open' || l.ends <= now) fail(409, 'Diese Karte ist nicht mehr zu haben');
  if (!intIn(amount, 1, l.price - 1)) fail(400, l.price > 1 ? `Angebot: 1 bis ${l.price - 1} – sonst direkt kaufen` : 'Hier geht nur direkt kaufen');
  if (l.card > 0 && on(u, 'rawval')) { const lo = Math.ceil(cardVal(l.card) * .75); if (amount < lo) fail(400, `Für ungegradete Karten mindestens ${fmtC(lo)} (Richtwert − 25 %)`); }
  if (await one(db, `SELECT id FROM offers WHERE lid = ? AND buyer = ? AND status = 'open'`, l.id, u.id)) fail(409, 'Du hast schon ein Angebot – zieh es erst zurück');
  await pay(db, u, amount, [openGuard(db, l.id, now),
    db.prepare('INSERT INTO offers (lid, buyer, amount, paid, t, upd) VALUES (?, ?, ?, ?, ?, ?)').bind(l.id, u.id, amount, FREE(u) ? 0 : 1, now, now)]);
  return { ok: true, coins: await coinsOf(db, u) };
});
/* 23.12.2026: Auktionen – Gebot abgeben. Coins des Höchstbietenden sind reserviert; wer überboten wird, bekommt seine sofort zurück. */
route('POST', '/api/market/:id/bid', async ({ db, u, p, body }) => {
  beta(u, 'market');
  const l = await listingFor(db, parseInt(p.id, 10)), now = Date.now(), amount = body.amount;
  if (!l.auc) fail(409, 'Das ist keine Auktion');
  if (l.seller === u.id) fail(409, 'Das ist deine eigene Auktion');
  if (l.status !== 'open' || l.ends <= now) fail(409, 'Diese Auktion ist schon vorbei');
  const top = await one(db, `SELECT id, buyer, amount, paid FROM offers WHERE lid = ? AND status = 'open' ORDER BY amount DESC LIMIT 1`, l.id), min = aucNext(l.price, top && top.amount);
  if (top && top.buyer === u.id) fail(409, 'Du bist schon Höchstbietender');
  if (!intIn(amount, min, Math.max(min, 1e15))) fail(409, `Mindestens ${fmtC(min)} Freakcoins`);
  const ends = Math.max(l.ends, now + AUC_EXT);
  await needCoins(db, u, amount);
  await ensureWallet(db, u.id);
  try {
    await db.batch([openGuard(db, l.id, now),
      db.prepare(`INSERT INTO guard (x) SELECT 1 WHERE COALESCE((SELECT MAX(id) FROM offers WHERE lid = ? AND status = 'open'), 0) != ?`).bind(l.id, top ? top.id : 0), // in der Zwischenzeit überboten?
      ...(FREE(u) ? [] : [debit(db, u.id, amount)]),
      ...(top ? [...(top.paid ? [credit(db, top.buyer, top.amount)] : []), db.prepare(`UPDATE offers SET status = 'outbid', upd = ?, seen_b = 0, seen_s = 1 WHERE id = ?`).bind(now, top.id)] : []),
      db.prepare('INSERT INTO offers (lid, buyer, amount, paid, t, upd) VALUES (?, ?, ?, ?, ?, ?)').bind(l.id, u.id, amount, FREE(u) ? 0 : 1, now, now),
      db.prepare('UPDATE auctions SET n = n + 1 WHERE lid = ?').bind(l.id),
      ...(ends > l.ends ? [db.prepare('UPDATE listings SET ends = ? WHERE id = ?').bind(ends, l.id)] : [])]);
  } catch (e) { if (lowCoins(e)) fail(409, 'Nicht genug Freakcoins'); fail(409, 'Gerade hat jemand anderes geboten – schau dir das neue Höchstgebot an'); }
  return { ok: true, coins: await coinsOf(db, u), ends, longer: ends > l.ends };
});
route('GET', '/api/market/:id/bids', async ({ db, u, p }) => {
  beta(u, 'market'); const l = await listingFor(db, parseInt(p.id, 10)); if (!l.auc) fail(409, 'Das ist keine Auktion');
  return { list: await all(db, `SELECT o.amount, o.t, x.name FROM offers o JOIN users x ON x.id = o.buyer WHERE o.lid = ? ORDER BY o.amount DESC LIMIT 5`, l.id) };
});
route('POST', '/api/market/offer/:id/:act', async ({ db, u, p }) => {
  beta(u, 'market');
  const o = await one(db, 'SELECT * FROM offers WHERE id = ?', parseInt(p.id, 10)); if (!o) fail(404, 'Angebot nicht gefunden');
  const l = await listingFor(db, o.lid), now = Date.now(), act = p.act;
  if (l.auc) fail(409, 'Gebote bei Auktionen sind verbindlich');
  if (o.status !== 'open') fail(409, 'Dieses Angebot ist nicht mehr offen');
  const refundOne = [db.prepare(`INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM offers WHERE id = ? AND status = 'open')`).bind(o.id),
    ...(o.paid ? [credit(db, o.buyer, o.amount)] : [])];
  if (act === 'cancel') {
    if (o.buyer !== u.id) fail(403, 'Nicht dein Angebot');
    await db.batch([...refundOne, db.prepare(`UPDATE offers SET status = 'cancelled', upd = ?, seen_s = 1 WHERE id = ?`).bind(now, o.id)]);
  } else if (act === 'decline') {
    if (l.seller !== u.id) fail(403, 'Nicht deine Karte');
    await db.batch([...refundOne, db.prepare(`UPDATE offers SET status = 'declined', upd = ?, seen_b = 0, seen_s = 1 WHERE id = ?`).bind(now, o.id)]);
  } else if (act === 'accept') {
    if (l.seller !== u.id) fail(403, 'Nicht deine Karte');
    if (l.status !== 'open' || l.ends <= now) fail(409, 'Das Angebot ist abgelaufen');
    // Coins des Käufers sind schon reserviert → dieses Angebot als angenommen markieren (nicht erstatten), Rest erstatten
    await closeSale(db, u, l, o.buyer, o.amount, now, [
      db.prepare(`INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM offers WHERE id = ? AND status = 'open')`).bind(o.id),
      db.prepare(`UPDATE offers SET status = 'accepted', upd = ?, seen_b = 0, seen_s = 1 WHERE id = ?`).bind(now, o.id)]);
  } else fail(400, 'Unbekannte Aktion');
  return { ok: true, coins: await coinsOf(db, u) };
});

/* ---------- Clans ---------- */
async function clanOfUser(db, uid) { return one(db, 'SELECT c.*, m.role FROM cmembers m JOIN clans c ON c.id = m.cid WHERE m.uid = ?', uid); }
async function clanBump(db, uid, k, n) {
  const m = await one(db, 'SELECT cid FROM cmembers WHERE uid = ?', uid); if (!m) return [];
  const c = cbAdd(db, uid, [[`w.${m.cid}.${weekKey()}.${k}`, n]], Date.now()); return c ? [c] : []; // 22.12.2026: Clan-Wochenaufgabe über den Zähler-Puffer (kam sonst bei jedem Pack als eigener Schreibzugriff)
}
function cweekStmt(db, cid, k, n, wk = weekKey()) {
  const def = CWEEK.find(x => x.k === k);
  return db.prepare(`INSERT INTO cweek (cid, wk, k, n, done) VALUES (?, ?, ?, ?, CASE WHEN ? >= ? THEN ? ELSE 0 END)
    ON CONFLICT (cid, wk, k) DO UPDATE SET n = n + excluded.n, done = CASE WHEN done = 0 AND n + excluded.n >= ? THEN ? ELSE done END`)
    .bind(cid, wk, k, n, n, def.goal, Date.now(), def.goal, Date.now());
}
const clog = (db, cid, uid, kind, data = '') => db.prepare('INSERT INTO clog (cid, uid, kind, data, t) VALUES (?, ?, ?, ?, ?)').bind(cid, uid, kind, typeof data === 'string' ? data : JSON.stringify(data), Date.now());
const CLAN_RATING = `(SELECT COALESCE(SUM(c.n * (${RARE_SQL})), 0) FROM ccol c WHERE c.cid = cl.id)`;
const validClanName = n => typeof n === 'string' && /^[\p{L}\p{N} _.\-!]{3,20}$/u.test(n) && n.trim() === n && !/\s{2}/.test(n);
function clanPacks(c, t = Date.now()) {
  const b = berlinParts(t), slots = Math.min(CLAN_PACKS, Math.floor(b.h / 2) + 1), used = c.pday === b.day ? c.pn : 0;
  const nextIn = b.h >= 22 ? null : ((2 - b.h % 2) * 3600 - b.m * 60 - b.s) * 1000;
  return { avail: Math.max(0, slots - used), used, slots, total: CLAN_PACKS, nextIn, day: b.day };
}
const CT_STEPS = { cards: 100, dex: 16, packs: 60, donated: 40 };
const CT_CACHE = new Map(); // 20.12.2026 23:30: Clan-Rating/Platz (liest alle Clan-Karten aller Clans) 3 Min. merken
async function clanTrophies(db, c) {
  const k = CT_CACHE.get(c.id); if (k && Date.now() - k.t < 180000) return k.v;
  const v = await clanTrophies0(db, c); CT_CACHE.set(c.id, { t: Date.now(), v }); return v;
}
async function clanTrophies0(db, c) {
  const [sum, rank] = await Promise.all([
    one(db, `SELECT COALESCE(SUM(n), 0) AS n, COUNT(DISTINCT CASE WHEN n > 0 THEN ${BASE_SQL('card')} END) AS dex FROM ccol WHERE cid = ?`, c.id),
    one(db, `SELECT COUNT(*) + 1 AS r FROM clans cl WHERE ${CLAN_RATING} > (SELECT COALESCE(SUM(c.n * (${RARE_SQL})), 0) FROM ccol c WHERE c.cid = ?)`, c.id)]);
  const mk = (k, n, value, step, unit) => { const tier = Math.min(10, Math.floor(value / step)); return { k, n, tier, value, next: tier < 10 ? (tier + 1) * step : null, unit }; };
  const rating = await one(db, `SELECT COALESCE(SUM(c.n * (${RARE_SQL})), 0) AS v FROM ccol c WHERE c.cid = ?`, c.id);
  const count = await one(db, 'SELECT COUNT(*) AS n FROM clans');
  return [
    // Platz 1 ist erst Iced out, wenn es mindestens 10 Clans gibt (sonst wäre der einzige Clan sofort ganz oben)
    { k: 'rank', n: 'Rangliste', tier: rating.v > 0 ? Math.max(0, Math.min(10, count.n) + 1 - rank.r) : 0, value: rank.r, unit: 'Platz', clans: count.n },
    mk('cards', 'Schatzkammer', sum.n, CT_STEPS.cards, 'Karten'),
    mk('dex', 'Sammlung', sum.dex, CT_STEPS.dex, 'verschiedene'),
    mk('packs', 'Clan-Packs', c.popened, CT_STEPS.packs, 'Packs'),
    mk('donated', 'Spenden', c.donated, CT_STEPS.donated, 'Spenden')
  ];
}
async function clanView(db, c, viewer) {
  const [members, rating, sum, log] = await Promise.all([
    all(db, `SELECT u.name, u.admin, m.role, m.joined, m.dday, m.dn, (SELECT c FROM wallet w WHERE w.uid = u.id) AS coins FROM cmembers m JOIN users u ON u.id = m.uid WHERE m.cid = ? ORDER BY m.role = 'leader' DESC, m.joined ASC`, c.id),
    one(db, `SELECT COALESCE(SUM(c.n * (${RARE_SQL})), 0) AS v FROM ccol c WHERE c.cid = ?`, c.id),
    one(db, `SELECT COALESCE(SUM(n), 0) AS n, COUNT(DISTINCT CASE WHEN n > 0 THEN ${BASE_SQL('card')} END) AS dex FROM ccol WHERE cid = ?`, c.id),
    all(db, 'SELECT l.kind, l.data, l.t, u.name FROM clog l LEFT JOIN users u ON u.id = l.uid WHERE l.cid = ? ORDER BY l.id DESC LIMIT 30', c.id)]);
  const day = berlinDay(), av = await avatarsOf(db, (await all(db, 'SELECT uid FROM cmembers WHERE cid = ?', c.id)).map(r => r.uid));
  const leader = members.find(m => m.role === 'leader');
  return { id: c.id, name: c.name, descr: c.descr, open: !!c.open, created: c.created, leader: leader ? leader.name : null, rating: rating.v, cards: sum.n, dex: sum.dex, popened: c.popened, donated: c.donated, max: CLAN_MAX,
    members: members.map(m => ({ name: m.name, role: m.role, joined: m.joined, donatedToday: m.dday === day ? m.dn : 0, coins: m.admin ? null : (m.coins === null ? COIN_START : m.coins), avatar: av[m.name] || null })),
    log: log.map(l => ({ kind: l.kind, name: l.name, t: l.t, data: (() => { try { return JSON.parse(l.data); } catch { return l.data; } })() })),
    trophies: await clanTrophies(db, c), packs: clanPacks(c), season: { active: false, text: 'Die erste Saison startet bald' } };
}
async function myClan(db, u, need = true) { const c = await clanOfUser(db, u.id); if (!c && need) fail(409, 'Du bist in keinem Clan'); return c; }
const needLeader = c => { if (c.role !== 'leader') fail(403, 'Das darf nur der Clan-Leiter'); };
async function joinClan(db, uid, c, now) {
  const cnt = await one(db, 'SELECT COUNT(*) AS n FROM cmembers WHERE cid = ?', c.id);
  if (cnt.n >= CLAN_MAX) fail(409, `Der Clan ist voll (${CLAN_MAX} Mitglieder)`);
  try { await db.batch([db.prepare(`INSERT INTO cmembers (uid, cid, role, joined) VALUES (?, ?, 'member', ?)`).bind(uid, c.id, now), db.prepare('DELETE FROM creq WHERE uid = ?').bind(uid), clog(db, c.id, uid, 'join')]); }
  catch { fail(409, 'Du bist schon in einem Clan'); }
}

route('GET', '/api/clan', async ({ db, u }) => {
  beta(u, 'clans');
  const c = await myClan(db, u, false);
  const invites = await all(db, `SELECT r.cid, cl.name, cl.open, r.t, (SELECT COUNT(*) FROM cmembers m WHERE m.cid = cl.id) AS members FROM creq r JOIN clans cl ON cl.id = r.cid WHERE r.uid = ? AND r.kind = 'invite' ORDER BY r.t DESC`, u.id);
  const requests = await all(db, `SELECT r.cid, cl.name FROM creq r JOIN clans cl ON cl.id = r.cid WHERE r.uid = ? AND r.kind = 'request'`, u.id);
  const out = { clan: null, role: null, invites, requests, price: CLAN_PRICE, coins: await coinsOf(db, u), donatePerDay: DONATE_PER_DAY };
  if (c) {
    out.clan = await clanView(db, c, u); out.role = c.role;
    if (c.role === 'leader') out.joinRequests = await all(db, `SELECT u.name, r.t FROM creq r JOIN users u ON u.id = r.uid WHERE r.cid = ? AND r.kind = 'request' ORDER BY r.t`, c.id);
    out.invited = await all(db, `SELECT u.name, r.t FROM creq r JOIN users u ON u.id = r.uid WHERE r.cid = ? AND r.kind = 'invite' ORDER BY r.t`, c.id);
  }
  return out;
});
route('GET', '/api/clans', async ({ db, u, url }) => {
  beta(u, 'clans');
  const q = (url.searchParams.get('q') || '').trim().slice(0, 20);
  const rows = await all(db, `SELECT cl.id, cl.name, cl.descr, cl.open, (SELECT COUNT(*) FROM cmembers m WHERE m.cid = cl.id) AS members, ${CLAN_RATING} AS rating
    FROM clans cl ${q ? 'WHERE cl.name LIKE ?' : ''} ORDER BY rating DESC, cl.id ASC LIMIT 50`, ...(q ? [`%${q.replace(/[%_]/g, '')}%`] : []));
  return { clans: rows.map(r => ({ ...r, open: !!r.open })), max: CLAN_MAX };
});
route('GET', '/api/clans/:id', async ({ db, u, p }) => {
  beta(u, 'clans');
  const c = await one(db, 'SELECT * FROM clans WHERE id = ?', parseInt(p.id, 10)); if (!c) fail(404, 'Clan nicht gefunden');
  const v = await clanView(db, c, u); delete v.log;
  const mine = await one(db, 'SELECT cid FROM cmembers WHERE uid = ?', u.id), req = await one(db, 'SELECT kind FROM creq WHERE cid = ? AND uid = ?', c.id, u.id);
  return { clan: v, member: !!mine && mine.cid === c.id, inClan: !!mine, req: req ? req.kind : null };
});
route('GET', '/api/clans/:id/col', async ({ db, u, p }) => {
  beta(u, 'clans');
  const rows = await all(db, 'SELECT card, n FROM ccol WHERE cid = ? AND n > 0', parseInt(p.id, 10));
  return { col: Object.fromEntries(rows.map(r => [r.card, r.n])) };
});
route('POST', '/api/clan/create', async ({ db, u, body }) => {
  beta(u, 'clans');
  const name = String(body.name || '').trim().replace(/\s+/g, ' '), descr = String(body.descr || '').trim().slice(0, 200);
  if (!validClanName(name)) fail(400, 'Clan-Name: 3–20 Zeichen, nur Buchstaben, Zahlen, Leerzeichen, _ . - !');
  if (await one(db, 'SELECT uid FROM cmembers WHERE uid = ?', u.id)) fail(409, 'Du bist schon in einem Clan');
  if (await one(db, 'SELECT id FROM clans WHERE name = ?', name)) fail(409, 'Den Clan-Namen gibt es schon');
  const now = Date.now();
  await pay(db, u, CLAN_PRICE, [
    db.prepare('INSERT INTO clans (name, descr, open, created) VALUES (?, ?, ?, ?)').bind(name, descr, body.open === false ? 0 : 1, now),
    db.prepare(`INSERT INTO cmembers (uid, cid, role, joined) VALUES (?, last_insert_rowid(), 'leader', ?)`).bind(u.id, now),
    db.prepare(`DELETE FROM creq WHERE uid = ?`).bind(u.id)
  ], `Einen Clan zu gründen kostet ${CLAN_PRICE.toLocaleString('de-DE')} Freakcoins`);
  const c = await clanOfUser(db, u.id);
  await run(db, 'INSERT INTO clog (cid, uid, kind, data, t) VALUES (?, ?, ?, ?, ?)', c.id, u.id, 'create', '', now);
  return { ok: true, id: c.id, coins: await coinsOf(db, u) };
});
route('POST', '/api/clan/edit', async ({ db, u, body }) => {
  beta(u, 'clans');
  const c = await myClan(db, u); needLeader(c);
  const name = body.name === undefined ? c.name : String(body.name).trim().replace(/\s+/g, ' ');
  if (!validClanName(name)) fail(400, 'Clan-Name: 3–20 Zeichen, nur Buchstaben, Zahlen, Leerzeichen, _ . - !');
  if (name.toLowerCase() !== c.name.toLowerCase() && await one(db, 'SELECT id FROM clans WHERE name = ?', name)) fail(409, 'Den Clan-Namen gibt es schon');
  const descr = body.descr === undefined ? c.descr : String(body.descr).trim().slice(0, 200);
  const open = body.open === undefined ? c.open : (body.open ? 1 : 0);
  await run(db, 'UPDATE clans SET name = ?, descr = ?, open = ? WHERE id = ?', name, descr, open, c.id);
  return { ok: true };
});
route('POST', '/api/clan/join', async ({ db, u, body }) => {
  beta(u, 'clans');
  const c = await one(db, 'SELECT * FROM clans WHERE id = ?', body.id); if (!c) fail(404, 'Clan nicht gefunden');
  if (await one(db, 'SELECT uid FROM cmembers WHERE uid = ?', u.id)) fail(409, 'Du bist schon in einem Clan – tritt erst aus');
  const now = Date.now(), inv = await one(db, `SELECT kind FROM creq WHERE cid = ? AND uid = ?`, c.id, u.id);
  if (c.open || (inv && inv.kind === 'invite')) { await joinClan(db, u.id, c, now); return { joined: true }; }
  await run(db, `INSERT INTO creq (cid, uid, kind, t) VALUES (?, ?, 'request', ?) ON CONFLICT (cid, uid) DO NOTHING`, c.id, u.id, now);
  return { requested: true };
});
route('POST', '/api/clan/request/cancel', async ({ db, u, body }) => {
  beta(u, 'clans');
  await run(db, `DELETE FROM creq WHERE cid = ? AND uid = ? AND kind = 'request'`, body.id, u.id); return { ok: true };
});
route('POST', '/api/clan/invite', async ({ db, u, body }) => {
  beta(u, 'clans');
  const c = await myClan(db, u); needLeader(c);
  const o = await userByName(db, body.name);
  if (await one(db, 'SELECT uid FROM cmembers WHERE uid = ?', o.id)) fail(409, `${o.name} ist schon in einem Clan`);
  await run(db, `INSERT INTO creq (cid, uid, kind, t) VALUES (?, ?, 'invite', ?) ON CONFLICT (cid, uid) DO UPDATE SET kind = 'invite', t = excluded.t`, c.id, o.id, Date.now());
  return { ok: true };
});
route('POST', '/api/clan/invite/:cid/:act', async ({ db, u, p }) => {
  beta(u, 'clans');
  const cid = parseInt(p.cid, 10), r = await one(db, `SELECT * FROM creq WHERE cid = ? AND uid = ? AND kind = 'invite'`, cid, u.id);
  if (!r) fail(404, 'Einladung nicht gefunden');
  if (p.act === 'decline') { await run(db, 'DELETE FROM creq WHERE cid = ? AND uid = ?', cid, u.id); return { ok: true }; }
  const c = await one(db, 'SELECT * FROM clans WHERE id = ?', cid); if (!c) fail(404, 'Clan gibt es nicht mehr');
  await joinClan(db, u.id, c, Date.now()); return { joined: true };
});
route('POST', '/api/clan/request/:name/:act', async ({ db, u, p }) => {
  beta(u, 'clans');
  const c = await myClan(db, u); needLeader(c);
  const o = await userByName(db, decodeURIComponent(p.name));
  if (!(await one(db, `SELECT 1 AS x FROM creq WHERE cid = ? AND uid = ? AND kind = 'request'`, c.id, o.id))) fail(404, 'Anfrage nicht gefunden');
  if (p.act === 'decline') { await run(db, 'DELETE FROM creq WHERE cid = ? AND uid = ?', c.id, o.id); return { ok: true }; }
  await joinClan(db, o.id, c, Date.now()); return { ok: true };
});
async function leaveClan(db, uid, c, kind) {
  const rest = await all(db, 'SELECT uid FROM cmembers WHERE cid = ? AND uid <> ? ORDER BY joined ASC', c.id, uid);
  const st = [db.prepare('DELETE FROM cmembers WHERE uid = ?').bind(uid), clog(db, c.id, uid, kind)];
  if (!rest.length) st.push(db.prepare('DELETE FROM clans WHERE id = ?').bind(c.id), db.prepare('DELETE FROM ccol WHERE cid = ?').bind(c.id), db.prepare('DELETE FROM creq WHERE cid = ?').bind(c.id),
    db.prepare('DELETE FROM cweek WHERE cid = ?').bind(c.id), db.prepare('DELETE FROM clog WHERE cid = ?').bind(c.id));
  else if (c.role === 'leader') st.push(db.prepare(`UPDATE cmembers SET role = 'leader' WHERE uid = ?`).bind(rest[0].uid), clog(db, c.id, rest[0].uid, 'leader'));
  await db.batch(st);
  return { deleted: !rest.length };
}
route('POST', '/api/clan/leave', async ({ db, u }) => { beta(u, 'clans'); const c = await myClan(db, u); return leaveClan(db, u.id, c, 'leave'); });
route('POST', '/api/clan/kick', async ({ db, u, body }) => {
  beta(u, 'clans');
  const c = await myClan(db, u); needLeader(c);
  const o = await userByName(db, body.name); if (o.id === u.id) fail(400, 'Zum Austreten „Clan verlassen“ nutzen');
  const m = await one(db, 'SELECT role FROM cmembers WHERE uid = ? AND cid = ?', o.id, c.id); if (!m) fail(404, `${o.name} ist nicht in deinem Clan`);
  await leaveClan(db, o.id, { ...c, role: 'member' }, 'kick'); return { ok: true };
});
route('POST', '/api/clan/donate', async ({ db, u, body }) => {
  beta(u, 'clans');
  const c = await myClan(db, u), card = body.card, day = berlinDay();
  if (!cardOk(card)) fail(400, 'Ungültige Karte');
  noCrown(card);
  try {
    await db.batch([
      db.prepare(`INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM cmembers WHERE uid = ? AND cid = ? AND (dday <> ? OR dn < ?))`).bind(u.id, c.id, day, DONATE_PER_DAY),
      ...takeCard(db, u.id, card),
      db.prepare(`UPDATE cmembers SET dn = CASE WHEN dday = ? THEN dn + 1 ELSE 1 END, dday = ? WHERE uid = ?`).bind(day, day, u.id),
      db.prepare('INSERT INTO ccol (cid, card, n) VALUES (?, ?, 1) ON CONFLICT (cid, card) DO UPDATE SET n = n + 1').bind(c.id, card),
      db.prepare('UPDATE clans SET donated = donated + 1 WHERE id = ?').bind(c.id),
      clog(db, c.id, u.id, 'donate', { card }), cweekStmt(db, c.id, 'donate', 1), ustat(db, u.id, 'donated'), bumpTask(db, u.id, 'clan')
    ]);
  } catch {
    const m = await one(db, 'SELECT dday, dn FROM cmembers WHERE uid = ?', u.id);
    if (m && m.dday === day && m.dn >= DONATE_PER_DAY) fail(409, `Du kannst heute schon ${DONATE_PER_DAY} Karten gespendet – morgen wieder`);
    fail(409, 'Diese Karte hast du nicht');
  }
  return { ok: true, ...(await colRet(db, u, [[card, -1]])) };
});
route('POST', '/api/clan/pack', async ({ db, u }) => {
  beta(u, 'clans');
  const c = await myClan(db, u), pk = clanPacks(c);
  if (pk.avail < 1) fail(409, pk.nextIn ? 'Gerade kein Clan-Pack bereit' : 'Alle Clan-Packs für heute sind geöffnet');
  const r = await run(db, 'UPDATE clans SET pday = ?, pn = ?, popened = popened + 1 WHERE id = ? AND pday = ? AND pn = ?', pk.day, pk.used + 1, c.id, c.pday, c.pn);
  if (!r.meta.changes) fail(409, 'Jemand aus deinem Clan war schneller – versuch es noch mal');
  const { god, ids } = roll(u);
  const uniq = [...new Set(ids)];
  const have = await all(db, `SELECT card, n FROM ccol WHERE cid = ? AND card IN (${uniq.map(() => '?').join(',')})`, c.id, ...uniq);
  const owned = new Set(have.filter(x => x.n > 0).map(x => x.card));
  const pulls = ids.map(id => { const isNew = !owned.has(id); owned.add(id); return { id, isNew }; });
  await db.batch([
    ...ids.map(id => db.prepare('INSERT INTO ccol (cid, card, n) VALUES (?, ?, 1) ON CONFLICT (cid, card) DO UPDATE SET n = n + 1').bind(c.id, id)),
    ...(god ? [db.prepare('UPDATE clans SET god = god + 1 WHERE id = ?').bind(c.id)] : []),
    clog(db, c.id, u.id, 'pack', { ids, god }), cweekStmt(db, c.id, 'cpacks', 1), ustat(db, u.id, 'cpacks'), bumpTask(db, u.id, 'clan')
  ]);
  return { god, pulls, clan: true, packs: clanPacks({ ...c, pday: pk.day, pn: pk.used + 1 }) };
});
/* ============ Clan 2.0 (Test Admin, Schlüssel 'clan2') ============
   Wochen-Boss: jedes Mitglied greift bis zu 5× am Tag mit einer eigenen Karte an (die Karte bleibt, ist aber diese Woche verbraucht).
   Schaden = Seltenheitswert^1,6 × 2.000 × 0,75–1,25 (10 % Volltreffer ×2). Besiegt → nächstes Level mit 1,6× Leben.
   Belohnung je besiegtem Level für alle, die diese Woche Schaden gemacht haben: (3 + 2×Level) Packs + Level × 20.000 Coins.
   Clan-Krieg: Wochen-Rangliste nach Boss-Schaden; Platz 1–3 bekommt nach der Woche Packs + Coins (für alle, die Schaden gemacht haben). */
const BOSS_HITS = 5, BOSS_BASE = 400000, BOSS_GROW = 1.6;
const BOSS_NAMES = ['Skibidi-Koloss', 'Sigma-Titan', 'Rizz-Hydra', 'Ohio-Overlord', 'Gyatt-Golem', 'Fanum-Fürst', 'Mewing-Monster', 'Brainrot-Gott'];
const WAR_PRIZE = [[25, 250000], [15, 150000], [10, 75000]];
const bossHp = (members, lvl) => Math.round(BOSS_BASE * Math.max(1, members) * BOSS_GROW ** (lvl - 1));
const prevWeek = () => weekKey(Date.now() - 7 * 864e5);
async function bossOf(db, cid, wk) {
  let b = await one(db, 'SELECT * FROM cboss WHERE cid = ? AND wk = ?', cid, wk);
  if (!b) { const m = (await one(db, 'SELECT COUNT(*) AS n FROM cmembers WHERE cid = ?', cid)).n, hp = bossHp(m, 1);
    await run(db, 'INSERT OR IGNORE INTO cboss (cid, wk, lvl, hp, maxhp) VALUES (?, ?, 1, ?, ?)', cid, wk, hp, hp); b = await one(db, 'SELECT * FROM cboss WHERE cid = ? AND wk = ?', cid, wk); }
  return b;
}
async function warTop(db, wk, lim = 10) {
  return all(db, `SELECT h.cid, cl.name, SUM(h.dmg) AS pts FROM cbhit h JOIN clans cl ON cl.id = h.cid WHERE h.wk = ? GROUP BY h.cid ORDER BY pts DESC, h.cid LIMIT ?`, wk, lim);
}
async function clan2State(db, u) {
  const c = await myClan(db, u), wk = weekKey(), day = berlinDay(), b = await bossOf(db, c.id, wk);
  const hits = await all(db, 'SELECT us.name, h.dmg, h.hits, h.uid FROM cbhit h JOIN users us ON us.id = h.uid WHERE h.cid = ? AND h.wk = ? ORDER BY h.dmg DESC', c.id, wk);
  const me = await one(db, 'SELECT * FROM cbhit WHERE cid = ? AND wk = ? AND uid = ?', c.id, wk, u.id);
  const used = (await all(db, 'SELECT card FROM cbused WHERE uid = ? AND wk = ?', u.id, wk)).map(r => r.card);
  const kills = (await all(db, 'SELECT lvl FROM cbkill WHERE cid = ? AND wk = ? ORDER BY lvl', c.id, wk)).map(r => r.lvl);
  const claimed = new Set((await all(db, 'SELECT k FROM cbclaim WHERE uid = ?', u.id)).map(r => r.k));
  const rewards = me && me.dmg > 0 ? kills.filter(l => !claimed.has(`b:${wk}:${l}`)).map(l => ({ lvl: l, packs: 3 + 2 * l, coins: l * 20000 })) : [];
  const top = await warTop(db, wk), mine = top.findIndex(x => x.cid === c.id);
  let rank = mine + 1; if (!rank) { const myPts = hits.reduce((a, x) => a + x.dmg, 0); rank = myPts ? (await one(db, 'SELECT COUNT(*) AS n FROM (SELECT cid, SUM(dmg) AS p FROM cbhit WHERE wk = ? GROUP BY cid HAVING p > ?)', wk, myPts)).n + 1 : 0; }
  // Krieg der letzten Woche
  const pw = prevWeek(), ptop = await warTop(db, pw, 3), pPlace = ptop.findIndex(x => x.cid === c.id) + 1;
  const pHit = await one(db, 'SELECT dmg FROM cbhit WHERE cid = ? AND wk = ? AND uid = ?', c.id, pw, u.id);
  const war = { top, rank, pts: hits.reduce((a, x) => a + x.dmg, 0), endsIn: nextWeekIn(), last: { top: ptop, place: pPlace,
    prize: pPlace && pHit && pHit.dmg > 0 && !claimed.has(`w:${pw}`) ? { packs: WAR_PRIZE[pPlace - 1][0], coins: WAR_PRIZE[pPlace - 1][1] } : null } };
  return { boss: { lvl: b.lvl, hp: b.hp, maxhp: b.maxhp, name: BOSS_NAMES[(b.lvl - 1) % BOSS_NAMES.length] }, hits: hits.map(({ name, dmg, hits }) => ({ name, dmg, hits })),
    left: BOSS_HITS - (me && me.hday === day ? me.hn : 0), used, kills, rewards, war, endsIn: nextWeekIn() };
}
route('GET', '/api/clan/boss', async ({ db, u }) => { beta(u, 'clan2'); return on(u, 'clan3') ? clan3State(db, u) : clan2State(db, u); });
route('POST', '/api/clan/boss/hit', async ({ db, u, body }) => {
  beta(u, 'clan2'); if (on(u, 'clan3')) return clan3Hit(db, u, body);
  const c = await myClan(db, u), wk = weekKey(), day = berlinDay(), card = +(body && body.card);
  if (!cardOk(card)) fail(400, 'Ungültige Karte'); noFE(card);
  const own = await one(db, 'SELECT n FROM col WHERE uid = ? AND card = ?', u.id, card); if (!own || own.n < 1) fail(409, 'Diese Karte hast du nicht');
  const me = await one(db, 'SELECT * FROM cbhit WHERE cid = ? AND wk = ? AND uid = ?', c.id, wk, u.id);
  if (me && me.hday === day && me.hn >= BOSS_HITS) fail(409, `Du hast heute schon ${BOSS_HITS}× angegriffen – morgen wieder`);
  const r = await db.prepare('INSERT INTO cbused (uid, wk, card) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').bind(u.id, wk, card).run();
  if (!r.meta || !r.meta.changes) fail(409, 'Diese Karte hast du diese Woche schon eingesetzt');
  const b = await bossOf(db, c.id, wk), crit = Math.random() < .1;
  let dmg = Math.round((ORANK[RAR_OF(card)] || 1) ** 1.6 * 2000 * (.75 + Math.random() * .5) * (crit ? 2 : 1));
  const killed = dmg >= b.hp, stmts = [
    db.prepare(`INSERT INTO cbhit (cid, wk, uid, dmg, hits, hday, hn) VALUES (?, ?, ?, ?, 1, ?, 1) ON CONFLICT (cid, wk, uid) DO UPDATE SET dmg = dmg + excluded.dmg, hits = hits + 1, hn = CASE WHEN hday = excluded.hday THEN hn + 1 ELSE 1 END, hday = excluded.hday`).bind(c.id, wk, u.id, dmg, day),
    cweekStmt(db, c.id, 'cboss', dmg)];
  if (killed) { const m = (await one(db, 'SELECT COUNT(*) AS n FROM cmembers WHERE cid = ?', c.id)).n, hp = bossHp(m, b.lvl + 1);
    stmts.push(db.prepare('UPDATE cboss SET lvl = lvl + 1, hp = ?, maxhp = ? WHERE cid = ? AND wk = ? AND lvl = ?').bind(hp, hp, c.id, wk, b.lvl),
      db.prepare('INSERT OR IGNORE INTO cbkill (cid, wk, lvl, t) VALUES (?, ?, ?, ?)').bind(c.id, wk, b.lvl, Date.now()), clog(db, c.id, u.id, 'boss', { lvl: b.lvl })); }
  else stmts.push(db.prepare('UPDATE cboss SET hp = hp - ? WHERE cid = ? AND wk = ?').bind(dmg, c.id, wk));
  await db.batch(stmts);
  return { dmg, crit, killed, killedLvl: killed ? b.lvl : 0, ...(await clan2State(db, u)) };
});
route('POST', '/api/clan/boss/claim', async ({ db, u, body }) => {
  beta(u, 'clan2'); if (on(u, 'clan3')) return clan3Claim(db, u, body);
  const st = await clan2State(db, u), wk = weekKey(), what = String(body && body.k || '');
  let packs = 0, coins = 0, key = '';
  if (what === 'war') { if (!st.war.last.prize) fail(409, 'Keine Kriegs-Belohnung offen'); ({ packs, coins } = st.war.last.prize); key = `w:${prevWeek()}`; }
  else { const rw = st.rewards.find(x => x.lvl === +what); if (!rw) fail(409, 'Keine Belohnung offen'); packs = rw.packs; coins = rw.coins; key = `b:${wk}:${rw.lvl}`; }
  await ensureWallet(db, u.id);
  try { await db.batch([db.prepare('INSERT INTO cbclaim (uid, k, t) VALUES (?, ?, ?)').bind(u.id, key, Date.now()), credit(db, u.id, coins), db.prepare('UPDATE users SET bonus = bonus + ? WHERE id = ?').bind(packs, u.id)]); }
  catch { fail(409, 'Schon abgeholt'); }
  u.bonus += packs;
  return { packs, coins, me: meOf(u), money: await coinsOf(db, u), ...(await clan2State(db, u)) };
});

/* ============ Clan 3 (15.12.2026, Test Admin, Schlüssel clan3): Ränge, Clan-Karten, Boss nach Rang ============
   Rang 1–10 über Punkte: 1 Punkt je 1.000 Boss-Schaden, + Bonus je besiegtem Level (100 × Rang × Level).
   Jeder Tag (Berlin), an dem der ganze Clan keinen Boss-Schaden macht: −10 % der Punkte (man kann absteigen).
   Boss-Leben = 120.000 × Mitglieder × 1,45^(Rang−1) × 1,6^(Level−1) – je höher der Rang, desto exponentiell zäher.
   Belohnung je besiegtem Level: Packs/Coins × (1 + 0,25 × (Rang−1)) + Chance auf eine Clan-Karte (Seltenheit nach Rang).
   Wochenziel: Boss mind. einmal besiegen → nach der Woche Rang-Belohnung (bester Rang der Woche) + sichere Clan-Karte.
   Clan-Karten: 6 Common (501–506), 4 Rainbow (507–510), 4 Full Art (511–514), 2 Ultra Rare (515–516, nur Rang 10 über den Boss).
   Solange nicht freigegeben: der Admin kämpft gegen einen eigenen Probe-Boss (cid = −Clan), ohne Angriffsgrenze – die Spieler merken nichts. */
const C3_PTS = [0, 300, 1000, 2500, 5000, 9000, 15000, 24000, 36000, 50000];
const C3_NAMES = ['Holz', 'Stein', 'Bronze', 'Eisen', 'Silber', 'Gold', 'Platin', 'Diamant', 'Meister', 'Legende'];
const C3_BASE = 120000, C3_HPX = 1.45, C3_DECAY = .9;
/* je Rang: [Chance auf Clan-Karte je besiegtem Level, Gewichte Common / Rainbow / Full Art / Ultra Rare] */
const C3_TIER = [null, [.3, [100, 0, 0, 0]], [.3, [100, 0, 0, 0]], [.35, [80, 20, 0, 0]], [.4, [80, 20, 0, 0]], [.45, [55, 30, 15, 0]],
  [.5, [55, 30, 15, 0]], [.55, [35, 35, 30, 0]], [.6, [35, 35, 30, 0]], [.65, [20, 40, 40, 0]], [.75, [12, 35, 50, 3]]];
const CC_RAR = ['c1', 'c2', 'c3', 'c4'];
const c3Rank = pts => C3_PTS.reduce((r, p, i) => pts >= p ? i + 1 : r, 1);
const c3Mult = r => 1 + .25 * (r - 1);
/* 20.12.2026 23:10: Belohnungen steigen stark mit dem Rang (× 1,3 je Rang) und mit dem eigenen Schaden-Anteil:
   Faktor = 0,5 + Anteil × Mitglieder (Durchschnitt = 1,5, höchstens 3). Dazu XP fürs Spieler-Level. */
const c3RM = r => 1.3 ** (r - 1);
const c3F = (mine, total, members) => Math.min(3, .5 + (total > 0 ? mine / total : 0) * Math.max(1, members));
const c3Kill = (lvl, r, f) => ({ packs: Math.round((3 + 2 * lvl) * c3RM(r) * f), coins: Math.round(lvl * 150000 * c3RM(r) * f), xp: Math.round(lvl * 1500 * c3RM(r) * f) });
const c3Week = (r, f) => ({ packs: Math.round((5 + 3 * r) * f), coins: Math.round(500000 * c3RM(r) * f), xp: Math.round(5000 * c3RM(r) * f) });
const c3Hp = (members, lvl, r) => Math.min(2 ** 50, Math.round(C3_BASE * Math.max(1, members) * C3_HPX ** (r - 1) * BOSS_GROW ** (lvl - 1)));
const c3Test = () => !RELEASED.has('clan3');
const c3Cid = c => c3Test() ? -c.id : c.id;
const addDay = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
function c3Roll(rank, ultra) {
  const w = C3_TIER[rank][1].map((x, i) => i === 3 && !ultra ? 0 : x), sum = w.reduce((a, b) => a + b, 0);
  let x = Math.random() * sum, i = 0; while (i < 3 && (x -= w[i]) >= 0) i++;
  const [a, b] = RANGE[CC_RAR[i]]; return a + Math.floor(Math.random() * (b - a + 1));
}
/* Punkte holen und verpasste Tage abziehen (einmal je Tag, nur über den Primärschlüssel) */
async function c3Pts(db, cid) {
  const yest = addDay(berlinDay(), -1);
  let r = await one(db, 'SELECT * FROM crank WHERE cid = ?', cid);
  if (!r) { await run(db, 'INSERT OR IGNORE INTO crank (cid, pts, day) VALUES (?, 0, ?)', cid, yest); return { pts: 0, lost: 0 }; }
  if (r.day < yest) {
    const act = new Set((await all(db, 'SELECT day FROM cbday WHERE cid = ? AND day > ? AND day <= ? AND dmg > 0', cid, r.day, yest)).map(x => x.day));
    let pts = r.pts, d = r.day, n = 0;
    while (d < yest && n++ < 60) { d = addDay(d, 1); if (!act.has(d)) pts = Math.floor(pts * C3_DECAY); }
    await run(db, 'UPDATE crank SET pts = ?, day = ?, lost = ? WHERE cid = ? AND day = ?', pts, yest, r.pts - pts, cid, r.day);
    return { pts, lost: r.pts - pts };
  }
  return { pts: r.pts, lost: r.lost };
}
async function c3Boss(db, cid, wk, members, rank) {
  let b = await one(db, 'SELECT * FROM cboss WHERE cid = ? AND wk = ?', cid, wk);
  if (!b) { const hp = c3Hp(members, 1, rank); await run(db, 'INSERT OR IGNORE INTO cboss (cid, wk, lvl, hp, maxhp) VALUES (?, ?, 1, ?, ?)', cid, wk, hp, hp); b = await one(db, 'SELECT * FROM cboss WHERE cid = ? AND wk = ?', cid, wk); }
  return b;
}
async function clan3State(db, u) {
  const c = await myClan(db, u), cid = c3Cid(c), test = c3Test(), wk = weekKey(), day = berlinDay(), pw = prevWeek();
  const [pt, mem] = await Promise.all([c3Pts(db, cid), one(db, 'SELECT COUNT(*) AS n FROM cmembers WHERE cid = ?', c.id)]);
  const rank = c3Rank(pt.pts), b = await c3Boss(db, cid, wk, mem.n, rank);
  const [hits, me, used, kills, claimedRows, today, pk, pbest, phit, ladder] = await Promise.all([
    all(db, 'SELECT us.name, h.dmg, h.hits FROM cbhit h JOIN users us ON us.id = h.uid WHERE h.cid = ? AND h.wk = ? ORDER BY h.dmg DESC', cid, wk),
    one(db, 'SELECT * FROM cbhit WHERE cid = ? AND wk = ? AND uid = ?', cid, wk, u.id),
    all(db, 'SELECT card FROM cbused WHERE uid = ? AND wk = ?', u.id, test ? 'T' + wk : wk),
    all(db, 'SELECT lvl, rank FROM ckill WHERE cid = ? AND wk = ? ORDER BY lvl', cid, wk),
    all(db, 'SELECT k FROM cbclaim WHERE uid = ? AND (k LIKE ? OR k LIKE ?)', u.id, `b3:${cid}:%`, `w3:${cid}:%`),
    one(db, 'SELECT dmg FROM cbday WHERE cid = ? AND day = ?', cid, day),
    one(db, 'SELECT COUNT(*) AS n FROM ckill WHERE cid = ? AND wk = ?', cid, pw),
    one(db, 'SELECT best FROM cbest WHERE cid = ? AND wk = ?', cid, pw),
    one(db, 'SELECT dmg FROM cbhit WHERE cid = ? AND wk = ? AND uid = ?', cid, pw, u.id),
    all(db, 'SELECT cr.cid, cl.name, cr.pts FROM crank cr JOIN clans cl ON cl.id = cr.cid ORDER BY cr.pts DESC, cr.cid LIMIT 10')]);
  const claimed = new Set(claimedRows.map(r => r.k));
  const tot = hits.reduce((a, h) => a + h.dmg, 0), f = me && me.dmg > 0 ? c3F(me.dmg, tot, mem.n) : 0;
  const rewards = me && me.dmg > 0 ? kills.filter(k => !claimed.has(`b3:${cid}:${wk}:${k.lvl}`)).map(k => ({ lvl: k.lvl, rank: k.rank, f, ...c3Kill(k.lvl, k.rank, f), chance: C3_TIER[k.rank][0] })) : [];
  const pr = pbest ? pbest.best : 1;
  const ptot = pk.n > 0 && phit && phit.dmg > 0 && !claimed.has(`w3:${cid}:${pw}`) ? await one(db, 'SELECT COALESCE(SUM(dmg), 0) AS s FROM cbhit WHERE cid = ? AND wk = ?', cid, pw) : null;
  const last = ptot ? { rank: pr, name: C3_NAMES[pr - 1], f: c3F(phit.dmg, ptot.s, mem.n), ...c3Week(pr, c3F(phit.dmg, ptot.s, mem.n)) } : null;
  return { v: 3, test, seed: wk, members: mem.n,
    rank: { r: rank, name: C3_NAMES[rank - 1], pts: pt.pts, cur: C3_PTS[rank - 1], next: rank < 10 ? C3_PTS[rank] : null, lost: pt.lost, today: today ? today.dmg : 0,
      names: C3_NAMES, steps: C3_PTS, hpx: C3_HPX, card: C3_TIER[rank] },
    boss: { lvl: b.lvl, hp: b.hp, maxhp: b.maxhp }, hits, left: test ? 99 : BOSS_HITS - (me && me.hday === day ? me.hn : 0),
    used: test ? [] : used.map(r => r.card), kills: kills.map(k => k.lvl), rewards, // im Test jede Karte beliebig oft
    week: { done: kills.length > 0, goal: c3Hp(mem.n, 1, rank), last }, ladder, endsIn: nextWeekIn() };
}
async function clan3Hit(db, u, body) {
  const c = await myClan(db, u), cid = c3Cid(c), test = c3Test(), wk = weekKey(), day = berlinDay(), card = +(body && body.card);
  if (!cardOk(card)) fail(400, 'Ungültige Karte'); noFE(card);
  const own = await one(db, 'SELECT n FROM col WHERE uid = ? AND card = ?', u.id, card); if (!own || own.n < 1) fail(409, 'Diese Karte hast du nicht');
  const me = await one(db, 'SELECT * FROM cbhit WHERE cid = ? AND wk = ? AND uid = ?', cid, wk, u.id);
  if (!test && me && me.hday === day && me.hn >= BOSS_HITS) fail(409, `Du hast heute schon ${BOSS_HITS}× angegriffen – morgen wieder`);
  const r = await db.prepare('INSERT INTO cbused (uid, wk, card) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').bind(u.id, test ? 'T' + wk : wk, card).run();
  if (!test && (!r.meta || !r.meta.changes)) fail(409, 'Diese Karte hast du diese Woche schon eingesetzt');
  const [pt, mem] = await Promise.all([c3Pts(db, cid), one(db, 'SELECT COUNT(*) AS n FROM cmembers WHERE cid = ?', c.id)]);
  const rank = c3Rank(pt.pts), b = await c3Boss(db, cid, wk, mem.n, rank), crit = Math.random() < .1;
  await abil(db, u); const dmg = Math.round((ORANK[RAR_OF(card)] || 1) ** 1.6 * 2000 * (.75 + Math.random() * .5) * (crit ? 2 : 1) * g2x(u, card) * (1 + abv(u, 'boss') / 100));
  const killed = dmg >= b.hp, gain = killed ? 100 * rank * b.lvl : 0, nRank = c3Rank(pt.pts + gain); // 20.12.2026 23:10: Punkte nur noch für Boss-Siege (vorher auch 1 je 1.000 Schaden → viel zu schnell)
  const stmts = [
    db.prepare(`INSERT INTO cbhit (cid, wk, uid, dmg, hits, hday, hn) VALUES (?, ?, ?, ?, 1, ?, 1) ON CONFLICT (cid, wk, uid) DO UPDATE SET dmg = dmg + excluded.dmg, hits = hits + 1, hn = CASE WHEN hday = excluded.hday THEN hn + 1 ELSE 1 END, hday = excluded.hday`).bind(cid, wk, u.id, dmg, day),
    db.prepare('INSERT INTO cbday (cid, day, dmg) VALUES (?, ?, ?) ON CONFLICT (cid, day) DO UPDATE SET dmg = dmg + excluded.dmg').bind(cid, day, dmg),
    db.prepare('UPDATE crank SET pts = pts + ? WHERE cid = ?').bind(gain, cid),
    db.prepare('INSERT INTO cbest (cid, wk, best) VALUES (?, ?, ?) ON CONFLICT (cid, wk) DO UPDATE SET best = MAX(best, excluded.best)').bind(cid, wk, nRank)];
  if (!test) stmts.push(cweekStmt(db, c.id, 'cboss', dmg));
  if (killed) { const hp = c3Hp(mem.n, b.lvl + 1, nRank);
    stmts.push(db.prepare('UPDATE cboss SET lvl = lvl + 1, hp = ?, maxhp = ? WHERE cid = ? AND wk = ? AND lvl = ?').bind(hp, hp, cid, wk, b.lvl),
      db.prepare('INSERT OR IGNORE INTO ckill (cid, wk, lvl, rank, t) VALUES (?, ?, ?, ?, ?)').bind(cid, wk, b.lvl, rank, Date.now()));
    if (!test) stmts.push(clog(db, c.id, u.id, 'boss', { lvl: b.lvl })); }
  else stmts.push(db.prepare('UPDATE cboss SET hp = hp - ? WHERE cid = ? AND wk = ?').bind(dmg, cid, wk));
  await db.batch(stmts);
  return { dmg, crit, killed, killedLvl: killed ? b.lvl : 0, gain, up: nRank > rank ? nRank : 0, ...(await clan3State(db, u)) };
}
async function clan3Claim(db, u, body) {
  const st = await clan3State(db, u), c = await myClan(db, u), cid = c3Cid(c), wk = weekKey(), what = String(body && body.k || '');
  let packs = 0, coins = 0, key = '', card = 0;
  let xp = 0;
  if (what === 'week') { const l = st.week.last; if (!l) fail(409, 'Keine Wochen-Belohnung offen'); ({ packs, coins, xp } = l); key = `w3:${cid}:${prevWeek()}`; card = c3Roll(l.rank, false); }
  else { const rw = st.rewards.find(x => x.lvl === +what); if (!rw) fail(409, 'Keine Belohnung offen'); ({ packs, coins, xp } = rw); key = `b3:${cid}:${wk}:${rw.lvl}`;
    if (Math.random() < rw.chance) card = c3Roll(rw.rank, rw.rank >= 10); }
  await ensureWallet(db, u.id);
  /* 19.12.2026 (Test Admin): Clan-Packs (4 Karten + 1 sichere Clan-Karte nach Rang) und ab und zu Gen-2- statt Gen-1-Packs */
  const rk = what === 'week' ? (st.week.last || {}).rank || 1 : (st.rewards.find(x => x.lvl === +what) || {}).rank || 1;
  const cp = on(u, 'cpack') ? (what === 'week' ? 2 + Math.floor(rk / 3) : 1 + Math.floor(rk / 4)) : 0;
  const g2 = on(u, 'g2rew') && GEN_BY.get(2) && Math.random() < .08 ? packs : 0;
  try { await db.batch([db.prepare('INSERT INTO cbclaim (uid, k, t) VALUES (?, ?, ?)').bind(u.id, key, Date.now()), credit(db, u.id, coins),
    db.prepare('UPDATE users SET bonus = bonus + ? WHERE id = ?').bind(packs - g2, u.id), ...(g2 ? [g2Packs(db, u, g2)] : []),
    ...(cp ? [db.prepare('INSERT INTO cpk (uid, n, rk) VALUES (?, ?, ?) ON CONFLICT (uid) DO UPDATE SET n = n + excluded.n, rk = excluded.rk').bind(u.id, cp, rk)] : []),
    ...(card ? [db.prepare('INSERT INTO col (uid, card, n) VALUES (?, ?, 1) ON CONFLICT (uid, card) DO UPDATE SET n = n + 1').bind(u.id, card)] : []),
    ...(xp ? [db.prepare('INSERT INTO xpb (uid, n) VALUES (?, ?) ON CONFLICT (uid) DO UPDATE SET n = n + excluded.n').bind(u.id, xp)] : [])]); }
  catch { fail(409, 'Schon abgeholt'); }
  u.bonus += packs - g2; if (xp) XP_CACHE.delete(u.id); // neue XP sofort sichtbar
  return { packs: packs - g2, g2packs: g2, cpacks: cp, coins, xp, cards: card ? [card] : [], me: meOf(u), money: await coinsOf(db, u), ...(await clan3State(db, u)) };
}
/* Clan-Pack öffnen (Test Admin, Schlüssel cpack): 4 normale Gen-1-Karten + 1 sichere Clan-Karte (Seltenheit nach Clan-Rang) */
route('GET', '/api/clan/cpack', async ({ db, u }) => { beta(u, 'cpack'); const r = await one(db, 'SELECT n, rk FROM cpk WHERE uid = ?', u.id); return { n: r ? r.n : 0, rk: r ? r.rk : 1 }; });
route('POST', '/api/clan/cpack', async ({ db, u }) => {
  beta(u, 'cpack');
  const r = await one(db, 'SELECT n, rk FROM cpk WHERE uid = ?', u.id); if (!r || r.n < 1) fail(409, 'Du hast kein Clan-Pack');
  const ro = roll(u); ro.god = false; ro.ids[ro.ids.length - 1] = c3Roll(Math.min(10, Math.max(1, r.rk)), r.rk >= 10);
  const out = await finishPacks(db, u, 1, [ro], [db.prepare('INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM cpk WHERE uid = ? AND n >= 1)').bind(u.id), db.prepare('UPDATE cpk SET n = n - 1 WHERE uid = ?').bind(u.id)], [], { kind: 'c1', noCount: true });
  const { god, pulls } = out.packs[0]; delete out.packs;
  return { god, pulls, ...out, cpack: { n: r.n - 1, rk: r.rk } };
});
/* Nur Admin im Test: Rang-Punkte setzen, Probe-Boss neu starten, einen Tag ohne Schaden simulieren */
route('POST', '/api/clan/boss/test', async ({ db, u, body }) => {
  if (!u.admin || !c3Test()) fail(403, 'Nur im Test');
  const c = await myClan(db, u), cid = c3Cid(c), wk = weekKey();
  await c3Pts(db, cid);
  if (body.pts !== undefined) await run(db, 'UPDATE crank SET pts = ? WHERE cid = ?', Math.max(0, +body.pts || 0), cid);
  if (body.reset) await db.batch([db.prepare('DELETE FROM cboss WHERE cid = ? AND wk = ?').bind(cid, wk), db.prepare('DELETE FROM ckill WHERE cid = ? AND wk = ?').bind(cid, wk),
    db.prepare('DELETE FROM cbhit WHERE cid = ? AND wk = ?').bind(cid, wk), db.prepare('DELETE FROM cbclaim WHERE uid = ? AND k LIKE ?').bind(u.id, `b3:${cid}:${wk}:%`)]);
  if (body.nearly) { await c3Boss(db, cid, wk, 1, 1); await run(db, 'UPDATE cboss SET hp = 1 WHERE cid = ? AND wk = ?', cid, wk); }
  if (body.decay) await db.batch([db.prepare('DELETE FROM cbday WHERE cid = ? AND day = ?').bind(cid, addDay(berlinDay(), -1)),
    db.prepare('UPDATE crank SET day = ? WHERE cid = ?').bind(addDay(berlinDay(), -2), cid)]);
  return clan3State(db, u);
});

/* ============ Gens (15.12.2026, Test Admin, Schlüssel gens) ============
   Gen 1 = die bisherigen Karten. Ab Gen 2 legt der Admin im Karten-Editor neue Gens an (data/gens.json im Repository):
   Karten-Nr. = Gen × 10.000 + Nr., Seltenheit frei wählbar. Der Server liest die Datei von GitHub Pages (2 Min. zwischengespeichert).
   Jede Gen hat eigene Packs (4 Gratis-Plätze, alle 6 Std. eins – wie Gen 1) und dieselben Chancen wie Gen 1.
   Fehlt in einer Gen eine Seltenheit, kommt die nächst-niedrigere (sonst nächst-höhere). Promo/Krone: je Karte wie in Gen 1.
   Gens ohne „live“ sieht und öffnet nur der Admin. */
const GENS_URL = 'https://tradingcardgame-brainrot.github.io/Brainrot-TCG/data/gens.json';
const GEN_ID = new Map(), GEN_BY = new Map(); let GENS_T = 0;
/* 15.12.2026 (Test Admin, Schlüssel 'uniq'): Design-Karten 601–699 aus data/cards.json als Promo (x4) oder Mythisch (u2, 1:500.000 je Pack).
   Begrenzt (Häkchen im Editor → Feld lim = X): von der Karte gibt es nur X Exemplare („1 von X“), egal welche Seltenheit – gilt auch für Gen-Karten.
   Jedes Exemplar wird in „limited“ reserviert; ist keins mehr frei, kommt stattdessen eine normale Karte. Begrenzte Karten sind nicht tauschbar. */
const DES = new Map();
/* Promo-Pack (15.12.2026, für alle): 1 Karte je Pack. Erstmal nur Sturm- und Wasser-Design-Karten + Trilogie (611) aus den 600ern */
const PP_DESIGNS = ['wind', 'meer'], PP_TRIO = 611, PDES = new Set();
const limOf = id => { const e = DES.get(id) || GEN_ID.get(id); return e && e.lim > 0 ? Math.min(999, e.lim) : 0; };
const UNIQ_ODDS = u => u.admin && u.test ? 1 / 200 : 1 / 500000; // Admin im Testmodus: viel öfter, zum Ausprobieren
const claimLim = (db, u, id) => claimCopy(db, u, id);
/* ---------- 20.12.2026: 1-von-X-Karten ----------
   - Exemplare stehen in lcopy: puller = wer es gezogen hat (Name bleibt auch nach Verkauf), own = wer es gerade hat.
   - limSync gleicht own mit dem echten Bestand ab (Sammlung, Puffer, gegradet, auf dem Markt, Clan-Lager). Wer ein Exemplar
     schnellverkauft, ins Rad gibt usw., hat es nicht mehr → own = NULL → das Exemplar ist wieder ziehbar (der nächste Zieher steht dann drauf).
   - Alte Einträge (limited/oneone, vor dem 20.12.2026) zählen weiter als vergeben. */
const limCap = id => id === 401 ? 5 : id === 402 ? 2 : limOf(id); // 20.12.2026: Playboi Carti 1 von 2 (wurde zweimal gezogen, beide behalten)
const limIds = () => [401, 402, ...[...DES.keys(), ...GEN_ID.keys()].filter(id => limOf(id) > 0)];
async function limSync(db, ids) {
  ids = ids.filter(id => limCap(id) > 0); if (!ids.length) return;
  const L = ids.join(',');
  const [rows, hold] = await Promise.all([
    all(db, `SELECT card, k, puller, own, t FROM lcopy WHERE card IN (${L}) ORDER BY card, k`),
    all(db, `/*nobuf*/ SELECT x.card, x.uid, SUM(x.n) AS n FROM (
      SELECT card, uid, n FROM col WHERE card IN (${L}) AND n > 0
      UNION ALL SELECT CAST(j.key AS INTEGER), b.uid, j.value FROM colbuf b, json_each(b.v) j WHERE CAST(j.key AS INTEGER) IN (${L})
      UNION ALL SELECT card, uid, 1 FROM graded WHERE card IN (${L}) AND status != 'lost'
      UNION ALL SELECT card, seller, 1 FROM listings WHERE card IN (${L}) AND status = 'open'
      UNION ALL SELECT card, -cid, n FROM ccol WHERE card IN (${L}) AND n > 0
    ) x WHERE x.uid NOT IN ${VIP_SQL} GROUP BY x.card, x.uid HAVING SUM(x.n) > 0`)]); // 21.12.2026: Admin + Jonas zählen nicht als Besitzer
  const ups = [];
  for (const id of ids) {
    const R = rows.filter(r => r.card === id); if (!R.length) continue;
    const need = new Map(hold.filter(h => h.card === id).map(h => [h.uid, h.n])), to = new Map();
    for (const r of R) if (r.own != null && (need.get(r.own) || 0) > 0) { to.set(r.k, r.own); need.set(r.own, need.get(r.own) - 1); } // bleibt beim Besitzer
    for (const r of R) if (!to.has(r.k) && (need.get(r.puller) || 0) > 0) { to.set(r.k, r.puller); need.set(r.puller, need.get(r.puller) - 1); } // Zieher hat es (wieder)
    for (const r of R) if (!to.has(r.k)) { const h = [...need].find(([, n]) => n > 0); if (h) { to.set(r.k, h[0]); need.set(h[0], h[1] - 1); } } // weitergegeben (Markt, Tausch …)
    for (const r of R) { const o = to.has(r.k) ? to.get(r.k) : (r.own != null && Date.now() - r.t < 300000 ? r.own : null); if (o !== r.own) ups.push( // frisch gezogen (noch nicht in der Sammlung): 5 Min. geschützt
db.prepare('UPDATE lcopy SET own = ? WHERE card = ? AND k = ?').bind(o, id, r.k)); }
  }
  if (ups.length) await db.batch(ups);
}
async function claimCopy(db, u, id) { // 20.12.2026 17:55: auch der Admin verbraucht ein Exemplar (vorher wurde Playboi Carti so doppelt gezogen)
  if (VIP(u)) return true; // 21.12.2026: Admin + Jonas verbrauchen kein Exemplar – die Karte bleibt ziehbar, bis ein Dritter sie zieht
  await limSync(db, [id]);
  const now = Date.now();
  let r = await db.prepare('UPDATE lcopy SET puller = ?, own = ?, t = ? WHERE card = ? AND k = (SELECT MIN(k) FROM lcopy WHERE card = ? AND own IS NULL)').bind(u.id, u.id, now, id, id).run();
  if (r.meta && r.meta.changes) return true;
  r = await db.prepare(`INSERT INTO lcopy (card, k, puller, own, t) SELECT ?, COALESCE(MAX(k), 0) + 1, ?, ?, ? FROM lcopy WHERE card = ?
    HAVING COUNT(*) + (SELECT COUNT(*) FROM limited WHERE card = ?) + (SELECT COUNT(*) FROM oneone WHERE card = ?) < ?`).bind(id, u.id, u.id, now, id, id, id, limCap(id)).run();
  return !!(r.meta && r.meta.changes);
}
const unclaimCopy = (db, u, id) => db.prepare('UPDATE lcopy SET own = NULL WHERE card = ? AND k = (SELECT MAX(k) FROM lcopy WHERE card = ? AND own = ? AND puller = ?)').bind(id, id, u.id, u.id).run();
if (globalThis.TEST_HOOKS) globalThis.TEST_HOOKS.lim = { claimCopy: (...a) => claimCopy(...a), limSync: (...a) => limSync(...a), limNames: (...a) => limNames(...a), reset: () => { limAt = 0; } };
let limAt = 0;
async function limNames(db, u) { // Namen der Zieher für die Karten (Liste je Karte; o = gehört mir)
  if (Date.now() - limAt > 60000) { limAt = Date.now(); // 20.12.2026: höchstens alle 4 Std. für alle Isolates zusammen abgleichen (liest jedes Mal ~9.800 Zeilen; beim Ziehen gleicht claimCopy die eine Karte ohnehin sofort ab)
    const t = Date.now(), ok = await db.prepare("INSERT INTO meta (k, v) VALUES ('limsync', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v WHERE CAST(v AS INTEGER) < ?").bind(String(t), t - 14400000).run();
    if (ok.meta && ok.meta.changes) await limSync(db, limIds()); }
  const rows = await all(db, 'SELECT l.card, l.k, l.own, p.name FROM lcopy l JOIN users p ON p.id = l.puller WHERE l.own IS NOT NULL ORDER BY l.card, l.k');
  const m = {}; for (const r of rows) (m[r.card] = m[r.card] || []).push({ k: r.k, n: r.name, o: r.own === u.id ? 1 : 0 });
  return m;
}
/* Promo- und mythische Design-Karten in fertige Würfe einsetzen (o = ursprüngliche Karte, falls das Limit erreicht ist) */
function rollUniq(u, rolls, uq, pro) {
  for (const r of rolls) {
    const L = r.ids.length - 1, was = r.ids[L];
    if (pro.length && RAR_OF(r.ids[L]) === 'x4' && Math.random() < pro.length / (pro.length + 10)) { r.o ||= {}; r.o[L] = was; r.ids[L] = pro[Math.floor(Math.random() * pro.length)]; }
    if (was === 401 || was === 402) continue; // schon ein 1-von-1-Treffer in diesem Pack
    for (const id of uq) if (Math.random() < UNIQ_ODDS(u)) { r.o ||= {}; r.o[L] = was; r.ids[L] = id; break; }
  }
}
/* Begrenzte Karten: Exemplar reservieren, sonst Ersatz (ursprüngliche Karte bzw. alt(id)) */
async function limitRolls(db, u, rolls, claimed, alt) {
  for (const r of rolls) for (let i = 0; i < r.ids.length; i++) {
    const id = r.ids[i]; if (!limOf(id)) continue;
    if (await claimLim(db, u, id)) { claimed.push(id); continue; }
    r.ids[i] = (r.o && r.o[i] !== undefined && !limOf(r.o[i])) ? r.o[i] : alt(id);
  }
}
const genDone = c => !!(c && String(c.name || '').trim() && c.img && ['art', 'cut', 'bg', 'cutL', 'cutR'].some(k => c.img[k]));
const GEN_ORDER = ['p1', 'p2', 'p3', 'p4', 's1', 'x1', 's2', 's3', 'x2', 's4', 's5', 'x3'];
/* 27.12.2026: Kaltstart-Bremse gelöst. Vorher lud und zerlegte jede neue Server-Instanz beide Kartendateien (280 KB) mitten in der ersten Anfrage, danach alle 2 Minuten wieder.
   Jetzt liegt eine kleine Kurzfassung in meta 'gensc' (1 Zeile). Ob sich auf GitHub etwas geändert hat, prüft die Instanz nebenbei per ETag – unverändert heißt: nichts laden, nichts zerlegen */
let GEN_E = ['', ''], GEN_RUN = null;
function gensSet(c) { // Kurzfassung { g: [[id, name, sub, live, all, [[id, rar, lim]]]], d: [[id, rar, lim]], p: [id] }
  if (c.g) { GEN_ID.clear(); GEN_BY.clear(); for (const [gid, name, sub, live, all0, L] of c.g) { const by = {}; for (const [id, rar, lim] of L) { GEN_ID.set(id, { gen: gid, rar, lim }); (by[rar] ||= []).push(id); } GEN_BY.set(gid, { id: gid, name, sub, live: !!live, by, count: L.length, all: all0 }); } }
  if (c.d) { DES.clear(); for (const [id, rar, lim] of c.d) DES.set(id, { rar, lim }); PDES.clear(); for (const k of c.p) PDES.add(k); }
}
const gensShort = d => (d.gens || []).filter(g => +g.id >= 2 && +g.id <= 99).map(g => [+g.id, String(g.name || `Gen ${+g.id}`), String(g.sub || ''), g.live ? 1 : 0, (g.cards || []).length, (g.cards || []).filter(c => +c.id === +g.id * 10000 + +c.no && RANK[c.rarity] && genDone(c)).map(c => [+c.id, c.rarity, Math.max(0, parseInt(c.lim, 10) || 0)])]); // 16.12.2026: nur fertige Karten (im Editor grün: Name + Bild)
function desShort(d) {
  const m = [], p = []; for (const c of d.cards || []) { const id = +c.id; if (!(id >= 601 && id <= 699)) continue; const inPP = PP_DESIGNS.includes(c.design) || id === PP_TRIO; // im Promo-Pack (für alle, mit First Edition)
    if (inPP) p.push(id); if (inPP || c.rarity === 'x4' || c.rarity === 'u2') m.push([id, c.rarity === 'u2' ? 'u2' : 'x4', Math.max(0, parseInt(c.lim, 10) || 0)]); } return [m, p];
}
async function gensFetch(db, env) {
  const U = (env && env.GENS_URL) || GENS_URL, get = async (u, k) => { try { const q = await fetch(u, { cf: { cacheTtl: 60 }, ...(GEN_E[k] ? { headers: { 'If-None-Match': GEN_E[k] } } : {}) }); if (!q.ok) return null; const e = q.headers.get('etag') || ''; if (e && e === GEN_E[k]) { q.body && q.body.cancel && await q.body.cancel(); return null; } const d = await q.json(); GEN_E[k] = e; return d; } catch { return null; } }; // GitHub nicht erreichbar: alte Liste behalten
  const [a, b] = await Promise.all([get(U, 0), get(U.replace(/gens\.json(\?.*)?$/, 'cards.json'), 1)]); if (!a && !b) return; const n = {}; if (a && a.gens) n.g = gensShort(a); if (b && b.cards) [n.d, n.p] = desShort(b); gensSet(n);
  const v = JSON.stringify({ e: GEN_E, g: [...GEN_BY.values()].map(g => [g.id, g.name, g.sub, g.live ? 1 : 0, g.all, Object.values(g.by).flat().map(id => { const x = GEN_ID.get(id); return [id, x.rar, x.lim]; })]), d: [...DES].map(([id, x]) => [id, x.rar, x.lim]), p: [...PDES] });
  if (GEN_E[0] && GEN_E[1]) await run(db, "INSERT INTO meta (k, v) VALUES ('gensc', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v WHERE v != excluded.v", v).catch(() => {});
}
let GEN_P = null; // laufender erster Ladevorgang: gleichzeitige Anfragen warten mit
const loadGens = (env, db, ctx) => (Date.now() - GENS_T < 120000 ? (GEN_BY.size ? null : GEN_P) : (GEN_P = loadGens0(env, db, ctx)));
async function loadGens0(env, db, ctx) {
  const first = !GENS_T; GENS_T = Date.now();
  if (first) try { const m = await one(db, "SELECT v FROM meta WHERE k = 'gensc'"), c = m && JSON.parse(m.v); if (c && c.g && c.d) { gensSet(c); GEN_E = c.e; } } catch { /* noch nicht da */ }
  const p = (GEN_RUN ||= gensFetch(db, env).finally(() => { GEN_RUN = null; })); if (!GEN_BY.size || !ctx || !ctx.waitUntil) await p; else ctx.waitUntil(p);
}
const genSee = (u, g) => !!g && (g.count > 0 || (!!u.admin && g.all > 0)) && (g.live || !!u.admin); // Admin sieht die Gen schon mit leeren Vorlagen
function genCard(g, rar) {
  if (g.by[rar]) { const l = g.by[rar]; return l[Math.floor(Math.random() * l.length)]; }
  const i = GEN_ORDER.indexOf(rar), order = [...GEN_ORDER.slice(0, Math.max(0, i)).reverse(), ...GEN_ORDER.slice(i + 1)];
  for (const r of order) if (g.by[r]) return genCard(g, r);
  const any = Object.entries(g.by).filter(([r]) => r !== 'u2').flatMap(([, l]) => l); return any[Math.floor(Math.random() * any.length)]; // einzigartige nie als Ersatz
}
/* 16.12.2026 (nur Admin, solange Gen 2 nicht live ist): Gen 2 ohne Gratis-Timer – normale Packs 5.000, Gold-Packs 5 Mio.
   Normal: 5 Plätze aus N, kein garantierter Platz, nur bis ★★ bzw. ✦ (★★ ≈ 0,5 % je Pack, so oft wie ★★★★★ in Gen 1).
   Gold: alle Seltenheiten inkl. Sonder-Designs, Promo, Kronen und 1 von 1. Gibt es von einer Seltenheit noch keine fertige Karte, zählt sie nicht mit. */
const GEN_ECO = {
  2: { buy: 5000, gold: 1000000, crowns: 1, // 19.12.2026 Gold-Pack 5 Mio → 1 Mio
 // 17.12.2026 für alle: Gen-2-Packs erst ab 1 Gen-1-Krone (12:03: 10 → 3, 12:16: 3 → 1) (jemals gehabt, auch getauscht/gekauft)
    /* 17.12.2026 12:11: nur der 5. Platz kann etwas Gutes bringen. Normal: ★/✦ zusammen ca. 1 von 12 Packs, ★★ ca. 1 von 1.000.
       Gold (5 Mio): Platz 1–4 nur ◆-Karten, Platz 5 geizig verteilt; Krone ca. 1 von 1.500, 1 von 1 ca. 1 von 25.000 */
    N: [['p1', 66], ['p2', 24], ['p3', 10]],
    N5: [['p1', 40], ['p2', 32], ['p3', 19.9], ['s1', 5], ['x1', 3], ['s2', .1]],
    G: [['p1', 30], ['p2', 40], ['p3', 30]],
    G5: [['s1', 34], ['x1', 26], ['s2', 17], ['s3', 10], ['x2', 6.5], ['s4', 3.5], ['s5', 1.2], ['x3', 1], ['d1', .6], ['x4', .2]],
    crown: 1 / 1500, one: 1 / 25000 }
};
const GOLD_BASE = new Set(['p1', 'p2', 'p3', 'p4', 's1', 's2', 's3', 's4', 's5', 'x1', 'x2', 'x3']); // Gen ohne GEN_ECO-Liste: für die Gold-Freischaltung zu sammeln
const goldNeed = E => new Set([...(E.N || []), ...(E.N5 || [])].map(([r]) => r)); // 17.12.2026: Gen 2 – alle Karten, die im normalen Pack möglich sind
const ecoPick = (g, dist) => { const l = dist.filter(([r]) => g.by[r] && g.by[r].length); const r = l.length ? weighted(l) : null; return r ? g.by[r][Math.floor(Math.random() * g.by[r].length)] : genCard(g, 'p1'); };
function ecoRoll(g, E, gold) {
  const ids = [...Array(5)].map((_, i) => ecoPick(g, gold ? (i === 4 ? E.G5 : E.G) : (i === 4 ? E.N5 : E.N)));
  if (gold) {
    const kr = [...(g.by.k1 || []), ...(g.by.k2 || [])], one = [...(g.by.u1 || []), ...(g.by.u2 || [])];
    if (kr.length && Math.random() < E.crown) ids[4] = kr[Math.floor(Math.random() * kr.length)];
    if (one.length && Math.random() < E.one) ids[4] = one[Math.floor(Math.random() * one.length)];
  }
  return { god: false, ids };
}
const CROWN_N = new Map(); // 24.12.2026: 5 Min. merken; neue Krone gezogen → Merker weg
const crownsHad = async (db, u, fresh) => { const m = CROWN_N.get(u.id); if (!fresh && m && Date.now() - m.t < 300000) return m.n; const r = await one(db, 'SELECT COUNT(*) AS c FROM firstpull WHERE uid = ? AND card BETWEEN 301 AND 320', u.id); if (CROWN_N.size > 1000) CROWN_N.clear(); CROWN_N.set(u.id, { t: Date.now(), n: r ? r.c : 0 }); return r ? r.c : 0; };
/* 27.12.2026 (Schlüssel 'bal'): Gen 2 öffnet sich auch mit dem ganzen Gen-1-Album plus allen Promos (10 Roségold, 5 Weihnachten). Gezählt wird nur, solange noch keine Krone da ist; 5 Min. merken */
const ALB_N = new Map(), ALB_NEED = SET_TOTAL + 15;
async function albHad(db, u, fresh) {
  const m = ALB_N.get(u.id); if (m && (m.n >= ALB_NEED || (!fresh && Date.now() - m.t < 300000))) return m.n;
  const b = BASE_SQL('card'), r = await one(db, `SELECT COUNT(DISTINCT ${b}) AS c FROM firstpull WHERE uid = ? AND ((card <= ${TOTAL} AND card NOT IN (${[...EXCLUDED].join(',') || 0})) OR card BETWEEN ${RANGE.x4[0]} AND ${RANGE.x5[1]})`, u.id), n = r ? r.c : 0;
  if (ALB_N.size > 1000) ALB_N.clear(); ALB_N.set(u.id, { t: Date.now(), n }); return n;
}
const genOpen = async (db, u, E, fresh) => !E.crowns || !!u.admin || (await crownsHad(db, u)) >= E.crowns || (fresh && (await crownsHad(db, u, true)) >= E.crowns) || (on(u, 'bal') && (await albHad(db, u, fresh)) >= ALB_NEED);
/* 23.12.2026: Kartenzahl je Gen 5 Min. merken – las bei jedem Start bis zu 290 Zeilen je Spieler (größter Leser). Neue Gen-Karte gezogen → Merker weg; beim Kauf wird frisch gezählt */
const GSET = new Map();
const gsetDel = uid => { for (const k of GSET.keys()) if (k.startsWith(uid + ':')) GSET.delete(k); };
async function genGold(db, u, g, fresh) {
  const E = GEN_ECO[g.id], need0 = E ? goldNeed(E) : GOLD_BASE;
  const base = Object.entries(g.by).filter(([r]) => need0.has(r)).flatMap(([, l]) => l), need = base.length;
  if (!need) return { have: 0, need: 0, unlocked: !!u.admin };
  const ck = u.id + ':' + g.id; if (GOLD_UNL.has(ck)) return { have: need, need, unlocked: true };
  const m = GSET.get(ck); if (!fresh && m && Date.now() - m.t < 300000) return { have: m.n, need, unlocked: !!u.admin || m.n >= need };
  const r = await one(db, `SELECT COUNT(*) AS c FROM firstpull WHERE uid = ? AND card BETWEEN ${g.id * 10000} AND ${g.id * 10000 + 9999} AND card IN (${base.join(',')})`, u.id);
  const have = r ? r.c : 0; if (GSET.size > 1000) GSET.clear(); GSET.set(ck, { t: Date.now(), n: have }); if (have >= need) GOLD_UNL.add(ck); return { have, need, unlocked: !!u.admin || have >= need };
}
function genRoll(g) {
  const god = Math.random() < GOD_CHANCE;
  const rars = god ? [...Array(5)].map(() => pick(RATES.g15)).concat([...Array(4)].map(() => pick(RATES.g69)), [pick(RATES.g10)])
    : [pick(RATES.s13), pick(RATES.s13), pick(RATES.s13), pick(RATES.s4), pick(RATES.s5)];
  const ids = rars.map(r => genCard(g, r));
  const pro = g.by.x4 || [], kr = [...(g.by.k1 || []), ...(g.by.k2 || [])];
  if (pro.length && Math.random() < pro.length / 20000) ids[ids.length - 1] = pro[Math.floor(Math.random() * pro.length)];
  if (kr.length && Math.random() < kr.length / 200000) ids[ids.length - 1] = kr[Math.floor(Math.random() * kr.length)];
  return { god, ids };
}
async function genPacks(db, u, gid) {
  const now = Date.now();
  let p = await one(db, 'SELECT * FROM gpacks WHERE uid = ? AND gen = ?', u.id, gid);
  if (!p) { await run(db, 'INSERT OR IGNORE INTO gpacks (uid, gen, n, t, bonus) VALUES (?, ?, ?, ?, 0)', u.id, gid, MAXP, now); p = { uid: u.id, gen: gid, n: MAXP, t: now, bonus: 0, opened: 0 }; }
  const q = { packs_n: p.n, packs_t: p.t }; tick(q, now);
  return { n: q.packs_n, t: q.packs_t, bonus: p.bonus, opened: p.opened };
}
async function gensState(db, u) {
  const out = [];
  for (const g of GEN_BY.values()) if (genSee(u, g)) { const E = GEN_ECO[g.id];
    out.push({ id: g.id, name: g.name, sub: g.sub, live: g.live, count: g.count, ...(await genPacks(db, u, g.id)), ...(E ? { eco: { odds: G_ODDS(g, E), buy: E.buy, gold: E.gold, goldS: toSilver(u, E.gold), buyS: toSilver(u, E.buy), gfree: on(u, 'g2rew') ? (((await one(db, 'SELECT n FROM gfreeg WHERE uid = ? AND gen = ?', u.id, g.id)) || {}).n || 0) : 0, ...(await genGold(db, u, g)), ...(E.crowns ? { crowns: await crownsHad(db, u), crownsNeed: E.crowns, open: await genOpen(db, u, E), ...(on(u, 'bal') && !u.admin && (await crownsHad(db, u)) < E.crowns ? { alb: await albHad(db, u), albNeed: ALB_NEED } : {}) } : { open: true }) } } : {}) }); }
  return { gens: out.sort((a, b) => a.id - b.id), period: PERIOD, max: MAXP };
}
route('GET', '/api/gens', async ({ db, u }) => { beta(u, 'gens'); return gensState(db, u); });
route('POST', '/api/gen/open', async ({ db, u, body }) => {
  beta(u, 'gens');
  const gid = +(body && body.gen), g = GEN_BY.get(gid); if (!genSee(u, g)) fail(404, 'Diese Gen gibt es nicht');
  if (!g.count) fail(409, 'Diese Gen hat noch keine fertigen Karten – erst im Editor eine Karte fertig machen (grün) und ins Spiel übertragen');
  if (GEN_ECO[gid] && +(body && body.n) === 100) beta(u, 'p100');
  if (GEN_ECO[gid]) return genBuy(db, u, g, GEN_ECO[gid], !!(body && body.gold), !(body && body.free) && (await want1k(db, u, body)) ? 1000 : +(body && body.n) === 100 ? 100 : +(body && body.n) === 10 ? 10 : 1, !!(body && body.free));
  const st = await genPacks(db, u, gid), test = u.admin && u.test, want = +(body && body.n) === 10 ? 10 : 1;
  let n = want, a = 0;
  if (!test) {
    n = Math.min(want, st.n + st.bonus); if (n < 1) fail(409, 'Gerade kein Pack dieser Gen verfügbar'); if (want === 10 && n < 2) fail(409, 'Dafür brauchst du mindestens 2 Packs');
    a = Math.min(st.n, n); if (a > 0 && st.n >= MAXP) st.t = Date.now(); st.n -= a; st.bonus -= n - a;
  }
  const rolls = [...Array(n)].map(() => genRoll(g)), claimed = [];
  if (on(u, 'uniq') && g.by.u2) rollUniq(u, rolls, g.by.u2, []);
  await limitRolls(db, u, rolls, claimed, id => { const rar = RAR_OF(id), l = Object.entries(g.by).flatMap(([k, v]) => k === rar ? v : []).filter(x => !limOf(x)); return l.length ? l[Math.floor(Math.random() * l.length)] : (() => { const f = Object.entries(g.by).filter(([k]) => k !== 'u2').flatMap(([, v]) => v).filter(x => !limOf(x)); return f.length ? f[Math.floor(Math.random() * f.length)] : id; })(); }); // begrenzte Gen-Karten gelten für alle
  const upd = db.prepare('UPDATE gpacks SET n = ?, t = ?, bonus = ?, opened = opened + ? WHERE uid = ? AND gen = ?').bind(st.n, st.t, st.bonus, n, u.id, gid);
  const r = await finishPacks(db, u, n, rolls, [upd], claimed, { kind: 'n' + gid });
  const gs = await gensState(db, u);
  if (want === 1) { const { god, pulls } = r.packs[0]; delete r.packs; return { god, pulls, ...r, gens: gs }; }
  return { ...r, gens: gs };
});
/* Gen mit Kauf-Packs (GEN_ECO): normal oder Gold, 1 oder 10 Stück */
async function genBuy(db, u, g, E, gold, n, free = false) {
  if (!(await genOpen(db, u, E)) && !(await genOpen(db, u, E, true))) fail(403, `${g.name} schaltest du frei, wenn du ${E.crowns === 1 ? 'eine Kronen-Karte' : `${E.crowns} verschiedene Kronen-Karten`} aus Gen 1 gezogen hast${on(u, 'bal') ? ' oder das ganze Album mit allen Promos voll ist' : ''}`);
  if (gold && !free && !(await genGold(db, u, g, true)).unlocked) fail(403, `Das ${g.name}-Gold-Pack schaltest du frei, wenn du alle Karten aus dem normalen ${g.name}-Pack gesammelt hast`);
  /* 19.12.2026 (Test Admin, g2rew): geschenkte Gen-Packs (Automat, Poker, Clan) bzw. Gratis-Gold-Packs ohne Coins öffnen */
  let use = null;
  if (free) { beta(u, 'g2rew');
    if (gold) { const r = await one(db, 'SELECT n FROM gfreeg WHERE uid = ? AND gen = ?', u.id, g.id); if (!r || r.n < 1) fail(409, 'Kein Gratis-Gold-Pack übrig'); n = r.n >= n ? n : 1; use = db.prepare('INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM gfreeg WHERE uid = ? AND gen = ? AND n >= ?)').bind(u.id, g.id, n); }
    else { const st = await genPacks(db, u, g.id); n = Math.min(n, st.bonus); if (n < 1) fail(409, 'Keine geschenkten Packs übrig'); use = db.prepare('INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM gpacks WHERE uid = ? AND gen = ? AND bonus >= ?)').bind(u.id, g.id, n); } }
  const unit = gold ? E.gold : E.buy, sv = free ? 0 : toSilver(u, unit) * n; // ab 1 Mio: Silber
  const cost = free || sv ? 0 : unit * n, what = `${n > 1 ? `${n} ${gold ? 'Gold-' : ''}Packs kosten` : `Ein ${gold ? 'Gold-' : ''}Pack kostet`} ${sv ? `${sv} Silber` : `${cost.toLocaleString('de-DE')} Freakcoins`}`;
  if (!FREE(u) && cost) await needCoins(db, u, cost, what);
  const svSt = await silverStmt(db, u, sv, what);
  const rolls = [...Array(n)].map(() => ecoRoll(g, E, gold)), claimed = [];
  await abil(db, u); xpLuck(rolls, abv(u, gold ? 'gluck' : 'luck'), () => { const r = ecoRoll(g, E, gold); return r.ids[r.ids.length - 1]; }); // XP: Glück
  await limitRolls(db, u, rolls, claimed, id => { const l = (g.by[RAR_OF(id)] || []).filter(x => !limOf(x)); return l.length ? l[Math.floor(Math.random() * l.length)] : ecoPick(g, E.N); });
  await genPacks(db, u, g.id);
  const extra = [...(use ? [use, gold ? db.prepare('UPDATE gfreeg SET n = n - ? WHERE uid = ? AND gen = ?').bind(n, u.id, g.id) : db.prepare('UPDATE gpacks SET bonus = bonus - ? WHERE uid = ? AND gen = ?').bind(n, u.id, g.id)] : []),
    db.prepare('UPDATE gpacks SET opened = opened + ? WHERE uid = ? AND gen = ?').bind(n, u.id, g.id), ...(FREE(u) || !cost ? [] : [debit(db, u.id, cost)]), ...(svSt ? [svSt] : []), ...(gold ? [gBump(db, u.id, 'gpack', n)] : [])];
  let r; try { r = await finishPacks(db, u, n, rolls, extra, claimed, { kind: (gold ? 'g' : 'n') + g.id, best10: n === 100, keep: n === 1000 }); } catch (e) { if (lowCoins(e) || /CHECK/.test(String(e && e.message))) fail(409, what); throw e; }
  const gs = await gensState(db, u), coins = await coinsOf(db, u);
  if (n === 1) { const { god, pulls } = r.packs[0]; delete r.packs; return { god, pulls, ...r, gens: gs, coins, paid: FREE(u) ? 0 : cost, ...(sv ? { silver: sv } : {}) }; }
  return { ...r, gens: gs, coins, paid: FREE(u) ? 0 : cost, ...(sv ? { silver: sv } : {}) };
}
/* Admin: Bonus-Packs einer Gen schenken (zum Testen) */
route('POST', '/api/gen/bonus', async ({ db, u, body }) => {
  if (!u.admin) fail(403, 'Nur Admin'); const gid = +body.gen; if (!GEN_BY.get(gid)) fail(404, 'Diese Gen gibt es nicht');
  await genPacks(db, u, gid); await run(db, 'UPDATE gpacks SET bonus = bonus + ? WHERE uid = ? AND gen = ?', Math.min(500, Math.max(1, +body.n || 10)), u.id, gid);
  return gensState(db, u);
});

/* Clan-Ranglisten */
const CLB = {
  rating: `${CLAN_RATING}`,
  cards: `(SELECT COALESCE(SUM(n), 0) FROM ccol WHERE cid = cl.id)`,
  coins: `(SELECT COALESCE(SUM(COALESCE(w.c, ${COIN_START})), 0) FROM cmembers m JOIN users us ON us.id = m.uid LEFT JOIN wallet w ON w.uid = m.uid WHERE m.cid = cl.id AND us.admin = 0)`
};
route('GET', '/api/clans/leaderboard/:cat', async ({ db, u, p }) => {
  beta(u, 'clans');
  const cat = CLB[p.cat] ? p.cat : 'rating';
  const rows = await all(db, `SELECT cl.id, cl.name, cl.open, ${CLB[cat]} AS v, (SELECT COUNT(*) FROM cmembers m WHERE m.cid = cl.id) AS members FROM clans cl ORDER BY v DESC, cl.id ASC LIMIT 50`);
  const mine = await one(db, 'SELECT cid FROM cmembers WHERE uid = ?', u.id);
  let rank = 0, prev = null;
  return { cat, rows: rows.map((r, i) => { if (r.v !== prev) { rank = i + 1; prev = r.v; } return { rank, id: r.id, name: r.name, v: r.v, members: r.members, open: !!r.open, mine: !!mine && mine.cid === r.id }; }), weights: cat === 'rating' ? RARE_W : undefined };
});
/* Rote Punkte für 1.20 */
route('GET', '/api/beta/summary', async ({ db, u, url }) => { // ?s=1: Nachrichten, Anfragen und Tausche gleich mit (spart eine zweite Abfrage-Runde)
  beta(u, 'coins');
  await ensureWallet(db, u.id);
  const t = await tasksOf(db, u);
  const claimable = [...t.daily, ...t.miles].filter(x => x.have >= x.goal && !x.claimed).length + (t.clan ? t.clan.list.filter(x => x.done && !x.claimed && !x.late).length : 0);
  let market = 0, clan = 0;
  if (on(u, 'market')) {
    await settleMarket(db); // beendete Auktionen abrechnen, auch wenn gerade niemand im Markt ist (höchstens alle 15 s)
    const a = await one(db, `SELECT (SELECT COUNT(*) FROM listings WHERE seller = ? AND seen_s = 0) + (SELECT COUNT(*) FROM offers WHERE buyer = ? AND seen_b = 0)
      + (SELECT COUNT(*) FROM offers o JOIN listings l ON l.id = o.lid WHERE l.seller = ? AND o.status = 'open' AND o.seen_s = 0) AS n`, u.id, u.id, u.id);
    market = a.n;
  }
  if (on(u, 'clans')) {
    const c = await clanOfUser(db, u.id);
    if (c) { clan = clanPacks(c).avail > 0 ? 1 : 0; if (c.role === 'leader') clan += (await one(db, `SELECT COUNT(*) AS n FROM creq WHERE cid = ? AND kind = 'request'`, c.id)).n; }
    else clan = (await one(db, `SELECT COUNT(*) AS n FROM creq WHERE uid = ? AND kind = 'invite'`, u.id)).n;
  }
  return { tasks: claimable, market, clan, coins: await coinsOf(db, u), ...(url.searchParams.has('s') ? { soc: await socSum(db, u) } : {}) };
});

/* ---------- Ab hier: Version 1.22 (erst nur Admin) – Grading ---------- */
const GRADE_MS = 3 * 60 * 1000; // 3 Minuten beim Grading
/* Preis je Seltenheit (Freakcoins): ◆ 10.000 … Gold 100.000 */
const GRADE_PRICE = { p1: 10000, p2: 12500, p3: 15000, p4: 20000, s1: 25000, x1: 30000, s2: 35000, s3: 50000, x2: 60000, s4: 75000, s5: 100000, x3: 150000, x4: 250000, x5: 200000, d1: 400000, k1: 1000000, k2: 1000000, u1: 5000000, u2: 5000000, c1: 50000, c2: 150000, c3: 300000, c4: 2000000 };
const GRADE_PRICE2 = { ...GRADE_PRICE, p1: 5000, p2: 6500, p3: 8500, p4: 13000, s1: 20000, x1: 25000 }, gPrice = u => (u && on(u, 'bal') ? GRADE_PRICE2 : GRADE_PRICE); // 27.12.2026 (Schlüssel 'bal'): kleine Karten günstiger
/* Wahrscheinlichkeit je Note in Promille (Summe 1000). 11 = „All White Label“ (perfekte 10, sehr selten) */
const GRADE_ODDS = [[11, 1], [10, 20], [9, 60], [8, 160], [7, 220], [6, 220], [5, 170], [4, 80], [3, 40], [2, 20], [1, 9]];
/* Promo- und Kronen-Karten: meist 8–10, selten All White Label (Promille) */
const GRADE_ODDS_TOP = [[11, 20], [10, 230], [9, 350], [8, 400]];
const rollGrade0 = (card = 0) => { const T = RAR_OF(card) === 'x4' || RAR_OF(card) === 'x5' || isCrown(card) ? GRADE_ODDS_TOP : GRADE_ODDS; let r = Math.random() * 1000; for (const [g, w] of T) if ((r -= w) < 0) return g; return 8; };
const rollGrade = (card = 0, u = null) => { let g = rollGrade0(card); if (u && Math.random() < abv(u, 'grade') / 100) g = Math.max(g, rollGrade0(card)); { const x = u && u._gx; if (x) { for (let i = 1; i < x.luck; i++) g = Math.max(g, rollGrade0(card)); g = Math.max(g, x.gmin); } } g = Math.max(g, abv(u, 'gmin')); return u && on(u, 'lim2') && limCap(isFE(card) ? feBase(card) : card) > 0 ? Math.max(9, g) : g; }; // 20.12.2026: 1-von-X-Karten immer mindestens 9
function gInfo(r, now = Date.now()) {
  const done = r.status !== 'grading' || r.ready <= now;
  return { id: r.id, card: r.card, year: r.year, status: r.status === 'grading' && done ? 'done' : r.status, ready: r.ready,
    grade: done ? r.grade : null, seed: done ? r.seed : null, seen: !!r.seen };
}
async function gradedOf(db, u) {
  const now = Date.now();
  await run(db, `UPDATE graded SET status = 'done' WHERE uid = ? AND status = 'grading' AND ready <= ?`, u.id, now);
  return (await all(db, `SELECT * FROM graded WHERE uid = ? AND status != 'lost' ORDER BY id DESC LIMIT 1000`, u.id)).map(r => gInfo(r, now));
}
route('GET', '/api/grading', async ({ db, u }) => {
  beta(u, 'grading');
  const silver = Object.fromEntries(Object.entries(GRADE_PRICE).map(([k, v]) => [k, toSilver(u, v)]).filter(([, v]) => v)); // 20.12.2026: ab 1 Mio in Silber
  return { prices: gPrice(u), silver, odds: GRADE_ODDS, minutes: GRADE_MS / 60000, list: await gradedOf(db, u), coins: await coinsOf(db, u), now: Date.now() };
});
route('POST', '/api/grading', async ({ db, u, body }) => {
  beta(u, 'grading'); await abil(db, u); // XP: Grading-Glück
  const cg = await casOf(db, u), gx = cg ? buffs(cg.bf, 'grade') : null; if (cg) u._gx = { luck: gx.luck * cg.f.gr, gmin: Math.max(gx.gmin, cg.f.gm) };
  const card = body.card; if (!cardOk(card)) fail(400, 'Ungültige Karte');
  const price = gPrice(u)[RAR_OF(isFE(card) ? feBase(card) : card)] || 10000, now = Date.now(); // First Edition: Preis der Grundkarte, Noten wie Kronen (8–10, selten ALL WHITE)
  const fp = await one(db, 'SELECT t FROM firstpull WHERE uid = ? AND card = ?', u.id, card);
  const year = berlinYear(fp ? fp.t : u.created);
  const have = await one(db, 'SELECT n FROM col WHERE uid = ? AND card = ?', u.id, card);
  if (!have || have.n < 1) fail(409, 'Diese Karte hast du nicht');
  const sv = toSilver(u, price);
  await payS(db, u, sv ? 0 : price, sv, [...takeCard(db, u.id, card),
    db.prepare('INSERT INTO graded (uid, card, grade, seed, year, t, ready, price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(u.id, card, rollGrade(card, u), Math.floor(Math.random() * 2147483647), year, now, now + GRADE_MS, FREE(u) ? 0 : price), ...(gx && gx.use.length ? [casUse(db, u, one1(gx.use))] : [])],
    sv ? `Grading für diese Karte kostet ${sv} Silber` : `Grading für diese Karte kostet ${price.toLocaleString('de-DE')} Freakcoins`);
  await xRun(db, u, 'grade', 1);
  const nr = u._cd ? await one(db, 'SELECT * FROM graded WHERE uid = ? ORDER BY id DESC LIMIT 1', u.id) : null; // 21.12.2026: neue Apps – nur die neue Hülle statt der ganzen Liste
  return { ok: true, price, ...(sv ? { silver: sv } : {}), ...(nr ? { add: [gInfo(nr, Date.now())] } : { list: await gradedOf(db, u) }), coins: await coinsOf(db, u), ...(await colRet(db, u, [[card, -1]])), now: Date.now() };
});
route('POST', '/api/grading/seen', async ({ db, u, body }) => {
  beta(u, 'grading');
  if (Array.isArray(body.ids)) { const ids = body.ids.filter(Number.isInteger).slice(0, 1000); if (ids.length) await run(db, `UPDATE graded SET seen = 1 WHERE uid = ? AND ready <= ? AND id IN (${ids.join(',')})`, u.id, Date.now()); return { ok: true }; }
  await run(db, `UPDATE graded SET seen = 1 WHERE uid = ? AND id = ? AND ready <= ?`, u.id, body.id, Date.now());
  return { ok: true };
});
/* Massen-Grading (seit 10.12.2026 für alle): alle Doppelten, alle Karten oder alle einer Seltenheit – 10 % Rabatt auf die Summe */
const MASS_OFF = 0.9, MASS_MAX = 500;
async function massPlan(db, u, body) {
  const mode = body.mode, rar = body.rar, dupes = !!body.dupes;
  if (!['dupes', 'all', 'rar'].includes(mode)) fail(400, 'Ungültige Auswahl');
  if (mode === 'rar' && !GRADE_PRICE[rar]) fail(400, 'Ungültige Seltenheit');
  const rows = Object.entries(await colOf(db, u.id)).filter(([, n]) => n > 0).map(([c, n]) => ({ card: +c, n })); // Vorschau überträgt den Puffer nicht mehr
  const items = [];
  for (const { card, n } of rows) {
    if (!cardOk(card) || isFE(card)) continue; // First Edition nur einzeln graden
    const r = RAR_OF(card);
    if (mode === 'rar' && r !== rar) continue;
    const k = mode === 'dupes' || (mode === 'rar' && dupes) ? n - 1 : n;
    if (k > 0) items.push({ card, k, unit: Math.round((gPrice(u)[r] || 10000) * MASS_OFF) });
  }
  const n = items.reduce((a, x) => a + x.k, 0), price = items.reduce((a, x) => a + x.k * x.unit, 0);
  const full = items.reduce((a, x) => a + x.k * (gPrice(u)[RAR_OF(x.card)] || 10000), 0);
  return { items, n, price, full, gone: items.filter(x => rows.find(r => r.card === x.card).n === x.k).length };
}
route('POST', '/api/grading/mass', async ({ db, u, body }) => {
  beta(u, 'mgrade'); beta(u, 'grading'); { const cg = await casOf(db, u); if (cg) u._gx = { luck: cg.f.gr, gmin: cg.f.gm }; } await abil(db, u); // XP: Grading-Glück
  const plan = await massPlan(db, u, body);
  const info = { n: plan.n, price: plan.price, full: plan.full, gone: plan.gone, max: MASS_MAX };
  if (body.preview) return info;
  if (!plan.n) fail(409, 'Keine passenden Karten');
  if (plan.n > MASS_MAX) fail(409, `Höchstens ${MASS_MAX} Karten auf einmal`);
  if (Number.isInteger(body.expect) && body.expect !== plan.price) fail(409, 'Deine Sammlung hat sich gerade geändert – bitte noch mal prüfen');
  const now = Date.now();
  const fps = new Map((await all(db, 'SELECT card, t FROM firstpull WHERE uid = ?', u.id)).map(r => [r.card, r.t]));
  const yearOf = berlinYear;
  const stmts = [];
  // Karten abziehen: n darf nie unter 0 fallen (CHECK) → sonst scheitert alles
  for (let i = 0; i < plan.items.length; i += 30) {
    const ch = plan.items.slice(i, i + 30);
    stmts.push(db.prepare(`UPDATE col SET n = n - CASE card ${ch.map(x => `WHEN ${x.card | 0} THEN ${x.k | 0}`).join(' ')} END WHERE uid = ? AND card IN (${ch.map(x => x.card | 0).join(',')})`).bind(u.id));
  }
  // Hüllen anlegen (alle Werte sind vom Server erzeugte ganze Zahlen)
  const vals = plan.items.flatMap(x => [...Array(x.k)].map(() =>
    `(${u.id | 0}, ${x.card | 0}, ${rollGrade(x.card, u)}, ${Math.floor(Math.random() * 2147483647)}, ${yearOf(fps.get(x.card) || u.created)}, ${now}, ${now + GRADE_MS}, ${FREE(u) ? 0 : x.unit})`));
  for (let i = 0; i < vals.length; i += 200) stmts.push(db.prepare(`INSERT INTO graded (uid, card, grade, seed, year, t, ready, price) VALUES ${vals.slice(i, i + 200).join(',')}`));
  const svM = plan.items.reduce((a, x) => a + x.k * toSilver(u, x.unit), 0), bM = plan.items.reduce((a, x) => a + (toSilver(u, x.unit) ? 0 : x.k * x.unit), 0);
  await payS(db, u, bM, svM, stmts, `Dieses Massen-Grading kostet ${bM.toLocaleString('de-DE')} Freakcoins${svM ? ` + ${svM} Silber` : ''}`);
  await xRun(db, u, 'grade', vals.length);
  return { ok: true, ...info, list: await gradedOf(db, u), coins: await coinsOf(db, u), ...(await colRet(db, u, plan.items.map(x => [x.card, -x.k]))), now: Date.now() };
});
async function listGraded(db, u, body) {
  beta(u, 'grading');
  const gid = body.graded, price = body.price, hours = body.hours === undefined ? 48 : body.hours;
  if (!Number.isInteger(gid)) fail(400, 'Ungültige Karte');
  const gc = await one(db, 'SELECT card FROM graded WHERE id = ? AND uid = ?', gid, u.id); if (gc && !on(u, 'tradeall')) noFE(gc.card); if (gc && !on(u, 'mkall')) noCrown(gc.card);
  if (!intIn(price, 1, on(u, 'mkall') ? 1e15 : MAX_PRICE)) fail(400, on(u, 'mkall') ? 'Ungültiger Preis' : 'Preis: 1 bis 1.000.000.000 Freakcoins');
  if (!(body.auction === true ? AUC_H : DURATIONS).includes(hours)) fail(400, 'Ungültige Laufzeit');
  const cnt = await one(db, `SELECT COUNT(*) AS c FROM listings WHERE seller = ? AND status = 'open'`, u.id);
  if (cnt.c >= MAX_LISTINGS) fail(409, `Höchstens ${MAX_LISTINGS} Karten gleichzeitig auf dem Markt`);
  const now = Date.now();
  await run(db, `UPDATE graded SET status = 'done' WHERE id = ? AND status = 'grading' AND ready <= ?`, gid, now);
  const r = await run(db, `UPDATE graded SET status = 'listed' WHERE id = ? AND uid = ? AND status = 'done'`, gid, u.id);
  if (!r.meta.changes) fail(409, 'Diese gegradete Karte hast du nicht (oder sie ist noch beim Grading)');
  // aus der Vitrine nehmen
  const sc = JSON.parse(u.showcase || '[]'); if (sc.includes('g' + gid)) await run(db, 'UPDATE users SET showcase = ? WHERE id = ?', JSON.stringify(sc.map(x => (x === 'g' + gid ? null : x))), u.id);
  await db.batch([db.prepare('INSERT INTO listings (seller, card, price, t, ends, upd) VALUES (?, ?, ?, ?, ?, ?)').bind(u.id, -gid, price, now, now + hours * 3600e3, now), ...aucRow(db, u.id, -gid, body.auction === true), bumpTask(db, u.id, 'list', 1)]);
  return { ok: true, ...(await colRet(db, u, [])) };
}

/* ============ 1.23 (erst nur Admin): Casino – Glücksrad, Automat, Poker ============ */
/* Seltenheitswert (Rang 1–13): ◆=1 … ✦✦✦=12, Promo=13 */
/* 21.12.2026 neue Reihenfolge (Poker, Glücksrad, Clan-Boss): ◆-Punkte < ★ < ★ shiny < ★★ < ★★★ < ★★★★ < ★★ shiny < ★★★★★ < ★★★ shiny
   < Weihnachten < Promo Roségold < andere Promos (Design-Karten) < Spezialkarten (Gen-2-Designs) < Kronen < 1 von X */
/* alte Rang-Skala – bleibt für Boss-Schaden und Skilltree-Bedingungen (nicht Teil der neuen Werte-Reihenfolge) */
const ORANK = { p1: 1, p2: 2, p3: 3, p4: 4, s1: 5, x1: 6, s2: 7, s3: 8, x2: 9, s4: 10, s5: 11, x3: 12, x4: 13, x5: 13, d1: 13, k1: 14, k2: 14, u1: 15, u2: 15, c1: 8, c2: 11, c3: 12, c4: 15 };
const RANK = { p1: 1, p2: 2, p3: 3, p4: 4, s1: 5, x1: 6, s2: 7, s3: 8, s4: 9, x2: 10, s5: 11, x3: 12, x5: 13, x4: 14, d1: 15, sp: 16, k1: 18, k2: 18, u1: 20, u2: 20, c1: 8, c2: 11, c3: 12, c4: 15 };
const rankOf = id => { const b = isFE(id) ? feBase(id) : id; if (limOf(b) > 0) return 20; const r = RAR_OF(b); return r === 'd1' && b > 20000 ? RANK.sp : RANK[r] || 1; };
/* 20.12.2026 (Test Admin, Schlüssel 'g2x'): Gen-2-Karten bringen doppelt – Glücksrad-Punkte, Poker-Wert, Vitrine-Einkommen, Clan-Boss-Schaden */
const isG2 = id => { const b = isFE(id) ? feBase(id) : id; return b > 20000 && b < 30000; };
/* 20.12.2026 22:10: niedrige Seltenheiten bekommen mehr – Wert wie Rang + 4, mindestens doppelt: ◆ = 5 (wie Gen-1 ★), ◆◆ = 6, ◆◆◆ = 7, ab ◆◆◆◆ doppelt */
const g2x = (u, id) => { if (!(u && isG2(id) && on(u, 'g2x'))) return 1; const r = rankOf(id); return Math.max(2, (r + 4) / r); };
const g2v = (u, id) => { if (!(u && isG2(id) && on(u, 'g2x'))) return 1; const r = rankOf(id); return Math.max(3, (r + 8) / r); }; // 21.12.2026: Vitrine – Gen 2 noch stärker (mind. × 3, ◆ × 9)
const takeN = (db, uid, card, k) => [
  db.prepare('INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM col WHERE uid = ? AND card = ? AND n >= ?)').bind(uid, card, k),
  db.prepare('UPDATE col SET n = n - ? WHERE uid = ? AND card = ?').bind(k, uid, card)
];
const giveN = (db, uid, card, k = 1) => [
  db.prepare('INSERT INTO col (uid, card, n) VALUES (?, ?, ?) ON CONFLICT (uid, card) DO UPDATE SET n = n + excluded.n').bind(uid, card, k),
  db.prepare('INSERT OR IGNORE INTO firstpull (uid, card, t) VALUES (?, ?, ?)').bind(uid, card, Date.now())
];
const weighted = list => { let r = Math.random() * list.reduce((a, x) => a + x[1], 0); for (const x of list) if ((r -= x[1]) < 0) return x[0]; return list[list.length - 1][0]; };
const batchOr = async (db, stmts, msg) => { try { await db.batch(stmts); } catch (e) { if (lowCoins(e)) fail(409, 'Nicht genug Freakcoins'); fail(409, msg); } };

/* Glücksrad: bis zu 5 Karten abgeben, Summe der Seltenheitswerte × Faktor in Freakcoins.
   Faktor (pro 10.000): ×10.000 = 1 (0,01 %), ×1.000 = 10 (0,1 %), ×100 = 3.000 (30 %), ×0 = 3.000 (30 %), ×10 = Rest (39,89 %) */
const WHEEL = [[1000000, 1], [100000, 10], [10000, 3000], [0, 3000], [1000, 3989]];
/* Test Admin (Schlüssel 'wheel3', 12.12.2026): max. 3 Karten, im Schnitt ~50 Coins pro Wertpunkt (Gewichte von 100.000) */
const WHEEL3 = [[1000000, 1], [30000, 99], [2000, 300], [200, 2000], [25, 8000], [5, 28000], [0, 61600]]; // seit 11.12.2026 je zwei Nullen mehr
/* 15.12.2026 (Test Admin, Schlüssel 'wheel4'): viel seltener leer (61,6 % → 15,6 %), meist ×5 oder ×25 – im Schnitt gleich viel wie vorher
   (~55 statt ~53 Coins pro Wertpunkt). Nicht höher, sonst lohnt sich: Packs für Coins kaufen → Karten ins Rad (≈11 Wertpunkte pro Pack). */
const WHEEL4 = [[1000000, 1], [30000, 50], [2000, 350], [200, 5000], [25, 44000], [5, 35000], [0, 15599]];
/* 15.12.2026 22:10 (für alle, Schlüssel 'wheel5'): ~32 % mindestens ×200, über ×5.000 nur sehr selten (0,08 %), leer 12 %.
   Schnitt ~170 Coins pro Wertpunkt (vorher ~55) – Achtung: Packs kaufen (500) → Karten ins Rad bringt jetzt im Schnitt ~1.900 */
const WHEEL5 = [[1000000, 1], [25000, 80], [5000, 400], [1000, 1500], [500, 5000], [200, 25000], [75, 31000], [25, 25000], [0, 12019]];
/* 16.12.2026 (Test Admin, Schlüssel 'pwheel'): Premium-Rad – jeder Faktor vom normalen Rad × 10, gleiche Chancen. Frei ab 50 geöffneten Gold-Packs (alle Gens zusammen, seit es Gold-Packs gibt) */
const PWHEEL = WHEEL5.map(([m, w]) => [m * 10, w]), PW_NEED = 25; // 16.12.2026 16:22: 25 statt 50, für alle
const goldOpened = async (db, u) => { const r = await one(db, `SELECT COALESCE(SUM(n), 0) AS c FROM gtask WHERE uid = ? AND k = 'gpack'`, u.id); return r ? r.c : 0; };
route('GET', '/api/casino/pwheel', async ({ db, u }) => { beta(u, 'pwheel'); const have = await goldOpened(db, u); return { have, need: PW_NEED, unlocked: have >= PW_NEED || !!(u.admin && u.test), mults: PWHEEL.map(w => w[0]) }; });
/* Test 12.12.2026: alle Karten, die man je besessen hat (für dauerhaft freigeschaltete Hintergründe) */
const PULLED = new Map(); // 20.12.2026 23:30: las je Aufruf ~4.800 Zeilen → 10 Min. pro Spieler merken (die App fragt außerdem höchstens 1× am Tag)
route('GET', '/api/pulled', async ({ db, u }) => {
  const c = PULLED.get(u.id); if (c && Date.now() - c.t < 600000) return { cards: c.v };
  const v = (await all(db, 'SELECT card FROM firstpull WHERE uid = ? UNION SELECT card FROM col WHERE uid = ? AND n > 0 /*nobuf*/ UNION SELECT card FROM graded WHERE uid = ?', u.id, u.id, u.id)).map(r => r.card); // firstpull enthält auch gepufferte Karten
  PULLED.set(u.id, { t: Date.now(), v }); if (PULLED.size > 300) PULLED.delete(PULLED.keys().next().value); return { cards: v };
});
const BULK_R = ['p1', 'p2', 'p3', 'p4', 's1', 's2', 's3', 's4', 'x1', 'x2'];
route('POST', '/api/casino/wheel', async ({ db, u, body }) => {
  beta(u, 'casino');
  const prem = !!body.premium;
  /* 19.12.2026 (Test Admin, Schlüssel 'wbulk'): alle doppelten ◆ / ◆◆ / ◆◆◆ auf einmal – je eine Karte bleibt, der Rest geht ins Rad */
  const bulk = [...new Set([].concat(body.bulk || []))];
  if (bulk.length) {
    /* 24.12.2026 für alle: jede Seltenheit unter Gold (s5) und ✦✦✦ (x3), auch mehrere zusammen */
    if (!bulk.every(r => BULK_R.includes(r))) fail(403, 'Diese Seltenheit geht nicht auf einmal');
    beta(u, 'wbulk'); if (prem) { beta(u, 'pwheel'); if (!(u.admin && u.test) && await goldOpened(db, u) < PW_NEED) fail(403, `Das Premium-Rad schaltest du nach ${PW_NEED} geöffneten Gold-Packs frei`); }
    const rows = Object.entries(await colOf(db, u.id)).map(([c, n]) => ({ card: +c, n })).filter(r => r.n > 1 && cardOk(r.card) && !isFE(r.card) && bulk.includes(RAR_OF(r.card)));
    if (!rows.length) fail(409, 'Davon hast du keine doppelten Karten');
    const k = rows.reduce((a, r) => a + r.n - 1, 0), sum = rows.reduce((a, r) => a + (r.n - 1) * rankOf(r.card) * g2x(u, r.card), 0);
    await abil(db, u); const WL = prem ? PWHEEL : on(u, 'wheel5') ? WHEEL5 : WHEEL3, W = await casWheel(db, u, WL, sum), { mult, win } = W;
    await ensureWallet(db, u.id);
    const stmts = [db.prepare(`UPDATE col SET n = n - CASE card ${rows.map(r => `WHEN ${r.card | 0} THEN ${(r.n - 1) | 0}`).join(' ')} END WHERE uid = ? AND card IN (${rows.map(r => r.card | 0).join(',')})`).bind(u.id)];
    if (win > 0) stmts.push(creditC(db, u.id, win)); stmts.push(...W.st);
    await batchOr(db, stmts, 'Die Karten haben sich gerade geändert – bitte nochmal');
    return { ...W.out, mult, sum, win, k, slot: WL.findIndex(w => w[0] === mult), coins: await coinsOf(db, u), ...(await colRet(db, u, rows.map(r => [r.card, -(r.n - 1)]))) };
  }
  const ids = Array.isArray(body.cards) ? body.cards : []; if (prem) { beta(u, 'pwheel'); if (!(u.admin && u.test) && await goldOpened(db, u) < PW_NEED) fail(403, `Das Premium-Rad schaltest du nach ${PW_NEED} geöffneten Gold-Packs frei`); }
  const w3 = on(u, 'wheel3') || prem, maxN = w3 ? 3 : 5;
  if (ids.length < 1 || ids.length > maxN || !ids.every(cardOk)) fail(400, `Wähle 1 bis ${maxN} Karten`);
  ids.forEach(noCrown);
  const cnt = new Map(); ids.forEach(id => cnt.set(id, (cnt.get(id) || 0) + 1));
  const WL = prem ? PWHEEL : on(u, 'wheel5') ? WHEEL5 : on(u, 'wheel4') ? WHEEL4 : w3 ? WHEEL3 : WHEEL, sum = ids.reduce((a, id) => a + rankOf(id) * g2x(u, id), 0), W = (await abil(db, u), await casWheel(db, u, WL, sum)), { mult, win } = W;
  await ensureWallet(db, u.id);
  const stmts = [...cnt].flatMap(([id, k]) => takeN(db, u.id, id, k));
  if (win > 0) stmts.push(creditC(db, u.id, win)); stmts.push(...W.st);
  await batchOr(db, stmts, 'Diese Karten hast du nicht (mehr)');
  return { ...W.out, mult, sum, win, slot: WL.findIndex(w => w[0] === mult), coins: await coinsOf(db, u), ...(await colRet(db, u, [...cnt].map(([id, k]) => [id, -k]))) };
});

/* Kaugummi-Automat: 10.000 pro Zug. 40 % Coins (5.000–50.000), 30 % 2–5 Packs, 29,9 % eine Karte (öfter ★/✦), 0,1 % Promo (je Karte 1:10.000) */
const g2Packs = (db, u, n) => db.prepare('INSERT INTO gpacks (uid, gen, n, t, bonus) VALUES (?, 2, 0, ?, ?) ON CONFLICT (uid, gen) DO UPDATE SET bonus = bonus + excluded.bonus').bind(u.id, Date.now(), n); // Gratis-Gen-2-Packs
const GUM_PRICE = 10000;
const GUM_COINS = [[5000, 20], [7500, 18], [10000, 18], [15000, 15], [20000, 12], [30000, 10], [50000, 7]];
const GUM_PACKS = [[2, 40], [3, 30], [4, 20], [5, 10]];
/* Seltene Kugel (Test Admin, Schlüssel 'rgum', 12.12.2026): 100.000 pro Kugel, sehr hohe Schwankung –
   ~95 % Minus (oft viel), ~5 % Treffer: große Coin-Beträge, viele Packs, seltene Karten bis Krone */
const RGUM_PRICE = 100000;
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const rarePrize = u => {
  const r = Math.random() * 10000;
  if (r < 6000) return { kind: 'coins', n: rint(1, 30) * 1000 };                       // 60 % · 1.000–30.000
  if (r < 8000) return { kind: 'packs', n: rint(2, 8) };                               // 20 % · 2–8 Packs
  if (r < 9500) return { kind: 'card', id: cardOf(weighted([['s2', 30], ['s3', 25], ['x2', 20], ['s4', 15], ['s5', 10]])) }; // 15 %
  if (r < 9760) return { kind: 'coins', n: rint(150, 1500) * 1000, big: true };        // 2,6 % · 150.000–1.500.000
  if (r < 9900) return { kind: 'packs', n: rint(40, 200), big: true };                 // 1,4 % · 40–200 Packs
  if (r < 9960) return { kind: 'card', id: cardOf('x3'), big: true };                  // 0,6 % · ✦✦✦
  if (r < 9992) return { kind: 'card', id: cardOf(Math.random() < .5 ? 'x4' : 'x5'), promo: true, big: true }; // 0,32 % · Promo/Weihnachten
  return { kind: 'card', id: cardOf(Math.random() < .5 ? 'k2' : 'k1'), promo: true, big: true };    // 0,08 % · Krone
};
/* 20.12.2026 22:10 (Test 'econ2'): seltene Kugel kostet 1 Silber (= 10 × alter Preis) – Coins und Packs × 10, seltene Karten ca. 2,5 × so oft (Rückfluss wie vorher ~40 %) */
const rarePrizeS = (f = 1) => {
  /* f = Skin-Faktor: die letzten 7 % (große Coins, viele Packs, ✦✦✦, Promo, Krone) kommen f-mal so oft */
  let r = Math.random() * 10000; if (f > 1) { const h = 700 * f; r = r < 10000 - h ? r / (10000 - h) * 9300 : 9300 + (r - 10000 + h) / f; }
  if (r < 5700) return { kind: 'coins', n: rint(1, 30) * 10000 };                      // 57 % · 10.000–300.000
  if (r < 7700) return { kind: 'packs', n: rint(20, 80) };                             // 20 % · 20–80 Packs
  if (r < 9300) return { kind: 'card', id: cardOf(weighted([['s3', 30], ['x2', 25], ['s4', 25], ['s5', 20]])) }; // 16 %
  if (r < 9560) return { kind: 'coins', n: rint(150, 1500) * 10000, big: true };       // 2,6 % · 1,5–15 Mio
  if (r < 9700) return { kind: 'packs', n: rint(200, 600), big: true };                // 1,4 % · 200–600 Packs
  if (r < 9850) return { kind: 'card', id: cardOf('x3'), big: true };                  // 1,5 % · ✦✦✦
  if (r < 9930) return { kind: 'card', id: cardOf(Math.random() < .5 ? 'x4' : 'x5'), promo: true, big: true }; // 0,8 %
  return { kind: 'card', id: cardOf(Math.random() < .5 ? 'k2' : 'k1'), promo: true, big: true };    // 0,7 % · Krone
};
const GUM_RAR = [['p1', 18], ['p2', 16], ['p3', 16], ['p4', 14], ['s1', 11], ['x1', 9], ['s2', 6], ['s3', 4], ['x2', 2.5], ['s4', 1.5], ['s5', 1], ['x3', 1]];
route('POST', '/api/casino/gum', async ({ db, u, body }) => {
  beta(u, 'casino');
  tick(u, Date.now());
  const n = body && +body.n === 10 ? 10 : 1, rare = !!(body && body.rare) && on(u, 'rgum'), svG = rare && on(u, 'econ2') ? n : 0, price = svG ? 0 : (rare ? RGUM_PRICE : GUM_PRICE) * n;
  const gumS = svG ? await silverStmt(db, u, svG, n > 1 ? '10 seltene Kugeln kosten 10 Silber' : 'Eine seltene Kugel kostet 1 Silber') : null;
  if (!svG) await needCoins(db, u, price, rare ? `${n > 1 ? '10 seltene Kugeln kosten 1.000.000' : 'Eine seltene Kugel kostet 100.000'} Freakcoins` : n > 1 ? '10 Züge kosten 100.000 Freakcoins' : 'Ein Zug kostet 10.000 Freakcoins');
  const cardP = []; // 21.12.2026: „neu?“ erst am Ende nur für die gewonnenen Karten nachsehen (vorher ganze Sammlung gelesen)
  const stmts = gumS ? [gumS] : [], prizes = [];
  let coins = 0, packs = 0;
  /* 24.12.2026: Glück (Casino-Tree, Items) = mehrere Versuche je Kugel, der beste zählt; Gewinn-Faktor auf Coins (Packs höchstens ×50) */
  const cs = await casOf(db, u), gfx = cs ? buffs(cs.bf, 'gum') : null, gL = cs ? Math.min(40, cs.t.l * gfx.luck) : 1, gP = cs ? cs.t.g * gfx.pay : 1, balls = n + (gfx ? gfx.extra : 0);
  const pVal = p => (p.kind === 'coins' ? p.n : p.kind === 'packs' ? p.n * 1500 : cardVal(p.id)), best = f => { let b = f(); for (let k = Math.floor(gL) - 1 + (Math.random() < gL % 1 ? 1 : 0); k > 0; k--) { const x = f(); if (pVal(x) > pVal(b)) b = x; } if (b.kind === 'coins') b.n = Math.min(TR_MAX, Math.round(b.n * gP)); if (b.kind === 'packs') b.n = Math.round(b.n * Math.min(50, gP)); return b; };
  const gF = cs ? skF(u, cs.gsk) : 1, GC = boostList(GUM_COINS, gF, x => x >= 30000), GP = boostList(GUM_PACKS, gF, x => x >= 4), GR = boostList(GUM_RAR, gF, x => !/^p|^[sx]1/.test(x));
  for (let i = 0; i < balls; i++) {
    let prize;
    if (rare) { prizes.push(best(() => (svG ? rarePrizeS(gF) : rarePrize(u)))); const p = prizes[prizes.length - 1];
      if (p.kind === 'coins') coins += p.n; if (p.kind === 'packs') packs += p.n;
      if (p.kind === 'card') { cardP.push(p); stmts.push(...giveN(db, u.id, p.id)); }
      continue; }
    /* 19.12.2026 (Test Admin, g2rew): selten ein Gratis-Gold-Pack (Gen 1 ca. 1:250, Gen 2 sehr selten ca. 1:4.000), Packs ab und zu als Gen-2-Packs */
    const g2r = on(u, 'g2rew') && GEN_BY.get(2) && genSee(u, GEN_BY.get(2)), rg = Math.random();
    if (g2r && rg < gF / 4000) { prize = { kind: 'gold', gen: 2, n: 1 }; prizes.push(prize); stmts.push(db.prepare('INSERT INTO gfreeg (uid, gen, n) VALUES (?, 2, 1) ON CONFLICT (uid, gen) DO UPDATE SET n = n + 1').bind(u.id)); continue; }
    if (g2r && rg < gF / 4000 + gF / 250) { prize = { kind: 'gold', gen: 1, n: 1 }; prizes.push(prize); stmts.push(db.prepare('INSERT INTO gfree (uid, n) VALUES (?, 1) ON CONFLICT (uid) DO UPDATE SET n = n + 1').bind(u.id)); continue; }
    prize = best(() => { const r = Math.random() * 1000;
      if (r < gF && on(u, 'promo')) return { kind: 'card', id: cardOf('x4'), promo: true };
      if (r < 1) return { kind: 'card', id: cardOf(weighted(GR)) }; // Promo-Karten noch nicht für alle
      if (r < 400) return { kind: 'coins', n: weighted(GC) };
      if (r < 700) return { kind: 'packs', n: weighted(GP) };
      return { kind: 'card', id: cardOf(weighted(GR)) }; });
    if (prize.kind === 'coins') coins += prize.n;
    if (prize.kind === 'packs' && g2r && Math.random() < .06) { prize.gen = 2; stmts.push(g2Packs(db, u, prize.n)); }
    else if (prize.kind === 'packs') packs += prize.n;
    if (prize.kind === 'card') { cardP.push(prize); stmts.push(...giveN(db, u.id, prize.id)); }
    prizes.push(prize);
  }
  if (cardP.length) { const have = await ownedSet(db, u.id, cardP.map(p => p.id)); for (const p of cardP) { p.isNew = !have.has(p.id); have.add(p.id); } }
  const iw = svG ? (coins ? stmts.push(creditC(db, u.id, coins)) && -1 : -1) : stmts.push(payGet(db, u.id, price, coins)) - 1; // Preis und Gewinn zusammen
  const gc = cs ? casPlay(db, u, cs, { v: svG ? svG * SILVER : price, win: coins >= (svG ? svG * SILVER : price) ? 2 : prizes.length ? .5 : 0, game: n > 1 ? 1 : .8, fx: gfx, io: [svG ? svG * SILVER : price, coins + packs * PACK_PRICE + prizes.reduce((a, p) => a + (p.kind === 'card' ? cardVal(p.id) / 100 : p.kind === 'gold' ? GOLD_PRICE : 0), 0)] }) : null; if (gc) stmts.push(gc.st);
  if (packs) { u.bonus += packs; stmts.push(db.prepare('UPDATE users SET bonus = ? WHERE id = ?').bind(u.bonus, u.id)); }
  { const cb = cbAdd(db, u.id, xCb(u, 'gum', n), Date.now()); if (cb) stmts.push(cb); }
  let res; try { res = await db.batch(stmts); } catch (e) { if (svG && /CHECK/.test(String(e && e.message))) fail(409, 'Nicht genug Silber'); if (lowCoins(e)) fail(409, 'Nicht genug Freakcoins'); fail(409, 'Das ging gerade nicht – bitte noch mal versuchen'); }
  return { ...(gc ? { chip: gc.out } : {}), prize: prizes[0], prizes, coins: backC(stmts, iw, res) || await coinsOf(db, u), me: meOf(u), ...(await colRet(db, u, cardP.map(p => [p.id, 1]))) };
});

/* ============ Slot (Test Admin, Schlüssel 'slot', 12.12.2026) ============
   5 Walzen × 3 Reihen, 10 Linien (wie Book of Dead), Gewinne von links ab 3 gleichen. Symbole: T(10) J Q K = klein,
   A/B/C = Bild 1–3 (C Gold = höchstes), W = Wild (ersetzt alles außer Scatter), S = Scatter (nur Walze 1, 3, 5).
   Quote per Simulation ~94 % (/tmp/slot/sim.mjs). 3+ Scatter: vorerst 10× Einsatz (Freispiele kommen in Etappe 5). */
/* Bonus-Kauf (Test Admin, Schlüssel sbuy): Preis × Einsatz, jeweils über dem Durchschnittsgewinn (Simulation 12.12.2026 mit SL2:
   Freispiele Ø 52,5× → 60×, Goldener Ring Ø 19,9× → 23×, Spezialspiel Ø 11,6× → 13×; Rückzahlung ~86–89 %) */
const SLOT_BUY = { fs: 60, ring: 23, sg2: 13 };
route('POST', '/api/casino/slot/spin', async ({ db, u, body }) => slotRun(db, u, body, null));
route('POST', '/api/casino/slot/buy', async ({ db, u, body }) => {
  beta(u, 'sbuy'); const k = body && body.kind; if (!SLOT_BUY[k]) fail(400, 'Unbekannter Bonus');
  return slotRun(db, u, body, k);
});
const slotPP = (cur, bet) => { const E = cur === 'b' ? bet : (bet / 1000) * { s: 1e6, g: 1e12, d: 1e18 }[cur];
  return E <= 1e5 ? Math.max(1, Math.round(E / 1e4)) : Math.round(10 + 10 * Math.log10(E / 1e5)); };
/* 27.12.2026 (Schlüssel 'bal'): öfter das 3×3-Symbol → Quote ohne Boni ~92 % statt ~80 %. Fester Zuschlag, damit Glück und Casino-Tree nicht mitwachsen; mythisch lag schon über 100 % und bekommt nichts */
const BAL_MEGA = { '': .028, g: .016, m: 0 };
async function slotRun(db, u, body, force) {
  beta(u, 'slot');
  /* 20.12.2026 22:30 (Test 'econ2'): Einsatz auch in Silber/Gold/Diamant (1–100). Gerechnet wird in Tausendsteln der Münze,
     damit alle Gewinnfaktoren gleich bleiben; Ganze gehen in die Münze, der Rest in die nächstkleinere (1/1000 Silber = 1.000 Bronze). */
  const cur = on(u, 'econ2') && ['s', 'g', 'd'].includes(body && body.cur) ? body.cur : 'b';
  const bet = cur === 'b' ? +(body && body.bet) : +(body && body.bet) * 1000; if (!SL.BETS.includes(bet)) fail(400, 'Ungültiger Einsatz');
  const cs = await casOf(db, u);
  if (cur !== 'b' && !force && cs && cs.bf.tropfen > 0) fail(409, 'Bronze-Träne aktiv: Der nächste Dreh geht nur mit Bronze'); // 27.12.2026: sperrt den nächsten Dreh auf Bronze
  const fx = cs ? buffs(cur === 'b' ? cs.bf : { ...cs.bf, tropfen: 0 }, 'slot') : null, UV = { b: 1, s: 1e3, g: 1e9, d: 1e15 }[cur]; // UV: Bronze-Wert je Recheneinheit
  let cost = force ? SLOT_BUY[force] * bet * (cs ? 1 - cs.t.b / 100 : 1) : bet; cost = cur === 'b' ? Math.round(cost) : Math.ceil(cost / 1000 - 1e-9) * 1000;
  const free = !!(cs && !force && fx.free && cost * UV <= freeCap(cs.wag)), pays = free ? 0 : cost;
  /* 24.12.2026: Casino-Tree + Items – Glück ändert die Ereignis-Chancen, Auszahlung läuft über einen höheren Rechen-Einsatz (alle Gewinne in der Animation stimmen) */
  let pay = 1, roll6 = 0, flip = 0; const sure = !force && fx && fx.force ? fx.force : null;
  if (cs) { pay = cs.t.p * fx.pay; if (fx.dice) { roll6 = 1 + Math.floor(Math.random() * 6); pay *= roll6; } if (fx.flip) { flip = Math.random() < .5 ? fx.flip : -1; pay = flip > 0 ? pay * flip : 0; } }
  const bal = on(u, 'bal'), odds = cs ? slotOdds({ ...SL, ...SL2 }, cs.t.l * fx.luck, cs.t.f) || {} : {}, betE = bet * pay, F = force || sure;
  if (cs && on(u, 'myth')) { const T = SKR[cs.skin]; if (TIERP[T]) Object.assign(odds, supOdds(TIERP[T], T, cs.t.l * fx.luck, cs.f, odds.P_FS || 0)); else if (F === 'sup') odds.MM = cs.f.mm; }
  if (bal) { const add = BAL_MEGA[cs && on(u, 'myth') ? SKR[cs.skin] : ''] ?? BAL_MEGA['']; if (add) { const p0 = odds.P_MEGA ?? SL2.P_MEGA; odds.P_MEGA = Math.max(p0, Math.min(.6, p0 + add)); } } // 26.12.2026: Super-Freispiele mit legendärem/mythischem Look
  /* 21.12.2026: nach Freispielen/Ereignissen gesperrt, bis die Animation durch ist – Neuladen überspringt sie nicht mehr */
  const cd = await one(db, 'SELECT until FROM scd WHERE uid = ?', u.id);
  if (cd && cd.until > Date.now()) fail(429, `Die Bonus-Animation läuft noch – noch ${Math.ceil((cd.until - Date.now()) / 1000)} s`);
  await ensureWallet(db, u.id);
  const o = on(u, 'slot2') ? slotPlay(betE, Math.random, on(u, 'slot3') ? { ...SL2, V3: true, ...odds } : SL2, F) : slotPlay(betE, Math.random, null, F); o.bet = bet;
  if (cs) { if (pay !== 1) o.pay = pay; if (roll6) o.dice = roll6; if (flip) o.flip = flip; if (free) o.free = 1; if (sure) o.sure = sure;
    const bk = !force && !o.win && !free ? Math.min(.9, fx.back + cs.t.r / 100) : 0; if (bk) { o.back = Math.floor(cost * bk); if (cur === 'b' ? !o.back : false) delete o.back; } }
  const got = o.win + (o.back || 0); // alles (auch Ring-/3×3-Ereignis, Spezialspiel, Freispiele) wird hier vorab berechnet
  if (force) { o.bought = force; o.cost = cost; }
  const stmts = []; let iw = -1; // Einsatz und Gewinn in einem Schreibvorgang je Geldbeutel; iw = Stelle des Bronze-Befehls
  if (cur !== 'b') { // Silber/Gold/Diamant
    const low = { s: 'b', g: 's', d: 'g' }[cur], whole = Math.floor(got / 1000), rest = Math.round(got % 1000) * 1000, pw = pays / 1000;
    await run(db, 'INSERT OR IGNORE INTO wallet2 (uid) VALUES (?)', u.id);
    if (pw || whole || (rest && low !== 'b')) { u._w2 = true; stmts.push(db.prepare(`UPDATE wallet2 SET ${cur} = CASE WHEN ${cur} >= ?1 THEN MAX(${cur} - ?1, MIN(${cur} - ?1 + ?2, ${TR_MAX})) ELSE -1 END${low !== 'b' ? `, ${low} = MAX(${low}, MIN(${low} + ?4, ${TR_MAX}))` : ''} WHERE uid = ?3`).bind(...[pw, Math.min(TR_MAX, whole), u.id, ...(low !== 'b' ? [rest] : [])])); }
    if (rest && low === 'b') stmts.push(creditC(db, u.id, rest));
    o.cur = cur;
  } else if (pays || got) { iw = 0; stmts.push(payGet(db, u.id, pays, got)); }
  // Turbo-Rad: Promo-/Weihnachtskarte oder Krone; bei Krone 1:100.000 doch eine 1-von-1-Karte, wenn noch eine frei ist
  if (o.fs && o.fs.type === 'turbo' && o.fs.prize !== 'none') {
    let id = o.fs.prize === 'promo' ? cardOf(Math.random() < .5 ? 'x4' : 'x5') : cardOf(Math.random() < .5 ? 'k2' : 'k1');
    if (o.fs.prize === 'crown' && Math.random() < 1 / 100000) for (const one of [401, 402]) {
      if (await claimCopy(db, u, one)) { id = one; o.fs.one = true; break; }
    }
    o.fs.card = id; stmts.push(...giveN(db, u.id, id));
  }
  /* 21.12.2026: Promo-Packs aus dem Freispiel-Rad je Münze und Einsatz – Bronze 1–10 (höchster Einsatz 10), Silber 20–40, Gold 80–100, Diamant 140–160 */
  if (o.fs && o.fs.type === 'ppack') { o.fs.packs = slotPP(cur, bet); if (o.fs.packs) stmts.push(db.prepare('INSERT INTO ppack (uid, bonus) VALUES (?, ?) ON CONFLICT (uid) DO UPDATE SET bonus = bonus + excluded.bonus').bind(u.id, o.fs.packs)); }
  const sc = cs ? casPlay(db, u, cs, { ...(force && on(u, 'buyep') ? { v: bet * UV, n: SLOT_BUY[force] } : { v: cost * UV }), win: o.win / cost, game: force ? 1.5 : 1, fx: force ? { ...fx, use: fx.use.filter(k => !ITEMS[k].fx.force && !ITEMS[k].fx.free) } : { ...fx, use: fx.use.filter(k => free || !ITEMS[k].fx.free) }, wag: pays * UV, last: [o.win, cur, bet], io: [pays * UV, got * UV] }) : null; if (sc) stmts.push(sc.st);
  const grids = (JSON.stringify(o).match(/"grid":/g) || []).length, cdMs = Math.min(60000, Math.max(0, grids - 1) * 700 + (o.fs ? 3000 : 0) + (o.mega || o.ring ? 1500 : 0) + (o.sup ? 5000 + o.sup.rounds.length * 60 : 0));
  if (cdMs >= 3000) stmts.push(db.prepare('INSERT INTO scd (uid, until) VALUES (?, ?) ON CONFLICT (uid) DO UPDATE SET until = excluded.until').bind(u.id, Date.now() + cdMs));
  { const cb = cbAdd(db, u.id, xCb(u, 'slot'), Date.now()); if (cb) stmts.push(cb); }
  let res; if (stmts.length) try { res = await db.batch(stmts); } catch (e) { if (!/CHECK/.test(String(e && e.message))) throw e; fail(409, cur === 'b' ? 'Nicht genug Freakcoins' : `Nicht genug ${W2N[cur]}`); }
  return { ...o, ...(sc ? { chip: sc.out } : {}), coins: backC(stmts, iw, res) || await coinsOf(db, u), ...(o.fs && o.fs.card ? await colRet(db, u, [[o.fs.card, 1]]) : {}) };
}
route('GET', '/api/casino/slot', async ({ u }) => { beta(u, 'slot'); return { ...(on(u, 'econ2') ? { curs: ['b', 's', 'g', 'd'] } : {}), bets: SL.BETS, pay: SL.PAY, lines: SL.LINES, scat: SL.SCAT, order: SL.ORDER, wheel: SL.FS_WHEEL, turbo: SL.TURBO, ...(on(u, 'sbuy') ? { buy: SLOT_BUY } : {}), ...(on(u, 'buyep') ? { bep: 1 } : {}), ...(on(u, 'myth') ? { sup: 1 } : {}) }; });

/* Poker gegen den Bot: Bot legt eine Karte offen, Spieler legt 2, Bot deckt seine 2. auf – höhere Summe gewinnt.
   Wert = Seltenheitswert × Note (ohne Grading × 5, All White Label × 11). Verlieren: eine der eigenen Karten abgeben. */
const POKER_FEE = 5000;
const POKER = {
  1: { n: 'Einfach', reward: 500, rars: [['p1', 50], ['p2', 30], ['p3', 15], ['p4', 5]], graded: 0, gr: [5, 5] },
  2: { n: 'Mittel', reward: 2000, rars: [['p1', 15], ['p2', 20], ['p3', 22], ['p4', 18], ['s1', 12], ['x1', 8], ['s2', 5]], graded: .4, gr: [3, 8] },
  /* 21.12.2026: Schwer und Pro deutlich stärker – höhere Seltenheiten, öfter gegradet, öfter Gen-2-Karten (g2 = Anteil) */
  3: { n: 'Schwer', reward: 10000, rars: [['s1', 8], ['x1', 10], ['s2', 14], ['s3', 14], ['s4', 14], ['x2', 14], ['s5', 12], ['x3', 8], ['x5', 4], ['x4', 2]], graded: .8, gr: [6, 10], g2: .35 },
  4: { n: 'Pro', reward: 50000, rars: [['s3', 6], ['s4', 9], ['x2', 13], ['s5', 15], ['x3', 18], ['x5', 13], ['x4', 11], ['d1', 9], ['k1', 4], ['k2', 2]], graded: .95, gr: [8, 11], g2: .5 }
};
/* 20.12.2026 22:10 (Test 'econ2'): Einsatz frei wählbar – Münze (Bronze/Silber/Gold/Diamant) und Menge.
   Sieg: Einsatz × Faktor zurück (je schwerer, desto mehr), Unentschieden: Einsatz zurück, verloren: Einsatz weg.
   Faktoren knapp gewählt, weil man die Karten nach der offenen Bot-Karte aussucht (Erwartung ca. 1,0 / 1,03 / 1,1 / 1,25 inkl. Überraschungs-Niederlagen). */
const PK_X = { 1: 1.1, 2: 1.2, 3: 1.35, 4: 1.6 };
const PK_LIM = { b: [1000, 999999], s: [1, 100], g: [1, 100], d: [1, 100] };
const pval = (card, grade, u = null) => rankOf(card) * g2x(u, card) * (grade ? Math.min(grade, 11) : 5);
const botRars = (L, u) => on(u, 'promo') ? L.rars : L.rars.map(([r, w]) => [r === 'x4' ? 'x3' : r, w]); // Promo-Karten noch nicht für alle
const botCard = (L, u) => { const rr = weighted(botRars(L, u)), g2 = on(u, 'g2rew') && GEN_BY.get(2), gl = g2 && g2.by[rr]; const card = gl && gl.length && (!RANGE[rr] || Math.random() < (L.g2 || .2)) ? gl[Math.floor(Math.random() * gl.length)] : cardOf(RANGE[rr] ? rr : 'x3'); /* 24.12.2026: Design-Karten (d1) gibt es nur in Gen 2 – vorher brach das Pro-Spiel ab und zu mit Serverfehler ab */ const grade = Math.random() < L.graded ? L.gr[0] + Math.floor(Math.random() * (L.gr[1] - L.gr[0] + 1)) : 0; return { card, grade, v: pval(card, grade, u) }; };
const pokerOut = g => ({ id: g.id, lvl: g.lvl, b1: JSON.parse(g.b1), status: g.status, p: g.p ? JSON.parse(g.p) : null, res: g.res ? JSON.parse(g.res) : null, reward: POKER[g.lvl].reward });
const POKER_DAY = 10; /* 16.12.2026 für alle: max. 10 Poker-Spiele pro Tag (alle Stufen zusammen, Reset 0 Uhr Berlin) */
const dayStart = (t = Date.now()) => { const b = berlinParts(t); return t - (b.h * 3600 + b.m * 60 + b.s) * 1000 - t % 1000; };
const pokerLeft = async (db, u) => Math.max(0, POKER_DAY + await pkExtra(db, u) - ((await one(db, 'SELECT COUNT(*) AS c FROM poker WHERE uid = ? AND t >= ?', u.id, dayStart())) || {}).c);
route('GET', '/api/casino/poker', async ({ db, u }) => {
  beta(u, 'casino');
  const g = await one(db, `SELECT * FROM poker WHERE uid = ? AND status IN ('open', 'owed') ORDER BY id DESC LIMIT 1`, u.id);
  const st = g && on(u, 'econ2') ? await one(db, 'SELECT c, n FROM pstake WHERE gid = ?', g.id) : null;
  return { game: g ? { ...pokerOut(g), ...(st ? { stake: st } : {}) } : null, left: await pokerLeft(db, u), max: POKER_DAY, levels: Object.entries(POKER).map(([k, L]) => ({ lvl: +k, n: L.n, reward: L.reward, ...(on(u, 'econ2') ? { x: PK_X[k] } : {}) })),
    ...(on(u, 'econ2') ? { stakeLim: PK_LIM } : {}) };
});
route('POST', '/api/casino/poker/start', async ({ db, u, body }) => {
  beta(u, 'casino');
  const lvl = +body.lvl; if (!POKER[lvl]) fail(400, 'Ungültige Stufe');
  const old = await one(db, `SELECT * FROM poker WHERE uid = ? AND status IN ('open', 'owed') ORDER BY id DESC LIMIT 1`, u.id);
  if (old && old.status === 'owed') fail(409, 'Gib zuerst die Karte aus dem letzten Spiel ab');
  if (!(u.admin && u.test) && await pokerLeft(db, u) < 1) fail(429, `Du hast heute schon ${POKER_DAY} Poker-Spiele gespielt – ab 0 Uhr wieder`);
  if (old) await run(db, `UPDATE poker SET status = 'quit' WHERE id = ?`, old.id);
  const L = POKER[lvl], b1 = botCard(L, u), b2 = botCard(L, u);
  const ins = db.prepare('INSERT INTO poker (uid, lvl, b1, b2, t) VALUES (?, ?, ?, ?, ?)').bind(u.id, lvl, JSON.stringify(b1), JSON.stringify(b2), Date.now());
  let id;
  if (on(u, 'econ2')) { // Einsatz in gewählter Münze
    const c = String((body.stake || {}).c || 'b'), n = Math.floor(+(body.stake || {}).n || 0), lim = PK_LIM[c];
    if (!lim) fail(400, 'Diese Münze gibt es nicht');
    if (!(n >= lim[0] && n <= lim[1])) fail(400, `Einsatz in ${W2N[c]}: ${lim[0].toLocaleString('de-DE')} bis ${lim[1].toLocaleString('de-DE')}`);
    await ensureWallet(db, u.id); if (c !== 'b') await run(db, 'INSERT OR IGNORE INTO wallet2 (uid) VALUES (?)', u.id);
    const pay = curPay(db, u, c, n);
    try { id = (await db.batch([ins, db.prepare('INSERT INTO pstake (gid, c, n) VALUES (last_insert_rowid(), ?, ?)').bind(c, n), ...(pay ? [pay] : [])]))[0].meta.last_row_id; }
    catch { fail(409, `Nicht genug ${W2N[c]} für diesen Einsatz`); }
    const gg = await one(db, 'SELECT * FROM poker WHERE id = ?', id);
    return { game: { ...pokerOut(gg), stake: { c, n } }, coins: await coinsOf(db, u), left: await pokerLeft(db, u) };
  }
  if (on(u, 'pfee')) { // Test Admin: 5.000 Coins Einsatz pro Spiel, bei Sieg zurück + Preisgeld, bei Unentschieden zurück
    await ensureWallet(db, u.id);
    try { id = (await db.batch([debit(db, u.id, POKER_FEE), ins]))[1].meta.last_row_id; } catch { fail(409, `Du brauchst ${POKER_FEE.toLocaleString('de-DE')} Coins Einsatz`); }
  } else id = (await ins.run()).meta.last_row_id;
  return { game: pokerOut(await one(db, 'SELECT * FROM poker WHERE id = ?', id)), coins: await coinsOf(db, u), left: await pokerLeft(db, u) };
});
route('POST', '/api/casino/poker/play', async ({ db, u, body }) => {
  beta(u, 'casino');
  const g = await one(db, `SELECT * FROM poker WHERE id = ? AND uid = ? AND status = 'open'`, body.game, u.id); if (!g) fail(409, 'Dieses Spiel gibt es nicht mehr');
  const picks = Array.isArray(body.picks) ? body.picks : []; if (picks.length !== 2) fail(400, 'Lege genau 2 Karten');
  const mine = [], cnt = new Map(), gids = [];
  for (const pk of picks) {
    if (pk && Number.isInteger(pk.g)) {
      const s = await one(db, `SELECT id, card, grade FROM graded WHERE id = ? AND uid = ? AND status = 'done' AND ready <= ?`, pk.g, u.id, Date.now());
      if (!s || gids.includes(s.id)) fail(409, 'Diese gegradete Karte hast du nicht'); gids.push(s.id); noCrown(s.card);
      mine.push({ g: s.id, card: s.card, grade: s.grade, v: pval(s.card, s.grade, u) });
    } else if (pk && cardOk(pk.card)) { noCrown(pk.card); cnt.set(pk.card, (cnt.get(pk.card) || 0) + 1); mine.push({ card: pk.card, grade: 0, v: pval(pk.card, 0, u) }); }
    else fail(400, 'Ungültige Karte');
  }
  for (const [id, k] of cnt) { const h = await one(db, 'SELECT n FROM col WHERE uid = ? AND card = ?', u.id, id); if (!h || h.n < k) fail(409, 'Diese Karte hast du nicht (oft genug)'); }
  const b1 = JSON.parse(g.b1), my = mine[0].v + mine[1].v; let b2 = JSON.parse(g.b2), bot = b1.v + b2.v;
  /* Überraschung (Test Admin, Schlüssel 'upset'): Der Bot gewinnt manchmal trotzdem – Einfach 10 %, Mittel 14 %, Schwer 18 %, Pro 22 % der sonst gewonnenen Spiele */
  if (on(u, 'upset') && my > bot && Math.random() < [0, .10, .14, .22, .28][g.lvl]) { // 21.12.2026: Schwer/Pro öfter
    for (let i = 0; i < 40; i++) { const L = POKER[Math.min(4, g.lvl + 1 + (i >> 3))], c = botCard(L, u); if (b1.v + c.v > my) { b2 = c; bot = b1.v + c.v; break; } }
  }
  const result = my > bot ? 'win' : my < bot ? 'lose' : 'draw', reward = result === 'win' ? Math.round(POKER[g.lvl].reward * (1 + abv(await abil(db, u) && u, 'poker') / 100)) : 0;
  // verloren: eine der beiden Karten wird sofort zufällig abgezogen (im selben Datenbank-Schritt – nicht umgehbar durch Schließen)
  const cs = await casOf(db, u), fx = cs ? buffs(cs.bf, 'poker') : null, safe = !!(fx && fx.safe && result === 'lose'), kx = cs ? cs.t.k * fx.pay : 1; // 24.12.2026: Casino-Tree + Items
  const lost = result === 'lose' && !safe && !abv(await abil(db, u) && u, 'nolose') ? mine[Math.random() < .5 ? 0 : 1] : null; // Experte „Unantastbar“
  const e2 = on(u, 'econ2'), st = e2 ? await one(db, 'SELECT c, n FROM pstake WHERE gid = ?', g.id) : null;
  const back = !e2 && on(u, 'pfee') && result !== 'lose' ? POKER_FEE : 0; // Einsatz zurück
  const sBack = st && (result !== 'lose' || safe) ? (result === 'win' ? Math.min(TR_MAX, Math.floor(st.n * PK_X[g.lvl] * kx)) : st.n) : 0; // Wirtschaft 2: Einsatz × Faktor
  const res = { result, my, bot, b2, reward, lost, ...(st ? { stake: st, sBack } : {}) };
  const stmts = [db.prepare('UPDATE poker SET status = ?, p = ?, res = ? WHERE id = ? AND status = ?').bind(lost ? 'paid' : 'done', JSON.stringify(mine), JSON.stringify(res), g.id, 'open')];
  if (reward + back) { await ensureWallet(db, u.id); stmts.push(credit(db, u.id, reward + back)); }
  if (sBack) { await ensureWallet(db, u.id); if (st.c !== 'b') await run(db, 'INSERT OR IGNORE INTO wallet2 (uid) VALUES (?)', u.id); stmts.push(curGetC(db, u, st.c, sBack)); }
  const pc = cs ? casPlay(db, u, cs, { v: st ? st.n * { b: 1, s: 1e6, g: 1e12, d: 1e18 }[st.c] : POKER_FEE, win: result === 'win' ? 2 : result === 'draw' ? .5 : 0, game: 1.5, fx, io: st ? [st.n * BV[st.c], sBack * BV[st.c] + reward] : [POKER_FEE, reward + back] }) : null; if (pc) { stmts.push(pc.st); if (safe) res.safe = 1; }
  if (result === 'win' && on(u, 'g2rew') && Math.random() < [0, .01, .03, .06, .12][g.lvl]) { res.g2pack = 1; stmts.push(g2Packs(db, u, 1)); } // selten ein Gen-2-Pack
  if (lost && lost.g) stmts.push(db.prepare('INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM graded WHERE id = ? AND uid = ? AND status = ?)').bind(lost.g, u.id, 'done'), db.prepare(`UPDATE graded SET status = 'lost' WHERE id = ?`).bind(lost.g));
  else if (lost) stmts.push(...takeN(db, u.id, lost.card, 1));
  await batchOr(db, stmts, 'Das ging gerade nicht – bitte noch mal versuchen');
  if (result === 'win') await xRun(db, u, 'pokerwin', 1);
  if (lost && lost.g) { const sc = JSON.parse(u.showcase || '[]'), key = 'g' + lost.g; if (sc.includes(key)) await run(db, 'UPDATE users SET showcase = ? WHERE id = ?', JSON.stringify(sc.map(v => (v === key ? null : v))), u.id); }
  return { ...res, ...(pc ? { chip: pc.out } : {}), mine, coins: await coinsOf(db, u), ...(lost ? await colRet(db, u, lost.g ? [] : [[lost.card, -1]]) : {}) };
});
route('POST', '/api/casino/poker/forfeit', async ({ db, u, body }) => {
  beta(u, 'casino');
  const g = await one(db, `SELECT * FROM poker WHERE id = ? AND uid = ? AND status = 'owed'`, body.game, u.id); if (!g) fail(409, 'Hier ist nichts abzugeben');
  const mine = JSON.parse(g.p), x = mine[+body.pick]; if (!x) fail(400, 'Wähle eine deiner beiden Karten');
  const stmts = [db.prepare(`UPDATE poker SET status = 'paid' WHERE id = ? AND status = 'owed'`).bind(g.id)];
  if (x.g) stmts.push(db.prepare('INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM graded WHERE id = ? AND uid = ? AND status = ?)').bind(x.g, u.id, 'done'),
    db.prepare(`UPDATE graded SET status = 'lost' WHERE id = ?`).bind(x.g));
  else stmts.push(...takeN(db, u.id, x.card, 1));
  await batchOr(db, stmts, 'Diese Karte hast du nicht mehr – wähle die andere');
  const sc = JSON.parse(u.showcase || '[]'), key = x.g ? 'g' + x.g : x.card;
  if (x.g && sc.includes(key)) await run(db, 'UPDATE users SET showcase = ? WHERE id = ?', JSON.stringify(sc.map(v => (v === key ? null : v))), u.id);
  return { ok: true, lost: x, ...(await colRet(db, u, x.g ? [] : [[x.card, -1]])) };
});

route('GET', '/api/health', async () => ({ ok: true, v: 4 }), true);

/* ---------- Einstieg ---------- */
function cors(req, env) {
  const o = req.headers.get('Origin') || '';
  const extra = String(env.EXTRA_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const ok = ORIGINS.includes(o) || extra.includes(o);
  return ok ? { 'Access-Control-Allow-Origin': o, 'Vary': 'Origin', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Max-Age': '86400' } : { 'Vary': 'Origin' };
}
const json = (status, obj, h) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h } });

/* ====================== 20.12.2026 (Test: Admin + Tester 'jonas', Schlüssel 'econ2') ======================
   Wirtschaft 2: Silber/Gold/Diamant-Freakcoins (die normalen Freakcoins sind jetzt „Bronze“), Händler im Markt,
   Auto-Booster-Öffner (5 Level) und 5 XP-Trees (gegradete Karten einsetzen → Belohnungen, schalten Öffner-Level frei). */
const W2N = { b: 'Bronze', s: 'Silber', g: 'Gold', d: 'Diamant' };
const w2Of = async (db, uid) => { const r = await one(db, 'SELECT s, g, d FROM wallet2 WHERE uid = ?', uid); return r ? { s: r.s, g: r.g, d: r.d } : { s: 0, g: 0, d: 0 }; };
const w2Row = (db, uid) => db.prepare('INSERT OR IGNORE INTO wallet2 (uid) VALUES (?)').bind(uid);
const w2Add = (db, uid, k, n) => db.prepare(`UPDATE wallet2 SET ${k} = ${k} + ? WHERE uid = ?`).bind(n, uid); // k aus fester Liste (s/g/d); minus → CHECK (>= 0) lässt den ganzen Schritt scheitern
const curPay = (db, u, k, n) => k === 'b' ? (FREE(u) ? null : debit(db, u.id, n)) : (FREE(u) ? null : ((u._w2 = true), w2Add(db, u.id, k, -n)));
const curGet = (db, u, k, n) => k === 'b' ? credit(db, u.id, n) : ((u._w2 = true), w2Add(db, u.id, k, n));

/* ---------- Händler: alle 6 Stunden neue Angebote (für alle gleich), Kurse schwanken, Menge begrenzt ---------- */
const TR_MS = 6 * 3600e3, trWin = (t = Date.now()) => Math.floor(t / TR_MS);
const srand = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const TR_T = [ // buy: „gib Kurs × pay, bekomm 1 get“; sonst „gib 1 pay, bekomm Kurs × get“
  { k: 0, pay: 'b', get: 's', buy: true, lo: 950000, hi: 1350000, lim: [2, 5] },
  { k: 1, pay: 's', get: 'b', buy: false, lo: 750000, hi: 1050000, lim: [2, 5] },
  { k: 2, pay: 's', get: 'g', buy: true, lo: 900000, hi: 1300000, lim: [1, 2] },
  { k: 3, pay: 'g', get: 's', buy: false, lo: 700000, hi: 1000000, lim: [1, 2] },
  { k: 4, pay: 'g', get: 'd', buy: true, lo: 900000, hi: 1300000, lim: [1, 1] },
  { k: 5, pay: 'd', get: 'g', buy: false, lo: 700000, hi: 1000000, lim: [1, 1] },
  /* 23.12.2026 (Test, Schlüssel 'trx'): Direktkurse über eine Münze hinweg (Normalkurs 1 : 1 Bio). Etwas schlechter als der Weg über zwei Tausche –
     auch auf Level 5 bringt hin und zurück nie Gewinn. Bronze ↔ Diamant (1 : 1 Trillion) gibt es nicht: Beträge über 9 Billiarden lassen sich nicht mehr exakt rechnen.
     Neue Einträge immer hinten anhängen – sonst ändern sich die gewürfelten Kurse der vorherigen. */
  { k: 6, pay: 'b', get: 'g', buy: true, lo: 1.1e12, hi: 1.4e12, lim: [1, 2], x: 1 },
  { k: 7, pay: 'g', get: 'b', buy: false, lo: 6.8e11, hi: 8.5e11, lim: [1, 2], x: 1 },
  { k: 8, pay: 's', get: 'd', buy: true, lo: 1.1e12, hi: 1.4e12, lim: [1, 2], x: 1 },
  { k: 9, pay: 'd', get: 's', buy: false, lo: 6.8e11, hi: 8.5e11, lim: [1, 2], x: 1 }
];
const TRX_NEED = { 6: [2, 3], 7: [2, 3], 8: [3, 3], 9: [3, 3] }; // nötiger Rang + Level
const TR_MAX = 8e15; // größter Kontostand, der noch exakt gerechnet werden kann
function trOffers(win = trWin()) {
  const r = srand((win * 2654435761) >>> 0); r(); r();
  const extra = [2, 3, 4, 5].sort(() => r() - .5).slice(0, 2).sort();
  return [0, 1, ...extra].map(k => { const t = TR_T[k], rate = Math.round((t.lo + r() * (t.hi - t.lo)) / 1000) * 1000, lim = t.lim[0] + Math.floor(r() * (t.lim[1] - t.lim[0] + 1));
    return { k, pay: { c: t.pay, n: t.buy ? rate : 1 }, get: { c: t.get, n: t.buy ? 1 : rate }, lim }; });
}
/* Angebote an den eigenen Kontostand anpassen: Paketgröße ≈ ein Viertel von dem, was man sich leisten kann (1, 2, 5, 10, 20 …) */
const niceN = x => { if (x < 1) return 1; const p = 10 ** Math.floor(Math.log10(x)), m = x / p; return (m >= 5 ? 5 : m >= 2 ? 2 : 1) * p; };
const trFor = (base, bal) => base.map(o => { const x = Math.min(1000, niceN(Math.floor((bal[o.pay.c] || 0) / o.pay.n) / 4));
  return { ...o, x, pay: { c: o.pay.c, n: o.pay.n * x }, get: { c: o.get.c, n: o.get.n * x } }; });
const balOf = (coins, w2) => ({ b: coins.inf ? 1e9 : coins.c, s: w2.s, g: w2.g, d: w2.d });
/* 20.12.2026 22:10: Händler-Level. Erst für 1.000 Bronze kaufen (= Rang 1, Level 1). Jeder Rang hat 5 Level; alle 5 kaufen → nächster Rang.
   Rang 1: Bronze ↔ Silber · Rang 2: + Silber ↔ Gold · Rang 3: + Gold ↔ Diamant. Rang 1 kostet Silber, Rang 2 Gold, Rang 3 Diamant (bewusst teuer).
   Jedes Level: bessere Kurse (je 2 %), 1 Tausch mehr pro 6 Stunden, größere Pakete. */
/* 20.12.2026 22:50: viel teurer – Level 5 eines Rangs kostet 1 Mio der Rang-Münze; Kaufen 1 Mio Bronze */
/* 20.12.2026 23:40: Level günstiger (50 / 200 / 1.000 / 5.000), Rang-Aufstieg bleibt teuer (2 Mio) */
const TRL_COST = [null, { c: 's', n: [0, 50, 200, 1000, 5000, 500000] }, { c: 'g', n: [0, 50, 200, 1000, 5000, 500000] }, { c: 'd', n: [0, 50, 200, 1000, 5000] }]; // 20.12.2026 23:50: Rang-Aufstieg 500.000 // n[l] = Preis für den Schritt von Level l auf l+1 (bei l = 5: nächster Rang)
const TRL_CAP = [0, 25, 50, 100, 250, 500]; // größtes Paket (× Grundmenge) je Level, × Rang – 20.12.2026 23:35: deutlich größer (vorher 2–50)
const trlOf = async (db, uid) => (await one(db, 'SELECT r, l FROM trlvl WHERE uid = ?', uid)) || { r: 0, l: 0 };
function trlNext(t) {
  if (!t.r) return { c: 'b', n: 1000000, to: { r: 1, l: 1 } };
  if (t.r === 3 && t.l >= 5) return null;
  const C = TRL_COST[t.r]; return { c: C.c, n: C.n[t.l], to: t.l >= 5 ? { r: t.r + 1, l: 1 } : { r: t.r, l: t.l + 1 } };
}
const TR_RANK = { 0: 1, 1: 1, 2: 2, 3: 2, 4: 3, 5: 3 }; // Angebot k → nötiger Rang
const trOk = (k, t) => (TRX_NEED[k] ? t.r > TRX_NEED[k][0] || (t.r === TRX_NEED[k][0] && t.l >= TRX_NEED[k][1]) : TR_RANK[k] <= t.r);
function trForL(base, bal, t, x2, more = 0) { // Angebote passend zu Rang/Level
  /* 21.12.2026 00:05: je Tauschrichtung 2 Angebote – kleines Paket (Schlüssel k × 2) und großes (k × 2 + 1); Tausche je Angebot wieder wie vorher */
  const bonus = 1 - .02 * (t.l - 1), cap = TRL_CAP[t.l] * t.r;
  return base.filter(o => trOk(o.k, t) && (x2 || !TRX_NEED[o.k])).flatMap(o => {
    const buy = o.get.n === 1, pn = buy ? Math.round(o.pay.n * bonus / 1000) * 1000 : o.pay.n, gn = buy ? o.get.n : Math.round(o.get.n * (2 - bonus) / 1000) * 1000;
    const aff = Math.floor((bal[o.pay.c] || 0) / pn);
    const big = Math.max(1, Math.min(TRX_NEED[o.k] ? Math.min(cap, 500) : cap, niceN(aff / 2))), small = Math.max(1, Math.min(Math.max(1, Math.floor(cap / 10)), niceN(aff / 20)));
    return [[0, small], [1, big]].map(([v, x]) => ({ ...o, k: o.k * 2 + v, size: v ? 'big' : 'small', lim: o.lim + 2 * (t.l - 1) + more, x, pay: { c: o.pay.c, n: pn * x }, get: { c: o.get.c, n: gn * x } }));
  });
}
function trOffersAll(win = trWin(), salt = 0) { // alle 6 Angebote, Kurse schwanken wie bisher; salt = Rang/Level → neues Level = neue Angebote
  const r = srand(((win + salt * 7919) * 2654435761) >>> 0); r(); r();
  return TR_T.map(t => { const rate = Math.round((t.lo + r() * (t.hi - t.lo)) / 1000) * 1000, lim = t.lim[0] + Math.floor(r() * (t.lim[1] - t.lim[0] + 1));
    return { k: t.k, pay: { c: t.pay, n: t.buy ? rate : 1 }, get: { c: t.get, n: t.buy ? 1 : rate }, lim }; });
}

/* ---------- XP-Trees ---------- */
/* 20.12.2026 20:40: immer gegradet mit Note ab 9. Leicht/Mittel: normale Karten (unter Promo), Schwer: Promo-Karten, Profi: Spezial-/Design-Karten, Experte: Kronen oder höher */
const XT = [
  { n: 'Leicht', gmin: 9, req: 'rank', rk: [2, 2, 3, 3, 3, 4, 4, 4, 5, 5] },
  { n: 'Mittel', gmin: 9, req: 'rank', rk: [5, 6, 6, 7, 7, 8, 9, 10, 11, 12] },
  { n: 'Schwer', gmin: 9, req: 'promo' },
  { n: 'Profi', gmin: 9, req: 'special' },
  { n: 'Experte', gmin: 10, req: 'crown', gl: [10, 10, 10, 10, 10, 10, 10, 11, 11, 11] } // 20.12.2026 21:30: nur PSA 10, ab Stufe 8 nur ALL WHITE (11)
];
function xReq(T, lvl, card) {
  const b = isFE(card) ? feBase(card) : card, r = RAR_OF(b);
  if (T.req === 'promo') return (r === 'x4' || r === 'x5') && !DES.has(b);
  if (T.req === 'special') return (DES.has(b) && r !== 'u2') || r === 'd1';
  if (T.req === 'crown') return ['k1', 'k2', 'u1', 'u2'].includes(r);
  const k = ORANK[r] || 1; return k >= T.rk[lvl] && k < 13; // 21.12.2026: alte Rang-Skala, damit die Bedingungen gleich bleiben
}
/* 20.12.2026 20:20: statt einmaliger Belohnungen gibt jede Stufe eine dauerhafte passive Fähigkeit (Werte werden addiert) */
const XA = [
  [[['coin', 10]], [['qs', 5]], [['coin', 10]], [['qs', 5]], [['ab', 2]], [['coin', 10]], [['qs', 5]], [['coin', 10]], [['qs', 5]], [['coin', 20]]],
  [[['vit', 10]], [['wheel', 5]], [['vit', 10]], [['task', 25]], [['ab', 3]], [['wheel', 5]], [['vit', 10]], [['task', 25]], [['wheel', 5]], [['vit', 20]]],
  [[['luck', 3]], [['grade', 5]], [['luck', 3]], [['grade', 5]], [['ab', 4]], [['luck', 4]], [['grade', 10]], [['luck', 5]], [['grade', 10]], [['luck', 10]]],
  [[['abspd', 10]], [['gluck', 3]], [['abq', 5]], [['abspd', 10]], [['ab', 5]], [['gluck', 4]], [['abq', 5]], [['abspd', 15]], [['gluck', 5]], [['abq', 10]]],
  /* Experte (20.12.2026 21:25): Spezial-Fähigkeiten statt Prozente */
  [[['crown', 100]], [['tribS', 1]], [['gpack', 10]], [['nolose', 1]], [['ab', 6], ['instant', 1]], [['one', 100]], [['clone', 1]], [['gmin', 9]], [['bonus6', 5]], [['tribK', 1], ['crown', 100]]]
];
const XMAX = new Set(['ab', 'gmin', 'tribS', 'tribK', 'nolose', 'instant', 'clone']);
const abilOfTrees = tr => { const a = {}; XA.forEach((T, t) => T.slice(0, tr[t]).forEach(L => L.forEach(([k, v]) => { a[k] = XMAX.has(k) ? Math.max(a[k] || 0, v) : (a[k] || 0) + v; }))); return a; };
async function abil(db, u) { // nur Admin + Tester (Schlüssel 'econ2'); für alle anderen ohne Datenbank-Zugriff leer
  if (u._ab) return u._ab;
  u._ab = on(u, 'econ2') ? abilOfTrees(await xptOf(db, u.id)) : {};
  const c = await casOf(db, u); if (c && c.op) for (const k of ['vit', 'qs']) if (c.f[k] > 1) u._ab[k] = Math.round(((1 + (u._ab[k] || 0) / 100) * c.f[k] - 1) * 100); // Abzweigung „Schatzkammer“
  return u._ab;
}
const abv = (u, k) => (u && u._ab && u._ab[k]) || 0;
/* m[t] = Stufe; m.u = freigeschaltete Trees (Leicht immer; andere über eine Zeile mit Stufe 0, siehe /api/xpt/unlock) */
const xptOf = async (db, uid) => { const m = [0, 0, 0, 0, 0]; m.u = new Set([0]); for (const r of await all(db, 'SELECT tree, lvl FROM xpt WHERE uid = ?', uid)) if (r.tree >= 0 && r.tree < 5) { m[r.tree] = r.lvl; m.u.add(r.tree); } return m; };

/* ---------- Auto-Öffner ---------- */
const AB = { cap: [10, 50, 150, 400, 1000, 2000], ms: [600000, 216000, 120000, 67500, 36000, 18000], q: [0, .12, .25, .38, .5, .75] };
const aboxLvl = tr => Math.max(1, abilOfTrees(tr).ab || 1); // Level 2–5: Leicht/Mittel/Schwer/Profi Stufe 5, Level 6: Experte Stufe 5
async function aboxKinds(db, u) {
  const L = [{ kind: 'n1', name: 'Gen 1 · Pack', price: PACK10_PRICE / 10, ok: true }, { kind: 'g1', name: 'Gen 1 · Gold-Pack', price: GOLD_PRICE, ok: (await goldState(db, u)).unlocked }];
  L.forEach(k => { k.s = toSilver(u, k.price); });
  for (const g of GEN_BY.values()) { const E = GEN_ECO[g.id]; if (!E || !genSee(u, g)) continue;
    const cr = await genOpen(db, u, E);
    L.push({ kind: 'n' + g.id, name: `Gen ${g.id} · Pack`, price: E.buy, s: toSilver(u, E.buy), ok: cr }, { kind: 'g' + g.id, name: `Gen ${g.id} · Gold-Pack`, price: E.gold, s: toSilver(u, E.gold), ok: cr && (await genGold(db, u, g)).unlocked }); }
  return L;
}
function goldRoll1() {
  const ids = [...Array(5)].map(() => cardOf(pick(GOLD_SLOT))), L = 4;
  if (Math.random() < GOLD_ODDS.crown) ids[L] = cardOf(Math.random() < .5 ? 'k1' : 'k2');
  else if (Math.random() < GOLD_ODDS.promo) ids[L] = cardOf('x4');
  else if (Math.random() < GOLD_ODDS.xmas) ids[L] = cardOf('x5');
  else if (Math.random() < GOLD_ODDS.x3) ids[L] = cardOf('x3');
  else if (Math.random() < GOLD_ODDS.gold) ids[L] = cardOf('s5');
  return { god: false, ids };
}
function aboxRoll(u, kind, q) {
  const gid = +kind.slice(1), gold = kind[0] === 'g', g = gid === 1 ? null : GEN_BY.get(gid);
  const r = gid === 1 ? (gold ? goldRoll1() : roll(u)) : ecoRoll(g, GEN_ECO[gid], gold);
  const common = () => (gid === 1 ? cardOf('p1') : genCard(g, 'p1'));
  r.ids = r.ids.map(id => (limCap(id) > 0 || (rankOf(id) > 1 && Math.random() >= q)) ? common() : id); // Level: nur ein Teil der guten Karten bleibt; 1-von-X nie
  return r;
}
const aboxOut = (b, now = Date.now()) => b ? { kind: b.kind, lvl: b.lvl, n: b.n, done: b.done, t0: b.t0, per: b.per, ends: b.t0 + b.n * b.per, ready: now >= b.t0 + b.n * b.per } : null;
const topSort = (a, b) => rankOf(b.id) - rankOf(a.id) || cardVal(b.id) - cardVal(a.id) || b.nw - a.nw;

/* Experte: Tagesgaben (Silber, Kronen-Karte) – werden beim Öffnen des Spiels gutgeschrieben, einmal pro Tag (Berlin) */
const xDayUse = async (db, uid, k) => { const r = await db.prepare('INSERT INTO xday (uid, k, day) VALUES (?, ?, ?) ON CONFLICT (uid, k) DO UPDATE SET day = excluded.day WHERE day != excluded.day').bind(uid, k, berlinDay()).run(); return !!(r.meta && r.meta.changes); };
const xDayFree = async (db, uid, k) => { const r = await one(db, 'SELECT day FROM xday WHERE uid = ? AND k = ?', uid, k); return !r || r.day !== berlinDay(); };
async function xpDaily(db, u, ab) {
  const got = [];
  if (ab.tribS && await xDayUse(db, u.id, 'tribS')) { await run(db, 'INSERT OR IGNORE INTO wallet2 (uid) VALUES (?)', u.id); await w2Add(db, u.id, 's', 1).run(); got.push({ k: 'tribS', n: 1 }); }
  if (ab.tribK && await xDayUse(db, u.id, 'tribK')) { const id = cardOf(Math.random() < .5 ? 'k1' : 'k2');
    await db.batch([db.prepare('INSERT INTO col (uid, card, n) VALUES (?, ?, 1) ON CONFLICT (uid, card) DO UPDATE SET n = n + 1').bind(u.id, id), db.prepare('INSERT OR IGNORE INTO firstpull (uid, card, t) VALUES (?, ?, ?)').bind(u.id, id, Date.now())]);
    got.push({ k: 'tribK', id }); }
  return got;
}
async function econState(db, u, full = false) { // full: auch die Pack-Auswahl des Auto-Öffners (braucht mehr Abfragen)
  const now = Date.now(), win = trWin(now), [w2, coins, tr, used, b, lvRow, tl] = await Promise.all([w2Of(db, u.id), coinsOf(db, u), xptOf(db, u.id), all(db, 'SELECT k, n FROM tradeuse WHERE uid = ? AND win = ?', u.id, win), one(db, 'SELECT * FROM abox WHERE uid = ?', u.id), lvRowOf(db, u.id), trlOf(db, u.id)]);
  const ab0 = abilOfTrees(tr), daily = (ab0.tribS || ab0.tribK) ? await xpDaily(db, u, ab0) : [], inst = ab0.instant ? await xDayFree(db, u.id, 'inst') : false;
  const cs = await casOf(db, u), cf = (cs || { f: brOf() }).f; // Abzweigungen „Kartenfabrik“ und „Pfandhaus“
  if (cf.zi && coins.c > 0 && await xDayUse(db, u.id, 'zins')) { const n = Math.floor(Math.min(coins.c * cf.zi / 100, ziCap(cs.lvl))); if (n > 0) { await creditC(db, u.id, n).run(); coins.c = Math.min(TR_MAX, coins.c + n); daily.push({ k: 'zins', n }); } }
  const um = new Map(used.map(r => [r.k, r.n])), lvl = aboxLvl(tr), ab = ab0, per = Math.max(50, Math.round(AB.ms[lvl - 1] * (1 - Math.min(60, ab.abspd || 0) / 100) / cf.spd)), q = Math.min(1, AB.q[lvl - 1] + (ab.abq || 0) / 100 + cf.q / 100);
  return { w2: daily.some(d => d.k === 'tribS') ? await w2Of(db, u.id) : w2, coins, names: W2N, now, daily,
    trader: { win, ends: (win + 1) * TR_MS, lvl: tl, next: trlNext(tl), reset: on(u, 'trreset'), offers: tl.r ? trForL(trOffersAll(win, tl.r * 5 + tl.l), balOf(coins, w2), tl, on(u, 'trx'), cf.tr).map(o => ({ ...o, used: um.get(o.k) || 0 })) : [], ...(on(u, 'trx') ? { locked: TR_T.filter(o => !trOk(o.k, tl)).map(o => ({ pay: o.pay, get: o.get, need: TRX_NEED[o.k] || [TR_RANK[o.k], 1] })) } : {}) },
    abox: { lvl, cap: AB.cap[lvl - 1] * cf.cap, ...(cf.cap > 1 || cf.spd > 1 ? { fab: cf } : {}), per, q, levels: AB, instant: inst, ...(full ? { kinds: await aboxKinds(db, u) } : {}), run: aboxOut(b, now) },
    abil: ab, level: lvInfo(lvRow, tr), openCost: XT_OPEN, trees: XT.map((t, i) => ({ i, n: t.n, gmin: t.gmin, gl: t.gl || null, req: t.req, lvl: tr[i], rk: t.rk || null, ab: XA[i], co: XC[i], open: tr.u.has(i), canOpen: !tr.u.has(i) && tr.u.has(i - 1) && tr[i - 1] >= 10 })) };
}
route('POST', '/api/trader/level', async ({ db, u }) => { // Händler kaufen / nächstes Level
  beta(u, 'econ2');
  const t = await trlOf(db, u.id), nx = trlNext(t); if (!nx) fail(409, 'Der Händler ist schon auf dem höchsten Rang');
  const what = `Das kostet ${nx.n.toLocaleString('de-DE')} ${W2N[nx.c]}`;
  if (nx.c === 'b' && !FREE(u)) await needCoins(db, u, nx.n, what);
  await ensureWallet(db, u.id); if (nx.c !== 'b') await run(db, 'INSERT OR IGNORE INTO wallet2 (uid) VALUES (?)', u.id);
  const pay = curPay(db, u, nx.c, nx.n);
  try { await db.batch([
    t.r ? db.prepare('UPDATE trlvl SET r = ?, l = ? WHERE uid = ? AND r = ? AND l = ?').bind(nx.to.r, nx.to.l, u.id, t.r, t.l) : db.prepare('INSERT INTO trlvl (uid, r, l) VALUES (?, 1, 1)').bind(u.id),
    db.prepare('INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM trlvl WHERE uid = ? AND r = ? AND l = ?)').bind(u.id, nx.to.r, nx.to.l),
    db.prepare('DELETE FROM tradeuse WHERE uid = ?').bind(u.id), // 20.12.2026 22:50: neues Level → Tausche wieder voll
    ...(pay ? [pay] : [])]); }
  catch (e) { const m = String(e && e.message); if (/x = 0/.test(m) || /UNIQUE/.test(m)) fail(409, 'Das hat sich gerade geändert – bitte nochmal'); if (/CHECK/.test(m)) fail(409, `Nicht genug ${W2N[nx.c]} – ${what}`); throw e; }
  return { ...(await econState(db, u)), up: nx.to };
});
/* 21.12.2026 (Test Admin + Tester, Schlüssel 'trreset'): Promo (Roségold) oder höher mit PSA 10 beim Händler abgeben → alle Tausche wieder voll */
route('POST', '/api/trader/reset', async ({ db, u, body }) => {
  beta(u, 'econ2'); beta(u, 'trreset');
  const t = await trlOf(db, u.id); if (!t.r) fail(409, 'Kauf zuerst den Händler');
  const g = await one(db, `SELECT id, card, grade FROM graded WHERE id = ? AND uid = ? AND status = 'done' AND ready <= ?`, +(body && body.g), u.id, Date.now());
  if (!g || g.grade < 10) fail(409, 'Dafür brauchst du eine gegradete Karte mit PSA 10');
  if (rankOf(g.card) < RANK.x4) fail(409, 'Nur Promo-Karten (Roségold) oder seltener');
  if (JSON.parse(u.showcase || '[]').includes('g' + g.id)) fail(409, 'Die Karte liegt in deiner Vitrine – erst rausnehmen');
  try { await db.batch([
    db.prepare(`UPDATE graded SET status = 'lost' WHERE id = ? AND uid = ? AND status = 'done'`).bind(g.id, u.id),
    db.prepare('INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM graded WHERE id = ? AND uid = ? AND status = ?)').bind(g.id, u.id, 'lost'),
    db.prepare('DELETE FROM tradeuse WHERE uid = ?').bind(u.id)]); }
  catch (e) { if (/x = 0/.test(String(e && e.message))) fail(409, 'Das hat sich gerade geändert – bitte nochmal'); throw e; }
  return { ...(await econState(db, u)), reset: true };
});
route('GET', '/api/econ', async ({ db, u, url }) => { beta(u, 'econ2'); return econState(db, u, url.searchParams.get('full') === '1'); });

route('POST', '/api/trader', async ({ db, u, body }) => {
  beta(u, 'econ2');
  const win = trWin(), [coins0, w20, tl] = await Promise.all([coinsOf(db, u), w2Of(db, u.id), trlOf(db, u.id)]);
  if (!tl.r) fail(409, 'Kauf zuerst den Händler (1 Mio Bronze)');
  const o = trForL(trOffersAll(win, tl.r * 5 + tl.l), balOf(coins0, w20), tl, on(u, 'trx'), ((await casOf(db, u)) || { f: { tr: 0 } }).f.tr).find(x => x.k === +body.k); if (!o) fail(409, 'Dieses Angebot gibt es für deinen Rang (noch) nicht');
  if (body.x != null && +body.x !== o.x) fail(409, 'Das Angebot hat sich gerade angepasst – bitte nochmal schauen');
  const pay = o.pay.n, get = o.get.n;
  if (!(o.get.c === 'b' && coins0.inf) && (o.get.c === 'b' ? coins0.c : w20[o.get.c]) + get > TR_MAX) fail(409, `Mehr ${W2N[o.get.c]} passt nicht auf dein Konto`);
  if (o.pay.c === 'b' && !FREE(u)) await needCoins(db, u, pay, `Dafür brauchst du ${pay.toLocaleString('de-DE')} Bronze`);
  await ensureWallet(db, u.id); await run(db, 'INSERT OR IGNORE INTO wallet2 (uid) VALUES (?)', u.id);
  const p = curPay(db, u, o.pay.c, pay);
  try { await db.batch([
    db.prepare('INSERT INTO tradeuse (uid, win, k, n) VALUES (?, ?, ?, 1) ON CONFLICT (uid, win, k) DO UPDATE SET n = n + 1').bind(u.id, win, o.k),
    db.prepare('INSERT INTO guard (x) SELECT 1 WHERE (SELECT n FROM tradeuse WHERE uid = ? AND win = ? AND k = ?) > ?').bind(u.id, win, o.k, o.lim),
    ...(p ? [p] : []), curGet(db, u, o.get.c, get)]); }
  catch (e) { const m = String(e && e.message); if (/CHECK/.test(m)) fail(409, /x = 0/.test(m) ? 'So oft geht dieses Angebot in diesem Zeitraum nicht mehr' : `Nicht genug ${W2N[o.pay.c]}`); throw e; }
  return { ...(await econState(db, u)), done: { pay: { c: o.pay.c, n: pay }, get: { c: o.get.c, n: get } } };
});

route('POST', '/api/abox/fill', async ({ db, u, body }) => {
  beta(u, 'econ2');
  const st = await econState(db, u, true), A = st.abox;
  if (A.run) fail(409, 'Im Automaten liegen noch Packs – erst abholen');
  const k = A.kinds.find(x => x.kind === String(body.kind)); if (!k) fail(400, 'Dieses Pack gibt es nicht'); if (!k.ok) fail(403, 'Dieses Pack hast du noch nicht freigeschaltet');
  const n = Math.max(1, Math.min(A.cap, +body.n | 0)), sv = k.s * n, cost = sv ? 0 : k.price * n, what = `${n} × ${k.name} kosten ${sv ? `${sv} Silber` : `${cost.toLocaleString('de-DE')} Freakcoins`}`;
  if (!FREE(u) && cost) await needCoins(db, u, cost, what);
  await ensureWallet(db, u.id); const svSt = await silverStmt(db, u, sv, what);
  try { await db.batch([...(FREE(u) || !cost ? [] : [debit(db, u.id, cost)]), ...(svSt ? [svSt] : []),
    db.prepare('INSERT INTO abox (uid, kind, lvl, n, done, t0, per, top, got, nw) VALUES (?, ?, ?, ?, 0, ?, ?, ?, 0, 0)').bind(u.id, k.kind, A.lvl, n, Date.now(), A.per, '[]')]); }
  catch (e) { if (lowCoins(e) || /CHECK/.test(String(e && e.message))) fail(409, what); if (/UNIQUE|PRIMARY/.test(String(e && e.message))) fail(409, 'Im Automaten liegen noch Packs'); throw e; }
  return { ...(await econState(db, u, true)), paid: cost, silver: sv };
});

route('POST', '/api/abox/collect', async ({ db, u, body }) => {
  beta(u, 'econ2');
  const b = await one(db, 'SELECT * FROM abox WHERE uid = ?', u.id); if (!b) fail(409, 'Der Automat ist leer');
  const now = Date.now(); let quick = false, add = []; // 20.12.2026 23:35: Admin-Test „sofort fertig“ entfernt
  if (!quick && body && body.instant && b.done === 0 && now < b.t0 + b.n * b.per) { // Experte „Zeitdieb“: 1× am Tag sofort fertig
    if (!abilOfTrees(await xptOf(db, u.id)).instant) fail(403, 'Diese Fähigkeit hast du noch nicht');
    if (!(await xDayUse(db, u.id, 'inst'))) fail(409, 'Heute schon benutzt'); quick = true; }
  if (!quick && now < b.t0 + b.n * b.per && b.done === 0) fail(409, 'Der Automat ist noch nicht fertig');
  const cs = await casOf(db, u), cf = cs ? cs.f : brOf(), k = Math.min(cf.cap > 1 ? 300 : 50, b.n - b.done); // Kartenfabrik: größere Portionen (bis 20.000 Packs)
  if (k > 0) {
    const c = await db.prepare('UPDATE abox SET done = done + ? WHERE uid = ? AND done = ?').bind(k, u.id, b.done).run();
    if (!c.meta || !c.meta.changes) fail(409, 'Wird schon geöffnet – kurz warten');
    const tq = Math.min(1, (AB.q[b.lvl - 1] ?? 0) + abv({ _ab: abilOfTrees(await xptOf(db, u.id)) }, 'abq') / 100 + cf.q / 100);
    const rolls = [...Array(k)].map(() => aboxRoll(u, b.kind, tq));
    if (cf.lk > 1) for (const x of rolls) { const L = x.ids.length - 1; for (let i = 1; i < cf.lk; i++) { const a = aboxRoll(u, b.kind, tq).ids, z = a[a.length - 1]; if (rankOf(z) > rankOf(x.ids[L])) x.ids[L] = z; } }
    if (cf.bulk && !(body && body.bulk === false)) { // letzte Stufe: doppelte ◆-Karten gehen direkt ins Premium-Rad, je eine bleibt
      const isP = id => /^p[1-4]$/.test(RAR_OF(id)) && !isFE(id), have = await ownedSet(db, u.id, rolls.flatMap(x => x.ids.filter(isP))); let sum = 0;
      for (const x of rolls) x.ids = x.ids.filter(id => { if (!isP(id)) return true; if (!have.has(id)) { have.add(id); return true; } sum += rankOf(id) * g2x(u, id); return false; });
      if (sum) await casRun(db, u, 'ab = ab + ?', sum);
    }
    let r; try { r = await finishPacks(db, u, k, rolls, [], [], { kind: b.kind, noEp: true }); }
    catch (e) { await run(db, 'UPDATE abox SET done = done - ? WHERE uid = ?', k, u.id); throw e; }
    const pulls = r.packs.flatMap(p => p.pulls), nw = pulls.filter(p => p.isNew).length;
    const top = [...JSON.parse(b.top || '[]'), ...pulls.map(p => ({ id: p.id, nw: p.isNew ? 1 : 0 }))].sort(topSort).slice(0, 20);
    await run(db, 'UPDATE abox SET top = ?, got = got + ?, nw = nw + ? WHERE uid = ?', JSON.stringify(top), pulls.length, nw, u.id);
    add = pulls.map(p => [p.id, 1]); if (b.done + k < b.n) return { fin: false, done: b.done + k, n: b.n, me: r.me, pc: r.pc, coins: r.coins, ...(u._cd ? await colRet(db, u, add) : {}) };
    b.top = JSON.stringify(top); b.got += pulls.length; b.nw += nw;
  }
  await run(db, 'DELETE FROM abox WHERE uid = ?', u.id);
  let bulk = null; // ein Dreh am Premium-Rad für den ganzen Bulk
  if (cs) { const s = await one(db, 'SELECT ab FROM cas WHERE uid = ?', u.id), sum = s ? Math.round(s.ab) : 0; if (sum > 0) { await abil(db, u); const mult = luckPick(wheelList(PWHEEL, skF(u, cs.wsk)), cs.t.l, x => x), win = Math.min(TR_MAX, Math.round(sum * mult * (1 + abv(u, 'wheel') / 100) * cs.t.w)); await ensureWallet(db, u.id);
    await db.batch([db.prepare('UPDATE cas SET ab = 0 WHERE uid = ?').bind(u.id), ...(win ? [creditC(db, u.id, win)] : [])]); bulk = { sum, mult, win }; } }
  const top = JSON.parse(b.top || '[]'), clone = !!abilOfTrees(await xptOf(db, u.id)).clone; // Experte „Klon-Maschine“: die besten 20 doppelt
  if (clone && top.length) { const m = new Map(); top.forEach(x => m.set(x.id, (m.get(x.id) || 0) + 1)); await db.batch([...m].map(([id, k]) => db.prepare('INSERT INTO col (uid, card, n) VALUES (?, ?, ?) ON CONFLICT (uid, card) DO UPDATE SET n = n + excluded.n').bind(u.id, id, k))); add.push(...m); }
  const ae = cs ? Math.round(epPacks(b.n, b.kind[0] === 'g') * cs.t.e * cs.f.e2) : 0; if (ae) await casEp(db, u, ae).run();
  return { fin: true, ...(ae ? { chip: epOut(cs, ae) } : {}), ...(bulk ? { bulk } : {}), n: b.n, kind: b.kind, top, got: b.got + (clone ? top.length : 0), nw: b.nw, clone, ...(await colRet(db, u, add)), ...(await econState(db, u)) };
});

route('POST', '/api/xpt/unlock', async ({ db, u, body }) => { // nächsten Tree freischalten: vorheriger fertig + 1 Skillpunkt + PSA 10
  beta(u, 'econ2');
  const t = +body.tree, T = XT[t]; if (!T || t < 1) fail(400, 'Diesen Tree gibt es nicht');
  const tr = await xptOf(db, u.id); if (tr.u.has(t)) fail(409, `${T.n} ist schon frei`);
  if (!tr.u.has(t - 1) || tr[t - 1] < 10) fail(409, `Erst ${XT[t - 1].n} fertig machen (10/10)`);
  const LI = lvInfo(await lvRowOf(db, u.id), tr); if (LI.pts < XT_OPEN) fail(409, 'Dafür brauchst du 1 Skillpunkt');
  const g = await one(db, `SELECT id, card, grade FROM graded WHERE id = ? AND uid = ? AND status = 'done' AND ready <= ?`, +body.g, u.id, Date.now());
  if (!g || g.grade < 10) fail(409, 'Dafür brauchst du eine gegradete Karte mit PSA 10');
  if (JSON.parse(u.showcase || '[]').includes('g' + g.id)) fail(409, 'Die Karte liegt in deiner Vitrine – erst rausnehmen');
  try { await db.batch([
    db.prepare(`UPDATE graded SET status = 'lost' WHERE id = ? AND uid = ? AND status = 'done'`).bind(g.id, u.id),
    db.prepare('INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM graded WHERE id = ? AND uid = ? AND status = ?)').bind(g.id, u.id, 'lost'),
    db.prepare('INSERT INTO xpt (uid, tree, lvl) VALUES (?, ?, 0)').bind(u.id, t)]); }
  catch (e) { if (/x = 0|UNIQUE/.test(String(e && e.message))) fail(409, 'Das hat sich gerade geändert – bitte nochmal'); throw e; }
  return { ...(await econState(db, u)), opened: t };
});
route('POST', '/api/xpt', async ({ db, u, body }) => {
  beta(u, 'econ2');
  const t = +body.tree, T = XT[t]; if (!T) fail(400, 'Diesen Tree gibt es nicht');
  const tr = await xptOf(db, u.id), lvl = tr[t]; if (lvl >= 10) fail(409, `${T.n} ist schon fertig`);
  if (!tr.u.has(t)) fail(409, `${T.n} ist noch gesperrt – erst freischalten`);
  const LI = lvInfo(await lvRowOf(db, u.id), tr), cost = XC[t][lvl];
  if (LI.pts < cost) fail(409, `Dafür brauchst du ${cost} Skillpunkt${cost > 1 ? 'e' : ''} – du hast ${Math.max(0, LI.pts)}. Pro Level gibt es 1 Punkt.`);
  const g = await one(db, `SELECT id, card, grade FROM graded WHERE id = ? AND uid = ? AND status = 'done' AND ready <= ?`, +body.g, u.id, Date.now());
  if (!g) fail(409, 'Diese gegradete Karte hast du nicht (oder sie ist gerade auf dem Markt)');
  if (JSON.parse(u.showcase || '[]').includes('g' + g.id)) fail(409, 'Die Karte liegt in deiner Vitrine – erst rausnehmen');
  const gNeed = T.gl ? T.gl[lvl] : T.gmin, gb = isFE(g.card) ? feBase(g.card) : g.card;
  const gOk = g.grade >= gNeed || (gNeed >= 11 && g.grade >= 10 && ['u1', 'u2'].includes(RAR_OF(gb))); // Stufe 8–10: ALL WHITE oder 1-von-1-Karte mit 10
  if (!xReq(T, lvl, g.card) || !gOk) fail(409, `Diese Karte passt nicht für ${T.n} Stufe ${lvl + 1} (${gNeed >= 11 ? 'nur ALL WHITE oder 1-von-1-Karte mit 10' : gNeed >= 10 ? 'nur Note 10' : `Note ab ${gNeed}`}${T.req === 'promo' ? ', nur Promo-Karten' : T.req === 'special' ? ', nur Spezial-/Design-Karten' : T.req === 'crown' ? ', nur Kronen oder höher' : ''})`);
  const st = [];
  try { await db.batch([
    db.prepare(`UPDATE graded SET status = 'lost' WHERE id = ? AND uid = ? AND status = 'done'`).bind(g.id, u.id),
    db.prepare('INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM graded WHERE id = ? AND uid = ? AND status = ?)').bind(g.id, u.id, 'lost'),
    db.prepare('INSERT INTO xpt (uid, tree, lvl) VALUES (?, ?, 1) ON CONFLICT (uid, tree) DO UPDATE SET lvl = lvl + 1').bind(u.id, t),
    db.prepare('INSERT INTO guard (x) SELECT 1 WHERE (SELECT lvl FROM xpt WHERE uid = ? AND tree = ?) != ?').bind(u.id, t, lvl + 1),
    ...st]); }
  catch (e) { if (/x = 0/.test(String(e && e.message))) fail(409, 'Das hat sich gerade geändert – bitte nochmal'); throw e; }
  const ga = XA[t][lvl]; u._ab = null;
  return { ...(await econState(db, u)), got: ga, tree: t, lvl: lvl + 1, unlocked: (ga.find(x => x[0] === 'ab') || [0, 0])[1] };
});

/* ===== 20.12.2026 22:00: Spieler-Level (Test Admin + Tester, Schlüssel 'econ2') =====
   XP kommen aus Zählern, die es schon gibt (keine zusätzlichen Schreibzugriffe): geöffnete Packs, God Packs, Markt-Verkäufe,
   Tausche, gegradete Karten, Clan-Spenden. Dadurch zählen auch alle bisher gezogenen Packs. Pro Level 1 Skillpunkt. */
const LV_MAX = 300;
const lvNeed = L => (L <= 1 ? 0 : Math.round(0.36 * Math.pow(L - 1, 3.4) + 25 * (L - 1))); // gesamte XP für Level L (10 XP je Pack: Level 30 ≈ 3.400 Packs, Level 75 ≈ 81.000)
const XP_W = { opened: 10, god: 200, sales: 30, trades: 30, graded: 20, donated: 5 };
const XP_SQL = `SELECT u.id, u.name, u.opened * ${XP_W.opened} + u.god * ${XP_W.god} + COALESCE(s.sales, 0) * ${XP_W.sales} + COALESCE(s.donated, 0) * ${XP_W.donated}
  + COALESCE(t.trades, 0) * ${XP_W.trades} + ${GCNT} * ${XP_W.graded} + COALESCE(xb.n, 0) AS xp, COALESCE(l.fr, '') AS fr, COALESCE(l.rl, 0) AS rl
  , ${GNEW} AS gx FROM users u LEFT JOIN ustat s ON s.uid = u.id LEFT JOIN stats t ON t.uid = u.id LEFT JOIN ulvl l ON l.uid = u.id LEFT JOIN xpb xb ON xb.uid = u.id`;
/* Rahmen fürs Profilbild: gute Rahmen sind absichtlich sehr schwer */
/* 20.12.2026 22:15: nur alle 25 Level ein neuer Rahmen; wer unter die Grenze fällt, bekommt automatisch wieder den besten erlaubten */
const isCF = fr => !!fr && fr.startsWith('fr:') && Object.hasOwn(CSK, fr); // Rahmen aus dem Chip-Automaten (Besitz wird beim Anlegen geprüft)
const FRAMES = [['pappe', 'Pappe', 1], ['holz', 'Holz', 25], ['stein', 'Stein', 50], ['bronze', 'Bronze', 75], ['silber', 'Silber', 100], ['gold', 'Gold', 125],
  ['rose', 'Roségold', 150], ['platin', 'Platin', 175], ['saphir', 'Saphir', 200], ['diamant', 'Diamant', 225], ['galaxy', 'Galaxy', 250], ['obsidian', 'Obsidian', 275], ['blackhole', 'Black Hole', 300]];
/* Skillpunkte je Stufe: normale Fähigkeiten 1, besondere (Auto-Öffner-Stufe, letzte Stufe, Experte) 2 oder mehr */
/* 20.12.2026 22:10: deutlich teurer, je besser der Tree desto mehr (zusammen 276 Punkte – man muss sich entscheiden) */
const XT_OPEN = 1; // 20.12.2026 22:15: Trees nacheinander – nächster Tree erst, wenn der vorige fertig ist; Freischalten kostet 1 Skillpunkt + eine Karte mit PSA 10 (oder ALL WHITE)
const XC = [[1, 1, 1, 2, 3, 2, 2, 2, 3, 4], [2, 2, 3, 3, 4, 3, 3, 4, 4, 6], [3, 3, 4, 4, 6, 4, 5, 5, 6, 8], [4, 4, 5, 5, 8, 6, 6, 7, 8, 10], [6, 7, 8, 9, 12, 10, 12, 12, 14, 20]];
/* Alle 10 Level: Packs (Gen 1), ab 20 Gratis-Goldpacks und Gen-2-Packs */
const lvRew = L => ({ p1: L, g: L >= 20 ? L / 10 - 1 : 0, p2: L >= 20 ? Math.floor(L / 20) * 5 : 0 });
const frOk = (fr, lv) => (isCF(fr) ? fr : FRAMES.find(f => f[0] === fr && f[2] <= lv) ? fr : FRAMES.filter(f => f[2] <= lv).pop()[0]); // zu hoher Rahmen → bester erlaubter
function lvOf(xp) { let L = 1; while (L < LV_MAX && xp >= lvNeed(L + 1)) L++; return L; }
/* 20.12.2026 23:30: XP-Zählung (u. a. alle gegradeten Karten) las je Aufruf ~1.700 Zeilen → XP 2 Min. pro Spieler merken; Rahmen/Belohnung immer frisch (1 Zeile) */
const XP_CACHE = new Map();
async function lvRowOf(db, uid, fresh = false) {
  const c = XP_CACHE.get(uid);
  if (!fresh && c && Date.now() - c.t < 120000) { const l = await one(db, 'SELECT fr, rl FROM ulvl WHERE uid = ?', uid); return { xp: c.xp, fr: l ? l.fr : '', rl: l ? l.rl : 0 }; }
  const r = (await one(db, `${XP_SQL} WHERE u.id = ?`, uid)) || { xp: 0, fr: '', rl: 0 };
  if (r.gx > 60) await run(db, 'INSERT INTO gcnt (uid, n, id) SELECT uid, COUNT(*), MAX(id) FROM graded WHERE uid = ? GROUP BY uid ON CONFLICT (uid) DO UPDATE SET n = excluded.n, id = excluded.id', uid); // neu zählen (auch Verkaufte fallen dann raus)
  XP_CACHE.set(uid, { t: Date.now(), xp: r.xp }); if (XP_CACHE.size > 500) XP_CACHE.delete(XP_CACHE.keys().next().value);
  return r;
}
function lvInfo(r, tr) {
  const lv = lvOf(r.xp), spent = XC.reduce((a, c, t) => a + c.slice(0, tr[t]).reduce((x, y) => x + y, 0), 0) + (tr.u ? tr.u.size - 1 : 0) * XT_OPEN; // + 1 Punkt je freigeschaltetem Tree
  const fr = frOk(r.fr, lv), open = [];
  for (let L = (Math.floor(r.rl / 10) + 1) * 10; L <= lv; L += 10) open.push(L);
  const nx = (Math.floor(lv / 10) + 1) * 10;
  return { lv, xp: r.xp, cur: lvNeed(lv), next: lv < LV_MAX ? lvNeed(lv + 1) : null, pts: lv - spent, spent, fr, frames: FRAMES, w: XP_W, max: LV_MAX,
    open: open.map(L => ({ L, ...lvRew(L) })), nextRew: nx <= LV_MAX ? { L: nx, xp: lvNeed(nx), ...lvRew(nx) } : null };
}
let LV_ALL = null;
route('GET', '/api/levels', async ({ db, u }) => { // alle Spieler: Level + Rahmen (2 Min. gemerkt, eine Abfrage für alle)
  beta(u, 'econ2');
  /* 21.12.2026: über alle Server-Instanzen gemerkt (meta, 1 Zeile) – vorher rechnete jede Instanz neu (~2.800 Zeilen je Mal) */
  if (!LV_ALL || Date.now() - LV_ALL.t > 600000) {
    const m = await one(db, "SELECT v FROM meta WHERE k = 'lvall'"); let c = null; try { c = m && JSON.parse(m.v); } catch { c = null; }
    if (c && Date.now() - c.t < 600000) LV_ALL = c;
    else { LV_ALL = { t: Date.now(), m: Object.fromEntries((await all(db, XP_SQL)).map(r => [r.name, [lvOf(r.xp), frOk(r.fr, lvOf(r.xp))]])) };
      await run(db, "INSERT INTO meta (k, v) VALUES ('lvall', ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v", JSON.stringify(LV_ALL)); }
  }
  if (!on(u, 'cskin')) { if (!LV_ALL.o) { LV_ALL.o = Object.fromEntries(Object.entries(LV_ALL.m).map(([k, x]) => [k, isCF(x[1]) ? [x[0], frOk('', x[0])] : x])); } return { L: LV_ALL.o }; } // noch im Test: die anderen sehen den besten Level-Rahmen
  return { L: LV_ALL.m };
});
route('POST', '/api/level/claim', async ({ db, u }) => {
  beta(u, 'econ2');
  const r = await lvRowOf(db, u.id, true), I = lvInfo(r, await xptOf(db, u.id));
  if (!I.open.length) fail(409, 'Gerade keine Level-Belohnung offen');
  const top = I.open[I.open.length - 1].L, sum = I.open.reduce((a, x) => ({ p1: a.p1 + x.p1, g: a.g + x.g, p2: a.p2 + x.p2 }), { p1: 0, g: 0, p2: 0 });
  const q = await db.prepare('INSERT INTO ulvl (uid, rl) VALUES (?, ?) ON CONFLICT (uid) DO UPDATE SET rl = excluded.rl WHERE rl = ?').bind(u.id, top, r.rl).run();
  if (!q.meta || !q.meta.changes) fail(409, 'Schon abgeholt');
  await db.batch([db.prepare('UPDATE users SET bonus = bonus + ? WHERE id = ?').bind(sum.p1, u.id),
    ...(sum.g ? [db.prepare('INSERT INTO gfree (uid, n) VALUES (?, ?) ON CONFLICT (uid) DO UPDATE SET n = n + excluded.n').bind(u.id, sum.g)] : []),
    ...(sum.p2 ? [g2Packs(db, u, sum.p2)] : [])]);
  u.bonus += sum.p1;
  return { got: sum, ...(await econState(db, u)) };
});
route('POST', '/api/level/frame', async ({ db, u, body }) => {
  beta(u, 'econ2'); const cf = String(body.fr || '');
  if (isCF(cf)) { beta(u, 'cskin'); if (!(await casOf(db, u)).own.includes(cf)) fail(403, 'Diesen Rahmen hast du noch nicht'); await run(db, 'INSERT INTO ulvl (uid, fr) VALUES (?, ?) ON CONFLICT (uid) DO UPDATE SET fr = excluded.fr', u.id, cf); if (LV_ALL && LV_ALL.m[u.name]) { LV_ALL.m[u.name][1] = cf; LV_ALL.o = null; } return { fr: cf }; }
  const f = FRAMES.find(x => x[0] === String(body.fr || '')); if (!f) fail(400, 'Diesen Rahmen gibt es nicht');
  const r = await lvRowOf(db, u.id); if (lvOf(r.xp) < f[2]) fail(409, `${f[1]} gibt es erst ab Level ${f[2]}`);
  await run(db, 'INSERT INTO ulvl (uid, fr) VALUES (?, ?) ON CONFLICT (uid) DO UPDATE SET fr = excluded.fr', u.id, f[0]);
  if (LV_ALL && LV_ALL.m[u.name]) { LV_ALL.m[u.name][1] = f[0]; LV_ALL.o = null; }
  return { fr: f[0] };
});

/* ============ 24.12.2026: Slot-Chips, Items, Casino-Tree (Schlüssel 'chip', für alle) – Daten in chip.js ============
   Je Casino-Spiel kommt genau eine Zeile (cas) dazu: gelesen am Anfang (casOf), geschrieben im selben Schritt wie die Abrechnung (casPlay). */
const BV = { b: 1, s: 1e6, g: 1e12, d: 1e18 };
const jp = (t, d) => { try { return JSON.parse(t) || d; } catch { return d; } };
async function casOf(db, u, fresh = false) {
  if (!fresh && u._cas !== undefined) return u._cas;
  if (!on(u, 'chip')) return (u._cas = null);
  let r = await one(db, 'SELECT * FROM cas WHERE uid = ?', u.id);
  if (!r) { await run(db, 'INSERT OR IGNORE INTO cas (uid) VALUES (?)', u.id); r = await one(db, 'SELECT * FROM cas WHERE uid = ?', u.id); }
  const c = { ...r, bf: jp(r.bf, {}), br: jp(r.br, {}), own: jp(r.own, []) };
  c.t = ctOf(c.op ? c.lvl : 0); c.f = brOf(c.op ? c.br : {}); return (u._cas = c);
}
const casRun = async (db, u, set, ...v) => { await casOf(db, u); return run(db, `UPDATE cas SET ${set} WHERE uid = ?`, ...v, u.id); };
const one1 = l => Object.fromEntries(l.map(k => [k, 1]));
const bfDec = use => { let e = 'bf'; for (const k in use) if (ITEMS[k]) e = `json_set(${e}, '$.${k}', MAX(0, COALESCE(json_extract(bf, '$.${k}'), 0) - ${use[k] | 0}))`; return e; }; // k nur aus der festen Item-Liste
const casUse = (db, u, use) => db.prepare(`UPDATE cas SET bf = ${bfDec(use)} WHERE uid = ?`).bind(u.id);
const casEp = (db, u, ep) => db.prepare(`UPDATE cas SET chips = chips + (ep + ${ep | 0}) / ${EP_CHIP}, ep = (ep + ${ep | 0}) % ${EP_CHIP} WHERE uid = ?`).bind(u.id);
const epOut = (c, ep) => ({ got: ep, ep: (c.ep + ep) % EP_CHIP, chips: c.chips + Math.floor((c.ep + ep) / EP_CHIP), up: Math.floor((c.ep + ep) / EP_CHIP), wag: c.wag });
const creditC = (db, uid, n) => db.prepare(`UPDATE wallet SET c = MAX(c, MIN(c + ?, ${TR_MAX})) WHERE uid = ?`).bind(Math.min(TR_MAX, Math.round(n)), uid); // nie über den größten exakt rechenbaren Betrag
const curGetC = (db, u, k, n) => (k === 'b' ? creditC(db, u.id, n) : ((u._w2 = true), db.prepare(`UPDATE wallet2 SET ${k} = MAX(${k}, MIN(${k} + ?, ${TR_MAX})) WHERE uid = ?`).bind(Math.min(TR_MAX, Math.round(n)), u.id)));
/* Chip-EP, verbrauchte Items und gesetzter Betrag für ein Casino-Spiel */
function casPlay(db, u, c, { v, win, game = 1, fx, wag = 0, last, n = 0, io }) { // io = [ausgegeben, gewonnen] in Bronze-Wert für die Trophäe Loser-Winner
  // n = Bonus-Kauf: zählt wie n Drehs (v dann = Einsatz je Dreh)
  const it = n ? epItems(fx, c.bf, n) : { ep: fx.ep, use: one1(fx.use) }, ep = Math.round((n ? epBuy(v, win, n) : epOf(v, win, game)) * c.t.e * c.f.e2 * it.ep), sum = c.ep + ep, use = it.use, bf = { ...c.bf }; for (const k in use) bf[k] = Math.max(0, (bf[k] || 0) - use[k]);
  const set = [`chips = chips + (ep + ${ep}) / ${EP_CHIP}`, `ep = (ep + ${ep}) % ${EP_CHIP}`, ...(fx.use.length ? [`bf = ${bfDec(use)}`] : []), ...(wag ? ['wag = wag + ?'] : []), ...(last ? ['lw = ?, lc = ?, lb = ?'] : []), ...(io ? ['ci = ci + ?, co = co + ?'] : [])];
  return { st: db.prepare(`UPDATE cas SET ${set.join(', ')} WHERE uid = ?`).bind(...(wag ? [wag] : []), ...(last || []), ...(io || []), u.id),
    out: { got: ep, ep: sum % EP_CHIP, chips: c.chips + Math.floor(sum / EP_CHIP), up: Math.floor(sum / EP_CHIP), wag: c.wag + wag, ...(fx.use.length ? { bf } : {}) } };
}
const skF = (u, k) => (k && on(u, 'cskin') ? skBoost(k) : 1); // besserer Skin = bessere Chancen (27.12.2026)
async function casWheel(db, u, WL, sum) {
  const c = await casOf(db, u); if (!c) { const mult = weighted(WL); return { mult, win: Math.round(sum * mult * (1 + abv(u, 'wheel') / 100)), st: [], out: {} }; }
  const fx = buffs(c.bf, 'wheel'), WB = wheelList(WL, skF(u, c.wsk)), L = fx.nozero ? WB.filter(x => x[0] > 0) : WB, mult = luckPick(L, c.t.l * fx.luck, x => x), win = Math.min(TR_MAX, Math.round(sum * mult * (1 + abv(u, 'wheel') / 100) * c.t.w * fx.pay));
  const p = casPlay(db, u, c, { v: sum * 170, win: mult >= 200 ? 2 : mult ? .5 : 0, game: sum > 60 ? .5 : .65, fx, io: [sum * 170, win] }); return { mult, win, st: [p.st], out: { chip: p.out } };
}
const pkExtra = async (db, u) => { const c = await casOf(db, u), [d, n] = String((c && c.pk) || '').split(':'); return d === berlinDay() ? +n || 0 : 0; };
const casOwn = (u, c) => c.own; // auch der Admin muss Skins und Hintergründe gewinnen
/* Stand für die App. Mit nx (schon bekannte Änderungen) ohne neue Abfrage, das Inventar dann nur als Änderung (invd) */
const ctWag = u => (on(u, 'bal') ? CT_WAG2 : CT_WAG);
async function casState(db, u, nx) {
  const V = (c, x) => ({ ep: c.ep, chips: c.chips, sh: c.sh, wag: c.wag, ...(c.op ? {} : { need: ctWag(u) }), op: c.op, lvl: c.lvl, br: c.br, n: c.n, bf: c.bf, own: casOwn(u, c), skin: c.skin, ...(on(u, 'cskin') ? { cs: 1, gsk: c.gsk, wsk: c.wsk } : {}), ...x, now: Date.now(), echo: c.lw > 0 ? { n: Math.min(c.lw, 200 * c.lb), c: c.lc } : null });
  if (nx) return V(nx.c, { invd: nx.inv });
  const c = await casOf(db, u, true), inv = Object.fromEntries((await all(db, 'SELECT k, n FROM inv WHERE uid = ? AND n > 0', u.id)).map(r => [r.k, r.n]));
  return V(c, { inv });
}
const invAdd = (db, uid, k, n = 1) => db.prepare('INSERT INTO inv (uid, k, n) VALUES (?, ?, ?) ON CONFLICT (uid, k) DO UPDATE SET n = n + excluded.n').bind(uid, k, n);
const invTake = (db, uid, k, n = 1) => [db.prepare('INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM inv WHERE uid = ? AND k = ? AND n >= ?)').bind(uid, k, n), db.prepare('UPDATE inv SET n = n - ? WHERE uid = ? AND k = ?').bind(n, uid, k)];

route('GET', '/api/chip', async ({ db, u }) => { beta(u, 'chip'); return casState(db, u); });
/* Chip einwerfen: der Server würfelt, die App zeigt nur die Walze */
route('POST', '/api/chip/spin', async ({ db, u, body }) => {
  beta(u, 'chip'); const c = await casOf(db, u), v2 = on(u, 'myth') && (body.n || body.fix), // alte, noch offene Seiten schicken keine Anzahl und kennen Mythisch nicht
    fix = v2 && Object.hasOwn(ITEMS, 'chip_' + body.fix) ? String(body.fix) : '', N = v2 && !fix ? Math.max(1, Math.min(5, body.n | 0 || 1)) : 1;
  if (!fix && c.chips < N) fail(409, N > 1 ? `Du hast nur ${c.chips} Slot-Chip${c.chips === 1 ? '' : 's'}` : 'Du hast keinen Slot-Chip');
  /* 26.12.2026: bis zu 5 Chips in einer Anfrage – alles zusammen in einem Schreibvorgang (cas) plus eine Zeile je Item-Sorte */
  const rr = rrOf(c.rr, c.rr ? [] : (await all(db, 'SELECT k, n FROM inv WHERE uid = ? AND n > 0', u.id)).map(r => [r.k, r.n]), c.own); // Funde je Seltenheit (Trophäe Rarity)
  const own = new Set(c.own), fx = buffs(c.bf, 'case'), P = [], inv = {}, add = []; let sh = 0, dbl = fx.dbl ? 1 : 0;
  for (let i = 0; i < N; i++) {
    const p = v2 ? casePull2(own, { fix, hi: c.f.hi, my: c.f.my, ms: c.f.ms, cs: on(u, 'cskin') ? body.cs | 0 : 0 }) : casePull(own, Math.random, c.f.hi, c.f.ms);
    if (p.kind === 'item') { if (p.r !== 'm' && p.k !== 'splitter' && (dbl === 1 || Math.random() < (c.t.c + c.f.c2) / 100)) { p.n = 2; if (dbl === 1) dbl = 2; } inv[p.k] = (inv[p.k] || 0) + p.n; }
    else if (p.kind === 'shard') sh += p.n; else { const k = p.kind === 'bg' ? 'bg:' + p.k : p.k; own.add(k); add.push(k); }
    P.push(p); if (p.r) rr[p.r] = (rr[p.r] || 0) + 1;
  }
  const set = [`rr = '${JSON.stringify(Object.fromEntries(RQ.filter(k => rr[k]).map(k => [k, rr[k] | 0])))}'`, ...(fix ? [] : [`chips = chips - ${N}`]), `n = n + ${N}`, ...(sh ? [`sh = sh + ${sh}`] : []), ...(add.length ? [`own = json_insert(own${add.map(() => ", '$[#]', ?").join('')})`] : []), ...(dbl === 2 ? [`bf = ${bfDec({ spiegel: 1 })}`] : [])];
  try { await db.batch([...(fix ? invTake(db, u.id, 'chip_' + fix) : []), db.prepare(`UPDATE cas SET ${set.join(', ')} WHERE uid = ?`).bind(...add, u.id), ...Object.entries(inv).map(([k, n]) => invAdd(db, u.id, k, n))]); } catch { fail(409, fix ? 'Diesen Chip hast du nicht' : 'Du hast nicht genug Slot-Chips'); }
  if (fix) inv['chip_' + fix] = -1;
  const nc = { ...c, chips: c.chips - (fix ? 0 : N), n: c.n + N, sh: c.sh + sh, own: [...c.own, ...add], bf: dbl === 2 ? { ...c.bf, spiegel: Math.max(0, (c.bf.spiegel || 0) - 1) } : c.bf };
  return { pull: P[0], ...(N > 1 ? { pulls: P } : {}), chip: await casState(db, u, { c: nc, inv }) };
});
/* 27.12.2026: aktiven Spielhintergrund merken + Looks eines Spielers (eine Abfrage) */
route('POST', '/api/bg', async ({ db, u, body }) => {
  beta(u, 'myth'); const k = String(body.k || ''); if (!/^[a-z0-9]{2,12}$/.test(k)) fail(400, 'Ungültig'); if (BGS.includes(k) && !(await casOf(db, u)).own.includes('bg:' + k)) fail(403, 'Diesen Hintergrund hast du noch nicht');
  await run(db, 'INSERT INTO pbg (uid, bg) VALUES (?, ?) ON CONFLICT (uid) DO UPDATE SET bg = excluded.bg', u.id, k); return { bg: k };
});
async function looksOf(db, uid, cs) { const r = await one(db, 'SELECT c.skin, c.gsk, c.wsk, c.own, b.bg FROM (SELECT ? AS id) x LEFT JOIN cas c ON c.uid = x.id LEFT JOIN pbg b ON b.uid = x.id', uid) || {}, own = jp(r.own, []); return { bg: r.bg && (!BGS.includes(r.bg) || own.includes('bg:' + r.bg)) ? r.bg : 'std', skin: r.skin && own.includes(r.skin) && (cs || !CS2.has(r.skin)) ? r.skin : '', ...(cs ? { gsk: r.gsk && own.includes(r.gsk) ? r.gsk : '', wsk: r.wsk && own.includes(r.wsk) ? r.wsk : '' } : {}), own: own.filter(k => (cs ? SKR[k] || CSK[k] || k.startsWith('bg:') : SKR[k] && !CS2.has(k))) }; }
/* Weihnachtsgeschenk 2026: je Konto genau einmal 1 Bronze-Träne (Admin 5) + 1 Slot-Look (95 % episch, 5 % legendär, 0,01 % mythisch, nur einer, der noch fehlt; sonst 10 Splitter) */
const XG = { k: 'xgift26', k2: 'xgift26b', b: 1e6, lv: 10 /* dazu 1 Mio Bronze ab Level 10 (27.12.2026); wer noch nicht so weit ist, bekommt sie beim Erreichen */, till: Date.parse('2027-01-01T00:00:00+01:00') }, xgOk = u => on(u, 'myth') && u.created < XG.till;
const xgLv = async (db, u, fresh) => lvOf((await lvRowOf(db, u.id, fresh)).xp) >= XG.lv, xgMio = (db, u) => [db.prepare('INSERT INTO flags (uid, k, t) VALUES (?, ?, ?)').bind(u.id, XG.k2, Date.now()), credit(db, u.id, XG.b)];
route('POST', '/api/xgift/mio', async ({ db, u }) => { // die 1 Mio nachträglich, sobald Level 10 erreicht ist
  beta(u, 'myth'); if (!xgOk(u) || !(await one(db, 'SELECT 1 AS x FROM flags WHERE uid = ? AND k = ?', u.id, XG.k))) fail(409, 'Öffne erst dein Weihnachtsgeschenk'); if (!(await xgLv(db, u, true))) fail(409, `Die 1 Mio Bronze gibt es ab Level ${XG.lv}`);
  await ensureWallet(db, u.id); try { await db.batch(xgMio(db, u)); } catch (e) { if (/constraint/i.test(String(e && e.message))) fail(409, 'Die 1 Mio hast du schon'); throw e; }
  return { b: XG.b, coins: await coinsOf(db, u) };
});
route('POST', '/api/xgift', async ({ db, u }) => {
  beta(u, 'myth'); if (!xgOk(u)) fail(403, 'Das Weihnachtsgeschenk gibt es für dich nicht'); const c = await casOf(db, u), x = Math.random(), r = x < .0001 ? 'm' : x < .0501 ? 'g' : 'e', L = SKINS.filter(k => SKR[k] === r && !c.own.includes(k)), skin = L.length ? L[Math.floor(Math.random() * L.length)] : '', n = u.admin ? 5 : 1, inv = { tropfen: n, ...(skin ? {} : { splitter: 10 }) };
  await ensureWallet(db, u.id); const mio = await xgLv(db, u);
  try { await db.batch([db.prepare('INSERT INTO flags (uid, k, t) VALUES (?, ?, ?)').bind(u.id, XG.k, Date.now()), ...(mio ? xgMio(db, u) : []), ...Object.entries(inv).map(([k, q]) => invAdd(db, u.id, k, q)), ...(skin ? [db.prepare("UPDATE cas SET own = json_insert(own, '$[#]', ?) WHERE uid = ?").bind(skin, u.id)] : [])]); } catch (e) { if (/constraint/i.test(String(e && e.message))) fail(409, 'Dein Geschenk hast du schon'); throw e; }
  return { skin, n, b: XG.b, ...(mio ? {} : { lv: XG.lv }), coins: await coinsOf(db, u), ...(skin ? {} : { split: 10 }), chip: await casState(db, u, { c: { ...c, own: skin ? [...c.own, skin] : c.own }, inv }) };
});
/* 26.12.2026: 10 Items einer Seltenheit → 1 Chip der nächsten, 10 Splitter → 1 Tree Shard */
route('POST', '/api/inv/craft', async ({ db, u, body }) => {
  beta(u, 'myth'); const c = await casOf(db, u), st = [], inv = {}; let r = '', sum = 0;
  if (body.shard) { const n = Math.max(1, Math.min(1000, body.shard | 0)); st.push(...invTake(db, u.id, 'splitter', n * CRAFT), db.prepare('UPDATE cas SET sh = sh + ? WHERE uid = ?').bind(n, u.id)); inv.splitter = -n * CRAFT; c.sh += n; r = 'shard'; }
  else {
    const L = Object.entries(body.items && typeof body.items === 'object' ? body.items : {}); if (!L.length || L.length > CRAFT) fail(400, 'Wähle 10 Items aus');
    for (const [k, v] of L) { const I = Object.hasOwn(ITEMS, k) ? ITEMS[k] : null, n = v | 0; if (!I || I.nx || !NEXT[I.r] || n < 1) fail(400, 'Das geht nicht zu vercraften'); if (r && r !== I.r) fail(400, 'Alle Items müssen dieselbe Seltenheit haben'); r = I.r; sum += n; inv[k] = -n; st.push(...invTake(db, u.id, k, n)); }
    if (sum !== CRAFT) fail(400, 'Es müssen genau 10 Items sein'); r = NEXT[r]; st.push(invAdd(db, u.id, 'chip_' + r)); inv['chip_' + r] = 1;
  }
  try { await db.batch(st); } catch (e) { if (/CHECK/.test(String(e && e.message))) fail(409, 'So viele hast du nicht (mehr)'); throw e; }
  return { made: r, chip: await casState(db, u, { c, inv }) };
});
route('POST', '/api/chip/skin', async ({ db, u, body }) => {
  beta(u, 'chip'); const c = await casOf(db, u), k = String(body.k || ''), t = body.t === 'wh' || body.t === 'gm' ? body.t : '';
  if (t) { beta(u, 'cskin'); if (k && !(Object.hasOwn(CSK, k) && k.startsWith(t + ':') && c.own.includes(k))) fail(403, 'Diesen Skin hast du noch nicht'); await casRun(db, u, t === 'wh' ? 'wsk = ?' : 'gsk = ?', k); return { t, skin: k }; } // Rad / Automat
  if (k && !(SKINS.includes(k) && casOwn(u, c).includes(k))) fail(403, 'Diesen Skin hast du noch nicht');
  await casRun(db, u, 'skin = ?', k); return { skin: k };
});
/* Item benutzen. Sofort-Items zahlen gleich aus, andere laufen als Effekt (bf) mit */
route('POST', '/api/inv/use', async ({ db, u, body }) => {
  beta(u, 'chip'); const k = String(body.k || ''), I = Object.hasOwn(ITEMS, k) ? ITEMS[k] : null; if (!I || I.nx) fail(400, 'Dieses Item gibt es nicht');
  const c = await casOf(db, u), have = await one(db, 'SELECT n FROM inv WHERE uid = ? AND k = ?', u.id, k); if (!have || have.n < 1) fail(409, 'Dieses Item hast du nicht');
  const st = invTake(db, u.id, k), now = Date.now(), lvX = 1 + c.lvl * c.lvl / 10, R = Math.random; let msg = '', got = [], card = 0;
  const give = (it, n = 1) => { st.push(invAdd(db, u.id, it, n)); got.push({ k: it, n }); };
  if (I.fx) {
    const bf = Object.fromEntries(Object.entries(c.bf).filter(([x, v]) => (x === 'kapsel' ? v > 0 : buffOn(x, v, now)))); // abgelaufene aufräumen
    if (I.h) bf[k] = Math.max(now, bf[k] || 0) + I.h * 3600e3; else bf[k] = (bf[k] || 0) + I.c + (I.c > 1 ? c.t.x * Math.max(1, Math.round(I.c / 5)) : 0);
    st.push(db.prepare('UPDATE cas SET bf = ? WHERE uid = ?').bind(JSON.stringify(bf), u.id)); msg = 'aktiv';
  } else switch (I.now) {
    case 'ep': st.push(db.prepare(`UPDATE cas SET chips = chips + (ep + ${I.v}) / ${EP_CHIP}, ep = (ep + ${I.v}) % ${EP_CHIP} WHERE uid = ?`).bind(u.id)); msg = `+${I.v} Chip-EP`; break;
    case 'chips': st.push(db.prepare('UPDATE cas SET chips = chips + ? WHERE uid = ?').bind(I.v, u.id)); msg = `+${I.v} Slot-Chips`; break;
    case 'coins': { const n = Math.round(rint(...I.v) * lvX); await ensureWallet(db, u.id); st.push(creditC(db, u.id, n)); msg = `+${n.toLocaleString('de-DE')} Bronze`; break; }
    case 'silver': { const n = Math.max(1, Math.round(rint(...I.v) * lvX)); await run(db, 'INSERT OR IGNORE INTO wallet2 (uid) VALUES (?)', u.id); st.push(curGetC(db, u, 's', n)); msg = `+${n.toLocaleString('de-DE')} Silber`; break; }
    case 'packs': u.bonus += I.v; st.push(db.prepare('UPDATE users SET bonus = bonus + ? WHERE id = ?').bind(I.v, u.id)); msg = `+${I.v} Packs`; break;
    case 'promo': st.push(db.prepare('INSERT INTO ppack (uid, bonus) VALUES (?, ?) ON CONFLICT (uid) DO UPDATE SET bonus = bonus + excluded.bonus').bind(u.id, I.v)); msg = `+${I.v} Promo-Packs`; break;
    case 'gold': st.push(db.prepare('INSERT INTO gfree (uid, n) VALUES (?, ?) ON CONFLICT (uid) DO UPDATE SET n = n + excluded.n').bind(u.id, I.v)); msg = `+${I.v} Gold-Packs`; break;
    case 'crown': card = cardOf(R() < .5 ? 'k1' : 'k2'); st.push(...giveN(db, u.id, card)); msg = 'Kronen-Karte'; break;
    case 'sock': if (R() < 1 / 25) { give(pickItem('e')); msg = 'Die zweite Socke! Darin steckt etwas'; } else msg = 'Es passiert nichts. Es ist eine Socke'; break;
    case 'cups': { const x = R(); if (x < 1 / 3) msg = 'Leer. Der Hütchenspieler grinst'; else if (x < 2 / 3) { st.push(db.prepare('UPDATE cas SET chips = chips + 3 WHERE uid = ?').bind(u.id)); msg = '+3 Slot-Chips'; } else { give(pickItem('e')); msg = 'Richtiges Hütchen!'; } break; }
    case 'case': for (let i = 0; i < I.v; i++) give(pickItem(pickR(R, CR.filter(x => !'cgm'.includes(x[0]))))); msg = 'Im Koffer waren'; break;
    case 'hole': { const L = (await all(db, 'SELECT k, n FROM inv WHERE uid = ? AND n > 0', u.id)).filter(r => ITEMS[r.k] && ITEMS[r.k].r === 'c').flatMap(r => Array(Math.min(r.n, 3)).fill(r.k)); if (L.length < 3) fail(409, 'Dafür brauchst du 3 gewöhnliche Items');
      const cnt = {}; L.sort(() => R() - .5).slice(0, 3).forEach(x => { cnt[x] = (cnt[x] || 0) + 1; }); for (const x in cnt) st.push(...invTake(db, u.id, x, cnt[x])); give(pickItem(R() < .15 ? 'g' : 'e')); msg = 'Das Loch spuckt aus'; break; }
    case 'capsule': if (c.bf.kapsel > 0) fail(409, 'Du hast schon eine Zeitkapsel vergraben'); st.push(db.prepare("UPDATE cas SET bf = json_set(bf, '$.kapsel', ?) WHERE uid = ?").bind(now + I.h * 3600e3, u.id)); msg = 'Vergraben. In 24 Stunden kannst du sie ausgraben'; break;
    case 'echo': { if (!(c.lw > 0)) fail(409, 'Du hast noch keinen Slot-Gewinn, der sich wiederholen lässt'); const n = Math.min(c.lw, 200 * c.lb), f = Math.floor(n / 1000), rest = Math.round(n % 1000) * 1000; await ensureWallet(db, u.id); await run(db, 'INSERT OR IGNORE INTO wallet2 (uid) VALUES (?)', u.id);
      if (c.lc === 'b') st.push(creditC(db, u.id, n)); else { if (f) st.push(curGetC(db, u, c.lc, f)); if (rest) st.push(curGetC(db, u, { s: 'b', g: 's', d: 'g' }[c.lc], rest)); }
      st.push(db.prepare('UPDATE cas SET lw = 0 WHERE uid = ?').bind(u.id)); msg = c.lc === 'b' ? `+${Math.round(n).toLocaleString('de-DE')} Bronze` : `+${(n / 1000).toLocaleString('de-DE')} ${W2N[c.lc]}`; break; }
    case 'poker': st.push(db.prepare('UPDATE cas SET pk = ? WHERE uid = ?').bind(`${berlinDay()}:${await pkExtra(db, u) + I.v}`, u.id)); msg = `Heute ${I.v} Poker-Spiele mehr`; break;
    case 'trader': if (!(await trlOf(db, u.id)).r) fail(409, 'Kauf zuerst den Händler'); st.push(db.prepare('DELETE FROM tradeuse WHERE uid = ?').bind(u.id)); msg = 'Alle Tausche sind wieder voll'; break;
    case 'abox': { const b = await one(db, 'SELECT n, per, t0, done FROM abox WHERE uid = ?', u.id); if (!b || b.done > 0 || now >= b.t0 + b.n * b.per) fail(409, 'Der Auto-Öffner läuft gerade nicht'); st.push(db.prepare('UPDATE abox SET t0 = ? WHERE uid = ?').bind(now - b.n * b.per - 1000, u.id)); msg = 'Der Auto-Öffner ist fertig'; break; }
    default: fail(400, 'Dieses Item geht nicht');
  }
  try { await db.batch(st); } catch (e) { if (/CHECK/.test(String(e && e.message))) fail(409, 'Das hat sich gerade geändert – bitte nochmal'); throw e; }
  return { used: k, msg, got, ...(card ? { card, cd: { [card]: 1 } } : {}), me: meOf(u), chip: await casState(db, u), coins: await coinsOf(db, u) };
});
route('POST', '/api/inv/dig', async ({ db, u }) => { // Zeitkapsel ausgraben
  beta(u, 'chip'); const c = await casOf(db, u), t = c.bf.kapsel || 0; if (!t) fail(409, 'Du hast keine Zeitkapsel vergraben'); if (Date.now() < t) fail(409, 'Die Zeitkapsel braucht noch');
  const got = Math.random() < .2 ? [{ k: pickItem('g'), n: 1 }] : [{ k: pickItem('e'), n: 1 }, { k: pickItem('e'), n: 1 }];
  const r = await run(db, "UPDATE cas SET bf = json_remove(bf, '$.kapsel') WHERE uid = ? AND json_extract(bf, '$.kapsel') = ?", u.id, t); if (!r.meta || !r.meta.changes) fail(409, 'Schon ausgegraben');
  await db.batch(got.map(g => invAdd(db, u.id, g.k, g.n))); return { got, msg: 'In der Zeitkapsel lag', chip: await casState(db, u) };
});
/* Pfandhaus: doppelte gegradete Karten bis Note max verkaufen – je Karte bleibt das beste Exemplar; nie Vitrine, Markt, First Edition, 1 von X */
const gvalS = (id, g, u) => cardVal(id) * (g >= 11 ? 10 : g >= 5 ? 1 + (g - 5) * .8 : Math.max(1, g) * .2) + (gPrice(u)[RAR_OF(id)] || 10000) * (g >= 8 ? 1 : Math.max(0, (g - 1) / 7)); // Richtwert wie in der App (wert.js gval)
route('POST', '/api/pawn', async ({ db, u, body }) => {
  beta(u, 'chip'); const c = await casOf(db, u), pct = pawnPct(c.f.gs, c.lvl); if (!pct) fail(403, 'Dafür brauchst du das Pfandhaus im Casino-Tree');
  const max = Math.max(1, Math.min(8, +body.max | 0 || 6)), sc = new Set(JSON.parse(u.showcase || '[]')), seen = new Set(), out = []; let sum = 0;
  for (const g of await all(db, `SELECT id, card, grade FROM graded WHERE uid = ? AND status = 'done' AND ready <= ? ORDER BY grade DESC, id`, u.id, Date.now())) { // beste zuerst
    if (!seen.has(g.card)) { seen.add(g.card); continue; } if (g.grade > max || out.length >= 500 || sc.has('g' + g.id) || isFE(g.card) || limCap(g.card) > 0 || rankOf(g.card) >= 20) continue;
    out.push(g.id); sum += Math.floor(gvalS(g.card, g.grade, u) * pct / 100); }
  if (!out.length) return { n: 0, sum: 0, pct }; await ensureWallet(db, u.id);
  const st = []; for (let i = 0; i < out.length; i += 100) st.push(db.prepare(`UPDATE graded SET status = 'lost' WHERE uid = ? AND status = 'done' AND id IN (${out.slice(i, i + 100).join(',')})`).bind(u.id));
  try { await db.batch([db.prepare(`INSERT INTO guard (x) SELECT 1 WHERE (SELECT COUNT(*) FROM graded WHERE uid = ? AND status = 'done' AND id IN (${out.join(',')})) != ?`).bind(u.id, out.length), ...st, creditC(db, u.id, sum)]); } catch { fail(409, 'Das hat sich gerade geändert – bitte nochmal'); }
  return { n: out.length, sum, pct, ids: out, coins: await coinsOf(db, u) };
});
/* ---------- Casino-Tree ---------- */
route('POST', '/api/ctree/open', async ({ db, u }) => {
  beta(u, 'chip'); const c = await casOf(db, u); if (c.op) fail(409, 'Der Casino-Tree ist schon frei');
  if (c.wag < ctWag(u)) fail(409, `Setze erst insgesamt ${ctWag(u) / 1e6} Mio Bronze (oder ${ctWag(u) / 1e6} Silber) am Slot`);
  await run(db, 'UPDATE cas SET op = 1 WHERE uid = ?', u.id); return { opened: true, chip: await casState(db, u) }; // alle starten bei Level 0
});
route('POST', '/api/ctree', async ({ db, u, body }) => {
  beta(u, 'chip'); const c = await casOf(db, u); if (!c.op) fail(409, 'Der Casino-Tree ist noch gesperrt');
  const B = body.br ? CB.find(x => x.k === String(body.br)) : null; if (body.br && !B) fail(400, 'Diese Abzweigung gibt es nicht');
  const at = B ? c.br[B.k] | 0 : c.lvl; if (B && B.sk) { if (!on(u, 'myth') || !c.own.some(k => TIERP[SKR[k]])) fail(409, `${B.n} öffnet sich mit deinem ersten legendären Slot-Look`); } else if (B && c.lvl < B.at) fail(409, `${B.n} geht ab Level ${B.at}`); if (at >= (B ? B.ab.length : CT_MAX)) fail(409, 'Schon fertig');
  const need = B ? { sh: B.sh[at], rk: B.rk[at], gr: 10 } : ctCost(at + 1); if (c.sh < need.sh) fail(409, `Dafür brauchst du ${need.sh} Tree Shard${need.sh > 1 ? 's' : ''}, du hast ${c.sh}`);
  const g = await one(db, `SELECT id, card, grade FROM graded WHERE id = ? AND uid = ? AND status = 'done' AND ready <= ?`, +body.g, u.id, Date.now());
  if (!g) fail(409, 'Diese gegradete Karte hast du nicht (oder sie ist gerade auf dem Markt)'); if (JSON.parse(u.showcase || '[]').includes('g' + g.id)) fail(409, 'Die Karte liegt in deiner Vitrine – erst rausnehmen');
  const rk = rankOf(g.card), ok = rk >= need.rk && (g.grade >= need.gr || (need.gr >= 11 && g.grade >= 10 && rk >= 20)); if (!ok) fail(409, 'Diese Karte passt nicht für dieses Level');
  try { await db.batch([
    db.prepare(`UPDATE graded SET status = 'lost' WHERE id = ? AND uid = ? AND status = 'done'`).bind(g.id, u.id),
    db.prepare('INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM graded WHERE id = ? AND uid = ? AND status = ?)').bind(g.id, u.id, 'lost'),
    B ? db.prepare(`UPDATE cas SET sh = sh - ?, br = json_set(br, '$.${B.k}', ?) WHERE uid = ? AND COALESCE(json_extract(br, '$.${B.k}'), 0) = ?`).bind(need.sh, at + 1, u.id, at) : db.prepare('UPDATE cas SET sh = sh - ?, lvl = ? WHERE uid = ? AND lvl = ?').bind(need.sh, at + 1, u.id, at),
    db.prepare(B ? `INSERT INTO guard (x) SELECT 1 WHERE (SELECT json_extract(br, '$.${B.k}') FROM cas WHERE uid = ?) != ?` : 'INSERT INTO guard (x) SELECT 1 WHERE (SELECT lvl FROM cas WHERE uid = ?) != ?').bind(u.id, at + 1)]); }
  catch (e) { if (/CHECK|x = 0/.test(String(e && e.message))) fail(409, 'Das hat sich gerade geändert – bitte nochmal'); throw e; }
  return { up: at + 1, br: B ? B.k : null, chip: await casState(db, u) };
});

export default {
  async fetch(req, env, ctx) {
    const h = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const url = new URL(req.url);
    if (url.pathname === '/robots.txt') return new Response('User-agent: *\nDisallow:\n', { headers: { 'Content-Type': 'text/plain' } });
    try {
      if (!env.DB) fail(500, 'Datenbank fehlt (D1-Binding "DB")');
      const db = env.DB;
      await ensureSchema(db); await loadGens(env, db, ctx);
      const fix = R_MAP.get(req.method + url.pathname); for (const r of fix ? [fix] : routes) {
        if (r.method !== req.method) continue;
        const m = r.re.exec(url.pathname); if (!m) continue;
        let body = {};
        if (req.method === 'POST') {
          const txt = await req.text();
          if (txt.length > 20000) fail(413, 'Anfrage zu groß');
          try { body = txt ? JSON.parse(txt) : {}; } catch { fail(400, 'Ungültige Daten'); }
        }
        const u = r.open ? null : await auth(db, req); if (u) u._cd = url.searchParams.has('cd');
        if (u && !u.admin) await guardLimits(db, u, req.method, url.pathname);
        if (u && u.admin && !ADM_OK.has(u.id)) { await admMoney(db, u); ADM_OK.add(u.id); } // 21.12.2026: Admin-Startgeld einmalig
        const out = await r.fn({ db: u ? colGuard(db, u.id) : db, env, req, url, body, u, p: m.groups || {} });
        if (u && u._w2 && out && typeof out === 'object' && !out.w2) out.w2 = await w2Of(db, u.id); // 20.12.2026: Silber/Gold/Diamant oben sofort aktuell (nur wenn sich etwas geändert hat)
        return json(200, out, h);
      }
      if (url.pathname === '/' || url.pathname === '') return json(200, { name: 'Brainrot-TCG Server', ok: true }, h);
      fail(404, 'Unbekannte Adresse');
    } catch (e) {
      if (e instanceof Fail) return json(e.status, { error: e.message }, h);
      console.error(e);
      if (!/constraint/i.test(String(e && e.message)) && /D1_|SQLITE_BUSY|limit|exceed|overload|unavailable|timeout|Network connection lost/i.test(String(e && e.message))) return json(503, { error: 'Server gerade down', down: 1 }, h); // 21.12.2026: Datenbank nicht erreichbar/Grenze erreicht
      return json(500, { error: 'Serverfehler' }, h);
    }
  }
};
