#!/usr/bin/env python3
"""Dark Mode: baut css/dark.css aus css/look.css + tools/dark-extra.css und css/dark-next.css aus css/look-next.css (nur Tester).
Jede Farbe wird je nach Einsatz (Schrift, Fläche, Schatten) umgerechnet – Regeln und Reihenfolge bleiben gleich,
deshalb ersetzt css/dark.css die helle Datei komplett (nie zusammen laden).
Nach JEDER Änderung an look.css / look-next.css neu ausführen:  python3 tools/mkdark.py"""
import re, math, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
rd = lambda p: open(os.path.join(R, p), encoding='utf8').read()

def lch(r, g, b):
    f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    r, g, b = (f(v / 255) for v in (r, g, b))
    l, m, s = (.4122214708*r+.5363325363*g+.0514459929*b) ** (1/3), (.2119034982*r+.6806995451*g+.1073969566*b) ** (1/3), (.0883024619*r+.2817188376*g+.6299787005*b) ** (1/3)
    L, a, B = .2104542553*l+.7936177850*m-.0040720468*s, 1.9779984951*l-2.4285922050*m+.4505937099*s, .0259040371*l+.7827717662*m-.8086757660*s
    return L, math.hypot(a, B), math.degrees(math.atan2(B, a)) % 360
def rgb(L, C, h):
    a, b = C * math.cos(math.radians(h)), C * math.sin(math.radians(h))
    l, m, s = (L+.3963377774*a+.2158037573*b) ** 3, (L-.1055613458*a-.0638541728*b) ** 3, (L-.0894841775*a-1.2914855480*b) ** 3
    v = (4.0767416621*l-3.3077115913*m+.2309699292*s, -1.2684380046*l+2.6097574011*m-.3413193965*s, -.0041960863*l-.7034186147*m+1.7076147010*s)
    f = lambda c: 12.92 * c if c <= .0031308 else 1.055 * c ** (1/2.4) - .055
    return tuple(max(0, min(255, round(255 * f(max(0, c))))) for c in v)
def parse(t):
    if t[0] == '#':
        h = t[1:]; h = ''.join(c * 2 for c in h) if len(h) in (3, 4) else h
        return [int(h[i:i+2], 16) for i in (0, 2, 4)] + [int(h[6:8], 16) / 255 if len(h) == 8 else 1]
    n = [float(x) for x in re.findall(r'[\d.]+', t)]; return n[:3] + [n[3] if len(n) > 3 else 1]
def out(c, a=1): return '#%02x%02x%02x' % tuple(c) if a >= 1 else 'rgba(%d,%d,%d,%s)' % (*c, ('%.3f' % a).rstrip('0').rstrip('.'))
LINE = (170, 195, 230)
def surf(L):  # helle Fläche → dunkle Fläche: je weißer, desto weiter vorn
    P = [(.70, .43), (.80, .37), (.86, .325), (.92, .245), (.945, .215), (.965, .25), (.985, .285), (1, .30)]
    if L <= P[0][0]: return P[0][1]
    for (a, x), (b, y) in zip(P, P[1:]):
        if L <= b: return x + (y - x) * (L - a) / (b - a)
    return P[-1][1]
def text(t):
    r, g, b, a = parse(t); L, C, h = lch(r, g, b)
    if L < .75 and C < .047: return out(rgb(min(.96, 1.2 - .84 * L), min(C, .02), 255), a)
    if 60 <= h <= 112 and L < .45 and C < .1: return t       # dunkle Schrift auf Gelb
    if L < .7 and C >= .047: return out(rgb(.8, min(C, .13), h), a)
    return t
def face(t):
    r, g, b, a = parse(t); L, C, h = lch(r, g, b)
    if a < 1 and L < .7 and C < .075 and 230 < h < 280: C = .03  # blaugraue Schleier
    if C < .047:
        if L >= .7:
            if a < .6: return out((255, 255, 255), a * .13)
            return out(rgb(surf(L), .022, 256), a)
        if a < 1: return out(LINE, a) if a < .45 else out((4, 7, 12), min(.86, a + .14))
        return t
    if L > .76 and C < .1: return out(rgb(.37, max(.045, C * .95), h), a)
    return t
def tint(t):  # Farbkeile in den Kacheln: immer farbig, auch wenn der helle Ton fast weiß war
    r, g, b, a = parse(t); L, C, h = lch(r, g, b); return out(rgb(.38, max(.06, min(.1, C * 1.5)), h), a)
