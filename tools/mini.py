"""Erzeugt die kleinen Kartenbilder (artworks/mini, max. 400 px) und die unscharfen Vorschauen (data/lqip.json).
Nach neuen/geänderten Artworks ausführen:  python3 tools/mini.py   (braucht Pillow mit WebP)
Quelle: jedes Bild direkt in artworks/ (und artworks/thumbs); vorhandene, aktuelle kleine Bilder werden übersprungen.
19.12.2026: auch Gen-2-Bilder (Namen wie 20101_art-20261217-123.jpg) – vorher fehlten sie, kleine Karten luden dann das große Original."""
import os, json, base64, io, glob
from PIL import Image
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
import re
T = 'artworks/thumbs'; os.makedirs('artworks/mini', exist_ok=True)
try: q = json.load(open('data/lqip.json')).get('q', {})
except Exception: q = {}
src = {}
for d in (T, 'artworks'):
    for f in sorted(os.listdir(d)):
        p = os.path.join(d, f)
        if os.path.isfile(p) and f.lower().rsplit('.', 1)[-1] in ('png', 'jpg', 'jpeg', 'webp'): src[f.rsplit('.', 1)[0]] = p  # Original schlägt Vorschaubild
for base, p in sorted(src.items()):
    out = f'artworks/mini/{base}.webp'
    isbg = re.search(r'_(art|bg)(-|$)', base) is not None
    if os.path.exists(out) and (base in q or not isbg): continue  # neue Bilder bekommen vom Editor neue Namen
    im = Image.open(p); im.load()
    alpha = im.mode in ('RGBA', 'LA') or 'transparency' in im.info
    im = im.convert('RGBA' if alpha else 'RGB')
    m = im.copy(); m.thumbnail((400, 400), Image.LANCZOS); m.save(out, 'WEBP', quality=74, method=6)
    if isbg:
        s = im.copy(); s.thumbnail((24, 24), Image.LANCZOS); b = io.BytesIO(); s.convert('RGB').save(b, 'WEBP', quality=45)
        q[base] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
m = sorted(f.rsplit('.', 1)[0] for f in os.listdir('artworks/mini'))
json.dump({'q': q, 'm': m}, open('data/lqip.json', 'w'), separators=(',', ':'))
print(f'{len(m)} kleine Bilder, {len(q)} Vorschauen')
