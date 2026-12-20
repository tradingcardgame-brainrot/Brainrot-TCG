#!/usr/bin/env python3
"""Karten-Editor – lokaler Server (ohne KI, ohne Internet, nur Python-Standardbibliothek).

Startet einen kleinen Webserver im Projektordner:
  http://localhost:8777/tools/editor/   → Editor
  http://localhost:8777/                → das Spiel zum Testen
Speichern schreibt Bilder nach artworks/ und aktualisiert data/cards.json.
"""
import base64, json, os, re, shutil, sys, threading, time, webbrowser
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CARDS = os.path.join(ROOT, 'data', 'cards.json')
TYPESF = os.path.join(ROOT, 'data', 'types.json')
PACKF = os.path.join(ROOT, 'data', 'pack.json')
PACKS = os.path.join(ROOT, 'packs')
ICONS = os.path.join(ROOT, 'icons')
ART = os.path.join(ROOT, 'artworks')
BACKUP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'backups')
PORT = int(os.environ.get('PORT', '8777'))
SLOTS = ('art', 'cut', 'cutL', 'cutR', 'bg')  # cutL/cutR: Trilogie (15.12.2026)
EXT = {'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp'}
lock = threading.Lock()
API_V = 4  # Version der Server-Schnittstelle; der Editor prüft sie beim Start (4: Gens)
GENS = os.path.join(ROOT, 'data', 'gens.json')
GEN_RAR = ('p1', 'p2', 'p3', 'p4', 's1', 's2', 's3', 's4', 's5', 'x1', 'x2', 'x3', 'x4', 'k1', 'k2', 'u2')
DES_RAR = ('d1', 'x4', 'u2')  # Design-Karten 601–699


def read_gens():
    if not os.path.exists(GENS):
        return {'gens': []}
    with open(GENS, encoding='utf-8') as f:
        return json.load(f)


def gens_text(data):
    """Wie cards.json: eine Karte pro Zeile."""
    out = []
    for g in data.get('gens', []):
        head = {k: v for k, v in g.items() if k != 'cards'}
        h = json.dumps(head, ensure_ascii=False)[:-1]
        out.append(h + ', "cards": [\n' + ',\n'.join(json.dumps(c, ensure_ascii=False) for c in g.get('cards', [])) + '\n]}')
    return '{\n"gens": [\n' + ',\n'.join(out) + '\n]\n}\n'


def clean_gens(gens):
    """Gens prüfen: Nummern, Seltenheiten, Karten-IDs = Gen × 10.000 + Nr."""
    out = []
    for g in gens or []:
        gid = int(g['id'])
        if gid < 2 or gid > 99:
            raise ValueError('Ungültige Gen-Nummer')
        cards = []
        for c in g.get('cards', []):
            no = int(c['no'])
            if no < 1 or no > 9999 or int(c['id']) != gid * 10000 + no:
                raise ValueError(f'Ungültige Karten-Nummer in Gen {gid}')
            if c.get('rarity') not in GEN_RAR:
                raise ValueError(f'Seltenheit {c.get("rarity")} gibt es nicht')
            c['gen'] = gid
            cards.append(c)
        pk = g.get('pack') if re.match(r'^packs/gen\d+-[\w-]+\.(png|jpe?g|webp)$', str(g.get('pack') or '')) else None
        out.append({'id': gid, 'name': str(g.get('name') or f'Gen {gid}').strip()[:24], 'sub': str(g.get('sub') or '').strip()[:40],
                    'live': bool(g.get('live')), 'pack': pk, 'cards': cards})
    return {'gens': out}


def write_gens(data):
    tmp = GENS + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        f.write(gens_text(data))
    json.load(open(tmp, encoding='utf-8'))
    os.replace(tmp, GENS)


def read_cards():
    with open(CARDS, encoding='utf-8') as f:
        return json.load(f)