SHAPE = re.compile(r'(rect|circle|\.bg|\.hill|\.h2|\.lf\d)$')
def shadow(v, ring_white='#2b3647'):
    segs, d, cur = [], 0, ''
    for ch in v:
        d += (ch == '(') - (ch == ')')
        if ch == ',' and d == 0: segs.append(cur); cur = ''
        else: cur += ch
    segs.append(cur); res = []
    for s in segs:
        nums = re.findall(r'(?<![\w#.(,-])-?[\d.]+(?:px|em)?(?![\w%)])', re.sub(r'\([^()]*(\([^()]*\)[^()]*)*\)', '()', re.sub(COL, '', s)))
        ring = len(nums) >= 4 and re.match(r'-?0?(px|em)?$', nums[2]) and nums[0].strip('px') in ('0', '') and nums[1].strip('px') in ('0', '')
        def one(m):
            r, g, b, a = parse(m[0]); L, C, h = lch(r, g, b)
            if C >= .06 and not (C < .09 and 230 < h < 280): return m[0]
            if L > .75: return ring_white if ring and a >= 1 else out((255, 255, 255), .07 * a)
            return out(LINE, a) if ring else out((0, 0, 0), min(.62, a * 1.7))
        res.append(re.sub(COL, one, s))
    return ','.join(res)
COL = r'#[0-9a-fA-F]{3,8}\b|rgba?\([\d., ]+\)'
KEEP = re.compile(r'\.sy\b|\.sy-|\.rim-|\.wh-l|\.tr-c|\.tw-t|\.tw-g[.)]|\.tw-g header|\.tr-desk|\.hp-t|\.sl3-gc|\.btn\.prime small|\.cta .*small|#slDefs')
KEEP2 = re.compile(r'\.lock|:disabled|\.off em')
TXT = re.compile(r'^(color|fill|stroke|caret-color|-webkit-text-fill-color|--ink|--mut)$')
def decl(sel, p, v, block):
    if not re.search(COL, v) and 'var(--deep)' not in v: return v
    if KEEP.search(sel) and not (KEEP2.search(sel)) and not p.startswith('box-shadow'): return v
    urls = []; v = re.sub(r'url\((?:"[^"]*"|[^)]*)\)', lambda m: urls.append(m[0]) or f'\x01{len(urls)-1}\x02', v)
    if p in ('fill', 'stroke') and SHAPE.search(sel.split(',')[-1].strip()): v = re.sub(COL, lambda m: face(m[0]), v)
    elif p == '--t': v = re.sub(COL, lambda m: tint(m[0]), v)
    elif TXT.match(p): v = re.sub(COL, lambda m: text(m[0]), v.replace('var(--deep)', 'var(--dic)'))
    elif p in ('box-shadow', 'text-shadow', 'filter', '--sh', '--sh2', '--in'): v = shadow(v)
    elif p == '--tsh': v = '0 1px 3px rgba(0,0,0,.7),0 0 9px rgba(8,12,20,.8)' if v != 'none' else v
    elif p in ('--bgc', '--bg'):
        L, C, h = lch(*parse(v)[:3]); v = out(rgb(.2 if C < .03 else min(L, .24), min(C, .09) if L < .7 else max(.02, C), h if C >= .03 else 258))
    elif p in ('--wa', '--wb', '--pg') and 'color-mix' in v: v = re.sub(r'62%', '46%', v); v = re.sub(r'#fff\b|#f3f7fb', '#1b2430', v)
    elif p == '--line' or p.startswith('border') or p.startswith('outline'):
        def one(m):
            r, g, b, a = parse(m[0]); L, C, h = lch(r, g, b)
            return m[0] if C >= .06 else (out(LINE, min(a, .16) if p == '--line' else a) if L < .75 else out(rgb(.36, .025, 256), a))
        v = re.sub(COL, one, v)
    elif p not in ('--k', '--ki', '--b', '--co', '--acc', '--deep'):
        if 'mask' in block and 'var(--deep)' in v: v = v.replace('var(--deep)', 'var(--dic)')
        v = re.sub(COL, lambda m: face(m[0]), v)
    return re.sub('\x01(\\d+)\x02', lambda m: urls[int(m[1])], v)
def split(body):
    res, d, q, cur = [], 0, None, ''
    for ch in body:
        if q: q = None if ch == q else q
        elif ch in '"\'': q = ch
        elif ch in '()': d += 1 if ch == '(' else -1
        if ch == ';' and not d and not q: res.append(cur); cur = ''
        else: cur += ch
    return res + [cur]
def conv(css):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    def rule(m):
        sel, body = m[1], m[2]; o = []
        for x in split(body):
            if ':' not in x: 
                if x.strip(): o.append(x)
                continue
            p, v = x.split(':', 1); k = p.strip(); imp = '!important' if '!important' in v else ''
            nv = decl(sel, k, v.replace('!important', '').strip(), body)
            o.append(f'{k}:{nv}{imp}')
        return f'{sel}{{{";".join(o)}}}'
    # innerste Blöcke; geschweifte Klammern in data:-URLs kommen nicht vor
    return re.sub(r'\n{2,}', '\n', re.sub(r'([^{}]*)\{([^{}]*)\}', rule, css))
HEAD = '/* AUTOMATISCH ERZEUGT von tools/mkdark.py – nicht von Hand ändern. Dark Mode (ersetzt %s) */\n'
for name, src, extra in [('dark', 'css/look.css', rd('tools/dark-extra.css')), ('dark-next', 'css/look-next.css', '')]:
    css = HEAD % src + conv(rd(src)) + extra
    open(os.path.join(R, f'css/{name}.css'), 'w', encoding='utf8').write(css); print(f'css/{name}.css', len(css))
