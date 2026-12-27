/* Baut js/next/chipdata.js (Items, Chancen, Casino-Tree für die App) aus server/src/chip.js – eine Quelle für Server und App.
   Nach jeder Änderung an chip.js:  node tools/mkchip.mjs */
import * as C from '../server/src/chip.js'; import { SUP } from '../server/src/slot.js'; import fs from 'node:fs';
const D = { ep: C.EP_CHIP, wag: C.CT_WAG, cr: C.CR, items: Object.fromEntries(Object.entries(C.ITEMS).map(([k, i]) => [k, { r: i.r, n: i.n, d: i.d, ...(i.fx ? { a: 1 } : {}), ...(i.fx && i.fx.free ? { fr: 1 } : {}), ...(i.h ? { h: i.h } : {}), ...(i.nx ? { nx: 1 } : {}), ...(i.chip ? { chip: i.chip } : {}) }])), skins: C.SKINS, bgs: C.BGS, skr: C.SKR, csk: C.CSK, csw: C.CSW, csb: C.CSB, bgr: C.BGR, rw: C.RW, nx: C.NEXT, cf: C.CRAFT, sup: { v: SUP.VAL, g: { x: SUP.g.x, top: SUP.g.top, cap: SUP.g.cap, s: SUP.g.sym.map(x => x[0]) }, m: { x: SUP.m.x, top: SUP.m.top, cap: SUP.m.cap, s: SUP.m.sym.map(x => x[0]) } },
  ct: C.CT, cost: C.CT.map((_, i) => C.ctCost(i + 1)), cb: C.CB };
fs.writeFileSync(new URL('../js/next/chipdata.js', import.meta.url), `/* ERZEUGT von tools/mkchip.mjs aus server/src/chip.js – nicht von Hand ändern */\nwindow.CHIPD = ${JSON.stringify(D)};\n`);
