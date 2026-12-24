/* Baut js/next/chipdata.js (Items, Chancen, Casino-Tree für die App) aus server/src/chip.js – eine Quelle für Server und App.
   Nach jeder Änderung an chip.js:  node tools/mkchip.mjs */
import * as C from '../server/src/chip.js'; import fs from 'node:fs';
const D = { ep: C.EP_CHIP, wag: C.CT_WAG, cr: C.CR, items: Object.fromEntries(Object.entries(C.ITEMS).map(([k, i]) => [k, { r: i.r, n: i.n, d: i.d, ...(i.fx ? { a: 1 } : {}), ...(i.fx && i.fx.free ? { fr: 1 } : {}), ...(i.h ? { h: i.h } : {}) }])), skins: C.SKINS, bgs: C.BGS, gw: C.GOLD_W,
  ct: C.CT, cost: C.CT.map((_, i) => C.ctCost(i + 1)), cb: C.CB };
fs.writeFileSync(new URL('../js/next/chipdata.js', import.meta.url), `/* ERZEUGT von tools/mkchip.mjs aus server/src/chip.js – nicht von Hand ändern */\nwindow.CHIPD = ${JSON.stringify(D)};\n`);
