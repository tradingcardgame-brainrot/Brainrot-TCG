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
ART = os.path.join(ROOT, 'artworks')
BACKUP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'backups')
PORT = int(os.environ.get('PORT', '8777'))
SLOTS = ('art', 'cut', 'bg')
EXT = {'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp'}
lock = threading.Lock()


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
        if self.path != '/api/save':
            return self._json(404, {'error': 'unbekannt'})
        try:
            n = int(self.headers.get('Content-Length', '0'))
            req = json.loads(self.rfile.read(n).decode('utf-8'))
            card, images = req['card'], req.get('images', {})
            cid = int(card['id'])
            num = f'{cid:03d}'
            with lock:
                data = read_cards()
                idx = next((i for i, c in enumerate(data['cards']) if int(c.get('id', -1)) == cid), None)
                if idx is None:
                    return self._json(400, {'error': f'Karte {num} gibt es nicht'})
                backup_once()
                old = data['cards'][idx]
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
                # Feste Felder nie überschreiben
                for k in ('id', 'rarity', 'variant'):
                    card[k] = old.get(k)
                merged = {**old, **card, 'img': {s: img.get(s) for s in SLOTS}}
                data['cards'][idx] = merged
                write_cards(data)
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