def write_cards(data):
    """Eine Karte pro Zeile – gut lesbar und GitHub zeigt Änderungen pro Karte."""
    head = {k: v for k, v in data.items() if k != 'cards'}
    lines = ['{']
    for k, v in head.items():
        lines.append(f'{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)},')
    lines.append('"cards": [')
    cards = data.get('cards', [])
    lines.append(',\n'.join(json.dumps(c, ensure_ascii=False) for c in cards))
    lines.append(']')
    lines.append('}')
    tmp = CARDS + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')
    json.load(open(tmp, encoding='utf-8'))  # Sicherheitsprüfung vor dem Ersetzen
    os.replace(tmp, CARDS)


def backup_once():
    os.makedirs(BACKUP, exist_ok=True)
    stamp = time.strftime('%Y-%m-%d_%H-%M-%S')
    shutil.copy2(CARDS, os.path.join(BACKUP, f'cards_{stamp}.json'))
    olds = sorted(f for f in os.listdir(BACKUP) if f.startswith('cards_'))
    for f in olds[:-30]:  # die letzten 30 Sicherungen behalten
        os.remove(os.path.join(BACKUP, f))


def write_json(path, obj):
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write('\n')
    json.load(open(tmp, encoding='utf-8'))
    os.replace(tmp, path)


def decode(v, allowed=EXT):
    m = re.match(r'data:(image/[a-z]+);base64,(.*)', v or '', re.S)
    if not m or m.group(1) not in allowed:
        raise ValueError('Bildformat nicht erkannt (PNG, JPG oder WebP)')
    return allowed[m.group(1)], base64.b64decode(m.group(2))


BUILTIN = {'feuer', 'wasser', 'pflanze', 'elektro', 'psycho', 'normal'}
HEX = re.compile(r'^#[0-9a-fA-F]{6}$')


def save_types(req):
    out = {}
    for k, v in (req.get('types') or {}).items():
        if k in BUILTIN or not re.fullmatch(r'[a-z0-9_]{1,32}', k) or not isinstance(v, dict):
            continue
        n = str(v.get('n', '')).strip()[:18] or k
        a, b = str(v.get('a', '')), str(v.get('b', ''))
        if not HEX.match(a) or not HEX.match(b):
            raise ValueError(f'Farbe für {n} ungültig')
        out[k] = {'n': n, 'a': a.lower(), 'b': b.lower(), 'g': re.sub(r'[^a-z]', '', str(v.get('g', 'funke')))[:16] or 'funke'}
    write_json(TYPESF, {'types': out})
    return out


def bump_icon_version():
    """Hängt ?v=… an die Icon-Links, damit Browser das neue Icon laden."""
    v = str(int(time.time()))
    for path, pat in ((os.path.join(ROOT, 'index.html'), r'(icons/(?:apple-touch-icon|icon-192|icon-512)\.png)(\?v=\d+)?'),
                      (os.path.join(ROOT, 'manifest.webmanifest'), r'(icons/icon-(?:192|512)\.png)(\?v=\d+)?'),
                      (os.path.join(ROOT, 'css', 'app.css'), r'(icons/icon-192\.png)(\?v=\d+)?')):
        if not os.path.exists(path):
            continue
        txt = open(path, encoding='utf-8').read()
        new = re.sub(pat, lambda m: f'{m.group(1)}?v={v}', txt)
        if new != txt:
            with open(path, 'w', encoding='utf-8') as f:
                f.write(new)


