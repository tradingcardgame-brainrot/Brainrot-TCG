"""Erzeugt die kleinen Kartenbilder (artworks/mini, max. 400 px) und die unscharfen Vorschauen (data/lqip.json).
Nach neuen/geänderten Artworks ausführen:  python3 tools/mini.py   (braucht Pillow mit WebP)
Quelle: jedes Bild in artworks/thumbs; als Vorlage dient das Original artworks/<name>.* (sonst das Vorschaubild)."""
import os, json, base64, io, glob
from PIL import Image
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
T = 'artworks/thumbs'; os.makedirs('artworks/mini', exist_ok=True); q = {}
for f in sorted(os.listdir(T)):
    base = f.rsplit('.', 1)[0]
    cands = [p for p in glob.glob(f'artworks/{base}.*') if os.path.isfile(p)]
    im = Image.open(cands[0] if cands else os.path.join(T, f)); im.load()
    alpha = im.mode in ('RGBA', 'LA') or 'transparency' in im.info
    im = im.convert('RGBA' if alpha else 'RGB')
    m = im.copy(); m.thumbnail((400, 400), Image.LANCZOS); m.save(f'artworks/mini/{base}.webp', 'WEBP', quality=74, method=6)
    if base.split('_')[-1] in ('art', 'bg'):
        s = im.copy(); s.thumbnail((24, 24), Image.LANCZOS); b = io.BytesIO(); s.convert('RGB').save(b, 'WEBP', quality=45)
        q[base] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
m = sorted(f.rsplit('.', 1)[0] for f in os.listdir('artworks/mini'))
json.dump({'q': q, 'm': m}, open('data/lqip.json', 'w'), separators=(',', ':'))
print(f'{len(m)} kleine Bilder, {len(q)} Vorschauen')
