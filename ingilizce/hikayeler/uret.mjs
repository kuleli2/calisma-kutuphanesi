// Hikâye kitaplarını PDF yapar.  node uret.mjs   (Playwright gerekir) → kitaplar/*.pdf
import {createRequire} from 'module';import fs from 'fs';import A1 from './a1.mjs';import A2 from './a2.mjs';
const kok=new URL('.',import.meta.url).pathname,{chromium}=createRequire(import.meta.url)(process.env.PW||'playwright');
const G=/\[\[(.+?)\|(.+?)\]\]/g,resim=g=>`<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice">${g}</svg>`;
const css=`@page{size:148mm 210mm;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Caladea,Georgia,serif;color:#1d1a22;-webkit-print-color-adjust:exact}
.s{width:148mm;height:210mm;position:relative;overflow:hidden;page-break-after:always;background:#fff}.s:last-child{page-break-after:auto}.s>svg{display:block;width:148mm;height:98.7mm}
.m{padding:7mm 12mm 0;font-size:20pt;line-height:1.42}.a2 .m{font-size:16.2pt;line-height:1.36;padding-top:5mm}.m b{color:var(--r)}
.g{position:absolute;left:12mm;right:16mm;bottom:8mm;border-top:.3mm solid #bbb;padding-top:2.5mm;font:12pt/1.4 Inter,Arial,sans-serif;color:#444}.g:empty{border:0}.g span{display:inline-block;margin-right:5mm}.g b{color:#1d1a22}
.n{position:absolute;right:10mm;bottom:8mm;font:600 10.5pt Inter,sans-serif;color:var(--r)}
.kapak{background:var(--r);color:#fff}.kapak>svg{height:128mm}.kapak h1{font:700 33pt/1.05 Caladea;margin:9mm 12mm 3mm}.kapak p{margin:0 12mm;font-size:16pt}.kapak .sv{position:absolute;left:12mm;bottom:11mm;font:700 13pt Inter;background:#fff;color:var(--r);padding:2mm 5mm;border-radius:2mm}
.son{padding:12mm 12mm;font-size:13pt;line-height:1.42}.son h2{font-size:20pt;margin:0 0 4mm;color:var(--r)}.son h3{font-size:14pt;margin:6mm 0 2mm;color:var(--r)}.son ol{margin:0;padding-left:6mm}.son li{margin-bottom:2.2mm}.kel{columns:2;column-gap:8mm;font:10.5pt/1.5 Inter,sans-serif}.kel div{break-inside:avoid;padding-bottom:1mm}.ck{color:#555;font:9.5pt/1.5 Inter,sans-serif}`;
export const kitaplar=[...A1,...A2];
const html=k=>{const kel=[];const say=k.s.map(([g,t],i)=>{const w=[...t.matchAll(G)].map(m=>[m[1],m[2]]);kel.push(...w);
 return `<section class="s">${resim(g)}<div class="m">${t.replace(G,'<b>$1</b>')}</div><div class="g">${w.map(([a,b])=>`<span><b>${a}</b>: ${b}</span>`).join(' ')}</div><div class="n">${i+1}</div></section>`}).join('');
 kel.sort((a,b)=>a[0].localeCompare(b[0],'en',{sensitivity:'base'}));
 return `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>${k.ad}</title><style>:root{--r:${k.renk}}${css}</style><body class="${k.sv.toLowerCase()}"><section class="s kapak">${resim(k.kapak)}<h1>${k.ad}</h1><p>${k.tr}</p><div class="sv">${k.sv}</div></section>${say}
 <section class="s son"><h2>Questions</h2><p>Kitaba bakmadan İngilizce cevapla. Cevaplar bir sonraki sayfada.</p><ol>${k.q.map(q=>`<li>${q[0]}</li>`).join('')}</ol><h3>Tell the story</h3><p>Resimlere bak ve hikâyeyi kendi cümlelerinle anlat. Her resim için bir ya da iki cümle yeter.</p><p><i>${k.sv=='A1'?'First, ... Then ... After that, ... Now ...':'Once there was ... One day ... While ... Suddenly ... In the end ...'}</i></p><h3>Write</h3><p>${k.sv=='A1'?'Hikâyedeki bir karakteri 4 cümleyle anlat: nasıl biri, nerede yaşıyor, neyi sever, ne yapabilir?':'Hikâyenin sonunu değiştir. 5-6 cümleyle geçmiş zamanda yeni bir son yaz.'}</p></section>
 <section class="s son"><h2>New words</h2><div class="kel">${kel.map(([a,b])=>`<div><b>${a}</b>: ${b}</div>`).join('')}</div><h3>Answers</h3><ol>${k.q.map(q=>`<li>${q[1]}</li>`).join('')}</ol><p class="ck">${k.kaynak}. ${k.sv=='A1'?'Anlatım: geniş zaman ve şimdiki zaman. Karot İngilizce A1 · Ders 14’ten sonra rahat okunur.':'Anlatım: geçmiş zaman. Karot İngilizce A2 · Ders 12’den sonra rahat okunur; sonraki konulardan birkaç kalıp da geçer.'}</p></section></body></html>`};
if(process.argv[1]===new URL(import.meta.url).pathname){
 fs.mkdirSync(kok+'kitaplar',{recursive:true});const b=await chromium.launch();
 await Promise.all(kitaplar.map(async k=>{const p=await b.newPage();await p.setContent(html(k));await p.evaluate(()=>document.fonts.ready);
  const t=await p.evaluate(()=>[...document.querySelectorAll('.s')].flatMap((s,i)=>{const m=s.querySelector('.m'),g=s.querySelector('.g');if(m&&m.getBoundingClientRect().bottom>g.getBoundingClientRect().top-4)return[`s${i} metin taşıyor ${Math.round(m.getBoundingClientRect().bottom-g.getBoundingClientRect().top)}`];return s.scrollHeight>s.clientHeight+1?[`s${i} taşıyor`]:[]}));
  const w=k.s.map(x=>x[1].replace(G,'$1').split(/\s+/).length).reduce((a,b)=>a+b);
  await p.pdf({path:`${kok}kitaplar/${k.id} - ${k.sv} - ${k.ad}.pdf`,preferCSSPageSize:true,printBackground:true});console.log(k.id,k.ad,w,'kelime',t.join(', '))}));await b.close()}
