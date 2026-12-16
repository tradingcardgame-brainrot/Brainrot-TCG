/* Editor-Speicher: lokal über tools/editor/server.py (Mac) ODER direkt ins GitHub-Repository (im Spiel, nur Admin).
   window.BE = { mode, init(), post(path, body), json(path), fresh } – post() liefert dieselben Antworten wie server.py. */
(function () {
  const OWNER = 'tradingcardgame-brainrot', REPO = 'Brainrot-TCG', BRANCH = 'main';
  const LOCAL = location.port === '8777' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const TK = 'tcg.gh.token';
  const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* egal */ } } };
  const API_GH = (ls.get('tcg.gh.api') || 'https://api.github.com').replace(/\/+$/, '');
  const fresh = {}; // gerade gespeicherte Bilder (Pfad → dataURL), bis GitHub Pages sie ausliefert

  /* ---------- GitHub ---------- */
  async function gh(method, path, body) {
    const r = await fetch(API_GH + path, {
      method, cache: 'no-store',
      headers: { Authorization: 'Bearer ' + ls.get(TK), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    if (!r.ok) { let j = {}; try { j = await r.json(); } catch { /* leer */ } const e = new Error(`GitHub: ${j.message || r.status}`); e.status = r.status; throw e; }
    return r.status === 204 ? null : r.json();
  }
  const repo = p => `/repos/${OWNER}/${REPO}${p}`;
  async function ghText(path) {
    const r = await fetch(API_GH + repo(`/contents/${path}?ref=${BRANCH}`), { cache: 'no-store', headers: { Authorization: 'Bearer ' + ls.get(TK), Accept: 'application/vnd.github.raw+json' } });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`GitHub: ${path} nicht lesbar (${r.status})`);
    return r.text();
  }
  async function ghList(dir) { try { return await gh('GET', repo(`/contents/${dir}?ref=${BRANCH}`)); } catch (e) { if (e.status === 404) return []; throw e; } }
  /* Ein Commit mit mehreren Dateien: files = [{ path, b64 } | { path, text } | { path, del: true }] */
  async function ghCommit(message, files) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const ref = await gh('GET', repo(`/git/ref/heads/${BRANCH}`));
      const head = ref.object.sha, base = (await gh('GET', repo(`/git/commits/${head}`))).tree.sha;
      const tree = [];
      for (const f of files) {
        if (f.del) tree.push({ path: f.path, mode: '100644', type: 'blob', sha: null });
        else if (f.b64 != null) { const b = await gh('POST', repo('/git/blobs'), { content: f.b64, encoding: 'base64' }); tree.push({ path: f.path, mode: '100644', type: 'blob', sha: b.sha }); }
        else tree.push({ path: f.path, mode: '100644', type: 'blob', content: f.text });
      }
      const t = await gh('POST', repo('/git/trees'), { base_tree: base, tree });
      const c = await gh('POST', repo('/git/commits'), { message, tree: t.sha, parents: [head] });
      try { await gh('PATCH', repo(`/git/refs/heads/${BRANCH}`), { sha: c.sha }); return c.sha; }
      catch (e) { if (e.status !== 422 || attempt === 2) throw e; } // jemand hat gleichzeitig gepusht → nochmal
    }
  }
  const dataUrl = v => { const m = /^data:(image\/(png|jpeg|webp));base64,(.*)$/s.exec(v || ''); if (!m) throw new Error('Bildformat nicht erkannt'); return { ext: { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[m[1]], b64: m[3] }; };
  /* cards.json wie server.py schreiben: eine Karte pro Zeile, ", " und ": " als Trenner */
  const py = v => Array.isArray(v) ? '[' + v.map(py).join(', ') + ']'
    : v && typeof v === 'object' ? '{' + Object.entries(v).map(([k, x]) => JSON.stringify(k) + ': ' + py(x)).join(', ') + '}' : JSON.stringify(v);
  function cardsText(data) {
    const head = Object.entries(data).filter(([k]) => k !== 'cards').map(([k, v]) => `${JSON.stringify(k)}: ${py(v)},`);
    return ['{', ...head, '"cards": [', (data.cards || []).map(py).join(',\n'), ']', '}'].join('\n') + '\n';
  }
  /* Gens (ab 15.12.2026): data/gens.json, eine Karte pro Zeile */
  const GEN_RAR = ['p1', 'p2', 'p3', 'p4', 's1', 's2', 's3', 's4', 's5', 'x1', 'x2', 'x3', 'x4', 'x5', 'k1', 'k2', 'u1', 'u2']; // 16.12.2026: + Weihnachts-Promo, 1 von 1
  const DES_RAR = ['d1', 'x4', 'u2']; // Design-Karten 601–699 (15.12.2026)
  const SLOTS = ['art', 'cut', 'cutL', 'cutR', 'bg']; // cutL/cutR: Trilogie
  function gensText(d) {
    return '{\n"gens": [\n' + d.gens.map(g => { const { cards, ...h } = g; return JSON.stringify(h).slice(0, -1) + ', "cards": [\n' + (cards || []).map(c => JSON.stringify(c)).join(',\n') + '\n]}'; }).join(',\n') + '\n]\n}\n';
  }
  function cleanGens(gens) {
    return { gens: (gens || []).map(g => { const gid = +g.id; if (!(gid >= 2 && gid <= 99)) throw new Error('Ungültige Gen-Nummer');
      return { id: gid, name: String(g.name || `Gen ${gid}`).trim().slice(0, 24), sub: String(g.sub || '').trim().slice(0, 40), live: !!g.live, pack: /^packs\/gen\d+-[\w-]+\.(png|jpe?g|webp)$/.test(g.pack || '') ? g.pack : null,
        cards: (g.cards || []).map(c => { const no = +c.no; if (!(no >= 1 && no <= 9999) || +c.id !== gid * 10000 + no) throw new Error(`Ungültige Karten-Nummer in Gen ${gid}`);
          if (!GEN_RAR.includes(c.rarity)) throw new Error(`Seltenheit ${c.rarity} gibt es nicht`); return { ...c, gen: gid }; }) }; }) };
  }
  const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; };

  const GHB = {
    async '/api/gens'({ gens, packs }) {
      const data = cleanGens(gens), files = [];
      if (packs && typeof packs === 'object') {
        const listing = await ghList('packs'), st = stamp();
        for (const [gid, v] of Object.entries(packs)) {
          const g = data.gens.find(x => x.id === +gid); if (!g || v === undefined) continue;
          listing.filter(f => new RegExp(`^gen${+gid}-[\\w-]+\\.(png|jpe?g|webp)$`).test(f.name)).forEach(f => files.push({ path: f.path, del: true }));
          if (v === null) { g.pack = null; continue; }
          const d = dataUrl(v), path = `packs/gen${+gid}-${st}.${d.ext}`; files.push({ path, b64: d.b64 }); fresh[path] = v; g.pack = path;
        }
      }
      files.push({ path: 'data/gens.json', text: gensText(data) });
      await ghCommit('Editor: Gens', files);
      return { ok: true, gens: data.gens };
    },
    async '/api/save'({ card, images, gen }) {
      const G = +gen > 1, file = G ? 'data/gens.json' : 'data/cards.json';
      const raw = await ghText(file); if (!raw) throw new Error(`${file} fehlt im Repository`);
      const data = JSON.parse(raw), cid = +card.id, num = String(cid).padStart(3, '0');
      const list = G ? (data.gens.find(g => +g.id === +gen) || {}).cards : data.cards; if (!list) throw new Error(`Gen ${gen} gibt es nicht`);
      const idx = list.findIndex(c => +c.id === cid); if (idx < 0) throw new Error(`Karte ${num} gibt es nicht`);
      const old = list[idx], img = { ...(old.img || {}) }, files = [];
      let listing = null;
      for (const slot of SLOTS) {
        const v = images[slot]; if (v === 'keep' || v === undefined) continue;
        listing = listing || await ghList('artworks');
        let target = null, add = null;
        if (v !== null) { const d = dataUrl(v); target = `artworks/${num}_${slot}.${d.ext}`; add = { path: target, b64: d.b64 }; fresh[target] = v; }
        listing.filter(f => new RegExp(`^${num}_${slot}\\.(png|jpe?g|webp)$`, 'i').test(f.name) && f.path !== target).forEach(f => files.push({ path: f.path, del: true }));
        if (add) files.push(add);
        img[slot] = target;
      }
      const des = !G && cid > 600 && cid < 700, rar = card.rarity;
      (G ? ['id', 'variant', 'gen', 'no', 'src'] : ['id', 'rarity', 'variant']).forEach(k => { card[k] = old[k]; });
      if (G && !GEN_RAR.includes(card.rarity)) card.rarity = old.rarity;
      if (des && DES_RAR.includes(rar)) card.rarity = rar;
      const merged = { ...old, ...card, img: { art: img.art ?? null, cut: img.cut ?? null, bg: img.bg ?? null } };
      if (img.cutL) merged.img.cutL = img.cutL; else delete merged.img.cutL;
      if (img.cutR) merged.img.cutR = img.cutR; else delete merged.img.cutR;
      const lim = parseInt(card.lim, 10); // Häkchen „Begrenzt“: lim gesetzt = begrenzt, fehlt = unbegrenzt
      if ((des || G) && lim >= 1) merged.lim = Math.min(999, lim); else delete merged.lim;
      list[idx] = merged;
      files.push(G ? { path: file, text: gensText(data) } : { path: 'data/cards.json', text: cardsText(data) });
      await ghCommit(`Editor: Karte ${num}${merged.name ? ' – ' + merged.name : ''}`, files);
      return { ok: true, card: merged };
    },
    async '/api/types'({ types }) {
      const out = {}, HEX = /^#[0-9a-f]{6}$/i, BUILTIN = new Set(['feuer', 'wasser', 'pflanze', 'elektro', 'psycho', 'normal']);
      for (const [k, v] of Object.entries(types || {})) {
        if (BUILTIN.has(k) || !/^[a-z0-9_]{1,32}$/.test(k) || !v) continue;
        if (!HEX.test(v.a) || !HEX.test(v.b)) throw new Error(`Farbe für ${v.n} ungültig`);
        out[k] = { n: String(v.n || k).trim().slice(0, 18) || k, a: v.a.toLowerCase(), b: v.b.toLowerCase(), g: String(v.g || 'funke').replace(/[^a-z]/g, '').slice(0, 16) || 'funke' };
      }
      await ghCommit('Editor: Kartentypen', [{ path: 'data/types.json', text: JSON.stringify({ types: out }, null, 2) + '\n' }]);
      return { ok: true, types: out };
    },
    async '/api/gen'({ pack: p, images }) {
      const pack = JSON.parse((await ghText('data/pack.json')) || '{}'), files = [], st = stamp();
      ['name', 'subtitle', 'title', 'genLabel'].forEach(k => { if (p && k in p) pack[k] = String(p[k]).trim().slice(0, 40); });
      let listing = null;
      for (const slot of ['cover', 'back', 'promo']) { // promo: Cover des Promo-Packs (15.12.2026)
        const v = images[slot]; if (v === 'keep' || v === undefined) continue;
        listing = listing || await ghList('packs');
        listing.filter(f => new RegExp(`^${slot}-\\d{8}-\\d{6}\\.(png|jpe?g|webp)$`).test(f.name)).forEach(f => files.push({ path: f.path, del: true }));
        if (v === null) { pack[slot] = null; continue; }
        const d = dataUrl(v), path = `packs/${slot}-${st}.${d.ext}`;
        files.push({ path, b64: d.b64 }); fresh[path] = v; pack[slot] = path;
      }
      const icon = images.icon;
      if (icon && typeof icon === 'object') {
        for (const [k, f] of [['i180', 'apple-touch-icon.png'], ['i192', 'icon-192.png'], ['i512', 'icon-512.png']]) {
          const d = dataUrl(icon[k]); files.push({ path: `icons/${f}`, b64: d.b64 }); fresh[`icons/${f}`] = icon[k];
        }
        const v = String(Math.floor(Date.now() / 1000));
        for (const [path, re] of [['index.html', /(icons\/(?:apple-touch-icon|icon-192|icon-512)\.png)(\?v=\d+)?/g],
          ['manifest.webmanifest', /(icons\/icon-(?:192|512)\.png)(\?v=\d+)?/g], ['css/app.css', /(icons\/icon-192\.png)(\?v=\d+)?/g]]) {
          const txt = await ghText(path); if (txt == null) continue;
          const nt = txt.replace(re, (_, a) => `${a}?v=${v}`); if (nt !== txt) files.push({ path, text: nt });
        }
      }
      files.push({ path: 'data/pack.json', text: JSON.stringify(pack, null, 2) + '\n' });
      // Slot-Bilder (A/B/C) → slot/<K>-<Zeit>.<ext>, data/slot.json
      let slot = null;
      for (const K of ['A', 'B', 'C', 'M', 'S', 'W']) {
        const v = images['s' + K]; if (v === 'keep' || v === undefined) continue;
        slot = slot || JSON.parse((await ghText('data/slot.json')) || '{}');
        const old = (slot[K] || {}).img; if (old && /^slot\//.test(old)) files.push({ path: old, del: true });
        slot[K] = { ...(slot[K] || {}), name: (slot[K] || {}).name || ({ A: 'Bild 1', B: 'Bild 2', C: 'Bild 3', M: '3×3-Symbol', S: 'Scatter', W: 'Wild' })[K], img: '' };
        if (v === null) continue;
        const d = dataUrl(v), path = `slot/${K}-${st}.${d.ext}`;
        files.push({ path, b64: d.b64 }); fresh[path] = v; slot[K].img = path;
      }
      if (slot) files.push({ path: 'data/slot.json', text: JSON.stringify(slot, null, 2) + '\n' });
      await ghCommit('Editor: Pack-Cover, Rückseite, App-Icon, Slot-Bilder', files);
      return { ok: true, pack, slot };
    }
  };

  /* ---------- Einheitliche Schnittstelle ---------- */
  const BE = {
    mode: LOCAL ? 'local' : 'github', fresh, OWNER, REPO,
    hasToken: () => !!ls.get(TK),
    setToken: t => ls.set(TK, (t || '').trim()),
    async checkToken() {
      const r = await gh('GET', repo(''));
      if (!r.permissions || !r.permissions.push) throw new Error('Der Token darf nicht in das Repository schreiben (Contents: Read and write fehlt)');
      return true;
    },
    async post(path, body) {
      if (LOCAL) {
        const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Speichern fehlgeschlagen'); return j;
      }
      if (!GHB[path]) throw new Error('unbekannt');
      return GHB[path](JSON.parse(JSON.stringify(body)));
    },
    async json(path) {
      if (LOCAL) { const r = await fetch(path, { cache: 'no-store' }); if (!r.ok) return null; return r.json(); }
      const t = await ghText(path); return t == null ? null : JSON.parse(t);
    },
    src(path) { return path ? (fresh[path] || path) : null; }
  };
  window.BE = BE;
})();
