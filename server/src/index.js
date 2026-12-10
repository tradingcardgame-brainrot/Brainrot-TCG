/* Brainrot-TCG – Server (Cloudflare Worker + D1)
   Accounts, Spielstand, Packs (Ziehen auf dem Server), Profil mit Vitrine, Freunde, Chats, Tausch.
   Alles über JSON unter /api/…; Anmeldung per "Authorization: Bearer <token>". */

const ADMIN_NAME = 'Freakmaster';            // reservierter Admin-Account (Passwort steht NUR als Secret bei Cloudflare)
const PERIOD = 6 * 3600 * 1000, MAXP = 4, GIFT = 20;
const PBKDF2_ITER = 20000;                   // passt in das 10-ms-Rechenlimit des Gratis-Tarifs
const SESSION_DAYS = 120;
const ORIGINS = ['https://tradingcardgame-brainrot.github.io', 'http://localhost:8777', 'http://127.0.0.1:8777'];

/* Karten-Nummern je Seltenheit (fest laut GDD, identisch mit data/cards.json) */
const RANGE = { p1: [1, 40], p2: [41, 60], p3: [61, 90], p4: [91, 105], s1: [106, 120], s2: [121, 130], s3: [131, 138], s4: [139, 143], s5: [144, 145], x1: [146, 155], x2: [156, 160], x3: [161, 162] };
const TOTAL = 162;
const RATES = {
  s13: [['p1', 75], ['p2', 25]],
  s4: [['p1', 20], ['p2', 25.66], ['p3', 33.47], ['p4', 10], ['s1', 5], ['s2', 2], ['s3', 1], ['s4', .27], ['s5', .1], ['x1', 2], ['x2', .4], ['x3', .1]],
  s5: [['p3', 16.53], ['p4', 40], ['s1', 20], ['s2', 8], ['s3', 4], ['s4', 1.07], ['s5', .4], ['x1', 8], ['x2', 1.6], ['x3', .4]],
  g15: [['s1', 55], ['s2', 20], ['s3', 8], ['s4', 2], ['s5', .5], ['x1', 11], ['x2', 3], ['x3', .5]],
  g69: [['s2', 40], ['s3', 25], ['s4', 10], ['s5', 2], ['x1', 15], ['x2', 6], ['x3', 2]],
  g10: [['s3', 25], ['s4', 20], ['s5', 19], ['x1', 10], ['x2', 7], ['x3', 19]]
};
const GOD_CHANCE = .002;
const RAR_OF = id => Object.keys(RANGE).find(k => id >= RANGE[k][0] && id <= RANGE[k][1]);
const SWAPS_PER_DAY = 5;                     // Tausche pro Tag mit derselben Person
const TIERS = ['Pappe', 'Bronze', 'Silber', 'Titan', 'Gold', 'Roségold', 'Chrom', 'Rainbow', 'Shiny', 'Iced out'];
const QUARTER = 91.3125 * 864e5;             // 3 Monate
/* Versionen: Version 1.00 ist live. Neue Funktionen gelten nur für den Admin, bis sie hier freigegeben werden. */
const RELEASED = new Set([]); // z. B. 'leaderboard', 'avatar', 'flags'
const beta = (u, f) => { if (!RELEASED.has(f) && !u.admin) fail(403, 'Diese Funktion ist noch nicht freigegeben'); };
/* Gewichtung für die Seltenheits-Rangliste (grob: wie selten pro Pack) */
const RARE_W = { p1: 1, p2: 2, p3: 4, p4: 4, s1: 16, s2: 40, s3: 80, s4: 300, s5: 800, x1: 40, x2: 200, x3: 1000 };
const RARE_SQL = 'CASE ' + Object.entries(RANGE).map(([k, [a, b]]) => `WHEN c.card BETWEEN ${a} AND ${b} THEN ${RARE_W[k]}`).join(' ') + ' ELSE 0 END';
const berlinDay = (t = Date.now()) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });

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
  /* Sperre für den Tausch: Einfügen schlägt immer fehl → ganzer Tausch wird zurückgerollt */
  `CREATE TABLE IF NOT EXISTS guard (x INTEGER CHECK (x = 0))`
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
const cardOk = id => Number.isInteger(id) && id >= 1 && id <= TOTAL;
const parseItems = arr => {
  if (!Array.isArray(arr) || arr.length > 20) fail(400, 'Ungültige Kartenliste');
  const m = new Map();
  for (const it of arr) {
    const [id, n] = Array.isArray(it) ? it : [it, 1];
    if (!cardOk(id) || !Number.isInteger(n) || n < 1 || n > 99) fail(400, 'Ungültige Karte im Angebot');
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
const cardOf = rar => { const [a, b] = RANGE[rar]; return a + Math.floor(Math.random() * (b - a + 1)); };
function roll() {
  const god = Math.random() < GOD_CHANCE;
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
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  schemaReady = true;
}
async function userByName(db, name) {
  const u = await one(db, 'SELECT * FROM users WHERE name = ?', String(name || '').trim());
  if (!u) fail(404, `Spieler „${String(name || '').slice(0, 20)}“ gibt es nicht`);
  return u;
}
async function colOf(db, uid) {
  const rows = await all(db, 'SELECT card, n FROM col WHERE uid = ? AND n > 0', uid);
  const o = {}; rows.forEach(r => { o[r.card] = r.n; }); return o;
}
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
  const s = await one(db, 'SELECT uid, expires FROM sessions WHERE th = ?', await sha256(m[1]));
  if (!s || s.expires < Date.now()) fail(401, 'Sitzung abgelaufen – bitte neu anmelden');
  const u = await one(db, 'SELECT * FROM users WHERE id = ?', s.uid);
  if (!u) fail(401, 'Account nicht gefunden');
  return u;
}

async function statsOf(db, uid) {
  let s = await one(db, 'SELECT pulled, trades FROM stats WHERE uid = ?', uid);
  if (!s) { // erstmals: bisher gezogene Karten aus der Sammlung schätzen
    await run(db, 'INSERT OR IGNORE INTO stats (uid, pulled, trades) SELECT ?, COALESCE(SUM(n), 0), 0 FROM col WHERE uid = ?', uid, uid);
    s = await one(db, 'SELECT pulled, trades FROM stats WHERE uid = ?', uid);
  }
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

/* Trophäen: Stufe 0 = noch keine, 1 = Pappe … 10 = Iced out */
function trophies(u, st, now = Date.now()) {
  const mk = (k, n, value, step, unit) => {
    const tier = Math.min(TIERS.length, Math.floor(value / step));
    return { k, n, tier, name: tier ? TIERS[tier - 1] : null, value: Math.floor(value), next: tier < TIERS.length ? (tier + 1) * step : null, unit };
  };
  const months = (now - u.created) / QUARTER * 3;
  const list = [
    mk('age', 'Treue', months, 3, 'Monate'),
    mk('cards', 'Sammler', st.pulled, 500, 'Karten'),
    mk('trades', 'Händler', st.trades, 10, 'Tausche'),
    { k: 'battles', n: 'Kämpfer', tier: 0, name: null, value: 0, next: null, unit: 'Siege', soon: true }
  ];
  if (u.admin) list.unshift({ k: 'freakmaster', n: 'Freakmaster', tier: 11, name: 'Freakmaster', special: true });
  return list;
}

/* ---------- Routen ---------- */
const routes = [];
const route = (method, path, fn, open = false) => routes.push({ method, re: new RegExp('^' + path.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn, open });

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
  return { token: await newSession(db, u.id), me: meOf(u), col: await colOf(db, u.id), trophies: trophies(u, await statsOf(db, u.id)) };
}, true);

route('POST', '/api/logout', async ({ db, req }) => {
  const m = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('Authorization') || '');
  if (m) await run(db, 'DELETE FROM sessions WHERE th = ?', await sha256(m[1]));
  return { ok: true };
}, true);

