/** Puts screenshots on one sheet: node scripts/r2n-sheet.mjs out.png columns width file... */

import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const [out, cols, width, ...files] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: cols * (Number(width) + 12) + 12, height: 800 } });
await p.setContent(`<body style="margin:0;padding:12px;background:#777;display:grid;grid-template-columns:repeat(${cols},${width}px);gap:12px;align-items:start">` + files.map((f) => `<img style="width:${width}px" src="data:image/png;base64,${readFileSync(f).toString('base64')}">`).join('') + '</body>');
await p.waitForTimeout(200); await p.screenshot({ path: out, fullPage: true }); await b.close();
