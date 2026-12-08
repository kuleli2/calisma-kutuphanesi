// Listem ikonlarını üretir: public/icons/*.png ve public/favicon.svg.
// PNG'ler depoya kaydedilir; bu betik yalnızca logo değişince çalıştırılır (Playwright gerekir).
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { logoSvg } from './logo.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
mkdirSync(join(root, 'icons'), { recursive: true });
writeFileSync(join(root, 'favicon.svg'), logoSvg());
writeFileSync(join(root, 'icons', 'listem.svg'), logoSvg());

const { chromium } = createRequire(import.meta.url)('playwright');
const jobs = [
  ['icon-192.png', 192, { rounded: true }],
  ['icon-512.png', 512, { rounded: true }],
  ['maskable-192.png', 192, { rounded: false, scale: 0.8 }],
  ['maskable-512.png', 512, { rounded: false, scale: 0.8 }],
  ['apple-touch-icon.png', 180, { rounded: false, scale: 0.9 }],
  ['favicon-32.png', 32, { rounded: true }],
  ['badge-96.png', 96, null], // bildirim çubuğundaki tek renkli küçük işaret (Android)
];
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, o] of jobs) {
  let svg = o ? logoSvg(o) : badgeSvg();
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{width:${size}px;height:${size}px;display:block}</style>${svg}`);
  writeFileSync(join(root, 'icons', name), await page.screenshot({ omitBackground: true }));
  console.log('✓', name);
}
await browser.close();

// Android bildirim rozeti: şeffaf zemin üzerinde beyaz file silueti.
function badgeSvg() {
  return logoSvg({ rounded: false })
    .replace(/<rect[^>]*\/>/, '')
    .replaceAll('#d4d8dc', '#fff').replaceAll('#7d848b', '#fff');
}