route('GET', '/api/me', async ({ db, u }) => { tick(u, Date.now()); return { me: meOf(u), col: await colOf(db, u.id), trophies: trophies(u, await statsOf(db, u.id)), avatar: await avatarOf(db, u.id) }; });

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
  const { god, ids } = roll();
  const uniq = [...new Set(ids)];
  const have = await all(db, `SELECT card, n FROM col WHERE uid = ? AND card IN (${uniq.map(() => '?').join(',')})`, u.id, ...uniq);
  const owned = new Set(have.filter(r => r.n > 0).map(r => r.card));
  const pulls = ids.map(id => { const isNew = !owned.has(id); owned.add(id); return { id, isNew }; });
  u.opened++; if (god) u.god++;
  await db.batch([
    db.prepare('UPDATE users SET packs_n = ?, packs_t = ?, bonus = ?, opened = ?, god = ? WHERE id = ?').bind(u.packs_n, u.packs_t, u.bonus, u.opened, u.god, u.id),
    ...ids.map(id => db.prepare('INSERT INTO col (uid, card, n) VALUES (?, ?, 1) ON CONFLICT (uid, card) DO UPDATE SET n = n + 1').bind(u.id, id))
  ]);
  await statsOf(db, u.id);
  await run(db, 'UPDATE stats SET pulled = pulled + ? WHERE uid = ?', ids.length, u.id);
  return { god, pulls, me: meOf(u) };
});

