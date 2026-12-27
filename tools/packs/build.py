"""Baut die fertigen Pack-Bilder packs/r/*.webp und die Liste data/packs3.json aus data/pack.json und data/gens.json.
Aufruf nach jedem neuen Titelbild oder neuer Gen: python3 tools/packs/build.py (braucht playwright). Fehlt ein Bild, rechnet das Handy es selbst."""
import asyncio, base64, functools, glob, hashlib, http.server, json, os, threading
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); OUT = os.path.join(ROOT, 'packs', 'r'); os.makedirs(OUT, exist_ok=True)
P = json.load(open(f'{ROOT}/data/pack.json')); GS = json.load(open(f'{ROOT}/data/gens.json'))['gens']; T = P.get('title') or P['name']; S = P.get('subtitle', '')
L = [dict(cover=P['cover'], kind='normal', title=T, label='Gen. 1', sub=S), dict(cover=P['cover'], kind='gold', title=T, label='Gen. 1', sub=S), dict(cover=P['promo'], kind='promo', title=T, label='Gen. 1', sub=S)]
for g in GS:
    if g.get('cards'): L += [dict(cover=g.get('pack') or P['cover'], kind=k, title=g['name'], label=f"Gen. {g['id']}", sub=S) for k in ('normal', 'gold')]
async def main():
    from playwright.async_api import async_playwright
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start(); m = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); pg = await b.new_page(); pg.on('console', lambda x: print(x.type, x.text[:500]) if 'GL Driver' not in x.text else None)
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/tools/packs/packs.html'); await pg.wait_for_timeout(600)
        for l in L:
            k, d = await pg.evaluate("async L=>{L.key=PACK3.keyOf(L);const b=await PACK3.render(L,600,.88);if(!b)return[L.key,null];return[L.key,await new Promise(k=>{const f=new FileReader();f.onload=()=>k(f.result);f.readAsDataURL(b)})]}", l)
            if not d: raise SystemExit('leer: ' + k)
            raw = base64.b64decode(d.split(',')[1]); n = f"g{l['label'].split()[-1]}-{l['kind']}-{hashlib.sha1(raw).hexdigest()[:8]}.webp"; open(f'{OUT}/{n}', 'wb').write(raw); m[k] = 'packs/r/' + n; print(k, n, len(raw) // 1024, 'KB')
        await b.close()
    for f in glob.glob(OUT + '/*.webp'):
        if 'packs/r/' + os.path.basename(f) not in m.values(): os.remove(f)
    json.dump({'m': m}, open(f'{ROOT}/data/packs3.json', 'w'), ensure_ascii=False, indent=1)
asyncio.run(main())