def save_gen(req):
    pack = {}
    if os.path.exists(PACKF):
        pack = json.load(open(PACKF, encoding='utf-8'))
    p = req.get('pack') or {}
    for k in ('name', 'subtitle', 'title', 'genLabel'):
        if k in p:
            pack[k] = str(p[k]).strip()[:40]
    imgs = req.get('images') or {}
    os.makedirs(PACKS, exist_ok=True)
    stamp = time.strftime('%Y%m%d-%H%M%S')
    for slot in ('cover', 'back', 'promo'):  # promo: Cover des Promo-Packs (15.12.2026)
        v = imgs.get(slot, 'keep')
        if v == 'keep':
            continue
        if v is None:
            pack[slot] = None
            continue
        ext, data = decode(v)
        for f in os.listdir(PACKS):  # alte, vom Editor angelegte Dateien entfernen
            if re.fullmatch(rf'{slot}-\d{{8}}-\d{{6}}\.(png|jpe?g|webp)', f):
                os.remove(os.path.join(PACKS, f))
        name = f'{slot}-{stamp}.{ext}'
        with open(os.path.join(PACKS, name), 'wb') as f:
            f.write(data)
        pack[slot] = f'packs/{name}'
    # Slot-Bilder (A/B/C) → slot/<K>-<Zeit>.<ext>, data/slot.json
    slotf = os.path.join(ROOT, 'data', 'slot.json')
    sl = None
    for K in ('A', 'B', 'C', 'M', 'S', 'W', 'H'):
        v = imgs.get('s' + K, 'keep')
        if v == 'keep':
            continue
        if sl is None:
            sl = json.load(open(slotf, encoding='utf-8')) if os.path.exists(slotf) else {}
        old = (sl.get(K) or {}).get('img') or ''
        if old.startswith('slot/') and os.path.exists(os.path.join(ROOT, old)):
            os.remove(os.path.join(ROOT, old))
        sl[K] = {**(sl.get(K) or {}), 'name': (sl.get(K) or {}).get('name') or {'A': 'Bild 1', 'B': 'Bild 2', 'C': 'Bild 3', 'M': '3×3-Symbol', 'S': 'Scatter', 'W': 'Wild', 'H': 'Händler'}[K], 'img': ''}
        if v is None:
            continue
        ext, data = decode(v)
        os.makedirs(os.path.join(ROOT, 'slot'), exist_ok=True)
        name = f'slot/{K}-{stamp}.{ext}'
        with open(os.path.join(ROOT, name), 'wb') as f:
            f.write(data)
        sl[K]['img'] = name
    if sl is not None:
        with open(slotf, 'w', encoding='utf-8') as f:
            f.write(json.dumps(sl, ensure_ascii=False, indent=2) + '\n')
    icon = imgs.get('icon', 'keep')
    if isinstance(icon, dict):
        os.makedirs(ICONS, exist_ok=True)
        for key, fname in (('i180', 'apple-touch-icon.png'), ('i192', 'icon-192.png'), ('i512', 'icon-512.png')):
            ext, data = decode(icon.get(key), {'image/png': 'png'})
            with open(os.path.join(ICONS, fname), 'wb') as f:
                f.write(data)
        bump_icon_version()
    write_json(PACKF, pack)
    return pack


