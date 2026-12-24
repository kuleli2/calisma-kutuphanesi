// Klasikleri PDF yapar.  NODE_PATH=$(npm root -g) node uret-klasik.mjs   → klasikler/*.pdf
import {createRequire} from 'module';import fs from 'fs';import A from './k1.mjs';
const B=await import('./k2.mjs').then(m=>m.default).catch(e=>{if(fs.existsSync(new URL('k2.mjs',import.meta.url)))throw e;return[]});
const kok=new URL('.',import.meta.url).pathname,G=/\[\[(.+?)\|(.+?)\]\]/g,resim=g=>`<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice">${g()}</svg>`;
const css=`@page{size:148mm 210mm;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Caladea,Georgia,serif;color:#1b1820;-webkit-print-color-adjust:exact}
.s{width:148mm;height:210mm;position:relative;overflow:hidden;page-break-after:always;background:#fff}.s:last-child{page-break-after:auto}.s>svg{display:block;width:148mm;height:92mm}
.m{padding:6.5mm 12mm 0;font-size:17.7pt;line-height:1.4}.a2 .s>svg{height:80mm}.a2 .m{font-size:16pt;line-height:1.38;padding-top:5.5mm}.m .z{color:var(--r);font-weight:700}.m>b:first-child{display:block;font-size:1.22em;margin-bottom:1.5mm}
.g{position:absolute;left:12mm;right:18mm;bottom:8mm;border-top:.3mm solid #bbb;padding-top:2.2mm;font:11.3pt/1.4 Inter,Arial,sans-serif;color:#444}.g:empty{border:0}.g span{display:inline-block;margin-right:5mm}.g b{color:#1b1820}
.n{position:absolute;right:11mm;bottom:8mm;font:600 11pt Inter,sans-serif;color:var(--r)}
.kapak{background:var(--r);color:#fff}.s.kapak>svg{height:136mm}.kapak h1{font:700 33pt/1.04 Caladea;margin:8mm 12mm 2.5mm}.kapak p{margin:0 12mm;font-size:15pt}.kapak .sv{position:absolute;left:12mm;bottom:10mm;font:700 13pt Inter;background:#fff;color:var(--r);padding:2mm 5mm}
.son{padding:12mm;font-size:13pt;line-height:1.42}.son h2{font-size:21pt;margin:0 0 4mm;color:var(--r)}.son h3{font-size:15pt;margin:6mm 0 2mm;color:var(--r)}.son p{margin:0 0 2.5mm}.son ol{margin:0;padding-left:6mm}.son li{margin-bottom:2mm}.kel{columns:2;column-gap:7mm;font:10.6pt/1.45 Inter,sans-serif}.kel div{break-inside:avoid;padding-bottom:.8mm}.ck{color:#555;font:9.5pt/1.5 Inter,sans-serif;margin-top:4mm!important}`;
export const kitaplar=[...A,...B];
const html=k=>{const kel=[];const say=k.s.map(([g,t],i)=>{const w=[...t.matchAll(G)].map(m=>[m[1],m[2]]);kel.push(...w);
 return `<section class="s">${resim(g)}<div class="m">${t.replace(G,'<span class="z">$1</span>')}</div><div class="g">${w.map(([a,b])=>`<span><b>${a}</b>: ${b}</span>`).join(' ')}</div><div class="n">${i+1}</div></section>`}).join('');
 kel.sort((a,b)=>a[0].localeCompare(b[0],'en',{sensitivity:'base'}));
 return `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>${k.ad}</title><style>:root{--r:${k.renk}}${css}</style><body class="${k.sv.toLowerCase()}"><section class="s kapak">${resim(k.kapak)}<h1>${k.ad}</h1><p>${k.tr}</p><div class="sv">${k.sv}</div></section>${say}
 <section class="s son"><h2>Questions</h2><p>Kitaba bakmadan cevapla. Cevaplar sonraki sayfada.</p><ol>${k.q.map(q=>`<li>${q[0]}</li>`).join('')}</ol><h3>Talk about it</h3><p>Tek doğru cevabı yok. Sesli cevapla ya da yazıp Su’ya gönder.</p><ol>${k.t.map(q=>`<li>${q}</li>`).join('')}</ol><h3>Write</h3><p>${k.sv=='A1'?'Hikâyeyi 6-8 cümleyle özetle.':'Hikâyeyi 8-10 cümleyle, karakterlerden birinin ağzından geçmiş zamanda anlat.'}</p></section>
 <section class="s son"><h2>New words</h2><div class="kel">${kel.map(([a,b])=>`<div><b>${a}</b>: ${b}</div>`).join('')}</div><h3>Answers</h3><ol>${k.q.map(q=>`<li>${q[1]}</li>`).join('')}</ol><p class="ck">${k.kaynak}. ${k.sv=='A1'?'Ağırlıkla geniş ve şimdiki zaman. Karot İngilizce A1 · Ders 14’ten sonra rahat okunur.':'Geçmiş zaman anlatımı. Karot İngilizce A2 · Ders 12’den sonra rahat okunur; sonraki konulardan birkaç kalıp da geçer.'}</p></section></body></html>`};
if(process.argv[1]===new URL(import.meta.url).pathname){const {chromium}=createRequire(import.meta.url)('playwright');
 fs.mkdirSync(kok+'klasikler',{recursive:true});const b=await chromium.launch();
 await Promise.all(kitaplar.map(async k=>{const p=await b.newPage();await p.setContent(html(k));await p.evaluate(()=>document.fonts.ready);
  const t=await p.evaluate(()=>[...document.querySelectorAll('.s')].flatMap((s,i)=>{const m=s.querySelector('.m'),g=s.querySelector('.g');if(m){const d=m.getBoundingClientRect().bottom-g.getBoundingClientRect().top;return d>-6?[`s${i} metin taşıyor ${Math.round(d)}`]:[]}return s.scrollHeight>s.clientHeight+1?[`s${i} taşıyor`]:[]}));
  const w=k.s.map(x=>x[1].replace(/<.+?>/g,'').replace(G,'$1').split(/\s+/).length).reduce((a,b)=>a+b);
  await p.pdf({path:`${kok}klasikler/${k.id} - ${k.sv} - ${k.ad}.pdf`,preferCSSPageSize:true,printBackground:true});console.log(k.id,k.ad,w,'kelime',t.join(', '))}));await b.close()}
