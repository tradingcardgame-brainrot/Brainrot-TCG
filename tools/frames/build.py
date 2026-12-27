"""Baut icons/fr/*.webp aus tools/frames/frames.js. Aufruf: python3 tools/frames/build.py [nur-diese] (braucht playwright + pillow)"""
import asyncio, base64, functools, http.server, io, os, sys, threading
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); OUT = os.path.join(ROOT, 'icons', 'fr'); os.makedirs(OUT, exist_ok=True); F = 12
async def main(only):
    from playwright.async_api import async_playwright
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); pg = await b.new_page(); pg.on('console', lambda m: print(m.type, m.text[:900])); pg.on('pageerror', lambda e: print('ERR', e))
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/tools/frames/frames.html'); await pg.wait_for_timeout(500)
        img = lambda d: Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGBA')
        for k in ['tape', 'lichter', 'lichterA', 'lichterB', 'neon', 'neonA', 'magma', 'magmaA', 'drache']:
            if only and k not in only: continue
            if k == 'drache':
                fr = [img(await pg.evaluate(f"FRAMES.drache({i},{F}).toDataURL('image/png')")) for i in range(F)]; fr = [x.resize((256, 256), Image.LANCZOS) for x in fr]; w = fr[0].width; s = Image.new('RGBA', (w, w * F))
                for i, x in enumerate(fr): s.paste(x, (0, i * w))
                s.save(f'{OUT}/drache-lauf.webp', quality=72, method=6); fr[0].save(f'{OUT}/drache.webp', quality=84, method=6)
            else: img(await pg.evaluate(f"FRAMES.{k}().toDataURL('image/png')")).save(f'{OUT}/{k}.webp', quality=84, method=6)
        await b.close()
asyncio.run(main(sys.argv[1:]))
