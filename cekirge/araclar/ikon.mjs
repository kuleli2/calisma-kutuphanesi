// İkonları üretir: node araclar/ikon.mjs (Playwright gerekir)
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const kok = new URL('..', import.meta.url).pathname, b = await chromium.launch(), p = await b.newPage({ viewport: { width: 512, height: 512 } });
globalThis.document = { createElement: () => ({}) }; const { yuz } = await import(kok + 'js/yuz.js'); const s = yuz('ece', 'imali').innerHTML;
await p.setContent(`<style>body{margin:0;background:#8ea5cc}div{position:absolute;inset:52px 52px 0;}svg{width:100%;height:100%}</style><div>${s}</div>`); for (const n of [512, 192]) { await p.setViewportSize({ width: 512, height: 512 }); await p.screenshot({ path: `${kok}ikon-${n}.png` }); }
await p.setViewportSize({ width: 192, height: 192 }); await p.addStyleTag({ content: 'div{inset:20px 20px 0!important}' }); await p.screenshot({ path: `${kok}ikon-192.png` }); await b.close();
