#!/bin/bash
# Test-Stand (js/next, css/next.css) für alle freigeben: kopiert nach js/beta + css/beta.css. Danach prüfen, committen, pushen.
set -e; cd "$(dirname "$0")/.."
python3 - <<'P'
import re,glob,shutil,os
for f in glob.glob('js/next/*.js'):
    s=open(f).read()
    if f.endswith('/beta.js'): s=s.replace(' <small class="muted">nur für dich sichtbar</small>','')
    open('js/beta/'+os.path.basename(f),'w').write(s)
s=open('css/next.css').read(); a=s.find('/* ============ 1.23 (Test mit chrisslock): Flackern'); b=s.find('/*',a+10)
b=s.find('\n\n',a)+2; open('css/beta.css','w').write(s[:a]+s[b:])
n=open('css/look-next.css').read(); i=n.find('\n\n')
if n[i:].strip(): open('css/look.css','a').write('\n/* ===== aus look-next.css freigegeben ===== */'+n[i:]); open('css/look-next.css','w').write(n[:i]+'\n\n')
P
python3 tools/mkdark.py >/dev/null; node tools/mkchip.mjs; for f in js/*.js js/beta/*.js js/next/*.js server/src/*.js; do node --check "$f"; done; echo "js/beta = js/next, look-next.css geleert"
