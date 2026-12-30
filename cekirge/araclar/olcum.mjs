// Hamle kalitesi ile güç arasındaki bağı ölçer: her güçteki rakipleri birbiriyle oynatır, oyunları uygulamadaki gibi tartar.
// node araclar/olcum.mjs <oyun sayısı>   (js/seviye.js içindeki KALITE tablosu bundan gelir)
import { spawn } from 'node:child_process'; import { Worker, isMainThread, parentPort } from 'node:worker_threads'; import { availableParallelism } from 'node:os'; import { fileURLToPath } from 'node:url';
import { Konum, yaz } from '../js/kurallar.js'; import { basamakla, basamak, kazanma } from '../js/seviye.js'; import { Uci, SF_YOL, SF_TABAN } from '../js/uci.js'; import { duzelt } from '../js/rapor.js';
const GUC = [300, 500, 700, 900, 1100, 1300, 1500, 1800, 2100, 2400];
if (isMainThread) {
  const n = +process.argv[2] || 6, is = [], T = {}; for (let i = 0; i < n; i++) for (const g of GUC) is.push(g);
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, () => new Promise(bit => { const w = new Worker(new URL(import.meta.url)), v = () => { const j = is.shift(); if (j) w.postMessage(j); else { w.postMessage(0); setTimeout(() => { w.terminate(); bit(); }, 200); } }; w.on('message', ([g, l]) => { for (const o of l) if (o !== null) (T[g] ??= []).push(o); v(); }); v(); })));
  for (const [g, l] of Object.entries(T)) { l.sort((x, y) => x - y); console.log(g, 'örnek', l.length, 'ortalama', (l.reduce((x, y) => x + y) / l.length).toFixed(2), 'ortanca', l[l.length >> 1].toFixed(2), 'aralık', l[Math.floor(l.length * .15)].toFixed(1), l[Math.floor(l.length * .85)].toFixed(1)); }
} else {
  const p = spawn('node', [fileURLToPath(new URL('../' + SF_YOL, import.meta.url))]); let t = ''; const u = new Uci(s => p.stdin.write(s + '\n')); p.stdout.on('data', d => { t += d; const l = t.split('\n'); t = l.pop(); l.forEach(s => u.satir(s.trim())); });
  parentPort.on('message', async g => {
    if (!g) return p.kill(); const k = new Konum(), y = [], q = [];
    for (let i = 0; i < 100 && !k.bitti(); i++) { let h; if (g >= SF_TABAN) h = (await u.sor({ hamleler: y }, { elo: g, git: 'movetime 120' })).iyi; else h = yaz(basamakla(k, basamak(g), { sure: 1000 }).hamle); y.push(h); k.oyna(k.bul(h)); }
    const s = new Konum(); for (let i = 0; i <= y.length; i++) { const b = s.bitti(); q.push(b ? { puan: b.kazanan ? -30000 : 0, iyi: '' } : await u.sor({ hamleler: y.slice(0, i) }, { git: 'nodes 60000' })); if (y[i]) s.oyna(s.bul(y[i])); }
    const d = duzelt(q, y), P = d.map((x, i) => i % 2 ? -x.puan : x.puan), o = r => { const l = []; for (let j = r > 0 ? 0 : 1; j < y.length; j += 2) { const e = P[j] * r, z = P[j + 1] * r; if (Math.abs(e) > 900 && Math.abs(z) > 900) continue; l.push(y[j] === d[j].iyi ? 0 : Math.min(40, Math.max(0, kazanma(e) - kazanma(z)))); } return l.length < 8 ? null : l.reduce((x, z) => x + z, 0) / l.length; };
    parentPort.postMessage([g, [o(1), o(-1)]]);
  });
}