def remove_slot_files(num, slot):
    if not os.path.isdir(ART):
        return
    for f in os.listdir(ART):
        if re.fullmatch(rf'{num}_{slot}\.(png|jpe?g|webp)', f, re.I):
            os.remove(os.path.join(ART, f))


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, fmt, *args):
        pass  # ruhig bleiben

    def do_GET(self):
        if self.path.split('?')[0] == '/api/version':
            return self._json(200, {'v': API_V})
        return super().do_GET()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if self.path not in ('/api/save', '/api/types', '/api/gen', '/api/gens'):
            return self._json(404, {'error': 'unbekannt'})
        try:
            n = int(self.headers.get('Content-Length', '0'))
            req = json.loads(self.rfile.read(n).decode('utf-8'))
            if self.path == '/api/types':
                with lock:
                    return self._json(200, {'ok': True, 'types': save_types(req)})
            if self.path == '/api/gen':
                with lock:
                    return self._json(200, {'ok': True, 'pack': save_gen(req)})
            if self.path == '/api/gens':
                with lock:
                    data = clean_gens(req.get('gens'))
                    packs = req.get('packs') or {}
                    pdir = os.path.join(ROOT, 'packs')
                    os.makedirs(pdir, exist_ok=True)
                    for gid, v in packs.items():
                        g = next((x for x in data['gens'] if x['id'] == int(gid)), None)
                        if g is None:
                            continue
                        for fn in os.listdir(pdir):
                            if re.match(rf'^gen{int(gid)}-[\w-]+\.(png|jpe?g|webp)$', fn):
                                os.remove(os.path.join(pdir, fn))
                        if v is None:
                            g['pack'] = None
                            continue
                        m = re.match(r'data:(image/[a-z]+);base64,(.*)', v, re.S)
                        if not m or m.group(1) not in EXT:
                            return self._json(400, {'error': 'Pack-Bild: Format nicht erkannt'})
                        name = f'gen{int(gid)}-{time.strftime("%Y%m%d-%H%M%S")}.{EXT[m.group(1)]}'
                        with open(os.path.join(pdir, name), 'wb') as f:
                            f.write(base64.b64decode(m.group(2)))
                        g['pack'] = f'packs/{name}'
                    write_gens(data)
                    return self._json(200, {'ok': True, 'gens': data['gens']})
            card, images = req['card'], req.get('images', {})
            cid = int(card['id'])
            num = f'{cid:03d}'
            gen = int(req.get('gen') or 1)
            with lock:
                data = read_cards() if gen == 1 else read_gens()
                lst = data['cards'] if gen == 1 else next((g['cards'] for g in data['gens'] if int(g['id']) == gen), None)
                if lst is None:
                    return self._json(400, {'error': f'Gen {gen} gibt es nicht'})
                idx = next((i for i, c in enumerate(lst) if int(c.get('id', -1)) == cid), None)
                if idx is None:
                    return self._json(400, {'error': f'Karte {num} gibt es nicht'})
                backup_once()
                old = lst[idx]
                img = dict(old.get('img') or {})
                os.makedirs(ART, exist_ok=True)
                for slot in SLOTS:
                    v = images.get(slot, 'keep')
                    if v == 'keep':
                        continue
                    remove_slot_files(num, slot)
                    if v is None:
                        img[slot] = None
                        continue
                    m = re.match(r'data:(image/[a-z]+);base64,(.*)', v, re.S)
                    if not m or m.group(1) not in EXT:
                        return self._json(400, {'error': f'Bildformat für {slot} nicht erkannt'})
                    name = f'{num}_{slot}.{EXT[m.group(1)]}'
                    with open(os.path.join(ART, name), 'wb') as f:
                        f.write(base64.b64decode(m.group(2)))
                    img[slot] = f'artworks/{name}'
                rar = card.get('rarity')
                # Feste Felder nie überschreiben
                for k in (('id', 'rarity', 'variant') if gen == 1 else ('id', 'variant', 'gen', 'no', 'src')):
                    card[k] = old.get(k)
                if gen > 1 and card.get('rarity') not in GEN_RAR:
                    card['rarity'] = old.get('rarity')
                if gen == 1 and 600 < cid < 700 and rar in DES_RAR:
                    card['rarity'] = rar
                merged = {**old, **card, 'img': {s: img.get(s) for s in SLOTS if s in ('art', 'cut', 'bg') or img.get(s)}}
                try:  # Häkchen „Begrenzt“: lim gesetzt = begrenzt, fehlt = unbegrenzt
                    lim = int(card.get('lim') or 0)
                except (TypeError, ValueError):
                    lim = 0
                if (gen > 1 or 600 < cid < 700) and lim >= 1:
                    merged['lim'] = min(999, lim)
                else:
                    merged.pop('lim', None)
                lst[idx] = merged
                write_cards(data) if gen == 1 else write_gens(data)
            return self._json(200, {'ok': True, 'card': merged})
        except Exception as e:  # Fehler verständlich zurückgeben
            return self._json(500, {'error': str(e)})


def main():
    if not os.path.exists(CARDS):
        print('data/cards.json fehlt – der Editor muss im Projektordner liegen (tools/editor/).')
        sys.exit(1)
    try:
        srv = ThreadingHTTPServer(('127.0.0.1', PORT), H)
    except OSError:
        print(f'Port {PORT} ist belegt – läuft der Editor schon? Sonst: PORT=8778 python3 tools/editor/server.py')
        sys.exit(1)
    url = f'http://localhost:{PORT}/tools/editor/'
    print('Karten-Editor läuft:', url)
    print('Spiel zum Testen:   ', f'http://localhost:{PORT}/')
    print('Beenden: dieses Fenster schließen oder Ctrl + C')
    threading.Timer(.8, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