route('POST', '/api/showcase', async ({ db, u, body }) => {
  const ids = Array.isArray(body.ids) ? body.ids.slice(0, 9) : [];
  while (ids.length < 9) ids.push(null);
  const col = await colOf(db, u.id);
  const clean = ids.map(id => (cardOk(id) && col[id] > 0 ? id : null));
  await run(db, 'UPDATE users SET showcase = ? WHERE id = ?', JSON.stringify(clean), u.id);
  return { showcase: clean };
});

route('GET', '/api/user/:name', async ({ db, u, p }) => {
  const o = await userByName(db, decodeURIComponent(p.name));
  const col = await colOf(db, o.id);
  const sc = JSON.parse(o.showcase || '[]').map(id => (id && col[id] > 0 ? id : null));
  return { name: o.name, created: o.created, opened: o.opened, god: o.god, own: Object.keys(col).length, total: TOTAL,
    showcase: sc, admin: !!o.admin, rel: o.id === u.id ? 'me' : await friendship(db, u.id, o.id), trophies: trophies(o, await statsOf(db, o.id)), clan: null,
    avatar: await avatarOf(db, o.id) };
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
  const have = await one(db, 'SELECT n FROM col WHERE uid = ? AND card = ?', u.id, card);
  if (!have || have.n < 1) fail(409, 'Diese Karte hast du nicht');
  if (await swapsToday(db, u.id, o.id) >= SWAPS_PER_DAY) fail(429, `Mit ${o.name} kannst du heute nicht mehr tauschen (max. ${SWAPS_PER_DAY} pro Tag)`);
  const now = Date.now();
  const r = await run(db, 'INSERT INTO swaps (src, dst, card_src, rar, day, t, upd, seen_src, seen_dst) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0)',
    u.id, o.id, card, RAR_OF(card), berlinDay(now), now, now);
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
    if (!cardOk(card) || RAR_OF(card) !== s.rar) fail(400, 'Du kannst nur eine Karte derselben Seltenheit anbieten');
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
  try {
    await db.batch([
      db.prepare(`INSERT INTO guard (x) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM swaps WHERE id = ? AND status = 'countered')`).bind(id),
      db.prepare(`UPDATE swaps SET status = 'accepted', upd = ?, seen_src = 1, seen_dst = 0 WHERE id = ?`).bind(now, id),
      ...take(s.src, s.card_src), ...take(s.dst, s.card_dst),
      give(s.dst, s.card_src), give(s.src, s.card_dst),
      db.prepare('UPDATE stats SET trades = trades + 1 WHERE uid IN (?, ?)').bind(s.src, s.dst)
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
    db.prepare(`UPDATE users SET packs_n = ?, packs_t = ?, bonus = 0, opened = 0, god = 0, showcase = '[]' WHERE id = ?`).bind(MAXP, now, u.id),
    db.prepare('INSERT INTO stats (uid, pulled, trades) VALUES (?, 0, 0) ON CONFLICT (uid) DO UPDATE SET pulled = 0, trades = 0').bind(u.id),
    db.prepare(`UPDATE swaps SET status = 'cancelled', upd = ?, seen_src = 1, seen_dst = 1 WHERE (src = ? OR dst = ?) AND status IN ('requested', 'countered')`).bind(now, u.id, u.id)
  ]);
  const nu = await one(db, 'SELECT * FROM users WHERE id = ?', u.id);
  return { me: meOf(nu), col: {}, trophies: trophies(nu, { pulled: 0, trades: 0 }) };
});

/* Kleine Zusammenfassung für die roten Punkte (alle ~30 s) */
route('GET', '/api/summary', async ({ db, u }) => {
  const [m, f, t] = await Promise.all([
    one(db, 'SELECT COUNT(*) AS c FROM msgs WHERE dst = ? AND seen = 0', u.id),
    one(db, 'SELECT COUNT(*) AS c FROM friends WHERE b = ? AND ok = 0', u.id),
    one(db, `SELECT COUNT(*) AS c FROM swaps WHERE (dst = ? AND status = 'requested') OR (src = ? AND status = 'countered')
      OR (src = ? AND seen_src = 0) OR (dst = ? AND seen_dst = 0)`, u.id, u.id, u.id, u.id)
  ]);
  return { unread: m.c, requests: f.c, trades: t.c };
});

/* ---------- Ab hier: Version 1.10 (erst nur Admin) ---------- */
/* Einmalige Hinweise (z. B. „Als App installieren“) pro Account merken */
route('GET', '/api/flags', async ({ db, u }) => {
  beta(u, 'flags');
  return { flags: (await all(db, 'SELECT k FROM flags WHERE uid = ?', u.id)).map(r => r.k) };
});
route('POST', '/api/flags', async ({ db, u, body }) => {
  beta(u, 'flags');
  const k = String(body.k || ''); if (!/^[a-z0-9_]{1,24}$/.test(k)) fail(400, 'Ungültig');
  await run(db, 'INSERT OR IGNORE INTO flags (uid, k, t) VALUES (?, ?, ?)', u.id, k, Date.now());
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
  cards: { n: 'Karten', sql: `SELECT u.id, u.name, COALESCE(SUM(c.n), 0) AS v, COUNT(c.card) AS sub FROM users u LEFT JOIN col c ON c.uid = u.id AND c.n > 0` },
  packs: { n: 'Packs', sql: `SELECT u.id, u.name, u.opened AS v, NULL AS sub FROM users u` },
  trades: { n: 'Tausche', sql: `SELECT u.id, u.name, COALESCE(s.trades, 0) AS v, NULL AS sub FROM users u LEFT JOIN stats s ON s.uid = u.id` },
  rare: { n: 'Seltenheit', sql: `SELECT u.id, u.name, COALESCE(SUM(c.n * (${RARE_SQL})), 0) AS v, NULL AS sub FROM users u LEFT JOIN col c ON c.uid = u.id AND c.n > 0` },
  god: { n: 'God Packs', sql: `SELECT u.id, u.name, u.god AS v, NULL AS sub FROM users u` }
};
route('GET', '/api/leaderboard', async ({ db, u, url }) => {
  beta(u, 'leaderboard');
  const cat = LB[url.searchParams.get('cat')] ? url.searchParams.get('cat') : 'cards';
  const friendsOnly = url.searchParams.get('scope') === 'friends';
  const L = LB[cat];
  const grouped = /JOIN col/.test(L.sql);
  const where = friendsOnly ? ` WHERE u.id = ? OR u.id IN (SELECT CASE WHEN a = ? THEN b ELSE a END FROM friends WHERE ok = 1 AND (a = ? OR b = ?))` : '';
  const args = friendsOnly ? [u.id, u.id, u.id, u.id] : [];
  const base = `${L.sql}${where}${grouped ? ' GROUP BY u.id' : ''}`;
  const rows = await all(db, `${base} ORDER BY v DESC, u.created ASC LIMIT 50`, ...args);
  const mine = await one(db, `SELECT v FROM (${base}) WHERE id = ?`, ...args, u.id);
  const myV = mine ? mine.v : 0;
  const ahead = await one(db, `SELECT COUNT(*) AS c FROM (${base}) WHERE v > ?`, ...args, myV);
  const rels = await all(db, 'SELECT a, b, ok FROM friends WHERE a = ? OR b = ?', u.id, u.id);
  const relOf = id => { if (id === u.id) return 'me'; const r = rels.find(x => x.a === id || x.b === id); return !r ? 'none' : r.ok ? 'friends' : r.a === u.id ? 'outgoing' : 'incoming'; };
  const av = await avatarsOf(db, rows.map(r => r.id));
  let rank = 0, prev = null;
  const out = rows.map((r, i) => { if (r.v !== prev) { rank = i + 1; prev = r.v; } return { rank, name: r.name, v: r.v, sub: r.sub, rel: relOf(r.id), avatar: av[r.name] || null }; });
  return { cat, scope: friendsOnly ? 'friends' : 'global', rows: out, me: { rank: ahead.c + 1, v: myV }, weights: cat === 'rare' ? RARE_W : undefined };
});

route('GET', '/api/health', async () => ({ ok: true, v: 3 }), true);

/* ---------- Einstieg ---------- */
function cors(req, env) {
  const o = req.headers.get('Origin') || '';
  const extra = String(env.EXTRA_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const ok = ORIGINS.includes(o) || extra.includes(o);
  return ok ? { 'Access-Control-Allow-Origin': o, 'Vary': 'Origin', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Max-Age': '86400' } : { 'Vary': 'Origin' };
}
const json = (status, obj, h) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h } });

export default {
  async fetch(req, env) {
    const h = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const url = new URL(req.url);
    if (url.pathname === '/robots.txt') return new Response('User-agent: *\nDisallow:\n', { headers: { 'Content-Type': 'text/plain' } });
    try {
      if (!env.DB) fail(500, 'Datenbank fehlt (D1-Binding "DB")');
      const db = env.DB;
      await ensureSchema(db);
      for (const r of routes) {
        if (r.method !== req.method) continue;
        const m = r.re.exec(url.pathname); if (!m) continue;
        let body = {};
        if (req.method === 'POST') {
          const txt = await req.text();
          if (txt.length > 20000) fail(413, 'Anfrage zu groß');
          try { body = txt ? JSON.parse(txt) : {}; } catch { fail(400, 'Ungültige Daten'); }
        }
        const u = r.open ? null : await auth(db, req);
        return json(200, await r.fn({ db, env, req, url, body, u, p: m.groups || {} }), h);
      }
      if (url.pathname === '/' || url.pathname === '') return json(200, { name: 'Brainrot-TCG Server', ok: true }, h);
      fail(404, 'Unbekannte Adresse');
    } catch (e) {
      if (e instanceof Fail) return json(e.status, { error: e.message }, h);
      console.error(e);
      return json(500, { error: 'Serverfehler' }, h);
    }
  }
};
